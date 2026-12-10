import test from 'node:test';
import assert from 'node:assert/strict';
import checkoutApi from '../api/checkout.js';
import {paidStudio} from '../server/studio-payment.mjs';
import {plans} from '../server/stripe-catalog.mjs';

const endpoint='https://api.stripe.com/v1/checkout/sessions';
const oldUrl='https://checkout.stripe.com/c/pay/cs_test_Old';
const newUrl='https://checkout.stripe.com/c/pay/cs_test_New';
const uid='studio-promo-test';

test('Checkout remplace une ancienne session sans champ promo puis réutilise la nouvelle',async t=>{
  const env={STRIPE_MODE:'test',STRIPE_TEST_SECRET_KEY:'sk_test_mock',SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test'};
  for(const [key,value] of Object.entries(env)){
    const before=process.env[key];
    process.env[key]=value;
    t.after(()=>{ if(before===undefined) delete process.env[key]; else process.env[key]=before; });
  }
  for(const [id,plan] of Object.entries(plans)){
    let stored='cs_test_Old';
    let expired=0,created=0,discounted=false;
    const meta={product:'trndysaas_studio',plan:id};
    const session={status:'open',livemode:false,client_reference_id:uid,metadata:meta};
    const mock=t.mock.method(globalThis,'fetch',async (input, options={})=>{
      const url=new URL(input);
      if(url.pathname==='/auth/v1/user') return Response.json({id:uid});
      if(url.pathname==='/rest/v1/studio_launches'){
        if(options.method==='PATCH'){
          assert.equal(url.searchParams.get('test_checkout'),'eq.cs_test_Old');
          stored=JSON.parse(options.body).test_checkout;
        }
        return Response.json([{test_checkout:stored}]);
      }
      if(url.pathname.endsWith('/cs_test_Old')) return Response.json({...session,id:stored,url:oldUrl,allow_promotion_codes:false});
      if(url.pathname.endsWith('/cs_test_New')) return Response.json({
        ...session,id:stored,url:newUrl,allow_promotion_codes:true,
        ...(discounted?{status:'complete',currency:'eur',payment_status:'paid',amount_subtotal:plan.amount,
          amount_total:plan.amount-500,total_details:{amount_discount:500},
          mode:plan.interval?'subscription':'payment',
          subscription:plan.interval?{status:'active'}:null,
          payment_intent:plan.interval?null:{latest_charge:{paid:true,refunded:false,disputed:false}}}:{}),
      });
      if(url.pathname.endsWith('/expire')){ expired++; return Response.json({}); }
      if(url.pathname==='/v1/prices') return Response.json({data:[{
        id:'price_mock',active:true,livemode:false,unit_amount:plan.amount,currency:'eur',lookup_key:plan.lookup,
        type:plan.interval?'recurring':'one_time',
        recurring:plan.interval?{interval:'month',interval_count:plan.interval}:null,
      }]});
      assert.equal(url.href,endpoint);
      assert.equal(options.body.get('allow_promotion_codes'),'true');
      assert.equal(options.body.get('mode'),plan.interval?'subscription':'payment');
      created++;
      return Response.json({id:'cs_test_New',livemode:false,url:newUrl});
    });
    try {
      const post=()=>checkoutApi.fetch(new Request('https://www.trndysaas.com/api/checkout',{
        method:'POST',headers:{authorization:'Bearer mocked'},body:JSON.stringify({plan:id}),
      }));
      assert.deepEqual(await (await post()).json(),{url:newUrl});
      assert.deepEqual(await (await post()).json(),{url:newUrl});
      assert.equal(expired,1);
      assert.equal(created,1);
      discounted=true;
      const confirmed=await checkoutApi.fetch(new Request('https://www.trndysaas.com/api/checkout?session=cs_test_New',{
        headers:{authorization:'Bearer mocked'},
      }));
      assert.deepEqual(await confirmed.json(),{paid:true,plan:id});
    } finally { mock.mock.restore(); }
  }
});

test('Seul un total Stripe cohérent avec la remise et le statut débloque le paiement',()=>{
  const charge={paid:true,refunded:false,disputed:false};
  const base={status:'complete',payment_status:'paid',currency:'eur',mode:'payment',
    metadata:{plan:'life'},amount_subtotal:15000,amount_total:12000,
    allow_promotion_codes:true,total_details:{amount_discount:3000},payment_intent:{latest_charge:charge}};
  assert.equal(paidStudio(base),true);
  for(const patch of [{amount_total:100},{amount_subtotal:10000},{currency:'usd'},
    {allow_promotion_codes:false},{total_details:{amount_discount:0}},{payment_status:'unpaid'},
    {payment_status:'no_payment_required'},{status:'open'},{mode:'setup'},
    {payment_intent:{latest_charge:{...charge,refunded:true}}},
    {payment_intent:{latest_charge:{...charge,disputed:true}}}]){
    assert.equal(paidStudio({...base,...patch}),false);
  }
  const free={...base,amount_total:0,total_details:{amount_discount:15000},payment_intent:null};
  assert.equal(paidStudio({...free,payment_status:'no_payment_required'}),true);
  assert.equal(paidStudio({...free,allow_promotion_codes:false}),false);
  assert.equal(paidStudio({...free,payment_status:'unpaid'}),false);
  const legacy={...base,amount_subtotal:undefined,allow_promotion_codes:undefined,total_details:undefined,amount_total:15000};
  assert.equal(paidStudio(legacy),true);
});
