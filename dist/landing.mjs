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
const brands = [['github','GitHub','Code'],['vercel','Vercel','Hébergement'],['claude','Claude','Assistant'],['tiktok','TikTok','Acquisition'],['instagram','Instagram','Acquisition'],['','Base44','Construction'],['supabase','Supabase','Comptes et données'],['stripe','Stripe','Paiement']];
const homeFAQ = [
  ['Une idée partagée peut-elle encore marcher ?', 'Ta force vient des clients que tu connais et du problème précis que tu choisis de résoudre. Commence par parler à des personnes de ta niche et vérifie comment elles gèrent ce problème aujourd’hui.'],
  ['Je ne sais pas coder. À quoi me sert le prompt ?', 'Il cadre les écrans et le premier test. Si tu débutes, il propose une version simple que tu peux transmettre étape par étape à Base44, ChatGPT Work ou Codex.'],
  ['Pourquoi poser toutes ces questions ?', 'Le parcours détaille ton objectif, ton temps et tes limites. Un dernier réglage précise tes compétences et les personnes que tu peux réellement joindre.'],
  ['Pourquoi recommander seulement trois idées ?', 'Le catalogue en propose douze. Les trois meilleures pour ton profil te donnent un choix concret que tu peux comparer et tester.'],
  ['À quoi sert Mon espace ?', 'Tu peux reprendre ton parcours sur cet appareil ou te connecter avec Google pour enregistrer ton dossier dans ton compte.'],
];
const brandTiles = list => list.map(([slug,name,job]) =>
  `<li>${slug?`<img src="/brands/${slug}.svg" alt="" width="24" height="24">`:'<span class="base-icon" aria-hidden="true">B</span>'}<div><strong>${name}</strong><span>${job}</span></div></li>`).join('');
export function landing(lang,preview) {
  const phone = [['À l’instant','39,90 €','••••••••@icloud.com'],['À l’instant','24,00 €','contact@example.com'],['À l’instant','19,00 €','pilote@example.com']];
  return `<section class="hero hero-night"><div class="shell hero-grid">
    <div class="hero-copy" lang="${lang}"><p class="eyebrow">TrndySaaS · Atelier micro-SaaS</p><h1>${uiText(lang,0)} <span class="accent">${uiText(lang,1)}</span></h1>
    <div class="type-line" lang="fr"><span class="sr-only">Exemple d’idée : ${examples[0]}</span><span id="type-demo" aria-hidden="true">${examples[0]}</span></div>
    <p class="lead">${uiText(lang,2)}</p><div class="actions"><a class="button" href="#parcours">${uiText(lang,3)}</a><a class="button secondary" href="#exemple">${uiText(lang,5)}</a></div>
    <p class="fineprint">${languageNote[lang]??'Accès gratuit · Progression gardée sur cet appareil.'}</p></div>
    <aside class="phone-stage" aria-label="Notifications Stripe fictives"><div class="device"><div class="device-top"><span>9:41</span><span aria-hidden="true">▰▰▰</span></div><span class="device-camera" aria-hidden="true"></span><div class="device-mock"><p class="device-date">Mardi 12 mai</p><p class="device-clock" aria-hidden="true">09:41</p><span class="pill">Démonstration · Paiements fictifs</span>
    <div class="notifications">${phone.map(([time,amount,email],index)=>`<div class="notification" style="--arrival:${350+index*960}ms"><div class="notification-top"><span class="app-logo"><img src="/brands/stripe.svg" alt="" width="19" height="19"></span><strong>Stripe</strong><time>${time}</time></div><p>Paiement de <strong>${amount}</strong> reçu de ${email}.</p></div>`).join('')}</div></div></div></aside>
  </div></section>
  <section class="section tools-band" id="outils"><div class="shell"><h2 lang="${lang}">${uiText(lang,6)}</h2><p class="lead">Des outils pour prototyper, héberger et tester ton idée.</p>
    <div id="tools-marquee">${[brands.slice(0,4),brands.slice(4)].map((group,i)=>`<div class="brand-marquee ${i?'brand-marquee-alt':''}"><div class="brand-track">
      <ul class="brand-grid" aria-label="${i?'Outils pour lancer':'Outils pour construire'}">${brandTiles(group)}</ul>
      <ul class="brand-grid" aria-hidden="true">${brandTiles(group)}</ul></div></div>`).join('')}</div>
    <button class="motion-toggle" type="button" aria-controls="tools-marquee" aria-pressed="false"><span aria-hidden="true">Ⅱ</span> Pause du défilement</button>
  </div></section>
  <div class="trust-band"><ul class="shell trust-list">
    <li><strong>12 idées éditoriales</strong><span>Chaque piste explique le problème et le client visé.</span></li>
    <li><strong>Un test sous 48 h</strong><span>Un premier échange pour vérifier si le prix intéresse.</span></li>
    <li><strong>Un dossier consultable</strong><span>Le prompt, le plan et l’export Markdown sont visibles dans l’exemple.</span></li>
  </ul></div>
  <section class="section shell example-strip"><div><p class="eyebrow">Un exemple de résultat</p><h2>Une idée, puis un test concret.</h2><p class="lead">Consulte le niveau de difficulté, l’accès aux prospects et l’action proposée pour un profil fictif.</p><a class="button secondary" href="#exemple">Ouvrir le dossier d’exemple</a></div>${preview}</section>
  <section class="faq-section section" id="faq" tabindex="-1"><div class="shell faq-wrap"><h2 lang="${lang}">${uiText(lang,7)}</h2>${faqRows(homeFAQ)}</div></section>`;
}
let currentTimer;
let phoneObserver;
export function animateIdeas() {
  clearTimeout(currentTimer);
  phoneObserver?.disconnect();
  const toggle = document.querySelector('.motion-toggle');
  if (toggle) toggle.onclick = () => {
    const paused = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed',String(paused));
    document.querySelector('#tools-marquee').classList.toggle('paused',paused);
  };
  const phone = document.querySelector('.device');
  if (phone && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    phone.classList.add('awaiting-notifications');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry])=>{
        if (entry.isIntersecting && entry.intersectionRatio >= .4) {
          phone.classList.add('receiving-notifications');
          observer.disconnect();
        }
      },{threshold:.4});
      phoneObserver = observer;
      observer.observe(phone);
    } else {
      phone.classList.add('receiving-notifications');
    }
  }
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
