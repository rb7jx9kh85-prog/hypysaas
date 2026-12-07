import {config,json} from '../server/runtime.mjs';

const mainUrl = 'https://www.trndysaas.com';
const plans = {
  month:{name:'TrndySaaS · 1 mois',amount:2500,interval:1},
  quarter:{name:'TrndySaaS · 3 mois',amount:4000,interval:3},
  life:{name:'TrndySaaS · À vie',amount:15000},
};
const sessionsUrl = 'https://api.stripe.com/v1/checkout/sessions';

async function getUser(request, settings) {
  const authorization=request.headers.get('authorization');
  if(!authorization?.startsWith('Bearer ')) return null;
  const response=await fetch(new URL('/auth/v1/user',settings.supabaseUrl),{
    headers:{apikey:settings.supabaseKey,authorization},
    signal:AbortSignal.timeout(5000),
  });
  if(!response.ok) return null;
  const user=await response.json();
  return user.id ? user : null;
}

export default {
  async fetch(request) {
    if (!['GET','POST'].includes(request.method)) return json({error:'Méthode non autorisée.'},405);
    const settings=config();
    if(!settings.stripeKey||!settings.supabaseUrl||!settings.supabaseKey) return json({error:'Le paiement Stripe de test est en cours de configuration.'},503);
    try {
      const user=await getUser(request,settings);
      if(!user) return json({error:'Connecte-toi avant d’ouvrir le paiement de test.'},401);
      const headers={Authorization:`Bearer ${settings.stripeKey}`};
      if (request.method==='GET') {
        const id=new URL(request.url).searchParams.get('session');
        if(!/^cs_test_[a-zA-Z0-9]+$/.test(id??'')) return json({error:'Session de test invalide.'},400);
        const response=await fetch(`${sessionsUrl}/${id}`,{headers,signal:AbortSignal.timeout(8000)});
        if(!response.ok) return json({error:'Session de test introuvable.'},404);
        const checkout=await response.json();
        if(checkout.client_reference_id!==user.id||checkout.livemode) return json({error:'Session de test introuvable.'},404);
        return json({paid:checkout.payment_status==='paid',plan:checkout.metadata?.plan});
      }

      const requestedPlan=(await request.json().catch(()=>null))?.plan;
      const plan=Object.hasOwn(plans,requestedPlan)?plans[requestedPlan]:null;
      if(!plan) return json({error:'Choisis une formule valide.'},400);
      const fields=new URLSearchParams({
        mode:plan.interval?'subscription':'payment',
        client_reference_id:user.id,
        success_url:`${mainUrl}/?checkout_session={CHECKOUT_SESSION_ID}#espace`,
        cancel_url:`${mainUrl}/#parcours`,
        'metadata[plan]':requestedPlan,
        'line_items[0][quantity]':'1',
        'line_items[0][price_data][currency]':'eur',
        'line_items[0][price_data][product_data][name]':plan.name,
        'line_items[0][price_data][unit_amount]':String(plan.amount),
      });
      if(user.email) fields.set('customer_email',user.email);
      if(plan.interval){
        fields.set('line_items[0][price_data][recurring][interval]','month');
        fields.set('line_items[0][price_data][recurring][interval_count]',String(plan.interval));
      }
      const response=await fetch(sessionsUrl,{method:'POST',headers,body:fields,signal:AbortSignal.timeout(8000)});
      if(!response.ok) return json({error:'Stripe ne peut pas ouvrir le paiement de test pour le moment.'},502);
      const checkout=await response.json();
      if(checkout.livemode||!checkout.url?.startsWith('https://checkout.stripe.com/')) return json({error:'Lien Stripe de test indisponible.'},502);
      return json({url:checkout.url});
    } catch {
      return json({error:'Le service de paiement de test est temporairement indisponible.'},502);
    }
  },
};
