(() => {
  "use strict";

  const CONFIG = window.TOD_CONFIG || {};
  const DEFAULT_CSV = "questions.csv";
  const STORE = {
    sheet: "tod.sheetUrl",
    players: "tod.players",
    levels: "tod.levels",
  };
  const LEVEL_NAMES = { 1: "Nhẹ nhàng", 2: "Vừa", 3: "Cay" };
  const TYPE_NAMES = { truth: "Sự thật", dare: "Thử thách" };

  const state = {
    questions: [],
    players: load(STORE.players, []),
    turn: 0,
    levels: new Set(load(STORE.levels, [1, 2])),
    used: new Set(),
    current: null,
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
    card: $("card"),
    cardType: $("cardType"),
    cardLevel: $("cardLevel"),
    cardText: $("cardText"),
    btnReroll: $("btnReroll"),
    btnNext: $("btnNext"),
    status: $("status"),
    settings: $("settings"),
    btnSettings: $("btnSettings"),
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

  function rowsToQuestions(rows) {
    if (!rows.length) return [];
    const header = rows[0].map(norm);
    const find = (re) => header.findIndex((h) => re.test(h));
    let iType = find(/^(loai|type|kieu|phan loai)/);
    let iLevel = find(/^(muc|level|do kho|cap do)/);
    let iText = find(/^(noi dung|content|cau hoi|question|text)/);
    let body = rows.slice(1);
    if (iType < 0 || iText < 0) {
      // Không có header nhận dạng được: mặc định thứ tự loai, muc_do, noi_dung
      iType = 0; iLevel = 1; iText = 2;
      if (parseType(rows[0][0])) body = rows;
    }
    const out = [];
    body.forEach((r, idx) => {
      const type = parseType(r[iType]);
      const text = (r[iText] || "").trim();
      if (!type || !text) return;
      out.push({ id: idx, type, level: iLevel >= 0 ? parseLevel(r[iLevel]) : 1, text });
    });
    return out;
  }

  // ---------- Google Sheet URL ----------

  function toCsvUrl(url) {
    url = (url || "").trim();
    if (!url) return "";
    const gidMatch = url.match(/[#&?]gid=(\d+)/);
    const gid = gidMatch ? gidMatch[1] : null;

    const published = url.match(/\/spreadsheets\/d\/e\/([\w-]+)/);
    if (published) {
      return `https://docs.google.com/spreadsheets/d/e/${published[1]}/pub?output=csv${gid ? `&gid=${gid}` : ""}`;
    }
    const normal = url.match(/\/spreadsheets\/d\/([\w-]+)/);
    if (normal) {
      return `https://docs.google.com/spreadsheets/d/${normal[1]}/gviz/tq?tqx=out:csv${gid ? `&gid=${gid}` : ""}`;
    }
    return url;
  }

  async function fetchQuestions(url) {
    const sep = url.includes("?") ? "&" : "?";
    const res = await fetch(`${url}${sep}_=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (/^\s*<(!doctype|html)/i.test(text)) throw new Error("Sheet chưa được chia sẻ công khai");
    const qs = rowsToQuestions(parseCSV(text));
    if (!qs.length) throw new Error("Không tìm thấy câu hỏi hợp lệ");
    return qs;
  }

  function sheetUrl() {
    const saved = load(STORE.sheet, null);
    return saved !== null ? saved : (CONFIG.sheetUrl || "");
  }

  async function loadQuestions() {
    el.status.textContent = "Đang tải câu hỏi…";
    setChoicesEnabled(false);
    const src = sheetUrl();
    let source = "bộ câu hỏi mặc định";
    try {
      if (src) {
        try {
          state.questions = await fetchQuestions(toCsvUrl(src));
          source = "Google Sheet";
        } catch (err) {
          toast(`Không đọc được Google Sheet (${err.message}). Dùng bộ mặc định.`, 4500);
          state.questions = await fetchQuestions(DEFAULT_CSV);
        }
      } else {
        state.questions = await fetchQuestions(DEFAULT_CSV);
      }
      state.used.clear();
      updateStatus(source);
    } catch (err) {
      state.questions = [];
      el.status.textContent = `Lỗi tải câu hỏi: ${err.message}`;
    }
    setChoicesEnabled(true);
  }

  function updateStatus(source) {
    const t = state.questions.filter((q) => q.type === "truth").length;
    const d = state.questions.length - t;
    el.status.textContent = `${t} câu Sự thật · ${d} câu Thử thách · nguồn: ${source}`;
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
  }

  function pickQuestion(type) {
    const pool = state.questions.filter((q) => q.type === type && state.levels.has(q.level));
    if (!pool.length) return null;
    let fresh = pool.filter((q) => !state.used.has(key(q)));
    if (!fresh.length) {
      pool.forEach((q) => state.used.delete(key(q)));
      fresh = pool.filter((q) => !state.current || key(q) !== key(state.current));
      if (!fresh.length) fresh = pool;
      toast(`Đã dùng hết câu ${TYPE_NAMES[type].toLowerCase()}, bắt đầu vòng mới`);
    }
    const q = fresh[Math.floor(Math.random() * fresh.length)];
    state.used.add(key(q));
    return q;
  }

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

  function showQuestion(type) {
    if (!state.levels.size) {
      toast("Hãy chọn ít nhất một mức độ");
      return;
    }
    const q = pickQuestion(type);
    if (!q) {
      toast(`Không có câu ${TYPE_NAMES[type].toLowerCase()} nào ở mức độ đã chọn`);
      return;
    }
    state.current = q;
    el.card.classList.toggle("dare", type === "dare");
    el.cardType.textContent = TYPE_NAMES[type];
    el.cardLevel.textContent = LEVEL_NAMES[q.level];
    el.cardText.innerHTML = fillPlaceholders(q.text);
    el.card.classList.remove("hidden");
    // restart animation
    el.card.style.animation = "none";
    void el.card.offsetWidth;
    el.card.style.animation = "";
    el.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function hideCard() {
    el.card.classList.add("hidden");
    state.current = null;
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
    });
  });

  el.btnTruth.addEventListener("click", () => showQuestion("truth"));
  el.btnDare.addEventListener("click", () => showQuestion("dare"));
  el.btnReroll.addEventListener("click", () => state.current && showQuestion(state.current.type));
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

  renderPlayers();
  loadQuestions();
})();
