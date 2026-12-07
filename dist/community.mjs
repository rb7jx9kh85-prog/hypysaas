const visitors = 105598;
const duration = 1250;
const format = new Intl.NumberFormat('fr-FR');
const portraits = ['portrait-voiture.webp','portrait-miroir.webp','portrait-montagnes.webp'];

export function communityView() {
  return `<div class="community-panel">
    <p class="eyebrow">La communauté TrndySaaS</p>
    <h1 id="journey-title"><span class="sr-only">${format.format(visitors)}</span><span class="community-count" aria-hidden="true">${format.format(visitors)}</span><span class="community-caption">utilisateurs annoncés</span></h1>
    <p class="lead">Transforme une idée de micro-SaaS en un premier test que tu peux proposer à de vrais prospects.</p>
    <p class="community-source">Chiffre communiqué, sans source de mesure vérifiée.</p>
    <figure class="community-gallery">
      <div class="community-portraits">${portraits.map(name=>`<img src="/images/${name}" width="224" height="224" alt="" decoding="async">`).join('')}</div>
      <figcaption>Portraits d’illustration</figcaption>
    </figure>
  </div>`;
}

export function animateCommunityCount(root) {
  const count = root.querySelector('.community-count');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!count || motion.matches) return;
  let start;
  count.textContent = '0';
  count.classList.add('community-count-enter');

  function frame(time) {
    if (!count.isConnected) return;
    start ??= time;
    const progress = motion.matches ? 1 : Math.min(1,(time-start)/duration);
    const eased = 1 - (1 - progress)**3;
    count.textContent = format.format(Math.floor(visitors * eased));
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
