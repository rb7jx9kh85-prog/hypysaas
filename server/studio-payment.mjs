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

export function paidStudio(checkout) {
  if(checkout?.payment_status!=='paid'||checkout.status!=='complete') return false;
  const plan=plans[checkout.metadata.plan];
  if(checkout.currency!=='eur'||checkout.amount_total!==plan.amount) return false;
  if(plan.interval) return checkout.mode==='subscription' && checkout.subscription?.status==='active';
  const charge=checkout.payment_intent?.latest_charge;
  return checkout.mode==='payment' && charge?.paid===true && !charge.refunded && !charge.disputed;
}
