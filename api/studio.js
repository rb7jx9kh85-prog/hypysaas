import {authenticate,config,json,studioRow} from '../server/runtime.mjs';
import {cleanBrief,siteBundle} from '../server/studio-site.mjs';
import {checkoutColumn,paidStudio,verifiedSession} from '../server/studio-payment.mjs';
import {existingCopy,generateCopy} from '../server/studio-ai.mjs';
import {sanitizeSetup} from '../dist/launch-choices.mjs';

export default {
  async fetch(request) {
    if (!['GET','POST'].includes(request.method)) return json({error:'Méthode non autorisée.'},405);
    const settings=config();
    try {
      const account=await authenticate(request,settings);
      if(!account) return json({error:'Connecte-toi pour ouvrir ton studio.'},401);
      const params=new URL(request.url).searchParams;
      const input=request.method==='POST'?await request.json().catch(()=>null):null;
      const launching=params.get('action')==='launch' && request.method==='POST';
      let row=await studioRow(settings,account);
      if(request.method==='POST'&&!launching){
        const brief=cleanBrief(input);
        if(!brief) return json({error:'Renseigne le nom, le public et la promesse de ton projet.'},400);
        delete brief.setup;
        const previous=cleanBrief(row?.brief);
        if(input.restart!==true&&previous?.setup&&['name','audience','offer','theme'].every(key=>brief[key]===previous[key])) brief.setup=previous.setup;
        row=await studioRow(settings,account,{brief});
      }
      let brief=cleanBrief(row?.brief);
      if(!brief) return json({project:null,unlocked:false});
      const checkout=await verifiedSession(settings,account,row[checkoutColumn(settings)]);
      const unlocked=paidStudio(checkout);
      if(launching){
        if(!unlocked) return json({error:'Le lancement nécessite un paiement confirmé.'},402);
        const setup=sanitizeSetup(input);
        if(!setup) return json({error:'Vérifie les réponses du questionnaire.'},400);
        brief={...brief,setup};
        await studioRow(settings,account,{brief});
      }
      let copy=null;
      if(unlocked&&brief.setup){
        copy=launching?(await generateCopy(settings,account,brief)).copy:await existingCopy(settings,account,brief).catch(()=>null);
      }
      const bundle=siteBundle(brief,copy);
      if(params.get('download')==='html'){
        if(!unlocked) return json({error:'Le téléchargement nécessite un paiement confirmé.'},402);
        if(!brief.setup) return json({error:'Termine ton plan de lancement avant de télécharger.'},409);
        return new Response(bundle.html,{headers:{
          'Content-Type':'text/html; charset=utf-8',
          'Content-Disposition':`attachment; filename="${bundle.file}"`,
          'Cache-Control':'no-store',
          'X-Content-Type-Options':'nosniff',
        }});
      }
      const project={...brief,file:bundle.file};
      return json({project,unlocked,subscription:unlocked&&checkout.mode==='subscription',
        plan:unlocked?checkout.metadata.plan:undefined,source:copy?'openai':'local',
        bundle:unlocked&&brief.setup?bundle:undefined});
    } catch {
      return json({error:'Le studio est temporairement indisponible. Réessaie dans un instant.'},502);
    }
  },
};
