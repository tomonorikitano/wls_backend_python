"use strict";
// 回答の入口をボタン・キーボード・スワイプで共用する。
window.setupFlashcards = function ({ $, mobile, active, current, record }) {
  const card = $("studyCard");
  let revealed = false, drag = null, suppressClick = false;
  const learning = () => active() && !document.querySelector("dialog[open]");
  function display(open) {
    revealed = open;
    $("flashAnswer").textContent = open ? current().answers.join(" ／ ") : "";
    $("flashAnswer").hidden = $("flashQuestion").hidden = !open;
    $("tapHint").hidden = $("reveal").hidden = open;
    $("flashNo").disabled = $("flashYes").disabled = !open;
    card.dataset.revealed = String(open);
  }
  function reset(enabled) {
    drag = null;
    $("flashActions").hidden = !enabled;
    card.dataset.flash = String(enabled);
    display(false);
  }
  function reveal() {
    if (revealed || !learning()) return;
    display(true);
    $("flashAnswer").scrollIntoView({ block: "nearest" });
  }
  function evaluate(yes) {
    if (!revealed || !learning()) return;
    revealed = false;
    drag = null;
    $("flashNo").disabled = $("flashYes").disabled = true;
    record(yes ? "correct" : "incorrect");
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
  card.addEventListener("pointerdown", event => {
    drag = null;
    suppressClick = false;
    if (!mobile.compact() || !learning() || onControl(event) || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ready: revealed };
    card.setPointerCapture?.(event.pointerId);
  });
  card.addEventListener("pointercancel", () => { drag = null; });
  card.addEventListener("pointerup", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const { x, y, ready } = drag;
    drag = null;
    const dx = event.clientX - x, dy = event.clientY - y;
    // 指を離した後の click で、次のカードの答えまで開くことを防ぐ。
    suppressClick = Math.max(Math.abs(dx), Math.abs(dy)) > 12;
    if (ready && mobile.compact() && Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      evaluate(dx > 0);
    }
  });
  card.addEventListener("click", event => {
    if (mobile.compact() && !suppressClick && !onControl(event)) reveal();
  });
  return { reset };
};
