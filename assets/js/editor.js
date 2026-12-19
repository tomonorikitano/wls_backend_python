"use strict";
window.setupEditor = function ({ $, el, icon, button, config, state, commit, busy, mobile }) {
  const dialog = $("editor");
  let before, rows, undo, dirty, pending, sending, uncertain, reading, session = 0;
  let single = null, listY = null;
  let pasteContext, hasCorrections;
  const remote = () => before ? before.source === "api" : $("scope").value === "api";
  const error = message => { $("editorError").textContent = message; };
  function close() {
    if (sending) return;
    if (dirty && !uncertain && !confirm("編集内容を破棄して閉じますか？")) return;
    dialog.close();
    session++;
    if (uncertain && !uncertain.latest) location.reload();
  }
  $("exitEditor").onclick = close;
  dialog.oncancel = event => {
    // ファイル選択の cancel もここまで届く。編集画面自体への閉じる操作だけを扱う。
    if (event.target !== dialog) return;
    event.preventDefault();
    close();
  };
  const blank = () => ({ word: "", meaning: "", image: "", aliases: [] });
  const isBlank = row => !row.origin && !row.word.trim() && !row.meaning.trim() && !row.image;
  function validPreview(value) {
    return /^(?:https?:|data:image\/png;base64,|[^:]+$)/i.test(value);
  }
  // スマホでの追加と鉛筆からの編集では、対象の1語だけをフォームに展開する。
  function showImage() {
    const image = single.image;
    const preview = $("singlePreview");
    preview.hidden = !image || !validPreview(image);
    if (!preview.hidden) preview.src = image;
    else preview.removeAttribute("src");
    $("removeImage").hidden = !image;
    $("chooseImage").textContent = image ? "画像を変更" : "PNGを選択";
    $("singleMoreTitle").textContent = (remote() ? "画像" : "別解・画像") + (image ? "（画像あり）" : "");
  }
  function openSingle(focus, added) {
    const prev = before.rows.find(r => r.origin === focus);
    single = { ...blank(), ...prev };
    $("singleDeck").textContent = before.name;
    $("singleScope").textContent = remote() ? "サーバー" : "この端末";
    $("addedNotice").textContent = added ? "「" + added + "」を追加しました" : "";
    $("singleWord").value = single.word;
    $("singleMeaning").value = single.meaning;
    $("aliasLabel").hidden = remote();
    $("singleAliases").value = single.aliases.join("|");
    $("singleMore").open = false;
    $("singleFile").value = "";
    $("singleDraft").scrollTop = 0;
    showImage();
    controls.clear();
    $("editRows").replaceChildren();
  }
  for (const field of ["singleWord", "singleMeaning", "singleAliases"]) {
    $(field).oninput = () => { dirty = true; };
  }
  $("singlePreview").onerror = () => { $("singlePreview").hidden = true; };
  $("chooseImage").onclick = () => $("singleFile").click();
  $("removeImage").onclick = () => {
    single.image = "";
    $("singleFile").value = "";
    dirty = true;
    showImage();
  };
  $("singleFile").onchange = async () => {
    const file = $("singleFile").files[0];
    if (!file || !single) return;
    const id = session;
    reading++;
    $("chooseImage").disabled = $("removeImage").disabled = true;
    try {
      const image = await Management.pngData(file);
      if (id !== session) return;
      single.image = image;
      dirty = true;
      error("");
      showImage();
    } catch (e) {
      if (id === session) error(e.message);
    } finally {
      if (id === session) {
        reading--;
        $("chooseImage").disabled = $("removeImage").disabled = false;
      }
    }
  };
  function collectSingle() {
    const word = $("singleWord").value.trim();
    const raw = $("singleMeaning").value.trim();
    const [meaning, ...extra] = remote() ? [raw] : raw.split(/[|｜]/);
    if (!word || !meaning.trim()) {
      $(!word ? "singleWord" : "singleMeaning").focus();
      throw Error("単語と意味を両方入力してください。");
    }
    const aliases = remote() ? single.aliases :
      [...new Set([...extra, ...$("singleAliases").value.split(/[|｜]/)].map(s => s.trim()).filter(Boolean))];
    const updated = { ...single, word, meaning: meaning.trim(), aliases };
    if (word !== single.word) {
      updated.pos = "";
      updated.pronunciation = "";
    }
    // 絞り込まれた一覧を編集しても、ほかの行を失わないよう単語帳全体に差し戻す。
    const next = before.rows.slice();
    const index = single.origin ? next.findIndex(r => r.origin === single.origin) : next.length;
    if (index < 0) throw Error("編集対象の単語が見つかりません。");
    if (next.some((r, i) => i !== index && r.word === word && (remote() || r.meaning === updated.meaning))) {
      throw Error("「" + word + "」は既に登録されています。");
    }
    next[index] = updated;
    return { name: before.name, source: before.source, rows: next };
  }
  const controls = new Map();
  function counts() {
    const n = rows.filter(row => controls.get(row)?.box.checked).length;
    $("rowCount").textContent = rows.length + " 行" + (n ? "　" + n + " 行選択中" : "");
    $("removeSelected").disabled = !n;
    $("restoreRows").hidden = !undo;
    $("selectAll").indeterminate = n > 0 && n < rows.length;
    $("selectAll").checked = !!n && n === rows.length;
  }
  function remove(selected) {
    undo = rows.slice();
    rows = rows.filter(row => !selected.has(row));
    dirty = true;
    render();
  }
  function tool(title, path, action) {
    const node = button("", action, "icon-button");
    node.title = title;
    node.setAttribute("aria-label", title);
    node.append(icon(path));
    return node;
  }
  function render(focusRow) {
    controls.clear();
    const lines = rows.map((row, index) => {
      const number = index + 1;
      const line = el("div", "", "edit-line");
      const box = el("input");
      box.type = "checkbox";
      box.setAttribute("aria-label", number + " 行目を選択");
      box.onchange = counts;
      function textArea(field, hint) {
        const input = el("textarea");
        input.rows = 1;
        input.value = row[field];
        input.placeholder = hint;
        input.setAttribute("aria-label", number + " 行目の" + hint);
        input.oninput = () => { row[field] = input.value; dirty = true; };
        input.onpaste = event => {
          const text = event.clipboardData?.getData("text/plain") || "";
          if (!text.includes("\t")) return;
          event.preventDefault();
          setPaste(true);
          $("newWords").value = text;
          detectCorrections();
          $("newWords").focus();
          dirty = true;
        };
        return input;
      }
      const word = textArea("word", "単語");
      const meaning = textArea("meaning", "意味");
      const file = el("input");
      file.type = "file";
      file.accept = "image/png";
      file.hidden = true;
      const media = el("div", "", "edit-media");
      const choose = tool(number + " 行目のPNGを選択", "image", () => file.click());
      const erase = tool(number + " 行目の画像を外す", "x", () => {
        row.image = "";
        file.value = "";
        dirty = true;
        updateImage();
      });
      function updateImage() {
        erase.hidden = !row.image;
        if (!row.image) return choose.replaceChildren(icon("image"));
        const image = el("img");
        image.alt = "登録画像";
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        if (!validPreview(row.image)) {
          choose.replaceChildren(icon("image"));
          return;
        }
        image.onerror = () => choose.replaceChildren(icon("image"));
        image.src = row.image;
        choose.replaceChildren(image);
      }
      file.onchange = async () => {
        if (!file.files[0]) return;
        const id = session;
        reading++;
        try {
          const url = await Management.pngData(file.files[0]);
          if (session !== id) return;
          row.image = url;
          dirty = true;
          error("");
          updateImage();
        } catch (e) { if (session === id) error(e.message); }
        finally { if (session === id) reading--; }
      };
      updateImage();
      media.append(choose, erase, file);
      const trash = tool(number + " 行目を削除", "trash", () => remove(new Set([row])));
      line.append(box, word, meaning, media, trash);
      controls.set(row, { word, box });
      return line;
    });
    $("editRows").replaceChildren(...lines);
    counts();
    if (focusRow) controls.get(focusRow)?.word.focus();
  }
  function setPaste(show) {
    $("pastePanel").hidden = !show;
    $("togglePaste").setAttribute("aria-expanded", show);
  }
  function pasteMode() {
    const correcting = $("aiUpdate").checked;
    $("updateLabel").hidden = correcting || !!pasteContext;
    if (correcting || pasteContext) $("updateMatches").checked = false;
    $("pasteTitle").textContent = correcting ? "修正案を1行に1件ずつ貼り付け" : "単語と意味を1行に1組ずつ貼り付け";
    $("newWords").placeholder = correcting ? "WB-…　修正後の単語　修正後の意味" : "apple,りんご\nblue,青";
    $("pasteHint").textContent = correcting
      ? "ID・修正後の単語・修正後の意味の3列をタブで区切ります。一致しない場合は全行を保留します。"
      : "カンマかタブで区切ります。Excelの2列も貼り付けられます。";
  }
  function detectCorrections() {
    if (!pasteContext && before && WordAssist.isCorrection($("newWords").value)) {
      $("aiUpdate").checked = true;
      pasteMode();
    }
  }
  $("aiUpdate").onchange = pasteMode;
  function importRows() {
    if (!$("newWords").value.trim()) return;
    const text = WordAssist.block($("newWords").value);
    if ($("aiUpdate").checked || pasteContext?.kind === "verify" || WordAssist.isCorrection(text)) {
      if (pasteContext && pasteContext.kind !== "verify") throw Error("修正案は検証対象の単語帳で取り込んでください。");
      rows = WordAssist.corrections(text, before, rows, pasteContext?.allowed);
      hasCorrections = true;
    } else {
      appendRows(text);
    }
    dirty = true;
    undo = null;
    $("newWords").value = "";
    setPaste(false);
    error("");
    render();
  }
  function appendRows(text) {
    if (pasteContext && text.split(/\r?\n/).some(line => line.trim() && line.split("\t").length !== 2)) {
      throw Error("作成された単語と意味の2列だけをタブ区切りで貼り付けてください。");
    }
    const entries = Study.parseLines(text);
    const update = $("updateMatches").checked;
    const next = rows.filter(row => !isBlank(row));
    const seen = new Set();
    if (pasteContext) for (const row of next) seen.add(row.word.trim());
    for (const entry of entries) {
      if (pasteContext && seen.has(entry.word)) throw Error("「" + entry.word + "」が重複しています。追加する行だけを貼り付けてください。");
      const matches = update ? next.filter(row => row.word.trim() === entry.word) : [];
      if (matches.length > 1 || (update && seen.has(entry.word))) throw Error("「" + entry.word + "」が複数あります。表で直接修正してください。");
      seen.add(entry.word);
      const value = [entry.meaning, ...entry.aliases].join("|");
      if (matches.length) {
        const at = next.indexOf(matches[0]);
        next[at] = { ...matches[0], meaning: value };
      } else next.push({ ...blank(), word: entry.word, meaning: value });
    }
    rows = next;
  }
  function showScope() {
    $("saveDeck").textContent = before || remote() ? "変更を確認" : "作成する";
    $("scopeNote").textContent = remote()
      ? "サーバーに保存します。画像はPNG形式、1つの単語につき1行です。"
      : "このブラウザーに保存します。別解は「|」で区切れます。画像はPNG形式です。";
  }
  $("scope").onchange = showScope;
  $("newName").oninput = () => { dirty = true; };
  $("newWords").oninput = () => { dirty = true; detectCorrections(); };
  $("addRow").onclick = () => {
    const row = blank();
    rows.push(row);
    undo = null;
    render(row);
  };
  $("togglePaste").onclick = () => {
    setPaste($("pastePanel").hidden);
    if (!$("pastePanel").hidden) $("newWords").focus();
  };
  $("importRows").onclick = () => { try { importRows(); } catch (e) { error(e.message); } };
  $("selectAll").onchange = () => {
    for (const c of controls.values()) c.box.checked = $("selectAll").checked;
    counts();
  };
  $("removeSelected").onclick = () => remove(new Set(rows.filter(row => controls.get(row).box.checked)));
  $("restoreRows").onclick = () => { rows = undo; undo = null; render(); };

  function collect() {
    if (single) return collectSingle();
    const name = $("newName").value.trim().replace(/\.csv$/i, "").trim();
    if (!name) throw Error("単語帳の名前を入力してください。");
    if (state().decks.some(d => d.name === name && d.id !== before?.id)) throw Error("同じ名前の単語帳があります。別の名前を入力してください。");
    importRows();
    const oldWords = new Map(before?.rows.map(r => [r.origin, r.word]) || []);
    const entries = rows.filter(row => !isBlank(row)).map(row => {
      const { correctedWord, ...fields } = row;
      if (remote()) return { ...fields, aliases: row.aliases || [] };
      const [meaning, ...aliases] = row.meaning.split(/[|｜]/).map(s => s.trim());
      // IDで元の単語を特定した綴りの訂正では、取り込み対象外の品詞・発音を残す。
      const same = oldWords.get(row.origin) === row.word.trim() || correctedWord === row.word.trim();
      const metadata = same ? {} : { pos: "", pronunciation: "" };
      return { ...fields, ...metadata, meaning, aliases: aliases.filter(Boolean) };
    });
    const clean = Management.cleanRows(entries, remote());
    if (!before && !clean.length) throw Error("単語と意味を1組以上入力してください。");
    return { name, rows: clean, source: before?.source || $("scope").value };
  }

  function review(after, again = false) {
    const api = remote();
    const plan = api ? Management.makePlan(before, after) : null;
    const changes = Management.changes(before, after);
    const rename = before && after && before.name !== after.name;
    if (!changes.length && before && after && !rename) throw Error("変更はありません。");
    const risk = api && hasCorrections && after && (rename || changes.some(c => c.kind === "修正"));
    pending = { after, api, again, risk };
    $("aiRiskLabel").hidden = !risk;
    $("aiRisk").checked = false;
    $("saveDeck").disabled = !!risk;
    $("draft").hidden = true;
    $("singleDraft").hidden = true;
    $("saveAnother").hidden = true;
    $("cancelEdit").hidden = false;
    $("reviewChanges").hidden = false;
    $("editorTitle").textContent = after ? "変更内容の確認" : "単語帳の削除";
    $("reviewTitle").textContent = rename ? before.name + " → " + after.name : (after || before).name;
    $("changeCounts").textContent = ["追加", "修正", "削除"].map(kind =>
      kind + " " + changes.filter(c => c.kind === kind).length + " 件").join("　");
    const summary = row => row.word + " ／ " + [row.meaning, ...row.aliases].join("・");
    $("changeList").replaceChildren(...changes.map(({ kind, row, prev }) => {
      const li = el("li");
      const note = prev && prev.image !== row.image ? "（画像変更）" : "";
      li.append(el("b", kind), el("span", (prev ? summary(prev) + " → " : "") + summary(row) + note));
      return li;
    }));
    $("changeList").hidden = !changes.length;
    let warning = after ? "" : "この単語帳と中の単語をすべて削除します。元に戻せません。";
    if (api) {
      warning += " サーバーに計" + plan.total + "件の操作を順番に送ります。";
      if (rename) warning += " 新しい単語帳を照合した後、元の単語帳を削除します。";
      if (rename || changes.some(c => c.kind === "修正")) {
        warning += " 再登録した単語の記憶レベルは初期化される可能性があります。別解・品詞・発音記号は登録APIに送れません。";
      }
      if (plan.replace.length) warning += " 同じ単語の修正は削除後に再登録します。";
      if (plan.replace.some(c => c.prev.image && c.prev.image !== c.row.image)) {
        warning += " 画像を変更・削除する場合、元の画像を復元できないことがあります。";
      }
      if (plan.total > 1) warning += " 通信が途切れると一部だけ反映されることがあります。";
    }
    $("warning").hidden = !warning;
    $("warning").textContent = warning;
    $("deleteDeck").hidden = true;
    $("cancelEdit").textContent = "編集に戻る";
    $("saveDeck").textContent = again ? "保存して次を追加" : after ? (api ? "サーバーに保存" : "保存する") : "単語帳を削除する";
    $("saveDeck").className = after ? "primary" : "primary destructive";
    $("editor").scrollTop = 0;
    $("cancelEdit").focus();
  }
  function draft() {
    pending = null;
    $("saveDeck").disabled = false;
    $("draft").hidden = !!single;
    $("singleDraft").hidden = !single;
    const adding = single && !single.origin;
    $("saveAnother").hidden = !adding;
    $("cancelEdit").hidden = !!adding;
    $("reviewChanges").hidden = true;
    $("sending").hidden = true;
    $("deleteDeck").hidden = !before || !!single;
    $("saveDeck").hidden = false;
    $("saveDeck").className = "primary";
    $("editorTitle").textContent = single ? (adding ? "単語を追加" : "単語を編集")
      : before ? (mobile.compact() ? "まとめて編集" : "単語帳を編集") : "単語帳を作成";
    $("cancelEdit").textContent = "キャンセル";
    $("saveDeck").textContent = single && !remote() ? "保存" : before || remote() ? "変更を確認" : "作成する";
    error("");
  }
  $("aiRisk").onchange = () => {
    if (pending?.risk && !sending) $("saveDeck").disabled = !$("aiRisk").checked;
  };
  $("cancelEdit").onclick = () => {
    if (pending && !uncertain) draft();
    else close();
  };
  $("deleteDeck").onclick = () => {
    if (single) return;
    error("");
    try { review(null); } catch (e) { error(e.message); }
  };
  $("exportChanges").onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ before, after: pending.after }, null, 2)], { type: "application/json" }));
    const a = el("a");
    a.href = url;
    a.download = "Wordbook-changes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  function setBusy(value) {
    sending = value;
    busy(value);
    for (const id of ["cancelEdit", "saveDeck", "exitEditor", "editorHelp", "aiRisk"]) $(id).disabled = value;
  }
  function finish(after, latest, again) {
    const target = commit(before, after, latest);
    if (listY !== null) window.scrollTo(0, listY);
    if (again && target?.source && target.name === after.name) {
      // 次の入力を開く前に、保存ボタンと離脱防止のロックを両方解除する。
      if (sending) setBusy(false);
      openEditor(target, "add", after.rows.at(-1).word);
      return;
    }
    dialog.close();
  }
  $("editorForm").onsubmit = async event => {
    event.preventDefault();
    if (sending || uncertain) return;
    error("");
    try {
      if (reading) throw Error("画像の読み込みが終わるまでお待ちください。");
      if (!pending) {
        const after = collect();
        const again = !!single && !single.origin && event.submitter === $("saveAnother");
        if (single && !remote()) {
          if (!Management.changes(before, after).length) throw Error("変更はありません。");
          finish(after, undefined, again);
          return;
        }
        if (before || remote()) return review(after, again);
        // ブラウザーに新規作成するだけなら確認は省く。
        commit(before, after);
        dialog.close();
        return;
      }
      const { after, api, again } = pending;
      let latest;
      if (api) {
        if (pending.risk && !$("aiRisk").checked) throw Error("注意事項を確認し、変更を承認してください。");
        if (state().pending) throw Error("採点結果の送信中です。送信終了後にもう一度お試しください。");
        setBusy(true);
        $("sending").hidden = false;
        latest = await Management.applyRemote({ before, after, config,
          progress(done, total, message) {
            $("saveProgress").max = Math.max(1, total);
            $("saveProgress").value = Math.min(done, total);
            $("saveStatus").textContent = done + " / " + total + "　" + message;
          },
        });
      }
      finish(after, latest, again);
    } catch (e) {
      if (e.attempted) {
        uncertain = e;
        $("saveDeck").hidden = true;
        $("cancelEdit").textContent = e.latest ? "最新の一覧へ" : "再読み込み";
        if (e.latest) commit(before, null, e.latest, true);
      }
      $("sending").hidden = true;
      error(e.message + (e.attempted ? " 一部だけ保存された可能性があります。変更内容を保存し、最新の一覧を確認してください。" : ""));
    } finally {
      if (sending) {
        setBusy(false);
        if (dialog.open && pending?.risk) {
          $("aiRisk").checked = false;
          $("saveDeck").disabled = true;
        }
      }
    }
  };

  function openEditor(deck = null, focus = "", added = "", paste = null) {
    session++;
    pasteContext = paste;
    hasCorrections = false;
    before = Management.snapshot(deck);
    if (!added) listY = state().page === "list" && mobile.compact() ? window.scrollY : null;
    single = null;
    reading = 0;
    dirty = sending = false;
    uncertain = undo = null;
    $("newName").value = before?.name || "";
    $("scope").value = before ? before.source : state().canWrite ? "api" : "local";
    $("scopeLabel").hidden = !!before || !state().canWrite;
    $("newWords").value = "";
    $("chooseImage").disabled = $("removeImage").disabled = false;
    $("updateMatches").checked = false;
    $("correctionLabel").hidden = !before || !!paste;
    $("aiUpdate").checked = paste?.kind === "verify";
    pasteMode();
    setPaste(!!paste);
    showScope();
    if (before && focus && (mobile.compact() || added)) {
      openSingle(focus, added);
      draft();
      if (!dialog.open) dialog.showModal();
      mobile.layout();
      $("singleWord").focus({ preventScroll: true });
      return;
    }
    rows = (before?.rows || []).map(row => ({
      ...row, meaning: remote() ? row.meaning : [row.meaning, ...row.aliases].join("|"),
    }));
    if (!rows.length || focus === "add") rows.push(blank());
    draft();
    dialog.showModal();
    mobile.layout();
    render(focus === "add" ? rows.at(-1) : rows.find(r => r.origin === focus));
    if (!before) $("newName").focus();
    else if (paste) $("newWords").focus();
  }
  return openEditor;
};
