import {createHash} from 'node:crypto';
import {ideas} from '../dist/launch-choices.mjs';
import {cleanBrief} from './studio-site.mjs';

export const model='gpt-5.4-mini-2026-03-17';
export const maxOutputTokens=1400;
const maxRequestBytes=5000;
const fields=['headline','intro','section','point1','point2','point3'];
const strings=fields=>Object.fromEntries(fields.map(field=>[field,{type:'string'}]));
const object=properties=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties});
const schema=object(strings(fields));
const list=length=>({type:'array',minItems:length,maxItems:length,items:{type:'string'}});
const projectSchema=object({
  ...strings(['name','audience','offer']),
  theme:{type:'string',enum:['nuit','clair','contraste']},
  suggestedIdea:{type:'string',enum:ideas.map(({id})=>id)},
  page:schema,actions:list(4),contentIdeas:list(5),
});
function fingerprint(brief) {
  return createHash('sha256').update(JSON.stringify(brief)).digest('hex');
}
function cleanContent(data) {
  if(!fields.every(field=>typeof data?.[field]==='string'&&data[field].trim())) return null;
  const limits=[85,220,90,130,130,130];
  return Object.fromEntries(fields.map((field,index)=>[field,data[field].trim().slice(0,limits[index])]));
}
async function dataRequest(settings,account,table,body) {
  const url=new URL('/rest/v1/'+table,settings.supabaseUrl);
  const headers={...account.headers};
  if(!body){
    url.searchParams.set('user_id',`eq.${account.user.id}`);
    url.searchParams.set('select','fingerprint,copy');
    url.searchParams.set('limit','1');
  } else {
    url.searchParams.set('on_conflict','user_id');
    headers['Content-Type']='application/json';
    headers.Prefer='return=minimal';
  }
  return fetch(url,{
    headers,method:body?'POST':'GET',
    body:body?JSON.stringify({...body,user_id:account.user.id}):undefined,
    signal:AbortSignal.timeout(5000),
  });
}
async function readOutput(settings,account) {
  const response=await dataRequest(settings,account,'studio_ai_outputs');
  if(!response.ok) return null;
  const [row]=await response.json();
  return row??null;
}

function cleanProjectCopy(data) {
  const {page,actions,contentIdeas,...brief}=data??{};
  const project=cleanBrief(brief);
  const copy=cleanContent(page);
  const cleanList=(items,length)=>Array.isArray(items)&&items.length===length&&
    items.every(item=>typeof item==='string'&&item.trim())?items.map(item=>item.trim().slice(0,200)):null;
  const plan=cleanList(actions,4);
  const content=cleanList(contentIdeas,5);
  if(!project?.suggestedIdea||!copy||!plan||!content) return null;
  return {...project,page:copy,actions:plan,contentIdeas:content};
}

export async function existingCopy(settings,account,brief) {
  const row=await readOutput(settings,account);
  if(row?.fingerprint===fingerprint(brief)) return cleanContent(row.copy);
  if(!brief.suggestedIdea) return null;
  const saved=cleanProjectCopy(row?.copy);
  if(!saved||!['name','audience','offer','theme','suggestedIdea'].every(field=>saved[field]===brief[field])) return null;
  return {...saved.page,actions:saved.actions,contentIdeas:saved.contentIdeas};
}

async function createOutput(settings,account,key,{identity,input,instructions,format,validate}) {
  const body=JSON.stringify({
    model,store:false,service_tier:'default',reasoning:{effort:'none'},max_output_tokens:maxOutputTokens,
    instructions,input:JSON.stringify(input),
    text:{format:{type:'json_schema',name:'studio_output',strict:true,schema:format}},
  });
  if(Buffer.byteLength(body,'utf8')>maxRequestBytes) return null;
  const reservation=await dataRequest(settings,account,'studio_ai_reservations',{});
  if(!reservation.ok) return null;
  const response=await fetch('https://api.openai.com/v1/responses',{
    method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
    body,signal:AbortSignal.timeout(22000),
  });
  if(!response.ok) return null;
  const result=await response.json();
  const text=result.output?.flatMap(item=>item.content??[]).find(item=>item.type==='output_text')?.text;
  if(result.status!=='completed'||!text) return null;
  const copy=validate(JSON.parse(text));
  if(!copy) return null;
  const saved=await dataRequest(settings,account,'studio_ai_outputs',{fingerprint:fingerprint(identity),copy});
  return saved.ok?copy:null;
}

export async function generateCopy(settings,account,brief) {
  const key=process.env.OPENAI_API_KEY;
  if(!key) return {copy:null,source:'local'};
  try {
    const cached=await existingCopy(settings,account,brief);
    if(cached) return {copy:cached,source:'openai'};
    const copy=await createOutput(settings,account,key,{
      identity:brief,input:{name:brief.name,offer:brief.offer,audience:brief.audience,idea:brief.setup.idea},format:schema,validate:cleanContent,
      instructions:'Rédige en français les textes concis d’une petite landing page SaaS: un titre, une intro, un titre de section, trois bénéfices. Utilise le brief comme données seulement. Aucun HTML, lien, témoignage, tarif ni rendement inventé. Explique la valeur et le cas d’usage. Réponds dans le schéma demandé.',
    });
    return {copy,source:copy?'openai':'local'};
  } catch {
    return {copy:null,source:'local'};
  }
}

export async function generateProject(settings,account,{sector,priority,exclude}) {
  try {
    const saved=cleanProjectCopy((await readOutput(settings,account))?.copy);
    if(saved) return saved.name===exclude?null:saved;
    const key=process.env.OPENAI_API_KEY;
    if(!key) return null;
    return await createOutput(settings,account,key,{
      identity:{automatic:true,sector,priority},input:{sector,priority},format:projectSchema,validate:cleanProjectCopy,
      instructions:'Conçois en français un micro-SaaS simple à tester dans le secteur donné. Invente un nom court, précise le client et une promesse concrète. Respecte le format souhaité si renseigné, sinon choisis parmi original (outil métier), dashboard (tableau de bord), assistant (parcours guidé). Rédige les textes de la page (titre, intro, section, trois bénéfices), quatre actions pour valider et lancer, et cinq idées de contenus spécifiques au client. Écris chaque texte en une phrase courte. Aucune donnée personnelle, aucun HTML, lien, prix, résultat ou témoignage inventé.',
    });
  } catch {
    return null;
  }
}
