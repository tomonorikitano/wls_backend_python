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
  function returnCard() {
    const transform = card.style.transform;
    clearDrag();
    if (transform) play({ transform }, rest, 165);
  }
  function cancelDrag() {
    if (!drag) return;
    suppressClick = true;
    returnCard();
  }
  function beginDrag(event, point) {
    if (drag) returnCard();
    // 送り出し中に始まったタップで次の問題を開かない。
    suppressClick = !!motion?.pending;
    if (!mobile.compact() || !learning() || onControl(event)) return;
    drag = {
      pointerId: point.pointerId, touchId: point.identifier,
      x: point.clientX, y: point.clientY, scrollY: window.scrollY, ready: revealed, axis: null,
    };
  }
  function swipeDistance(point) {
    const dx = point.clientX - drag.x;
    const x = Math.abs(dx), y = Math.abs(point.clientY - drag.y);
    // 指を置いた直後のぶれを除いて方向を一度だけ決める。
    // 横に払い始めたら、その後の上下動で判定を取り消さない。
    if (!drag.axis) {
      if (x >= 8 && x >= y) drag.axis = "horizontal";
      else if (y >= 10) drag.axis = "vertical";
    }
    if (drag.axis === "vertical" || Math.max(x, y) > 12) suppressClick = true;
    return drag.ready && drag.axis === "horizontal" ? dx : null;
  }
  function moveDrag(point, touchEvent) {
    if (Math.abs(window.scrollY - drag.scrollY) > 8) return cancelDrag();
    const dx = swipeDistance(point);
    if (dx === null) return;
    // 答えを表示したカードを横に動かしている間だけ、縦スクロールへの切り替わりを防ぐ。
    if (touchEvent?.cancelable) touchEvent.preventDefault();
    if (!canAnimate()) return;
    stopMotion();
    card.style.transform = offset(dx);
    if (Math.abs(dx) >= threshold) $("quiz").dataset.choice = dx > 0 ? "yes" : "no";
    else delete $("quiz").dataset.choice;
  }
  function endDrag(point) {
    if (Math.abs(window.scrollY - drag.scrollY) > 8) return cancelDrag();
    const dx = swipeDistance(point);
    if (dx !== null && Math.abs(dx) >= threshold && mobile.compact() && learning()) evaluate(dx > 0, dx);
    else returnCard();
  }

  // Safari では指の操作を touch で追跡し、同じ指の pointer イベントと二重に処理しない。
  card.addEventListener("touchstart", event => {
    if (event.touches.length !== 1) return cancelDrag();
    beginDrag(event, event.touches[0]);
  }, { passive: true });
  card.addEventListener("touchmove", event => {
    if (drag?.touchId == null) return;
    if (event.touches.length !== 1 || event.touches[0].identifier !== drag.touchId) return cancelDrag();
    moveDrag(event.touches[0], event);
  }, { passive: false });
  card.addEventListener("touchend", event => {
    if (drag?.touchId == null) return;
    if (event.touches.length || event.changedTouches[0]?.identifier !== drag.touchId) return cancelDrag();
    endDrag(event.changedTouches[0]);
  }, { passive: true });
  card.addEventListener("touchcancel", () => {
    if (drag?.touchId != null) cancelDrag();
  });

  // マウス、ペン、Pointer Events のみの環境でも同じ方向判定を使う。
  const trackedPointer = event => drag?.pointerId != null && drag.pointerId === event.pointerId;
  card.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch" && "ontouchstart" in window) return;
    if (!event.isPrimary || event.button !== 0) return cancelDrag();
    beginDrag(event, event);
    if (drag) card.setPointerCapture?.(event.pointerId);
  });
  card.addEventListener("pointermove", event => {
    if (trackedPointer(event)) moveDrag(event);
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    card.addEventListener(type, event => {
      if (trackedPointer(event)) cancelDrag();
    });
  }
  card.addEventListener("pointerup", event => {
    if (trackedPointer(event)) endDrag(event);
  });
  card.addEventListener("click", event => {
    if (mobile.compact() && !suppressClick && !onControl(event)) reveal();
  });
  return { reset, settle };
};
