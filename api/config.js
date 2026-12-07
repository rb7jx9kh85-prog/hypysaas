import {config, json} from '../server/runtime.mjs';

export default {
  fetch(request) {
    if (request.method !== 'GET') return json({error:'Méthode non autorisée.'},405);
    const {supabaseUrl,supabaseKey,stripeKey} = config();
    return json({supabaseUrl,supabaseKey,stripeTestEnabled:Boolean(stripeKey&&supabaseUrl&&supabaseKey)});
  },
};
