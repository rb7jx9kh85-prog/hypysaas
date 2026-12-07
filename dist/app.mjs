import {catalog, demo, questions, optionLabel} from './catalog.mjs';
import {complete, difficultyLabel, makeDossier, markdown, priceLabel, rank} from './engine.mjs';
import {bindJourney, journeyLength, profileFromJourney, renderJourney} from './journey.mjs';
import {animateIdeas, landing, uiText} from './landing.mjs';
import {animateQuestionTitle, answerCard, showAnswer} from './question-motion.mjs';
import {accountReady, checkoutStatus, client, cloudProgress, googleSignIn, initAccount, paymentsAvailable, saveProgress, session, signOutAccount, testCheckout} from './account.mjs';

const storageKey = 'trendysaas.v1';
const main = document.querySelector('#main');
const language = document.querySelector('#language');
const signOut = document.querySelector('#sign-out');
let state = {profile:{}, step:0, last:null, lang:'fr', journey:{answers:{},step:0}};
let resultsProfile = null;
let accountNotice = '';
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.profile && Number.isInteger(saved.step)) {
    state = {...state, ...saved, step:Math.max(0, Math.min(4, saved.step))};
  }
} catch {}
if (!Number.isInteger(state.journey?.step) || !state.journey?.answers) state.journey={step:0,answers:{}};
state.journey.step = Math.max(0,Math.min(journeyLength-1,state.journey.step));
language.value = state.lang || 'fr';
if (!language.value) language.value = 'fr';
const save = () => {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch {}
};
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sample = rank(demo)[0];
const move = route => {
  if (location.hash.slice(1) === route) render();
  else location.hash = route;
};
const metrics = ({idea,fit,feasibility,reach}) => `<div class="metrics">
  ${[['Adéquation au profil',fit,`${fit} %`],['Difficulté du MVP',feasibility,difficultyLabel[idea.difficulty]],['Accès aux prospects',reach,`${reach} %`]].map(([label,value,display])=>
    `<div class="metric"><span>${label}</span><strong>${display}</strong><progress class="bar" value="${value}" max="100" aria-label="${label}${label === 'Difficulté du MVP' ? ' — faisabilité pour ce profil' : ''}"></progress></div>`).join('')}
</div>`;
const action48 = idea => `<div class="validation"><strong>Ton test sous 48 h</strong>${idea.validation}</div>`;

function home() {
  const preview = `<aside class="preview" aria-label="Aperçu du résultat"><div class="preview-top"><span>Recommandation</span><span class="pill">Exemple</span></div>
    <div class="preview-body"><span class="pill">${sample.total} % de compatibilité</span><h3>${sample.idea.name}</h3><p>${sample.idea.summary}</p>${metrics(sample)}${action48(sample.idea)}</div></aside>`;
  return landing(language.value,preview);
}
function space(lastIdea) {
  const journey = state.journey;
  const name = session ? (session.user.user_metadata?.full_name || journey.nickname?.trim()) : journey.nickname?.trim();
  const position = Math.min(19, journey.question ?? 1);
  return `<section class="flow narrow"><div class="card space-card"><p class="eyebrow">Mon espace</p>
    <h1>${name && !journey.signedOut ? `Bonjour ${escape(name)}` : 'Reprends ton parcours.'}</h1>
    <p class="lead">${journey.signedOut ? 'Tu peux rouvrir ton espace pour retrouver les données enregistrées sur cet appareil.' : (journey.step&&!journey.done?`Ton parcours est sauvegardé. Tu en étais à la question ${position} sur 19.`:'Tes réponses et ton dernier dossier sont sauvegardés dans ce navigateur.')}</p>
    <div class="actions">${journey.signedOut ? '<button class="button" id="open-space">Rouvrir mon espace</button>' : `<a class="button" href="#parcours">${journey.done?'Revoir les formules':journey.step?'Reprendre où j’en étais':'Commencer le parcours'}</a>${!journey.done&&journey.step?'<button class="button secondary" id="restart">Revenir au début</button>':''}${lastIdea?'<a class="button secondary" href="#dossier">Ouvrir mon dernier dossier</a>':''}${complete(state.profile)?'<a class="button secondary" href="#idees">Voir mes trois idées</a>':''}`}</div>
    <section class="account-panel" aria-labelledby="account-title">
      <h2 id="account-title">${session?'Compte Google':'Sauvegarde dans ton compte'}</h2>
      ${session?`<p class="account-email">${escape(session.user.email??'Compte connecté')}</p><p class="small" id="cloud-summary">Vérification de ta sauvegarde…</p>
        <div class="actions"><button class="button" id="cloud-save" type="button" disabled>Sauvegarder ma progression</button><button class="button secondary" id="cloud-restore" type="button" hidden>Restaurer la sauvegarde</button><button class="button secondary" id="sign-out-account" type="button">Se déconnecter</button></div>`
      :`<p>Connecte-toi pour sauvegarder tes réponses et ton dernier dossier, puis les retrouver sur un autre appareil.</p>
        <button class="button" id="google-signin" type="button" ${client?'':'disabled'}>Continuer avec Google</button>`}
      <p id="account-status" class="small" role="status">${escape(accountNotice || (client?'':accountReady?'Connexion indisponible pour le moment.':'Chargement de la connexion…'))}</p>
    </section></div></section>`;
}

function bindSpace() {
  const status = document.querySelector('#account-status');
  document.querySelector('#google-signin')?.addEventListener('click',async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try { await googleSignIn(); }
    catch { status.textContent='Impossible d’ouvrir Google. Réessaie dans un instant.'; button.disabled=false; }
  });
  if(!session) return;
  document.querySelector('#sign-out-account').onclick=async()=>{
    try { await signOutAccount(); }
    catch { status.textContent='La déconnexion a échoué. Réessaie dans un instant.'; }
  };
  const saveButton=document.querySelector('#cloud-save');
  const restoreButton=document.querySelector('#cloud-restore');
  const summary=document.querySelector('#cloud-summary');
  let remote;
  async function readCloud() {
    restoreButton.hidden=true;
    saveButton.disabled=true;
    try {
      remote=await cloudProgress();
      summary.textContent=remote?`Dernière sauvegarde le ${new Date(remote.updated_at).toLocaleString('fr-CH')}.`:'Tu n’as pas encore de sauvegarde dans ton compte.';
      restoreButton.hidden=!remote;
      saveButton.disabled=false;
    } catch {
      summary.textContent='Impossible de consulter la sauvegarde pour le moment.';
    }
  }
  saveButton.onclick=async()=>{
    saveButton.disabled=true;
    try {
      await saveProgress(state);
      status.textContent='Progression sauvegardée dans ton compte.';
    } catch {
      status.textContent='La sauvegarde a échoué. Réessaie dans un instant.';
    } finally {
      await readCloud();
    }
  };
  restoreButton.onclick=()=>{
    const restored=remote?.state;
    if (!restored?.profile || !Number.isInteger(restored.step) || !restored.journey?.answers || !Number.isInteger(restored.journey.step)) {
      status.textContent='Cette sauvegarde est incompatible.';
      return;
    }
    state={...state,...restored,lang:state.lang,step:Math.max(0,Math.min(4,restored.step))};
    state.journey.step=Math.max(0,Math.min(journeyLength-1,state.journey.step));
    state.journey.signedOut=false;
    resultsProfile=null;
    save();
    accountNotice='Sauvegarde restaurée sur cet appareil.';
    render(false);
  };
  void readCloud();
  const callback=new URL(location.href);
  const checkoutId=callback.searchParams.get('checkout_session');
  if(checkoutId) {
    callback.searchParams.delete('checkout_session');
    history.replaceState(null,'',callback);
    void checkoutStatus(checkoutId).then(result=>{
      status.textContent=result?.paid?'Stripe a confirmé le paiement de test.':result?'Le paiement de test n’a pas été confirmé.':'Impossible de vérifier le paiement de test.';
    }).catch(()=>{status.textContent='Impossible de vérifier le paiement de test.';});
  }
}

function bindPayments() {
  const checkout=document.querySelector('#stripe-checkout');
  const status=document.querySelector('#stripe-status');
  if(!checkout||!status) return;
  checkout.closest('.stripe-test').hidden=!paymentsAvailable;
  status.textContent=!accountReady?'':paymentsAvailable?'Aucun montant réel ne sera débité.':'Stripe est en cours de configuration. Le dossier est disponible gratuitement.';
  checkout.onclick=async()=>{
    const plan=document.querySelector('input[name="plan"]:checked')?.value;
    checkout.disabled=true;
    try { await testCheckout(plan); }
    catch(error) { status.textContent=error.message; checkout.disabled=false; }
  };
}
function legal(route) {
  const refund = route==='remboursement';
  return `<section class="flow narrow"><article class="card space-card"><p class="eyebrow">TrndySaaS · Version privée</p><h1>${refund?'Conditions de remboursement':'Mentions légales'}</h1>
  ${refund?`<p class="lead">La prévisualisation et le dossier de lancement sont gratuits. Aucun paiement n’est accepté ici.</p><h2>Garantie de 48 heures envisagée</h2><p>La maquette présente une garantie sous conditions. Les critères, le délai de demande et le mode de remboursement seront publiés avant toute vente.</p>`:`<p class="lead">TrndySaaS est un outil de préparation de projets de micro-SaaS.</p><h2>Données du parcours</h2><p>Les réponses, le prénom facultatif, la progression et le dossier sont gardés dans ton navigateur. Si tu utilises la sauvegarde dans ton compte Google, une copie est enregistrée dans Supabase et reste associée à ton compte.</p><h2>Exemples et simulations</h2><p>Les idées sont éditoriales et la projection repose sur des hypothèses. Les notifications de paiement illustrent l’interface et les marques citées désignent des outils que tu peux utiliser. Les informations de l’éditeur seront complétées avant une ouverture commerciale.</p>`}
  <a class="button secondary" href="#accueil">Retour à l’accueil</a></article></section>`;
}

function quiz() {
  const {profile, step} = state;
  const question = questions[step];
  return `<section class="flow"><div class="narrow"><div class="card quiz-card">
    <div class="progress-line"><span>Question ${step+1} sur 5</span><span>${Math.round((step+1)/5*100)} %</span></div>
    <progress class="bar" value="${step+1}" max="5" aria-label="Progression du questionnaire"></progress>
    <h1 id="question-title">${question.title}</h1><p class="lead" id="question-hint">${question.hint}</p>
    <form id="quiz"><fieldset aria-labelledby="question-title" aria-describedby="question-hint"><div class="options">
      ${question.options.map(([value,label,hint])=>`<label class="option"><input type="radio" name="answer" value="${value}" required ${profile[question.key]===value?'checked':''}><span>${label}${hint?`<small>${hint}</small>`:''}</span></label>`).join('')}
      </div>
      ${question.key==='sector'?`<div class="open-sector" id="open-sector" ${profile.sector==='other'?'':'hidden'}><label for="other">Ton secteur (facultatif)</label><input id="other" maxlength="70" value="${escape(profile.other??'')}" placeholder="Par ex. clubs sportifs"></div>`:''}
    </fieldset>${answerCard()}<div class="actions quiz-actions"><button type="button" class="button secondary" id="back-step">${step?'Retour':'Accueil'}</button><button class="button" type="submit">${step===4?'Voir mes trois idées':'Continuer'}</button></div></form>
    <p class="fineprint">Tes réponses restent dans ce navigateur.</p>
  </div></div></section>`;
}
function results(profile) {
  return `<section class="flow shell"><p class="eyebrow">Sélection éditoriale · ${catalog.length} idées</p><h1>Tes trois idées de SaaS</h1>
  <p class="lead">Compare à qui tu peux parler, ce que tu devras construire et le prix à tester.</p>
  <details class="score-note"><summary>Comment lire les scores ?</summary><p>La compatibilité combine le secteur et le temps disponible (40 %), la faisabilité du MVP à ton niveau (25 %) et l’accès aux prospects via tes contacts et ton canal (35 %). Le temps de réalisation est une estimation. Ces scores évaluent ton profil et le prix de chaque idée reste une hypothèse à tester.</p></details>
  <div class="result-grid">${rank(profile).map((result,i)=>{
    const {idea,total,why} = result;
    return `<article class="card result-card"><div><span class="pill">${total} % de compatibilité</span>${i===0?' <span class="small">Meilleure piste</span>':''}</div><h2>${idea.name}</h2><p>${idea.summary}</p>
    <dl><dt>Client cible</dt><dd>${idea.target}</dd><dt>Problème à résoudre</dt><dd>${idea.problem}</dd><dt>Prix à tester</dt><dd>${priceLabel(idea)} · Hypothèse</dd><dt>Temps de construction estimé</dt><dd>${idea.hours} h · ${difficultyLabel[idea.difficulty]}</dd></dl>
    ${metrics(result)}<p class="why">${why}</p>${action48(idea)}<button class="button" type="button" data-pick="${idea.id}">Choisir ${idea.name}</button></article>`;
  }).join('')}</div><div class="actions results-footer"><button type="button" id="edit" class="button secondary">Modifier mes réponses</button></div></section>`;
}
function dossier(d, example) {
  const {idea,profile} = d;
  return `<section class="flow shell dossier-head">
    <p class="eyebrow">${example?'Exemple de dossier · Profil fictif':'Dossier de lancement · Version privée gratuite'}</p><h1>${idea.name}</h1><p class="lead">${idea.summary}</p>
    <p class="small">${optionLabel('level',profile.level)} · ${optionLabel('hours',profile.hours)} par semaine · ${optionLabel('channel',profile.channel)}</p>
    <div class="actions"><a class="button secondary" href="${example?'#accueil':'#idees'}">${example?'Revenir à l’accueil':'Revenir aux trois idées'}</a><button class="button" id="download">Télécharger le Markdown</button></div>
    <article class="card today"><h2>Premier pas aujourd’hui</h2><p>${escape(d.today)}</p><a class="text-link" href="#acquisition" data-scroll="acquisition">Voir le message à envoyer</a></article>
    <div class="dossier-grid">
      <article class="card"><h2>Offre</h2><p><strong>Cible</strong> · ${idea.target}</p><p><strong>Problème</strong> · ${idea.problem}</p><p><strong>Proposition</strong> · ${idea.summary}</p><p><strong>Prix à tester</strong> · ${priceLabel(idea)} (hypothèse)</p><p><strong>Sous 48 h</strong> · ${idea.validation}</p></article>
      <article class="card"><h2>MVP</h2><p>${escape(d.scope)}</p><ul>${idea.features.map(feature=>`<li>${feature}</li>`).join('')}</ul><p><strong>Écrans</strong> · ${idea.screens.join(', ')}</p></article>
      <article class="card wide"><h2>Prompt de construction</h2><p>Colle le prompt dans ChatGPT Work ou Codex.</p><pre class="prompt" id="prompt-text" tabindex="0">${escape(d.prompt)}</pre><button class="button secondary" id="copy">Copier le prompt</button><div id="copy-result" role="status" class="copy-status"></div></article>
      <article class="card"><h2>Plan sur 30 jours</h2>${d.weeks.map(([title,desc])=>`<div class="week"><strong>${title}</strong><span>${escape(desc)}</span></div>`).join('')}</article>
      <article class="card" id="acquisition"><h2>Acquisition</h2><p>${d.channel}</p><p><strong>Trois scripts TikTok ou Reels</strong></p><ul>${d.scripts.map(script=>`<li>${escape(script)}</li>`).join('')}</ul><p><strong>Message de prise de contact</strong></p><p class="message">${escape(d.message)}</p></article>
    </div><p class="fineprint">Dossier produit à partir de règles et de modèles de texte. Les formules affichées dans le parcours sont indicatives.</p>
  </section>`;
}
function bindQuiz() {
  const form = document.querySelector('#quiz');
  const key = questions[state.step].key;
  animateQuestionTitle(document.querySelector('#question-title'));
  const feedback = (control, animate = true) => {
    if (!control) return;
    showAnswer(form,optionLabel(key,control.value),'Ce choix aide à affiner le classement de tes trois idées.',animate);
  };
  feedback(form.querySelector('[name="answer"]:checked'),false);
  form.addEventListener('change', event => {
    if (event.target.name !== 'answer') return;
    state.profile[key] = event.target.value;
    if (key === 'sector') document.querySelector('#open-sector').hidden = event.target.value !== 'other';
    save();
    feedback(event.target);
  });
  document.querySelector('#other')?.addEventListener('input', event => {
    state.profile.other = event.target.value;
    save();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    state.profile[key] = new FormData(form).get('answer');
    if (state.step < 4) {
      state.step += 1;
      save();
      render();
    } else {
      save();
      resultsProfile = null;
      move('idees');
    }
  });
  document.querySelector('#back-step').onclick = () => {
    if (!state.step) return move('accueil');
    state.step -= 1;
    save();
    render();
  };
}
function bindDossier(d, example) {
  document.querySelector('[data-scroll]').onclick = event => {
    event.preventDefault();
    const target = document.getElementById(event.currentTarget.dataset.scroll);
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView();
  };
  document.querySelector('#copy').onclick = async () => {
    const result = document.querySelector('#copy-result');
    try {
      await navigator.clipboard.writeText(d.prompt);
      result.textContent = 'Prompt copié.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('#prompt-text'));
      selection.removeAllRanges();
      selection.addRange(range);
      result.textContent = 'Prompt sélectionné. Utilise la commande Copier de ton appareil.';
    }
  };
  document.querySelector('#download').onclick = () => {
    const content = example ? markdown(d).replace('trndysaas.com ·','Exemple de dossier · trndysaas.com ·') : markdown(d);
    const url = URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${example?'exemple-':''}trendysaas-${d.idea.id}.md`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
function render(focus = true) {
  const route = location.hash.slice(1);
  const lastIdea = catalog.find(idea=>idea.id===state.last?.id);
  signOut.hidden = !session && (state.journey.signedOut || !state.journey.nickname?.trim());
  const locale = language.value;
  const inJourney = route==='parcours'||route==='questionnaire';
  document.querySelector('.site-header').classList.toggle('journey-nav',inJourney);
  const homeLink = document.querySelector('#journey-home');
  homeLink.hidden = !inJourney;
  homeLink.textContent = ({
    fr:'Retour à l’accueil',en:'Back to home',de:'Zur Startseite',es:'Volver al inicio',it:'Torna alla home',pt:'Voltar ao início',nl:'Terug naar home',
  })[locale];
  document.querySelector('#space-link').textContent = uiText(locale,4);
  document.querySelector('#nav-cta').textContent = uiText(locale,3);
  document.querySelector('.nav-actions').lang = locale;
  const activeProfile = resultsProfile ?? state.profile;
  if (route==='parcours') {
    main.innerHTML = renderJourney(state.journey);
    bindJourney(state.journey,{save,render,move,done:()=>{
      state.journey.done = true;
      state.profile = profileFromJourney(state.journey.answers,state.profile);
      state.step = 0;
      save();
      move('questionnaire');
    }});
    bindPayments();
  } else if (route==='espace') {
    main.innerHTML = space(lastIdea);
    bindSpace();
    document.querySelector('#sign-out-local')?.addEventListener('click',()=>signOut.click());
    document.querySelector('#open-space')?.addEventListener('click',()=>{
      state.journey.signedOut = false;
      save();
      render();
    });
    document.querySelector('#restart')?.addEventListener('click',()=>{
      state.journey.step = 0;
      save();
      move('parcours');
    });
  } else if (route==='remboursement'||route==='mentions') {
    main.innerHTML = legal(route);
  } else if (route==='questionnaire' || (route==='idees' && !complete(activeProfile))) {
    main.innerHTML = quiz();
    bindQuiz();
  } else if (route==='idees') {
    main.innerHTML = results(activeProfile);
    document.querySelector('#edit').onclick = () => {
      state.step = 0;
      save();
      move('questionnaire');
    };
    document.querySelectorAll('[data-pick]').forEach(button=>button.onclick=()=>{
      state.last = {id:button.dataset.pick, profile:{...activeProfile}};
      save();
      move('dossier');
    });
  } else if (route==='exemple' || (route==='dossier' && lastIdea && complete(state.last.profile))) {
    const example = route==='exemple';
    const detail = example ? makeDossier(sample.idea,demo) : makeDossier(lastIdea,state.last.profile);
    main.innerHTML = dossier(detail,example);
    bindDossier(detail,example);
    if (!example) {
      main.querySelector('.actions a').onclick = () => {
        resultsProfile = state.last.profile;
      };
    }
  } else {
    main.innerHTML = home();
    animateIdeas();
    if (route==='outils' || route==='faq') {
      const target = document.getElementById(route);
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView();
      return;
    }
  }
  if (focus) main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
signOut.onclick = async () => {
  if(session) {
    try { await signOutAccount(); }
    catch { accountNotice='La déconnexion a échoué.'; }
    move('espace');
    return;
  }
  state.journey.signedOut = true;
  save();
  move('espace');
};
language.onchange = () => {
  state.lang = language.value;
  save();
  render(false);
};
window.addEventListener('hashchange',()=>render());
render(Boolean(location.hash));
void initAccount(message=>{
  if(message) accountNotice=message;
  if(location.hash==='#espace') render(false);
  else {
    signOut.hidden=!session && (state.journey.signedOut || !state.journey.nickname?.trim());
    bindPayments();
  }
});
