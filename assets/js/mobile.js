"use strict";

// スマホの単語帳選択と編集画面の表示調整。
window.setupMobile = function ({ $, el, select, labelButton }) {
  const media = matchMedia("(max-width: 840px), (pointer: coarse) and (max-height: 540px)");
  const compact = () => !!media.matches;
  const input = $("answer"), editor = $("editor");
  const viewport = window.visualViewport;
  const pickers = [$("studyDeck"), $("listDeck")];
  let composing = false, committing = false, frame = 0;

  function option(name, key) {
    const node = el("option", name);
    node.value = key;
    return node;
  }
  function menus(decks) {
    for (const picker of pickers) {
      picker.replaceChildren(...decks.map(d => option(d.name + "（" + d.cards.length + "語）", d.id)));
      if (!decks.length) picker.append(option("単語帳", ""));
      picker.append(option("保存した単語", "saved"), option("要復習", "review"));
    }
  }
  for (const picker of pickers) {
    picker.onchange = () => { if (picker.value) select(picker.value); };
  }
  function choose(id) {
    for (const picker of pickers) picker.value = id;
  }
  function buttonText() {
    labelButton($("editDeck"), compact() ? "まとめて編集" : "単語帳を編集", "edit");
  }

  // Safari がタップ後の click を送らない場合も、指を離した時点で結果画面を進める。
  // スクロールやピンチは横取りせず、マウス・キーボード用の click も残す。
  function resultTap(node, run) {
    let start;
    node.addEventListener("touchstart", event => {
      start = null;
      if (!compact() || event.touches.length !== 1) return;
      const { identifier, clientX, clientY } = event.touches[0];
      start = { identifier, clientX, clientY };
    }, { passive: true });
    function nearStart(touch) {
      return start && touch && start.identifier === touch.identifier &&
        Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) <= 12;
    }
    node.addEventListener("touchmove", event => {
      if (event.touches.length !== 1 || !nearStart(event.touches[0])) start = null;
    }, { passive: true });
    node.addEventListener("touchcancel", () => { start = null; });
    node.addEventListener("touchend", event => {
      const tapped = !event.touches.length && nearStart(event.changedTouches[0]);
      start = null;
      if (!tapped) return;
      event.preventDefault();
      run();
    }, { passive: false });
  }

  function size(area) {
    const height = Math.round(viewport?.height || window.innerHeight);
    const top = Math.round(Math.max(0, viewport?.offsetTop || 0));
    area.style.setProperty("--view-height", height + "px");
    area.style.setProperty("--view-top", top + "px");
    area.dataset.space = height < 240 ? "short" : height < 370 ? "compact" : "normal";
  }
  function release(area) {
    delete area.dataset.space;
    area.style.removeProperty("--view-height");
    area.style.removeProperty("--view-top");
  }
  function keepVisible() {
    const field = document.activeElement;
    if (!field || !editor.contains(field)) return;
    const area = field.closest("#singleDraft, #draft, #reviewChanges");
    if (!area || !area.clientHeight) return;
    const box = area.getBoundingClientRect(), rect = field.getBoundingClientRect();
    if (rect.top < box.top + 8) area.scrollTop -= box.top + 8 - rect.top;
    else if (rect.bottom > box.bottom - 8) area.scrollTop += rect.bottom - box.bottom + 8;
  }
  function layout() {
    frame = 0;
    if (!compact()) {
      if (editor.dataset.mobile) {
        delete editor.dataset.mobile;
        release(editor);
      }
      return;
    }
    if (editor.open) {
      editor.dataset.mobile = "true";
      size(editor);
      keepVisible();
    }
  }
  function schedule() {
    if (!frame && compact() && editor.open) frame = window.requestAnimationFrame(layout);
  }
  input.addEventListener("compositionstart", () => { composing = true; });
  input.addEventListener("compositionend", () => {
    composing = false;
    committing = true;
    setTimeout(() => { committing = false; }, 0);
  });
  editor.addEventListener("focusin", schedule);
  editor.addEventListener("input", schedule);
  editor.addEventListener("close", () => {
    if (!editor.open && editor.dataset.mobile) {
      delete editor.dataset.mobile;
      release(editor);
    }
  });
  viewport?.addEventListener("resize", schedule);
  viewport?.addEventListener("scroll", schedule);
  window.addEventListener("resize", schedule);
  media.addEventListener("change", () => { buttonText(); layout(); });
  buttonText();
  return { compact, menus, choose, layout, resultTap,
    composing: () => compact() && (composing || committing) };
};
