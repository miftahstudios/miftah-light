// One input: tap anywhere, click, or press Space. onTap gets how long ago (s) the press really happened,
// so a slow frame never makes a well-timed tap late.
export function bindTap(target, onTap) {
  const ago = (e) => Math.max(0, Math.min(0.1, (performance.now() - e.timeStamp) / 1000));
  target.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    onTap(ago(e));
  });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat) return;
    if (e.target.closest?.('button, input')) return;          // Space still presses a focused button
    e.preventDefault();
    onTap(ago(e));
  });
}
