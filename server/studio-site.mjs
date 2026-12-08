import {eur,ideas as variants,questions,sanitizeSetup} from '../dist/launch-choices.mjs';
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes = {
  nuit:{label:'Nuit',background:'#10182c',surface:'#1b2a47',text:'#f0f4ff',muted:'#c1cde5',accent:'#a7f1de',button:'#10182c'},
  clair:{label:'Clair',background:'#f6f4ed',surface:'#ece8db',text:'#202524',muted:'#4f5954',accent:'#204c3e',button:'#fff'},
  contraste:{label:'Contraste',background:'#21182b',surface:'#34263e',text:'#fff4fb',muted:'#e4c5dd',accent:'#f8b1d1',button:'#21182b'},
};

export function cleanBrief(input) {
  const clean = (value,max) => typeof value==='string' ? value.trim().replace(/\s+/gu,' ').slice(0,max) : '';
  const brief = {name:clean(input?.name,55),offer:clean(input?.offer,160),audience:clean(input?.audience,85),theme:input?.theme};
  if (!brief.name || !brief.offer || !brief.audience || !Object.hasOwn(themes,brief.theme)) return null;
  const setup=sanitizeSetup(input.setup);
  if(variants.some(({id})=>id===input.suggestedIdea)) brief.suggestedIdea=input.suggestedIdea;
  return setup?{...brief,setup}:brief;
}

export function siteBundle(brief,copy) {
  const {name,offer,audience,theme}=brief;
  const {background,surface,text,muted,accent,button}=themes[theme];
  const safeName=escape(name),safeOffer=escape(copy?.intro??offer),safeAudience=escape(audience);
  const setup=brief.setup;
  const format=variants.find(item=>item.id===(setup?.idea??brief.suggestedIdea));
  const headline=escape(copy?.headline??name);
  const section=escape(copy?.section??format?.name??'Un premier essai en trois étapes');
  const points=copy?[copy.point1,copy.point2,copy.point3]:[
    'Pars d’une tâche que tu répètes et note comment tu la fais aujourd’hui.',
    format?.description??`Essaye ${name} sur cette tâche et observe où tu gagnes du temps.`,
    'Garde un exemple de résultat et note ce qui reste à améliorer.',
  ];
  const file=(name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'mon-site')+'.html';
  const html=`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${safeOffer}">
<title>${safeName}</title>
<style>
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;color:${text};background:${background};font:16px/1.65 system-ui,sans-serif}a{color:inherit}h1,h2,h3,p{margin-top:0}h1,h2,h3{line-height:1.08;letter-spacing:-.04em}h1{font-size:clamp(3.2rem,10vw,8rem);margin-bottom:15px;overflow-wrap:anywhere}h2{font-size:clamp(1.8rem,4vw,3rem)}.wrap{width:min(1050px,calc(100% - 36px));margin-inline:auto}.nav{display:flex;justify-content:space-between;align-items:center;gap:10px;padding-block:19px;border-bottom:1px solid ${surface}}.brand{font-weight:800;text-decoration:none}.hero{position:relative;isolation:isolate;overflow:hidden;padding:clamp(55px,12vw,142px) 0}.hero::before{content:'';position:absolute;z-index:-1;right:0;top:0;width:66%;height:100%;opacity:.3;background:radial-gradient(ellipse at center,${accent},transparent 68%);animation:glow 6s ease-in-out alternate infinite}.hero p{font-size:clamp(1.05rem,2.5vw,1.4rem);max-width:33em;color:${muted};overflow-wrap:anywhere}.button{padding:10px 16px;border-radius:9px;display:inline-block;background:${accent};color:${button};font-weight:750;text-decoration:none}.section{padding-block:42px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.tile{padding:16px;border-radius:14px;background:${surface}}.tile p,.foot{color:${muted}}.tile h3{font-size:1.12rem;margin-bottom:8px}.foot{border-top:1px solid ${surface};padding-block:17px}.hero .wrap{animation:entry .6s cubic-bezier(.2,.65,.25,1) both}@keyframes glow{to{transform:translate(-10%,13%) scale(1.16)}}@keyframes entry{from{opacity:0;transform:translateY(12px)}}@media(max-width:650px){.grid{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.hero::before,.hero .wrap{animation:none}}
</style>
</head>
<body id="haut">
<header class="nav wrap"><a class="brand" href="#haut">${safeName}</a><a href="#methode">La méthode</a></header>
<main><section class="hero"><div class="wrap">
<p>Conçu pour ${safeAudience}</p><h1>${headline}</h1><p>${safeOffer}</p><a class="button" href="#methode">Découvrir le projet</a>
</div></section>
<section class="wrap section" id="methode"><h2>${section}</h2><div class="grid">${points.map((point,i)=>`<article class="tile"><h3>${['Point de départ','Premier essai','Ce qui change'][i]}</h3><p>${escape(point)}</p></article>`).join('')}</div></section>
</main><footer class="foot wrap">${safeName}</footer></body></html>`;
  const answers=setup?Object.fromEntries(questions.slice(1).map(({key,choices})=>[key,choices.find(([id])=>id===setup[key])[1]])):{};
  const core={
    original:'Crée un écran de saisie centré sur une tâche métier, un résultat actionnable et un historique des exécutions. Prévois une donnée d’exemple et des validations de formulaire.',
    dashboard:'Crée une liste filtrable avec échéances et statuts, une fiche modifiable et une vue synthétique. Prévois un état vide et des données de démonstration identifiées.',
    assistant:'Crée un parcours guidé avec une étape par écran, une reprise du brouillon, un résultat copiable et une action de correction. Prévois un exemple de parcours complet.',
  }[format?.id]??'Propose une fonctionnalité centrale, son état vide et un exemple d’utilisation.';
  const context=[
    `Projet « ${name} ».`,
    `Client cible : ${audience}.`,
    `Problème et proposition de valeur : ${offer}.`,
    format?`Idée retenue : ${format.name}. ${format.description}`:'',
    setup?`Objectif choisi : ${eur(setup.goal)} par mois. Prix à tester : ${answers.price}. Moyen d’encaissement envisagé : ${answers.provider}.`:'',
    setup?`Échéance : ${answers.deadline.toLowerCase()}. Temps disponible : ${answers.time.toLowerCase()}. ${setup.help==='yes'?'Privilégie une première version prête à tester.':'Décris les points que je peux personnaliser moi-même.'}`:'',
    `Direction visuelle : ${themes[theme].label.toLowerCase()}.`,
  ].filter(Boolean).join('\n');
  const prompt = (title,task,checks)=>({
    title,text:`Tu m’aides à développer mon micro-SaaS. Pars du HTML joint ou des fichiers existants.\n\n${context}\n\nTa mission\n${task}\n\nVérifications attendues\n${checks}`,
  });
  const prompts=[
    prompt('Construire le MVP',`Construis un MVP utilisable de ${name}. ${core} Décris les écrans, les données à conserver et le parcours de bout en bout. Commence par la fonctionnalité qui tient dans mon échéance.`,'Fais tourner le parcours principal sur mobile. Livre les fichiers modifiés, les étapes de lancement et une courte liste de tests.'),
    prompt('Améliorer la page',`Réécris le titre, la démonstration et l’appel à l’action pour ${audience}. Montre comment la page tient la promesse « ${offer} » et ajoute un formulaire d’intérêt avec états de succès et d’erreur.`,'Vérifie le contraste, la navigation clavier, le formulaire et la version mobile. Identifie les exemples et les chiffres hypothétiques.'),
    prompt('Intégrer Stripe',`Ajoute Stripe Checkout côté serveur pour l’offre de ${name}, avec ${answers.price??'le prix retenu'} comme hypothèse à valider. Utilise le mode test et indique les prérequis d’un compte Stripe professionnel. Sépare l’encaissement de l’éventuel compte de versement${answers.provider?` (${answers.provider} est une préférence à vérifier)`:''}.`,'Garde les prix côté serveur. Vérifie les signatures des webhooks et le bon propriétaire de l’achat. Teste le succès, le refus, le paiement en attente et la réception répétée du même événement. Liste les variables sans valeurs secrètes.'),
    prompt('Intégrer l’API OpenAI',`Propose une tâche IA utile au public de ${name} et cohérente avec cette fonctionnalité : ${core} Ajoute une route serveur avec Responses API, une réponse structurée, un modèle économique, une limite de tokens et un quota par compte.`,'Garde OPENAI_API_KEY côté serveur. Simule un résultat valide, une erreur fournisseur et un quota atteint. Donne une alternative utilisable si l’IA est indisponible.'),
    prompt('Intégrer Supabase',`Ajoute Google Sign-In et la persistance nécessaire à ${name}. ${core} Fournis une migration SQL avec tables, associations au propriétaire et politiques RLS.`,'Vérifie avec deux comptes que chacun accède uniquement à ses données. Fournis les variables d’environnement et les étapes de test sans inclure de clés privées.'),
  ];
  const ideas=[
    {title:'Montrer le problème en 20 secondes',text:`Pour ${audience}, filme une tâche visée par « ${offer} ». Montre le moment où elle devient pénible, puis pose une question sur leur façon actuelle de la gérer.`},
    {title:'Faire une démo sur un seul exemple',text:`Présente ${name} sur un cas simple que ${audience} peuvent reconnaître. Montre le point de départ, l’action réalisée et le résultat, sans annoncer de gain chiffré non testé.`},
    {title:'Comparer deux façons de travailler',text:`Fais un carrousel avec une méthode manuelle et la proposition de ${name} : « ${offer} ». Termine par une question pour recueillir les objections.`},
    {title:'Partager une décision de création',text:`Explique une fonctionnalité que tu as laissée de côté pour rendre ${name} plus simple. Demande à ${audience} ce qui leur manquerait dans la première version.`},
    {title:'Recruter les premiers testeurs',text:`Cherche trois personnes parmi ${audience} qui rencontrent le problème décrit par « ${offer} ». Propose-leur un essai guidé et une question précise à laquelle répondre après le test.`},
  ];
  const deadline={today:'Aujourd’hui',week:'Cette semaine',month:'Dans le mois'}[setup?.deadline];
  const duration={'15':'15 minutes','30':'30 minutes','60':'une heure',day:'une journée'}[setup?.time];
  const provider={paypal:'PayPal',revolut:'Revolut',boursobank:'BoursoBank',pixpay:'Pixpay'}[setup?.provider];
  const plan=[
    {title:'Sélectionne un cas pilote',text:`Choisis une tâche à observer chez trois personnes du public visé : ${audience}.${duration?` Réserve ${duration} pour ce premier test.`:''}`},
    {title:'Publie et partage ta page',text:`${deadline?deadline+', publie':'Publie'} le HTML de ${name} et propose un entretien ou un essai au public visé.${setup?.help==='no'?' Relis et adapte la page avant de la partager.':''}`},
    {title:'Teste le tarif par client',text:`Présente ${setup?.price??'le tarif choisi'} ${setup?'€ ':''}comme une hypothèse de prix. Compare les réponses et relève les objections.${provider?` Vérifie que ton offre ${provider} accepte les encaissements professionnels avant de la connecter.`:''}`},
    {title:'Décide de la prochaine itération',text:'Note les inscriptions réelles, les demandes récurrentes et les paiements confirmés avant de réviser le produit.'},
  ];
  if(copy?.contentIdeas) ideas.forEach((item,i)=>{item.text=copy.contentIdeas[i];});
  if(copy?.actions) plan.forEach((item,i)=>{item.text=`${copy.actions[i]} ${item.text}`;});
  return {html,file,prompts,ideas,plan};
}
