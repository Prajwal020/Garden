/**
 * Handles hidden-input sentinel diffing, IME composition, desktop keyboard shortcuts,
 * and mobile visualViewport synchronization with clean listener teardown.
 */
export function attachInputController({
  inputEl,
  isTypeMode,
  isBlockedTarget,
  now,
  onAddChar,
  onWither,
  onClear,
  onSavePNG,
  onSaveSVG,
  onResize,
  onPointerActivity
}) {
  const SENT = String.fromCharCode(0x200b);
  let iv = SENT;
  let composing = false;
  let kd = false;
  let kdTimer = 0;
  let vvMax = 0;
  let vvW = null;
  let kbWas = false;
  let pointerType = 'mouse';

  if (inputEl) inputEl.value = SENT;

  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  if (touch) document.documentElement.setAttribute('data-touch', '');

  const mark = () => {
    if (onPointerActivity) onPointerActivity(now());
    kd = true;
    clearTimeout(kdTimer);
    kdTimer = setTimeout(() => {
      kd = false;
    }, 0);
  };

  const handleDiff = el => {
    if (!isTypeMode() || kd) {
      iv = composing ? el.value : SENT;
      if (!composing) el.value = SENT;
      return;
    }
    const old = iv == null ? SENT : iv;
    const cur = el.value;
    let p = 0;
    while (p < old.length && p < cur.length && old[p] === cur[p]) p++;
    let dels = old.length - p;
    if (p === 0 && old[0] === SENT && old.length > 1) dels -= 1;
    const t = now();
    if (onPointerActivity) onPointerActivity(t);
    for (let i = 0; i < dels; i++) onWither(t);
    for (const ch of cur.slice(p)) {
      if (ch === SENT) continue;
      if (ch.charCodeAt(0) === 10) onClear();
      else onAddChar(ch, t);
    }
    if (composing) iv = cur;
    else {
      el.value = SENT;
      iv = SENT;
    }
  };

  const onKeyDown = e => {
    if (e.key === 'Tab') inputEl?.setAttribute('data-tab','');
    if (!isTypeMode()) return;
    if (isBlockedTarget && isBlockedTarget(e.target)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.shiftKey) onSaveSVG();
        else onSavePNG();
      }
      return;
    }
    if (e.target?.closest?.('a[href], button') && (e.key === 'Enter' || e.key === ' ')) return;
    const t = now();
    if (e.key === 'Backspace') {
      e.preventDefault();
      mark();
      onWither(t);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      mark();
      onClear();
      return;
    }
    if (e.key.length !== 1) return;
    e.preventDefault();
    mark();
    onAddChar(e.key, t);
  };

  const onInput = e => handleDiff(e.target);
  const onCS = () => { composing = true; };
  const onCE = () => {
    composing = false;
    setTimeout(() => {
      if (inputEl && !composing) handleDiff(inputEl);
    }, 0);
  };
  const onPD = e => {
    inputEl?.removeAttribute('data-tab');
    pointerType = e.pointerType || 'mouse';
  };

  const vv = window.visualViewport || null;
  const syncVV = () => {
    if (!vv) return;
    const w = Math.round(vv.width);
    if (vvW !== w) {
      vvW = w;
      vvMax = 0;
    }
    vvMax = Math.max(vvMax, vv.height);
    const kb = vvMax - vv.height > 120;
    const de = document.documentElement;
    de.style.setProperty('--tg-top', vv.offsetTop + 'px');
    de.style.setProperty('--tg-h', vv.height + 'px');
    if (kb) de.setAttribute('data-kb', '');
    else de.removeAttribute('data-kb');
    if (!kb && kbWas && document.activeElement === inputEl && inputEl) inputEl.blur();
    kbWas = kb;
    if (onResize) onResize();
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('pointerdown', onPD, true);
  if (inputEl) {
    inputEl.addEventListener('input', onInput);
    inputEl.addEventListener('compositionstart', onCS);
    inputEl.addEventListener('compositionend', onCE);
  }
  if (vv && touch) {
    vv.addEventListener('resize', syncVV);
    vv.addEventListener('scroll', syncVV);
    syncVV();
  }

  return {
    isTouch: touch,
    getPointerType: () => pointerType,
    refocus() {
      if (document.activeElement?.matches('button:focus-visible')) return;
      if (pointerType === 'mouse' && isTypeMode() && inputEl) inputEl.focus({ preventScroll: true });
    },
    focus() {
      if (inputEl) inputEl.focus({ preventScroll: true });
    },
    destroy() {
      clearTimeout(kdTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPD, true);
      if (inputEl) {
        inputEl.removeEventListener('input', onInput);
        inputEl.removeEventListener('compositionstart', onCS);
        inputEl.removeEventListener('compositionend', onCE);
      }
      if (vv && touch) {
        vv.removeEventListener('resize', syncVV);
        vv.removeEventListener('scroll', syncVV);
      }
    }
  };
}
