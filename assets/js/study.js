// ブラウザーと Node のテストで共用する、画面に依存しない処理。
(function (root) {
  "use strict";
  const validLevel = value => /^[0-6]$/.test(String(value)) ? Number(value) : null;
  const text = value => ["string", "number"].includes(typeof value) ? String(value).trim() : "";
  const normalize = value => text(value).normalize("NFKC").replace(/\s+/g, " ").toLowerCase();

  // 一覧の絞り込みと並べ替えは、出題用の配列の順序を変えない。
  const byWord = new Intl.Collator("ja", { sensitivity: "base", numeric: true });
  function searchCards(cards, query, levels, order) {
    const q = normalize(query);
    const matches = cards.filter(card =>
      (!levels.size || levels.has(card.level)) &&
      (!q || [card.word, ...card.answers].some(value => normalize(value).includes(q))));
    if (order === "levelAsc") matches.sort((a, b) => a.level - b.level);
    if (order === "levelDesc") matches.sort((a, b) => b.level - a.level);
    if (order === "word") matches.sort((a, b) => byWord.compare(a.word, b.word));
    return matches;
  }

  function grade(input, answers, strict = false) {
    if (!input.trim()) return "noAnswer";
    const matches = answers.some(answer => strict ? input === answer : normalize(input) === normalize(answer));
    return matches ? "correct" : "incorrect";
  }

  function unwrap(data) {
    if (data?.statusCode && Number(data.statusCode) >= 400) throw Error("API error");
    if (data?.body == null) return data;
    return typeof data.body === "string" ? JSON.parse(data.body) : data.body;
  }

  // 保存用のキーは配列の位置に依存させない。APIの単語や訳文は端末に保存しない。
  function key(...values) {
    const string = JSON.stringify(values);
    let a = 2166136261, b = 5381;
    for (let i = 0; i < string.length; i++) {
      a = Math.imul(a ^ string.charCodeAt(i), 16777619);
      b = Math.imul(b, 33) ^ string.charCodeAt(i);
    }
    return (a >>> 0).toString(36) + "-" + (b >>> 0).toString(36);
  }

  function parseDecks(data, source = "api", localId = "", includeEmpty = false) {
    const { json_wordsID_list: ids, json_wordsID_word_mean: rows } = unwrap(data) || {};
    if (!Array.isArray(ids) || !rows || typeof rows !== "object") throw Error("Invalid word list");
    const decks = [];
    for (const id of new Set(ids)) {
      if (typeof id !== "string" || !Array.isArray(rows[id])) continue;
      const name = (source === "api" ? id.replace(/\.csv$/i, "") : id).trim();
      if (!name) continue;
      const deck = { id: source + "-" + key(localId || id), name, source, cards: [] };
      if (source === "api") deck.apiName = id.replace(/\.csv$/i, "");
      const seen = new Set();
      for (const row of rows[id]) {
        const word = text(row?.word), meaning = text(row?.meaning);
        if (!word || !meaning) continue;
        const cardId = deck.id + "-" + key(word, meaning);
        if (seen.has(cardId)) continue;
        seen.add(cardId);
        const image = text(row.ItemKey);
        deck.cards.push({
          id: cardId, word, deck: name, source,
          apiWord: source === "api" ? row.word : undefined,
          apiDeck: source === "api" ? id.replace(/\.csv$/i, "") : undefined,
          answers: [meaning, ...(Array.isArray(row.aliases) ? row.aliases.map(text).filter(Boolean) : [])],
          level: validLevel(row.memorylevel) ?? 0,
          image: image === "noneItem" ? "" : image,
          pos: text(row.pos), pronunciation: text(row.pronunciation),
        });
      }
      if (source === "api") deck.incomplete = deck.cards.length !== rows[id].length;
      if (deck.cards.length || includeEmpty) decks.push(deck);
    }
    return decks;
  }

  // 1行ごとに先頭の区切りだけを解釈する。訳文中のカンマは保持する。
  function parseLines(lines) {
    const entries = [];
    lines.split(/\r?\n/).forEach((line, index) => {
      if (!line.trim()) return;
      const at = line.includes("\t") ? line.indexOf("\t") : line.search(/[,，]/);
      const word = line.slice(0, at).trim();
      const [meaning, ...aliases] = line.slice(at + 1).split(/[|｜]/).map(s => s.trim());
      if (at < 1 || !word || !meaning) throw Error((index + 1) + " 行目の単語と意味を確認してください。");
      entries.push({ word, meaning, aliases });
    });
    if (!entries.length) throw Error("単語と意味を1組以上入力してください。");
    return entries;
  }

  // 1セット内は重複なし。前のセットの直近の単語も候補がある限り避ける。
  function draw(cards, used, recent, mode, rng = Math.random) {
    const remaining = cards.filter(c => !used.has(c.id));
    const blocked = new Set(recent);
    const fresh = remaining.filter(c => !blocked.has(c.id));
    const pool = fresh.length ? fresh : remaining;
    if (mode === "random") return pool[Math.floor(rng() * pool.length)];
    // 元の各レベルの出現比率 64:32:16:8:4:2:1 を、空でない組だけで再配分。
    const groups = Array.from({ length: 7 }, () => []);
    for (const card of pool) groups[card.level].push(card);
    const weights = groups.map((g, i) => g.length ? 2 ** (6 - i) : 0);
    let ticket = rng() * weights.reduce((sum, w) => sum + w, 0);
    for (const [i, group] of groups.entries()) {
      ticket -= weights[i];
      if (group.length && ticket < 0) return group[Math.floor(rng() * group.length)];
    }
    return pool[0];
  }

  async function request(url, options = {}, fetcher = fetch) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetcher(url, { ...options, signal: controller.signal });
      if (!response.ok) throw Error("HTTP " + response.status);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  function flashcardURL(url) {
    const hash = url.indexOf("#");
    const path = hash < 0 ? url : url.slice(0, hash);
    const fragment = hash < 0 ? "" : url.slice(hash);
    if (/[?&]answerType=/.test(path)) return path.replace(/([?&])answerType=[^&]*/, "$1answerType=flashcard") + fragment;
    return path + (path.includes("?") ? "&" : "?") + "answerType=flashcard" + fragment;
  }

  // 同じ単語の送信は形式をまたいで順番に行い、直前のレスポンスの値を使う。
  // 表示中の単語帳や問題番号が切り替わっても、更新対象を変えない。
  function createSubmit(url, fetcher = fetch) {
    const pending = new Map();
    return (card, result, format = "typing") => {
      const previous = pending.get(card.id) || Promise.resolve();
      const job = previous.catch(() => {}).then(async () => {
        const body = JSON.stringify({
          word: card.apiWord ?? card.word, wordsID: card.apiDeck ?? card.deck, result, memorylevel: card.level,
        });
        const endpoint = format === "flashcard" ? flashcardURL(url) : url;
        const response = unwrap(await request(endpoint, { method: "POST", body }, fetcher));
        const level = validLevel(response?.new_memorylevel);
        if (level === null) throw Error("Invalid memory level");
        card.level = level;
      }).finally(() => {
        if (pending.get(card.id) === job) pending.delete(card.id);
      });
      pending.set(card.id, job);
      return job;
    };
  }

  const api = { normalize, searchCards, grade, parseDecks, parseLines, draw, request, createSubmit, validLevel, key, unwrap };
  if (typeof module !== "undefined") module.exports = api;
  else root.Study = api;
})(globalThis);
