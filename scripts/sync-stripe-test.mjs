import {config} from '../server/runtime.mjs';
import {syncStripeCatalog} from '../server/stripe-catalog.mjs';

const {stripeKey} = config();
if(process.env.VERCEL_ENV==='production' && stripeKey) {
  const prices=await syncStripeCatalog(stripeKey);
  for(const {id,lookup_key} of prices) {
    console.log(`Tarif Stripe sandbox vérifié : ${lookup_key} (${id})`);
  }
}
