import {config} from '../server/runtime.mjs';
import {syncStripeCatalog} from '../server/stripe-catalog.mjs';

const {stripeKey,stripeMode} = config();
if(process.env.VERCEL_ENV==='production' && stripeMode==='live' && !stripeKey) {
  throw new Error('Clé Stripe de production absente ou incompatible.');
}
if(process.env.VERCEL_ENV==='production' && stripeKey) {
  if (stripeMode==='live') {
    const response=await fetch('https://api.stripe.com/v1/account',{
      headers:{Authorization:`Bearer ${stripeKey}`},signal:AbortSignal.timeout(6500),
    });
    if(!response.ok || !(await response.json()).charges_enabled) throw new Error('Le compte Stripe doit être activé pour les encaissements.');
  }
  const prices=await syncStripeCatalog(stripeKey);
  for(const {id,lookup_key} of prices) {
    console.log(`Tarif Stripe ${stripeMode} vérifié : ${lookup_key} (${id})`);
  }
}
