import {plans} from './stripe-catalog.mjs';
const endpoint='https://api.stripe.com/v1/checkout/sessions';

export const checkoutColumn=settings=>settings.stripeMode==='live'?'live_checkout':'test_checkout';
export const stripeHeaders=settings=>({Authorization:`Bearer ${settings.stripeKey}`});

export async function verifiedSession(settings, account, id) {
  const mode=settings.stripeMode;
  if(!settings.stripeKey || !new RegExp(`^cs_${mode}_[a-zA-Z0-9]{1,135}$`).test(id??'')) return null;
  const query = new URLSearchParams({'expand[0]':'subscription','expand[1]':'payment_intent.latest_charge'});
  const response=await fetch(`${endpoint}/${id}?${query}`,{headers:stripeHeaders(settings),signal:AbortSignal.timeout(8000)});
  if(response.status===404) return null;
  if(!response.ok) throw new Error(`Stripe HTTP ${response.status}.`);
  const checkout=await response.json();
  if(checkout.livemode!==(mode==='live') || checkout.client_reference_id!==account.user.id ||
    !Object.hasOwn(plans,checkout.metadata?.plan) || checkout.metadata?.product!=='trndysaas_studio') return null;
  return checkout;
}

// Un code promo Stripe réduit amount_total : on vérifie donc le prix avant réduction
// (amount_subtotal) et que l'écart correspond exactement à la remise accordée par Stripe.
function expectedAmounts(checkout, plan) {
  if(checkout.currency!=='eur'||checkout.amount_subtotal!==plan.amount) return false;
  const discount=checkout.total_details?.amount_discount??0;
  const tax=checkout.total_details?.amount_tax??0;
  return Number.isInteger(checkout.amount_total)&&checkout.amount_total>=0&&
    checkout.amount_total===plan.amount-discount+tax;
}

export function paidStudio(checkout) {
  if(checkout?.status!=='complete') return false;
  const plan=plans[checkout.metadata.plan];
  if(!expectedAmounts(checkout,plan)) return false;
  // Une réduction de 100 % donne une session gratuite, sans paiement à encaisser.
  const free=checkout.amount_total===0&&checkout.payment_status==='no_payment_required';
  if(checkout.payment_status!=='paid'&&!free) return false;
  if(plan.interval) return checkout.mode==='subscription' && ['active','trialing'].includes(checkout.subscription?.status);
  if(checkout.mode!=='payment') return false;
  if(free) return true;
  const charge=checkout.payment_intent?.latest_charge;
  return charge?.paid===true && !charge.refunded && !charge.disputed;
}
