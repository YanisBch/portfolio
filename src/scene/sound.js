// Petit son de piano synthétisé (Web Audio), sans fichier à télécharger.
let ctx;

export function playNote(midi) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const f = 440 * Math.pow(2, (midi - 69) / 12), t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.2, t + 0.008);
    out.gain.exponentialRampToValueAtTime(0.0008, t + 1.6);
    out.connect(ctx.destination);
    [[1, 1], [2, 0.4], [3, 0.16], [4, 0.07]].forEach(([h, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * h; g.gain.value = a;
      o.connect(g).connect(out); o.start(t); o.stop(t + 1.7);
    });
  } catch { /* son indisponible : on ignore */ }
}
