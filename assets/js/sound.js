// 短い通知音。ユーザー操作の中で初めて AudioContext を作る。
(function (root) {
  "use strict";
  let context;
  root.playFeedback = (correct, volume) => {
    if (!(volume > 0)) return true;
    const Context = root.AudioContext || root.webkitAudioContext;
    if (!Context) return false;
    try {
      context ??= new Context();
      if (context.state === "suspended") context.resume().catch(() => {});
      const now = context.currentTime;
      const signal = context.createOscillator();
      const gain = context.createGain();
      const duration = correct ? 0.18 : 0.16;
      // 正解は明るいポップ音、不正解は低く短いブザー。
      signal.type = correct ? "sine" : "triangle";
      signal.frequency.setValueAtTime(correct ? 610 : 185, now);
      signal.frequency.exponentialRampToValueAtTime(correct ? 1220 : 98, now + duration * 0.64);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(Math.min(100, volume) * (correct ? 0.002 : 0.0035), now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      signal.connect(gain);
      gain.connect(context.destination);
      signal.onended = () => { signal.disconnect(); gain.disconnect(); };
      signal.start(now);
      signal.stop(now + duration + 0.01);
      return true;
    } catch { return false; }
  };
})(globalThis);
