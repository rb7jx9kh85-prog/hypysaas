// Mode tournage pour les vidéos marketing.
//   ?tournage=1                  interface épurée, clics visibles, rien n'est sauvegardé
//   ?tournage=auto               le parcours se joue tout seul avec un profil d'exemple
//   &format=vertical | carre     cadre 9:16 (TikTok, Reels, Shorts) ou 1:1
//   &vitesse=0.5 … 2             ralentit ou accélère le pilote automatique
// Raccourcis : R recommence la prise, Espace met le pilote en pause.
// En mode auto, un premier clic lance la prise et active le son.
import {unlockAudio} from './sound.mjs';

const params = new URLSearchParams(location.search);
const mode = params.get('tournage');
export const filming = mode !== null && mode !== '0';
export const autopilot = mode === 'auto';
const speed = Math.max(.25, Math.min(3, Number(params.get('vitesse')) || 1));

export const persona = {
  name:'Léa', dream:'quit', situation:'employee', experience:'tried', sector:'creator',
  priority:'original', time:'5', goal:4500, blocker:'clients', channel:'video',
};

let paused = false;
let cursor;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms / speed));
async function until(check) {
  while (paused) await wait(120);
  return check();
}

function ripple(x, y) {
  const dot = document.createElement('span');
  dot.className = 'film-ripple';
  dot.style.left = `${x}px`;
  dot.style.top = `${y}px`;
  document.body.append(dot);
  dot.addEventListener('animationend', () => dot.remove());
}

function ensureCursor() {
  if (cursor?.isConnected) return cursor;
  cursor = document.createElement('div');
  cursor.className = 'film-cursor';
  cursor.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 2l15 10-6.5 1.4L16 21l-3 1.3-3.4-7.6L4 19z" fill="#fff" stroke="#0c1020" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  cursor.style.transform = `translate(${innerWidth * .7}px, ${innerHeight * .85}px)`;
  document.body.append(cursor);
  return cursor;
}

async function moveTo(element) {
  const pointer = ensureCursor();
  const box = element.getBoundingClientRect();
  const x = box.left + Math.min(box.width * .35, 120);
  const y = box.top + box.height * .55;
  pointer.style.transitionDuration = `${650 / speed}ms`;
  pointer.style.transform = `translate(${x}px, ${y}px)`;
  await wait(720);
  return [x, y];
}

async function tap(element) {
  if (!element?.isConnected) return;
  const [x, y] = await moveTo(element);
  await until(() => true);
  cursor.classList.add('pressing');
  ripple(x, y);
  await wait(140);
  cursor.classList.remove('pressing');
  element.click();
}

async function type(input, text) {
  await moveTo(input);
  input.focus();
  input.value = '';
  for (const letter of text) {
    await until(() => true);
    input.value += letter;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    await wait(110 + Math.random() * 70);
  }
}

async function slide(input, target) {
  await moveTo(input);
  const from = Number(input.value);
  const frames = 28;
  for (let i = 1; i <= frames; i++) {
    await until(() => true);
    const eased = 1 - (1 - i / frames) ** 3;
    const value = Math.round((from + (target - from) * eased) / Number(input.step)) * Number(input.step);
    input.value = String(value);
    input.dispatchEvent(new Event('input', {bubbles:true}));
    await wait(38);
  }
}

let take = 0;
async function play({id, type: kind, root}) {
  const current = ++take;
  const alive = () => current === take && root.isConnected;
  const query = selector => root.querySelector(selector);
  await wait(kind === 'reveal' ? 2600 : 1300);
  if (!alive()) return;
  if (kind === 'text') {
    await type(query('#funnel-input'), persona[id] ?? '');
    await wait(350);
    if (alive()) await tap(query('.funnel-continue'));
  } else if (kind === 'choice') {
    const option = query(`.funnel-option[data-value="${persona[id]}"]`) ?? query('.funnel-option');
    await tap(option);
  } else if (kind === 'range') {
    await slide(query('#funnel-goal-input'), persona.goal);
    await wait(900);
    if (alive()) await tap(query('.funnel-continue'));
  } else if (kind === 'insight') {
    await wait(1500);
    if (alive()) await tap(query('#funnel-next'));
  } else if (kind === 'reveal') {
    await tap(query('#funnel-create'));
  }
}

export function initFilming({onRestart} = {}) {
  if (!filming) return;
  const root = document.documentElement;
  root.classList.add('filming');
  const format = params.get('format');
  if (format === 'vertical' || format === '9x16') root.classList.add('format-vertical');
  if (format === 'carre' || format === 'square' || format === '1x1') root.classList.add('format-square');
  document.addEventListener('pointerdown', event => {
    if (event.isTrusted) ripple(event.clientX, event.clientY);
  });
  document.addEventListener('keydown', event => {
    if (event.target.matches?.('input, textarea')) return;
    if (event.key === 'r' || event.key === 'R') { take++; onRestart?.(); }
    if (event.key === ' ' && autopilot) { paused = !paused; event.preventDefault(); }
  });
  if (!autopilot) return;
  // Un clic est nécessaire pour que le navigateur autorise le son : il lance la prise.
  let started = false;
  let last = null;
  document.addEventListener('funnel:step', event => {
    last = event.detail;
    if (started) void play(event.detail);
  });
  const start = document.createElement('button');
  start.type = 'button';
  start.className = 'film-start';
  start.innerHTML = '<span>🎬 Clique pour lancer la prise</span>';
  start.onclick = () => {
    unlockAudio();
    start.remove();
    started = true;
    if (last) void play(last);
  };
  document.body.append(start);
}
