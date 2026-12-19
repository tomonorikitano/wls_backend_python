"use strict";
// 回答の入口をボタン・キーボード・スワイプで共用する。
window.setupFlashcards = function ({ $, mobile, active, current, record, advance }) {
  const card = $("studyCard");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canAnimate = () => mobile.compact() && !reduced.matches && typeof card.animate === "function";
  let revealed = false, drag = null, suppressClick = false, motion = null;
  const learning = () => active() && !motion?.pending && !document.querySelector("dialog[open]");
  const rest = { transform: "none", opacity: 1 };
  const threshold = 55;
  function stopMotion() {
    if (!motion) return;
    const { player, timer } = motion;
    motion = null;
    clearTimeout(timer);
    player.cancel();
  }
  function play(from, to, duration, done) {
    stopMotion();
    if (!canAnimate()) return done?.();
    let player;
    try {
      player = card.animate([from, to], {
        duration, easing: done ? "ease-in" : "cubic-bezier(.18,.75,.32,1)", fill: "forwards",
      });
    } catch {
      return done?.();
    }
    function finish() {
      if (motion?.player !== player) return;
      stopMotion();
      done?.();
    }
    // 終了通知が届かない場合にも操作をロックしたままにしない。
    motion = { player, finish, pending: !!done, timer: setTimeout(finish, duration + 100) };
    player.onfinish = player.oncancel = finish;
  }
  function clearDrag() {
    drag = null;
    card.style.removeProperty("transform");
    delete $("quiz").dataset.choice;
  }
  function settle() {
    clearDrag();
    // 採点済みのカードは画面を離れる際に送り終える。
    motion?.finish();
    stopMotion();
  }
  reduced.addEventListener("change", settle);
  window.addEventListener("resize", () => { if (!mobile.compact()) settle(); });
  function display(open) {
    revealed = open;
    $("flashAnswer").textContent = open ? current().answers.join(" ／ ") : "";
    $("flashAnswer").hidden = $("flashQuestion").hidden = !open;
    $("tapHint").hidden = $("reveal").hidden = open;
    $("flashNo").disabled = $("flashYes").disabled = !open;
    card.dataset.revealed = String(open);
  }
  function reset(enabled) {
    stopMotion();
    clearDrag();
    $("flashActions").hidden = !enabled;
    card.dataset.flash = String(enabled);
    display(false);
  }
  function reveal() {
    if (revealed || !learning()) return;
    // カードが横を向いた時点で答えに切り替え、裏返しの文字を見せない。
    const edge = angle => ({ transform: "perspective(1100px) rotateY(" + angle + "deg) scale(.97)" });
    play(rest, edge(-88), 108, () => {
      display(true);
      $("flashAnswer").scrollIntoView({ block: "nearest" });
      play(edge(88), rest, 148);
    });
  }
  function evaluate(yes, dx = 0) {
    if (!revealed || !learning()) return;
    revealed = false;
    clearDrag();
    $("flashNo").disabled = $("flashYes").disabled = true;
    record(yes ? "correct" : "incorrect");
    if (!dx || !canAnimate()) return advance();
    const exit = yes ? "translateX(110%) rotate(10deg)" : "translateX(-110%) rotate(-10deg)";
    $("quiz").dataset.choice = yes ? "yes" : "no";
    play({ transform: offset(dx), opacity: 1 }, { transform: exit, opacity: 0 }, 155, () => {
      delete $("quiz").dataset.choice;
      advance();
      if (learning()) play({ transform: "scale(.965)", opacity: .5 }, rest, 130);
    });
  }
  $("tapHint").onclick = $("reveal").onclick = reveal;
  $("flashNo").onclick = () => evaluate(false);
  $("flashYes").onclick = () => evaluate(true);

  document.addEventListener("keydown", event => {
    if (!learning() || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.ctrlKey || event.metaKey || event.altKey || mobile.composing()) return;
    const target = event.target;
    if (target.isContentEditable || target.closest("input, textarea, select, [role=textbox], [role=combobox], [role=slider]")) return;
    const key = event.key.toLowerCase();
    if (key === "enter") {
      // 見出しやカードにフォーカスがある場合のショートカット。ボタン自身の標準動作は維持。
      if (target.closest("button, a, summary")) return;
      event.preventDefault();
      if (!event.repeat) reveal();
    } else if (revealed && ["d", "arrowright", "a", "arrowleft"].includes(key)) {
      event.preventDefault();
      if (!event.repeat) evaluate(key === "d" || key === "arrowright");
    }
  });

  function onControl(event) { return event.target.closest("button, a, input, select, textarea"); }
  function offset(dx) {
    const tilt = Math.max(-7, Math.min(7, dx / 21));
    return "translateX(" + (dx * .88) + "px) rotate(" + tilt + "deg)";
  }
  function qualifies(dx, dy) {
    return Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.5;
  }
  function returnCard() {
    const transform = card.style.transform;
    clearDrag();
    if (transform) play({ transform }, rest, 165);
  }
  card.addEventListener("pointerdown", event => {
    if (drag) returnCard();
    // 送り出し中に始まったタップで次の問題を開かない。
    suppressClick = !!motion?.pending;
    if (!mobile.compact() || !learning() || onControl(event) || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ready: revealed };
    card.setPointerCapture?.(event.pointerId);
  });
  card.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 12) suppressClick = true;
    if (!drag.ready || !canAnimate()) return;
    if (Math.abs(dx) < 5 || Math.abs(dx) <= Math.abs(dy)) {
      card.style.removeProperty("transform");
      delete $("quiz").dataset.choice;
      return;
    }
    stopMotion();
    card.style.transform = offset(dx);
    if (qualifies(dx, dy)) $("quiz").dataset.choice = dx > 0 ? "yes" : "no";
    else delete $("quiz").dataset.choice;
  });
  function cancelDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    suppressClick = true;
    returnCard();
  }
  card.addEventListener("pointercancel", cancelDrag);
  card.addEventListener("lostpointercapture", cancelDrag);
  card.addEventListener("pointerup", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const { x, y, ready } = drag;
    const dx = event.clientX - x, dy = event.clientY - y;
    // 指を離した後の click で、次のカードの答えまで開くことを防ぐ。
    suppressClick ||= Math.max(Math.abs(dx), Math.abs(dy)) > 12;
    if (ready && mobile.compact() && learning() && qualifies(dx, dy)) evaluate(dx > 0, dx);
    else returnCard();
  });
  card.addEventListener("click", event => {
    if (mobile.compact() && !suppressClick && !onControl(event)) reveal();
  });
  return { reset, settle };
};
