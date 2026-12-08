import {buildAnimation,clearLaunchDraft,mountLaunch,scriptBatch} from './launch-wizard.mjs';
import {eur,scenario,studioIntake} from './launch-choices.mjs';
import {accountReady,client,googleSignIn,paymentMode,session,signOutAccount,supportEmail,testCheckout} from './account.mjs';

export const studioDraftKey='trndysaas.studio.draft';
const restartKey='trndysaas.studio.restart';
const intakeKey='trndysaas.studio.intake';
const escape = text => String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=[
  ['month','1 mois','25 €','par mois','0,83 € / jour','Idées, site HTML et prompts d’intégration'],
  ['quarter','3 mois','40 €','tous les 3 mois','0,44 € / jour','Site HTML, prompts et 30 scripts vidéo marketing'],
  ['life','À vie','150 €','paiement unique','Sans renouvellement','Site HTML, plan A à Z et séries de scripts vidéo à la demande'],
];
function progress(active) {
  const labels=['Projet','Aperçu','Formule','Lancement'];
  return `<ol class="studio-steps" aria-label="Progression">${labels.map((label,i)=>`<li ${i===active?'aria-current="step"':''} ${i<active?'data-done':''}><span aria-hidden="true">${i<active?'✓':i+1}</span>${label}</li>`).join('')}</ol>`;
}
const themes=[['nuit','Nuit'],['clair','Clair'],['contraste','Contraste']];
const draft=()=>{
  try { return JSON.parse(localStorage.getItem(studioDraftKey)); } catch { return null; }
};
const keep=value=>{
  try {
    if(value) localStorage.setItem(studioDraftKey,JSON.stringify(value));
    else localStorage.removeItem(studioDraftKey);
  } catch {}
};

function intakeDraft() {
  try { return JSON.parse(localStorage.getItem(intakeKey)); } catch { return null; }
}

function clearIntake() {
  try { localStorage.removeItem(intakeKey); } catch {}
}

function intakeForm(view,onCreate) {
  const answers=intakeDraft()??{};
  let step=answers.sector?1:0;
  const render=(focus=false)=>{
    const {key,title,options}=studioIntake[step];
    view.innerHTML=`${progress(0)}<div class="studio-grid studio-start">
      <div class="studio-intro"><p class="eyebrow">Studio TrndySaaS</p><h1>Ton premier site, prêt à tester.</h1>
      <p class="lead">Réponds à deux questions. Le studio choisit une idée de micro-SaaS, trouve son nom et prépare la page et le plan de lancement.</p>
      <p class="small">Aperçu gratuit. Export HTML, plan et prompts après paiement.</p>
      <a class="studio-text-link" href="/clip">Simuler mon objectif</a></div>
      <form id="studio-intake" class="card studio-form">
      <div class="studio-intake-step"><span>Question ${step+1} sur ${studioIntake.length}</span><progress class="bar" aria-label="Progression du brief" value="${step+1}" max="${studioIntake.length}"></progress></div>
      <h2 tabindex="-1">${title}</h2>
      <fieldset class="launch-options"><legend class="sr-only">${title}</legend>${options.map(([id,label],index)=>`<label>
      <input type="radio" name="answer" value="${id}" required ${answers[key]===id?'checked':''}>
      <span class="launch-icon" aria-hidden="true">${['↗','▦','○','◈','✦'][index]}</span><strong>${label}</strong></label>`).join('')}</fieldset>
      <div class="actions">${step?'<button class="button secondary" type="button" id="intake-back">Retour</button>':''}
      <button class="button" type="submit">${step?'Créer mon projet ✦':'Continuer'}</button></div>
      </form></div>`;
    const form=view.querySelector('form');
    form.querySelector('#intake-back')?.addEventListener('click',()=>{step--;render(true);});
    if(focus) form.querySelector('h2').focus();
    form.onsubmit=event=>{
      event.preventDefault();
      const answer=new FormData(form).get('answer');
      if(!options.some(([id])=>id===answer)) return;
      answers[key]=answer;
      try { localStorage.setItem(intakeKey,JSON.stringify(answers)); } catch {}
      if(step===studioIntake.length-1) onCreate(answers);
      else {step++;render(true);}
    };
  };
  render();
}

function loginView(brief,notice) {
  return `${progress(1)}<div class="studio-login card"><p class="eyebrow">Étape 2 · Aperçu gratuit</p><h1>${brief.automatic?'Connecte-toi pour créer ton projet.':`Crée ton compte pour voir ${escape(brief.name)}.`}</h1>
    <p class="lead">Dès ta connexion, le studio prépare ton idée et ton aperçu gratuit.</p>
    <div class="actions"><button class="button studio-google" id="studio-google" ${client?'':'disabled'}><span class="studio-google-mark" aria-hidden="true">G</span>Continuer avec Google</button><button class="button secondary" id="studio-back" >Revenir aux questions</button></div>
    <p id="studio-message" class="small" role="status">${escape(notice || (accountReady&&!client?'La connexion est temporairement indisponible.':''))}</p></div>`;
}

function preview(brief,copy) {
  const theme=themes.some(([key])=>key===brief.theme)?brief.theme:'nuit';
  return `<div class="studio-preview studio-skin-${theme}"><div class="studio-browser" aria-hidden="true"><i></i><i></i><i></i><span>Aperçu du site</span></div>
    <div class="studio-preview-hero"><p>Pour ${escape(brief.audience)}</p><h2>${escape(copy?.headline??brief.name)}</h2><p>${escape(copy?.offer??brief.offer)}</p><span class="studio-preview-action" aria-hidden="true">Découvrir le projet</span></div></div>`;
}

function plansView() {
  const guarantee=paymentMode==='live'&&supportEmail
    ?`Si ton site ou ton plan d’action manque, <a href="mailto:${escape(supportEmail)}">signale-le dans les 48 h</a> pour demander le remboursement.`
    :'Un site HTML et un plan d’action sont inclus. La garantie de remboursement sera présentée à l’ouverture des paiements réels.';
  return `<form id="studio-plans" class="card studio-pay"><aside class="studio-delivery"><strong>Ce que tu recevras</strong><p>${guarantee}</p></aside>
    <h2>Choisis ta formule</h2><p>Après le paiement, ajuste ton objectif et récupère ton site et ton kit de lancement. <a class="studio-text-link" href="/clip">Essayer la simulation</a></p>
    <fieldset class="studio-prices"><legend class="sr-only">Choisir une formule</legend>${options.map(([id,label,amount,term,daily,features])=>`<label class="studio-plan">
    <input type="radio" name="plan" value="${id}" required><span><strong>${label}</strong><small>${features}</small></span>
    <span class="studio-plan-cost"><b>${amount}</b><small>${term}</small><small class="studio-daily">${daily}</small></span></label>`).join('')}</fieldset>
    <p class="small">Les équivalents par jour sont calculés sur 30 ou 90 jours. Stripe facture le montant total selon la durée affichée.</p>
    <button type="submit" class="button" ${paymentMode?'':'disabled'}>${paymentMode==='test'?'Tester le paiement Stripe':'Continuer vers Stripe'}</button>
    <p class="small" role="status">${paymentMode==='test'?'Mode test Stripe. Aucun montant réel ne sera débité.':paymentMode?'Les formules 1 mois et 3 mois se renouvellent automatiquement. La formule À vie est un paiement unique.':'Les paiements sont en cours de configuration.'}</p></form>`;
}

function scriptList(project,angle) {
  return `<ol>${scriptBatch(project,angle).map(item=>`<li><strong>${escape(item.title)}</strong><p>${escape(item.script)}</p></li>`).join('')}</ol>`;
}
function unlockedView(project,bundle,subscription,plan,source) {
  const projection=scenario(project.setup);
  const scripts=plan==='month'?'':`<section class="studio-resource-group"><h2>Scripts vidéo</h2>
    ${plan==='life'?'<form id="video-angle"><label for="studio-angle">Angle d’une prochaine série</label><input id="studio-angle" name="angle" maxlength="100"><button class="button secondary">Préparer une série</button></form>':''}
    <details><summary>Voir les 30 scripts</summary><div id="studio-scripts">${scriptList(project,'')}</div></details></section>`;
  return `<div class="card studio-resources">
    <h2>Tableau de bord</h2><div class="studio-cash"><div><small>Objectif mensuel</small><strong>${eur(projection.monthly)}</strong></div><div><small>Scénario à +5 000 €</small><strong>${eur(projection.target)}</strong></div><div><small>Clients nécessaires</small><strong>${projection.clients.toLocaleString('fr-FR')}</strong></div></div>
    <p class="small">Scénario calculé sur ton prix. Aucun compte de ventes n’est connecté à ce tableau de bord.</p>
    <p><a class="studio-text-link" href="/clip">Revoir mes réponses</a></p>
    <h2>Ton site est prêt</h2><p class="small">${source==='openai'?'Rédaction et génération par OpenAI.':'Page créée à partir du modèle intégré.'}</p>
    <button id="studio-download" class="button">Télécharger le site HTML</button>${subscription?'<button id="studio-portal" class="button secondary">Gérer mon abonnement</button>':''}<p class="small" role="status" id="studio-download-status"></p>
    <section class="studio-resource-group"><h2>Plan d’action</h2><ol>${bundle.plan.map(({title,text})=>`<li><strong>${escape(title)}</strong><p>${escape(text)}</p></li>`).join('')}</ol></section>
    <section class="studio-resource-group"><h2>Prompts pour Claude, Codex ou ChatGPT</h2><p>Copie un prompt et joins ton fichier HTML à la conversation pour que l’assistant parte de ton projet.</p>${bundle.prompts.map(({title,text},i)=>`<details><summary>${escape(title)}</summary><p class="studio-prompt-text">${escape(text)}</p><button type="button" class="button secondary" data-copy="${i}">Copier ce prompt</button></details>`).join('')}<p id="studio-copy-status" class="small" role="status"></p></section>
    <section class="studio-resource-group"><h2>5 idées de contenu</h2><ol>${bundle.ideas.map(({title,text})=>`<li><strong>${escape(title)}</strong><p>${escape(text)}</p></li>`).join('')}</ol></section>${scripts}</div>`;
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

export function mountClip(main) {
  main.innerHTML='<section class="flow studio-flow"><div class="shell clip-shell"><p class="eyebrow">TrndySaaS · Lancement</p><h1>Prépare ton lancement</h1><div id="launch-wizard"></div><a class="studio-text-link" href="/#studio">Retour au studio</a></div></section>';
  const panel=main.querySelector('#launch-wizard');
  if(!accountReady){
    panel.innerHTML='<p class="studio-loader" role="status">Chargement de ton espace…</p>';
    return;
  }
  if(!session){mountLaunch(panel);return;}
  const userId=session.user.id;
  panel.innerHTML='<p class="studio-loader" role="status">Chargement de ton projet…</p>';
  void (async()=>{
    try{
      const {project,unlocked}=await (await request('/api/studio')).json();
      if(!panel.isConnected) return;
      if(!project||!unlocked){mountLaunch(panel);return;}
      mountLaunch(panel,{project,userId,onLaunch:async values=>{
        await request('/api/studio?action=launch',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values),
        });
        if(!panel.isConnected) return;
        clearLaunchDraft(userId);
        clearLaunchDraft();
        location.assign('/#studio');
      }});
    } catch(error) {
      if(!panel.isConnected) return;
      panel.innerHTML=`<div class="card studio-pay"><p role="status">${escape(error.message)}</p><button class="button" type="button">Réessayer</button></div>`;
      panel.querySelector('button').onclick=()=>mountClip(main);
    }
  })();
}

function canRestart(userId) {
  try { return localStorage.getItem(restartKey)===userId; } catch { return false; }
}

export function mountStudio(main, notice='') {
  main.innerHTML='<section class="flow studio-flow"><div class="shell" id="studio-shell"></div></section>';
  const view=main.querySelector('#studio-shell');
  const rerender=()=>mountStudio(main,notice);
  const showStart=()=>intakeForm(view,answers=>{
    keep({automatic:true,...answers});
    rerender();
  });
  if(!accountReady&&draft()){
    view.innerHTML='<p class="studio-loader" role="status">Chargement de ton espace…</p>';
    return;
  }
  if(!session){
    if(!draft()){showStart();return;}
    view.innerHTML=loginView(draft(),notice);
    view.querySelector('#studio-back').onclick=()=>{keep(null);rerender();};
    view.querySelector('#studio-google').onclick=async event=>{
      const button=event.currentTarget;
      button.disabled=true;
      try{await googleSignIn();}
      catch{view.querySelector('#studio-message').textContent='Impossible d’ouvrir la connexion Google. Réessaie.';button.disabled=false;}
    };
    return;
  }

  const pending=draft();
  view.innerHTML=pending?.automatic
    ?buildAnimation('Ton projet prend forme.','Le studio élabore ton idée, rédige ta page et prépare tes premières actions.')
    :'<p class="studio-loader" role="status">Chargement de ton espace…</p>';
  void (async()=>{
    try {
      let promptNotice=notice;
      const callback=new URL(location.href);
      const checkoutId=callback.searchParams.get('checkout_session');
      let paidReturn=false;
      if(checkoutId){
        try{
          const claimed=await (await request(`/api/checkout?session=${encodeURIComponent(checkoutId)}`)).json();
          promptNotice=claimed.paid?'Paiement confirmé. Tu peux préparer ton lancement.':'Le paiement est en cours de vérification.';
          if(claimed.paid){
            paidReturn=true;
            callback.searchParams.delete('checkout_session');
            history.replaceState(null,'',callback);
          }
        } catch {promptNotice='La confirmation Stripe est indisponible. Réessaie en revenant dans ton studio.';}
      }
      const restart=pending&&canRestart(session.user.id);
      const result=await request(pending?.automatic?'/api/studio?action=auto':'/api/studio',pending?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...pending,restart})}:{});
      const {project,preview:copy,unlocked,bundle,subscription,plan,source}=await result.json();
      if(!view.isConnected) return;
      if(pending){keep(null);clearIntake();}
      if(restart) {
        try { localStorage.removeItem(restartKey); } catch {}
      }
      if(paidReturn&&unlocked&&!bundle){location.replace('/clip');return;}
      if(!project){showStart();return;}
      view.innerHTML=`${progress(unlocked?3:2)}<div class="studio-result-head"><div><p class="eyebrow">Ton espace de création</p><h1 tabindex="-1" id="studio-project-title">${escape(project.name)}</h1></div><div class="actions"><button id="studio-signout" type="button" class="button secondary" aria-describedby="studio-restart-note">Se déconnecter et recommencer</button></div></div>
      <p class="small studio-restart-note" id="studio-restart-note">Ce bouton efface tes brouillons sur cet appareil et te ramène aux deux questions. Ta formule reste active.</p>
      <p class="small" role="status" id="studio-result-status">${escape(promptNotice|| (project.suggestedIdea?(source==='openai'?'Projet généré par OpenAI.':'Projet préparé à partir du catalogue TrndySaaS.'):''))}</p>
      ${checkoutId&&!unlocked?'<button type="button" class="button secondary studio-check-payment" id="studio-check-payment">Revérifier le paiement</button>':''}
      <div class="studio-grid studio-result"><div>${preview(project,copy)}${bundle?'<iframe title="Aperçu complet du site généré" sandbox class="studio-frame"></iframe>':''}</div>${bundle?unlockedView(project,bundle,subscription,plan,source):unlocked?'<section class="card studio-pay"><h2>Prépare ton lancement</h2><p>Renseigne ton objectif et tes options en quelques minutes.</p><a class="button" href="/clip">Ouvrir le questionnaire</a></section>':plansView()}</div>`;
      if(pending||checkoutId) view.querySelector('#studio-project-title').focus({preventScroll:true});
      view.querySelector('#studio-signout').onclick=async event=>{
        const userId=session.user.id;
        const button=event.currentTarget;
        button.disabled=true;
        try{
          await signOutAccount();
          keep(null);
          clearIntake();
          clearLaunchDraft(userId);
          clearLaunchDraft();
          try { localStorage.setItem(restartKey,userId); } catch {}
          location.replace('/#studio');
          rerender();
          window.scrollTo(0,0);
        }catch{
          view.querySelector('#studio-result-status').textContent='Déconnexion indisponible.';
          button.disabled=false;
        }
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
      if(!bundle) return;
      view.querySelector('.studio-frame').srcdoc=bundle.html;
      view.querySelector('#video-angle')?.addEventListener('submit',event=>{
        event.preventDefault();
        const angle=new FormData(event.currentTarget).get('angle');
        view.querySelector('#studio-scripts').innerHTML=scriptList(project,angle);
        view.querySelector('#studio-scripts').closest('details').open=true;
      });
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
