import {config, json} from '../server/runtime.mjs';

export default {
  fetch(request) {
    if(request.method!=='GET') return json({error:'Méthode non autorisée.'},405);
    const {supabaseUrl,supabaseKey,stripeKey,stripeMode}=config();
    const enabled=Boolean(stripeKey&&supabaseUrl&&supabaseKey);
    const contact=process.env.STUDIO_SUPPORT_EMAIL;
    const studioSupportEmail=/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(contact??'')?contact:null;
    return json({supabaseUrl,supabaseKey,stripeMode:enabled?stripeMode:null,studioSupportEmail});
  },
};
