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
  if(checkout?.status!=='complete') return false;
  const plan=Object.hasOwn(plans,checkout.metadata?.plan)?plans[checkout.metadata.plan]:null;
  if(!plan||checkout.currency!=='eur') return false;

  const total=checkout.amount_total;
  const discount=checkout.total_details?.amount_discount;
  // The subtotal and discount come from the server-retrieved Stripe session, not the browser.
  const discounted=checkout.allow_promotion_codes===true && checkout.amount_subtotal===plan.amount &&
    Number.isSafeInteger(total) && total>=0 && Number.isSafeInteger(discount) &&
    discount>0 && discount<=plan.amount && total===plan.amount-discount;
  if(total!==plan.amount&&!discounted) return false;
  const free=discounted&&total===0;
  if(checkout.payment_status!=='paid'&&!(free&&checkout.payment_status==='no_payment_required')) return false;
  if(plan.interval) return checkout.mode==='subscription' && checkout.subscription?.status==='active';
  if(checkout.mode!=='payment') return false;
  if(free) return checkout.payment_intent==null;
  const charge=checkout.payment_intent?.latest_charge;
  return charge?.paid===true && !charge.refunded && !charge.disputed;
}
