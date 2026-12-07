export const acquisitionQuestions = {
  influence: {
    title:'Es-tu prêt à engager des influenceurs ?',
    help:'Des créateurs rémunérés peuvent présenter ton produit à leur audience.',
    start:0,
    checkpoint:34,
  },
  clips: {
    title:'Es-tu prêt à engager des clippers ?',
    help:'Des monteurs peuvent transformer des vidéos longues en extraits courts pour les réseaux.',
    start:34,
    checkpoint:68,
  },
};

const stages = [
  [20,'Lecture de tes réponses'],
  [34,'Application de ton objectif'],
  [68,'Sélection des canaux à simuler'],
  [100,'Calcul du scénario'],
];

export function preparationView(part, choices) {
  const question = acquisitionQuestions[part];
  return `<div class="preparation-grid">
    <div class="prep-visual">
      <div class="prep-ring" id="prep-ring" role="progressbar" aria-label="Préparation de la simulation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${question.start}" style="--completion:${question.start}%">
        <p><strong id="prep-value">${question.start}</strong><span> %</span></p>
      </div>
      <ol class="prep-stages">${stages.map(([at,label])=>`<li data-complete-at="${at}"><span class="prep-dot" aria-hidden="true"></span>${label}</li>`).join('')}</ol>
    </div>
    <div class="prep-side">
      <p class="prep-context" id="prep-context">Préparation des hypothèses de ton scénario</p>
      <fieldset class="prep-question" id="prep-question" aria-labelledby="prep-question-title" hidden>
        <p class="eyebrow">Pendant le calcul</p>
        <h2 id="prep-question-title">${question.title}</h2><p>${question.help}</p>
        <div class="options binary-options">${choices}</div>
      </fieldset>
    </div>
  </div>`;
}

export function bindPreparation(form, part) {
  const {start,checkpoint} = acquisitionQuestions[part];
  const ring = form.querySelector('#prep-ring');
  const value = form.querySelector('#prep-value');
  const question = form.querySelector('#prep-question');
  const context = form.querySelector('#prep-context');
  const submit = form.querySelector('[type="submit"]');
  const milestones = [...form.querySelectorAll('[data-complete-at]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const set = progress => {
    ring.style.setProperty('--completion',`${progress}%`);
    ring.setAttribute('aria-valuenow',progress);
    value.textContent = progress;
    const active = milestones.find(item=>Number(item.dataset.completeAt)>progress);
    milestones.forEach(item=>{
      const complete = Number(item.dataset.completeAt)<=progress;
      item.classList.toggle('done',complete);
      if (item===active) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    });
  };
  function animate(from,to,done,duration=520) {
    const began = performance.now();
    const update = now => {
      if (!form.isConnected) return;
      const fraction = Math.max(0,Math.min(1,(now-began)/duration));
      set(Math.round(from+(to-from)*fraction));
      if (fraction<1) requestAnimationFrame(update);
      else done();
    };
    if (reduced.matches) {
      set(to);
      done();
    } else {
      requestAnimationFrame(update);
    }
  }
  set(start);
  submit.disabled = true;
  animate(start,checkpoint,()=>{
    question.hidden = false;
    context.hidden = true;
    submit.disabled = false;
  });

  return next=>{
    if (submit.disabled) return;
    if (part==='influence') return next();
    submit.disabled = true;
    context.textContent = 'Calcul de la fourchette et du nombre de clients';
    context.hidden = false;
    animate(checkpoint,100,next,480);
  };
}

export function scenarioView(p, euros) {
  return `<div class="potential-layout">
    <section class="potential-total" aria-label="Fourchette de chiffre d’affaires">
      <p>Chiffre d’affaires mensuel simulé</p>
      <div class="potential-numbers"><strong>${euros(p.low)}</strong><span>à</span><strong>${euros(p.high)}</strong></div>
      <div class="potential-scale" aria-hidden="true"><span></span><i></i></div>
      <dl class="potential-metrics"><div><dt>Clients nécessaires</dt><dd>${p.clients.toLocaleString('fr-FR')}</dd></div><div><dt>Prix par client</dt><dd>49 € / mois</dd></div><div><dt>Ton objectif</dt><dd>${euros(p.target)}</dd></div></dl>
    </section>
    <section class="potential-breakdown" aria-label="Répartition illustrative">
      <h2>Répartition par canal</h2>
      ${p.channels.map(([channel,low,high],i)=>`<div class="channel-tile" style="--channel-index:${i}"><span>${channel}</span><strong>${euros(low)} – ${euros(high)}</strong></div>`).join('')}
    </section>
  </div><p class="potential-note">Scénario illustratif. La fourchette applique ±13 % à ton objectif, puis répartit le résultat entre les canaux sélectionnés. Elle ne prédit pas tes ventes.</p>`;
}

const welcomeArt = {
  methode:'M16 45h10V32h11V20h12v-9m-6 0h6v6',
  bienvenue:'M12 33 32 14l20 19-20 17z M20 33l12-11 12 11-12 10z M32 50v7',
  idee:'M24 41c0-5-7-7-7-16a15 15 0 0 1 30 0c0 9-7 11-7 16m-17 2h18m-15 7h12m-10 6h8m-4-42v-6',
  prompt:'M12 16h40v32H12z m10 10 7 6-7 6m12 0h9',
  objectif:'M15 46l10-10 8 6 15-22m-9 0h9v9M15 52h35',
};

export function welcomeView(part, heading) {
  return `<div class="welcome-panel">
    <div class="welcome-emblem" aria-hidden="true"><svg viewBox="0 0 64 64" width="62" height="62"><path d="${welcomeArt[part]}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    <div class="welcome-copy">${heading}</div>
  </div>`;
}

export function temperamentIcon(index) {
  const mouths = ['M12 23q6-9 12 0','M12 22q6-5 12 0','M12 22h12','M12 20q6 6 12 0','M11 19q7 11 14 0'];
  return `<svg class="mood-icon" aria-hidden="true" viewBox="0 0 36 36" width="35" height="35" fill="none">
    <rect x="3" y="3" width="30" height="30" rx="10" stroke="currentColor" stroke-width="1.5"/>
    <path d="M13 14h.1m9.8 0h.1" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <path d="${mouths[index]}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>
  </svg>`;
}
