import {authenticate,config,json,studioRow} from '../server/runtime.mjs';
import {cleanBrief,siteBundle} from '../server/studio-site.mjs';
import {checkoutColumn,paidStudio,verifiedSession} from '../server/studio-payment.mjs';

export default {
  async fetch(request) {
    if (!['GET','POST'].includes(request.method)) return json({error:'Méthode non autorisée.'},405);
    const settings=config();
    try {
      const account=await authenticate(request,settings);
      if(!account) return json({error:'Connecte-toi pour ouvrir ton studio.'},401);
      const params=new URL(request.url).searchParams;
      let row=await studioRow(settings,account);
      if(request.method==='POST'){
        const brief=cleanBrief(await request.json().catch(()=>null));
        if(!brief) return json({error:'Renseigne le nom, le public et la promesse de ton projet.'},400);
        row=await studioRow(settings,account,{brief});
      }
      const brief=cleanBrief(row?.brief);
      if(!brief) return json({project:null,unlocked:false});
      const checkout=await verifiedSession(settings,account,row[checkoutColumn(settings)]);
      const unlocked=paidStudio(checkout);
      const bundle=siteBundle(brief);
      if(params.get('download')==='html'){
        if(!unlocked) return json({error:'Le téléchargement nécessite un paiement confirmé.'},402);
        return new Response(bundle.html,{headers:{
          'Content-Type':'text/html; charset=utf-8',
          'Content-Disposition':`attachment; filename="${bundle.file}"`,
          'Cache-Control':'no-store',
          'X-Content-Type-Options':'nosniff',
        }});
      }
      const project={...brief,file:bundle.file};
      return json({project,unlocked,subscription:unlocked&&checkout.mode==='subscription',bundle:unlocked?bundle:undefined});
    } catch {
      return json({error:'Le studio est temporairement indisponible. Réessaie dans un instant.'},502);
    }
  },
};
