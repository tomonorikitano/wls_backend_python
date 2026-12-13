"use strict";
window.setupEditor = function ({ $, el, icon, button, config, state, commit, busy }) {
  const dialog = $("editor");
  let before, rows, undo, dirty, pending, sending, uncertain, reading, session = 0;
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
        if (!/^(?:https?:|data:image\/png;base64,|[^:]+$)/i.test(row.image)) {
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
  function importRows() {
    if (!$("newWords").value.trim()) return;
    const entries = Study.parseLines($("newWords").value);
    const update = $("updateMatches").checked;
    const next = rows.filter(row => !isBlank(row));
    const seen = new Set();
    for (const entry of entries) {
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
    dirty = true;
    undo = null;
    $("newWords").value = "";
    setPaste(false);
    error("");
    render();
  }
  function showScope() {
    $("saveDeck").textContent = before || remote() ? "変更を確認" : "作成する";
    $("scopeNote").textContent = remote()
      ? "サーバーに保存します。画像はPNG形式、1つの単語につき1行です。"
      : "このブラウザーに保存します。別解は「|」で区切れます。画像はPNG形式です。";
  }
  $("scope").onchange = showScope;
  $("newName").oninput = $("newWords").oninput = () => { dirty = true; };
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
    const name = $("newName").value.trim().replace(/\.csv$/i, "").trim();
    if (!name) throw Error("単語帳の名前を入力してください。");
    if (state().decks.some(d => d.name === name && d.id !== before?.id)) throw Error("同じ名前の単語帳があります。別の名前を入力してください。");
    importRows();
    const oldWords = new Map(before?.rows.map(r => [r.origin, r.word]) || []);
    const entries = rows.filter(row => !isBlank(row)).map(row => {
      if (remote()) return { ...row, aliases: row.aliases || [] };
      const [meaning, ...aliases] = row.meaning.split(/[|｜]/).map(s => s.trim());
      const metadata = oldWords.get(row.origin) === row.word.trim() ? {} : { pos: "", pronunciation: "" };
      return { ...row, ...metadata, meaning, aliases: aliases.filter(Boolean) };
    });
    const clean = Management.cleanRows(entries, remote());
    if (!before && !clean.length) throw Error("単語と意味を1組以上入力してください。");
    return { name, rows: clean, source: before?.source || $("scope").value };
  }

  function review(after) {
    const api = remote();
    const plan = api ? Management.makePlan(before, after) : null;
    const changes = Management.changes(before, after);
    const rename = before && after && before.name !== after.name;
    if (!changes.length && before && after && !rename) throw Error("変更はありません。");
    pending = { after, api };
    $("draft").hidden = true;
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
    $("saveDeck").textContent = after ? (api ? "サーバーに保存" : "保存する") : "単語帳を削除する";
    $("saveDeck").className = after ? "primary" : "primary destructive";
    $("editor").scrollTop = 0;
    $("cancelEdit").focus();
  }
  function draft() {
    pending = null;
    $("draft").hidden = false;
    $("reviewChanges").hidden = true;
    $("sending").hidden = true;
    $("deleteDeck").hidden = !before;
    $("saveDeck").hidden = false;
    $("saveDeck").className = "primary";
    $("editorTitle").textContent = before ? "単語帳を編集" : "単語帳を作成";
    $("cancelEdit").textContent = "キャンセル";
    $("saveDeck").textContent = before || remote() ? "変更を確認" : "作成する";
    error("");
  }
  $("cancelEdit").onclick = () => {
    if (pending && !uncertain) draft();
    else close();
  };
  $("deleteDeck").onclick = () => {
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
    for (const id of ["cancelEdit", "saveDeck", "exitEditor", "editorHelp"]) $(id).disabled = value;
  }
  $("editorForm").onsubmit = async event => {
    event.preventDefault();
    if (sending || uncertain) return;
    error("");
    try {
      if (reading) throw Error("画像の読み込みが終わるまでお待ちください。");
      if (!pending) {
        const after = collect();
        if (before || remote()) return review(after);
        // ブラウザーに新規作成するだけなら確認は省く。
        commit(before, after);
        dialog.close();
        return;
      }
      const { after, api } = pending;
      let latest;
      if (api) {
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
      commit(before, after, latest);
      dialog.close();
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
      if (sending) setBusy(false);
    }
  };

  return function openEditor(deck = null, focus = "") {
    session++;
    before = Management.snapshot(deck);
    reading = 0;
    dirty = sending = false;
    uncertain = undo = null;
    $("newName").value = before?.name || "";
    $("scope").value = before ? before.source : state().canWrite ? "api" : "local";
    $("scopeLabel").hidden = !!before || !state().canWrite;
    $("newWords").value = "";
    $("updateMatches").checked = false;
    setPaste(false);
    showScope();
    rows = (before?.rows || []).map(row => ({
      ...row, meaning: remote() ? row.meaning : [row.meaning, ...row.aliases].join("|"),
    }));
    if (!rows.length || focus === "add") rows.push(blank());
    draft();
    dialog.showModal();
    render(focus === "add" ? rows.at(-1) : rows.find(r => r.origin === focus));
    if (!before) $("newName").focus();
  };
};
