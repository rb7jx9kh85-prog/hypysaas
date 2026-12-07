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
  return brief;
}

export function siteBundle(brief) {
  const {name,offer,audience,theme}=brief;
  const {background,surface,text,muted,accent,button}=themes[theme];
  const safeName=escape(name),safeOffer=escape(offer),safeAudience=escape(audience);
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
<p>Conçu pour ${safeAudience}</p><h1>${safeName}</h1><p>${safeOffer}</p><a class="button" href="#methode">Découvrir le projet</a>
</div></section>
<section class="wrap section" id="methode"><h2>Un premier essai en trois étapes</h2><div class="grid"><article class="tile"><h3>Choisis un cas concret</h3><p>Pars d’une tâche que tu répètes et note comment tu la fais aujourd’hui.</p></article><article class="tile"><h3>Teste sur ce cas</h3><p>Essaye ${safeName} sur cette tâche et observe où tu gagnes du temps.</p></article><article class="tile"><h3>Relève ce qui change</h3><p>Garde un exemple de résultat et note ce qui reste à améliorer.</p></article></div></section>
</main><footer class="foot wrap">${safeName}</footer></body></html>`;
  const context=`Contexte : le site « ${name} » aide ${audience}. Proposition : ${offer}.`;
  const prompts=[
    {title:'Améliorer la page',text:`${context} Analyse le fichier HTML joint. Réécris le titre, améliore le parcours mobile et ajoute un formulaire d’intérêt avec états de succès et d’erreur. Conserve les couleurs ${themes[theme].label.toLowerCase()} et précise comment vérifier l’accessibilité. Livre le HTML complet.`},
    {title:'Intégrer Stripe',text:`${context} Transforme la page statique jointe en application avec une fonction serveur Stripe Checkout. Garde les prix côté serveur, utilise le sandbox, valide le webhook côté serveur et n’active l’accès après paiement qu’une fois la transaction vérifiée. Décris les variables d’environnement et les tests, sans inclure de clés.`},
    {title:'Intégrer Supabase',text:`${context} Ajoute une connexion Google avec Supabase et un tableau de bord où chacun voit uniquement ses données. Fournis la migration SQL, les règles RLS par propriétaire, les variables d’environnement publiques et le test de séparation entre deux comptes. Garde toute clé privilégiée côté serveur.`},
  ];
  const ideas=[
    {title:'Montrer le problème en 20 secondes',text:`Pour ${audience}, filme une tâche visée par « ${offer} ». Montre le moment où elle devient pénible, puis pose une question sur leur façon actuelle de la gérer.`},
    {title:'Faire une démo sur un seul exemple',text:`Présente ${name} sur un cas simple que ${audience} peuvent reconnaître. Montre le point de départ, l’action réalisée et le résultat, sans annoncer de gain chiffré non testé.`},
    {title:'Comparer deux façons de travailler',text:`Fais un carrousel avec une méthode manuelle et la proposition de ${name} : « ${offer} ». Termine par une question pour recueillir les objections.`},
    {title:'Partager une décision de création',text:`Explique une fonctionnalité que tu as laissée de côté pour rendre ${name} plus simple. Demande à ${audience} ce qui leur manquerait dans la première version.`},
    {title:'Recruter les premiers testeurs',text:`Cherche trois personnes parmi ${audience} qui rencontrent le problème décrit par « ${offer} ». Propose-leur un essai guidé et une question précise à laquelle répondre après le test.`},
  ];
  return {html,file,prompts,ideas};
}
