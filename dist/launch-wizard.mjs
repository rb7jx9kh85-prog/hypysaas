import {eur,ideas,questions,sanitizeSetup,scenario} from './launch-choices.mjs';

const logos={paypal:'paypal.svg',revolut:'revolut.svg',boursobank:'boursobank.webp',pixpay:'pixpay.avif'};
const launchLabels=['Idée','Objectif','Échéance','Prix','Paiements','Temps','Accompagnement','Plan'];
const safe=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const launchKey=userId=>`trndysaas.launch.${userId??'guest'}`;
function readDraft(userId) {
  try { return JSON.parse(localStorage.getItem(launchKey(userId))); }
  catch { return null; }
}
export function clearLaunchDraft(userId) {
  try { localStorage.removeItem(launchKey(userId)); } catch {}
}

export function buildAnimation(title,description) {
  return `<div class="card launch-building" role="status">
    <div class="launch-art" aria-hidden="true"><span class="launch-orbit"></span><span class="launch-orbit launch-orbit-alt"></span>
      <div class="launch-drawing"><div class="launch-window"><b></b><b></b><b></b></div><i></i><i></i><i></i></div>
      <span class="launch-spark launch-spark-top">✦</span><span class="launch-spark launch-spark-bottom">✧</span>
    </div>
    <h2>${title}</h2><p>${description}</p>
    <div class="launch-loading-line" aria-hidden="true"></div></div>`;
}

export function mountLaunch(panel,{project,userId,onLaunch}={}) {
  const firstStep=project&&!project.suggestedIdea?0:1;
  const previous=readDraft(userId);
  const saved=previous?.name===(project?.name??null)?previous:null;
  const guest=readDraft()?.setup;
  let setup={goal:'3000',...guest,idea:project?.suggestedIdea??ideas[0].id,...project?.setup,...saved?.setup};
  if(!project) setup.idea=ideas[0].id;
  let step=Number.isInteger(saved?.step)?Math.max(firstStep,Math.min(7,saved.step)):firstStep;
  if(!ideas.some(idea=>idea.id===setup.idea)){
    setup.idea=project?.suggestedIdea??ideas[0].id;
    step=firstStep;
  }

  function save() {
    try{localStorage.setItem(launchKey(userId),JSON.stringify({name:project?.name??null,step,setup}));}catch{}
  }

  function advance() {
    step++;
    save();
    render(true);
  }

  function counter(element,target){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){element.textContent=eur(target);return;}
    let start;
    const frame=now=>{
      if(!element.isConnected) return;
      start??=now;
      const progress=Math.min(1,(now-start)/780);
      element.textContent=eur(Math.round(target*(1-(1-progress)**3)));
      if(progress<1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function render(focus=false) {
    const question=questions[step-1];
    const completed=step===7?sanitizeSetup(setup):null;
    if(step===7&&!completed){step=firstStep;save();render(true);return;}
    const estimate=completed?scenario(completed):null;
    const top=`<p class="eyebrow">${launchLabels[step]} · ${step+1-firstStep} sur ${8-firstStep}</p><progress class="bar" max="${8-firstStep}" value="${step+1-firstStep}" aria-label="Progression du plan de lancement"></progress>`;
    const back=step>firstStep?'<button type="button" class="button secondary" id="launch-back">Retour</button>':'';
    let body;
    if(step===0){
      body=`<h2 tabindex="-1">Choisis le format de ton SaaS</h2><p>Trois façons de donner vie à ${safe(project.name)} pour ${safe(project.audience)}.</p>
        <fieldset class="launch-options"><legend class="sr-only">Formats de SaaS</legend>${ideas.map((idea,i)=>`<label>
        <input type="radio" name="answer" value="${idea.id}" required ${setup.idea===idea.id?'checked':''}><span class="launch-icon" aria-hidden="true">${['↗','▦','✧'][i]}</span><span><strong>${idea.name}</strong><small>${idea.description}</small></span></label>`).join('')}</fieldset>`;
    } else if(question?.type==='range'){
      body=`<h2 tabindex="-1">${question.title}</h2><output id="launch-goal-value" for="launch-goal"></output>
        <label class="sr-only" for="launch-goal">Objectif mensuel</label><input id="launch-goal" name="answer" type="range" min="0" max="50000" step="100" value="${safe(setup.goal)}">
        <div class="launch-range-labels"><span>0 €</span><span>50 000 €</span></div><p id="launch-daily" class="small"></p>`;
    } else if(question){
      body=`<h2 tabindex="-1">${question.title}</h2>${question.note?`<p>${question.note}</p>`:''}
        <fieldset class="launch-options"><legend class="sr-only">${question.title}</legend>${question.choices.map(([id,title],i)=>`<label>
        <input type="radio" name="answer" value="${id}" required ${setup[question.key]===id?'checked':''}>
        ${question.key==='provider'?`<img class="launch-brand" src="/brands/${logos[id]}" alt="" width="52" height="28">`:`<span class="launch-icon" aria-hidden="true">${['◌','◐','●','✦'][i]}</span>`}
        <strong>${title}</strong></label>`).join('')}</fieldset>`;
    } else {
      body=`<h2 tabindex="-1">Ton scénario de lancement</h2><p>Ton objectif est de ${eur(estimate.monthly)} par mois. Voici le nombre de clients à viser dans un scénario avec 5 000 € de plus.</p>
        <div class="launch-projection"><span class="sr-only">${eur(estimate.target)} par mois</span><strong id="launch-projection" aria-hidden="true">0 €</strong><small>Chiffre d’affaires mensuel hypothétique</small></div>
        <p>${estimate.clients.toLocaleString('fr-FR')} clients à ${eur(Number(completed.price))} chacun. Ce calcul ne prédit ni tes ventes ni ton bénéfice.</p>`;
    }
    panel.innerHTML=`<form id="studio-launch" class="card studio-pay launch-panel">${top}${body}
      <div class="actions">${back}${step===7&&!onLaunch?'<a class="button" href="/#studio">Créer mon projet automatiquement</a>':`<button class="button" type="submit">${step===7?'Lancer mon business':'Continuer'}</button>`}</div>
      <p class="small launch-message" role="status"></p></form>`;
    const form=panel.querySelector('form');
    panel.querySelector('#launch-back')?.addEventListener('click',()=>{step--;save();render(true);});
    if(focus) form.querySelector('h2').focus();
    const range=panel.querySelector('#launch-goal');
    if(range){
      const update=()=>{
        setup.goal=range.value;
        panel.querySelector('#launch-goal-value').textContent=eur(Number(range.value));
        const day=(Number(range.value)/30).toLocaleString('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2});
        panel.querySelector('#launch-daily').textContent=`Soit ${day} par jour sur 30 jours.`;
        save();
      };
      range.addEventListener('input',update);
      update();
    }
    if(step===7) counter(panel.querySelector('#launch-projection'),estimate.target);
    form.onsubmit=async event=>{
      event.preventDefault();
      if(step!==7){
        const answer=new FormData(form).get('answer');
        if(!answer) return;
        setup[question?.key??'idea']=answer;
        advance();
        return;
      }
      const values=sanitizeSetup(setup);
      if(!values||!onLaunch) return;
      panel.innerHTML=buildAnimation('On assemble ton kit de lancement.','On applique tes réponses au site, au plan et aux prompts.');
      try{await onLaunch(values);}
      catch(error){if(panel.isConnected){render(true);panel.querySelector('[role=status]').textContent=error.message;}}
    };
  }
  render();
}

const formats=['Face caméra','Démo écran','Avant / après illustré','Mini-tutoriel','Question à ton public'];
const topics=['le problème de départ','le premier essai','l’erreur fréquente','une objection','une tâche répétitive','le retour d’un testeur, si tu en as un'];
export function scriptBatch(project,angle='') {
  const subject=angle.trim().slice(0,100);
  return formats.flatMap(format=>topics.map(topic=>({
    title:`${format} · ${topic}`,
    script:`Accroche : pose une question sur ${topic}${subject?` pour le sujet « ${subject} »`:''}. Montre un exemple de « ${project.offer} » avec ${project.name}. Termine en invitant ${project.audience} à essayer ou à donner un retour.`,
  })));
}
