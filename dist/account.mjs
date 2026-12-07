let initialized;
export let client;
export let session;
export let paymentsAvailable = false;
export let accountReady = false;

export function initAccount(onChange) {
  initialized ??= (async()=>{
    let callback = new URL(location.href);
    const oauthError = callback.searchParams.get('error_description');
    if (oauthError) {
      for (const field of ['error','error_code','error_description','code']) callback.searchParams.delete(field);
      callback.hash='espace';
      history.replaceState(null,'',callback);
    } else if (callback.searchParams.has('code') && !callback.hash) {
      callback.hash='espace';
      history.replaceState(null,'',callback);
    }
    try {
      const response=await fetch('/api/config',{cache:'no-store'});
      if(!response.ok) throw new Error('Configuration indisponible.');
      const {supabaseUrl,supabaseKey,stripeTestEnabled}=await response.json();
      if(!supabaseUrl||!supabaseKey) return;
      const {createClient}=await import('/vendor/supabase.mjs');
      client=createClient(supabaseUrl,supabaseKey,{auth:{flowType:'pkce'}});
      const {data}=await client.auth.getSession();
      session=data.session;
      paymentsAvailable=Boolean(stripeTestEnabled);
      client.auth.onAuthStateChange((_event,nextSession)=>{
        const changed=session?.user.id!==nextSession?.user.id;
        session=nextSession;
        if(changed) queueMicrotask(()=>onChange());
      });
    } finally {
      accountReady=true;
      onChange(oauthError?'La connexion Google a été annulée ou refusée. Réessaie avec un compte autorisé.':'');
    }
  })().catch(()=>{});
  return initialized;
}

export async function googleSignIn() {
  if(!client) throw new Error('Connexion indisponible pour le moment.');
  const {error}=await client.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:'https://www.trndysaas.com/'},
  });
  if(error) throw error;
}

export async function signOutAccount() {
  const {error}=await client.auth.signOut({scope:'local'});
  if(error) throw error;
}

export async function cloudProgress() {
  const {data,error}=await client.from('launch_progress')
    .select('state,updated_at').eq('user_id',session.user.id).maybeSingle();
  if(error) throw error;
  return data;
}

export async function saveProgress(state) {
  const {error}=await client.from('launch_progress').upsert({
    user_id:session.user.id,
    state:{...state,journey:{...state.journey,signedOut:false}},
    updated_at:new Date().toISOString(),
  });
  if(error) throw error;
}

export async function testCheckout(plan) {
  if(!session) throw new Error('Connecte-toi avec Google avant de tester le paiement.');
  const response=await fetch('/api/checkout',{
    method:'POST',
    headers:{Authorization:`Bearer ${session.access_token}`,'Content-Type':'application/json'},
    body:JSON.stringify({plan}),
  });
  const data=await response.json();
  if(!response.ok) throw new Error(data.error);
  location.assign(data.url);
}

export async function checkoutStatus(id) {
  const response=await fetch(`/api/checkout?session=${encodeURIComponent(id)}`,{
    headers:{Authorization:`Bearer ${session.access_token}`},
  });
  return response.ok ? response.json() : null;
}
