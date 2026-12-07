const base = 'https://api.stripe.com/v1/';

export const plans = {
  month:{name:'TrndySaaS · 1 mois',amount:2500,interval:1,lookup:'trndysaas_month_eur_2500'},
  quarter:{name:'TrndySaaS · 3 mois',amount:4000,interval:3,lookup:'trndysaas_quarter_eur_4000'},
  life:{name:'TrndySaaS · À vie',amount:15000,lookup:'trndysaas_life_eur_15000'},
};

async function stripePrices(key, {query, body, idempotencyKey} = {}) {
  if(!/^(sk|rk)_(test|live)_/.test(key??'')) throw new Error('Clé Stripe serveur requise.');
  const url = new URL('prices',base);
  if(query) url.search = query.toString();
  const headers = {Authorization:`Bearer ${key}`};
  if(idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const response = await fetch(url,{
    headers, method:body?'POST':'GET', body, signal:AbortSignal.timeout(6500),
  });
  if(!response.ok) throw new Error(`Catalogue Stripe HTTP ${response.status}.`);
  return response.json();
}

function checkedPrice(price, plan, live) {
  const correctInterval = plan.interval
    ? price.recurring?.interval==='month' && price.recurring.interval_count===plan.interval
    : price.type==='one_time' && !price.recurring;
  if(price.livemode!==live || price.active!==true || price.lookup_key!==plan.lookup ||
     price.unit_amount!==plan.amount || price.currency!=='eur' || !correctInterval ||
     !/^price_[a-zA-Z0-9]+$/.test(price.id??'')){
    throw new Error(`Tarif Stripe incompatible pour ${plan.lookup}.`);
  }
  return price;
}

async function findPrices(key, expected) {
  const query = new URLSearchParams({active:'true',limit:'20'});
  for(const plan of expected) query.append('lookup_keys[]',plan.lookup);
  const {data} = await stripePrices(key,{query});
  return new Map(data.map(price=>[price.lookup_key,price]));
}

export async function stripePriceForPlan(key, plan) {
  const price = (await findPrices(key,[plan])).get(plan.lookup);
  if(!price) throw new Error(`Tarif Stripe absent pour ${plan.lookup}.`);
  return checkedPrice(price,plan,/^(sk|rk)_live_/.test(key)).id;
}

export async function syncStripeCatalog(key) {
  const live = /^(sk|rk)_live_/.test(key);
  const expected = Object.values(plans);
  const existing = await findPrices(key,expected);
  return Promise.all(expected.map(async plan=>{
    const price = existing.get(plan.lookup);
    if(price) return checkedPrice(price,plan,live);
    const body = new URLSearchParams({
      currency:'eur',
      unit_amount:String(plan.amount),
      lookup_key:plan.lookup,
      'product_data[name]':plan.name,
    });
    if(plan.interval){
      body.set('recurring[interval]','month');
      body.set('recurring[interval_count]',String(plan.interval));
    }
    try {
      const created=await stripePrices(key,{body,idempotencyKey:`catalog-v1-${plan.lookup}`});
      return checkedPrice(created,plan,live);
    } catch(error) {
      const raced=(await findPrices(key,[plan])).get(plan.lookup);
      if(!raced) throw error;
      return checkedPrice(raced,plan,live);
    }
  }));
}
