(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const all = selector => document.querySelectorAll(selector);
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  // アイコンのパスは固定値。単語帳やAPIからの文字列は常にテキストとして表示する。
  const paths = {
    cards: "M6 7h15v13H6ZM3 16V4h14M10 12h7m-7 3h4",
    copy: "M8 8h12v13H8ZM16 5V3H4v13h1",
    book: "M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14",
    list: "M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1",
    chart: "M4 20v-7h3v7ZM11 20V4h3v16ZM18 20V9h3v11Z",
    database: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
    settings: "M10 3q2-2 4 0l1 2 3-.2 2 3-.9 2.3L21 12v2l-2 1.8.4 2.6-3.2 1.9-2.4-.9L12 22h-1l-1.7-2.6-2.7.6-2.3-2.7.8-2.6L2.5 13v-2.4l2.4-1.5-.5-2.7L7.1 4 10 5ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
    trash: "M3 6h18m-12 0V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7",
    image: "M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
    muted: "M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6",
    plus: "M12 5v14M5 12h14",
    bookmark: "M7 3h10q2 0 2 2v16l-7-4.5L5 21V5q0-2 2-2Z",
    repeat: "M3 5v5h5m-5 0a9 9 0 1 1 2 8M12 8v5l3 2",
    target: "M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 6-6m-2 2V5l4-4v3h3l-4 4Z",
    edit: "m4 16 12-12q2-2 4 0t0 4L8 20l-5 1Zm10-10 4 4",
    brain: "M12 5a3 3 0 0 0-6 1Q2 7 4 11q-4 4 1 7c0 5 7 5 7 1ZM12 5a3 3 0 0 1 6 1q4 1 2 5 4 4-1 7c0 5-7 5-7 1M6 6q0 3 2 3m10-3q0 3-2 3M5 18q0-3 3-3m11 3q0-3-3-3",
    shuffle: "M3 6h2q3 0 5 3m4 6q2 3 5 3h2m-3-3 3 3-3 3M3 18h2c7 0 7-12 14-12h2m-3-3 3 3-3 3",
    volume: "M3 9h4l5-5v16l-5-5H3Zm13 0q2 3 0 6m3-9q5 6 0 12",
    enter: "M20 5v10H4m5-5-5 5 5 5", arrow: "M3 12h17m-6-6 6 6-6 6",
    bulb: "M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8ZM10 21h4",
    skip: "m5 5 10 7-10 7Zm14 0v14", menu: "M3 5h18M3 12h18M3 19h18",
    x: "M6 6l12 12M18 6 6 18", check: "m4 12 5 5L20 6",
    search: "M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0m-2 6 5 5",
    help: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9.2 9a2.9 2.9 0 1 1 4.2 2.6Q12 12.3 12 14M12 17.1v.2",
    sort: "M7 20V4M3 8l4-4 4 4m6-4v16m-4-4 4 4 4-4",
  };
  function svgNode(tag, attributes) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }
  function icon(name) {
    const svg = svgNode("svg", { viewBox: "0 0 24 24", class: "icon", "aria-hidden": true });
    svg.append(svgNode("path", { d: paths[name], fill: "none", stroke: "currentColor",
      "stroke-width": 1.85, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    return svg;
  }
  function notebook(index) {
    const palette = [["#ff8243", "#e8571c"], ["#52b9a5", "#2a9081"], ["#8d8fe3", "#6967c5"],
      ["#ffbc47", "#ee9221"], ["#62a7dc", "#3888c5"], ["#e67d92", "#c35379"]];
    const [cover, spine] = palette[index % palette.length];
    const svg = svgNode("svg", { viewBox: "0 0 26 30", width: 25, height: 29, "aria-hidden": true });
    for (const [d, fill] of [
      ["M6 2h15q2 0 2 2v22q0 2-2 2H6q-4 0-4-4V6q0-4 4-4", spine],
      ["M6 22h15v4H6q-4-2 0-4", "#fff9eb"],
      ["M6 2h15q2 0 2 2v19H6Z", cover],
      ["M9 7h11v4H9Z", "#fffcf5"],
      ["M15 24h4v6l-2-1.6-2 1.6Z", spine],
    ]) svg.append(svgNode("path", { d, fill }));
    return svg;
  }
  all("[data-icon]").forEach(node => node.prepend(icon(node.dataset.icon)));
  const button = (text, action, className = "") => {
    const node = el("button", text, className);
    node.type = "button";
    node.onclick = action;
    return node;
  };
  function labelButton(node, label, name) {
    node.replaceChildren(icon(name), document.createTextNode(label));
  }
  function mark(node, active) {
    if (active) node.setAttribute("aria-current", "page");
    else node.removeAttribute("aria-current");
  }
  const cfg = window.WORDBOOK_CONFIG;
  const mobile = window.setupMobile({ $, el, select, labelButton });
  function configured(value, placeholder) {
    return value?.trim() && !value.endsWith(placeholder);
  }
  const hasAPI = configured(cfg.download, "_URL");
  const hasRegister = !!(hasAPI && configured(cfg.register, "_URL"));
  const canWrite = () => hasRegister && !apiFailed;
  const submit = configured(cfg.submit, "_URL") ? Study.createSubmit(cfg.submit) : null;
  const storageKey = "wordbook.v1." + (hasAPI ? Study.key(cfg.download.split("?")[0]) : "sample");
  const defaults = {
    goal: 20, mode: "memory", strict: false, language: "auto", selected: "",
    format: "typing", flashcard: { daily: {}, mistakes: {}, levels: {} },
    saved: {}, mistakes: {}, daily: {}, levels: {}, custom: [], samples: {}, sounds: true, volume: 40,
  };
  let db = { ...defaults };
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $("toast").textContent = message;
    $("toast").hidden = false;
    toastTimer = setTimeout(() => $("toast").hidden = true, 3500);
  }
  function notice(message, actions = []) {
    $("notice").hidden = !message;
    $("notice").replaceChildren(el("span", message), ...actions);
  }
  try {
    db = { ...defaults, ...JSON.parse(localStorage.getItem(storageKey)) };
  } catch {
    notice("保存データを読み込めません。この画面を閉じると記録が失われる場合があります。");
  }
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(db));
      return true;
    } catch {
      notice("ブラウザーに保存できません。現在の学習記録はこの画面でのみ有効です。");
      return false;
    }
  }
  let base = [], decks = [], cards = [], deck, round, page = "study", recent = [];
  let statsFormat = db.format;
  let apiFailed = false, failures = 0, pending = 0, writing = false;
  const filterNames = { saved: "保存した単語", review: "要復習" };
  const current = () => round?.card;
  const dateKey = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
  // 入力式は以前と同じ保存キーを使う。記録を表示するだけでは出題形式を変えない。
  const flashMode = () => db.format === "flashcard";
  const history = (format = db.format) => format === "flashcard" ? db.flashcard : db;
  const today = format => history(format).daily[dateKey(new Date())] || { total: 0, correct: 0 };
  const goalCount = () => today("typing").total + today("flashcard").total;
  function updateGoal() {
    const count = goalCount();
    $("today").textContent = count;
    $("target").textContent = "/ " + db.goal + " 問" + (count >= db.goal ? "　達成！" : "");
    $("progress").max = db.goal;
    $("progress").value = count;
  }
  function filtered(id, format = db.format) {
    const map = id === "saved" ? db.saved : history(format).mistakes;
    return cards.filter(c => map[c.id]);
  }
  function updateCounts() {
    $("savedCount").textContent = filtered("saved").length;
    $("reviewCount").textContent = filtered("review").length;
  }
  function localDeck(item, source = "local") {
    const rows = item.rows || Study.parseLines(item.lines);
    return Study.parseDecks({ json_wordsID_list: [item.name],
      json_wordsID_word_mean: { [item.name]: rows } }, source, item.id, true)[0];
  }
  function applyLocalLevels() {
    for (const card of cards) {
      if (card.source === "api") continue;
      card.initialLevel ??= card.level;
      card.level = Study.validLevel(history().levels[card.id]) ?? card.initialLevel;
    }
  }
  function buildLibrary() {
    decks = base.map(d => {
      if (d.source !== "sample" || !Object.hasOwn(db.samples, d.id)) return d;
      return db.samples[d.id] ? localDeck(db.samples[d.id], "sample") : null;
    }).filter(Boolean);
    for (const item of db.custom) decks.push(localDeck(item));
    cards = decks.flatMap(d => d.cards);
    applyLocalLevels();
    $("decks").replaceChildren(...decks.map((d, i) => {
      const item = button("", () => select(d.id));
      item.dataset.id = d.id;
      item.append(notebook(i), el("span", d.name), el("span", d.cards.length + "語", "count"));
      return item;
    }));
    mobile.menus(decks);
    updateCounts();
    updateGoal();
  }
  // 画面全体は動かさず、一覧の外にある選択中の単語帳だけを見える位置に戻す。
  function revealDeck() {
    const list = $("decks");
    if (!list.clientHeight || list.scrollHeight <= list.clientHeight) return;
    const item = list.querySelector("[aria-current]");
    if (!item) return;
    const bottom = item.offsetTop + item.offsetHeight;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }
  function select(id, force = false) {
    if ($("drawer").open) $("drawer").close();
    const previousId = deck?.id;
    if (deck?.id !== id || force || (deck?.filter && !round?.card)) {
      deck = decks.find(d => d.id === id);
      if (!deck && Object.hasOwn(filterNames, id)) deck = { id, name: filterNames[id], filter: true };
      deck ??= decks[0] || { id: "", name: "単語帳" };
      db.selected = deck.filter ? "" : deck.id;
      recent = [];
      if (previousId !== deck.id) resetSearch();
      all("[data-id], [data-filter]").forEach(b => mark(b, (b.dataset.id || b.dataset.filter) === deck.id));
      revealDeck();
      $("deckName").textContent = deck.name;
      mobile.choose(deck.id);
      startRound();
      persist();
    }
    navigate(page === "list" ? "list" : "study");
  }
  const deckCards = () => deck.filter ? filtered(deck.id) : deck.cards || [];
  const pageOrder = Array.from(all("[data-page]"), tab => tab.dataset.page);
  function navigate(next) {
    if (!deck) return;
    if (next !== page) {
      if (page === "study") flash.settle();
      if (next === "stats") statsFormat = db.format;
      $(next).dataset.slide = pageOrder.indexOf(next) > pageOrder.indexOf(page) ? "from-right" : "from-left";
    }
    page = next;
    for (const tab of all("[data-page]")) {
      const active = tab.dataset.page === page;
      $(tab.dataset.page).hidden = !active;
      mark(tab, active);
    }
    if (page === "list") renderList();
    if (page === "stats") renderStats();
    if (page === "study" && deck.filter && !round?.card && !round?.results.length) startRound();
    if (page === "study" && flashMode() && current()) focusAnswer();
    window.scrollTo(0, 0);
  }
  function updateMode() {
    all("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === db.mode));
    all("[data-format]").forEach(b => b.setAttribute("aria-pressed", b.dataset.format === db.format));
  }
  function chooseFormat(format) {
    db.format = format;
    recent = [];
    applyLocalLevels();
    updateCounts();
    updateMode();
    persist();
  }
  all("[data-format]").forEach(b => b.onclick = () => {
    if (db.format === b.dataset.format) return;
    chooseFormat(b.dataset.format);
    startRound();
    if (current()) focusAnswer();
  });
  const flash = window.setupFlashcards({
    $, mobile, current, record, advance,
    active: () => flashMode() && page === "study" && !$("study").hidden && !!current() && !round.answered,
  });
  function startRound(pool = deckCards(), reviewing = false) {
    round = { pool, results: [], used: new Set(), size: Math.min(10, pool.length), card: null };
    if (!pool.length) {
      flash.reset(false);
      const messages = {
        saved: "問題カードの右上にあるしおりを押すと、ここでまとめて学習できます。",
        review: "間違えた単語や「わからない」を選んだ単語がここに入ります。正解すると一覧から外れます。",
      };
      $("quiz").hidden = true;
      $("summary").hidden = false;
      $("summary").replaceChildren(el("h3", "学習する単語がありません"),
        el("p", messages[deck.id] || (deck.source ? "「単語一覧」から単語を追加できます。" : "単語帳を作成して学習を始めましょう。")),
        deck.filter && decks.length ? button("単語帳に戻る", () => select(decks[0].id), "secondary")
          : deck.source && editable(deck) ? button("単語を追加", () => openEditor(deck, "add"), "primary")
          : button("単語帳を作成", () => openEditor(), "secondary"));
      return;
    }
    $("summary").hidden = true;
    $("quiz").hidden = false;
    $("questionLabel").textContent = reviewing ? "復習 " : "Q.";
    ask();
  }

  function renderLevel() {
    const level = current().level;
    $("level").replaceChildren(...Array.from({ length: 6 }, (_, i) => el("i", "", i < level ? "filled" : "")));
    $("level").setAttribute("role", "img");
    $("level").setAttribute("aria-label", level + " / 6");
    $("level").title = level + " / 6";
  }
  function markSaved(node, card) {
    node.setAttribute("aria-pressed", !!db.saved[card.id]);
    node.title = db.saved[card.id] ? "保存を解除" : "単語を保存";
  }
  function toggleSaved(card, node) {
    if (db.saved[card.id]) delete db.saved[card.id];
    else db.saved[card.id] = true;
    markSaved(node, card);
    if (current() === card) markSaved($("save"), card);
    persist();
    updateCounts();
    if (page === "list" && deck.id === "saved") renderList();
  }
  function renderImage(value) {
    $("image").replaceChildren();
    if (!value) return;
    let url;
    try { url = new URL(value, location.href); } catch { return; }
    if (!["https:", "http:"].includes(url.protocol) &&
        !(url.protocol === "file:" && location.protocol === "file:") &&
        !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value)) return;
    const img = new Image();
    img.alt = "問題の画像";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => img.remove();
    img.src = url.href;
    $("image").append(img);
  }
  function speak(card) {
    const error = () => toast("発音を再生できません。端末の音声と言語設定をご確認ください。");
    if (!("speechSynthesis" in window)) return error();
    try {
      const utterance = new SpeechSynthesisUtterance(card.word);
      utterance.lang = db.language === "auto"
        ? (/[ぁ-んァ-ヶ一-龯]/.test(card.word) ? "ja-JP" : "en-US") : db.language;
      utterance.rate = 0.88;
      utterance.onerror = event => {
        if (!["interrupted", "canceled"].includes(event.error)) error();
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } catch { error(); }
  }
  const pad = value => String(value).padStart(2, "0");
  function showSteps() {
    $("steps").replaceChildren(...Array.from({ length: round.size }, (_, i) =>
      el("i", "", round.results[i]?.grade || (i === round.results.length ? "current" : ""))));
  }
  function ask() {
    const firstSample = !hasAPI && !round.used.size && !recent.length && deck === decks[0] &&
      deck.source === "sample" && !Object.keys(history().daily).length && db.mode === "memory";
    const card = firstSample ? round.pool[0] : Study.draw(round.pool, round.used, recent, db.mode);
    round.card = card;
    round.answered = false;
    $("number").textContent = pad(round.results.length + 1);
    $("total").textContent = pad(round.size);
    showSteps();
    $("word").textContent = card.word;
    const length = Array.from(card.word).reduce((n, char) => n + (char.codePointAt(0) > 255 ? 1.8 : 1), 0);
    $("word").className = length > 18 ? "long" : length > 9 ? "medium" : "";
    $("pos").textContent = card.pos;
    $("phonetic").textContent = card.pronunciation ? "/" + card.pronunciation + "/" : "";
    renderImage(card.image);
    renderLevel();
    markSaved($("save"), card);
    $("answer").value = "";
    $("answer").placeholder = card.source === "sample" ? "日本語の意味を入力" : "答えを入力";
    $("answerForm").hidden = flashMode();
    flash.reset(flashMode());
    $("feedback").hidden = true;
    $("hintText").hidden = true;
    $("hint").setAttribute("aria-expanded", false);
    labelButton($("hint"), "ヒントを見る", "bulb");
  }
  function focusAnswer() {
    if (flashMode()) {
      $("studyCard").focus({ preventScroll: true });
      return;
    }
    if (matchMedia("(pointer: fine)").matches && !mobile.compact()) {
      $("answer").focus({ preventScroll: true });
    }
  }
  function syncAnswer(card, grade) {
    if (card.source !== "api") {
      card.level = Math.max(0, Math.min(6, card.level + (grade === "correct" ? 1 : -1)));
      history().levels[card.id] = card.level;
      renderLevel();
      return;
    }
    if (!submit) return;
    pending++;
    submit(card, grade, db.format).then(() => {
      if (card === current()) renderLevel();
      if (page === "list") renderList();
    }).catch(() => {
      failures++;
      notice("回答 " + failures + " 件の送信を確認できませんでした。端末の学習記録には反映済みです。");
    }).finally(() => pending--);
  }
  function answer(value) {
    if (flashMode() || !current() || round.answered || page !== "study") return;
    record(Study.grade(value, current().answers, db.strict), value);
  }
  function record(grade, value) {
    const card = current();
    const correct = grade === "correct";
    round.answered = true;
    if (db.sounds && grade !== "noAnswer") window.playFeedback(correct, db.volume);
    round.results.push({ card, grade });
    round.used.add(card.id);
    recent.push(card.id);
    recent = recent.slice(-Math.max(1, Math.ceil(round.pool.length / 5)));
    const counts = today();
    counts.total++;
    if (correct) {
      counts.correct++;
      delete history().mistakes[card.id];
    } else history().mistakes[card.id] = true;
    history().daily[dateKey(new Date())] = counts;
    syncAnswer(card, grade);
    persist();
    updateCounts();
    updateGoal();
    showSteps();
    if (goalCount() === db.goal) toast("今日の目標を達成しました！");
    // カードは採点・保存をここで済ませ、次の問題への切り替えを操作側で行う。
    if (flashMode()) return;
    $("answerForm").hidden = true;
    $("feedback").hidden = false;
    const result = $("result");
    result.className = grade;
    const title = el("strong");
    labelButton(title, { correct: "正解！", incorrect: "不正解", noAnswer: "わからない" }[grade],
      correct ? "check" : grade === "incorrect" ? "x" : "bulb");
    result.replaceChildren(title, el("p", card.answers.join(" ／ ")));
    if (grade === "incorrect") result.append(el("small", "あなたの解答　" + value));
    labelButton($("next"), round.results.length === round.size ? "結果を見る" : "次の問題", "arrow");
    $("next").focus({ preventScroll: true });
    $("feedback").scrollIntoView({ block: "nearest" });
  }
  function finishRound() {
    const finished = round;
    const missed = finished.results.filter(r => r.grade !== "correct").map(r => r.card);
    round.card = null;
    $("quiz").hidden = true;
    const panel = $("summary");
    panel.hidden = false;
    const actions = el("div", "", "actions");
    function startButton(label, className, review = false) {
      function run() {
        // touchend に続く click や、前の結果画面からの遅延イベントを無視する。
        if (round !== finished || page !== "study" || panel.hidden) return;
        startRound(review ? missed : deckCards(), review);
        focusAnswer();
        if (mobile.compact()) $("quiz").scrollIntoView({ block: "start" });
      }
      const node = button(label, run, className);
      mobile.resultTap(node, run);
      return node;
    }
    panel.replaceChildren(el("h3", "今回の結果"),
      el("p", (round.size - missed.length) + " / " + round.size + " 問正解", "score"));
    if (missed.length) {
      actions.append(startButton("間違えた " + missed.length + " 問を復習", "secondary", true));
    }
    if (deckCards().length) actions.append(startButton("もう一度学習", "primary"));
    else actions.append(button("単語帳に戻る", () => select(decks[0]?.id), "primary"));
    panel.append(actions);
    for (const { card, grade } of round.results) {
      const row = el("div", "", "entry " + grade);
      row.append(icon(grade === "correct" ? "check" : "x"), el("strong", card.word), el("span", card.answers.join(" ／ ")));
      panel.append(row);
    }
    if (!document.querySelector("dialog[open]")) {
      if (!mobile.compact()) actions.lastChild.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }
  function advance() {
    if (!round.answered || !current()) return;
    if (round.results.length === round.size) return finishRound();
    ask();
    if (document.querySelector("dialog[open]")) return;
    focusAnswer();
    $("quiz").scrollIntoView({ block: "nearest" });
  }
  $("next").onclick = advance;
  $("save").onclick = () => toggleSaved(current(), $("save"));
  $("speak").onclick = () => speak(current());
  $("hint").onclick = () => {
    const letters = Array.from(current().answers[0]);
    const clue = letters.length > 1 ? letters[0] + " から始まる " + letters.length + " 文字" :
      (current().answers[1] ? "別解は「" + Array.from(current().answers[1])[0] + "」から始まります" : "答えは1文字です");
    $("hintText").textContent = clue;
    const show = $("hintText").hidden;
    $("hintText").hidden = !show;
    $("hint").setAttribute("aria-expanded", show);
    labelButton($("hint"), show ? "ヒントを閉じる" : "ヒントを見る", "bulb");
    focusAnswer();
  };
  $("answerForm").onsubmit = e => {
    e.preventDefault();
    if (mobile.composing()) return;
    answer($("answer").value);
  };
  $("skip").onclick = () => answer("");
  document.addEventListener("keydown", event => {
    if (flashMode() || page !== "study" || !current() || event.key !== "Enter" || event.isComposing ||
        event.keyCode === 229 || document.querySelector("dialog[open]")) return;
    if (event.repeat) { event.preventDefault(); return; }
    if (event.target === document.body) {
      event.preventDefault();
      if (round.answered) $("next").click();
      else $("answer").focus();
    }
  });
  all("[data-mode]").forEach(b => b.onclick = () => {
    if (b.dataset.mode === db.mode) return;
    db.mode = b.dataset.mode;
    updateMode();
    persist();
    if (current()) toast("次の問題から「" + b.textContent + "」で出題します。");
  });
  all("[data-page]").forEach(b => b.onclick = () => navigate(b.dataset.page));
  all("[data-filter]").forEach(b => b.onclick = () => select(b.dataset.filter));

  const editable = d => !!d?.source && (d.source !== "api" || canWrite());
  const levels = new Set();
  const levelButtons = all("[data-level]");
  function markLevels() {
    for (const option of levelButtons) {
      const value = option.dataset.level;
      option.setAttribute("aria-pressed", value === "all" ? !levels.size : levels.has(Number(value)));
    }
  }
  function resetSearch() {
    $("search").value = "";
    $("sortBy").value = "original";
    levels.clear();
    markLevels();
  }
  for (const option of levelButtons) {
    option.onclick = () => {
      const value = option.dataset.level;
      if (value === "all") levels.clear();
      else {
        const level = Number(value);
        if (!levels.delete(level)) levels.add(level);
      }
      markLevels();
      renderList();
    };
  }
  function renderList() {
    $("listTitle").textContent = deck.name;
    const canEdit = editable(deck);
    $("listActions").hidden = !canEdit;
    $("listScope").textContent = deck.source === "api" ? (canEdit ? "サーバーに保存する単語帳" : "登録APIが未設定のため、閲覧のみです。")
      : deck.filter ? "単語の編集は元の単語帳から行えます。" : deck.source ? "このブラウザーに保存する単語帳" : "";
    const pool = deckCards();
    const query = $("search").value;
    const order = $("sortBy").value;
    const matches = Study.searchCards(pool, query, levels, order);
    const meta = el("div", "", "list-meta row");
    const count = el("span", matches.length + " / " + pool.length + " 語", "muted");
    count.setAttribute("role", "status");
    meta.append(count);
    if (query || levels.size || order !== "original") {
      const reset = button("条件をクリア", () => {
        resetSearch();
        renderList();
        $("sortBy").focus({ preventScroll: true });
      });
      reset.prepend(icon("x"));
      meta.append(reset);
    }
    $("entries").replaceChildren(meta);
    if (!matches.length) {
      const message = pool.length ? "この条件に合う単語がありません。" : "この一覧に単語はありません。";
      $("entries").append(el("p", message, "empty-list muted"));
    }
    for (const card of matches) {
      const row = el("div", "", "entry");
      const play = button("", () => speak(card), "icon-button");
      play.append(icon("volume"));
      play.setAttribute("aria-label", card.word + " を読み上げる");
      const save = button("", () => toggleSaved(card, save), "icon-button save");
      save.append(icon("bookmark"));
      save.setAttribute("aria-label", card.word + " を保存");
      markSaved(save, card);
      row.append(play, el("strong", card.word), el("span", card.answers.join(" ／ ")),
        el("small", "Lv. " + card.level), save);
      if (canEdit) {
        const edit = button("", () => openEditor(deck, card.id), "icon-button");
        edit.append(icon("edit"));
        edit.title = "この単語を編集・削除";
        edit.setAttribute("aria-label", card.word + " を編集・削除");
        row.className = "entry editable";
        row.append(edit);
      }
      $("entries").append(row);
    }
  }
  $("search").oninput = renderList;
  $("sortBy").onchange = renderList;

  all("[data-record]").forEach(b => b.onclick = () => {
    statsFormat = b.dataset.record;
    renderStats();
  });
  function renderStats() {
    all("[data-record]").forEach(b => b.setAttribute("aria-pressed", b.dataset.record === statsFormat));
    const { daily } = history(statsFormat);
    const week = Array.from({ length: 7 }, (_, index) => {
      const day = new Date();
      day.setDate(day.getDate() + index - 6);
      return { label: (day.getMonth() + 1) + "/" + day.getDate(), total: daily[dateKey(day)]?.total || 0 };
    });
    const max = Math.max(1, ...week.map(d => d.total));
    const chart = el("div", "", "chart");
    for (const day of week) {
      const column = el("div");
      const bar = el("div");
      bar.style.height = (day.total / max * 110 + 3) + "px";
      column.append(el("b", day.total), bar, el("span", day.label));
      chart.append(column);
    }
    const total = Object.values(daily).reduce((s, day) => s + day.total, 0);
    const correct = Object.values(daily).reduce((s, day) => s + day.correct, 0);
    const metrics = el("div", "", "metrics");
    for (const [title, value] of [["今日の解答", today(statsFormat).total + " 問"], ["累計解答", total + " 問"],
      ["累計正答率", total ? Math.round(correct / total * 100) + "%" : "—"]]) {
      const block = el("div");
      block.append(el("p", title, "muted"), el("strong", value));
      metrics.append(block);
    }
    $("records").replaceChildren(metrics, el("h3", "直近7日間の解答数"), chart,
      el("p", "このブラウザーでの全単語帳の合計です。今日の目標には両方の形式を含みます。", "muted"));
    if (filtered("review", statsFormat).length) {
      $("records").append(button("この形式で要復習の単語を学習", () => {
        if (statsFormat !== db.format) chooseFormat(statsFormat);
        select("review", true);
      }, "primary"));
    }
  }

  const drawer = $("drawer");
  $("openDecks").onclick = () => {
    $("drawerBody").append($("library"));
    drawer.showModal();
    revealDeck();
  };
  drawer.onclose = () => {
    if (!drawer.open) {
      $("sidebar").append($("library"));
      revealDeck();
    }
  };
  matchMedia("(max-width: 840px)").addEventListener("change", e => {
    if (e.matches) return;
    if (drawer.open) drawer.close();
    else revealDeck();
  });
  function showHelp(topic) {
    for (const section of all("[data-topic]")) section.open = section.dataset.topic === topic;
    $("help").showModal();
    $("help").scrollTop = 0;
  }
  $("openHelp").onclick = () => showHelp(page);
  $("editorHelp").onclick = () => showHelp("editor");
  all(".close").forEach(b => b.onclick = () => b.closest("dialog").close());
  all("dialog").forEach(d => d.addEventListener("click", e => {
    if (d.id === "editor") return;
    const r = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
  }));
  function updateMute() {
    const enabled = db.sounds && db.volume > 0;
    $("mute").replaceChildren(icon(enabled ? "volume" : "muted"));
    $("mute").setAttribute("aria-pressed", enabled);
    $("mute").title = enabled ? "効果音をオフ" : "効果音をオン";
  }
  $("mute").onclick = () => {
    db.sounds = !(db.sounds && db.volume > 0);
    if (!db.volume) db.volume = 40;
    updateMute();
    persist();
    toast(db.sounds ? "効果音をオンにしました" : "効果音をオフにしました");
  };
  function updateVolume() {
    $("volumeText").textContent = $("volume").value + "%";
    $("volume").disabled = !$("soundOn").checked;
    $("testGood").disabled = $("testBad").disabled = $("volume").disabled || Number($("volume").value) === 0;
  }
  $("soundOn").onchange = $("volume").oninput = updateVolume;
  for (const id of ["testGood", "testBad"]) $(id).onclick = () => {
    $("soundError").textContent = window.playFeedback(id === "testGood", Number($("volume").value))
      ? "" : "この環境では効果音を再生できません。";
  };
  $("settings").onclick = $("editGoal").onclick = () => {
    drawer.close();
    $("goalInput").value = db.goal;
    $("language").value = db.language;
    $("strict").checked = db.strict;
    $("soundOn").checked = db.sounds;
    $("volume").value = db.volume;
    $("soundError").textContent = "";
    updateVolume();
    $("dataInfo").textContent = (base[0]?.source === "api" && submit
      ? "APIの単語は、両形式の採点結果をサーバーに送ります。記憶レベルはサーバーの返す共通の値を使います。"
      : "採点結果はサーバーに送信しません。") + " 学習記録はこのブラウザーに保存します。";
    $("preferences").showModal();
  };
  $("settingsForm").onsubmit = e => {
    e.preventDefault();
    db.goal = Number($("goalInput").value);
    db.language = $("language").value;
    db.strict = $("strict").checked;
    db.sounds = $("soundOn").checked;
    db.volume = Number($("volume").value);
    updateMute();
    persist();
    updateGoal();
    $("preferences").close();
  };

  // 名前・訳を変更しても、元の行と新しい行を対応付けてしおりと復習状態を引き継ぐ。
  function transferHistory(before, after, saved) {
    if (!before) return;
    const nextCards = new Map(saved?.cards.map(c => [JSON.stringify([c.word, c.answers[0]]), c]) || []);
    const original = db;
    db = { ...db, flashcard: { ...db.flashcard } };
    function transfer(target, source, key) {
      const map = target[key] = { ...source[key] };
      for (const r of before.rows) delete map[r.origin];
      for (const r of after?.rows || []) {
        const next = nextCards.get(JSON.stringify([r.word, r.meaning]));
        if (r.origin && next && Object.hasOwn(source[key], r.origin)) map[next.id] = source[key][r.origin];
      }
    }
    transfer(db, original, "saved");
    for (const key of ["mistakes", "levels"]) {
      transfer(db, original, key);
      transfer(db.flashcard, original.flashcard, key);
    }
  }
  function commit(before, after, latest, partial = false) {
    const previous = db;
    let saved;
    if (latest) {
      base = latest;
      saved = latest.find(d => d.name === (partial ? before?.name : after?.name));
    } else {
      const sample = before?.source === "sample";
      const existing = sample ? base.find(d => d.id === before.id)
        : db.custom.find(item => "local-" + Study.key(item.id || item.name) === before?.id);
      const id = sample ? existing.name : existing?.id || existing?.name || Study.key(Date.now(), Math.random());
      const item = after ? {
        name: after.name, id, rows: after.rows.map(r => ({
          word: r.word, meaning: r.meaning, aliases: r.aliases, ItemKey: r.image,
          pos: r.pos, pronunciation: r.pronunciation, memorylevel: r.level ?? 0,
        })),
      } : null;
      if (item) saved = localDeck(item, after.source);
      if (sample) db = { ...db, samples: { ...db.samples, [before.id]: item } };
      else {
        const custom = db.custom.slice();
        if (existing) custom.splice(custom.indexOf(existing), 1, ...(item ? [item] : []));
        else if (item) custom.push(item);
        db = { ...db, custom };
      }
    }
    if (!partial) transferHistory(before, after, saved);
    if (!latest && !persist()) {
      db = previous;
      throw Error("保存できません。画像の容量やブラウザーの保存設定を確認してください。");
    }
    buildLibrary();
    if (partial || before) page = "list";
    else page = "study";
    select(saved?.id || decks[0]?.id, true);
    if (!partial) toast(after ? "「" + after.name + "」を保存しました" : "「" + before.name + "」を削除しました");
    return deck;
  }
  const edit = window.setupEditor({
    $, el, icon, button, config: cfg, commit, mobile,
    state: () => ({ decks, canWrite: canWrite(), pending, page }),
    busy: value => { writing = value; },
  });
  function openEditor(target = null, focus = "", paste = null) {
    drawer.close();
    if ((target?.source === "api" || (!target && canWrite())) && pending) {
      toast("採点結果を送信中です。完了後にもう一度お試しください。");
      return;
    }
    if (target && !editable(target)) return;
    edit(target, focus, "", paste);
  }
  WordAssist.setup({ $, el, state: () => ({ decks, deck }), openEditor, editable });
  $("create").onclick = () => openEditor();
  $("editDeck").onclick = () => openEditor(deck);
  $("addWords").onclick = () => openEditor(deck, "add");

  function useDecks(data) {
    base = data;
    buildLibrary();
    $("loading").hidden = true;
    select(db.selected, true);
  }
  function showSamples() {
    labelButton($("source"), "サンプル", "database");
    notice(apiFailed ? "サンプルで学習中です。回答は送信しません。" : "", [button("再接続", load)]);
    useDecks(window.sampleDecks());
  }
  async function load() {
    if (!hasAPI) return showSamples();
    $("loading").hidden = false;
    $("loading").textContent = "単語帳を読み込んでいます…";
    notice("");
    for (const id of ["study", "list", "stats"]) $(id).hidden = true;
    $("create").disabled = true;
    $("openAI").disabled = true;
    $("library").inert = true;
    labelButton($("source"), "読込中", "database");
    try {
      const raw = await Study.request(cfg.download, { cache: "no-store" });
      const data = hasRegister ? Management.catalog(raw) : Study.parseDecks(raw);
      if (!data.length && !hasRegister) throw Error("empty");
      apiFailed = false;
      labelButton($("source"), submit || hasRegister ? "API 接続" : "読込のみ", "database");
      if (!submit) notice("回答の送信先が未設定です。学習記録はこのブラウザーにのみ保存します。");
      useDecks(data);
    } catch (error) {
      apiFailed = true;
      labelButton($("source"), "未接続", "database");
      notice(error.message === "empty" ? "出題できる単語がありません。" : "単語帳を取得できませんでした。接続先と通信環境を確認してください。",
        [button("再試行", load), button("サンプルで試す", showSamples)]);
      useDecks([]);
    } finally {
      $("library").inert = false;
      $("create").disabled = false;
      $("openAI").disabled = false;
    }
  }
  window.addEventListener("beforeunload", event => {
    if (pending || writing) { event.preventDefault(); event.returnValue = true; }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { updateGoal(); if (page === "stats") renderStats(); }
  });
  updateMode();
  updateMute();
  load();
})();
