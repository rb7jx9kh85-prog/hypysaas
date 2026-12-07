const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const answerCard = () => `<div class="answer-status" role="status" aria-atomic="true">
  <div class="answer-card" hidden>
    <span class="answer-icon" aria-hidden="true"><svg viewBox="0 0 20 20" width="17" height="17" fill="none"><path d="m4 10 4 4 8-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <div><strong></strong><p></p></div>
  </div>
</div>`;

export function animateQuestionTitle(heading) {
  if (!heading || reduceMotion()) return;
  const title = heading.textContent;
  const accessible = document.createElement('span');
  accessible.className = 'sr-only';
  accessible.textContent = title;
  const typed = document.createElement('span');
  typed.setAttribute('aria-hidden','true');
  typed.className = 'question-typed';
  const letters = Array.from(title);
  const delay = Math.min(25, 760 / letters.length);
  letters.forEach((letter,index) => {
    const character = document.createElement('span');
    character.textContent = letter;
    character.style.setProperty('--letter-delay', `${index * delay}ms`);
    typed.append(character);
  });
  heading.replaceChildren(accessible,typed);
}

export function showAnswer(form, title, description, animate = true) {
  const card = form.querySelector('.answer-card');
  if (!card) return;
  card.hidden = !title;
  if (!title) return;
  card.querySelector('strong').textContent = title;
  card.querySelector('p').textContent = description;
  if (animate && !reduceMotion()) {
    card.getAnimations().forEach(animation=>animation.cancel());
    card.animate(
      [{opacity:.25,transform:'translateY(6px) scale(.985)'}, {opacity:1,transform:'translateY(0) scale(1)'}],
      {duration:210,easing:'cubic-bezier(.2,.65,.3,1)'}
    );
  }
}
