import {studioIntake} from './launch-choices.mjs';
import {filming} from './filming.mjs';

export const funnelKey = 'trndysaas.studio.funnel';
const examplePrice = 29;
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const eur = value => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);
const clients = goal => Math.ceil(goal / examplePrice);

// En mode tournage, rien n'est écrit dans le navigateur : chaque prise repart de zéro.
let memory = null;
export function readFunnel() {
  if (filming) return memory;
  try { return JSON.parse(localStorage.getItem(funnelKey)); } catch { return null; }
}
function writeFunnel(value) {
  if (filming) { memory = value; return; }
  try { localStorage.setItem(funnelKey, JSON.stringify(value)); } catch {}
}
export function clearFunnel() {
  memory = null;
  try { localStorage.removeItem(funnelKey); } catch {}
}

const firstName = answers => String(answers.name ?? '').trim().split(/\s+/)[0].slice(0, 24);
const hello = answers => firstName(answers) ? `${firstName(answers)}, ` : '';
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
const withEmoji = (options, emoji) => options.map(([id, label], i) => [id, emoji[i], label]);

export const steps = [
  {id:'name', type:'text', eyebrow:'Faisons connaissance', title:()=>'Comment tu t’appelles ?',
    hint:'Ton prénom sert seulement à personnaliser ton plan.', placeholder:'Ton prénom'},
  {id:'dream', type:'choice', eyebrow:'Ta motivation', title:a=>capital(`${hello(a)}quel est ton objectif avec un SaaS ?`),
    options:[['first','💶','Gagner mes premiers 1 000 €'],['freedom','🏝️','Avoir plus de liberté'],['quit','🚪','Quitter mon travail'],['studies','🎓','Financer mes études'],['prove','🏆','Me prouver que j’en suis capable']]},
  {id:'situation', type:'choice', eyebrow:'Ta situation', title:()=>'Aujourd’hui, tu es plutôt…',
    options:[['employee','💼','Salarié·e'],['freelance','🧑‍💻','Indépendant·e'],['student','📚','Étudiant·e'],['transition','🔄','En reconversion'],['founder','🚀','Déjà entrepreneur·e']]},
  {id:'experience', type:'choice', eyebrow:'Ton parcours', title:()=>'As-tu déjà lancé un projet en ligne ?',
    options:[['never','🌱','Jamais, je pars de zéro'],['tried','🧪','J’ai essayé, sans résultat'],['sold','🛒','J’ai déjà vendu en ligne'],['running','📈','J’ai une activité qui tourne']]},
  {id:'nocode', type:'insight', eyebrow:'Bonne nouvelle',
    title:a=>['never','tried'].includes(a.experience)?'Tu n’as pas besoin de savoir coder pour commencer.':'Tu peux tester une nouvelle idée en une soirée.',
    points:['Le studio choisit une idée adaptée à ton profil','Il rédige et met en page ton site de lancement','Il te donne les prompts pour aller plus loin avec une IA']},
  {id:'sector', type:'choice', eyebrow:'Ton terrain', title:()=>'Quel public connais-tu le mieux ?',
    hint:'Ton premier client est plus facile à convaincre dans un milieu que tu comprends.',
    options:withEmoji(studioIntake[0].options,['🏪','🎬','🧰','🎓','✨'])},
  {id:'priority', type:'choice', eyebrow:'Ton produit', title:()=>'Que doit faire la première version ?',
    options:withEmoji(studioIntake[1].options,['⚡','📊','🧭','✨'])},
  {id:'time', type:'choice', eyebrow:'Ton rythme', title:()=>'Combien de temps peux-tu y consacrer chaque semaine ?',
    options:[['2','⏱️','Moins de 3 h'],['5','🕐','De 3 à 7 h'],['10','🕒','De 7 à 15 h'],['20','🔥','Plus de 15 h']]},
  {id:'goal', type:'range', eyebrow:'Ton objectif', title:()=>'Quel revenu mensuel vises-tu ?', min:500, max:20000, step:250, initial:3000},
  {id:'blocker', type:'choice', eyebrow:'Ton frein', title:()=>'Qu’est-ce qui t’a freiné jusqu’ici ?',
    options:[['idea','💡','Trouver la bonne idée'],['build','🛠️','Construire le produit'],['clients','🎯','Trouver des clients'],['focus','🧠','Rester régulier']]},
  {id:'channel', type:'choice', eyebrow:'Ta visibilité', title:()=>'Comment préfères-tu te faire connaître ?',
    options:[['video','🎥','Vidéos TikTok ou Reels'],['writing','✍️','Posts LinkedIn ou X'],['dm','💬','Messages directs'],['unsure','🤷','Je ne sais pas encore']]},
  {id:'analysis', type:'analysis'},
  {id:'reveal', type:'reveal'},
];
const questionSteps = steps.filter(step => ['choice','text','range'].includes(step.type));
const optionLabel = (id, value) => steps.find(step => step.id === id)?.options?.find(([key]) => key === value)?.[2] ?? '';

const blockerPlan = {
  idea:'Le studio choisit l’idée pour toi à partir de tes réponses.',
  build:'Ton site est généré : tu n’as rien à coder pour le premier test.',
  clients:'Ton plan commence par les premiers messages à envoyer.',
  focus:'Ton plan découpe le lancement en petites actions faciles à tenir.',
};
const channelPlan = {
  video:'Des idées de vidéos courtes pour présenter ton projet',
  writing:'Des idées de posts pour raconter ton lancement',
  dm:'Des messages prêts à envoyer à tes premiers prospects',
  unsure:'Cinq idées de contenu pour choisir ton canal',
};

function progressBar(index) {
  const step = steps[index];
  const question = questionSteps.indexOf(step);
  const done = question >= 0 ? question : step.type === 'insight' ? questionSteps.indexOf(steps[index-1]) + 1 : questionSteps.length;
  const percent = Math.round(done / questionSteps.length * 100);
  return `<div class="funnel-top">
    <button type="button" class="funnel-back" id="funnel-back" aria-label="Question précédente" ${index ? '' : 'hidden'}>←</button>
    <div class="funnel-progress" role="progressbar" aria-label="Progression du questionnaire" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="--progress:${percent}%"></span></div>
    <span class="funnel-count">${question >= 0 ? `${question+1}/${questionSteps.length}` : step.type === 'reveal' ? '✓' : ''}</span>
  </div>`;
}

function choiceView(step, answers) {
  const many = step.options.length > 4;
  return `<div class="funnel-options ${many ? 'funnel-options-list' : ''}" role="radiogroup" aria-labelledby="funnel-title">${step.options.map(([value, emoji, label], i) => `
    <button type="button" class="funnel-option" role="radio" aria-checked="${answers[step.id] === value}" data-value="${value}">
      <span class="funnel-emoji" aria-hidden="true">${emoji}</span><span class="funnel-label">${esc(label)}</span><kbd aria-hidden="true">${i+1}</kbd>
    </button>`).join('')}</div>`;
}

function rangeView(step, answers) {
  const value = Number(answers.goal) || step.initial;
  return `<form class="funnel-range" id="funnel-form">
    <output id="funnel-goal" for="funnel-goal-input" class="funnel-big">${eur(value)}<small> / mois</small></output>
    <input type="range" id="funnel-goal-input" name="goal" min="${step.min}" max="${step.max}" step="${step.step}" value="${value}" aria-label="Objectif mensuel en euros">
    <div class="funnel-range-scale" aria-hidden="true"><span>${eur(step.min)}</span><span>${eur(step.max)}</span></div>
    <div class="funnel-stat-row">
      <div><strong id="funnel-clients">${clients(value)}</strong><span>clients à ${examplePrice} € / mois</span></div>
      <div><strong id="funnel-daily">${eur(value/30)}</strong><span>par jour en moyenne</span></div>
    </div>
    <p class="funnel-note">Prix d’exemple pour le calcul. Tu choisiras ton vrai prix plus tard.</p>
    <button class="button funnel-continue" type="submit">Continuer</button></form>`;
}

function textView(step, answers) {
  return `<form class="funnel-text" id="funnel-form">
    <label class="sr-only" for="funnel-input">${step.placeholder}</label>
    <input id="funnel-input" name="value" maxlength="35" autocomplete="given-name" placeholder="${step.placeholder}" value="${esc(answers[step.id])}">
    <div class="funnel-actions"><button class="button funnel-continue" type="submit">Continuer</button><button class="funnel-skip" type="button" id="funnel-skip">Passer</button></div></form>`;
}

function insightView(step) {
  return `<div class="funnel-insight">
    <div class="funnel-mini-site" aria-hidden="true"><div class="funnel-mini-bar"><i></i><i></i><i></i></div><b></b><span></span><span></span><em></em></div>
    <ul class="funnel-checks">${step.points.map((point, i) => `<li style="--i:${i}"><span aria-hidden="true">✓</span>${point}</li>`).join('')}</ul>
    <button class="button funnel-continue" type="button" id="funnel-next">C’est parti</button></div>`;
}

function analysisStages(answers) {
  const sector = optionLabel('sector', answers.sector);
  return [
    `Lecture de ton profil${answers.situation ? ` · ${optionLabel('situation', answers.situation).toLowerCase()}` : ''}`,
    answers.sector && answers.sector !== 'auto' ? `Recherche d’idées pour : ${sector.toLowerCase()}` : 'Recherche du public le plus accessible',
    `Calcul de ton objectif · ${eur(Number(answers.goal) || 3000)} / mois`,
    'Préparation de ton plan de lancement',
  ];
}

function analysisView(answers) {
  return `<div class="funnel-analysis">
    <div class="funnel-ring" style="--value:0"><strong id="funnel-percent">0</strong><span>%</span></div>
    <ol class="funnel-stages">${analysisStages(answers).map(stage => `<li>${esc(stage)}</li>`).join('')}</ol></div>`;
}

function curve(goal) {
  // Courbe illustrative sur six mois, de 8 % à 100 % de l'objectif.
  const points = [.08,.18,.33,.52,.76,1].map((ratio, i) => [20 + i*52, 130 - ratio*110]);
  const path = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`).join(' ');
  return `<svg class="funnel-curve" viewBox="0 0 300 150" role="img" aria-label="Trajectoire illustrative jusqu’à ${eur(goal)} par mois en six mois">
    <defs><linearGradient id="funnel-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8bdecf" stop-opacity=".35"/><stop offset="1" stop-color="#8bdecf" stop-opacity="0"/></linearGradient></defs>
    <path d="${path} L280 140 L20 140 Z" fill="url(#funnel-fill)" class="funnel-curve-area"/>
    <path d="${path}" class="funnel-curve-line" pathLength="1"/>
    ${points.map(([x, y], i) => `<circle cx="${x}" cy="${y.toFixed(1)}" r="${i === 5 ? 6 : 3.5}" style="--i:${i}"/>`).join('')}
    <text x="280" y="${(points[5][1]-14).toFixed(1)}" text-anchor="end">${eur(goal)}</text>
    ${['M1','M2','M3','M4','M5','M6'].map((m, i) => `<text x="${20+i*52}" y="149" text-anchor="middle" class="funnel-axis">${m}</text>`).join('')}
  </svg>`;
}

function revealView(answers) {
  const goal = Number(answers.goal) || 3000;
  const chips = [optionLabel('sector', answers.sector), `${optionLabel('time', answers.time)} / semaine`, `${eur(goal)} / mois`, optionLabel('channel', answers.channel)].filter(Boolean);
  return `<div class="funnel-reveal">
    <div class="funnel-chips">${chips.map(chip => `<span>${esc(chip)}</span>`).join('')}</div>
    <div class="funnel-reveal-grid">
      <section class="funnel-panel"><h2>Ta trajectoire cible</h2>${curve(goal)}
        <p class="funnel-note">${clients(goal)} clients à ${examplePrice} € / mois suffisent pour ton objectif. Courbe d’illustration, pas une prévision de ventes.</p></section>
      <section class="funnel-panel"><h2>Ce que le studio prépare</h2><ul class="funnel-checks funnel-checks-static">
        <li><span aria-hidden="true">✓</span>Une idée de micro-SaaS et son nom</li>
        <li><span aria-hidden="true">✓</span>La page de ton site, visible gratuitement</li>
        <li><span aria-hidden="true">✓</span>${channelPlan[answers.channel] ?? channelPlan.unsure}</li></ul>
        ${answers.blocker ? `<p class="funnel-fix"><strong>Ton frein : ${esc(optionLabel('blocker', answers.blocker).toLowerCase())}.</strong> ${blockerPlan[answers.blocker]}</p>` : ''}</section>
    </div>
    <div class="funnel-cta">
      <button class="button funnel-google" type="button" id="funnel-create"><span class="studio-google-mark" aria-hidden="true">G</span>Créer mon projet avec Google</button>
      <p class="funnel-note">Aperçu gratuit, sans carte bancaire. <button type="button" class="funnel-skip" id="funnel-edit">Modifier mes réponses</button></p>
      <p class="small" role="status" id="funnel-status"></p>
    </div></div>`;
}

function stepTitle(step, answers) {
  if (step.type === 'analysis') return capital(`${hello(answers)}on prépare ton projet…`);
  if (step.type === 'reveal') return capital(`${hello(answers)}ton projet est prêt à être créé.`);
  return step.title(answers);
}

export function mountFunnel(view, {onCreate}) {
  const saved = readFunnel() ?? {};
  const answers = {...saved.answers};
  let index = Math.max(0, Math.min(steps.length - 1, Number(saved.index) || 0));
  if (steps[index].type === 'analysis') index += 1;
  let direction = 'forward';
  let timer;

  const persist = () => writeFunnel({index, answers});
  const go = (next, dir = 'forward') => {
    clearTimeout(timer);
    index = Math.max(0, Math.min(steps.length - 1, next));
    direction = dir;
    persist();
    render(true);
  };
  const forward = () => go(index + 1);
  const back = () => {
    let previous = index - 1;
    while (previous > 0 && ['analysis','insight'].includes(steps[previous].type)) previous -= 1;
    go(previous, 'back');
  };

  function render(focus) {
    const step = steps[index];
    const body = step.type === 'choice' ? choiceView(step, answers)
      : step.type === 'range' ? rangeView(step, answers)
      : step.type === 'text' ? textView(step, answers)
      : step.type === 'insight' ? insightView(step)
      : step.type === 'analysis' ? analysisView(answers)
      : revealView(answers);
    view.innerHTML = `<div class="funnel funnel-type-${step.type}" data-step="${step.id}">
      ${progressBar(index)}
      <div class="funnel-stage funnel-go-${direction}">
        <p class="eyebrow">${step.eyebrow ?? (step.type === 'reveal' ? 'Ton profil est complet' : 'Analyse en cours')}</p>
        <h1 id="funnel-title" tabindex="-1">${esc(stepTitle(step, answers))}</h1>
        ${step.hint ? `<p class="lead funnel-hint">${esc(step.hint)}</p>` : ''}
        ${body}
      </div></div>`;
    bind(step);
    if (focus) {
      const target = step.type === 'text' ? view.querySelector('#funnel-input') : view.querySelector('#funnel-title');
      target?.focus({preventScroll:true});
      window.scrollTo({top:0, behavior: reduced() ? 'auto' : 'smooth'});
    }
    document.dispatchEvent(new CustomEvent('funnel:step', {detail:{id:step.id, type:step.type, root:view}}));
  }

  function bind(step) {
    view.querySelector('#funnel-back')?.addEventListener('click', back);
    if (step.type === 'choice') {
      const buttons = [...view.querySelectorAll('.funnel-option')];
      const pick = button => {
        if (view.querySelector('.funnel-option.picked')) return;
        answers[step.id] = button.dataset.value;
        buttons.forEach(other => other.setAttribute('aria-checked', String(other === button)));
        button.classList.add('picked');
        persist();
        timer = setTimeout(forward, reduced() ? 60 : 320);
      };
      buttons.forEach(button => button.addEventListener('click', () => pick(button)));
      view.querySelector('.funnel').onkeydown = event => {
        const number = Number(event.key);
        if (number >= 1 && number <= buttons.length && !event.metaKey && !event.ctrlKey) pick(buttons[number - 1]);
        if (['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(event.key)) {
          const current = buttons.indexOf(document.activeElement);
          const delta = ['ArrowDown','ArrowRight'].includes(event.key) ? 1 : -1;
          buttons[(current + delta + buttons.length) % buttons.length].focus();
          event.preventDefault();
        }
      };
    }
    if (step.type === 'text') {
      const form = view.querySelector('#funnel-form');
      form.onsubmit = event => {
        event.preventDefault();
        answers.name = form.elements.value.value.trim().slice(0, 35);
        forward();
      };
      view.querySelector('#funnel-skip').onclick = () => { delete answers.name; forward(); };
    }
    if (step.type === 'range') {
      const form = view.querySelector('#funnel-form');
      const input = form.elements.goal;
      const update = () => {
        const value = Number(input.value);
        answers.goal = value;
        input.style.setProperty('--fill', `${(value - step.min) / (step.max - step.min) * 100}%`);
        view.querySelector('#funnel-goal').innerHTML = `${eur(value)}<small> / mois</small>`;
        view.querySelector('#funnel-clients').textContent = clients(value);
        view.querySelector('#funnel-daily').textContent = eur(value / 30);
      };
      input.addEventListener('input', update);
      update();
      form.onsubmit = event => { event.preventDefault(); update(); forward(); };
    }
    if (step.type === 'insight') view.querySelector('#funnel-next').onclick = forward;
    if (step.type === 'analysis') runAnalysis();
    if (step.type === 'reveal') {
      view.querySelector('#funnel-edit').onclick = () => go(0, 'back');
      view.querySelector('#funnel-create').onclick = async event => {
        const button = event.currentTarget;
        button.disabled = true;
        try { await onCreate({...answers}); }
        catch (error) {
          view.querySelector('#funnel-status').textContent = error?.message || 'La connexion est indisponible. Réessaie.';
          button.disabled = false;
        }
      };
    }
  }

  function runAnalysis() {
    const ring = view.querySelector('.funnel-ring');
    const percent = view.querySelector('#funnel-percent');
    const stages = [...view.querySelectorAll('.funnel-stages li')];
    const duration = reduced() ? 400 : 3800;
    let start;
    const frame = now => {
      if (!ring.isConnected) return;
      start ??= now;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 2;
      const value = Math.round(eased * 100);
      ring.style.setProperty('--value', value);
      percent.textContent = value;
      stages.forEach((stage, i) => {
        stage.classList.toggle('done', value >= (i + 1) * 25);
        stage.classList.toggle('active', value < (i + 1) * 25 && value >= i * 25);
      });
      if (progress < 1) requestAnimationFrame(frame);
      else timer = setTimeout(forward, reduced() ? 0 : 450);
    };
    requestAnimationFrame(frame);
  }

  render(false);
  return {restart() { clearFunnel(); Object.keys(answers).forEach(key => delete answers[key]); go(0, 'back'); }};
}
