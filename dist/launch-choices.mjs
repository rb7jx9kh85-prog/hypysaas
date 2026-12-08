export const studioIntake=[
  {key:'sector',title:'Quel secteur connais-tu le mieux ?',options:[
    ['local','Commerces locaux'],['creator','Créateurs de contenu'],['solo','Indépendants'],['student','Associations étudiantes'],['auto','Laisse l’outil choisir'],
  ]},
  {key:'priority',title:'Que veux-tu privilégier pour la première version ?',options:[
    ['original','Simplifier une tâche répétitive'],['dashboard','Centraliser des informations dispersées'],['assistant','Guider le client étape par étape'],['auto','Laisse l’outil choisir'],
  ]},
];
export const ideas=[
  {id:'original',name:'L’outil métier',description:'Une seule tâche répétitive à simplifier dès la première version.'},
  {id:'dashboard',name:'Le tableau de bord',description:'Un espace qui rassemble les actions, les échéances et les résultats.'},
  {id:'assistant',name:'L’assistant guidé',description:'Un parcours qui transforme des réponses courtes en un résultat exploitable.'},
];
export const questions=[
  {key:'goal',title:'Quel chiffre d’affaires mensuel vises-tu ?',type:'range'},
  {key:'deadline',title:'Quand veux-tu lancer ton projet ?',choices:[['today','Aujourd’hui'],['week','Cette semaine'],['month','Dans le mois']]},
  {key:'price',title:'Quel prix veux-tu tester par client ?',choices:[['9','9 €'],['29','29 €'],['79','79 €'],['199','199 €']]},
  {key:'provider',title:'Quel moyen envisages-tu pour recevoir tes paiements ?',choices:[['paypal','PayPal'],['revolut','Revolut'],['boursobank','BoursoBank'],['pixpay','Pixpay']],note:'Ce choix guide le plan. Aucun compte de paiement ne sera connecté par le questionnaire.'},
  {key:'time',title:'Combien de temps peux-tu y consacrer ?',choices:[['15','15 minutes'],['30','30 minutes'],['60','1 heure'],['day','Toute la journée']]},
  {key:'help',title:'Tu préfères qu’on te prépare la première version ?',choices:[['yes','Oui, prépare-la'],['no','Non, je veux la personnaliser']],note:'Le fichier HTML est fourni dans les deux cas.'},
];
export function sanitizeSetup(input) {
  if(!ideas.some(idea=>idea.id===input?.idea)) return null;
  const value=input.goal;
  const goal=typeof value==='number'||(typeof value==='string'&&/^\d+$/.test(value))?Number(value):NaN;
  if(!Number.isInteger(goal)||goal<0||goal>50000) return null;
  const setup={idea:input.idea,goal};
  for(const {key,choices} of questions.slice(1)){
    const value=String(input[key]??'');
    if(!choices.some(([id])=>id===value)) return null;
    setup[key]=value;
  }
  return setup;
}
export const eur=value=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);
export function scenario(setup) {
  const monthly=Number(setup.goal);
  const target=monthly+5000;
  return {target,monthly,daily:monthly/30,clients:Math.ceil(target/Number(setup.price))};
}
