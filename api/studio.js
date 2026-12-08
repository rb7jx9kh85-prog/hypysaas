import {authenticate,config,json,studioRow} from '../server/runtime.mjs';
import {cleanBrief,siteBundle} from '../server/studio-site.mjs';
import {checkoutColumn,paidStudio,verifiedSession} from '../server/studio-payment.mjs';
import {existingCopy,generateCopy,generateProject} from '../server/studio-ai.mjs';
import {catalog} from '../dist/catalog.mjs';
import {ideas,sanitizeSetup} from '../dist/launch-choices.mjs';

const sectors={local:'commerces locaux',creator:'créateurs de contenu',solo:'indépendants',student:'associations étudiantes'};
const suggestedFormat={local:'original',creator:'original',solo:'dashboard',student:'assistant'};
function editorialProject(sector,priority,exclude) {
  const projects=catalog.filter(item=>item.sector===sector&&item.name!==exclude);
  const selected=projects[priority==='dashboard'?1:priority==='assistant'?2:0]??projects[0];
  return {name:selected.name,audience:selected.target,offer:selected.summary,theme:'nuit',suggestedIdea:priority??suggestedFormat[sector]};
}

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
      const automatic=params.get('action')==='auto' && request.method==='POST';
      let row=await studioRow(settings,account);
      if(automatic&&(!cleanBrief(row?.brief)||input?.restart===true)){
        const sector=Object.hasOwn(sectors,input?.sector)?input.sector:'solo';
        const priority=ideas.some(({id})=>id===input?.priority)?input.priority:null;
        const exclude=cleanBrief(row?.brief)?.name;
        const generated=await generateProject(settings,account,{sector:sectors[sector],priority,exclude});
        const brief=generated?cleanBrief(generated):editorialProject(sector,priority,exclude);
        row=await studioRow(settings,account,{brief});
      } else if(request.method==='POST'&&!launching&&!automatic){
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
      if(brief.suggestedIdea){
        copy=await existingCopy(settings,account,brief).catch(()=>null);
      } else if(unlocked&&brief.setup){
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
      const preview=brief.suggestedIdea?{headline:copy?.headline,offer:copy?.intro}:undefined;
      return json({project,preview,unlocked,subscription:unlocked&&checkout.mode==='subscription',
        plan:unlocked?checkout.metadata.plan:undefined,source:copy?'openai':'local',
        bundle:unlocked&&brief.setup?bundle:undefined});
    } catch {
      return json({error:'Le studio est temporairement indisponible. Réessaie dans un instant.'},502);
    }
  },
};
