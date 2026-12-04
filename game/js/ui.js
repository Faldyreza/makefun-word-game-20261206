// RANTAI KATA — tampilan + input (DOM). Mesin di engine.js.
import {
  GRID, toggleTile, clearSelection, submitWord, useHint, selectedWord,
} from './engine.js';

export function mountUI(state, els) {
  let hintTimer = null;

  const renderGrid = () => {
    els.grid.innerHTML = '';
    state.tiles.forEach((tile, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile';
      b.dataset.pos = String(i);
      b.textContent = tile.text;
      if (tile.text.length === 2) b.classList.add('digraph');
      if (tile.gold) b.classList.add('gold');
      if (state.selected.includes(i)) b.classList.add('selected');
      if (state.hintPath && state.hintPath.includes(i)) b.classList.add('hint');
      b.setAttribute('aria-label', `Ubin ${tile.text}${tile.gold ? ' emas' : ''}`);
      els.grid.appendChild(b);
    });
  };

  const render = () => {
    renderGrid();
    els.score.textContent = String(state.score);
    els.level.textContent = String(state.level);
    els.chain.textContent = `x${state.chain}`;
    els.words.textContent = String(state.wordsFound);
    els.reqLetter.textContent = state.requiredLetter ?? 'BEBAS';
    els.hintBtn.textContent = `Hint (${state.hintsLeft})`;
    els.hintBtn.disabled = state.hintsLeft <= 0 || state.status !== 'playing';
    const word = selectedWord(state);
    els.currentWord.textContent = word || '—';
    els.currentWord.classList.toggle(
      'bad',
      word.length > 0 && !!state.requiredLetter && word[0] !== state.requiredLetter,
    );
    els.message.textContent = state.message || '';
    els.submitBtn.disabled = state.selected.length === 0 || state.status !== 'playing';
    els.clearBtn.disabled = state.selected.length === 0;
    if (state.status === 'over') showOver();
  };

  const renderTimer = () => {
    const total = state.timeLeft;
    els.timerText.textContent = `${Math.ceil(total)} dtk`;
    const max = state.timeLeft <= 0 ? 1 : total;
    els.timerFill.style.width = `${Math.max(0, Math.min(100, (total / 25) * 100))}%`;
    els.timerFill.classList.toggle('low', total <= 5);
    void max;
  };

  const showOver = () => {
    els.overScore.textContent = String(state.score);
    els.overWords.textContent = String(state.wordsFound);
    els.overChain.textContent = `x${state.bestChain}`;
    els.overLevel.textContent = String(state.level);
    els.gameover.classList.remove('hidden');
  };

  const hideOverlays = () => {
    els.howto.classList.add('hidden');
    els.gameover.classList.add('hidden');
  };

  const doSubmit = () => {
    const res = submitWord(state);
    if (res.ok && state.hintPath) state.hintPath = null;
    render();
    renderTimer();
    return res;
  };

  const doHint = () => {
    if (hintTimer) clearTimeout(hintTimer);
    const found = useHint(state);
    render();
    if (found) {
      hintTimer = setTimeout(() => {
        state.hintPath = null;
        render();
      }, 3000);
    }
    return found;
  };

  els.grid.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.tile');
    if (!btn) return;
    if (toggleTile(state, Number(btn.dataset.pos))) render();
  });

  els.submitBtn.addEventListener('click', doSubmit);
  els.clearBtn.addEventListener('click', () => {
    clearSelection(state);
    render();
  });
  els.hintBtn.addEventListener('click', doHint);

  document.addEventListener('keydown', (ev) => {
    if (state.status !== 'playing' || !els.howto.classList.contains('hidden')) return;
    if (ev.key === 'Enter') doSubmit();
    else if (ev.key === 'Backspace' || ev.key === 'Delete' || ev.key === 'Escape') {
      clearSelection(state);
      render();
    } else if (ev.key === 'h' || ev.key === 'H') doHint();
  });

  return { render, renderTimer, showOver, hideOverlays, doSubmit, doHint };
}
