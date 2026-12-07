import {animateQuestionTitle, answerCard, showAnswer} from './question-motion.mjs';

const custom = 'Écrire ma propre réponse';
const items = [
  ['dream','Ta motivation','Quel est ton rêve ultime ?', ['✦  Faire mes premiers 1 000 €','◈  Vivre avec plus d’autonomie','♥  Rendre mes parents fiers','↗  Quitter mon travail','◎  Réorienter mes études',custom]],
  ['experience','Ton parcours','Depuis combien de temps tu fais du SaaS ?', ['Je n’en ai jamais fait','Moins d’un an','Entre 1 et 3 ans','Plus de 3 ans']],
  ['revenue','Ta situation','Quels sont tes revenus mensuels ?', ['Rien pour l’instant','100 à 999 €','1 000 à 4 999 €','5 000 à 10 000 €','Plus de 10 000 €']],
  ['platforms','Ton audience','Sur combien de plateformes publies-tu ?', ['4 et plus','3','2','1','Aucune pour l’instant']],
  ['online','Ton projet','As-tu déjà un SaaS en ligne ?', ['Oui','Pas encore']],
  ['obstacle','Ce qui bloque','Qu’est-ce qui t’empêche d’atteindre ce rêve ?', ['Je manque de méthode','J’ai du mal à me concentrer','J’essaie sans obtenir le résultat voulu','Je commence tout juste',custom]],
  ['persistence','Ton rythme','Comment réagis-tu quand un projet devient difficile ?', ['◔  J’abandonne facilement','◑  Je décroche souvent','◕  Ça dépend','●  Je cherche une autre approche','✸  Je persévère']],
  ['time','Ton temps','Combien d’heures peux-tu y consacrer chaque semaine ?', ['Moins de 5 h','De 5 à 15 h','Plus de 15 h']],
  ['target','Ton objectif à trois mois','Quel revenu mensuel aimerais-tu atteindre ?', 'range'],
  ['situation','Ta situation','Comment gagnes-tu ta vie aujourd’hui ?', ['Je suis salarié','Je suis indépendant','Je suis étudiant','Je suis en transition','J’ai déjà une activité',custom]],
  ['onlineBusiness','Ton expérience','Où en es-tu avec les projets en ligne ?', ['Je n’ai jamais rien lancé','J’ai lancé puis arrêté','J’ai déjà vendu quelque chose','J’ai déjà une activité qui tourne']],
  ['frustration','Ce qui pèse','Qu’est-ce qui te frustre le plus aujourd’hui ?', ['Mes revenus plafonnent','Je manque de temps libre','Je me compare aux autres','J’ai peur de rater une occasion',custom]],
  ['barrier','Le vrai blocage','Qu’est-ce qui t’a arrêté jusqu’ici ?', ['Trouver la bonne idée','Construire le produit','Trouver des clients','Terminer ce que j’ai commencé',custom]],
  ['limits','Tes limites','Quelles actions veux-tu éviter ?', ['Passer des appels de vente','Me montrer en vidéo','Aucune de ces actions',custom],'multi'],
  ['expectation','Pour aujourd’hui','Qu’est-ce que tu veux accomplir en priorité ?', ['Préparer mes premières ventes','Choisir mon idée de SaaS','Mettre un premier produit en ligne']],
  ['purpose','Ton cap','Au fond, qu’est-ce que tu recherches ?', ['Une activité qui demande moins de présence','Sortir de ma situation actuelle','Choisir plus librement mon temps','Me prouver que j’en suis capable',custom]],
  ['deadline','Ton échéance','Quand veux-tu avoir un premier signal ?', ['Aujourd’hui','Dans une semaine','Dans deux semaines','Dans un mois']],
  ['buyer','Ton premier client','À qui préfères-tu vendre ?', ['Des professionnels','Des particuliers']],
  ['future','Dans un an','Décris en une phrase la situation que tu veux atteindre.', 'writable'],
];
const intro = ['methode','bienvenue','idee','prompt','objectif'];
const chapters = [
  0,'reassurance',1,2,3,4,5,6,7,8,'influence','clips','projection',
  ...intro,'espace',9,10,11,12,13,14,15,16,17,18,'cap','recap','engagement','garantie','formules',
];
export const journeyLength = chapters.length;
export const euros = value => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);
const count = goal => Math.ceil(goal/49);
const escape = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const capGoal = value => Math.max(1000,Math.min(50000,Number(value)||3000));
export function projection(goal, influence, clips) {
  const target = capGoal(goal);
  const channels = [['Ton produit',influence&&clips?60:influence||clips?75:100]];
  if (influence) channels.push(['Influenceurs',25]);
  if (clips) channels.push(['Clippers',influence?15:25]);
  return {target, clients:count(target), low:Math.round(target*.87/50)*50, high:Math.round(target*1.13/50)*50,
    channels:channels.map(([label,weight])=>[label,Math.round(target*.87*weight/100),Math.round(target*1.13*weight/100)])};
}
const choice = (answer,options,multi=false) => options.map((label,i)=>`<label class="option"><input type="${multi?'checkbox':'radio'}" name="answer" value="${i}" ${multi?'': 'required'} ${(multi?answer?.includes?.(String(i)):answer===String(i))?'checked':''}><span>${label}</span></label>`).join('');
const salesFAQ = [
  ['Est-ce que je peux commencer sans savoir coder ?', 'Le dossier détaille un premier flux à prototyper. Tu peux le tester à la main puis transmettre le prompt à Base44, Codex ou ChatGPT Work.'],
  ['Comment les idées sont-elles choisies ?', 'Tes compétences, tes disponibilités et ton accès aux premiers prospects guident le classement. Le dossier explique les raisons de la recommandation.'],
  ['Quand puis-je voir un résultat ?', 'Le dossier s’ouvre tout de suite dans la version privée. Les échanges avec tes prospects donnent les premiers signaux sur la demande.'],
  ['Que couvre la garantie affichée ?', 'La garantie de 48 h est une proposition pour une future offre commerciale, soumise à des conditions à publier. Cette prévisualisation est gratuite.'],
  ['Comment arrêter un abonnement ?', 'Les deux formules récurrentes sont présentées à titre de démonstration. Les modalités de résiliation accompagneront l’offre définitive.'],
];
export const faqRows = rows => rows.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');
const plans = [['month','1 mois','25,00 €','par mois','Idées et prompt de construction','0,83 € / jour','50,00 €','−50 %'],['quarter','3 mois','40,00 €','tous les 3 mois','Idées, prompt et 30 vidéos prévues','0,44 € / jour','100,00 €','−60 %'],['life','À vie','150,00 €','en une fois','Idées, prompt, vidéos, plan complet et accompagnement prévus','Sans renouvellement','500,00 €','−70 %']];
export function offerHTML(selected='quarter') {
  return `<div class="offer-content"><div class="offer-note"><strong>Garantie 48 h à l’étude</strong><p>Scénario envisagé : remboursement sous conditions si le pilote ne génère aucune vente après 48 h d’application. <a class="text-link" href="#remboursement">Consulter les conditions</a></p></div>
  <fieldset class="pricing" aria-label="Formules de démonstration">${plans.map(([id,name,price,term,includes,daily,reference,discount])=>`<label class="price-card"><input name="plan" type="radio" value="${id}" ${selected===id?'checked':''}><span class="price-name">${name}</span><span class="price-demo">Référence fictive <s>${reference}</s> · ${discount}</span><strong>${price}</strong><span>${term}</span><span>${includes}</span><span class="small">${daily}</span></label>`).join('')}</fieldset>
  <p class="fineprint">Exemple de grille et de remises · Paiement indisponible dans cette version privée. Moyens prévus : Whop, carte bancaire et Apple Pay selon disponibilité.</p>
  <div class="offer-details"><h2>Ce que les formules prévoient</h2><ul><li>Idées et prompt adapté à ton profil</li><li>Plan de lancement sur 30 jours</li><li>Vidéos marketing et analyse du site selon la formule</li><li>Accompagnement et suivi personnalisé dans la formule à vie</li></ul>
  <h2>Les questions qu’on nous pose</h2><div class="faq-wrap">${faqRows(salesFAQ)}</div></div></div>`;
}
const textPanels = {
  reassurance:['Tu démarres ici','Ton premier test compte plus que ton point de départ.','Commence avec ce que tu as déjà : un métier que tu connais, des contacts ou une communauté où poser une question. Place Libre illustre comment transformer un créneau de salon perdu en hypothèse à tester.'],
  methode:['Ta prochaine étape','Une méthode pour passer à l’action.','Transforme ton objectif en une action cette semaine : trouver un problème, parler à une personne concernée et lui proposer un test.'],
  bienvenue:['Ton atelier','Bienvenue dans TrendySaaS.','Tu vas comparer trois idées issues du catalogue éditorial. Pour l’idée choisie, tu obtiendras un prompt et un plan sur 30 jours.'],
  idee:['L’idée','Pars d’un problème que des gens rencontrent.','Repère une tâche répétitive ou frustrante. Demande comment elle est résolue aujourd’hui et ce que vaudrait une solution plus simple.'],
  prompt:['Le prompt','Décris l’application que tu veux construire.','Le dossier précise les écrans, les données et le test de réussite. Tu peux utiliser le prompt dans Base44, ChatGPT Work ou Codex.'],
  objectif:['Ton cap','Prépare une offre que tu peux tester.','Une conversation avec un prospect peut déjà préciser le problème ou le prix avant de passer du temps à construire.'],
  cap:['Ton cap','Choisis un objectif mesurable.','Teste d’abord si une personne accepte un rendez-vous, un essai ou le prix que tu proposes.'],
  garantie:['Conditions du pilote','Ce que prévoit la future garantie.','La version privée est gratuite. Une garantie commerciale de 48 heures figure dans la maquette des offres. Les conditions définitives seront publiées si la garantie est activée.'],
};
function controls(label='Continuer',extra='') {
  return `<p class="form-error" role="status" id="journey-error"></p><div class="actions quiz-actions"><button class="button secondary" id="journey-back" type="button">Retour</button><button class="button" type="submit">${label}</button>${extra}</div>`;
}
const makeHeading = (top,title,desc='') => `<p class="eyebrow">${top}</p><h1 id="journey-title">${title}</h1>${desc?`<p class="lead">${desc}</p>`:''}`;
export function renderJourney(state) {
  const {step, answers} = state;
  const part = chapters[step];
  const index = typeof part==='number' ? part : chapters.slice(0,step).filter(x=>typeof x==='number').length-1;
  const bar = `<div class="progress-line"><span>Parcours de création</span><span>Question ${index+1} sur ${items.length}</span></div><progress class="bar" max="${chapters.length}" value="${step+1}" aria-label="Progression du parcours"></progress>`;
  let body = '', heading = '', label = 'Continuer', extra = '';
  if (typeof part==='number') {
    const [key,top,title,options,mode] = items[part];
    heading = makeHeading(top,title);
    if (options==='range') {
      const value = capGoal(answers.target);
      body = `<div class="target-panel"><output id="goal-value" for="goal">${euros(value)}</output><div class="range-labels"><span>1 000 €</span><span>50 000 €</span></div><input type="range" id="goal" name="goal" min="1000" max="50000" step="100" value="${value}" aria-label="Objectif mensuel en euros"><p id="goal-clients">À 49 € par mois, il faudrait ${count(value)} clients.</p><p class="small">Exercice de calcul, avec un prix d’exemple.</p></div>`;
    } else if (options==='writable') {
      body = `<label for="future" class="small">Ta réponse (facultatif)</label><textarea id="future" name="future" rows="4" maxlength="220" placeholder="Dans un an, j’aimerais…">${escape(answers.future)}</textarea>`;
      extra = '<button class="button secondary" type="button" id="skip-future">Passer cette étape</button>';
      label = 'Valider';
    } else {
      const active = mode==='multi' ? answers[key]?.includes?.(String(options.length-1)) : answers[key]===String(options.length-1);
      const details = key==='time' ? 'Choisis le temps que tu peux dégager chaque semaine ce mois-ci.' : key==='buyer' ? 'Pense à qui tu peux joindre et qui décide d’acheter.' : '';
      body = `${details?`<p class="lead">${details}</p>`:''}<div class="options">${choice(answers[key],options,mode==='multi')}</div>${options.includes(custom)?`<div class="open-sector" id="journey-custom" ${active?'':'hidden'}><label for="custom-answer">Écris ta réponse</label><input id="custom-answer" name="custom" maxlength="130" value="${escape(answers[key+'Custom'])}"></div>`:''}`;
    }
  } else if (part==='influence'||part==='clips') {
    const progress = part==='influence'?33:67;
    const title = part==='influence'?'Veux-tu envisager des partenariats avec des influenceurs ?':'Veux-tu envisager de travailler avec des monteurs de clips ?';
    heading = makeHeading('Préparation de ton scénario',title,part==='influence'?'Des créateurs rémunérés pourraient présenter ton produit à leur audience.':'Des monteurs peuvent produire des extraits courts à distribuer sur les réseaux.');
    body = `<div class="scenario-load"><progress class="bar" value="${progress}" max="100" aria-label="Préparation du scénario"></progress><strong>${progress} %</strong><ol><li>Lire tes réponses</li><li>Choisir des canaux</li><li>Calculer les volumes indicatifs</li></ol></div><div class="options">${choice(answers[part],['Non','Oui'])}</div>`;
  } else if (part==='projection') {
    const p = projection(answers.target,answers.influence==='1',answers.clips==='1');
    heading = makeHeading('Ton potentiel · Simulation','Un scénario pour ton objectif.', 'Une simulation arithmétique, sans données de marché. Les montants et canaux sont des hypothèses de travail.');
    body = `<div class="target-panel"><strong class="range-total">${euros(p.low)} à ${euros(p.high)}</strong><span>par mois · fourchette illustrative</span></div>
    <dl class="scenario-metrics"><div><dt>Clients nécessaires</dt><dd>${p.clients}</dd></div><div><dt>Abonnement hypothétique</dt><dd>49 € / mois</dd></div><div><dt>Objectif mensuel</dt><dd>${euros(p.target)}</dd></div></dl><ul class="channel-list">${p.channels.map(([channel,low,high])=>`<li><span>${channel}</span><strong>${euros(low)} à ${euros(high)}</strong></li>`).join('')}</ul>`;
  } else if (part==='espace') {
    heading = makeHeading('Ton espace','Retrouve ton parcours sur cet appareil.', 'Renseigne ton prénom si tu veux personnaliser l’accueil. Ta progression est déjà sauvegardée dans ce navigateur.');
    body = `<label class="small" for="journey-name">Prénom (facultatif)</label><input id="journey-name" name="nickname" maxlength="35" autocomplete="given-name" value="${escape(state.nickname)}"><div class="offer-note"><strong>Connexion de la version privée</strong><p>L’espace actuel enregistre ta progression sur cet appareil. Google et e-mail avec mot de passe sont prévus pour un futur espace synchronisé.</p><button class="button secondary" type="button" disabled>Continuer avec Google</button><div class="auth-demo"><span class="small">E-mail et mot de passe (connexion prévue)</span></div></div>`;
  } else if(part==='recap') {
    heading = makeHeading('La suite','Comment tu vas préparer ton lancement.');
    body = '<ol class="recap-list"><li><strong>Choisir une piste.</strong> Compare les idées selon ton profil.</li><li><strong>Préparer la démo.</strong> Utilise le prompt et les scripts vidéo du dossier.</li><li><strong>Vérifier la demande.</strong> Propose un pilote et relève les retours.</li></ol>';
    label = 'Voir les formules';
  } else if(part==='engagement') {
    heading = makeHeading('Ton engagement','Réserve du temps à ton premier test.', 'Choisis une petite action faisable aujourd’hui, par exemple écrire à un prospect.');
    body = `<button class="commitment" id="hold" type="button" aria-describedby="hold-description"><svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M8 23v-3a14 14 0 0 1 28 0v10M13 27v-7a9 9 0 0 1 18 0v12M18 33V20a4 4 0 0 1 8 0v8c0 4 2 7 5 9m-9-13v7c0 4-2 7-4 9m-9-10c0 3-1 5-2 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Maintenir pour confirmer</span></button><p id="hold-description" class="small">Tu peux aussi cocher la confirmation directement.</p><label class="option consent"><input id="commit-check" type="checkbox" name="commit" ${answers.commit?'checked':''}><span>Je m’engage à faire une action pour tester mon idée.</span></label>`;
  } else if(part==='formules') {
    heading = makeHeading('Offres prévues · Démonstration','Choisis la formule qui t’intéresse.', 'Pendant le test privé, tu peux continuer et ouvrir ton dossier gratuitement.');
    body = `<details class="timer-demo"><summary>Essayer le compte à rebours de démonstration</summary><p>Ce minuteur illustre un écran d’offre. La sélection reste disponible à zéro.</p><button class="button secondary" id="timer-start" type="button">Lancer le minuteur</button> <output id="timer-display" aria-live="off">10:00</output></details>${offerHTML(answers.plan)}`;
    label = 'Continuer gratuitement';
  } else {
    heading = makeHeading(...textPanels[part]);
  }
  return `<section class="flow"><div class="${part==='formules'?'shell':'narrow'}"><div class="card quiz-card journey-card">${bar}${heading}<form id="journey-form" aria-labelledby="journey-title">${body}${answerCard()}${controls(label,extra)}</form><p class="fineprint">Progression sauvegardée sur cet appareil.</p></div></div></section>`;
}
export function bindJourney(state, {save, render, move, done}) {
  const form = document.querySelector('#journey-form');
  const part = chapters[state.step];
  const entry = typeof part==='number' ? items[part] : null;
  const key = entry?.[0] ?? part;
  const {answers} = state;
  if (entry || part==='influence' || part==='clips') animateQuestionTitle(document.querySelector('#journey-title'));
  const feedbackByQuestion = {
    experience:'On ajustera la difficulté des idées à ton expérience.',
    time:'On comparera le temps de construction avec tes disponibilités.',
    limits:'Tes limites aident à choisir une façon de contacter tes premiers prospects.',
    buyer:'Cette préférence aide à cibler tes premiers clients.',
    deadline:'Ton échéance sera reprise dans ton plan de premier contact.',
  };
  const updateFeedback = (animate = true) => {
    const controls = [...form.querySelectorAll('[name="answer"]:checked')];
    const labels = controls.map(control=>control.closest('label').querySelector('span').textContent.trim());
    showAnswer(form,labels.length ? (labels.length === 1 ? labels[0] : `${labels.length} réponses sélectionnées`) : '',
      feedbackByQuestion[key] ?? 'Réponse enregistrée sur cet appareil.',animate);
  };
  updateFeedback(false);
  state.question = chapters.slice(0,state.step+1).filter(item=>typeof item==='number').length;
  save();
  const selected = () => new FormData(form).getAll('answer');
  const next = () => {
    if (state.step === chapters.length-1) return done();
    state.step += 1;
    save();
    render();
  };
  document.querySelector('#journey-back').onclick = () => {
    if (state.step===0) return move('accueil');
    state.step -= 1;
    save();
    render();
  };
  form.addEventListener('input',event=>{
    const el = event.target;
    if(el.name==='goal'){
      answers.target=capGoal(el.value);
      document.querySelector('#goal-value').textContent=euros(answers.target);
      const estimate = `À 49 € par mois, il faudrait ${count(answers.target)} clients.`;
      document.querySelector('#goal-clients').textContent=estimate;
    }
    if(el.name==='custom') answers[key+'Custom']=el.value;
    if(el.name==='future') answers.future=el.value;
    if(el.name==='nickname') state.nickname=el.value;
    if(el.name==='commit') answers.commit=el.checked;
    if(el.name==='plan') answers.plan=el.value;
    save();
  });
  form.addEventListener('change',event=>{
    if (event.target.name==='goal') {
      showAnswer(form, `Objectif de ${euros(answers.target)} par mois`, 'Le scénario utilisera ce montant comme hypothèse.');
      return;
    }
    if (event.target.name==='future' && event.target.value.trim()) {
      showAnswer(form,'Réponse enregistrée','Tu peux revenir sur cette réponse à tout moment.');
      return;
    }
    if(event.target.name!=='answer') return;
    const multi = entry?.[4]==='multi';
    if(multi) {
      const controls = [...form.querySelectorAll('[name="answer"]')];
      for(const control of controls) {
        if(control!==event.target&&event.target.checked&&(control.value==='2'||event.target.value==='2')) control.checked=false;
      }
    }
    const values=selected();
    answers[key]=multi?values:values[0];
    const open=document.querySelector('#journey-custom');
    if(open) open.hidden=!values.includes(String(entry[3].length-1));
    save();
    updateFeedback();
  });
  document.querySelector('#skip-future')?.addEventListener('click',()=>{
    delete answers.future;
    next();
  });
  document.querySelector('#timer-start')?.addEventListener('click',event=>{
    event.currentTarget.disabled=true;
    const display=document.querySelector('#timer-display');
    const finish=Date.now()+600000;
    const interval=setInterval(()=>{
      const seconds=Math.max(0,Math.ceil((finish-Date.now())/1000));
      if(!display.isConnected||seconds===0) clearInterval(interval);
      display.textContent=[Math.floor(seconds/60),seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
    },1000);
  });
  const hold=document.querySelector('#hold');
  if(hold) {
    let timer;
    const stop=()=>{clearTimeout(timer);hold.classList.remove('holding');};
    hold.addEventListener('pointerdown',event=>{
      if(event.button!==0) return;
      stop();
      hold.setPointerCapture(event.pointerId);
      hold.classList.add('holding');
      timer=setTimeout(()=>{
        const checkbox=document.querySelector('#commit-check');
        if(checkbox) {checkbox.checked=true;answers.commit=true;save();hold.querySelector('span').textContent='Engagement confirmé';}
        stop();
      },950);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture','blur']) hold.addEventListener(event,stop);
    hold.addEventListener('click',event=>{
      if(event.detail!==0) return;
      const checkbox=document.querySelector('#commit-check');
      checkbox.checked=true;
      answers.commit=true;
      save();
      hold.querySelector('span').textContent='Engagement confirmé';
    });
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const error=document.querySelector('#journey-error');
    if(entry?.[4]==='multi'&&!selected().length) return void(error.textContent='Choisis au moins une réponse.');
    if(part==='engagement'&&!answers.commit) return void(error.textContent='Confirme ton engagement pour continuer.');
    if(key==='target') answers.target=capGoal(form.elements.goal.value);
    if(part==='formules') answers.plan=form.elements.plan.value;
    next();
  });
}
export function profileFromJourney(answers, existing) {
  const hours = ['3','8','20'][Number(answers.time)] ?? '8';
  const level = ['0','1','1','2'][Number(answers.experience)] ?? '0';
  const sector = answers.situation==='2' ? 'student' : answers.situation==='1' || answers.situation==='4' ? 'solo' : answers.buyer==='0' ? 'local' : 'creator';
  const channelsToAvoid=answers.limits??[];
  const channel=channelsToAvoid.includes('0')||channelsToAvoid.includes('1')?'email':answers.platforms==='4'?'community':'dm';
  return {...existing,level,hours,sector,contact:existing.sector===sector?(existing.contact??'none'):'none',channel,target:capGoal(answers.target),
    deadline:['aujourd’hui','sous une semaine','sous deux semaines','sous un mois'][Number(answers.deadline)]};
}
