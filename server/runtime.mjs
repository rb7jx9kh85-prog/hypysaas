export function config() {
  const stripeMode = process.env.STRIPE_MODE==='live'?'live':'test';
  const candidate = stripeMode==='live' ? process.env.STRIPE_LIVE_SECRET_KEY : process.env.STRIPE_TEST_SECRET_KEY;
  const prefix = stripeMode==='live' ? /^(sk|rk)_live_/ : /^(sk|rk)_test_/;
  return {
    supabaseUrl:process.env.SUPABASE_URL,
    supabaseKey:process.env.SUPABASE_PUBLISHABLE_KEY,
    stripeMode,
    stripeKey:prefix.test(candidate??'') ? candidate : null,
  };
}

export const json = (data, status=200) => Response.json(data,{
  status,
  headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},
});

export async function authenticate(request, settings) {
  const authorization=request.headers.get('authorization');
  if(!authorization?.startsWith('Bearer ')||!settings.supabaseUrl||!settings.supabaseKey) return null;
  const headers={apikey:settings.supabaseKey,authorization};
  const response=await fetch(new URL('/auth/v1/user',settings.supabaseUrl),{headers,signal:AbortSignal.timeout(5000)});
  if(!response.ok) return null;
  const user=await response.json();
  return user.id ? {user,headers} : null;
}

export async function studioRow(settings,account,patch) {
  const url=new URL('/rest/v1/studio_launches',settings.supabaseUrl);
  const headers={...account.headers};
  const options={headers,signal:AbortSignal.timeout(5000)};
  if(patch){
    url.searchParams.set('on_conflict','user_id');
    headers['Content-Type']='application/json';
    headers.Prefer='resolution=merge-duplicates,return=representation';
    options.method='POST';
    options.body=JSON.stringify({...patch,user_id:account.user.id});
  } else {
    url.searchParams.set('user_id',`eq.${account.user.id}`);
    url.searchParams.set('select','brief,test_checkout,live_checkout');
    url.searchParams.set('limit','1');
  }
  const result=await fetch(url,options);
  if(!result.ok) throw new Error(`Supabase HTTP ${result.status}.`);
  return (await result.json())[0]??null;
}

export async function storeCheckout(settings,account,column,id,expected) {
  if(!['live_checkout','test_checkout'].includes(column)) throw new Error('Colonne Stripe invalide.');
  const url=new URL('/rest/v1/studio_launches',settings.supabaseUrl);
  url.searchParams.set('user_id',`eq.${account.user.id}`);
  url.searchParams.set(column,expected?`eq.${expected}`:'is.null');
  const result=await fetch(url,{
    method:'PATCH',
    headers:{...account.headers,'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify({[column]:id}),
    signal:AbortSignal.timeout(5000),
  });
  if(!result.ok) throw new Error(`Supabase HTTP ${result.status}.`);
  return (await result.json()).length===1;
}
