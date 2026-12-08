import {authenticate,config,json,storeCheckout,studioRow} from '../server/runtime.mjs';
import {plans,stripePriceForPlan} from '../server/stripe-catalog.mjs';
import {checkoutColumn,paidStudio,stripeHeaders,verifiedSession} from '../server/studio-payment.mjs';

const mainUrl='https://www.trndysaas.com';
const endpoint='https://api.stripe.com/v1/checkout/sessions';
const validUrl=url=>typeof url==='string'&&url.startsWith('https://checkout.stripe.com/');

export default {
  async fetch(request) {
    if(!['GET','POST'].includes(request.method)) return json({error:'Méthode non autorisée.'},405);
    const settings=config();
    if(!settings.stripeKey) return json({error:'Le paiement Stripe est en cours de configuration.'},503);
    try {
      const account=await authenticate(request,settings);
      if(!account) return json({error:'Connecte-toi avant d’ouvrir le paiement.'},401);
      const row=await studioRow(settings,account);
      if(!row) return json({error:'Crée ton projet avant de choisir une formule.'},409);
      const column=checkoutColumn(settings);
      if(request.method==='GET'){
        const incoming=new URL(request.url).searchParams.get('session');
        const checkout=await verifiedSession(settings,account,incoming);
        if(!checkout) return json({error:'Session introuvable.'},404);
        const paid=paidStudio(checkout);
        if(paid&&row[column]!==checkout.id) {
          const current=await verifiedSession(settings,account,row[column]);
          if(!paidStudio(current)) await storeCheckout(settings,account,column,checkout.id,row[column]);
        }
        return json({paid,plan:checkout.metadata.plan});
      }

      const selection=await request.json().catch(()=>null);
      const existing=await verifiedSession(settings,account,row[column]);
      if(selection?.action==='portal'){
        if(!paidStudio(existing)||existing.mode!=='subscription'||!/^cus_[A-Za-z0-9]+$/.test(existing.customer??'')){
          return json({error:'Aucun abonnement actif pour ce compte.'},409);
        }
        const portal=await fetch('https://api.stripe.com/v1/billing_portal/sessions',{
          method:'POST',headers:stripeHeaders(settings),
          body:new URLSearchParams({customer:existing.customer,return_url:`${mainUrl}/#studio`}),
          signal:AbortSignal.timeout(8000),
        });
        if(!portal.ok) return json({error:'Le portail de facturation Stripe est indisponible.'},502);
        const {url}=await portal.json();
        if(!url?.startsWith('https://billing.stripe.com/')) return json({error:'Lien de facturation indisponible.'},502);
        return json({url});
      }
      const requested=selection?.plan;
      const plan=typeof requested==='string'&&Object.hasOwn(plans,requested)?plans[requested]:null;
      if(!plan) return json({error:'Choisis une formule valide.'},400);
      if(paidStudio(existing)) return json({error:'Ton studio est déjà débloqué.'},409);
      if(existing?.status==='open'){
        if(existing.metadata.plan===requested&&validUrl(existing.url)) return json({url:existing.url});
        const expiration=await fetch(`${endpoint}/${existing.id}/expire`,{
          headers:stripeHeaders(settings),method:'POST',signal:AbortSignal.timeout(8000),
        });
        if(!expiration.ok) return json({error:'Vérifie la session de paiement déjà ouverte.'},409);
      }
      const price=await stripePriceForPlan(settings.stripeKey,plan);
      const body=new URLSearchParams({
        mode:plan.interval?'subscription':'payment',
        client_reference_id:account.user.id,
        success_url:`${mainUrl}/?checkout_session={CHECKOUT_SESSION_ID}#studio`,
        cancel_url:`${mainUrl}/#studio`,
        'metadata[plan]':requested,
        'metadata[product]':'trndysaas_studio',
        'line_items[0][quantity]':'1',
        'line_items[0][price]':price,
        // Affiche le champ « Ajouter un code promo » sur la page Stripe.
        allow_promotion_codes:'true',
      });
      if(account.user.email) body.set('customer_email',account.user.email);
      const headers={...stripeHeaders(settings),'Idempotency-Key':`studio-${account.user.id}-${requested}-${Math.floor(Date.now()/300000)}-${existing?.id??'new'}`};
      const response=await fetch(endpoint,{method:'POST',headers,body,signal:AbortSignal.timeout(8000)});
      if(!response.ok) return json({error:'Stripe ne peut pas ouvrir le paiement pour le moment.'},502);
      const checkout=await response.json();
      if(checkout.livemode!==(settings.stripeMode==='live')||!validUrl(checkout.url)) return json({error:'Lien Stripe indisponible.'},502);
      const saved=await storeCheckout(settings,account,column,checkout.id,row[column]);
      if(!saved){
        const current=await studioRow(settings,account);
        if(current?.[column]!==checkout.id) return json({error:'Une autre session de paiement vient d’être ouverte.'},409);
      }
      return json({url:checkout.url});
    } catch {
      return json({error:'Le service de paiement est temporairement indisponible.'},502);
    }
  },
};
