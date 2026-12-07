import {catalog, optionLabel, questions} from './catalog.mjs';

export const difficultyLabel = ['Accessible', 'Intermédiaire', 'Avancé'];
export const priceLabel = idea => `${idea.price} € / ${idea.unit}`;
export const complete = profile => questions.every(q => q.options.some(([value]) => value === profile?.[q.key]));
export const score = (idea, profile) => {
  const hours = Number(profile.hours);
  const gap = idea.difficulty - Number(profile.level);
  const fit = Math.min(100, (idea.sector === profile.sector ? 55 : profile.sector === 'other' ? 32 : 19)
    + (idea.hours <= hours * 2 ? 45 : idea.hours <= hours * 3 ? 30 : 14));
  const feasibility = gap <= 0 ? 100 : gap === 1 ? 64 : 30;
  const contact = profile.contact === idea.sector ? 70 : profile.contact === 'none' ? 30 : 20;
  const channelMatch = idea.channels.includes(profile.channel);
  const reach = contact + (channelMatch ? 30 : 12);
  const total = Math.round(fit * .40 + feasibility * .25 + reach * .35);
  const sector = idea.sector === profile.sector ? 'Tu connais déjà ce secteur.'
    : profile.sector === 'other' ? 'Cette piste élargit ta recherche à un secteur voisin ou à découvrir.'
    : 'Cette piste te fait explorer un autre secteur.';
  const workload = idea.hours <= hours * 2 ? 'Le MVP tient dans deux semaines à ton rythme.'
    : `Le MVP dépasse deux semaines à ton rythme. Commence par ${idea.features[0].toLowerCase()}.`;
  const access = profile.contact === idea.sector ? 'Tu peux déjà contacter cette cible.' : 'Il te faudra repérer de premiers contacts dans cette niche.';
  const channel = channelMatch ? 'Ton canal préféré convient à ce test.' : `Canal conseillé pour cette idée : ${optionLabel('channel', idea.channels[0]).toLowerCase()}.`;
  return {idea, fit, feasibility, reach, total, why: `${sector} ${workload} ${access} ${channel}`};
};
export const rank = profile => catalog.map(idea => score(idea, profile)).sort((a,b) => b.total - a.total || b.reach - a.reach || a.idea.hours - b.idea.hours || a.idea.id.localeCompare(b.idea.id)).slice(0,3);

export function makeDossier(idea, profile) {
  const hours = Number(profile.hours);
  const scope = idea.hours > hours * 2
    ? `Avec environ ${hours} h/semaine, concentre le premier prototype sur « ${idea.features[0]} » et simule le reste à la main.`
    : `Avec environ ${hours} h/semaine, réserve ${Math.ceil(idea.hours / hours)} semaine(s) au MVP et teste le flux principal dès la semaine 2.`;
  const approach = profile.level === '0' ? 'Privilégie un prototype guidé et une interface sans configuration complexe.'
    : profile.level === '1' ? 'Utilise une architecture simple et des composants réutilisables, avec des instructions de mise en route.'
      : 'Ajoute une validation des données et un test automatisé du flux critique.';
  const introByChannel = {
    dm: 'Envoie des messages courts et personnalise la première phrase à partir de leur activité.',
    email: 'Écris des e-mails individuels avec un objet précis et relance une fois.',
    video: 'Publie un Reel de démonstration et invite les personnes concernées à demander le pilote en message privé.',
    field: 'Présente le pilote par téléphone ou sur place et propose un échange de dix minutes.',
    community: 'Partage le problème dans une communauté qui autorise ce type de publication, puis échange avec les volontaires.',
  };
  const sourcing = profile.contact === idea.sector
    ? 'Commence par cinq contacts que tu connais déjà.'
    : 'Identifie cinq prospects à partir d’annuaires, de communautés ou de profils professionnels publics.';
  const bridge = profile.sector === 'other' && profile.other?.trim()
    ? ` Comme tu connais « ${profile.other.trim()} », cherche un contact dans ce réseau qui peut te présenter la cible.` : '';
  const prompt = [
    `Construis le MVP web en français de ${idea.name}. Objectif : aider les ${idea.target} pour que ${idea.outcome}.`,
    `Problème : ${idea.problem} Proposition : ${idea.summary}`,
    `Profil du fondateur : ${optionLabel('level',profile.level)}. ${scope} ${approach}`,
    `Écrans : ${idea.screens.join(', ')}.`,
    `Fonctions prioritaires :\n${idea.features.map(x=>'- '+x).join('\n')}`,
    `Modèle de données :\n${idea.data.map(x=>'- '+x).join('\n')}`,
    `Critères de réussite : ${idea.success} Le parcours principal est utilisable sur mobile, avec des états vides, des erreurs compréhensibles et un jeu de données signalé comme démonstration. Fournis les étapes pour lancer et vérifier le MVP.`,
  ].join('\n\n');
  const weeks = [
    ['Jours 1 à 7 · Valider la demande', `${idea.validation} ${sourcing}${bridge} Note les derniers cas vécus, le temps perdu et les engagements au prix proposé.`],
    ['Jours 8 à 14 · Construire', `${scope} Prépare les écrans ${idea.screens.join(', ')}. Fais tester le cas « ${idea.scene} » et vérifie ce résultat : ${idea.success}`],
    ['Jours 15 à 21 · Lancer', `Donne accès au flux « ${idea.features[0]} » à deux pilotes. ${introByChannel[profile.channel]} Présente l’hypothèse de ${priceLabel(idea)} et demande une date de démarrage ferme.`],
    ['Jours 22 à 30 · Améliorer', `Observe si ${idea.outcome}. Corrige le blocage le plus fréquent, invite les pilotes à réessayer et relève combien accepteraient de poursuivre à ${priceLabel(idea)}.`],
  ];
  const scripts = [
    `Le problème · « Exemple : ${idea.scene}. Aujourd’hui, on ${idea.workaround}. Je teste ${idea.name}. Si ça t’arrive aussi, écris-moi “pilote”. »`,
    `La démo · « Avant : ${idea.scene}. À l’écran, voici ${idea.screens[0].toLowerCase()}. Je montre ${idea.features[0].toLowerCase()}. Résultat attendu : ${idea.outcome}. Dis-moi où tu bloques aujourd’hui. »`,
    `L’invitation · « Je cherche deux personnes pour tester ${idea.name} sur un vrai cas. ${idea.summary} Je propose ${priceLabel(idea)} pour le pilote. Partant pour en parler dix minutes ? »`,
  ];
  const message = `Bonjour [prénom], je prépare ${idea.name} pour les ${idea.target}. Je cherche à comprendre comment vous gérez un cas comme « ${idea.scene} ». Ça vous est arrivé récemment ? Auriez-vous dix minutes cette semaine pour m’expliquer votre méthode ? Si le prototype vous aide, je propose un pilote à ${priceLabel(idea)}.`;
  const deadline = profile.deadline && profile.deadline!=='aujourd’hui' ? ` Cherche à obtenir un premier échange ${profile.deadline}.` : '';
  const today = `${sourcing} Envoie le message ci-dessous au premier contact aujourd’hui.${deadline}${bridge}`;
  return {idea, profile, scope, prompt, weeks, scripts, message, today, channel: introByChannel[profile.channel]};
}
export function markdown(d) {
  const {idea} = d;
  return [
    `# ${idea.name} — Dossier de lancement TrendySaaS`,
    'trndysaas.com · Sélection éditoriale et dossier généré par règles.',
    `## Premier pas\n${d.today}`,
    `## Offre\n- Cible : ${idea.target}\n- Problème : ${idea.problem}\n- Proposition : ${idea.summary}\n- Prix à tester : ${priceLabel(idea)} (hypothèse)\n- Validation sous 48 h : ${idea.validation}`,
    `## MVP\n${d.scope}\n\n${idea.features.map(x=>'- '+x).join('\n')}\n\nÉcrans : ${idea.screens.join(', ')}.`,
    `## Prompt de construction\n${d.prompt}`,
    `## Plan sur 30 jours\n${d.weeks.map(([title, description])=>`### ${title}\n${description}`).join('\n\n')}`,
    `## Acquisition\n${d.channel}\n\n${d.scripts.map(x=>'- '+x).join('\n')}\n\n### Message de prise de contact\n${d.message}`,
  ].join('\n\n') + '\n';
}
