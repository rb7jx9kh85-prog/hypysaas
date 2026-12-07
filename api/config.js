import {config, json} from '../server/runtime.mjs';

export default {
  fetch(request) {
    if(request.method!=='GET') return json({error:'Méthode non autorisée.'},405);
    const {supabaseUrl,supabaseKey,stripeKey,stripeMode}=config();
    const enabled=Boolean(stripeKey&&supabaseUrl&&supabaseKey);
    return json({supabaseUrl,supabaseKey,stripeMode:enabled?stripeMode:null,stripeTestEnabled:enabled&&stripeMode==='test'});
  },
};
