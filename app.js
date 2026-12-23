(() => {
  "use strict";

  const CONFIG = window.TOD_CONFIG || {};
  const DEFAULT_CSV = "questions.csv";
  const STORE = {
    sheet: "tod.sheetUrl",
    players: "tod.players",
    levels: "tod.levels",
    sound: "tod.sound",
    installDismissed: "tod.installDismissed",
    mode: "tod.mode",
  };
  const LEVEL_NAMES = { 1: "Nhẹ nhàng", 2: "Vừa", 3: "Cay" };
  const TYPE_NAMES = { truth: "Sự thật", dare: "Thử thách", drink: "Drinking" };
  const PENALTY = (() => {
    const p = Object.assign({ 1: 1, 2: 2, 3: 3 }, CONFIG.drinkPenalty || {});
    [1, 2, 3].forEach((l) => {
      const n = Math.round(Number(p[l]));
      p[l] = Number.isFinite(n) && n > 0 ? Math.min(n, 9) : 1;
    });
    return p;
  })();
  const MAX_CUPS = 10;
  const glasses = (n) => "🥃".repeat(n <= 3 ? n : 1);
  // Số ly ghi riêng cho từng câu (cột so_ly), để trống thì theo mức độ. 0 = không phạt.
  const cupsOf = (q) => (q.cups === null ? PENALTY[q.level] : q.cups);
  const penaltyText = (q) => `${q.type === "truth" ? "Không trả lời" : "Không làm"}: uống ${cupsOf(q)} ly`;
  const WEIGHTS = (() => {
    const w = Object.assign({ 1: 60, 2: 30, 3: 10 }, CONFIG.rarityWeights || {});
    [1, 2, 3].forEach((l) => { w[l] = Math.max(0, Number(w[l]) || 0); });
    return w;
  })();
  const REEL_TILES = 56;
  const REEL_WIN = 48;
  const REDUCED_MOTION = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const state = {
    questions: [],
    players: load(STORE.players, []),
    turn: 0,
    levels: new Set(load(STORE.levels, [1, 2, 3])),
    used: new Set(),
    current: null,
    spinning: false,
    sound: load(STORE.sound, true),
    mode: load(STORE.mode, "tod") === "drink" ? "drink" : "tod",
    source: "",
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    playerForm: $("playerForm"),
    playerInput: $("playerInput"),
    playerList: $("playerList"),
    playerCount: $("playerCount"),
    levels: $("levels"),
    currentPlayer: $("currentPlayer"),
    btnRandomPlayer: $("btnRandomPlayer"),
    btnTruth: $("btnTruth"),
    btnDare: $("btnDare"),
    btnDrink: $("btnDrink"),
    modes: $("modes"),
    cardPenalty: $("cardPenalty"),
    deckTable: $("deckTable"),
    deck: $("deck"),
    dealt: $("dealt"),
    dealtFront: $("dealtFront"),
    deckHint: $("deckHint"),
    deckActions: $("deckActions"),
    deckStage: $("deckStage"),
    btnRedeal: $("btnRedeal"),
    btnNextDrink: $("btnNextDrink"),
    card: $("card"),
    cardType: $("cardType"),
    cardLevel: $("cardLevel"),
    cardText: $("cardText"),
    btnReroll: $("btnReroll"),
    btnNext: $("btnNext"),
    status: $("status"),
    settings: $("settings"),
    btnSettings: $("btnSettings"),
    btnSound: $("btnSound"),
    reel: $("reel"),
    reelWindow: $("reelWindow"),
    reelStrip: $("reelStrip"),
    opener: $("opener"),
    openerBox: $("openerBox"),
    openerHint: $("openerHint"),
    installBar: $("installBar"),
    installText: $("installText"),
    btnInstall: $("btnInstall"),
    btnInstallClose: $("btnInstallClose"),
    sheetInput: $("sheetInput"),
    btnSaveSheet: $("btnSaveSheet"),
    btnResetSheet: $("btnResetSheet"),
    btnResetUsed: $("btnResetUsed"),
    toast: $("toast"),
  };

  function load(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  }

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
  }

  let toastTimer;
  function toast(msg, ms = 2600) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), ms);
  }

  // ---------- CSV ----------

  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    text = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((f) => f.trim() !== ""));
  }

  function norm(s) {
    return String(s || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d").replace(/Đ/g, "D")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function parseType(v) {
    const n = norm(v);
    if (!n) return null;
    if (/uong|drink|nhau|ruou|bia/.test(n)) return "drink";
    if (/dare|thach|^tt$|^d$/.test(n)) return "dare";
    if (/truth|that|^st$|^t$/.test(n)) return "truth";
    return null;
  }

  function parseLevel(v) {
    const n = norm(v);
    if (/^[123]$/.test(n)) return Number(n);
    if (/cay|hot|spicy|kho|nang/.test(n)) return 3;
    if (/vua|medium|trung/.test(n)) return 2;
    return 1;
  }

  function parseCups(v) {
    const m = String(v || "").match(/\d+/);
    return m ? Math.min(Number(m[0]), MAX_CUPS) : null;
  }

  // defaultType: dùng cho tab không có cột loai (tab Drinking).
  function rowsToQuestions(rows, defaultType = null) {
    if (!rows.length) return [];
    const header = rows[0].map(norm);
    const find = (re) => header.findIndex((h) => re.test(h));
    let iType = find(/^(loai|type|kieu|phan loai)/);
    let iLevel = find(/^(muc|level|do kho|cap do)/);
    let iText = find(/^(noi dung|content|cau hoi|question|text)/);
    let iCups = find(/^(so ly|so coc|ly|coc|phat|cups?)( |$)/);
    let body = rows.slice(1);
    if (defaultType) {
      // Google trả về tab đầu tiên khi không có tab đúng tên, nên có cột loai nghĩa là nhầm tab.
      if (iType >= 0 || iText < 0) return [];
    } else if (iType < 0 || iText < 0) {
      // Không có header nhận dạng được: mặc định thứ tự loai, muc_do, noi_dung, so_ly
      iType = 0; iLevel = 1; iText = 2; iCups = 3;
      if (parseType(rows[0][0])) body = rows;
    }
    const out = [];
    body.forEach((r, idx) => {
      const type = defaultType || parseType(r[iType]);
      const text = (r[iText] || "").trim();
      if (!type || !text) return;
      out.push({ id: idx, type, level: iLevel >= 0 ? parseLevel(r[iLevel]) : 1, text, cups: iCups >= 0 ? parseCups(r[iCups]) : null });
    });
    return out;
  }

  // ---------- Google Sheet URL ----------

  const SHEET_TABS = [
    { name: "ToD", type: null },
    { name: "Drinking", type: "drink" },
  ];

  // Trả về danh sách nguồn CSV cần tải. Link Google Sheet thường: đọc theo tên tab.
  function toSources(url) {
    url = (url || "").trim();
    const published = url.match(/\/spreadsheets\/d\/e\/([\w-]+)/);
    if (published) {
      // Link "Xuất bản lên web" không hỗ trợ chọn tab theo tên, chỉ đọc được một tab.
      const gid = url.match(/[#&?]gid=(\d+)/);
      return [{ url: `https://docs.google.com/spreadsheets/d/e/${published[1]}/pub?output=csv${gid ? `&gid=${gid[1]}` : ""}`, type: null }];
    }
    const normal = url.match(/\/spreadsheets\/d\/([\w-]+)/);
    if (normal) {
      return SHEET_TABS.map((t) => ({
        url: `https://docs.google.com/spreadsheets/d/${normal[1]}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(t.name)}`,
        type: t.type,
      }));
    }
    return [{ url, type: null }];
  }

  async function fetchQuestions(url, defaultType = null) {
    const sep = url.includes("?") ? "&" : "?";
    const res = await fetch(`${url}${sep}_=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (/^\s*<(!doctype|html)/i.test(text)) throw new Error("Sheet chưa được chia sẻ công khai");
    const qs = rowsToQuestions(parseCSV(text), defaultType);
    if (!qs.length) throw new Error("Không tìm thấy câu hỏi hợp lệ");
    return qs;
  }

  async function fetchSheet(url) {
    const results = await Promise.allSettled(toSources(url).map((s) => fetchQuestions(s.url, s.type)));
    const seen = new Set();
    const qs = results
      .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      .filter((q) => {
        const key = `${q.type}|${q.text}`;
        return !seen.has(key) && seen.add(key);
      });
    if (!qs.length) throw results[0].reason;
    return qs;
  }

  const isDrink = (q) => q.type === "drink";

  function sheetUrl() {
    const saved = load(STORE.sheet, null);
    return saved !== null ? saved : (CONFIG.sheetUrl || "");
  }

  async function loadQuestions() {
    el.status.textContent = "Đang tải câu hỏi…";
    setChoicesEnabled(false);
    const src = sheetUrl();
    const DEFAULT_NAME = "bộ câu hỏi mặc định";
    let source = { tod: DEFAULT_NAME, drink: DEFAULT_NAME };
    try {
      if (src) {
        try {
          const qs = await fetchSheet(src);
          const hasDrink = qs.some(isDrink);
          const hasTod = qs.some((q) => !isDrink(q));
          source = { tod: hasTod ? "Google Sheet" : DEFAULT_NAME, drink: hasDrink ? "Google Sheet" : DEFAULT_NAME };
          if (!hasDrink || !hasTod) {
            // Thiếu một tab thì chế độ đó dùng bộ mặc định, chế độ kia vẫn lấy từ sheet.
            const fallback = await fetchQuestions(DEFAULT_CSV);
            qs.push(...fallback.filter((q) => (isDrink(q) ? !hasDrink : !hasTod)));
            toast(`Sheet không có câu ở tab ${hasDrink ? "ToD" : "Drinking"}. Chế độ đó dùng bộ mặc định.`, 4500);
          }
          state.questions = qs;
        } catch (err) {
          toast(`Không đọc được Google Sheet (${err.message}). Dùng bộ mặc định.`, 4500);
          state.questions = await fetchQuestions(DEFAULT_CSV);
        }
      } else {
        state.questions = await fetchQuestions(DEFAULT_CSV);
      }
      state.used.clear();
      state.source = source;
      updateStatus();
    } catch (err) {
      state.questions = [];
      el.status.textContent = `Lỗi tải câu hỏi: ${err.message}`;
    }
    setChoicesEnabled(true);
  }

  function updateStatus() {
    if (!state.source) return;
    const count = (type) => state.questions.filter((q) => q.type === type).length;
    el.status.textContent = state.mode === "drink"
      ? `${count("drink")} câu Drinking · nguồn: ${state.source.drink}`
      : `${count("truth")} câu Sự thật · ${count("dare")} câu Thử thách · nguồn: ${state.source.tod}`;
  }

  function setMode(mode) {
    state.mode = mode === "drink" ? "drink" : "tod";
    save(STORE.mode, state.mode);
    document.body.classList.toggle("mode-drink", state.mode === "drink");
    el.modes.querySelectorAll("button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode));
    });
    hideCard();
    updateStatus();
  }

  // ---------- Players ----------

  function renderPlayers() {
    el.playerList.innerHTML = "";
    state.players.forEach((name, i) => {
      const li = document.createElement("li");
      if (i === state.turn) li.classList.add("active");
      const span = document.createElement("span");
      span.textContent = name;
      span.style.cursor = "pointer";
      span.title = "Chọn lượt cho người này";
      span.addEventListener("click", () => { state.turn = i; renderTurn(); });
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "×";
      del.setAttribute("aria-label", `Xoá ${name}`);
      del.addEventListener("click", () => removePlayer(i));
      li.append(span, del);
      el.playerList.append(li);
    });
    el.playerCount.textContent = state.players.length ? `${state.players.length} người` : "Chưa có ai";
    renderTurn(false);
  }

  function renderTurn(rerenderList = true) {
    if (state.turn >= state.players.length) state.turn = 0;
    el.currentPlayer.textContent = currentName();
    el.btnRandomPlayer.style.visibility = state.players.length > 1 ? "visible" : "hidden";
    if (rerenderList) renderPlayers();
  }

  function currentName() {
    return state.players[state.turn] || "Mọi người";
  }

  function addPlayer(name) {
    name = name.trim().replace(/\s+/g, " ");
    if (!name) return;
    if (state.players.some((p) => p.toLowerCase() === name.toLowerCase())) {
      toast("Tên này đã có trong danh sách");
      return;
    }
    state.players.push(name);
    save(STORE.players, state.players);
    renderPlayers();
  }

  function removePlayer(i) {
    state.players.splice(i, 1);
    if (state.turn > i) state.turn--;
    save(STORE.players, state.players);
    renderPlayers();
  }

  function nextPlayer() {
    if (state.players.length) state.turn = (state.turn + 1) % state.players.length;
    hideCard();
    renderTurn();
  }

  function randomPlayer() {
    const n = state.players.length;
    if (n < 2) return;
    let next;
    do { next = Math.floor(Math.random() * n); } while (next === state.turn);
    state.turn = next;
    hideCard();
    renderTurn();
  }

  // ---------- Game ----------

  function setChoicesEnabled(on) {
    el.btnTruth.disabled = !on;
    el.btnDare.disabled = !on;
    el.btnReroll.disabled = !on;
    el.btnNext.disabled = !on;
    el.btnRandomPlayer.disabled = !on;
    el.btnDrink.disabled = !on;
    el.btnRedeal.disabled = !on;
    el.btnNextDrink.disabled = !on;
    el.deck.classList.toggle("busy", !on);
    el.modes.querySelectorAll("button").forEach((b) => { b.disabled = !on; });
  }

  function availableLevels(type) {
    return [1, 2, 3].filter((l) => state.levels.has(l) && state.questions.some((q) => q.type === type && q.level === l));
  }

  function weightedLevel(levels) {
    if (!levels.length) return null;
    const total = levels.reduce((s, l) => s + WEIGHTS[l], 0);
    if (total <= 0) return levels[Math.floor(Math.random() * levels.length)];
    let r = Math.random() * total;
    for (const l of levels) {
      r -= WEIGHTS[l];
      if (r < 0) return l;
    }
    return levels[levels.length - 1];
  }

  function renderOdds() {
    const on = [1, 2, 3].filter((l) => state.levels.has(l));
    const total = on.reduce((s, l) => s + WEIGHTS[l], 0);
    el.levels.querySelectorAll("[data-odds]").forEach((node) => {
      const l = Number(node.dataset.odds);
      if (!state.levels.has(l)) { node.textContent = ""; return; }
      const pct = total > 0 ? (WEIGHTS[l] / total) * 100 : 100 / on.length;
      node.textContent = `${pct < 10 && pct % 1 ? pct.toFixed(1) : Math.round(pct)}%`;
    });
  }

  function pickQuestion(type, level) {
    const pool = state.questions.filter((q) => q.type === type && q.level === level);
    if (!pool.length) return null;
    let fresh = pool.filter((q) => !state.used.has(key(q)));
    if (!fresh.length) {
      pool.forEach((q) => state.used.delete(key(q)));
      fresh = pool.filter((q) => !state.current || key(q) !== key(state.current));
      if (!fresh.length) fresh = pool;
      toast(`Đã dùng hết câu ${TYPE_NAMES[type].toLowerCase()} mức ${LEVEL_NAMES[level].toLowerCase()}, xáo lại`);
    }
    const q = fresh[Math.floor(Math.random() * fresh.length)];
    state.used.add(key(q));
    return q;
  }

  const CRATE_SVG = `<svg class="crate" viewBox="0 0 64 64" aria-hidden="true">
    <g class="crate-body">
      <rect x="10" y="27" width="44" height="31" rx="4" fill="currentColor"/>
      <path d="M10 44h44v10a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#000" opacity=".2"/>
      <rect x="28.5" y="27" width="7" height="31" fill="#fff" opacity=".28"/>
      <text x="32" y="49" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" opacity=".9">?</text>
    </g>
    <g class="crate-lid">
      <rect x="7" y="17" width="50" height="12" rx="3" fill="currentColor"/>
      <rect x="7" y="17" width="50" height="12" rx="3" fill="#fff" opacity=".18"/>
      <rect x="28.5" y="17" width="7" height="12" fill="#fff" opacity=".38"/>
      <path d="M32 17c-4-8-13-9-13-3 0 4 8 4 13 3zM32 17c4-8 13-9 13-3 0 4-8 4-13 3z" fill="currentColor" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>
    </g>
  </svg>`;

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function key(q) {
    return `${q.type}|${q.text}`;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function fillPlaceholders(text) {
    const me = currentName();
    const others = state.players.filter((_, i) => i !== state.turn);
    const pickOther = () => others.length ? others[Math.floor(Math.random() * others.length)] : "một người trong nhóm";
    let html = escapeHtml(text);
    html = html.replace(/\{\s*ten\s*\}/gi, () => `<b>${escapeHtml(me)}</b>`);
    html = html.replace(/\{\s*nguoi_khac\s*\}/gi, () => `<b>${escapeHtml(pickOther())}</b>`);
    return html;
  }

  function makeTile(level) {
    const tile = document.createElement("div");
    tile.className = `tile r${level}`;
    tile.innerHTML = `<div class="tile-box">${CRATE_SVG}</div><div class="tile-foot">${LEVEL_NAMES[level]}</div>`;
    return tile;
  }

  let cancelOpen = null;

  function openBox(q) {
    const o = el.opener;
    o.className = `opener r${q.level}`;
    el.openerBox.innerHTML = CRATE_SVG;
    el.openerHint.textContent = "Chạm để mở hộp";
    o.scrollIntoView({ behavior: "smooth", block: "nearest" });
    o.focus({ preventScroll: true });
    return new Promise((resolve) => {
      const detach = () => {
        o.removeEventListener("click", go);
        o.removeEventListener("keydown", onKey);
        cancelOpen = null;
      };
      cancelOpen = () => { detach(); resolve(false); };
      const go = async () => {
        detach();
        audio.unlock();
        el.openerHint.textContent = "";
        o.classList.add("shaking");
        const shakeMs = REDUCED_MOTION ? 150 : q.level === 3 ? 1200 : q.level === 2 ? 900 : 650;
        const rattle = setInterval(() => audio.rattle(), 90);
        await wait(shakeMs);
        clearInterval(rattle);
        o.classList.remove("shaking");
        o.classList.add("open");
        audio.win(q.level);
        if (navigator.vibrate) navigator.vibrate(q.level === 3 ? [40, 60, 90] : 30);
        await wait(REDUCED_MOTION ? 100 : 700);
        resolve(true);
      };
      const onKey = (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      };
      o.addEventListener("click", go);
      o.addEventListener("keydown", onKey);
    });
  }

  function stripX() {
    const t = getComputedStyle(el.reelStrip).transform;
    return t && t !== "none" ? new DOMMatrixReadOnly(t).m41 : 0;
  }

  async function spin(type) {
    if (state.spinning) return;
    if (!state.levels.size) {
      toast("Hãy chọn ít nhất một mức độ");
      return;
    }
    const levels = availableLevels(type);
    if (!levels.length) {
      toast(`Không có câu ${TYPE_NAMES[type].toLowerCase()} nào ở mức độ đã chọn`);
      return;
    }
    const winner = pickQuestion(type, weightedLevel(levels));

    state.spinning = true;
    setChoicesEnabled(false);
    el.card.classList.add("hidden");
    el.opener.classList.add("hidden");
    audio.unlock();

    const strip = el.reelStrip;
    strip.innerHTML = "";
    strip.style.transition = "none";
    strip.style.transform = "translate3d(0,0,0)";
    for (let i = 0; i < REEL_TILES; i++) {
      strip.append(makeTile(i === REEL_WIN ? winner.level : weightedLevel(levels)));
    }
    el.reel.classList.remove("hidden", "done");
    el.reel.classList.toggle("dare", type === "dare");
    el.reel.scrollIntoView({ behavior: "smooth", block: "nearest" });

    const tiles = strip.children;
    const tileW = tiles[0].offsetWidth;
    const step = tiles[1].offsetLeft - tiles[0].offsetLeft;
    const viewW = el.reelWindow.clientWidth;
    const jitter = (Math.random() * 2 - 1) * tileW * 0.38;
    const target = -(REEL_WIN * step + tileW / 2 - viewW / 2 + jitter);
    const duration = REDUCED_MOTION ? 900 : 5200 + Math.random() * 900;

    void strip.offsetWidth;
    strip.style.transition = `transform ${duration}ms cubic-bezier(.1,.68,.12,1)`;
    strip.style.transform = `translate3d(${target}px,0,0)`;

    let lastIndex = -1;
    let ticking = true;
    const center = viewW / 2;
    const tick = () => {
      if (!ticking) return;
      const idx = Math.floor((center - stripX()) / step);
      if (idx !== lastIndex) {
        if (lastIndex !== -1) audio.tick();
        lastIndex = idx;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    const skip = () => {
      const x = stripX();
      strip.style.transition = "none";
      strip.style.transform = `translate3d(${x}px,0,0)`;
      void strip.offsetWidth;
      strip.style.transition = "transform 450ms cubic-bezier(.2,.8,.3,1)";
      strip.style.transform = `translate3d(${target}px,0,0)`;
    };
    el.reel.addEventListener("click", skip, { once: true });

    await new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        strip.removeEventListener("transitionend", onEnd);
        resolve();
      };
      const onEnd = (e) => { if (e.target === strip && e.propertyName === "transform") finish(); };
      strip.addEventListener("transitionend", onEnd);
      setTimeout(finish, duration + 600);
    });

    ticking = false;
    el.reel.removeEventListener("click", skip);
    tiles[REEL_WIN].classList.add("win");
    el.reel.classList.add("done");
    audio.land();

    const opened = await openBox(winner);
    el.opener.classList.add("hidden");
    if (opened) showCard(winner);
    state.spinning = false;
    setChoicesEnabled(true);
  }

  function showCard(q) {
    state.current = q;
    el.card.className = `card r${q.level} ${q.type}`;
    el.cardType.textContent = TYPE_NAMES[q.type];
    el.cardLevel.textContent = LEVEL_NAMES[q.level];
    el.cardText.innerHTML = fillPlaceholders(q.text);
    el.cardPenalty.textContent = cupsOf(q) ? `${glasses(cupsOf(q))} ${penaltyText(q)}` : "";
    el.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------- Deck (Drinking) ----------

  const ART = window.CAT_ART;
  const DECK_SIZE = 7;
  let deckReady = false;

  function buildDeck() {
    if (deckReady || !ART) return;
    document.documentElement.style.setProperty(
      "--card-back", `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(ART.back)}")`
    );
    for (let i = 0; i < DECK_SIZE; i++) {
      const c = document.createElement("div");
      c.className = "pcard deck-card";
      c.style.setProperty("--i", i);
      el.deck.append(c);
    }
    deckReady = true;
  }

  function renderFront(q) {
    const text = fillPlaceholders(q.text);
    el.dealtFront.className = `pcard-face pcard-front r${q.level}`;
    el.dealtFront.innerHTML = `
      <div class="pc-corner tl"><b>${q.level}</b><span>🐾</span></div>
      <div class="pc-art">${ART ? ART.front[q.level] : ""}</div>
      <div class="pc-title">${ART ? ART.names[q.level] : LEVEL_NAMES[q.level]}</div>
      <p class="pc-text${q.text.length > 95 ? " long" : ""}"><span>${text}</span></p>
      ${cupsOf(q) ? `<div class="pc-penalty"><span class="pc-glasses">${glasses(cupsOf(q))}</span>${penaltyText(q)}</div>` : ""}
      <div class="pc-corner br"><b>${q.level}</b><span>🐾</span></div>`;
  }

  const stackTransform = (i) => `translate(${-i}px, ${-i * 1.5}px)`;

  async function shuffleAnim() {
    const cards = [...el.deck.children];
    if (REDUCED_MOTION || !cards[0]?.animate) {
      await wait(250);
      return;
    }
    const n = cards.length;
    const w = el.deckTable.clientWidth;
    const R = w * 0.27;
    const Ry = R * 0.42;
    const duration = 2200;
    const turns = 1.5;
    const steps = 12;

    const whoosh = setInterval(() => audio.whoosh(), 260);
    const anims = cards.map((card, i) => {
      const base = (i / n) * Math.PI * 2;
      const frames = [
        { transform: stackTransform(i), offset: 0 },
        { transform: `translate(0, 14px) scale(.92, .82)`, offset: 0.07 },
        { transform: `translate(0, -36px) rotate(${(i - n / 2) * 6}deg) scale(.86)`, offset: 0.14 },
      ];
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const a = base + t * turns * Math.PI * 2;
        const deg = (a * 180) / Math.PI + 90;
        frames.push({
          transform: `translate(${Math.cos(a) * R}px, ${Math.sin(a) * Ry - 6}px) rotate(${deg}deg) scale(.72)`,
          offset: 0.2 + t * 0.55,
        });
      }
      frames.push({ transform: `translate(${(i % 2 ? 1 : -1) * 22}px, -54px) rotate(${(i % 2 ? 1 : -1) * 16}deg) scale(.8)`, offset: 0.86 });
      frames.push({ transform: stackTransform(i), offset: 1 });
      return card.animate(frames, { duration, delay: i * 35, easing: "ease-in-out" });
    });

    setTimeout(() => {
      clearInterval(whoosh);
      cards.forEach((_, i) => setTimeout(() => audio.riffle(), i * 45));
    }, duration * 0.82);

    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
    clearInterval(whoosh);
    el.deck.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.06, .92)" }, { transform: "scale(.97, 1.04)" }, { transform: "scale(1)" }],
      { duration: 320, easing: "ease-out" }
    );
    await wait(260);
  }

  function waitTap(target) {
    return new Promise((resolve) => {
      const detach = () => {
        target.removeEventListener("click", go);
        target.removeEventListener("keydown", onKey);
        cancelOpen = null;
      };
      const go = () => { detach(); resolve(true); };
      const onKey = (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
      };
      cancelOpen = () => { detach(); resolve(false); };
      target.addEventListener("click", go);
      target.addEventListener("keydown", onKey);
    });
  }

  function resetDeck() {
    el.deckTable.className = "deck-table";
    el.dealt.classList.add("hidden");
    el.dealt.classList.remove("flipped", "dealing");
    el.deckActions.classList.add("hidden");
    el.deckHint.textContent = "Chạm vào bộ bài hoặc bấm Rút bài";
  }

  async function drawCard() {
    if (state.spinning) return;
    if (!state.levels.size) {
      toast("Hãy chọn ít nhất một mức độ");
      return;
    }
    const levels = availableLevels("drink");
    if (!levels.length) {
      toast("Không có thử thách Drinking nào ở mức độ đã chọn");
      return;
    }
    buildDeck();
    const q = pickQuestion("drink", weightedLevel(levels));
    state.spinning = true;
    setChoicesEnabled(false);
    audio.unlock();
    resetDeck();
    el.deckStage.scrollIntoView({ behavior: "smooth", block: "nearest" });

    el.deckHint.textContent = "Đang tráo bài…";
    await shuffleAnim();

    renderFront(q);
    el.deckTable.classList.add("dealt-out", `r${q.level}`);
    el.dealt.classList.remove("hidden");
    el.dealt.classList.add("dealing");
    audio.whoosh();
    setTimeout(() => audio.land(), REDUCED_MOTION ? 0 : 560);
    await wait(REDUCED_MOTION ? 50 : 820);
    el.dealt.classList.remove("dealing");

    el.deckHint.textContent = "Chạm vào lá bài để lật";
    el.dealt.focus({ preventScroll: true });
    const flipped = await waitTap(el.dealt);
    if (flipped) {
      el.dealt.classList.add("flipped");
      el.deckTable.classList.add("revealed");
      audio.win(q.level);
      if (navigator.vibrate) navigator.vibrate(q.level === 3 ? [40, 60, 90] : 30);
      await wait(REDUCED_MOTION ? 50 : 700);
      state.current = q;
      el.deckHint.textContent = "";
      el.deckActions.classList.remove("hidden");
      el.deckActions.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    state.spinning = false;
    setChoicesEnabled(true);
  }

  function hideCard() {
    if (cancelOpen) cancelOpen();
    resetDeck();
    el.card.classList.add("hidden");
    el.reel.classList.add("hidden");
    el.opener.classList.add("hidden");
    state.current = null;
  }

  // ---------- Sound ----------

  const audio = (() => {
    let ctx = null;
    let lastTick = 0;
    function unlock() {
      if (!state.sound) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
      } catch { ctx = null; }
    }
    function blip(freq, at, len, vol, wave = "square") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + len + 0.02);
    }
    function tick() {
      if (!state.sound || !ctx) return;
      const now = ctx.currentTime;
      if (now - lastTick < 0.03) return;
      lastTick = now;
      blip(1500, now, 0.03, 0.035);
    }
    function win(level) {
      if (!state.sound || !ctx) return;
      const now = ctx.currentTime;
      const notes = { 1: [523, 659], 2: [523, 659, 784], 3: [523, 659, 784, 1047, 1319] }[level];
      notes.forEach((f, i) => blip(f, now + i * 0.09, 0.28, 0.07, "triangle"));
    }
    function land() {
      if (!state.sound || !ctx) return;
      const now = ctx.currentTime;
      blip(160, now, 0.18, 0.12, "sine");
      blip(320, now, 0.08, 0.05, "triangle");
    }
    function whoosh() {
      if (!state.sound || !ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.025, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }
    function riffle() {
      if (!state.sound || !ctx) return;
      blip(2400 + Math.random() * 1600, ctx.currentTime, 0.018, 0.025, "square");
    }
    function rattle() {
      if (!state.sound || !ctx) return;
      blip(220 + Math.random() * 180, ctx.currentTime, 0.05, 0.05, "square");
    }
    return { unlock, tick, win, land, rattle, riffle, whoosh };
  })();

  function renderSound() {
    el.btnSound.textContent = state.sound ? "🔊" : "🔇";
    el.btnSound.setAttribute("aria-pressed", String(state.sound));
  }

  // ---------- Events ----------

  el.playerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addPlayer(el.playerInput.value);
    el.playerInput.value = "";
    el.playerInput.focus();
  });

  el.levels.querySelectorAll("input").forEach((cb) => {
    cb.checked = state.levels.has(Number(cb.value));
    cb.addEventListener("change", () => {
      const v = Number(cb.value);
      if (cb.checked) state.levels.add(v); else state.levels.delete(v);
      save(STORE.levels, [...state.levels]);
      renderOdds();
    });
  });

  el.btnTruth.addEventListener("click", () => spin("truth"));
  el.btnDare.addEventListener("click", () => spin("dare"));
  el.btnDrink.addEventListener("click", drawCard);
  el.btnRedeal.addEventListener("click", drawCard);
  el.btnNextDrink.addEventListener("click", nextPlayer);
  el.deck.addEventListener("click", drawCard);
  el.deck.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); drawCard(); }
  });
  el.modes.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => { if (b.dataset.mode !== state.mode) setMode(b.dataset.mode); });
  });
  el.btnReroll.addEventListener("click", () => state.current && spin(state.current.type));
  el.btnSound.addEventListener("click", () => {
    state.sound = !state.sound;
    save(STORE.sound, state.sound);
    renderSound();
    if (state.sound) audio.unlock();
  });
  el.btnNext.addEventListener("click", nextPlayer);
  el.btnRandomPlayer.addEventListener("click", randomPlayer);

  el.btnSettings.addEventListener("click", () => {
    el.sheetInput.value = sheetUrl();
    el.settings.showModal();
  });

  el.btnSaveSheet.addEventListener("click", async () => {
    save(STORE.sheet, el.sheetInput.value.trim());
    el.settings.close();
    hideCard();
    await loadQuestions();
  });

  el.btnResetSheet.addEventListener("click", async () => {
    try { localStorage.removeItem(STORE.sheet); } catch { /* ignore */ }
    el.sheetInput.value = CONFIG.sheetUrl || "";
    el.settings.close();
    hideCard();
    await loadQuestions();
  });

  el.btnResetUsed.addEventListener("click", () => {
    state.used.clear();
    toast("Đã xáo lại toàn bộ câu hỏi");
  });

  // ---------- Mobile app (PWA) ----------

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  const isStandalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let installEvent = null;

  function showInstallBar(text, canInstall) {
    if (isStandalone || load(STORE.installDismissed, false)) return;
    el.installText.textContent = text;
    el.btnInstall.hidden = !canInstall;
    el.installBar.classList.remove("hidden");
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e;
    showInstallBar("Cài lên màn hình chính để chơi như app, kể cả khi không có mạng.", true);
  });
  window.addEventListener("appinstalled", () => el.installBar.classList.add("hidden"));
  if (isIOS) showInstallBar("Chơi như app: bấm nút Chia sẻ ⎋ ở thanh dưới rồi chọn “Thêm vào MH chính”.", false);

  el.btnInstall.addEventListener("click", async () => {
    if (!installEvent) return;
    installEvent.prompt();
    try { await installEvent.userChoice; } catch { /* ignore */ }
    installEvent = null;
    el.installBar.classList.add("hidden");
  });
  el.btnInstallClose.addEventListener("click", () => {
    save(STORE.installDismissed, true);
    el.installBar.classList.add("hidden");
  });

  let wakeLock = null;
  async function keepAwake() {
    if (!("wakeLock" in navigator) || wakeLock || document.visibilityState !== "visible") return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } catch { wakeLock = null; }
  }
  document.addEventListener("click", keepAwake);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });

  renderPlayers();
  renderOdds();
  renderSound();
  buildDeck();
  setMode(state.mode);
  loadQuestions();
})();
