// 添付の登録APIが受け付けるのは register / delete / delete all の3種類。
(function (root, Study) {
  "use strict";
  function snapshot(deck) {
    if (!deck) return null;
    return {
      name: deck.name, id: deck.id, source: deck.source,
      incomplete: !!deck.incomplete || (deck.apiName != null && deck.apiName !== deck.name),
      rows: deck.cards.map(card => ({
        origin: card.id, word: card.word, meaning: card.answers[0], aliases: card.answers.slice(1),
        image: card.image, level: card.initialLevel ?? card.level, pos: card.pos, pronunciation: card.pronunciation,
        apiWord: card.apiWord,
      })),
    };
  }
  const fail = message => { throw Error(message); };
  function cleanRows(rows, api) {
    const seen = new Set();
    return rows.map((row, i) => {
      const word = row.word.trim(), meaning = row.meaning.trim();
      if (!word || !meaning) fail((i + 1) + " 行目の単語と意味を入力してください。");
      const key = api ? word : JSON.stringify([word, meaning]);
      if (seen.has(key)) fail((i + 1) + " 行目の「" + word + "」が重複しています。");
      seen.add(key);
      return { ...row, word, meaning, image: row.image || "", aliases: row.aliases || [] };
    });
  }
  function changed(a, b) {
    return a.word !== b.word || a.meaning !== b.meaning || a.image !== b.image ||
      JSON.stringify(a.aliases || []) !== JSON.stringify(b.aliases || []);
  }
  function changes(before, after) {
    const old = new Map((before?.rows || []).map(r => [r.origin, r]));
    const list = [];
    for (const row of after?.rows || []) {
      const prev = old.get(row.origin);
      if (!prev) list.push({ kind: "追加", row });
      else if (changed(prev, row)) list.push({ kind: "修正", row, prev });
      old.delete(row.origin);
    }
    for (const row of old.values()) list.push({ kind: "削除", row });
    return list;
  }

  function makePlan(before, after) {
    if (!before && !after) fail("単語帳を選んでください。");
    if (before?.incomplete) fail("元データに読み込めない行や名前の不一致があるため、変更できません。");
    const oldRows = cleanRows(before?.rows || [], true);
    const rows = cleanRows(after?.rows || [], true);
    const rename = !!(before && after && before.name !== after.name);
    if ((!before || rename) && !rows.length) fail("サーバーに新しい単語帳を作るには、1語以上必要です。");
    const original = new Map(oldRows.map(r => [r.word, r]));
    const desired = new Set(rows.map(r => r.word));
    const insert = [], replace = [];
    for (const row of rows) {
      const prev = original.get(row.word);
      if (rename || !prev) insert.push(row);
      else if (changed(prev, row)) replace.push({ prev, row });
    }
    const remove = !rename && after ? oldRows.filter(r => !desired.has(r.word)) : [];
    const drop = !!before && (!after || rename);
    return { insert, replace, remove, drop, rename, rows,
      total: insert.length + replace.length * 2 + remove.length + Number(drop) };
  }

  function catalog(data) {
    const raw = Study.unwrap(data);
    const decks = Study.parseDecks(raw, "api", "", true);
    if (decks.length !== raw.json_wordsID_list.length || new Set(decks.map(d => d.name)).size !== decks.length) {
      fail("単語帳の一覧に重複や欠落があります。");
    }
    return decks;
  }
  function identical(a, b) {
    if (!a || !b || a.incomplete || b.incomplete || a.rows.length !== b.rows.length) return false;
    const live = new Map(b.rows.map(r => [r.word, r]));
    return live.size === b.rows.length && a.rows.every(r => {
      const other = live.get(r.word);
      return other && !changed(r, other) && r.level === other.level &&
        r.apiWord === other.apiWord && r.pos === other.pos && r.pronunciation === other.pronunciation;
    });
  }
  function verifyRow(live, row) {
    const matches = live?.rows.filter(r => r.word === row.word) || [];
    if (live?.incomplete || matches.length !== 1 || matches[0].meaning !== row.meaning ||
        !!matches[0].image !== !!row.image) fail("「" + row.word + "」の登録を確認できません。");
  }

  function pngData(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(Error("画像を読み込めません。"));
      reader.onload = () => {
        if (!/^data:image\/png;base64,iVBORw0KGgo/.test(reader.result)) {
          reject(Error("PNG形式の画像を選択してください。"));
        } else resolve(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }
  async function imageData(value, fetcher) {
    if (!value) return "noneItem";
    if (/^data:image\/png;base64,iVBORw0KGgo/.test(value)) return value;
    const url = new URL(value, location.href);
    if (!["https:", "http:"].includes(url.protocol)) fail("画像のURLが無効です。");
    const response = await fetcher(url.href, { signal: AbortSignal.timeout(15000), referrerPolicy: "no-referrer" });
    if (!response.ok) fail("画像を取得できません。");
    const blob = await response.blob();
    return pngData(blob.slice(0, blob.size, "image/png"));
  }

  async function applyRemote({ before, after, config, progress = () => {}, fetcher = fetch }) {
    const plan = makePlan(before, after);
    const read = async () => catalog(await Study.request(config.download, { cache: "no-store" }, fetcher));
    const find = (decks, name) => snapshot(decks.find(d => d.name === name));
    const items = new Map();
    let count = 0, attempted = false;
    async function send(mode, name, row) {
      const payload = {
        word: mode === "delete" ? (row.apiWord ?? row.word) : row?.word ?? "",
        meaning: row?.meaning ?? "", wordsID: name,
        item: mode === "register" ? items.get(row.image) : "noneItem", mode,
      };
      progress(count, plan.total, (mode === "register" ? "登録" : "削除") + "中　" + (row?.word || name));
      attempted = true;
      const result = Study.unwrap(await Study.request(config.register, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      }, fetcher));
      const message = result?.res;
      if (!result || result.error || result.success === false || message === false ||
          /失敗|エラー|できません|重複|既に存在|\berror\b|\bfailed\b/i.test(message || "")) {
        fail(typeof message === "string" ? message : "登録APIからエラーが返されました。");
      }
      count++;
    }
    async function prepare(row) {
      if (items.has(row.image)) return;
      try { items.set(row.image, await imageData(row.image, fetcher)); }
      catch { fail("「" + row.word + "」のPNGを取得できません。元の画像を選択し直してください。"); }
    }

    try {
      progress(0, plan.total, "変更前のデータを確認中");
      // 画像の再取得に失敗した場合は、書き込みを始めない。
      for (const row of plan.insert) await prepare(row);
      for (const { row } of plan.replace) await prepare(row);
      for (const { prev, row } of plan.replace) {
        if (prev.image !== row.image) {
          // 画像を明示的に変更した場合に限り、旧画像が取得不能でも訳文の復旧を可能にする。
          try { await prepare(prev); }
          catch { items.set(prev.image, "noneItem"); }
        }
      }
      let live = await read();
      const source = () => find(live, before?.name);
      const target = () => find(live, after?.name);
      if (before && !identical(before, source())) fail("編集を始めた後に単語帳が変更されました。再読み込みしてください。");
      if ((!before || plan.rename) && target()) fail("同じ名前の単語帳が既に存在します。");
      for (const row of plan.insert) await send("register", after.name, row);
      if (plan.insert.length) {
        live = await read();
        const added = target();
        for (const row of plan.insert) verifyRow(added, row);
      }
      if (plan.drop) {
        // 改名時は新しい単語帳を全件照合し、元の単語帳の状態も再確認する。
        if (plan.rename && target()?.rows.length !== plan.rows.length) fail("新しい単語帳の件数が一致しません。");
        if (!identical(before, source())) fail("元の単語帳に変更があったため、削除を中止しました。");
        await send("delete all", before.name);
      } else {
        // 同じキーの修正は1語ずつ削除・登録し、失敗時は空き状態を確認してから旧データを戻す。
        for (const { prev, row } of plan.replace) {
          const check = target()?.rows.find(r => r.word === prev.word);
          if (!check || changed(prev, check) || check.level !== prev.level) fail("「" + prev.word + "」の状態が変わりました。");
          try {
            await send("delete", before.name, prev);
            live = await read();
            if (target()?.rows.some(r => r.word === prev.word)) fail("元の単語の削除を確認できません。");
            await send("register", after.name, row);
            live = await read();
            verifyRow(target(), row);
          } catch (error) {
            let restored = false;
            try {
              live = await read();
              if (!target()?.incomplete && !target()?.rows.some(r => r.word === prev.word)) {
                const backup = items.get(prev.image) === "noneItem" ? { ...prev, image: "" } : prev;
                if (!backup.image) items.set("", "noneItem");
                await send("register", before.name, backup);
                live = await read();
                verifyRow(target(), backup);
                restored = true;
              }
            } catch { /* 不明な状態で追加送信を繰り返さない */ }
            const lostImage = prev.image && items.get(prev.image) === "noneItem";
            fail(error.message + (restored ? " 元の「" + prev.word + "」" + (lostImage ? "の文字のみ" : "") +
              "を再登録しました。" : " 「" + prev.word + "」の状態を確認してください。"));
          }
        }
        for (const row of plan.remove) {
          const check = source()?.rows.find(r => r.word === row.word);
          if (!check || changed(row, check) || row.level !== check.level) fail("削除する単語の状態が変わりました。");
          await send("delete", before.name, row);
        }
      }
      progress(plan.total, plan.total, "保存結果を照合中");
      live = await read();
      if (plan.drop && source()) fail("元の単語帳の削除を確認できません。");
      if (after) {
        const saved = target();
        if (saved?.incomplete || (saved?.rows.length || 0) !== plan.rows.length) fail("保存後の単語数が一致しません。");
        for (const row of plan.rows) verifyRow(saved, row);
      }
      return live;
    } catch (error) {
      error.attempted = attempted;
      if (attempted) {
        try { error.latest = await read(); } catch { /* 取得失敗を呼び出し元で表示 */ }
      }
      throw error;
    }
  }

  const api = { snapshot, cleanRows, changes, makePlan, catalog, applyRemote, pngData };
  if (typeof module !== "undefined") module.exports = api;
  else root.Management = api;
})(globalThis, typeof module !== "undefined" ? require("./study") : globalThis.Study);
