import {accountReady,client,googleSignIn,paymentMode,session,signOutAccount,testCheckout} from './account.mjs';

export const studioDraftKey='trndysaas.studio.draft';
const escape = text => String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=[
  ['month','1 mois','25 €','par mois'],
  ['quarter','3 mois','40 €','tous les 3 mois'],
  ['life','À vie','150 €','paiement unique'],
];
function progress(active) {
  const labels=['Ton projet','Aperçu','Téléchargement'];
  return `<ol class="studio-steps" aria-label="Progression">${labels.map((label,i)=>`<li ${i===active?'aria-current="step"':''} ${i<active?'data-done':''}><span aria-hidden="true">${i<active?'✓':i+1}</span>${label}</li>`).join('')}</ol>`;
}
const themes=[['nuit','Nuit'],['clair','Clair'],['contraste','Contraste']];
let screen='auto';
const draft=()=>{
  try { return JSON.parse(localStorage.getItem(studioDraftKey)); } catch { return null; }
};
const keep=value=>{
  try {
    if(value) localStorage.setItem(studioDraftKey,JSON.stringify(value));
    else localStorage.removeItem(studioDraftKey);
  } catch {}
};

function ideaForm(brief={}) {
  return `${progress(0)}<div class="studio-grid">
    <div class="studio-intro"><p class="eyebrow">Studio TrndySaaS</p><h1>Ton idée, prête à prendre forme.</h1>
    <p class="lead">Décris ton projet en trois phrases. Après la connexion, tu auras une première page à prévisualiser.</p>
    <ul class="studio-benefits"><li>Une page web que tu peux exporter en HTML</li><li>Des prompts pour améliorer la page et ajouter Stripe ou Supabase</li><li>Cinq idées de contenu pour trouver tes premiers testeurs</li></ul>
    <p class="small">Aperçu gratuit, sans carte. Export et ressources après paiement, à partir de 25 €.</p></div>
    <form id="studio-brief" class="card studio-form">
      <h2>Ton projet</h2>
      <label for="studio-name">Nom du projet</label><input id="studio-name" name="name" placeholder="Ex. Place Libre" maxlength="55" required value="${escape(brief.name)}">
      <label for="studio-audience">À qui s’adresse-t-il ?</label><input id="studio-audience" name="audience" placeholder="Ex. Les gérants de petits salons" maxlength="85" required value="${escape(brief.audience)}">
      <label for="studio-offer">Que leur apporte ton projet ?</label><textarea id="studio-offer" name="offer" placeholder="Ex. Remplis les créneaux qui se libèrent au dernier moment." maxlength="160" rows="3" required>${escape(brief.offer)}</textarea>
      <fieldset class="studio-themes"><legend>Ambiance du site</legend><div>${themes.map(([key,label])=>`<label><input name="theme" type="radio" value="${key}" ${(brief.theme??'nuit')===key?'checked':''}><span class="theme-chip theme-${key}">${label}</span></label>`).join('')}</div></fieldset>
      <button class="button" type="submit">${session?'Créer mon site':'Voir mon aperçu'}</button>
      <p class="small" role="status"></p>
    </form>
  </div>`;
}

function loginView(brief,notice) {
  return `${progress(1)}<div class="studio-login card"><p class="eyebrow">Étape 2 · Aperçu gratuit</p><h1>Crée ton compte pour voir ${escape(brief.name)}.</h1>
    <p class="lead">Après la connexion, on crée ton aperçu et on sauvegarde ton projet. Aucun paiement à cette étape.</p>
    <div class="actions"><button class="button" id="studio-google" ${client?'':'disabled'}>Continuer avec Google</button><button class="button secondary" id="studio-back">Modifier le projet</button></div>
    <p id="studio-message" class="small" role="status">${escape(notice || (accountReady&&!client?'La connexion est temporairement indisponible.':''))}</p></div>`;
}

function preview(brief) {
  const theme=themes.some(([key])=>key===brief.theme)?brief.theme:'nuit';
  return `<div class="studio-preview studio-skin-${theme}"><div class="studio-browser" aria-hidden="true"><i></i><i></i><i></i><span>Aperçu du site</span></div>
    <div class="studio-preview-hero"><p>Pour ${escape(brief.audience)}</p><h2>${escape(brief.name)}</h2><p>${escape(brief.offer)}</p><span class="studio-preview-action" aria-hidden="true">Découvrir le projet</span></div></div>`;
}

function plansView() {
  return `<form id="studio-plans" class="card studio-pay"><h2>Débloque le site et les ressources</h2><p>Choisis une formule pour télécharger le HTML, copier les prompts et obtenir tes cinq idées de contenu.</p>
    <fieldset class="studio-prices"><legend class="sr-only">Choisir une formule</legend>${options.map(([id,label,amount,term])=>`<label><input type="radio" name="plan" value="${id}" required><span><strong>${label}</strong><small>${term}</small></span><b>${amount}</b></label>`).join('')}</fieldset>
    <button type="submit" class="button" ${paymentMode?'':'disabled'}>${paymentMode==='test'?'Tester le paiement Stripe':'Continuer vers Stripe'}</button>
    <p class="small" role="status">${paymentMode==='test'?'Mode test Stripe. Aucun montant réel ne sera débité.':paymentMode?'Les formules 1 mois et 3 mois se renouvellent automatiquement. La formule À vie est un paiement unique.':'Les paiements sont en cours de configuration.'}</p></form>`;
}

function unlockedView(bundle, subscription) {
  return `<div class="card studio-resources"><h2>Ton site est prêt</h2><button id="studio-download" class="button">Télécharger le site HTML</button>${subscription?'<button id="studio-portal" class="button secondary">Gérer mon abonnement</button>':''}<p class="small" role="status" id="studio-download-status"></p>
    <section class="studio-resource-group"><h2>Prompts à copier</h2>${bundle.prompts.map(({title,text},i)=>`<details><summary>${escape(title)}</summary><p>${escape(text)}</p><button type="button" class="button secondary" data-copy="${i}">Copier ce prompt</button></details>`).join('')}<p id="studio-copy-status" class="small" role="status"></p></section>
    <section class="studio-resource-group"><h2>5 idées de contenu</h2><ol>${bundle.ideas.map(({title,text})=>`<li><strong>${escape(title)}</strong><p>${escape(text)}</p></li>`).join('')}</ol></section></div>`;
}

async function request(path, options={}) {
  const response=await fetch(path,{
    cache:'no-store',
    ...options,
    headers:{Authorization:`Bearer ${session?.access_token??''}`,...options.headers},
  });
  if(!response.ok){
    const data=await response.json().catch(()=>({}));
    throw new Error(data.error || 'Le studio est temporairement indisponible.');
  }
  return response;
}

export function mountStudio(main, notice='') {
  main.innerHTML='<section class="flow studio-flow"><div class="shell" id="studio-shell"></div></section>';
  const view=main.querySelector('#studio-shell');
  const rerender=()=>mountStudio(main,notice);
  const showForm=brief=>{
    view.innerHTML=ideaForm(brief??{});
    const form=view.querySelector('form');
    form.onsubmit=event=>{
      event.preventDefault();
      const brief=Object.fromEntries(new FormData(form));
      if(['name','audience','offer'].some(field=>!brief[field]?.trim())){
        form.querySelector('[role=status]').textContent='Remplis les trois champs pour continuer.';
        return;
      }
      keep(brief);
      screen='auto';
      rerender();
    };
  };
  if(screen==='edit'){showForm(draft());return;}
  if(!accountReady&&draft()){
    view.innerHTML='<p class="studio-loader" role="status">Chargement de ton espace…</p>';
    return;
  }
  if(!session){
    if(!draft()){showForm();return;}
    view.innerHTML=loginView(draft(),notice);
    view.querySelector('#studio-back').onclick=()=>{screen='edit';rerender();};
    view.querySelector('#studio-google').onclick=async event=>{
      const button=event.currentTarget;
      button.disabled=true;
      try{await googleSignIn();}
      catch{view.querySelector('#studio-message').textContent='Impossible d’ouvrir la connexion Google. Réessaie.';button.disabled=false;}
    };
    return;
  }

  view.innerHTML='<p class="studio-loader" role="status">Préparation de ton site…</p>';
  void (async()=>{
    try {
      let promptNotice=notice;
      const pending=draft();
      const callback=new URL(location.href);
      const checkoutId=callback.searchParams.get('checkout_session');
      if(checkoutId){
        try{
          const claimed=await (await request(`/api/checkout?session=${encodeURIComponent(checkoutId)}`)).json();
          promptNotice=claimed.paid?'Paiement confirmé. Ton site est débloqué.':'Le paiement est en cours de vérification.';
          if(claimed.paid){
            callback.searchParams.delete('checkout_session');
            history.replaceState(null,'',callback);
          }
        } catch {promptNotice='La confirmation Stripe est indisponible. Réessaie en revenant dans ton studio.';}
      }
      const result=await request('/api/studio',pending?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)}:{});
      const {project,unlocked,bundle,subscription}=await result.json();
      if(!view.isConnected) return;
      if(pending) keep(null);
      if(!project){showForm();return;}
      view.innerHTML=`${progress(unlocked?2:1)}<div class="studio-result-head"><div><p class="eyebrow">Ton espace de création</p><h1 tabindex="-1" id="studio-project-title">${escape(project.name)}</h1></div><div class="actions"><button id="studio-edit" type="button" class="button secondary">Modifier</button><button id="studio-signout" type="button" class="button secondary">Se déconnecter</button></div></div>
      <p class="small" role="status" id="studio-result-status">${escape(promptNotice)}</p>
      ${checkoutId&&!unlocked?'<button type="button" class="button secondary studio-check-payment" id="studio-check-payment">Revérifier le paiement</button>':''}
      <div class="studio-grid studio-result"><div>${preview(project)}${unlocked?'<iframe title="Aperçu complet du site généré" sandbox class="studio-frame"></iframe>':''}</div>${unlocked?unlockedView(bundle,subscription):plansView()}</div>`;
      if(pending||checkoutId) view.querySelector('#studio-project-title').focus({preventScroll:true});
      view.querySelector('#studio-edit').onclick=()=>{screen='edit';keep(project);rerender();};
      view.querySelector('#studio-signout').onclick=async()=>{
        try{await signOutAccount();}catch{view.querySelector('#studio-result-status').textContent='Déconnexion indisponible.';}
      };
      if(!unlocked){
        view.querySelector('#studio-check-payment')?.addEventListener('click',rerender);
        view.querySelector('#studio-plans').onsubmit=async event=>{
          event.preventDefault();
          const form=event.currentTarget;
          const button=form.querySelector('[type=submit]');
          button.disabled=true;
          try{await testCheckout(new FormData(form).get('plan'));}
          catch(error){form.querySelector('[role=status]').textContent=error.message;button.disabled=false;}
        };
        return;
      }
      view.querySelector('.studio-frame').srcdoc=bundle.html;
      view.querySelector('#studio-portal')?.addEventListener('click',async event=>{
        const button=event.currentTarget;
        button.disabled=true;
        try {
          const {url}=await (await request('/api/checkout',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'portal'}),
          })).json();
          location.assign(url);
        } catch(error) {
          view.querySelector('#studio-download-status').textContent=error.message;
          button.disabled=false;
        }
      });
      view.querySelector('#studio-download').onclick=async event=>{
        const button=event.currentTarget;
        button.disabled=true;
        const status=view.querySelector('#studio-download-status');
        try {
          const response=await request('/api/studio?download=html');
          const url=URL.createObjectURL(await response.blob());
          const link=document.createElement('a');
          link.href=url;link.download=project.file;link.click();
          setTimeout(()=>URL.revokeObjectURL(url),3000);
          status.textContent='Téléchargement lancé.';
        } catch(error){status.textContent=error.message;}
        finally{button.disabled=false;}
      };
      view.querySelectorAll('[data-copy]').forEach(button=>button.onclick=async()=>{
        const status=view.querySelector('#studio-copy-status');
        try{await navigator.clipboard.writeText(bundle.prompts[Number(button.dataset.copy)].text);status.textContent='Prompt copié.';}
        catch{status.textContent='Sélectionne le texte du prompt pour le copier.';}
      });
    } catch(error) {
      if(!view.isConnected) return;
      view.innerHTML=`<div class="card studio-login"><h1>Le studio est indisponible.</h1><p>${escape(error.message)}</p><button class="button" id="studio-retry">Réessayer</button></div>`;
      view.querySelector('#studio-retry').onclick=rerender;
    }
  })();
}
