import { cases } from './cases.js?v=2';

const main = document.querySelector('#main');
const guide = document.querySelector('#guide');
const reset = document.querySelector('#reset');
const storageKey = 'grifon-false-signal-v2';
const previousStorageKey = 'grifon-false-signal-v1';
const previousTotal = 4;
const total = cases.length;
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const freshGame = () => ({ answers: [], clues: [], stage: 'case' });

function readGame() {
  try {
    const current = localStorage.getItem(storageKey);
    const saved = JSON.parse(current ?? localStorage.getItem(previousStorageKey));
    if (!current && saved?.stage === 'ending' && saved.answers?.length === previousTotal) {
      saved.stage = 'case';
    }
    if (Array.isArray(saved?.answers) && saved.answers.length <= total &&
        saved.answers.every((answer, index) => Number.isInteger(answer) && !!cases[index].answers[answer]) &&
        Array.isArray(saved.clues) && saved.clues.every((index) => Number.isInteger(index) && index >= 0 && index < total) &&
        ((saved.stage === 'case' && saved.answers.length < total) ||
         (saved.stage === 'feedback' && saved.answers.length > 0) ||
         (saved.stage === 'ending' && saved.answers.length === total))) {
      return saved;
    }
  } catch {
    // The game also works if browser storage is unavailable.
  }
  return null;
}

let state = readGame();
let view = 'home';

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Keep current progress in memory until the tab closes.
  }
}

function score() {
  return state?.answers.filter((answer, index) => cases[index].answers[answer].safe).length ?? 0;
}

function playLabel() {
  if (!state) return 'Начать расследование';
  return state.stage === 'ending' ? 'Посмотреть итоги' : 'Продолжить расследование';
}

function heroArt(extraClass = '') {
  return `<div class="hero-art ${extraClass}" aria-hidden="true">
    <div class="art-grid"></div>
    <div class="radar"><i></i><i></i><i></i><span></span></div>
    <div class="radar-coordinate coordinate-one"><span></span></div>
    <div class="radar-coordinate coordinate-two"><span></span></div>
    <img src="./assets/grifon.png" alt="" width="496" height="277">
    <div class="art-fade"></div>
  </div>`;
}

function home() {
  const played = state?.answers.length ?? 0;
  return `<section class="hero" aria-labelledby="view-title">
    ${heroArt()}
    <div class="hero-copy">
      <p class="eyebrow hero-kicker"><span></span> Интерактивный детектив</p>
      <h1 id="view-title" tabindex="-1">ЛОЖНЫЙ<br><em>СИГНАЛ</em></h1>
      <p class="hero-description">До включения маяка несколько минут. В городском чате паника, а по телефону говорит кто-то с голосом твоего друга. Расследуй семь эпизодов вместе с Грифоном.</p>
      <p class="hero-byline">Автор проекта — <strong>Руслан Кузнецов</strong></p>
      <div class="hero-actions"><button type="button" class="primary" data-action="play">${icon('play')}${playLabel()}</button>
      <span class="duration">${icon('clock')} ≈ 6–8 минут</span></div>
    </div>
    <div class="hero-caption"><span></span><div><strong>ГРИФОН</strong><small>Твой напарник</small></div></div>
  </section>
  <section class="chapters" aria-labelledby="chapters-title">
    <div class="section-heading"><h2 id="chapters-title" tabindex="-1">Эпизоды расследования</h2><span>${played ? `Пройдено ${played} из ${total}` : `${total} эпизодов`}</span></div>
    <ol class="chapter-grid">
      ${cases.map((item, index) => `<li class="chapter-card">
        <span class="chapter-icon">${icon(item.icon)}</span>
        <span class="chapter-number">${index < played ? icon('check') : String(index + 1).padStart(2, '0')}</span>
        <h3>${item.title}</h3><p>${item.teaser}</p>
      </li>`).join('')}
    </ol>
  </section>`;
}

function progress(index, active = true) {
  return `<aside class="mission-sidebar" aria-label="Ход расследования">
    <div class="side-head"><span class="eyebrow">Ход расследования</span><strong>${state.answers.length} / ${total}</strong></div>
    <ol class="side-list">
      ${cases.map((item, step) => {
        const done = step < state.answers.length;
        const current = active && step === index;
        return `<li class="${current ? 'is-current' : ''}" ${current ? 'aria-current="step"' : ''}>
          <span class="step-icon">${done && !current ? icon('check') : icon(item.icon)}</span>
          <span>${item.title}</span>${done ? '<span class="visually-hidden">, пройден</span>' : ''}
        </li>`;
      }).join('')}
    </ol>
    <div class="side-character">
      <img src="./assets/portrait.png" alt="" width="84" height="88">
      <div><strong>Грифон</strong><p>Если тебя торопят, у тебя всё равно есть время на проверку.</p></div>
    </div>
  </aside>`;
}

function mission() {
  const answered = state.stage === 'feedback';
  const index = state.answers.length - Number(answered);
  const item = cases[index];
  const answer = answered ? item.answers[state.answers[index]] : null;
  const revealed = state.clues.includes(index);
  return `<div class="mission-layout">
    <section class="mission" aria-labelledby="view-title">
      <div class="mission-top"><p class="eyebrow">Эпизод ${index + 1} из ${total}</p><span class="mission-time">${icon('clock')}${item.time}</span></div>
      <h1 id="view-title" tabindex="-1">${item.title}</h1>
      <p class="mission-intro">${item.intro}</p>
      <figure class="message">
        <figcaption><span class="chapter-icon">${icon(item.icon)}</span><span><strong>${item.sender}</strong><small>${item.type}</small></span></figcaption>
        <blockquote>«${item.quote}»</blockquote>
      </figure>
      ${answer ? feedback(item, answer, index) : `
        <div class="clue-area">
          <button type="button" class="clue-toggle" data-action="clue" aria-expanded="${revealed}" aria-controls="clue">${icon('search')}${revealed ? 'Скрыть улику' : item.clueLabel}</button>
          <p class="clue-copy" id="clue" ${revealed ? '' : 'hidden'}>${item.clue}</p>
        </div>
        <fieldset class="answers">
          <legend>${item.question}</legend>
          ${item.answers.map((option, optionIndex) => `<button type="button" class="answer" data-action="answer" data-index="${optionIndex}"><span aria-hidden="true">${'АБВ'[optionIndex]}</span>${option.label}</button>`).join('')}
        </fieldset>`}
    </section>
    ${progress(index)}
  </div>`;
}

function feedback(item, answer, index) {
  return `<section class="feedback ${answer.safe ? 'safe' : 'risk'}" aria-labelledby="feedback-title">
    <h2 id="feedback-title" tabindex="-1">${icon(answer.safe ? 'check' : 'alert')}${answer.safe ? 'Безопасное решение' : 'Грифон перехватил ситуацию'}</h2>
    <p>${answer.result}</p>
    <p class="feedback-rule"><strong>На будущее</strong> ${item.rule}</p>
  </section>
  <p class="story-thread">${item.evidence}</p>
  <button type="button" class="primary next-button" data-action="next">${icon('play')}${index + 1 === total ? 'Открыть финал' : 'Следующий эпизод'}</button>`;
}

function ending() {
  const correct = score();
  const title = correct === total ? 'Маяк зажжён' : correct >= Math.ceil(total / 2) ? 'Сигнал принят' : 'Грифон прикрыл тебя';
  const summary = correct === total
    ? 'Ты помог Мише и Лере остановить обман и распознал настоящий платёж. Грифон передаёт тебе рацию. Следующее дежурство твоё.'
    : correct >= Math.ceil(total / 2)
      ? 'Вы с Грифоном предупредили участников фестиваля, и маяк всё-таки зажёгся. Грифон просит тебя разобрать перехваченные эпизоды перед следующим дежурством.'
      : 'Грифон помог остановить рискованные действия, и фестиваль начался. Когда над бухтой вспыхнул маяк, он оставил тебе свой журнал. По нему можно подготовиться к новому дежурству.';
  return `<section class="hero finale" aria-labelledby="view-title">
    ${heroArt()}
    <div class="hero-copy">
      <p class="eyebrow hero-kicker"><span></span> Дело закрыто</p>
      <h1 id="view-title" tabindex="-1">${title}</h1>
      <p class="hero-description">${summary}</p>
      <p class="final-score"><strong>${correct} / ${total}</strong> безопасных решений</p>
      <div class="hero-actions">
        <button type="button" class="primary" data-action="restart">${icon('reset')}Сыграть ещё раз</button>
        <button type="button" class="secondary" data-action="guide">${icon('book')}Открыть памятку</button>
      </div>
    </div>
  </section>
  <section class="chapters case-review" aria-labelledby="review-title">
    <div class="section-heading"><h2 id="review-title">Разбор решений</h2></div>
    <ol class="chapter-grid">
      ${cases.map((item, index) => {
        const safe = item.answers[state.answers[index]].safe;
        return `<li class="chapter-card"><span class="chapter-icon">${icon(item.icon)}</span>
          <h3>${item.title}</h3><p class="review-status ${safe ? 'review-safe' : 'review-risk'}">${icon(safe ? 'check' : 'alert')}${safe ? 'Безопасный выбор' : 'Грифон помог'}</p>
          <p>${item.rule}</p></li>`;
      }).join('')}
    </ol>
  </section>`;
}

function render(focusId, scroll = true) {
  main.innerHTML = view === 'home' ? home() : state.stage === 'ending' ? ending() : mission();
  if (scroll) window.scrollTo(0, 0);
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
}

function start() {
  state ??= freshGame();
  save();
  view = 'play';
  render('view-title');
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  switch (button.dataset.action) {
    case 'home':
      view = 'home';
      render('view-title');
      break;
    case 'cases':
      if (view !== 'home') {
        view = 'home';
        render('chapters-title', false);
      }
      document.querySelector('#chapters-title')?.focus({ preventScroll: true });
      document.querySelector('.chapters')?.scrollIntoView({ block: 'start' });
      break;
    case 'guide':
      guide.showModal();
      break;
    case 'play':
      start();
      break;
    case 'clue': {
      const index = state.answers.length;
      const revealed = state.clues.includes(index);
      state.clues = revealed ? state.clues.filter((entry) => entry !== index) : [...state.clues, index];
      save();
      button.setAttribute('aria-expanded', String(!revealed));
      button.innerHTML = `${icon('search')}${revealed ? cases[index].clueLabel : 'Скрыть улику'}`;
      document.querySelector('#clue').hidden = revealed;
      break;
    }
    case 'answer':
      if (state.stage !== 'case') break;
      state.answers.push(Number(button.dataset.index));
      state.stage = 'feedback';
      save();
      render('feedback-title', false);
      document.querySelector('.feedback').scrollIntoView({ block: 'nearest' });
      break;
    case 'next':
      if (state.stage !== 'feedback') break;
      state.stage = state.answers.length === total ? 'ending' : 'case';
      save();
      render('view-title');
      break;
    case 'restart':
      reset.showModal();
      break;
    case 'restart-confirm':
      reset.close();
      state = freshGame();
      start();
      break;
  }
});

render();
