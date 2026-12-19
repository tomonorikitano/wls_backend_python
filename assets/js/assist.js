// 依頼文の組み立てと、確認用の表への取り込み。AIサービスには接続しない。
(function (root, Study, Management) {
  "use strict";
  const liveTemplates = typeof document !== "undefined" && document.currentScript?.src &&
    /^https?:$/.test(location.protocol);

  async function readTemplates() {
    const files = root.WORDBOOK_PROMPTS;
    if (!liveTemplates) return files;
    const entries = await Promise.all(Object.keys(files).map(async name => {
      const response = await fetch("assets/prompts/" + name + ".txt", { cache: "no-cache" });
      if (!response.ok) throw Error("テンプレートを読み込めません。");
      return [name, (await response.text()).trim()];
    }));
    return Object.fromEntries(entries);
  }
  function levels(templates) {
    const list = templates.levels.trim().split(/\r?\n/);
    if (list.length !== 7 || list.some(label => !label.trim())) throw Error("難易度の定義を確認してください。");
    return list;
  }
  // 行番号や同じ綴りの別の語を手掛かりにせず、元の単語帳・単語・意味・別解で照合する。
  function reference(deck, row) {
    return "WB-" + Study.key(deck.id, row.origin, row.word, row.meaning, row.aliases);
  }
  function generate(templates, { kind, deck, selected, count, difficulty }) {
    const verify = kind === "verify";
    const parts = [templates[kind]];
    const values = {};
    if (!verify) {
      if (!Number.isSafeInteger(count) || count < 1) throw Error("単語数は1以上の整数で入力してください。");
      if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 7) throw Error("難易度を選んでください。");
      values.count = count;
      values.difficulty = difficulty + "（" + levels(templates)[difficulty - 1] + "）";
      parts.push(templates.output);
    }
    if (kind !== "new") {
      if (!deck) throw Error("対象の単語帳を選んでください。");
      if (deck.incomplete && !selected) throw Error("読み込めない行があります。単語帳全体のデータを確認してください。");
      const rows = Management.snapshot(deck).rows.filter(r => !selected || selected.has(r.origin));
      if (verify && !rows.length) throw Error(selected ? "検証する単語を選んでください。" : "この単語帳には単語がありません。");
      values.size = rows.length;
      values.deck = JSON.stringify(deck.name);
      values.storage = deck.source === "api" ? "サーバー" : "ブラウザー";
      // 学習記録・送信先・画像URLや画像本体は依頼文に含めない。
      values.data = "[\n" + rows.map(r => JSON.stringify({
        ID: verify ? reference(deck, r) : undefined, 単語: r.word, 意味: r.meaning,
        別解: r.aliases.length ? r.aliases : undefined, 品詞: r.pos || undefined,
        発音: r.pronunciation || undefined, 画像あり: !!r.image || undefined,
      })).join(",\n") + "\n]";
      parts.push(templates.data);
    }
    // 差し込みは1回。単語内の {{...}} や $& を再解釈しない。
    return parts.join("\n\n").replace(/\{\{(\w+)\}\}/g, (_, name) => {
      if (!Object.hasOwn(values, name)) throw Error("テンプレートの差し込み項目を確認してください。");
      return String(values[name]);
    });
  }
  function block(text) {
    const trimmed = text.trim();
    const match = /^\x60{3}(?:tsv|text|plaintext)?[ \t]*\r?\n([\s\S]*?)\r?\n\x60{3}$/i.exec(trimmed);
    const data = match ? match[1].trim() : trimmed;
    if (data.includes("\x60\x60\x60")) throw Error("説明を除き、データ部分だけを貼り付けてください。");
    return data;
  }
  function isCorrection(text) {
    return /^\s*WB-[a-z0-9]+-[a-z0-9]+(?:\s|[,，]|$)/im.test(text) ||
      text.split(/\r?\n/).some(line => /^\s*WB-/i.test(line) && line.split("\t").length >= 3);
  }
  function corrections(text, before, rows, permitted) {
    if (!before) throw Error("修正は元の単語帳の「まとめて入力」で行ってください。");
    const remote = before.source === "api";
    const ids = new Map();
    for (const row of before.rows) {
      const id = reference(before, row);
      if (ids.has(id)) throw Error("識別IDが重複しています。表で直接修正してください。");
      ids.set(id, row);
    }
    const positions = new Map(rows.map((r, i) => [r.origin, i]));
    const next = rows.slice();
    const seen = new Set();
    const lines = block(text).split(/\r?\n/).filter(line => line.trim());
    if (!lines.length) throw Error("修正する行がありません。");
    lines.forEach((line, index) => {
      const fields = line.split("\t").map(field => field.trim());
      const [id, word, meaning] = fields;
      const prefix = (index + 1) + " 行目の";
      if (fields.length !== 3 || !word || !meaning) throw Error(prefix + "ID・単語・意味をタブで区切ってください。");
      const original = ids.get(id);
      if (!original || !positions.has(original.origin) || (permitted && !permitted.has(original.origin))) {
        throw Error(prefix + "IDが対象と一致しません。単語帳・検証範囲・修正前の内容を確認してください。");
      }
      if (seen.has(id)) throw Error(prefix + "IDが重複しています。");
      seen.add(id);
      const at = positions.get(original.origin);
      const current = rows[at];
      const oldMeaning = remote ? original.meaning : [original.meaning, ...original.aliases].join("|");
      if (current.word !== original.word || current.meaning !== oldMeaning) {
        throw Error(prefix + "単語は編集中です。表の内容を確認してください。");
      }
      if (remote && /[|｜]/.test(meaning)) throw Error(prefix + "サーバー用の意味は1つにしてください。");
      next[at] = { ...current, word, meaning, correctedWord: word };
    });
    // 一部だけ表に反映されないよう、貼り付け全体を検査してから返す。
    Management.cleanRows(next.filter(r => r.origin || r.word || r.meaning || r.image).map(r => ({
      ...r, meaning: remote ? r.meaning : r.meaning.split(/[|｜]/)[0],
    })), remote);
    return next;
  }

  function setup({ $, el, state, openEditor, editable }) {
    const dialog = $("aiDialog"), preview = $("aiPrompt"), status = $("aiStatus");
    const selected = new Set();
    let templates, lastDeck, lastLibrary, verify = false, loadError = "";
    const kind = () => verify ? "verify" : $("aiKind").value;
    const target = () => kind() === "new" ? null : state().decks.find(d => d.id === $("aiDeck").value);
    const individual = () => verify && $("aiRange").value === "some";
    function renderOptions() {
      const choices = $("aiOptions");
      choices.replaceChildren();
      if (!individual()) return;
      const matches = Study.searchCards(target()?.cards || [], $("aiSearch").value, new Set());
      for (const card of matches) {
        const label = el("label");
        const check = el("input");
        check.type = "checkbox";
        check.checked = selected.has(card.id);
        check.onchange = () => {
          if (check.checked) selected.add(card.id);
          else selected.delete(card.id);
          update();
        };
        label.append(check, el("span", card.word + " ／ " + card.answers.join("・")));
        choices.append(label);
      }
      if (!matches.length) choices.append(el("p", "該当する単語はありません。"));
    }
    function update() {
      const deck = target();
      $("aiCreate").setAttribute("aria-pressed", !verify);
      $("aiVerify").setAttribute("aria-pressed", verify);
      $("aiDestination").hidden = $("aiConditions").hidden = verify;
      $("aiDeckLabel").hidden = kind() === "new";
      $("aiRangeLabel").hidden = !verify;
      $("aiSelection").hidden = !individual();
      $("aiSelected").textContent = selected.size + " 語を選択中";
      $("aiClear").disabled = !selected.size;
      const writable = kind() === "new" || (deck && editable(deck) && !deck.incomplete);
      $("aiNext").textContent = !writable ? "この単語帳は現在、編集できません。"
        : !verify ? "AIの回答を確認し、単語・意味の2列を「まとめて入力」に貼り付けます。"
        : "修正する行の ID・単語・意味の3列だけを貼り付け、変更前後を確認して保存します。" +
          (deck.source === "api" ? " サーバーでの再登録により記憶レベルが初期化される場合があります。" : "");
      status.textContent = "";
      preview.value = "";
      $("aiSize").textContent = "";
      $("aiCopy").disabled = $("aiImport").disabled = true;
      if (!templates) {
        status.textContent = loadError || "依頼文のテンプレートを読み込み中です…";
        return;
      }
      try {
        const difficulty = Number($("aiDifficulty").value);
        $("aiDescription").textContent = levels(templates)[difficulty - 1] || "";
        preview.value = generate(templates, {
          kind: kind(), deck, selected: individual() ? selected : null, count: Number($("aiCount").value), difficulty,
        });
        const size = individual() ? selected.size : deck?.cards.length;
        $("aiSize").textContent = (deck ? size + " 語・" : "") + preview.value.length.toLocaleString("ja-JP") + " 文字";
        preview.scrollTop = 0;
        $("aiCopy").disabled = false;
        $("aiImport").disabled = !writable;
      } catch (error) { status.textContent = error.message; }
    }
    function refresh() { renderOptions(); update(); }
    $("aiCreate").onclick = () => { verify = false; refresh(); };
    $("aiVerify").onclick = () => { verify = true; refresh(); };
    $("aiKind").onchange = $("aiRange").onchange = refresh;
    $("aiDeck").onchange = () => {
      selected.clear();
      $("aiSearch").value = "";
      refresh();
    };
    $("aiSearch").oninput = renderOptions;
    $("aiClear").onclick = () => { selected.clear(); refresh(); };
    $("aiCount").oninput = $("aiDifficulty").onchange = update;
    $("aiCopy").onclick = async () => {
      const value = preview.value;
      if (!value) return;
      let copied = false;
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch {
        if (!dialog.open || preview.value !== value) return;
        preview.focus();
        preview.select();
        try { copied = document.execCommand("copy"); } catch { /* 選択したまま手動コピーに移る */ }
      }
      if (dialog.open && preview.value === value) {
        status.textContent = copied ? "依頼文をコピーしました。" : "選択した依頼文を手動でコピーしてください。";
      }
    };
    $("aiImport").onclick = () => {
      if ($("aiImport").disabled) return;
      const deck = target();
      const allowed = individual() ? new Set(selected) : null;
      dialog.close();
      openEditor(deck, "", { kind: kind(), allowed });
    };
    $("openAI").onclick = async () => {
      const { decks, deck } = state();
      loadError = "";
      if (decks !== lastLibrary || deck !== lastDeck) {
        lastLibrary = decks;
        lastDeck = deck;
        $("aiDeck").replaceChildren(...decks.map(d => {
          const option = el("option", d.name + "（" + d.cards.length + "語）");
          option.value = d.id;
          return option;
        }));
        $("aiDeck").value = (deck?.source ? deck : decks[0])?.id || "";
        $("aiDeck").onchange();
      } else refresh();
      dialog.showModal();
      dialog.scrollTop = 0;
      if (templates) return;
      try {
        const files = await readTemplates();
        const options = levels(files).map((name, i) => {
          const option = el("option", (i + 1) + "　" + name.split(/\s/)[0]);
          option.value = String(i + 1);
          return option;
        });
        $("aiDifficulty").replaceChildren(...options);
        $("aiDifficulty").value = "3";
        templates = files;
        update();
      } catch {
        loadError = "依頼文のテンプレートを読み込めません。ファイルを確認して、もう一度開いてください。";
        status.textContent = loadError;
      }
    };
  }
  const api = { setup, generate, corrections, isCorrection, block, levels };
  if (typeof module !== "undefined") module.exports = api;
  else root.WordAssist = api;
})(globalThis, typeof module !== "undefined" ? require("./study.js") : globalThis.Study,
  typeof module !== "undefined" ? require("./manage.js") : globalThis.Management);
