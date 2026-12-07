import {faqRows} from './journey.mjs';

const ui = {
  fr:['Trouve ton idée de SaaS.','Sache quoi faire demain.','Un parcours pour transformer ton profil en trois idées de produit et un premier test à proposer à des clients.','Créer mon business','Mon espace','Voir un exemple de dossier','Les outils pour construire et lancer','Les questions qu’on nous pose souvent'],
  en:['Find your SaaS idea.','Know what to do tomorrow.','Turn your profile into three product ideas and one first test to take to customers.','Start my business','My workspace','See a sample launch plan','Tools to build and launch','Frequently asked questions'],
  de:['Finde deine SaaS-Idee.','Wisse, was du morgen tun kannst.','Entdecke drei Produktideen für dein Profil und einen ersten Kundentest.','Mein Business starten','Mein Bereich','Beispiel ansehen','Tools zum Bauen und Starten','Häufig gestellte Fragen'],
  es:['Encuentra tu idea SaaS.','Ten claro qué hacer mañana.','Convierte tu perfil en tres ideas de producto y una primera prueba con clientes.','Crear mi negocio','Mi espacio','Ver un ejemplo','Herramientas para crear y lanzar','Preguntas frecuentes'],
  it:['Trova la tua idea SaaS.','Scopri cosa fare domani.','Ottieni tre idee adatte al tuo profilo e un primo test da proporre ai clienti.','Crea la mia attività','Il mio spazio','Vedi un esempio','Strumenti per creare e lanciare','Domande frequenti'],
  pt:['Encontra a tua ideia de SaaS.','Sabe o que fazer amanhã.','Transforma o teu perfil em três ideias e num primeiro teste com clientes.','Criar o meu negócio','O meu espaço','Ver um exemplo','Ferramentas para criar e lançar','Perguntas frequentes'],
  nl:['Vind je SaaS-idee.','Weet wat je morgen kunt doen.','Ontdek drie ideeën voor jouw profiel en een eerste test met klanten.','Mijn bedrijf starten','Mijn werkruimte','Bekijk een voorbeeld','Tools om te bouwen en lanceren','Veelgestelde vragen'],
};
const languageNote = {en:'The questionnaire and launch plan are available in French.',de:'Der Fragebogen und der Startplan sind auf Französisch verfügbar.',es:'El cuestionario y el plan están disponibles en francés.',it:'Il questionario e il piano sono disponibili in francese.',pt:'O questionário e o plano estão disponíveis em francês.',nl:'De vragenlijst en het startplan zijn beschikbaar in het Frans.'};
export const uiText = (lang,index) => (ui[lang]??ui.fr)[index];
const examples = ['Une liste d’attente pour les salons','Un suivi des devis pour freelances','Un espace de validation pour créateurs','Un registre de matériel pour les campus'];
const brands = [['github','GitHub','Code'],['vercel','Vercel','Hébergement'],['claude','Claude','Assistant'],['tiktok','TikTok','Acquisition'],['instagram','Instagram','Acquisition']];
const homeFAQ = [
  ['Une idée partagée peut-elle encore marcher ?', 'Ta force vient des clients que tu connais et du problème précis que tu choisis de résoudre. Commence par parler à des personnes de ta niche et vérifie comment elles gèrent ce problème aujourd’hui.'],
  ['Je ne sais pas coder. À quoi me sert le prompt ?', 'Il cadre les écrans et le premier test. Si tu débutes, il propose une version simple que tu peux transmettre étape par étape à Base44, ChatGPT Work ou Codex.'],
  ['Pourquoi poser toutes ces questions ?', 'Le parcours détaille ton objectif, ton temps et tes limites. Un dernier réglage précise tes compétences et les personnes que tu peux réellement joindre.'],
  ['Pourquoi recommander seulement trois idées ?', 'Le catalogue en propose douze. Les trois meilleures pour ton profil te donnent un choix concret que tu peux comparer et tester.'],
  ['À quoi sert Mon espace ?', 'Tu y retrouves ta progression et ton dernier dossier sur cet appareil. L’accès à cette prévisualisation se fait avec ChatGPT.'],
];
export function landing(lang,preview) {
  const phone = [['il y a 1 min','39,90 €','••••••••@icloud.com'],['il y a 18 min','24,00 €','contact@example.com'],['il y a 2 h','19,00 €','pilote@example.com']];
  return `<section class="hero hero-night"><div class="shell hero-grid">
    <div class="hero-copy" lang="${lang}"><p class="eyebrow">TrendySaaS · Atelier micro-SaaS</p><h1>${uiText(lang,0)} <span class="accent">${uiText(lang,1)}</span></h1>
    <div class="type-line" lang="fr"><span class="sr-only">Exemple d’idée : ${examples[0]}</span><span id="type-demo" aria-hidden="true">${examples[0]}</span></div>
    <p class="lead">${uiText(lang,2)}</p><div class="actions"><a class="button" href="#parcours">${uiText(lang,3)}</a><a class="button secondary" href="#exemple">${uiText(lang,5)}</a></div>
    <p class="fineprint">${languageNote[lang]??'Dossier accessible gratuitement dans la version privée.'}</p></div>
    <aside class="phone-stage" aria-label="Notifications Stripe fictives"><div class="device"><div class="device-top"><span>9:41</span><span aria-hidden="true">▰▰▰</span></div><span class="device-camera" aria-hidden="true"></span><div class="device-mock"><p class="device-date">Mardi 12 mai</p><p class="device-clock" aria-hidden="true">09:41</p><span class="pill">Démonstration · Paiements fictifs</span>
    <div class="notifications">${phone.map(([time,amount,email])=>`<div class="notification"><div class="notification-top"><span class="app-logo"><img src="/brands/stripe.svg" alt="" width="19" height="19"></span><strong>Stripe</strong><time>${time}</time></div><p>Paiement de <strong>${amount}</strong> reçu de ${email}.</p></div>`).join('')}</div></div></div></aside>
  </div></section>
  <section class="section tools-band" id="outils"><div class="shell"><h2 lang="${lang}">${uiText(lang,6)}</h2><p class="lead">Exemples d’outils pour prototyper, héberger et tester ton idée.</p>
    <ul class="brand-grid">${brands.map(([slug,name,job])=>`<li><img src="/brands/${slug}.svg" alt="" width="24" height="24"><div><strong>${name}</strong><span>${job}</span></div></li>`).join('')}<li><span class="base-icon" aria-hidden="true">B</span><div><strong>Base44</strong><span>Construction</span></div></li></ul>
  </div></section>
  <section class="section shell example-strip"><div><p class="eyebrow">Un exemple de résultat</p><h2>Une idée, puis un test concret.</h2><p class="lead">Consulte le niveau de difficulté, l’accès aux prospects et l’action proposée pour un profil fictif.</p><a class="button secondary" href="#exemple">Ouvrir le dossier d’exemple</a></div>${preview}</section>
  <section class="faq-section section" id="faq" tabindex="-1"><div class="shell faq-wrap"><h2 lang="${lang}">${uiText(lang,7)}</h2>${faqRows(homeFAQ)}</div></section>`;
}
let currentTimer;
export function animateIdeas() {
  clearTimeout(currentTimer);
  const element = document.querySelector('#type-demo');
  if(!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let idea=0, letters=examples[0].length, erasing=true;
  const draw=()=>{
    if(!element.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const text=examples[idea];
    letters+=erasing?-1:1;
    element.textContent=text.slice(0,letters);
    let delay=erasing?35:58;
    if(letters===0){idea=(idea+1)%examples.length;erasing=false;delay=160;}
    else if(letters===text.length&&!erasing){erasing=true;delay=1750;}
    currentTimer=setTimeout(draw,delay);
  };
  currentTimer=setTimeout(draw,1750);
}
