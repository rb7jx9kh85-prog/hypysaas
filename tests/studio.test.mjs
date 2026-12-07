import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBrief, siteBundle } from '../server/studio-site.mjs';
import { paidStudio, verifiedSession, checkoutColumn } from '../server/studio-payment.mjs';
import studio from '../api/studio.js';

const project={name:'Équipe  Café',audience:'Les gérants de café',offer:'Gère les réservations',theme:'clair'};
const user={id:'studio-user'};
const payment={id:'cs_test_Example',status:'complete',payment_status:'paid',currency:'eur',amount_total:15000,mode:'payment',client_reference_id:user.id,livemode:false,metadata:{plan:'life',product:'trndysaas_studio'},payment_intent:{latest_charge:{paid:true,refunded:false,disputed:false}}};

test('Le brief génère un HTML autonome et cinq idées personnalisées',()=>{
  const brief=cleanBrief(project);
  assert.equal(brief.name,'Équipe Café');
  assert.equal(cleanBrief({...project,offer:' '}),null);
  assert.equal(cleanBrief({...project,theme:'inconnu'}),null);
  const bundle=siteBundle(brief);
  assert.equal(bundle.file,'equipe-cafe.html');
  assert.match(bundle.html,/<!doctype html>/i);
  assert.match(bundle.html,/prefers-reduced-motion/);
  assert.match(bundle.html,/Les gérants de café/);
  assert.equal(bundle.ideas.length,5);
  assert.deepEqual(bundle.prompts.map(p=>p.title),['Améliorer la page','Intégrer Stripe','Intégrer Supabase']);
});
test('Le droit d’accès dépend du paiement et de l’état de la formule',()=>{
  assert.equal(paidStudio(payment),true);
  assert.equal(paidStudio({...payment,payment_status:'unpaid'}),false);
  assert.equal(paidStudio({...payment,amount_total:2500}),false);
  const monthly={...payment,metadata:{...payment.metadata,plan:'month'},amount_total:2500,mode:'subscription',subscription:{status:'active'}};
  assert.equal(paidStudio(monthly),true);
  assert.equal(paidStudio({...monthly,subscription:{status:'canceled'}}),false);
  assert.equal(checkoutColumn({stripeMode:'live'}),'live_checkout');
});
test('Les sessions Stripe sont vérifiées pour le bon compte et le bon mode',async t=>{
  const settings={stripeMode:'test',stripeKey:'sk_test_example'};
  const f=t.mock.method(globalThis,'fetch',async()=>Response.json(payment));
  const actual=await verifiedSession(settings,{user},payment.id);
  assert.equal(actual.id,payment.id);
  assert.equal(await verifiedSession(settings,{user:{id:'other'}},payment.id),null);
  assert.equal(await verifiedSession({...settings,stripeMode:'live'},{user},payment.id),null);
  assert.equal(f.mock.callCount(),2);
});
test('Le studio ne livre pas le contenu avant paiement et fournit un HTML après confirmation',async t=>{
  const vars={SUPABASE_URL:'https://project.example',SUPABASE_PUBLISHABLE_KEY:'test-public',STRIPE_MODE:'test',STRIPE_TEST_SECRET_KEY:'sk_test_example'};
  const original=Object.fromEntries(Object.keys(vars).map(k=>[k,process.env[k]]));
  Object.assign(process.env,vars);
  t.after(()=>{for(const [k,v] of Object.entries(original)) if(v===undefined) delete process.env[k]; else process.env[k]=v;});
  let paid=false;
  t.mock.method(globalThis,'fetch',async input=>{
    const url=new URL(input);
    if(url.pathname==='/auth/v1/user') return Response.json(user);
    if(url.pathname==='/rest/v1/studio_launches') return Response.json([{brief:project,test_checkout:payment.id}]);
    if(url.hostname==='api.stripe.com') return Response.json({...payment,payment_status:paid?'paid':'unpaid'});
    assert.fail('Appel non prévu');
  });
  const req=(suffix='',authorization='Bearer demo-session')=>new Request('https://www.trndysaas.com/api/studio'+suffix,{headers:{authorization}});
  assert.equal((await studio.fetch(req('?download=html',''))).status,401);
  const locked=await (await studio.fetch(req())).json();
  assert.equal(locked.unlocked,false);
  assert.equal('bundle' in locked,false);
  assert.equal((await studio.fetch(req('?download=html'))).status,402);
  paid=true;
  const unlocked=await (await studio.fetch(req())).json();
  assert.equal(unlocked.unlocked,true);
  assert.equal(unlocked.bundle.ideas.length,5);
  const file=await studio.fetch(req('?download=html'));
  assert.equal(file.status,200);
  assert.match(file.headers.get('content-disposition'),/equipe-cafe\.html/);
  assert.match(await file.text(),/Équipe Café/);
});
