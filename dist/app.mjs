import {catalog, demo, questions, optionLabel} from './catalog.mjs';
import {complete, difficultyLabel, makeDossier, markdown, priceLabel, rank} from './engine.mjs';

const storageKey = 'trendysaas.v1';
const main = document.querySelector('#main');
const resume = document.querySelector('#resume');
let state = {profile:{}, step:0, last:null};
let resultsProfile = null;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.profile && Number.isInteger(saved.step)) {
    state = {...state, ...saved, step:Math.max(0, Math.min(4, saved.step))};
  }
} catch {}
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
  const steps = [
    ['<path d="M4 6h16M4 12h16M4 18h10"/><path d="M8 4v4M15 10v4M11 16v4"/>','Décris ton profil','Cinq réponses sur tes compétences, ton temps et les personnes que tu peux joindre.'],
    ['<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 15l3-3 2 2 3-5"/>','Compare trois idées','Repère le client, la charge du MVP et l’hypothèse de prix à tester.'],
    ['<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3A7.5 7.5 0 1 1 20 11.5Z"/><path d="m9 11.5 2 2 4-4"/>','Teste une offre','Ouvre ton dossier et contacte tes premiers prospects avec un message prêt à adapter.'],
  ];
  return `
    <section class="hero"><div class="shell hero-grid">
      <div><p class="eyebrow">Micro-SaaS · De l’idée au premier test</p>
        <h1>Trouve ton idée de SaaS. <span class="accent">Sache quoi faire demain.</span></h1>
        <p class="lead">Cinq réponses, trois pistes adaptées à ton profil et une action concrète pour vérifier si quelqu’un paierait.</p>
        <div class="actions"><a class="button" href="#questionnaire">Trouver mes idées</a><a class="button secondary" href="#exemple">Voir un exemple de dossier</a></div>
        <p class="fineprint">Recommandations gratuites · Sans compte</p>
      </div>
      <aside class="preview" aria-label="Aperçu du résultat"><div class="preview-top"><span>Recommandation</span><span class="pill">Exemple</span></div>
        <div class="preview-body"><span class="pill">${sample.total} % de compatibilité</span><h3>${sample.idea.name}</h3><p>${sample.idea.summary}</p>${metrics(sample)}${action48(sample.idea)}</div>
      </aside>
    </div></section>
    <section class="section shell" id="methode" tabindex="-1"><p class="eyebrow">La méthode</p><h2>Du profil au test terrain</h2><div class="method-grid">
      ${steps.map(([icon,title,desc])=>`<article class="card"><span class="step-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span><h3>${title}</h3><p>${desc}</p></article>`).join('')}
    </div></section>
    <section class="faq-section section" id="faq" tabindex="-1"><div class="shell faq-wrap"><h2>Questions fréquentes</h2>
      <details><summary>Est-ce que je dois savoir coder ?</summary><p>Tu peux commencer avec un formulaire, une maquette ou un service manuel. Le classement tient compte de ton niveau et ton dossier décrit un premier flux à tester.</p></details>
      <details><summary>Qu’est-ce que je reçois dans le dossier ?</summary><p>Une offre avec un prix à tester, le périmètre du MVP, un prompt copiable, un plan sur 30 jours, trois scripts vidéo et un message de prise de contact. Le dossier se télécharge en Markdown.</p></details>
      <details><summary>Comment les idées sont-elles recommandées ?</summary><p>Un moteur local classe ${catalog.length} idées éditoriales selon ton secteur, ton temps, ton niveau, tes contacts et ton canal. Des modèles de texte adaptent chaque dossier à tes réponses. Les scores mesurent la compatibilité avec ton profil.</p></details>
      <details><summary>Combien ça coûte ?</summary><p>Les trois recommandations sont gratuites. L’offre publique prévue est de 19 € en paiement unique pour le dossier complet. Le dossier est gratuit dans cette version privée.</p></details>
    </div></section>`;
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
    </fieldset><div class="actions quiz-actions"><button type="button" class="button secondary" id="back-step">${step?'Retour':'Accueil'}</button><button class="button" type="submit">${step===4?'Voir mes trois idées':'Continuer'}</button></div></form>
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
    </div><p class="fineprint">Dossier produit à partir de règles et de modèles de texte. Offre publique prévue · 19 € en paiement unique.</p>
  </section>`;
}
function bindQuiz() {
  const form = document.querySelector('#quiz');
  const key = questions[state.step].key;
  form.addEventListener('change', event => {
    if (event.target.name !== 'answer') return;
    state.profile[key] = event.target.value;
    if (key === 'sector') document.querySelector('#open-sector').hidden = event.target.value !== 'other';
    save();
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
    const content = example ? markdown(d).replace('trndsaas.com ·','Exemple de dossier · trndsaas.com ·') : markdown(d);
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
  resume.hidden = !(lastIdea && complete(state.last.profile));
  const activeProfile = resultsProfile ?? state.profile;
  if (route==='questionnaire' || (route==='idees' && !complete(activeProfile))) {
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
    if (route==='methode' || route==='faq') {
      const target = document.getElementById(route);
      target.focus({preventScroll:true});
      target.scrollIntoView();
      return;
    }
  }
  if (focus) main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
resume.onclick = () => move('dossier');
window.addEventListener('hashchange',()=>render());
render(Boolean(location.hash));
