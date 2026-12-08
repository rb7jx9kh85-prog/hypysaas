import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBrief, siteBundle } from '../server/studio-site.mjs';
import { paidStudio, verifiedSession, checkoutColumn } from '../server/studio-payment.mjs';
import studio from '../api/studio.js';
import {generateCopy,model,maxOutputTokens} from '../server/studio-ai.mjs';
import {sanitizeSetup,scenario} from '../dist/launch-choices.mjs';
import {scriptBatch} from '../dist/launch-wizard.mjs';

const project={name:'Équipe  Café',audience:'Les gérants de café',offer:'Gère les réservations',theme:'clair'};
const user={id:'studio-user'};
const setup={idea:'dashboard',goal:3000,deadline:'week',price:'29',provider:'paypal',time:'30',help:'yes'};
const payment={id:'cs_test_Example',status:'complete',payment_status:'paid',currency:'eur',amount_subtotal:15000,amount_total:15000,mode:'payment',client_reference_id:user.id,livemode:false,metadata:{plan:'life',product:'trndysaas_studio'},payment_intent:{latest_charge:{paid:true,refunded:false,disputed:false}}};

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
  assert.equal(bundle.plan.length,4);
  assert.deepEqual(bundle.prompts.map(p=>p.title),['Construire le MVP','Améliorer la page','Intégrer Stripe','Intégrer l’API OpenAI','Intégrer Supabase']);
});
test('Le droit d’accès dépend du paiement et de l’état de la formule',()=>{
  assert.equal(paidStudio(payment),true);
  assert.equal(paidStudio({...payment,payment_status:'unpaid'}),false);
  assert.equal(paidStudio({...payment,amount_total:2500}),false);
  assert.equal(paidStudio({...payment,amount_subtotal:2500,amount_total:2500}),false);
  const monthly={...payment,metadata:{...payment.metadata,plan:'month'},amount_subtotal:2500,amount_total:2500,mode:'subscription',subscription:{status:'active'}};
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
  let brief=project;
  t.mock.method(globalThis,'fetch',async (input,options)=>{
    const url=new URL(input);
    if(url.pathname==='/auth/v1/user') return Response.json(user);
    if(url.pathname==='/rest/v1/studio_launches'){
      if(options?.method==='POST') brief=JSON.parse(options.body).brief;
      return Response.json([{brief,test_checkout:payment.id}]);
    }
    if(url.pathname==='/rest/v1/studio_ai_outputs') return Response.json([]);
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
  assert.equal('bundle' in unlocked,false);
  assert.equal((await studio.fetch(req('?download=html'))).status,409);
  const launch=new Request('https://www.trndysaas.com/api/studio?action=launch',{
    method:'POST',headers:{authorization:'Bearer demo-session','Content-Type':'application/json'},body:JSON.stringify(setup),
  });
  const launched=await (await studio.fetch(launch)).json();
  assert.equal(launched.bundle.ideas.length,5);
  assert.equal(launched.project.setup.price,'29');
  const [build,,,openai,supabase]=launched.bundle.prompts;
  assert.match(build.text,/Équipe Café/);
  assert.match(build.text,/Le tableau de bord/);
  assert.match(build.text,/liste filtrable/);
  assert.match(build.text,/29 €.*PayPal/);
  assert.match(build.text,/cette semaine.*30 minutes/);
  assert.match(openai.text,/OPENAI_API_KEY/);
  assert.match(supabase.text,/deux comptes/);
  const file=await studio.fetch(req('?download=html'));
  assert.equal(file.status,200);
  assert.match(file.headers.get('content-disposition'),/equipe-cafe\.html/);
  assert.match(await file.text(),/Équipe Café/);
  const saveBrief=restart=>new Request('https://www.trndysaas.com/api/studio',{
    method:'POST',headers:{authorization:'Bearer demo-session','Content-Type':'application/json'},body:JSON.stringify({...project,restart}),
  });
  const edited=await (await studio.fetch(saveBrief(false))).json();
  assert.equal(edited.project.setup.idea,'dashboard');
  const restarted=await (await studio.fetch(saveBrief(true))).json();
  assert.equal(restarted.unlocked,true);
  assert.equal('setup' in restarted.project,false);
  assert.equal('bundle' in restarted,false);
});

test('Les six réponses produisent une simulation arithmétique et 30 scripts',()=>{
  assert.equal(sanitizeSetup({...setup,goal:50001}),null);
  assert.equal(sanitizeSetup({...setup,goal:''}),null);
  assert.equal(sanitizeSetup({...setup,price:'10'}),null);
  assert.deepEqual(scenario(sanitizeSetup(setup)),{target:8000,monthly:3000,daily:100,clients:276});
  assert.deepEqual(scenario({...setup,goal:'50000',price:'9'}),{target:55000,monthly:50000,daily:50000/30,clients:6112});
  assert.equal(scriptBatch(project).length,30);
  assert.notEqual(scriptBatch(project,'démo Salon')[0].script,scriptBatch(project)[0].script);
});

test('Une seule génération OpenAI est autorisée et la sortie est échappée dans le HTML',async t=>{
  const previous=process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY='sk-testing';
  t.after(()=>{if(previous===undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY=previous;});
  let reserved=false,cached=null,calls=0;
  const copy={headline:'Réserve <script>vite</script>',intro:'Facilite les réservations.',section:'L’essentiel',point1:'Ouvre une plage',point2:'Invite ton public',point3:'Recueille les retours'};
  t.mock.method(globalThis,'fetch',async (input,options)=>{
    const url=new URL(input);
    if(url.pathname==='/rest/v1/studio_ai_reservations'){
      if(reserved) return new Response(null,{status:409});
      reserved=true;
      return new Response(null,{status:201});
    }
    if(url.pathname==='/rest/v1/studio_ai_outputs'){
      if(options.method==='POST'){cached=JSON.parse(options.body);return new Response(null,{status:201});}
      return Response.json(cached?[cached]:[]);
    }
    if(url.hostname==='api.openai.com'){
      calls++;
      const body=JSON.parse(options.body);
      assert.equal(body.model,model);
      assert.equal(body.max_output_tokens,maxOutputTokens);
      assert.equal(body.store,false);
      return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(copy)}]}]});
    }
    assert.fail('Appel inattendu');
  });
  const settings={supabaseUrl:'https://studio.example'};
  const account={user,headers:{}};
  const brief=cleanBrief({...project,setup});
  const results=await Promise.all([generateCopy(settings,account,brief),generateCopy(settings,account,brief)]);
  assert.equal(calls,1);
  assert(results.some(result=>result.source==='openai'));
  const cachedResult=await generateCopy(settings,account,brief);
  assert.equal(cachedResult.source,'openai');
  assert.equal(calls,1);
  assert.match(siteBundle(brief,cachedResult.copy).html,/&lt;script&gt;vite&lt;\/script&gt;/);
});


test('Le studio crée un projet à partir de deux choix et réutilise sa génération après paiement',async t=>{
  const vars={SUPABASE_URL:'https://project.example',SUPABASE_PUBLISHABLE_KEY:'test-public',STRIPE_MODE:'test',STRIPE_TEST_SECRET_KEY:'sk_test_example',OPENAI_API_KEY:'sk-testing'};
  const original=Object.fromEntries(Object.keys(vars).map(k=>[k,process.env[k]]));
  Object.assign(process.env,vars);
  t.after(()=>{for(const [k,v] of Object.entries(original)) if(v===undefined) delete process.env[k]; else process.env[k]=v;});
  const generated={
    name:'Café Bon',audience:'Gérants de cafés',offer:'Suivre les réservations et éviter les tables en doublon.',theme:'nuit',suggestedIdea:'dashboard',
    page:{headline:'Toutes tes tables en une vue',intro:'Planifie les réservations du soir.',section:'Prépare le service',point1:'Ajoute les réservations',point2:'Repère les créneaux libres',point3:'Vérifie les arrivées'},
    actions:['Observe un service','Montre la liste des arrivées','Suis un vendredi soir','Corrige les doublons'],
    contentIdeas:['Explique la double réservation','Montre la vue du soir','Compare deux plans de salle','Filme un essai','Invite des gérants à tester'],
  };
  let brief=null,cached=null,reserved=false,paid=false,openaiCalls=0;
  t.mock.method(globalThis,'fetch',async(input,options)=>{
    const url=new URL(input);
    if(url.pathname==='/auth/v1/user') return Response.json(user);
    if(url.pathname==='/rest/v1/studio_launches'){
      if(options?.method==='POST') brief=JSON.parse(options.body).brief;
      return Response.json(brief?[{brief,test_checkout:payment.id}]:[]);
    }
    if(url.pathname==='/rest/v1/studio_ai_reservations'){
      if(reserved) return new Response(null,{status:409});
      reserved=true;
      return new Response(null,{status:201});
    }
    if(url.pathname==='/rest/v1/studio_ai_outputs'){
      if(options.method==='POST'){cached=JSON.parse(options.body);return new Response(null,{status:201});}
      return Response.json(cached?[cached]:[]);
    }
    if(url.hostname==='api.stripe.com') return Response.json({...payment,payment_status:paid?'paid':'unpaid'});
    if(url.hostname==='api.openai.com'){
      openaiCalls++;
      const body=JSON.parse(options.body);
      assert.deepEqual(JSON.parse(body.input),{sector:'commerces locaux',priority:'dashboard'});
      assert.equal(body.max_output_tokens,maxOutputTokens);
      return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(generated)}]}]});
    }
    assert.fail('Appel non prévu');
  });
  const req=(action,body)=>new Request('https://www.trndysaas.com/api/studio?action='+action,{
    method:'POST',headers:{authorization:'Bearer demo-session','Content-Type':'application/json'},body:JSON.stringify(body),
  });
  const payload={sector:'local',priority:'dashboard'};
  const preview=await (await studio.fetch(req('auto',payload))).json();
  assert.equal(preview.source,'openai');
  assert.equal(preview.preview.headline,generated.page.headline);
  assert.equal(preview.project.suggestedIdea,'dashboard');
  assert.equal('bundle' in preview,false);
  await studio.fetch(req('auto',payload));
  assert.equal(openaiCalls,1);
  paid=true;
  const finished=await (await studio.fetch(req('launch',setup))).json();
  assert.match(finished.bundle.html,/Toutes tes tables en une vue/);
  assert.match(finished.bundle.plan[0].text,/Observe un service/);
  assert.equal(finished.bundle.ideas[1].text,'Montre la vue du soir');
  assert.equal(openaiCalls,1);
  const restarted=await (await studio.fetch(req('auto',{...payload,restart:true}))).json();
  assert.equal(restarted.source,'local');
  assert.notEqual(restarted.project.name,generated.name);
  assert.equal(restarted.unlocked,true);
  assert.equal(openaiCalls,1);
});

test('Un code promo Stripe débloque le studio si la remise correspond au montant payé',()=>{
  const discounted={...payment,amount_total:12000,total_details:{amount_discount:3000,amount_tax:0}};
  assert.equal(paidStudio(discounted),true);
  assert.equal(paidStudio({...discounted,amount_total:9000}),false);
  assert.equal(paidStudio({...payment,amount_total:12000}),false);
  const free={...payment,amount_total:0,payment_status:'no_payment_required',payment_intent:null,total_details:{amount_discount:15000,amount_tax:0}};
  assert.equal(paidStudio(free),true);
  assert.equal(paidStudio({...free,total_details:{amount_discount:0,amount_tax:0}}),false);
  const monthly={...payment,metadata:{...payment.metadata,plan:'month'},amount_subtotal:2500,amount_total:1250,
    total_details:{amount_discount:1250,amount_tax:0},mode:'subscription',subscription:{status:'active'}};
  assert.equal(paidStudio(monthly),true);
});
