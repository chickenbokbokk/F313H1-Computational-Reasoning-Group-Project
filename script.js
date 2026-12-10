'use strict';

/* Data: every valid secret number (digits 1-9, no repeats) -> 504 strings */
const ALL_NUMBERS = [];
for (let a = 1; a <= 9; a++)
  for (let b = 1; b <= 9; b++)
    for (let c = 1; c <= 9; c++)
      if (a !== b && a !== c && b !== c) ALL_NUMBERS.push('' + a + b + c);

/* Algorithm 1: select a secret number */
function selectSecretNumber() {
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  let secret = '';
  for (let i = 0; i < 3; i++) {
    const k = Math.floor(Math.random() * digits.length);
    secret += digits.splice(k, 1)[0];
  }
  return secret;
}

/* Algorithm 2: feedback for a guess ("+" first, then "-") */
function getFeedback(secret, guess) {
  let plus = 0, minus = 0;
  for (let i = 0; i < 3; i++) {
    if (guess[i] === secret[i]) plus++;
    else if (secret.includes(guess[i])) minus++;
  }
  return { plus, minus };
}

/* Returns an error message, or '' if the number is valid */
function validate(text) {
  if (!/^\d{3}$/.test(text)) return 'Enter exactly 3 digits.';
  if (text.includes('0')) return 'Digits must be 1 to 9. No zeros.';
  if (new Set(text).size < 3) return 'Each digit must be different.';
  return '';
}

/* Algorithm 3: candidate filtering. Keep only numbers that would have given the same feedback. */
function filterCandidates(candidates, guess, fb) {
  return candidates.filter(n => {
    const f = getFeedback(n, guess);
    return f.plus === fb.plus && f.minus === fb.minus;
  });
}
function chooseGuess(candidates) {
  return candidates[Math.floor(Math.random() * candidates.length)];
}

if (typeof module !== 'undefined') {
  module.exports = { ALL_NUMBERS, selectSecretNumber, getFeedback, validate, filterCandidates, chooseGuess };
}

/* ---------- Game state and interface ---------- */
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  let mySecret, cpuSecret, candidates, youHistory, cpuHistory, over;

  function startGame(secret) {
    mySecret = secret;
    cpuSecret = selectSecretNumber();
    candidates = ALL_NUMBERS.slice();
    youHistory = []; cpuHistory = []; over = false;
    $('setup').hidden = true;
    $('game').hidden = false;
    $('result').hidden = true;
    $('my-secret').textContent = 'Your secret number is ' + mySecret + '. The computer is trying to guess it.';
    $('guess-input').disabled = false;
    $('guess-btn').disabled = false;
    render();
    $('guess-input').focus();
  }

  function feedbackNodes(fb) {
    const box = document.createElement('div');
    box.className = 'fb';
    if (fb.plus + fb.minus === 0) { box.textContent = 'No matches'; return box; }
    const parts = [];
    for (let i = 0; i < fb.plus; i++) parts.push(['plus', '+', 'correct place']);
    for (let i = 0; i < fb.minus; i++) parts.push(['minus', '\u2212', 'wrong place']);
    parts.forEach(p => {
      const s = document.createElement('span');
      s.className = 'pill ' + p[0];
      s.textContent = p[1];
      s.title = p[2];
      box.appendChild(s);
    });
    box.setAttribute('aria-label', fb.plus + ' correct place, ' + fb.minus + ' wrong place');
    return box;
  }

  function renderList(listId, countId, history) {
    const ol = $(listId);
    ol.textContent = '';
    history.forEach((h, i) => {
      const li = document.createElement('li');
      const t = document.createElement('span');
      t.className = 'turn'; t.textContent = 'Turn ' + (i + 1);
      const tiles = document.createElement('div');
      tiles.className = 'tiles';
      h.guess.split('').forEach(d => {
        const s = document.createElement('span');
        s.className = 'tile'; s.textContent = d; tiles.appendChild(s);
      });
      li.append(t, tiles, feedbackNodes(h.fb));
      ol.appendChild(li);
    });
    $(countId).textContent = history.length + (history.length === 1 ? ' attempt' : ' attempts');
  }

  function render() {
    renderList('you-list', 'you-count', youHistory);
    renderList('cpu-list', 'cpu-count', cpuHistory);
  }

  function playRound(guess) {
    const yourFb = getFeedback(cpuSecret, guess);
    youHistory.push({ guess, fb: yourFb });

    const cpuGuess = chooseGuess(candidates);
    const cpuFb = getFeedback(mySecret, cpuGuess);
    cpuHistory.push({ guess: cpuGuess, fb: cpuFb });
    candidates = filterCandidates(candidates, cpuGuess, cpuFb);

    render();
    const youWin = yourFb.plus === 3, cpuWin = cpuFb.plus === 3;
    if (youWin || cpuWin) endGame(youWin, cpuWin);
  }

  function endGame(youWin, cpuWin) {
    over = true;
    const n = youHistory.length;
    let msg;
    if (youWin && cpuWin) msg = 'It\u2019s a tie. Both of you solved it in ' + n + ' attempts.';
    else if (youWin) msg = 'You win in ' + n + ' attempts. The computer\u2019s number was ' + cpuSecret + '.';
    else msg = 'The computer wins in ' + n + ' attempts. Its number was ' + cpuSecret + '.';
    $('result-text').textContent = msg;
    $('result').hidden = false;
    $('guess-input').disabled = true;
    $('guess-btn').disabled = true;
    $('again-btn').focus();
  }

  $('setup-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('secret-input').value.trim();
    const err = validate(v);
    $('setup-error').textContent = err;
    if (!err) { $('secret-input').value = ''; startGame(v); }
  });
  $('random-btn').addEventListener('click', () => {
    $('secret-input').value = '';
    $('setup-error').textContent = '';
    startGame(selectSecretNumber());
  });
  $('guess-form').addEventListener('submit', e => {
    e.preventDefault();
    if (over) return;
    const v = $('guess-input').value.trim();
    const err = validate(v);
    $('guess-error').textContent = err;
    if (err) return;
    $('guess-input').value = '';
    playRound(v);
  });
  $('guess-input').addEventListener('input', () => { $('guess-error').textContent = ''; });
  $('again-btn').addEventListener('click', () => {
    $('game').hidden = true;
    $('setup').hidden = false;
    $('secret-input').focus();
  });
}
