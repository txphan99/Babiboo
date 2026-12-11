(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LEVEL_ORDER = ["ok", "limit", "avoid", "never"];
  const LEVEL_ICON = { ok: "✅", limit: "⚠️", avoid: "🚫", never: "⛔" };
  const KEY = "babiboo:v1";
  const DAY = 86400000;
  const FULL_TERM = 280;
  /* Thông tin mẹ cố định */
  const MOM = { name: "Bùi Mỹ Hạnh", short: "Hạnh", dob: Date.UTC(1999, 9, 10) };
  const standalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;

  /* ---------------- Lưu trữ ---------------- */
  function blank() { return { profile: {}, visits: [], done: {}, supp: {}, taken: {}, nutri: { flags: [] }, mine: [] }; }
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  function extras(s) {
    const n = obj(s.nutri);
    const str = (x) => (x == null ? "" : String(x));
    const mine = (Array.isArray(s.mine) ? s.mine : []).filter((m) => m && typeof m === "object" && m.title && m.date)
      .map((m) => ({ id: str(m.id) || "c" + Math.random().toString(36).slice(2), title: str(m.title), date: str(m.date), time: str(m.time), place: str(m.place), note: str(m.note), done: !!m.done, ref: str(m.ref) }));
    return { supp: obj(s.supp), taken: obj(s.taken), nutri: { flags: Array.isArray(n.flags) ? n.flags.filter((f) => typeof f === "string") : [] }, mine };
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const s = JSON.parse(raw);
      if (!s || typeof s !== "object") return blank();
      return {
        profile: s.profile && typeof s.profile === "object" ? s.profile : {},
        visits: Array.isArray(s.visits) ? s.visits : [],
        done: s.done && typeof s.done === "object" ? s.done : {},
        ...extras(s),
      };
    } catch (e) { return blank(); }
  }
  let state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast("Không lưu được dữ liệu trên trình duyệt này"); }
  }

  /* ---------------- Tiện ích ---------------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  function parseD(s) {
    if (!s || typeof s !== "string") return null;
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  }
  function today() { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  function fmt(t) { const d = new Date(t); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; }
  function fmtShort(t) { const d = new Date(t); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`; }
  function isoOf(t) { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; }
  const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  function num(v) { if (v === "" || v == null) return null; const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) ? n : null; }
  function fmtNum(n, d = 1) { return n == null ? "—" : Number(n).toLocaleString("vi-VN", { maximumFractionDigits: d }); }

  function lmp() {
    const p = state.profile;
    if (p.mode === "edd") { const e = parseD(p.edd); return e == null ? null : e - FULL_TERM * DAY; }
    return parseD(p.lmp);
  }
  function gaDaysAt(t) { const l = lmp(); return l == null ? null : Math.round((t - l) / DAY); }
  function gaText(days) {
    if (days == null) return "—";
    if (days < 0) return "Chưa mang thai";
    const w = Math.floor(days / 7), d = days % 7;
    return d ? `${w} tuần ${d} ngày` : `${w} tuần`;
  }
  function gaShort(days) { if (days == null || days < 0) return "—"; return `${Math.floor(days / 7)}w${days % 7 ? "+" + (days % 7) + "d" : ""}`; }
  function trimester(days) { const w = days / 7; return w < 14 ? 1 : w < 28 ? 2 : 3; }
  function relDays(n) {
    if (n === 0) return "hôm nay";
    if (n === 1) return "ngày mai";
    if (n === -1) return "hôm qua";
    return n > 0 ? `còn ${n} ngày` : `${-n} ngày trước`;
  }

  function bmi() {
    const h = num(state.profile.height), w = num(state.profile.preWeight);
    if (!h || !w) return null;
    return w / Math.pow(h / 100, 2);
  }
  function gainRule() { const b = bmi(); return b == null ? null : window.WEIGHT_GAIN.find((r) => b < r.max); }
  /* Khoảng tăng cân khuyến nghị (kg) tại tuần w */
  function gainRange(w, rule) {
    if (w <= 13) return [0.5 * w / 13, 2 * w / 13];
    const lo = 0.5 + (w - 13) * rule.rate[0];
    const hi = 2 + (w - 13) * rule.rate[1];
    return [Math.min(lo, rule.min), Math.min(hi, rule.maxGain)];
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  /* ---------------- Điều hướng tab ---------------- */
  const TABS = ["home", "foods", "nutri", "schedule", "visits"];
  function currentTab() { const h = location.hash.replace("#", "").split("?")[0]; return TABS.includes(h) ? h : "home"; }
  // Chuyển tab: viên chọn trượt NGAY, nội dung nặng được vẽ sau 2 khung hình
  // để hiệu ứng trượt đã chạy trên GPU trước khi trình duyệt bận dựng trang.
  let renderJob = 0, renderTimer = 0, renderSeq = 0, paintedSeq = -1;
  function showTab(sync) {
    const tab = currentTab();
    $$(".tabs a").forEach((a) => {
      const on = a.dataset.tab === tab;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    moveLens();
    cancelAnimationFrame(renderJob);
    clearTimeout(renderTimer);
    const job = ++renderSeq;
    const paint = () => {
      if (job !== renderSeq || paintedSeq === job) return;
      paintedSeq = job;
      // Tab đã xem rồi thì lần sau hiện ngay, không chạy lại hiệu ứng mở đầu
      $$(".tab").forEach((s) => {
        if (!s.hidden && s.dataset.tab !== tab) s.classList.add("seen");
        s.hidden = s.dataset.tab !== tab;
      });
      render(tab);
      window.scrollTo({ top: 0, behavior: "instant" });
      onScroll();
      watchTitle();
    };
    if (sync === true) paint();
    else {
      renderJob = requestAnimationFrame(() => { renderJob = requestAnimationFrame(paint); });
      renderTimer = setTimeout(paint, 120); // dự phòng nếu trình duyệt đang hạn chế khung hình
    }
  }

  /* ---------- Kiểu iOS 26: giọt kính, thanh tab thu nhỏ, tiêu đề thu gọn ---------- */
  const tabsEl = $(".tabs");
  const lens = $(".tab-lens");
  // Đo vị trí các nút 1 lần (và khi đổi kích thước), không đo lại mỗi lần bấm
  const tabPos = new Map();
  function measureTabs() { $$(".tabs a").forEach((a) => tabPos.set(a, { l: a.offsetLeft, w: a.offsetWidth })); }
  let lensAt = null;
  function placeLens(a, noAnim) {
    const p = a && tabPos.get(a);
    if (!p || !lens || lensAt === a) return;
    lensAt = a;
    if (noAnim) tabsEl.classList.add("no-anim");
    lens.style.width = p.w + "px";
    lens.style.setProperty("--lx", p.l + "px");
    if (noAnim) requestAnimationFrame(() => requestAnimationFrame(() => tabsEl.classList.remove("no-anim")));
  }
  function moveLens(noAnim) { placeLens($(".tabs a.active"), noAnim); }
  // Chạm: viên chọn phồng nhẹ và trượt tới tab ngay khi ngón tay chạm xuống
  $$(".tabs a").forEach((a) => {
    a.addEventListener("pointerdown", () => { tabsEl.classList.add("pressing"); placeLens(a); });
  });
  // Nhấc tay: KHÔNG kéo viên chọn về tab cũ (trước đây gây giật qua lại trên iPhone);
  // chỉ trả về nếu cuối cùng không chuyển tab (vd. kéo tay ra ngoài).
  tabsEl.addEventListener("pointerup", () => {
    tabsEl.classList.remove("pressing");
    setTimeout(() => moveLens(), 400);
  });
  tabsEl.addEventListener("pointercancel", () => { tabsEl.classList.remove("pressing"); moveLens(); });
  function relayoutTabs() { measureTabs(); lensAt = null; moveLens(true); }
  window.addEventListener("resize", relayoutTabs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayoutTabs);

  // Cuộn: chỉ đọc scrollY và chỉ đổi class khi trạng thái thật sự thay đổi (không ép tính lại layout)
  let lastY = 0, ticking = false;
  const flags = { scrolled: null, min: null };
  const bodyEl = document.body;
  const topbarEl = $(".topbar");
  const navTitle = $("#nav-title");
  function setFlag(key, el, cls, on) {
    if (flags[key] === on) return;
    flags[key] = on;
    el.classList.toggle(cls, on);
  }
  function onScroll() {
    const y = window.scrollY;
    setFlag("scrolled", topbarEl, "scrolled", y > 4);
    if (y < 80 || y < lastY - 8) setFlag("min", tabsEl, "min", false);
    else if (y > lastY + 8) setFlag("min", tabsEl, "min", true);
    lastY = y;
  }
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  // Tiêu đề lớn thu gọn: dùng IntersectionObserver thay vì đo mỗi lần cuộn
  const titleIo = "IntersectionObserver" in window
    ? new IntersectionObserver(([e]) => topbarEl.classList.toggle("collapsed", !e.isIntersecting && e.boundingClientRect.top < 80), { rootMargin: "-64px 0px 0px 0px" })
    : null;
  function watchTitle() {
    const sec = $(".tab:not([hidden])");
    const h1 = sec && sec.querySelector(".page-head h1");
    const target = h1 || (sec && sec.querySelector(".hero, .welcome"));
    const t = $(".tabs a.active span:last-child");
    if (navTitle) navTitle.textContent = (h1 ? h1.textContent : t ? t.textContent : "").trim();
    topbarEl.classList.remove("collapsed");
    if (titleIo) { titleIo.disconnect(); if (target) titleIo.observe(target); }
  }
  function render(tab) {
    if (tab === "home") renderHome();
    else if (tab === "foods") { if (lastFoodKey !== JSON.stringify(foodState)) renderFoods(); }
    else if (tab === "nutri") renderNutri();
    else if (tab === "schedule") renderSchedule();
    else if (tab === "visits") renderVisits();
  }

  /* ================= THỰC PHẨM ================= */
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();
  const FOODS = window.FOODS.map((f, i) => ({
    id: i, name: f[0], alias: f[1], group: f[2], level: f[3], reason: f[4], tip: f[5],
    nName: norm(f[0]), nAlias: norm(f[1]), nAll: norm(f[0] + " " + f[1] + " " + (window.FOOD_GROUPS[f[2]] || "")),
  }));
  const foodState = { q: "", level: "all", group: "all" };

  function matchFood(f, tokens, nq) {
    if (!tokens.length) return 1;
    if (!tokens.every((t) => f.nAll.includes(t))) return 0;
    if (f.nName === nq) return 100;
    if (f.nName.startsWith(nq)) return 60;
    if ((" " + f.nName).includes(" " + nq)) return 45;
    if (f.nName.includes(nq)) return 35;
    if (f.nAlias.split(",").some((a) => a.trim().startsWith(nq))) return 25;
    if (f.nAlias.includes(nq)) return 15;
    return 5;
  }
  function highlight(text, nq) {
    if (!nq) return esc(text);
    // Tìm vị trí khớp trên chuỗi đã bỏ dấu, ánh xạ về chuỗi gốc (cùng độ dài ký tự cơ sở).
    const chars = Array.from(text);
    const base = chars.map((c) => norm(c) || c);
    const flat = base.join("").toLowerCase();
    const idx = flat.indexOf(nq);
    if (idx < 0) return esc(text);
    let pos = 0, start = -1, end = -1;
    for (let i = 0; i < chars.length; i++) {
      const len = base[i].length;
      if (start < 0 && pos + len > idx) start = i;
      if (pos + len >= idx + nq.length) { end = i + 1; break; }
      pos += len;
    }
    if (start < 0 || end < 0) return esc(text);
    return esc(chars.slice(0, start).join("")) + "<mark>" + esc(chars.slice(start, end).join("")) + "</mark>" + esc(chars.slice(end).join(""));
  }

  function setupFoods() {
    $("#food-total").textContent = FOODS.length;
    const groupChips = $("#group-chips");
    const groups = [["all", "Tất cả nhóm"]].concat(Object.entries(window.FOOD_GROUPS));
    groupChips.innerHTML = groups.map(([k, v]) => `<button type="button" class="chip" data-group="${k}" aria-pressed="${k === "all"}">${esc(v)}</button>`).join("");
    groupChips.addEventListener("click", (e) => {
      const b = e.target.closest("[data-group]"); if (!b) return;
      foodState.group = b.dataset.group; renderFoods();
    });
    $("#level-chips").addEventListener("click", (e) => {
      const b = e.target.closest("[data-level]"); if (!b) return;
      foodState.level = b.dataset.level; renderFoods();
    });
    const q = $("#food-q");
    // Gõ liên tục: đợi ngừng gõ một chút mới vẽ lại danh sách (khỏi giật khi gõ tiếng Việt)
    let qTimer = 0;
    q.addEventListener("input", () => {
      clearTimeout(qTimer);
      qTimer = setTimeout(() => { foodState.q = q.value; renderFoods(true); }, 110);
    });
    $("#food-clear").addEventListener("click", () => { clearTimeout(qTimer); q.value = ""; foodState.q = ""; renderFoods(); q.focus(); });
    $("#legend-grid").innerHTML = LEVEL_ORDER.map((lv) => {
      const L = window.FOOD_LEVELS[lv];
      return `<div class="legend-item lvbg-${lv}"><b><span class="dot ${lv}"></span>${esc(L.label)}</b>${esc(L.desc)}</div>`;
    }).join("");
  }

  let lastFoodKey = "";
  function renderFoods(typing) {
    lastFoodKey = JSON.stringify(foodState);
    $("#food-results").classList.toggle("typing", !!typing);
    const nq = norm(foodState.q);
    const tokens = nq ? nq.split(" ").filter(Boolean) : [];
    $("#food-clear").hidden = !foodState.q;
    if ($("#food-q").value !== foodState.q) $("#food-q").value = foodState.q;

    // Ưu tiên khớp nguyên cụm từ; chỉ khi không có mới tìm theo từng từ.
    const phraseHit = nq && FOODS.some((f) => f.nAll.includes(nq));
    const scored = [];
    for (const f of FOODS) {
      if (phraseHit && !f.nAll.includes(nq)) continue;
      const s = matchFood(f, tokens, nq);
      if (s && (foodState.group === "all" || f.group === foodState.group)) scored.push({ f, s });
    }
    const counts = { all: scored.length, ok: 0, limit: 0, avoid: 0, never: 0 };
    scored.forEach(({ f }) => counts[f.level]++);

    $("#level-chips").innerHTML = [["all", "Tất cả"]].concat(LEVEL_ORDER.map((l) => [l, window.FOOD_LEVELS[l].label])).map(([k, v]) =>
      `<button type="button" class="chip ${k === "all" ? "" : "lv-" + k}" data-level="${k}" aria-pressed="${foodState.level === k}">${k === "all" ? "" : `<span class="dot ${k}"></span>`}${esc(v)} <span class="count">${counts[k]}</span></button>`
    ).join("");
    $$("#group-chips .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.group === foodState.group)));

    const list = scored.filter(({ f }) => foodState.level === "all" || f.level === foodState.level);
    const groupName = foodState.group === "all" ? "" : ` trong nhóm “${window.FOOD_GROUPS[foodState.group]}”`;
    $("#food-count").textContent = nq
      ? `Tìm thấy ${list.length} kết quả cho “${foodState.q.trim()}”${groupName}`
      : `Hiển thị ${list.length} thực phẩm${groupName}`;

    const box = $("#food-results");
    if (!list.length) {
      box.innerHTML = `<div class="empty"><span class="big-emoji">🔎</span><b>Chưa có “${esc(foodState.q.trim())}” trong danh sách.</b><br>Thử từ khoá khác (không dấu cũng được), hoặc áp dụng nguyên tắc chung: ăn chín, uống sôi, hỏi bác sĩ khi chưa chắc chắn.</div>`;
      return;
    }
    const byLevel = {};
    list.sort((a, b) => b.s - a.s || (nq ? a.f.name.localeCompare(b.f.name, "vi") : a.f.id - b.f.id));
    list.forEach(({ f }) => (byLevel[f.level] = byLevel[f.level] || []).push(f));
    const order = nq ? LEVEL_ORDER.slice().sort((a, b) => maxScore(b) - maxScore(a)) : LEVEL_ORDER;
    function maxScore(lv) { const it = list.find(({ f }) => f.level === lv); return it ? it.s : -1; }

    // Danh sách dài (hơn nghìn món): vẽ trước một ít, cuộn tới đâu vẽ thêm tới đó.
    const seq = [];
    order.filter((lv) => byLevel[lv]).forEach((lv) => byLevel[lv].forEach((f, i) => seq.push([lv, f, i])));
    let pos = 0, curLv = null, curGrid = null;
    box.innerHTML = "";
    foodMore = (n) => {
      const end = Math.min(seq.length, pos + n);
      let buf = "";
      const flush = () => { if (buf) curGrid.insertAdjacentHTML("beforeend", buf); buf = ""; };
      for (; pos < end; pos++) {
        const [lv, f, i] = seq[pos];
        if (lv !== curLv) {
          if (curGrid) flush();
          const L = window.FOOD_LEVELS[lv];
          box.insertAdjacentHTML("beforeend", `<section class="level-section">
            <div class="level-head lvbg-${lv}"><span>${LEVEL_ICON[lv]} ${esc(L.label)}</span><span class="desc">${esc(L.desc)}</span><span class="n">${byLevel[lv].length}</span></div>
            <div class="food-grid"></div></section>`);
          curGrid = box.lastElementChild.querySelector(".food-grid");
          curLv = lv;
        }
        buf += foodCard(f, nq, i);
      }
      flush();
      if (pos >= seq.length) foodMore = null;
    };
    foodMore(60);
    watchFoodEnd();
    requestAnimationFrame(foodFill);
  }
  let foodMore = null, foodIo = null, foodFill = () => {};
  function watchFoodEnd() {
    if (foodIo) return;
    const s = document.createElement("div");
    s.className = "food-sentinel";
    s.setAttribute("aria-hidden", "true");
    $("#food-results").after(s);
    const near = () => s.getBoundingClientRect().top < innerHeight + 1400;
    const fill = () => { if (foodMore && near() && !s.closest("[hidden]")) { foodMore(120); requestAnimationFrame(fill); } };
    foodFill = fill;
    foodIo = new IntersectionObserver((es) => { if (es[0].isIntersecting) fill(); }, { rootMargin: "1400px 0px" });
    foodIo.observe(s);
  }
  function foodCard(f, nq, i = 0) {
    const showAlias = nq && !f.nName.includes(nq) && f.nAlias.includes(nq);
    return `<article class="food ${f.level}" style="--i:${Math.min(i, 14)}">
      <div class="food-top">
        <div><div class="food-name">${highlight(f.name, nq)}</div><div class="food-group">${esc(window.FOOD_GROUPS[f.group])}</div></div>
        <span class="badge ${f.level}">${esc(window.FOOD_LEVELS[f.level].short)}</span>
      </div>
      ${showAlias ? `<div class="food-alias">Còn gọi: ${highlight(f.alias, nq)}</div>` : ""}
      <p class="food-reason">${esc(f.reason)}</p>
      ${f.tip ? `<p class="food-tip">💡 ${esc(f.tip)}</p>` : ""}
    </article>`;
  }

  /* ================= TỔNG QUAN ================= */
  let viewWeek = null;

  function milestoneRange(m) {
    const l = lmp();
    return { start: l + Math.round(m.from * 7) * DAY, end: l + Math.round(m.to * 7) * DAY - DAY };
  }
  function milestoneStatus(m, t) {
    const r = milestoneRange(m);
    if (state.done[m.id]) return { key: "done", label: "Đã khám", r };
    if (t > r.end) return { key: "missed", label: "Đã qua khung", r };
    if (t >= r.start) return { key: "now", label: "Đang trong khung", r };
    return { key: "soon", label: relDays(Math.round((r.start - t) / DAY)), r };
  }
  function upcomingAppointment() {
    const t = today();
    const future = state.visits.map((v) => ({ v, t: parseD(v.nextDate) })).filter((x) => x.t != null && x.t >= t).sort((a, b) => a.t - b.t);
    return future[0] || null;
  }
  function nextMilestones(n) {
    const t = today();
    const booked = bookedRefs();
    return window.MILESTONES.filter((m) => !booked.has(m.id)).map((m) => ({ m, st: milestoneStatus(m, t) })).filter((x) => x.st.key === "now" || x.st.key === "soon").slice(0, n);
  }
  function sortedVisits() { return state.visits.slice().sort((a, b) => (parseD(b.date) || 0) - (parseD(a.date) || 0)); }

  function dateBadge(t) {
    const d = new Date(t);
    return `<div class="date-badge"><div><small>${WEEKDAY[d.getUTCDay()]}</small><b>${pad(d.getUTCDate())}</b><small>Th${d.getUTCMonth() + 1}</small></div></div>`;
  }

  function renderHome() {
    const el = $("#tab-home");
    const l = lmp();
    if (l == null) {
      el.innerHTML = `
        <div class="card welcome">
          <div class="big-emoji">🤰</div>
          <h1>Chào mừng mẹ ${esc(MOM.short)} đến với Babiboo</h1>
          <p>Nhập ngày đầu kỳ kinh cuối hoặc ngày dự sinh để theo dõi em bé từng tuần, lịch khám thai và sổ khám của riêng bạn.</p>
          <button class="btn primary" type="button" data-action="profile">Bắt đầu theo dõi thai kỳ</button>
          <div class="feature-list">
            <div class="feature"><b>🥗 Bà bầu ăn gì?</b><span class="muted small">${FOODS.length} thực phẩm chia 4 mức: ăn được, ăn ít, không nên, tuyệt đối không.</span></div>
            <div class="feature"><b>👶 Bé lớn từng tuần</b><span class="muted small">Kích thước, cân nặng và sự phát triển của bé theo tuần thai.</span></div>
            <div class="feature"><b>📅 Lịch khám & sổ khám</b><span class="muted small">Các mốc khám quan trọng, ghi lại kết quả và biểu đồ tăng cân.</span></div>
          </div>
        </div>
        <div class="card" style="margin-top:14px">${quickSearchHtml()}</div>`;
      return;
    }

    const t = today();
    const days = Math.round((t - l) / DAY);
    const edd = l + FULL_TERM * DAY;
    const left = Math.round((edd - t) / DAY);
    const w = Math.floor(days / 7);
    const tri = days >= 0 ? trimester(days) : 0;
    const pct = Math.max(0, Math.min(100, days / FULL_TERM * 100));
    const name = `Chào mẹ ${esc(MOM.short)} 💗`;
    if (viewWeek == null) viewWeek = Math.max(4, Math.min(40, w));

    let heroMain;
    if (days < 0) heroMain = `<div class="hero-week"><span class="rest">Ngày bạn nhập nằm trong tương lai — hãy kiểm tra lại.</span></div>`;
    else if (days > 300) heroMain = `<div class="hero-week"><span class="big">🎉</span><span class="rest">Đã qua ngày dự sinh ${-left} ngày. Chúc mừng mẹ và bé! Cập nhật thông tin nếu bắt đầu thai kỳ mới.</span></div>`;
    else heroMain = `<div class="hero-week"><span class="big num">${w}</span><span class="rest">tuần${days % 7 ? ` ${days % 7} ngày` : ""}</span><span class="pill">Tam cá nguyệt ${tri}</span></div>`;

    const appt = upcomingAppointment();
    const nexts = nextMilestones(2);
    const nextRows = [];
    if (appt) {
      const v = appt.v;
      nextRows.push([appt.t, `<div class="next-item">${dateBadge(appt.t)}<div><b>Lịch hẹn tái khám${v.nextTime ? " · " + esc(v.nextTime) : ""}</b><div class="when">${relDays(Math.round((appt.t - t) / DAY))} · ${gaText(gaDaysAt(appt.t))}${v.place ? " · " + esc(v.place) : ""}</div><button class="btn sm remind-btn" type="button" data-remind="${esc(v.id)}">🔔 Thêm nhắc vào Lịch</button></div></div>`]);
    }
    const mineNext = upcomingMine(3);
    mineNext.forEach(({ m, t: at }) => {
      nextRows.push([at, `<div class="next-item">${dateBadge(at)}<div><b>📌 ${esc(m.title)}${m.time ? " · " + esc(m.time) : ""}</b><div class="when">${relDays(Math.round((at - t) / DAY))}${gaDaysAt(at) >= 0 ? " · " + gaText(gaDaysAt(at)) : ""}${m.place ? " · " + esc(m.place) : ""}</div><button class="btn sm remind-btn" type="button" data-mine-remind="${esc(m.id)}">🔔 Thêm nhắc vào Lịch</button></div></div>`]);
    });
    nexts.forEach(({ m, st }) => {
      const when = st.key === "now" ? `Đang trong khung, đến hết ${fmt(st.r.end)}` : `Từ ${fmt(st.r.start)} (${st.label})`;
      const at = st.key === "now" ? t : st.r.start;
      nextRows.push([at, `<div class="next-item">${dateBadge(at)}<div><b>${esc(m.title)}</b>${m.important ? ' <span class="status now">Quan trọng</span>' : ""}<div class="when">Tuần ${fmtWeekRange(m)} · ${when}</div></div></div>`]);
    });
    const nextItems = nextRows.sort((a, b) => a[0] - b[0]).slice(0, 4).map((r) => r[1]);

    const latest = sortedVisits()[0];
    const apptIn = appt ? Math.round((appt.t - t) / DAY) : null;
    const inDays = (n) => (n === 0 ? "Hôm nay" : n === 1 ? "Ngày mai" : `Còn ${n} ngày nữa`);
    let banner = appt && apptIn <= 3
      ? `<div class="alert info remind-banner rise"><span class="rb-ic">🔔</span><div><b>${inDays(apptIn)} tái khám${appt.v.nextTime ? " lúc " + esc(appt.v.nextTime) : ""}</b><div class="small">${WEEKDAY[new Date(appt.t).getUTCDay()]}, ${fmt(appt.t)}${appt.v.place ? " · " + esc(appt.v.place) : ""}. Nhớ mang sổ khám và kết quả cũ.</div></div></div>`
      : "";
    mineNext.filter((x) => x.t - t <= 3 * DAY).forEach(({ m, t: at }) => {
      const n = Math.round((at - t) / DAY);
      banner += `<div class="alert info remind-banner rise"><span class="rb-ic">📌</span><div><b>${inDays(n)}: ${esc(m.title)}${m.time ? " lúc " + esc(m.time) : ""}</b><div class="small">${WEEKDAY[new Date(at).getUTCDay()]}, ${fmt(at)}${m.place ? " · " + esc(m.place) : ""}${m.note ? ". " + esc(m.note) : ""}</div></div></div>`;
    });
    el.innerHTML = banner + `
      <div class="hero">
        <button class="btn sm hero-edit" type="button" data-action="profile">✏️ Sửa</button>
        <div>
          <p class="hero-greet">${name}</p>
          ${heroMain}
        </div>
        <div>
          <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="40" aria-valuenow="${Math.min(40, w)}" aria-label="Tiến độ thai kỳ"><span style="width:${pct.toFixed(1)}%"></span></div>
          <div class="progress-marks"><span>0</span><span>Quý 2 · 14t</span><span>Quý 3 · 28t</span><span>40 tuần</span></div>
        </div>
        <div class="hero-stats">
          <div class="stat"><div class="label">Ngày dự sinh</div><div class="value">${fmt(edd)}</div></div>
          <div class="stat"><div class="label">${left >= 0 ? "Còn lại" : "Đã qua dự sinh"}</div><div class="value">${Math.abs(left)} ngày</div></div>
          <div class="stat"><div class="label">Hoàn thành</div><div class="value">${pct.toFixed(0)}%</div></div>
        </div>
      </div>

      <div class="grid grid-2" style="margin-top:16px">
        <div class="card rise" style="--i:1" id="baby-card">${babyCardHtml(w)}</div>
        <div class="grid">
          <div class="card rise" style="--i:2">
            <div class="card-title"><h2>📅 Lịch khám sắp tới</h2><a class="btn sm" href="#schedule">Xem lịch</a></div>
            <div class="next">${nextItems.length ? nextItems.join("") : `<div class="empty">Không còn mốc khám nào phía trước.</div>`}</div>
          </div>
          <div class="card rise" style="--i:3">
            <div class="card-title"><h2>📋 Lần khám gần nhất</h2><a class="btn sm" href="#visits">Sổ khám</a></div>
            ${latest ? latestHtml(latest) : `<div class="empty"><span class="big-emoji">📝</span>Chưa có lần khám nào.<br><button class="btn primary sm" type="button" data-action="add-visit" style="margin-top:10px">+ Ghi lần khám</button></div>`}
          </div>
        </div>
      </div>
      <div class="grid grid-2" style="margin-top:16px">
        <div class="card rise" style="--i:4" id="today-card">${todayCardHtml()}</div>
        <div class="card rise" style="--i:5">${todayMenuHtml(days)}</div>
      </div>
      <div class="card rise" style="--i:6;margin-top:16px">${quickSearchHtml()}</div>`;
    countUp($(".hero-week .big", el), w);
  }

  /* Số tuần đếm dần lên cho mượt */
  function countUp(node, to) {
    if (!node || !(to > 0) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (node.closest(".tab.seen")) return;
    const dur = 900, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      node.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    node.textContent = "0";
    requestAnimationFrame(step);
  }

  function fmtWeekRange(m) {
    const to = m.to % 1 ? `${Math.floor(m.to)}+${Math.round((m.to % 1) * 7)}` : m.to;
    return `${m.from}–${to}`;
  }

  function babyCardHtml(currentW) {
    const W = window.WEEKS[viewWeek];
    const isNow = viewWeek === currentW;
    const lenLabel = viewWeek < 20 ? "dài đầu–mông" : "dài đầu–gót";
    const weight = W.wt < 1 ? "< 1 g" : W.wt >= 1000 ? `${fmtNum(W.wt / 1000, 2)} kg` : `${W.wt} g`;
    return `
      <div class="card-title">
        <h2 style="white-space:nowrap">👶 Tuần ${viewWeek}${isNow ? ' <span class="pill">Hiện tại</span>' : ""}</h2>
        <div class="week-nav">
          <button class="btn icon sm" type="button" data-week="-1" aria-label="Tuần trước" ${viewWeek <= 4 ? "disabled" : ""}>‹</button>
          ${isNow || currentW < 4 || currentW > 40 ? "" : `<button class="btn sm" type="button" data-week="now">Hôm nay</button>`}
          <button class="btn icon sm" type="button" data-week="1" aria-label="Tuần sau" ${viewWeek >= 40 ? "disabled" : ""}>›</button>
        </div>
      </div>
      <div class="baby">
        <div class="baby-emoji" aria-hidden="true">${W.emoji}</div>
        <div>
          <div class="baby-size">Bé to bằng ${esc(W.size)}</div>
          <div class="baby-meta">
            <span class="pill">📏 ${W.len < 1 ? W.len * 10 + " mm" : fmtNum(W.len) + " cm"} <span class="muted">(${lenLabel})</span></span>
            <span class="pill">⚖️ ${weight}</span>
          </div>
        </div>
      </div>
      <div class="dev-list">
        <div class="dev-item"><span class="ic">🌱</span><div><b>Bé phát triển</b><br>${esc(W.baby)}</div></div>
        <div class="dev-item"><span class="ic">🤰</span><div><b>Mẹ lưu ý</b><br>${esc(W.mom)}</div></div>
      </div>`;
  }

  function latestHtml(v) {
    const ga = gaDaysAt(parseD(v.date));
    const rule = gainRule();
    let gainLine = "";
    const mw = num(v.momWeight), pre = num(state.profile.preWeight);
    if (mw && pre) {
      const gain = mw - pre;
      let note = "";
      if (rule && ga != null && ga >= 0) {
        const [lo, hi] = gainRange(ga / 7, rule);
        note = gain < lo - 0.05 ? " · thấp hơn khuyến nghị" : gain > hi + 0.05 ? " · cao hơn khuyến nghị" : " · trong khoảng khuyến nghị";
        note += ` (${fmtNum(lo)}–${fmtNum(hi)} kg)`;
      }
      gainLine = `<p class="small" style="margin-top:8px">Đã tăng <b>${gain >= 0 ? "+" : ""}${fmtNum(gain)} kg</b> so với trước mang thai${note}.</p>`;
    }
    return `<div class="visit-date">${fmt(parseD(v.date))} <span class="pill">${gaText(ga)}</span></div>
      <div class="visit-sub">${esc([v.place, v.doctor].filter(Boolean).join(" · ")) || "&nbsp;"}</div>
      <div class="metrics" style="margin-top:8px">${metricsHtml(v)}</div>${gainLine}`;
  }

  function quickSearchHtml() {
    return `<div class="card-title"><h2>🥗 Bà bầu có được ăn…?</h2></div>
      <form class="search quick-search" data-action="quick-search">
        <span class="search-icon" aria-hidden="true">🔍</span>
        <input type="search" name="q" autocomplete="off" placeholder="Nhập món ăn, ví dụ: dứa, cua, trà sữa…" aria-label="Tìm thực phẩm">
      </form>
      <div class="chips">${["Rau ngót", "Dứa", "Cua", "Cà phê", "Sushi", "Trứng vịt lộn", "Nước dừa"].map((s) => `<button type="button" class="chip" data-quick="${esc(s)}">${esc(s)}</button>`).join("")}</div>`;
  }

  /* ================= LỊCH KHÁM ================= */
  function renderSchedule() {
    const el = $("#tab-schedule");
    const l = lmp();
    const head = `<div class="page-head"><h1>Lịch khám thai</h1><p class="sub">Các mốc khám và xét nghiệm quan trọng, tính theo tuổi thai của bạn.</p></div>`;
    if (l == null) {
      el.innerHTML = head + `<div class="empty"><span class="big-emoji">📅</span>Nhập ngày đầu kỳ kinh cuối hoặc ngày dự sinh để xem lịch khám theo ngày cụ thể.<br><button class="btn primary" type="button" data-action="profile" style="margin-top:12px">Nhập thông tin thai kỳ</button></div>` + scheduleListHtml(null);
      return;
    }
    el.innerHTML = head + scheduleListHtml(today());
  }

  function scheduleListHtml(t) {
    const days = t == null ? null : gaDaysAt(t);
    const wk = days == null ? null : days / 7;
    const freq = [
      { label: "Đến tuần 28", text: "Khám định kỳ 4 tuần/lần", on: wk != null && wk < 28 },
      { label: "Tuần 28 – 36", text: "Khám 2 tuần/lần", on: wk != null && wk >= 28 && wk < 36 },
      { label: "Từ tuần 36", text: "Khám mỗi tuần đến khi sinh", on: wk != null && wk >= 36 },
    ];
    const appt = t == null ? null : upcomingAppointment();
    const freqHtml = `<div class="card">
      <div class="card-title"><h2>🔁 Chu kỳ khám định kỳ</h2></div>
      <div class="freq">${freq.map((f) => `<div class="freq-item ${f.on ? "current" : ""}"><b>${f.label}</b><span class="small">${f.text}</span>${f.on ? '<br><span class="status now">Bạn đang ở đây</span>' : ""}</div>`).join("")}</div>
      ${t != null ? `<div class="btn-row" style="margin-top:12px"><button class="btn primary sm" type="button" data-action="remind-all">🔔 Thêm các mốc khám vào Lịch điện thoại</button></div>` : ""}
      ${appt ? `<p class="alert info" style="margin-top:12px">📌 Lịch hẹn tái khám tiếp theo: <b>${WEEKDAY[new Date(appt.t).getUTCDay()]}, ${fmt(appt.t)}</b> (${relDays(Math.round((appt.t - t) / DAY))})${appt.v.place ? " tại " + esc(appt.v.place) : ""}.</p>` : ""}
      <p class="muted small" style="margin-top:10px">Ngoài lịch định kỳ, hãy đi khám ngay khi: ra máu, đau bụng nhiều, ra nước âm đạo, sốt, đau đầu dữ dội, nhìn mờ, phù mặt tay đột ngột, hoặc thai máy ít hẳn đi.</p>
    </div>`;

    const rows = window.MILESTONES.map((m, i) => {
      let st = null, dateTxt = "";
      if (t != null) {
        st = milestoneStatus(m, t);
        dateTxt = `${fmt(st.r.start)} – ${fmt(st.r.end)}`;
      }
      const bk = state.mine.find((x) => x.ref === m.id);
      const bt = bk ? parseD(bk.date) : null;
      const isDone = !!state.done[m.id];
      if (bt != null && !isDone) {
        const n = Math.round((bt - today()) / DAY);
        if (n >= 0) st = { ...(st || {}), key: n === 0 ? "now" : st && st.key === "now" ? "now" : "soon", label: n === 0 ? "Hôm nay" : "Đã hẹn · " + relDays(n), r: st ? st.r : null };
      }
      const bookHtml = bt != null
        ? `<div class="tl-booked">📌 Đã hẹn: <b>${WEEKDAY[new Date(bt).getUTCDay()]}, ${fmt(bt)}${bk.time ? " · " + esc(bk.time) : ""}</b>${bk.place ? " · " + esc(bk.place) : ""}${bk.note ? `<div class="small">${esc(bk.note)}</div>` : ""}</div>`
        : "";
      const bookBtns = bt != null
        ? `${!isDone && bt >= today() ? `<button class="btn sm" type="button" data-mine-remind="${esc(bk.id)}">🔔 Nhắc</button>` : ""}<button class="btn sm" type="button" data-mine-edit="${esc(bk.id)}">✏️ Sửa lịch hẹn</button>`
        : `<button class="btn sm" type="button" data-book="${m.id}">📅 Đặt ngày hẹn</button>`;
      const cls = st ? [st.key, st.r && t > st.r.end ? "past" : ""].join(" ") : "";
      const dot = st && st.key === "done" ? "✓" : i + 1;
      const html = `<li class="tl-item ${cls}" style="--i:${i}">
        <span class="tl-dot">${dot}</span>
        <div class="tl-card">
          <div class="tl-head">
            <div>
              <div class="tl-week">Tuần ${fmtWeekRange(m)} · ${esc(m.tag)}</div>
              <h3>${esc(m.title)}</h3>
              ${dateTxt ? `<div class="tl-date">${dateTxt}</div>` : ""}
            </div>
            ${st ? `<span class="status ${st.key}">${esc(st.label)}</span>` : ""}
          </div>
          ${bookHtml}
          <ul>${m.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          <div class="tl-actions">
            ${t != null ? `<label class="check"><input type="checkbox" data-done="${m.id}" ${isDone ? "checked" : ""}> Đã khám mốc này</label>` : "<span></span>"}
            <span class="btn-row">${bookBtns}</span>
          </div>
        </div>
      </li>`;
      return { at: t != null ? milestoneRange(m).start : i, html };
    });
    const now = today();
    const mine = mineDated().filter((x) => !x.m.ref);
    // Có ngày dự sinh: xếp mốc của bạn xen vào đúng thời điểm; chưa có thì để lên đầu
    mine.forEach((x, j) => rows.push({ at: t != null ? x.t : -1000 + j, html: mineItemHtml(x, now, j) }));
    rows.sort((a, b) => a.at - b.at);
    const items = rows.map((r) => r.html).join("");

    return `${freqHtml}
      <div class="section-title"><h2>🗓️ Các mốc khám quan trọng</h2><span class="btn-row" style="align-items:center">${t != null ? `<span class="muted small">Tuổi thai hiện tại: <b>${gaText(days)}</b></span>` : ""}<button class="btn primary sm" type="button" data-action="add-mine">+ Thêm mốc của bạn</button></span></div>
      ${state.mine.length ? "" : `<p class="mine-empty">Bác sĩ hẹn ngày cụ thể? Bấm <b>📅 Đặt ngày hẹn</b> trên mốc tương ứng để sửa ngày, giờ, nơi khám — hoặc <b>+ Thêm mốc của bạn</b> cho xét nghiệm, tiêm phòng khác.</p>`}
      <ol class="timeline">${items}</ol>
      <p class="muted small">Lịch tham khảo theo thực hành phổ biến tại các bệnh viện sản ở Việt Nam. Bác sĩ có thể thay đổi tuỳ tình trạng của bạn.</p>`;
  }

  /* ================= SỔ KHÁM ================= */
  function metricsHtml(v) {
    const out = [];
    if (num(v.momWeight)) out.push(`<span class="metric">⚖️ Mẹ <b>${fmtNum(num(v.momWeight))} kg</b></span>`);
    const s = num(v.bpSys), d = num(v.bpDia);
    if (s && d) {
      const high = s >= 140 || d >= 90;
      out.push(`<span class="metric ${high ? "warn" : ""}" ${high ? 'title="Huyết áp từ 140/90 trở lên — cần báo bác sĩ"' : ""}>🩺 HA <b>${s}/${d}</b>${high ? " ⚠️" : ""}</span>`);
    }
    const f = num(v.fhr);
    if (f) { const bad = f < 110 || f > 160; out.push(`<span class="metric ${bad ? "warn" : ""}">💓 Tim thai <b>${f}</b> l/p${bad ? " ⚠️" : ""}</span>`); }
    if (num(v.efw)) out.push(`<span class="metric">👶 Bé <b>${fmtNum(num(v.efw), 0)} g</b></span>`);
    const nMeds = medList(v.meds).length;
    if (nMeds) out.push(`<span class="metric">💊 <b>${nMeds}</b> thuốc</span>`);
    if (!out.length) out.push(`<span class="metric muted">Chưa có chỉ số</span>`);
    return out.join("");
  }

  function ageAt(t) {
    const a = new Date(MOM.dob), b = new Date(t);
    let y = b.getUTCFullYear() - a.getUTCFullYear();
    if (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate())) y--;
    return y;
  }
  function momIdHtml() {
    const l = lmp();
    const atBirth = l == null ? "" : ` · ${ageAt(l + FULL_TERM * DAY)} tuổi khi sinh`;
    return `<div class="mom-id">
      <div class="avatar" aria-hidden="true">${esc(MOM.short.charAt(0))}</div>
      <div><b>${esc(MOM.name)}</b><div class="muted small">Sinh ${fmt(MOM.dob)} · ${ageAt(today())} tuổi${atBirth}</div></div>
    </div>`;
  }

  const medList = (str) => (window.BabibooScan ? window.BabibooScan.medsFromText(str) : String(str || "").split(/\n+/).filter(Boolean).map((name) => ({ name })));
  const MED_TIMES = [["s", "Sáng"], ["tr", "Trưa"], ["c", "Chiều"], ["t", "Tối"]];
  function medsTableHtml(v) {
    const list = medList(v.meds);
    if (!list.length) return "";
    const structured = list.some((m) => MED_TIMES.some(([k]) => m[k]) || m.qty);
    if (!structured) return `<div class="visit-text meds"><span class="lbl">💊 Thuốc được kê</span><ul>${list.map((m) => `<li>${esc([m.name, m.use].filter(Boolean).join(" — "))}</li>`).join("")}</ul></div>`;
    return `<div class="visit-text meds"><span class="lbl">💊 Đơn thuốc (${list.length})</span>
      <div class="med-table-wrap"><table class="med-table">
        <thead><tr><th class="mt-name">Thuốc</th>${MED_TIMES.map(([, l]) => `<th>${l}</th>`).join("")}<th class="mt-qty">SL</th></tr></thead>
        <tbody>${list.map((m, i) => `<tr>
          <td class="mt-name"><b>${i + 1}. ${esc(m.name || "—")}</b>${m.note ? `<small>${esc(m.note)}</small>` : ""}${m.use || m.days ? `<small class="mt-use">${esc([m.use, m.days ? m.days + " ngày" : ""].filter(Boolean).join(" · "))}</small>` : ""}</td>
          ${MED_TIMES.map(([k]) => `<td class="mt-dose${m[k] ? " on" : ""}">${m[k] ? esc(m[k]) : "–"}</td>`).join("")}
          <td class="mt-qty">${esc(m.qty || "")}</td></tr>`).join("")}</tbody>
      </table></div></div>`;
  }

  function renderVisits() {
    const el = $("#tab-visits");
    const p = state.profile;
    const b = bmi();
    const rule = gainRule();
    const visits = sortedVisits();
    const head = `<div class="page-head"><h1>Sổ khám thai</h1><p class="sub">Ghi lại kết quả mỗi lần khám để theo dõi mẹ và bé.</p></div>`;

    const profileCard = `<div class="card">
      <div class="card-title"><h2>👩 Thông tin mẹ</h2><button class="btn sm" type="button" data-action="profile">✏️ Sửa</button></div>
      ${momIdHtml()}
      <div class="kv">
        <div class="stat"><div class="label">Tuổi thai hôm nay</div><div class="value">${lmp() == null ? "—" : gaText(gaDaysAt(today()))}</div></div>
        <div class="stat"><div class="label">Ngày dự sinh</div><div class="value">${lmp() == null ? "—" : fmt(lmp() + FULL_TERM * DAY)}</div></div>
        <div class="stat"><div class="label">BMI trước mang thai</div><div class="value">${b ? fmtNum(b) + ` <span class="small muted">${rule.label}</span>` : "—"}</div></div>
        <div class="stat"><div class="label">Nên tăng cả thai kỳ</div><div class="value">${rule ? `${fmtNum(rule.min)}–${fmtNum(rule.maxGain)} kg` : "—"}</div></div>
      </div>
      ${!b ? `<p class="muted small" style="margin-top:10px">Nhập chiều cao và cân nặng trước mang thai để xem khuyến nghị tăng cân.</p>` : ""}
    </div>`;

    const weightPts = visits.map((v) => ({ d: gaDaysAt(parseD(v.date)), y: num(v.momWeight) })).filter((x) => x.d != null && x.d >= 0 && x.y);
    const efwPts = visits.map((v) => ({ d: gaDaysAt(parseD(v.date)), y: num(v.efw) })).filter((x) => x.d != null && x.d >= 0 && x.y);
    const nowW = lmp() == null ? null : gaDaysAt(today()) / 7;

    let charts = "";
    if (weightPts.length || efwPts.length) {
      charts = `<div class="grid grid-2" style="margin-top:14px">
        <div class="card"><div class="card-title"><h3>Cân nặng của mẹ (kg)</h3><span class="muted small">theo tuần thai</span></div>${weightPts.length ? weightChart(weightPts, rule, num(p.preWeight), nowW) : `<div class="empty small">Chưa có số cân nặng.</div>`}</div>
        <div class="card"><div class="card-title"><h3>Cân nặng ước tính của bé (g)</h3><span class="muted small">theo tuần thai</span></div>${efwPts.length ? efwChart(efwPts, nowW) : `<div class="empty small">Ghi “cân nặng ước tính của bé” từ kết quả siêu âm để xem biểu đồ.</div>`}</div>
      </div>`;
    }

    const list = visits.length ? visits.map((v, idx) => {
      const t = parseD(v.date);
      const ga = gaDaysAt(t);
      const next = parseD(v.nextDate);
      return `<article class="card visit rise" style="--i:${Math.min(idx, 8)}">
        <div class="visit-head">
          <div>
            <div class="visit-date">${t != null ? `${WEEKDAY[new Date(t).getUTCDay()]}, ${fmt(t)}` : "—"} <span class="pill">${gaText(ga)}</span></div>
            <div class="visit-sub">${esc([v.place, v.doctor].filter(Boolean).join(" · "))}</div>
          </div>
          <div class="visit-actions">
            <button class="btn sm" type="button" data-edit="${esc(v.id)}">Sửa</button>
            <button class="btn sm danger" type="button" data-del="${esc(v.id)}" aria-label="Xoá lần khám">Xoá</button>
          </div>
        </div>
        <div class="metrics">${metricsHtml(v)}</div>
        ${v.tests ? `<div class="visit-text"><span class="lbl">Kết quả siêu âm / xét nghiệm</span>${esc(v.tests)}</div>` : ""}
        ${medsTableHtml(v)}
        ${v.notes ? `<div class="visit-text"><span class="lbl">Lời dặn / ghi chú</span>${esc(v.notes)}</div>` : ""}
        ${v.photos ? `<div><button class="btn sm" type="button" data-photos="${esc(v.id)}">📄 Xem ảnh giấy khám (${v.photos})</button></div>` : ""}
        ${next != null ? `<div class="small next-line">📌 Hẹn tái khám: <b>${fmt(next)}${v.nextTime ? " lúc " + esc(v.nextTime) : ""}</b>${next >= today() ? ` (${relDays(Math.round((next - today()) / DAY))}) <button class="btn sm" type="button" data-remind="${esc(v.id)}">🔔 Nhắc</button>` : ""}</div>` : ""}
      </article>`;
    }).join("") : `<div class="empty"><span class="big-emoji">📝</span>Chưa có lần khám nào. Hãy ghi lại sau mỗi lần đi khám nhé.</div>`;

    el.innerHTML = head + profileCard + charts + `
      <div class="section-title">
        <h2>🗂️ Các lần khám (${visits.length})</h2>
        <div class="btn-row">
          <button class="btn primary" type="button" data-action="add-visit">+ Thêm lần khám</button>
        </div>
      </div>
      <div class="grid">${list}</div>
      <div class="card" style="margin-top:20px">
        <div class="card-title"><h3>💾 Sao lưu dữ liệu</h3></div>
        <p class="muted small">Dữ liệu chỉ nằm trên trình duyệt này. Hãy xuất file để sao lưu hoặc chuyển sang máy khác.</p>
        <p class="muted small" style="margin-top:6px">📱 Trên iPhone, <b>Babiboo ngoài màn hình chính</b> và <b>Babiboo mở trong Safari</b> lưu dữ liệu riêng${standalone ? " — bạn đang dùng bản ngoài màn hình chính" : " — bạn đang dùng bản trong trình duyệt"}. Muốn chuyển: bấm <b>Xuất file</b> → “Lưu vào Tệp” ở bên này, rồi <b>Nhập file</b> ở bên kia.</p>
        <div class="btn-row" style="margin-top:10px">
          <button class="btn sm" type="button" data-action="export">⬇️ Xuất file</button>
          <button class="btn sm" type="button" data-action="import">⬆️ Nhập file</button>
          <button class="btn sm danger" type="button" data-action="reset">Xoá toàn bộ dữ liệu</button>
        </div>
      </div>`;
  }

  /* ---------- Biểu đồ SVG ---------- */
  function svgChart({ x0, x1, y0, y1, series = [], band = null, ref = null, nowX = null, yFmt = (v) => v }) {
    const W = 560, H = 240, L = 44, R = 12, T = 12, B = 30;
    const sx = (x) => L + (x - x0) / (x1 - x0) * (W - L - R);
    const sy = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
    let g = "";
    const yStep = niceStep((y1 - y0) / 4);
    for (let y = Math.ceil(y0 / yStep) * yStep; y <= y1 + 1e-9; y += yStep) {
      g += `<line class="grid-line" x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/><text x="${L - 6}" y="${sy(y) + 4}" text-anchor="end">${yFmt(y)}</text>`;
    }
    for (let x = Math.ceil(x0 / 4) * 4; x <= x1 - 1; x += 4) {
      g += `<text x="${sx(x)}" y="${H - 10}" text-anchor="middle">${x}</text>`;
    }
    g += `<line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`;
    if (band) {
      const top = band.map((p) => `${sx(p[0])},${sy(p[2])}`);
      const bot = band.slice().reverse().map((p) => `${sx(p[0])},${sy(p[1])}`);
      g += `<polygon class="band" points="${top.concat(bot).join(" ")}"/>`;
    }
    if (ref) g += `<polyline class="ref" points="${ref.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")}"/>`;
    if (nowX != null && nowX >= x0 && nowX <= x1) g += `<line class="now-line" x1="${sx(nowX)}" x2="${sx(nowX)}" y1="${T}" y2="${H - B}"/>`;
    series.forEach((pts) => {
      if (pts.length > 1) g += `<polyline class="line" points="${pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(" ")}"/>`;
      pts.forEach((p) => { g += `<circle class="pt" cx="${sx(p[0])}" cy="${sy(p[1])}" r="4.5"><title>Tuần ${fmtNum(p[0])}: ${fmtNum(p[1])}</title></circle>`; });
    });
    return `<div class="chart-wrap"><svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg></div>`;
  }
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const n = raw / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }

  function weightChart(pts, rule, pre, nowW) {
    const data = pts.map((p) => [p.d / 7, p.y]).sort((a, b) => a[0] - b[0]);
    let band = null;
    if (rule && pre) {
      band = [];
      for (let w = 0; w <= 40; w += 1) { const [lo, hi] = gainRange(w, rule); band.push([w, pre + lo, pre + hi]); }
    }
    const ys = data.map((d) => d[1]).concat(band ? [band[0][1], band[40][2]] : []);
    const y0 = Math.floor(Math.min(...ys) - 2), y1 = Math.ceil(Math.max(...ys) + 2);
    return svgChart({ x0: 0, x1: 42, y0, y1, series: [data], band, nowX: nowW }) +
      `<div class="chart-legend"><span><i class="sw line"></i>Cân nặng đo được</span>${band ? `<span><i class="sw band"></i>Khoảng khuyến nghị (${rule.label})</span>` : `<span class="muted">Nhập cân nặng trước mang thai để xem khoảng khuyến nghị</span>`}</div>`;
  }

  function efwChart(pts, nowW) {
    const data = pts.map((p) => [p.d / 7, p.y]).sort((a, b) => a[0] - b[0]);
    const ref = [];
    for (let w = 12; w <= 40; w++) ref.push([w, window.WEEKS[w].wt]);
    const xs = data.map((d) => d[0]);
    const x0 = Math.max(10, Math.floor(Math.min(...xs) / 4) * 4 - 2);
    const x1 = Math.min(41, Math.ceil(Math.max(...xs, nowW || 0) + 6));
    const refIn = ref.filter((r) => r[0] >= x0 && r[0] <= x1);
    const y1 = Math.max(...data.map((d) => d[1]), ...refIn.map((r) => r[1])) * 1.1;
    return svgChart({ x0, x1, y0: 0, y1, series: [data], ref: refIn, nowX: nowW, yFmt: (v) => v >= 1000 ? fmtNum(v / 1000) + "k" : v }) +
      `<div class="chart-legend"><span><i class="sw line"></i>Cân nặng ước tính của bé</span><span><i class="sw ref"></i>Trung bình tham khảo</span></div>`;
  }

  /* ================= Hộp thoại ================= */
  const dlgProfile = $("#dlg-profile");
  const formProfile = $("#form-profile");
  function openProfile() {
    const p = state.profile;
    $("#profile-mom").innerHTML = momIdHtml();
    formProfile.querySelector(`input[name=mode][value=${p.mode === "edd" ? "edd" : "lmp"}]`).checked = true;
    formProfile.lmp.value = p.lmp || "";
    formProfile.edd.value = p.edd || "";
    formProfile.height.value = p.height || "";
    formProfile.preWeight.value = p.preWeight || "";
    formProfile.lmp.max = isoOf(today());
    $("#profile-error").hidden = true;
    syncProfileMode();
    dlgProfile.showModal();
  }
  function profileMode() { return formProfile.querySelector("input[name=mode]:checked").value; }
  function syncProfileMode() {
    const m = profileMode();
    $$("[data-mode]", formProfile).forEach((x) => { x.hidden = x.dataset.mode !== m; });
    const t = parseD(m === "lmp" ? formProfile.lmp.value : formProfile.edd.value);
    const prev = $("#profile-preview");
    if (t == null) { prev.textContent = ""; return; }
    const l = m === "lmp" ? t : t - FULL_TERM * DAY;
    const d = Math.round((today() - l) / DAY);
    prev.innerHTML = m === "lmp"
      ? `Ngày dự sinh dự kiến: <b>${fmt(l + FULL_TERM * DAY)}</b> · Tuổi thai hôm nay: <b>${gaText(d)}</b>`
      : `Tuổi thai hôm nay: <b>${gaText(d)}</b>`;
  }
  formProfile.addEventListener("input", syncProfileMode);
  formProfile.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = profileMode();
    const dateStr = m === "lmp" ? formProfile.lmp.value : formProfile.edd.value;
    const t = parseD(dateStr);
    const err = $("#profile-error");
    if (t == null) { err.textContent = m === "lmp" ? "Vui lòng chọn ngày đầu kỳ kinh cuối." : "Vui lòng chọn ngày dự sinh."; err.hidden = false; return; }
    const l = m === "lmp" ? t : t - FULL_TERM * DAY;
    const d = Math.round((today() - l) / DAY);
    if (d < 0) { err.textContent = "Ngày này nằm trong tương lai so với thời điểm mang thai — hãy kiểm tra lại."; err.hidden = false; return; }
    if (d > 320) { err.textContent = "Tuổi thai tính ra quá 45 tuần — hãy kiểm tra lại ngày."; err.hidden = false; return; }
    state.profile = {
      mode: m,
      lmp: m === "lmp" ? dateStr : "",
      edd: m === "edd" ? dateStr : "",
      height: num(formProfile.height.value) || "",
      preWeight: num(formProfile.preWeight.value) || "",
    };
    save();
    viewWeek = null;
    closeSheet(dlgProfile);
    toast("Đã lưu thông tin thai kỳ");
    render(currentTab());
  });

  const dlgVisit = $("#dlg-visit");
  const formVisit = $("#form-visit");
  let editingId = null;
  const VISIT_FIELDS = ["date", "place", "doctor", "momWeight", "bpSys", "bpDia", "fhr", "efw", "tests", "meds", "notes", "nextDate", "nextTime"];
  function openVisit(id) {
    editingId = id || null;
    const v = id ? state.visits.find((x) => x.id === id) : null;
    $("#visit-title").textContent = v ? "Sửa lần khám" : "Thêm lần khám";
    VISIT_FIELDS.forEach((k) => { formVisit[k].value = v && v[k] != null ? v[k] : ""; });
    if (!v) formVisit.date.value = isoOf(today());
    autoFilled = new Set(v ? [] : ["date"]);
    renderMedEditor(medList(formVisit.meds.value));
    clearFormPhotos();
    if (v && v.photos) loadFormPhotos(v.id);
    $("#next-note").textContent = "Lưu xong có thể thêm vào Lịch điện thoại để được nhắc.";
    resetScan();
    $("#visit-error").hidden = true;
    syncVisitGa();
    dlgVisit.showModal();
  }
  /* ---------- Bảng sửa đơn thuốc ---------- */
  const medEditor = $("#med-editor");
  function medRowHtml(m, i) {
    const val = (k) => esc(m[k] || "");
    return `<div class="med-row">
      <div class="med-line"><span class="med-no">${i + 1}</span><input data-k="name" value="${val("name")}" placeholder="Tên thuốc, hàm lượng" aria-label="Tên thuốc"><button type="button" class="med-del" aria-label="Xoá thuốc này">✕</button></div>
      <input data-k="note" value="${val("note")}" placeholder="Hoạt chất / ghi chú (không bắt buộc)" aria-label="Hoạt chất">
      <div class="med-sched">${MED_TIMES.map(([k, l]) => `<label><span>${l}</span><input data-k="${k}" value="${val(k)}" inputmode="decimal" placeholder="–"></label>`).join("")}</div>
      <div class="med-meta">
        <input data-k="use" value="${val("use")}" placeholder="Cách dùng: uống sau ăn" aria-label="Cách dùng">
        <label><span>Số ngày</span><input data-k="days" value="${val("days")}" inputmode="numeric" placeholder="–"></label>
        <label><span>Tổng SL</span><input data-k="qty" value="${val("qty")}" placeholder="vd 30 viên"></label>
      </div>
    </div>`;
  }
  function renderMedEditor(list) {
    medEditor.innerHTML = list.map(medRowHtml).join("");
  }
  function syncMeds() {
    const rows = $$(".med-row", medEditor).map((r) => {
      const m = {};
      $$("[data-k]", r).forEach((inp) => { m[inp.dataset.k] = inp.value.trim(); });
      return m;
    });
    formVisit.meds.value = window.BabibooScan ? window.BabibooScan.medsToText(rows) : rows.map((m) => m.name).filter(Boolean).join("\n");
    autoFilled.delete("meds");
  }
  medEditor.addEventListener("input", syncMeds);
  medEditor.addEventListener("click", (e) => {
    const del = e.target.closest(".med-del");
    if (!del) return;
    del.closest(".med-row").remove();
    $$(".med-no", medEditor).forEach((n, i) => { n.textContent = i + 1; });
    syncMeds();
  });
  $("#med-add").addEventListener("click", () => {
    medEditor.insertAdjacentHTML("beforeend", medRowHtml({}, $$(".med-row", medEditor).length));
    medEditor.lastElementChild.querySelector("input").focus();
  });

  function syncVisitGa() {
    const t = parseD(formVisit.date.value);
    $("#visit-ga").textContent = t == null ? "—" : lmp() == null ? "Chưa có ngày dự sinh" : gaText(gaDaysAt(t));
  }
  formVisit.date.addEventListener("input", syncVisitGa);

  /* ---------- Tự điền từ ảnh / văn bản ---------- */
  let autoFilled = new Set();
  let scanBusy = false;
  const FIELD_LABEL = { date: "Ngày khám", place: "Nơi khám", doctor: "Bác sĩ", momWeight: "Cân nặng mẹ", bpSys: "Huyết áp", bpDia: "Huyết áp", fhr: "Tim thai", efw: "Cân nặng bé", tests: "Kết quả", meds: "Thuốc", notes: "Lời dặn", nextDate: "Ngày hẹn", nextTime: "Giờ hẹn" };
  formVisit.addEventListener("input", (e) => { if (e.isTrusted && e.target.name) autoFilled.delete(e.target.name); });

  function resetScan() {
    $("#scan-body").hidden = true;
    $("#scan-progress").hidden = true;
    $("#scan-text").value = "";
    $("#scan-result").innerHTML = "";
    const img = $("#scan-img");
    if (img.dataset.url) { URL.revokeObjectURL(img.dataset.url); delete img.dataset.url; }
    img.removeAttribute("src");
  }
  function setScanStatus(text, pct) {
    $("#scan-status-text").textContent = text;
    $("#scan-bar").style.transform = `scaleX(${Math.max(3, Math.min(100, pct)) / 100})`;
  }
  const STATUS_VI = {
    "loading tesseract core": "Đang tải bộ đọc chữ…",
    "initializing tesseract": "Đang khởi động…",
    "initialized tesseract": "Đang khởi động…",
    "loading language traineddata": "Đang tải dữ liệu tiếng Việt…",
    "loaded language traineddata": "Đang tải dữ liệu tiếng Việt…",
    "initializing api": "Chuẩn bị đọc ảnh…",
    "initialized api": "Chuẩn bị đọc ảnh…",
    "recognizing text": "Đang đọc chữ trong ảnh",
  };
  $("#scan-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || scanBusy) return;
    if (!window.BabibooScan) { toast("Chưa tải được bộ đọc chữ"); return; }
    resetScan();
    addPhotos([file]);
    scanBusy = true;
    const img = $("#scan-img");
    img.dataset.url = URL.createObjectURL(file);
    img.src = img.dataset.url;
    $("#scan-body").hidden = false;
    $("#scan-progress").hidden = false;
    $("#scan-apply").disabled = true;
    setScanStatus("Đang chuẩn bị…", 3);
    try {
      const text = await window.BabibooScan.recognize(file, (m) => {
        const label = STATUS_VI[m.status] || "Đang xử lý…";
        const p = m.status === "recognizing text" ? 30 + (m.progress || 0) * 70 : 5 + (m.progress || 0) * 25;
        setScanStatus(m.status === "recognizing text" ? `${label} ${Math.round((m.progress || 0) * 100)}%` : label, p);
      });
      $("#scan-text").value = text.replace(/\n\s*\n+/g, "\n").trim();
      if (!text.trim()) { setScanStatus("Không thấy chữ trong ảnh — thử chụp rõ, thẳng và đủ sáng hơn.", 100); return; }
      setScanStatus("Đã đọc xong ✓", 100);
      applyScan();
    } catch (er) {
      setScanStatus("Không đọc được ảnh. Lần đầu cần có mạng để tải bộ đọc chữ; hãy thử lại hoặc dán văn bản.", 100);
    } finally {
      scanBusy = false;
      $("#scan-apply").disabled = false;
    }
  });
  $("#scan-paste").addEventListener("click", () => {
    $("#scan-body").hidden = false;
    $("#scan-text").focus();
  });
  $("#scan-apply").addEventListener("click", applyScan);

  function applyScan() {
    const text = $("#scan-text").value;
    const res = $("#scan-result");
    if (!text.trim()) { res.innerHTML = `<p class="small muted">Chưa có văn bản để phân tích.</p>`; return; }
    const data = window.BabibooScan.parse(text);
    const filled = [], skipped = [];
    Object.keys(data).forEach((k) => {
      const el = formVisit[k];
      if (!el || data[k] === "" || data[k] == null) return;
      const val = String(data[k]);
      if (String(el.value).trim() && !autoFilled.has(k)) {
        if (el.tagName === "TEXTAREA" && !el.value.includes(val)) { el.value = el.value.trim() + "\n" + val; }
        else { if (String(el.value).trim() !== val) skipped.push(k); return; }
      } else {
        el.value = val;
      }
      autoFilled.add(k);
      filled.push(k);
      el.classList.remove("just-filled"); void el.offsetWidth; el.classList.add("just-filled");
    });
    if (filled.includes("meds")) {
      renderMedEditor(medList(formVisit.meds.value));
      $$(".med-row", medEditor).forEach((r) => r.classList.add("just-filled"));
    }
    syncVisitGa();
    const nMeds = data.meds ? data.meds.split("\n").length : 0;
    const labels = [...new Set(filled.map((k) => k === "meds" ? `${nMeds} thuốc` : FIELD_LABEL[k] || k))];
    res.innerHTML = filled.length
      ? `<p class="small"><b>Đã điền:</b> ${labels.map((l) => `<span class="tag">${esc(l)}</span>`).join(" ")}</p>
         <p class="small muted">Hãy kiểm tra lại từng ô trước khi lưu — chữ đọc từ ảnh có thể sai.</p>
         ${skipped.length ? `<p class="small muted">Giữ nguyên ô bạn đã nhập: ${skipped.map((k) => FIELD_LABEL[k]).join(", ")}.</p>` : ""}`
      : `<p class="small">Chưa nhận ra thông tin nào. Thử ảnh rõ hơn, hoặc sửa chữ ở trên rồi bấm “Điền vào phiếu”.</p>`;
  }
  formVisit.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("#visit-error");
    if (parseD(formVisit.date.value) == null) { err.textContent = "Vui lòng chọn ngày khám."; err.hidden = false; return; }
    const v = { id: editingId || "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
    VISIT_FIELDS.forEach((k) => {
      const raw = formVisit[k].value;
      v[k] = ["momWeight", "bpSys", "bpDia", "fhr", "efw"].includes(k) ? (num(raw) == null ? "" : num(raw)) : raw.trim();
    });
    v.photos = formPhotos.length;
    if (photosDirty) savePhotos(v.id, formPhotos.map((x) => x.blob));
    const oldNext = editingId ? (state.visits.find((x) => x.id === editingId) || {}).nextDate : "";
    if (editingId) state.visits = state.visits.map((x) => (x.id === editingId ? v : x));
    else state.visits.push(v);
    save();
    closeSheet(dlgVisit);
    toast(editingId ? "Đã cập nhật lần khám" : "Đã thêm lần khám");
    render(currentTab());
    const nt = parseD(v.nextDate);
    if (nt != null && nt >= today() && v.nextDate !== oldNext) {
      setTimeout(() => { if (confirm(`Thêm lịch hẹn tái khám ${fmt(nt)} vào Lịch điện thoại để được nhắc trước?`)) remindVisit(v.id); }, 450);
    }
  });

  $$("[data-close]").forEach((b) => b.addEventListener("click", () => closeSheet(b.closest("dialog"))));
  $$("dialog").forEach((d) => {
    d.addEventListener("click", (e) => { if (e.target === d) closeSheet(d); });
    d.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(d); });
    setupSheetDrag(d);
    // Sau khi trượt lên xong thì "đứng yên" để kéo/thả không làm chạy lại hiệu ứng mở
    d.addEventListener("animationend", (e) => { if (e.target === d && /^sheetIn/.test(e.animationName)) d.classList.add("settled"); });
  });

  /* Đóng bảng trượt có hiệu ứng (giống iOS) */
  function closeSheet(d) {
    if (!d || !d.open || d.classList.contains("closing")) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { d.close(); return; }
    d.classList.remove("snap", "dragging");
    d.classList.add("closing");
    const done = () => { d.classList.remove("closing", "settled"); d.style.transform = ""; d.style.removeProperty("--drag"); d.close(); };
    d.addEventListener("animationend", done, { once: true });
    setTimeout(() => { if (d.classList.contains("closing")) done(); }, 400);
  }
  // Vuốt thanh tiêu đề bảng xuống để đóng (mobile)
  function setupSheetDrag(d) {
    const head = d.querySelector(".sheet-head");
    if (!head) return;
    let startY = null, dy = 0, t0 = 0;
    head.addEventListener("pointerdown", (e) => {
      if (window.innerWidth >= 760 || e.target.closest("button")) return;
      startY = e.clientY; dy = 0; t0 = performance.now();
      head.setPointerCapture(e.pointerId);
      d.classList.add("dragging");
    });
    head.addEventListener("pointermove", (e) => {
      if (startY == null) return;
      dy = e.clientY - startY;
      const off = dy > 0 ? dy : dy / 6; // kéo lên bị "nặng" như cao su
      d.style.transform = `translateY(${off}px)`;
    });
    const end = () => {
      if (startY == null) return;
      startY = null;
      d.classList.remove("dragging");
      const fast = dy > 40 && dy / (performance.now() - t0) > 0.5;
      if (dy > 120 || fast) {
        d.style.setProperty("--drag", dy + "px");
        d.style.transform = "";
        closeSheet(d);
      } else {
        d.classList.add("snap");
        d.style.transform = "";
        setTimeout(() => d.classList.remove("snap"), 460);
      }
    };
    head.addEventListener("pointerup", end);
    head.addEventListener("pointercancel", end);
  }

  /* ---------- Xuất / nhập ---------- */
  async function exportData() {
    const json = JSON.stringify({ app: "babiboo", version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2);
    const name = `babiboo-${isoOf(today())}.json`;
    const blob = new Blob([json], { type: "application/json" });
    try {
      const file = new File([json], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod|Android/.test(navigator.userAgent + (navigator.maxTouchPoints > 1 ? " iPad" : ""))) {
        await navigator.share({ files: [file], title: "Babiboo – sao lưu" });
        toast("Đã xuất file — chọn “Lưu vào Tệp” để giữ lại");
        return;
      }
    } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $("#import-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(reader.result);
        if (!d || typeof d !== "object" || !("profile" in d) || !Array.isArray(d.visits)) throw new Error("bad");
        if (!confirm(`Nhập ${d.visits.length} lần khám từ file? Dữ liệu hiện tại trên máy này sẽ bị thay thế.`)) return;
        state = {
          profile: d.profile && typeof d.profile === "object" ? d.profile : {},
          visits: d.visits.filter((v) => v && typeof v === "object").map((v) => {
            const o = { id: String(v.id || "v" + Math.random().toString(36).slice(2)) };
            VISIT_FIELDS.forEach((k) => { o[k] = v[k] == null ? "" : typeof v[k] === "number" ? v[k] : String(v[k]); });
            return o;
          }),
          done: d.done && typeof d.done === "object" ? d.done : {},
          ...extras(d),
        };
        save(); viewWeek = null;
        toast("Đã nhập dữ liệu");
        render(currentTab());
      } catch (er) { toast("File không hợp lệ"); }
    };
    reader.readAsText(file);
  });


  /* ================= DINH DƯỠNG ================= */
  const N = window.NUTRI;
  const DAY_LABEL = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  let nutriStage = null, nutriDay = null;
  function stageIdAt(days) { const w = (days || 0) / 7; return w < 14 ? "t1" : w < 28 ? "t2" : "t3"; }
  function curStage() { const d = gaDaysAt(today()); if (d == null || d < 0) return null; return d > 294 ? "post" : stageIdAt(d); }
  function dayIdx(t) { return (new Date(t).getUTCDay() + 6) % 7; }

  function renderNutri() {
    const el = $("#tab-nutri");
    const cur = curStage();
    if (!nutriStage) nutriStage = cur && cur !== "post" ? cur : "t1";
    if (nutriDay == null) nutriDay = dayIdx(today());
    const S = N.stages.find((x) => x.id === nutriStage);
    const flags = state.nutri.flags;
    const b = bmi(), rule = gainRule();
    let personal = "";
    if (b) {
      personal = b < 18.5 ? "BMI trước mang thai thấp: nên ăn nhỉnh hơn mức gợi ý, ưu tiên đạm và chất béo tốt (cá, trứng, bơ, các loại hạt)."
        : b >= 25 ? "BMI trước mang thai cao: giữ đúng lượng ăn thêm gợi ý, hạn chế đồ ngọt và chiên rán — không cần 'ăn cho hai người'."
        : "BMI trước mang thai bình thường: ăn theo đúng lượng gợi ý là đủ.";
      if (rule) personal += ` Cả thai kỳ nên tăng ${fmtNum(rule.min)}–${fmtNum(rule.maxGain)} kg.`;
    }
    const menu = N.menus[nutriStage][nutriDay];
    const todayI = dayIdx(today());
    const head = `<div class="page-head"><h1>Dinh dưỡng</h1><p class="sub">Thực đơn mẫu và vi chất cần bổ sung theo từng giai đoạn thai kỳ.</p></div>`;
    const seg = `<div class="seg" role="tablist" aria-label="Giai đoạn">${N.stages.map((x) => `<button type="button" role="tab" class="seg-btn" data-stage="${x.id}" aria-selected="${x.id === nutriStage}">${esc(x.label)}${x.id === cur ? '<span class="seg-now">bây giờ</span>' : ""}</button>`).join("")}</div>`;
    const need = `<div class="card">
      <div class="card-title"><h2>🎯 Nhu cầu ${esc(S.label.toLowerCase())}</h2><span class="muted small">${esc(S.weeks)}</span></div>
      <p class="need-kcal">${esc(S.kcal)}</p>
      <div class="kv"><div class="stat"><div class="label">Chất đạm</div><div class="value">${esc(S.protein)}</div></div><div class="stat"><div class="label">Nước</div><div class="value">${esc(S.water)}</div></div></div>
      <div class="focus">${S.focus.map((f) => `<span class="pill">${esc(f)}</span>`).join("")}</div>
      ${personal ? `<p class="alert info small">${esc(personal)}</p>` : ""}
      <ul class="tips">${S.tips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    </div>`;
    const menuCard = `<div class="card">
      <div class="card-title"><h2>🍽️ Thực đơn mẫu</h2><span class="muted small">${esc(S.label)}</span></div>
      <div class="day-chips">${DAY_LABEL.map((d, i) => `<button type="button" class="chip" data-mday="${i}" aria-pressed="${i === nutriDay}">${d}${i === todayI ? " <small>hôm nay</small>" : ""}</button>`).join("")}</div>
      <div class="menu-list">${N.meals.map(([k, label, time]) => `<div class="meal"><div class="meal-when"><b>${label}</b><span>${time}</span></div><div class="meal-what">${esc(menu[k])}</div></div>`).join("")}</div>
      <p class="muted small" style="margin-top:10px">Đổi món tuỳ ý trong cùng nhóm (thịt ↔ cá ↔ trứng ↔ đậu phụ). Thịt, cá, trứng luôn nấu chín kỹ; sữa dùng loại đã tiệt trùng.</p>
    </div>`;
    const adjust = `<div class="card">
      <div class="card-title"><h2>⚙️ Điều chỉnh cho phù hợp</h2></div>
      <div class="chips">${N.flags.map((f) => `<button type="button" class="chip" data-flag="${f.id}" aria-pressed="${flags.includes(f.id)}">${esc(f.label)}</button>`).join("")}</div>
      ${flags.length ? N.flags.filter((f) => flags.includes(f.id)).map((f) => `<div class="adjust"><b>${esc(f.label)}</b><ul class="tips">${f.tips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("") : `<p class="muted small">Chọn tình trạng của bạn (chọn được nhiều) để xem cách điều chỉnh thực đơn.</p>`}
    </div>`;
    const supps = N.supplements.filter((x) => x.stages.includes(nutriStage));
    const suppCard = `<div class="card">
      <div class="card-title"><h2>💊 Vi chất cần bổ sung</h2><span class="muted small">${esc(S.label)}</span></div>
      <div class="supp-list">${supps.map((x) => `<div class="supp${x.core ? " core" : ""}">
        <div class="supp-top"><span class="supp-ic" aria-hidden="true">${x.emoji}</span><div class="supp-name"><b>${esc(x.name)}</b>${x.core ? ' <span class="pill">Thiết yếu</span>' : ""}<div class="supp-dose">${esc(x.dose)}</div></div>
          <label class="check supp-on"><input type="checkbox" data-supp="${x.id}" ${state.supp[x.id] ? "checked" : ""} aria-label="Đang uống ${esc(x.name)}"><span class="small">Đang uống</span></label></div>
        <p class="small">${esc(x.why)}</p><p class="small muted">🕒 ${esc(x.how)}</p>${x.note ? `<p class="small muted">ℹ️ ${esc(x.note)}</p>` : ""}
      </div>`).join("")}</div>
      <p class="muted small" style="margin-top:10px">Bật “Đang uống” để có danh sách tick mỗi ngày ở trang Tổng quan.</p>
    </div>`;
    const matrix = `<div class="card">
      <div class="card-title"><h2>🗓️ Bổ sung theo từng giai đoạn</h2></div>
      <div class="med-table-wrap"><table class="supp-table"><thead><tr><th class="mt-name">Vi chất</th>${N.stageCols.map(([id, l]) => `<th class="${id === cur ? "now" : ""}">${esc(l)}</th>`).join("")}</tr></thead>
      <tbody>${N.supplements.map((x) => `<tr><td class="mt-name"><b>${esc(x.name)}</b><small>${esc(x.dose)}</small></td>${N.stageCols.map(([id]) => `<td class="${id === cur ? "now" : ""}">${x.stages.includes(id) ? '<span class="sdot">●</span>' : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="alert warn small" style="margin-top:12px"><b>Không nên tự dùng</b><ul class="tips">${N.avoid.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <p class="muted small" style="margin-top:8px">Liều tham khảo theo WHO và Bộ Y tế. Hỏi bác sĩ trước khi bắt đầu hoặc đổi loại thuốc bổ.</p>
    </div>`;
    const counts = { ok: 0, limit: 0, avoid: 0, never: 0 };
    FOODS.forEach((f) => counts[f.level]++);
    const eatCard = `<div class="card"><div class="card-title"><h2>🥗 Ăn gì, kiêng gì?</h2><a class="btn sm" href="#foods">Tra cứu</a></div>
      <div class="lv-links">${LEVEL_ORDER.map((lv) => `<button type="button" class="lv-link lvbg-${lv}" data-golevel="${lv}"><span>${LEVEL_ICON[lv]} ${esc(window.FOOD_LEVELS[lv].label)}</span><b>${counts[lv]}</b></button>`).join("")}</div></div>`;
    el.innerHTML = head + seg +
      `<div class="grid grid-2" style="margin-top:14px"><div class="grid">${menuCard}${adjust}</div><div class="grid">${need}${eatCard}</div></div>` +
      `<div class="grid grid-2" style="margin-top:14px">${suppCard}${matrix}</div>`;
  }

  /* ---------- Trang chủ: hôm nay ăn gì, uống gì ---------- */
  function todayMenuHtml(days) {
    const sid = days != null && days >= 0 && days <= 294 ? stageIdAt(days) : "t1";
    const m = N.menus[sid][dayIdx(today())];
    return `<div class="card-title"><h2>🍽️ Hôm nay ăn gì?</h2><a class="btn sm" href="#nutri">Thực đơn</a></div>
      <div class="menu-list compact">${N.meals.map(([k, label]) => `<div class="meal"><div class="meal-when"><b>${label}</b></div><div class="meal-what">${esc(m[k])}</div></div>`).join("")}</div>`;
  }
  function activeMeds(t) {
    const out = [];
    state.visits.forEach((v) => {
      const d0 = parseD(v.date);
      if (d0 == null) return;
      medList(v.meds).forEach((m, i) => {
        const n = parseInt(m.days, 10);
        if (!(n > 0) || t < d0 || t > d0 + (n - 1) * DAY) return;
        out.push({ v, m, i, left: Math.round((d0 + (n - 1) * DAY - t) / DAY) });
      });
    });
    return out;
  }
  function unitOf(qty) { const m = String(qty || "").match(/[A-Za-zÀ-ỹĐđ]+$/); return m ? m[0].toLowerCase() : ""; }
  function todayCardHtml() {
    const t = today(), done = state.taken[isoOf(t)] || {};
    const groups = [];
    const meds = activeMeds(t);
    MED_TIMES.forEach(([k, label]) => {
      const items = meds.filter(({ m }) => m[k]).map(({ v, m, i, left }) => ({
        id: `med:${v.id}:${i}:${k}`, text: `${m.name} · ${m[k]} ${unitOf(m.qty)}`.trim(), sub: [m.use, left ? `còn ${left} ngày` : "ngày cuối"].filter(Boolean).join(" · "),
      }));
      if (items.length) groups.push({ label, items });
    });
    const sup = N.supplements.filter((x) => state.supp[x.id]).map((x) => ({ id: `supp:${x.id}`, text: x.name, sub: x.dose }));
    if (sup.length) groups.push({ label: "Vi chất mỗi ngày", items: sup });
    const title = `<div class="card-title"><h2>✅ Hôm nay uống gì?</h2>`;
    if (!groups.length) return `${title}</div><div class="empty small">Chưa có thuốc hay vi chất nào cần nhắc.<br>Bật “Đang uống” ở tab <a href="#nutri">Dinh dưỡng</a>, hoặc ghi đơn thuốc có số ngày trong <a href="#visits">Sổ khám</a>.</div>`;
    const all = groups.flatMap((g) => g.items);
    const got = all.filter((x) => done[x.id]).length;
    return `${title}<span class="pill ${got === all.length ? "ok" : ""}">${got}/${all.length}</span></div>
      ${groups.map((g) => `<div class="take-group"><div class="take-when">${esc(g.label)}</div>${g.items.map((x) => `<label class="take${done[x.id] ? " on" : ""}"><input type="checkbox" data-take="${esc(x.id)}" ${done[x.id] ? "checked" : ""}><span class="tick" aria-hidden="true"></span><span class="take-text"><b>${esc(x.text)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span></label>`).join("")}</div>`).join("")}`;
  }

  /* ---------- Nhắc lịch: tạo file .ics để thêm vào Lịch điện thoại (có báo trước) ---------- */
  const icsEsc = (x) => String(x || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const icsDay = (t) => isoOf(t).replace(/-/g, "");
  function icsAt(t, minutes) { const d = new Date(t + minutes * 60000); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`; }
  function icsEvent(ev) {
    const L = ["BEGIN:VEVENT", `UID:${ev.uid}@babiboo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`];
    let alarms;
    const tm = /^(\d{1,2}):(\d{2})/.exec(ev.time || "");
    if (tm) {
      const mins = +tm[1] * 60 + +tm[2];
      L.push(`DTSTART:${icsAt(ev.t, mins)}`, `DTEND:${icsAt(ev.t, mins + 60)}`);
      alarms = ["-P1D", "-PT2H"];
    } else {
      L.push(`DTSTART;VALUE=DATE:${icsDay(ev.t)}`, `DTEND;VALUE=DATE:${icsDay(ev.t + DAY)}`);
      alarms = ["-PT4H", "PT7H"]; // 20:00 hôm trước và 7:00 sáng hôm đó
    }
    L.push(`SUMMARY:${icsEsc(ev.title)}`);
    if (ev.place) L.push(`LOCATION:${icsEsc(ev.place)}`);
    if (ev.desc) L.push(`DESCRIPTION:${icsEsc(ev.desc)}`);
    alarms.forEach((a) => L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(ev.title)}`, `TRIGGER:${a}`, "END:VALARM"));
    L.push("END:VEVENT");
    return L;
  }
  function openIcs(events, name) {
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Babiboo//VI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"].concat(...events.map(icsEvent), ["END:VCALENDAR"]).join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios) location.href = url; // Safari mở hộp "Thêm vào Lịch"
    else { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(events.length > 1 ? `Đã tạo ${events.length} lịch nhắc — bấm “Thêm tất cả”` : "Bấm “Thêm vào Lịch” để được nhắc trước");
  }
  function remindVisit(id) {
    const v = state.visits.find((x) => x.id === id);
    const t = v && parseD(v.nextDate);
    if (t == null) { toast("Lần khám này chưa có ngày hẹn"); return; }
    const ga = gaDaysAt(t);
    openIcs([{
      uid: "visit-" + v.id, t, time: v.nextTime,
      title: `🤰 Tái khám thai${ga != null && ga >= 0 ? " – " + gaText(ga) : ""}`,
      place: v.place,
      desc: ["Mang theo sổ khám thai, kết quả xét nghiệm và đơn thuốc cũ.", v.doctor ? "Bác sĩ: " + v.doctor : "", v.notes ? "Lời dặn: " + v.notes : ""].filter(Boolean).join("\n"),
    }], `tai-kham-${v.nextDate}.ics`);
  }
  function remindAll() {
    if (lmp() == null) { toast("Cần nhập ngày dự sinh trước"); return; }
    const t = today();
    const booked = bookedRefs();
    const evs = window.MILESTONES.filter((m) => !booked.has(m.id)).map((m) => ({ m, st: milestoneStatus(m, t) }))
      .filter(({ st }) => st.key === "soon" || st.key === "now")
      .map(({ m, st }) => ({ uid: `${m.id}-${icsDay(lmp())}`, t: Math.max(st.r.start, t + DAY), title: `🤰 ${m.title} (tuần ${fmtWeekRange(m)})`, desc: m.items.join("\n") + `\nKhung thời gian: ${fmt(st.r.start)} – ${fmt(st.r.end)}` }));
    upcomingMine(50).forEach(({ m }) => evs.push(mineEvent(m)));
    const appt = upcomingAppointment();
    if (appt) evs.unshift({ uid: "visit-" + appt.v.id, t: appt.t, time: appt.v.nextTime, title: "🤰 Tái khám thai", place: appt.v.place, desc: "Mang theo sổ khám thai và kết quả cũ." });
    if (!evs.length) { toast("Không còn mốc khám nào phía trước"); return; }
    openIcs(evs, "lich-kham-thai.ics");
  }
  // Gợi ý ngày hẹn theo chu kỳ khám: 4 tuần/lần đến tuần 28, 2 tuần/lần đến 36, sau đó mỗi tuần
  $("#next-suggest").addEventListener("click", () => {
    const d = parseD(formVisit.date.value);
    if (d == null) { toast("Chọn ngày khám trước"); return; }
    const ga = gaDaysAt(d);
    const w = ga == null ? 0 : ga / 7;
    const gap = w < 28 ? 28 : w < 36 ? 14 : 7;
    formVisit.nextDate.value = isoOf(d + gap * DAY);
    autoFilled.delete("nextDate");
    $("#next-note").textContent = `Theo lịch khám định kỳ: ${gap === 28 ? "4 tuần/lần (đến tuần 28)" : gap === 14 ? "2 tuần/lần (tuần 28–36)" : "mỗi tuần (từ tuần 36)"}. Sửa lại nếu bác sĩ hẹn khác.`;
  });

  /* ---------- Ảnh giấy khám: lưu trong IndexedDB, chỉ trên máy này ---------- */
  const PhotoDB = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error("no idb")); return; }
      const r = indexedDB.open("babiboo-photos", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("photos");
      r.onsuccess = () => res(r.result);
      r.onerror = () => { dbp = null; rej(r.error); };
    }));
    const run = (mode, fn) => open().then((db) => new Promise((res, rej) => {
      const tx = db.transaction("photos", mode);
      const req = fn(tx.objectStore("photos"));
      tx.oncomplete = () => res(req && req.result);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error);
    }));
    return {
      get: (id) => run("readonly", (st) => st.get(id)),
      put: (id, v) => run("readwrite", (st) => st.put(v, id)),
      del: (id) => run("readwrite", (st) => st.delete(id)),
      clear: () => run("readwrite", (st) => st.clear()),
    };
  })();
  let formPhotos = [], photosDirty = false;
  const strip = $("#photo-strip");
  function shrinkPhoto(file) {
    return new Promise((res) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => res(b || file), "image/jpeg", 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  }
  function renderPhotoStrip() {
    strip.innerHTML = formPhotos.map((x, i) => `<div class="ph"><img src="${x.url}" alt="Ảnh ${i + 1}" data-pview="${i}"><button type="button" class="ph-del" data-pdel="${i}" aria-label="Xoá ảnh ${i + 1}">✕</button></div>`).join("");
  }
  async function addPhotos(files) {
    for (const f of files) {
      const b = await shrinkPhoto(f);
      if (b) formPhotos.push({ blob: b, url: URL.createObjectURL(b) });
    }
    photosDirty = true;
    renderPhotoStrip();
  }
  function clearFormPhotos() { formPhotos.forEach((x) => URL.revokeObjectURL(x.url)); formPhotos = []; photosDirty = false; renderPhotoStrip(); }
  async function loadFormPhotos(id) {
    try {
      const list = await PhotoDB.get(id);
      if (Array.isArray(list) && editingId === id && !photosDirty) { formPhotos = list.map((b) => ({ blob: b, url: URL.createObjectURL(b) })); renderPhotoStrip(); }
    } catch (e) { /* không mở được kho ảnh */ }
  }
  function savePhotos(id, blobs) {
    (blobs.length ? PhotoDB.put(id, blobs) : PhotoDB.del(id)).catch(() => toast("Không lưu được ảnh trên trình duyệt này"));
  }
  $("#photo-file").addEventListener("change", (e) => { const fs = Array.from(e.target.files || []); e.target.value = ""; if (fs.length) addPhotos(fs); });
  strip.addEventListener("click", (e) => {
    const d = e.target.closest("[data-pdel]");
    if (d) { const [x] = formPhotos.splice(+d.dataset.pdel, 1); if (x) URL.revokeObjectURL(x.url); photosDirty = true; renderPhotoStrip(); return; }
    const v = e.target.closest("[data-pview]");
    if (v) openViewer(formPhotos.map((x) => x.url), +v.dataset.pview);
  });
  const dlgPhoto = $("#dlg-photo");
  let pvList = [], pvAt = 0, pvOwned = [];
  function showPv() {
    $("#pv-img").src = pvList[pvAt] || "";
    $("#pv-count").textContent = `${pvAt + 1} / ${pvList.length}`;
    $("#pv-prev").disabled = pvAt <= 0;
    $("#pv-next").disabled = pvAt >= pvList.length - 1;
  }
  function openViewer(urls, at = 0, owned = []) {
    pvOwned.forEach((u) => URL.revokeObjectURL(u));
    pvOwned = owned; pvList = urls; pvAt = at;
    showPv();
    if (!dlgPhoto.open) dlgPhoto.showModal();
  }
  async function viewVisitPhotos(id) {
    try {
      const list = await PhotoDB.get(id);
      if (!Array.isArray(list) || !list.length) { toast("Ảnh không có trên máy này"); return; }
      const urls = list.map((b) => URL.createObjectURL(b));
      openViewer(urls, 0, urls);
    } catch (e) { toast("Không mở được ảnh"); }
  }
  $("#pv-prev").addEventListener("click", () => { if (pvAt > 0) { pvAt--; showPv(); } });
  $("#pv-next").addEventListener("click", () => { if (pvAt < pvList.length - 1) { pvAt++; showPv(); } });
  $("#pv-close").addEventListener("click", () => dlgPhoto.close());
  dlgPhoto.addEventListener("click", (e) => { if (e.target === dlgPhoto) dlgPhoto.close(); });
  dlgPhoto.addEventListener("close", () => { pvOwned.forEach((u) => URL.revokeObjectURL(u)); pvOwned = []; });


  /* ---------- Mốc khám tự thêm ---------- */
  const MINE_SUGG = ["Xét nghiệm NIPT", "Double test", "Triple test", "Siêu âm 4D", "Siêu âm hình thái học", "Nghiệm pháp dung nạp glucose (OGTT)", "Xét nghiệm máu", "Xét nghiệm nước tiểu", "Tiêm phòng cúm", "Tiêm uốn ván", "Tiêm ho gà (Tdap)", "Đo monitor tim thai (NST)", "Khám răng", "Lớp học tiền sản", "Tái khám"];
  const MINE_CHIPS = ["Xét nghiệm NIPT", "Siêu âm 4D", "Tiêm phòng cúm", "Xét nghiệm máu", "Lớp học tiền sản"];
  function mineDated() {
    return state.mine.map((m) => ({ m, t: parseD(m.date) })).filter((x) => x.t != null)
      .sort((a, b) => a.t - b.t || String(a.m.time || "").localeCompare(String(b.m.time || "")));
  }
  function upcomingMine(n) { const t = today(); return mineDated().filter((x) => x.t >= t && !x.m.done && !(x.m.ref && state.done[x.m.ref])).slice(0, n); }
  function bookedRefs() { return new Set(upcomingMine(99).map((x) => x.m.ref).filter(Boolean)); }
  function mineStatus(m, at, t) {
    if (m.done) return { key: "done", label: "Đã khám" };
    if (at < t) return { key: "missed", label: "Đã qua" };
    if (at === t) return { key: "now", label: "Hôm nay" };
    return { key: "soon", label: relDays(Math.round((at - t) / DAY)) };
  }
  function mineItemHtml({ m, t: at }, t, i) {
    const st = mineStatus(m, at, t);
    const ga = gaDaysAt(at);
    const when = [`${WEEKDAY[new Date(at).getUTCDay()]}, ${fmt(at)}`, m.time ? esc(m.time) : "", m.place ? esc(m.place) : ""].filter(Boolean).join(" · ");
    const canRemind = !m.done && at >= t;
    return `<li class="tl-item mine ${st.key} ${at < t ? "past" : ""}" style="--i:${i}">
        <span class="tl-dot">${m.done ? "✓" : "📌"}</span>
        <div class="tl-card">
          <div class="tl-head">
            <div>
              <div class="tl-week">${ga != null && ga >= 0 && ga <= 320 ? gaText(ga) + " · " : ""}Mốc của bạn</div>
              <h3>${esc(m.title)}</h3>
              <div class="tl-date">${when}</div>
            </div>
            <span class="status ${st.key}">${esc(st.label)}</span>
          </div>
          ${m.note ? `<p class="tl-note">${esc(m.note)}</p>` : ""}
          <div class="tl-actions">
            <label class="check"><input type="checkbox" data-mine-done="${esc(m.id)}" ${m.done ? "checked" : ""}> Đã khám</label>
            <span class="btn-row">
              ${canRemind ? `<button class="btn sm" type="button" data-mine-remind="${esc(m.id)}" aria-label="Thêm nhắc vào Lịch">🔔 Nhắc</button>` : ""}
              <button class="btn sm" type="button" data-mine-edit="${esc(m.id)}">✏️ Sửa</button>
            </span>
          </div>
        </div>
      </li>`;
  }
  function mineEvent(m) {
    return { uid: "mine-" + m.id, t: parseD(m.date), time: m.time, title: "🤰 " + m.title, place: m.place, desc: m.note || "Mốc khám thai bạn tự thêm trong Babiboo." };
  }
  function remindMine(id) {
    const m = state.mine.find((x) => x.id === id);
    if (!m || parseD(m.date) == null) { toast("Mốc này chưa có ngày"); return; }
    openIcs([mineEvent(m)], `moc-kham-${m.date}.ics`);
  }

  const dlgMine = $("#dlg-mine");
  const formMine = $("#form-mine");
  let editingMine = null;
  $("#mine-sugg").innerHTML = [...new Set(MINE_SUGG.concat(window.MILESTONES.map((m) => m.title)))].map((s) => `<option value="${esc(s)}">`).join("");
  $("#mine-chips").innerHTML = MINE_CHIPS.map((s) => `<button type="button" class="chip" data-mine-chip="${esc(s)}">${esc(s)}</button>`).join("");
  $("#mine-chips").addEventListener("click", (e) => {
    const c = e.target.closest("[data-mine-chip]");
    if (!c) return;
    formMine.title.value = c.dataset.mineChip;
    formMine.date.focus();
  });
  function syncMineGa() {
    const d = parseD(formMine.date.value);
    const ga = d == null ? null : gaDaysAt(d);
    const base = editingRef ? window.MILESTONES.find((x) => x.id === editingRef) : null;
    const win = base && lmp() != null ? ` Khung khuyến nghị: ${fmt(milestoneRange(base).start)} – ${fmt(milestoneRange(base).end)}.` : "";
    $("#mine-ga").textContent = (ga != null && ga >= 0 && ga <= 320 ? `Lúc đó thai được ${gaText(ga)}.` : "") + win;
  }
  formMine.date.addEventListener("input", syncMineGa);
  let editingRef = "";
  function openMine(id, ref) {
    const m = id ? state.mine.find((x) => x.id === id) : null;
    editingMine = m ? m.id : null;
    editingRef = m ? m.ref || "" : ref || "";
    const base = editingRef ? window.MILESTONES.find((x) => x.id === editingRef) : null;
    $("#mine-title").textContent = base ? (m ? "Sửa lịch hẹn" : "Đặt ngày hẹn") : m ? "Sửa mốc khám" : "Thêm mốc khám";
    ["title", "date", "time", "place", "note"].forEach((k) => { formMine[k].value = m && m[k] ? m[k] : ""; });
    if (!m && base) formMine.title.value = base.title;
    formMine.remind.checked = !m;
    $("#mine-remind-row").hidden = false;
    $("#mine-del").hidden = !m;
    $("#mine-del").textContent = base ? "Xoá lịch hẹn" : "Xoá mốc";
    $("#mine-chips").hidden = !!(m || base);
    $("#mine-error").hidden = true;
    syncMineGa();
    dlgMine.showModal();
  }
  formMine.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("#mine-error");
    const title = formMine.title.value.trim();
    const date = formMine.date.value;
    if (!title) { err.textContent = "Nhập tên mốc khám."; err.hidden = false; formMine.title.focus(); return; }
    if (parseD(date) == null) { err.textContent = "Chọn ngày cho mốc này."; err.hidden = false; formMine.date.focus(); return; }
    const old = editingMine ? state.mine.find((x) => x.id === editingMine) : null;
    const m = {
      id: old ? old.id : "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title, date,
      time: formMine.time.value || "",
      place: formMine.place.value.trim(),
      note: formMine.note.value.trim(),
      done: old ? !!old.done : false,
      ref: editingRef,
    };
    if (old) state.mine[state.mine.indexOf(old)] = m; else state.mine.push(m);
    save();
    closeSheet(dlgMine);
    toast(old ? "Đã sửa mốc khám" : "Đã thêm mốc khám");
    render(currentTab());
    if (formMine.remind.checked && parseD(date) >= today()) setTimeout(() => remindMine(m.id), 450);
  });
  $("#mine-del").addEventListener("click", () => {
    const m = state.mine.find((x) => x.id === editingMine);
    if (!m || !confirm(`Xoá mốc “${m.title}”?`)) return;
    state.mine = state.mine.filter((x) => x !== m);
    save();
    closeSheet(dlgMine);
    toast("Đã xoá mốc khám");
    render(currentTab());
  });


  /* ---------- Tự cập nhật: app ngoài màn hình chính (iPhone) hay giữ bản cũ ---------- */
  const APP_V = ($('meta[name="app-version"]') || {}).content || "";
  (() => {
    const v = $("#app-ver");
    if (v && APP_V) v.textContent = `· bản ${APP_V.slice(6, 8)}/${APP_V.slice(4, 6)}${APP_V.slice(8)}`;
  })();
  let lastCheck = 0;
  async function checkUpdate() {
    if (!APP_V || Date.now() - lastCheck < 60000 || !/^https?:/.test(location.protocol)) return;
    lastCheck = Date.now();
    try {
      const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) return;
      const { v } = await r.json();
      if (!v || v === APP_V) return;
      // Tránh tải lại liên tục nếu máy vẫn trả bản cũ
      if (sessionStorage.getItem("babiboo:upd") === v) return;
      sessionStorage.setItem("babiboo:upd", v);
      // Đang mở bảng nhập liệu thì không tải lại, chờ lần sau
      if ($$("dialog[open]").length) { lastCheck = 0; sessionStorage.removeItem("babiboo:upd"); return; }
      location.replace(location.pathname + "?v=" + v + location.hash);
    } catch (e) { /* không có mạng: dùng bản hiện tại */ }
  }
  checkUpdate();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) checkUpdate(); });

  /* ---------- Sự kiện chung ---------- */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-action]");
    if (a && a.tagName !== "FORM") {
      const act = a.dataset.action;
      if (act === "profile") openProfile();
      else if (act === "add-visit") openVisit();
      else if (act === "export") exportData();
      else if (act === "import") $("#import-file").click();
      else if (act === "remind-all") remindAll();
      else if (act === "add-mine") openMine();
      else if (act === "reset") {
        if (confirm("Xoá toàn bộ thông tin thai kỳ, lịch khám đã đánh dấu và sổ khám trên máy này? Không thể hoàn tác.")) {
          state = blank(); save(); viewWeek = null; PhotoDB.clear().catch(() => {}); toast("Đã xoá dữ liệu"); render(currentTab());
        }
      }
      return;
    }
    const wk = e.target.closest("[data-week]");
    if (wk) {
      const cur = Math.floor(gaDaysAt(today()) / 7);
      const prev = viewWeek;
      viewWeek = wk.dataset.week === "now" ? Math.max(4, Math.min(40, cur)) : Math.max(4, Math.min(40, viewWeek + Number(wk.dataset.week)));
      const card = $("#baby-card");
      if (card && prev !== viewWeek) {
        card.innerHTML = `<div class="swap" style="--dir:${viewWeek > prev ? 16 : -16}px">${babyCardHtml(cur)}</div>`;
      }
      return;
    }
    const q = e.target.closest("[data-quick]");
    if (q) { goSearch(q.dataset.quick); return; }
    const bkb = e.target.closest("[data-book]");
    if (bkb) { openMine(null, bkb.dataset.book); return; }
    const me = e.target.closest("[data-mine-edit]");
    if (me) { openMine(me.dataset.mineEdit); return; }
    const mr = e.target.closest("[data-mine-remind]");
    if (mr) { remindMine(mr.dataset.mineRemind); return; }
    const rm = e.target.closest("[data-remind]");
    if (rm) { remindVisit(rm.dataset.remind); return; }
    const ph = e.target.closest("[data-photos]");
    if (ph) { viewVisitPhotos(ph.dataset.photos); return; }
    const st = e.target.closest("[data-stage]");
    if (st) { nutriStage = st.dataset.stage; renderNutri(); return; }
    const md = e.target.closest("[data-mday]");
    if (md) { nutriDay = +md.dataset.mday; renderNutri(); return; }
    const fl = e.target.closest("[data-flag]");
    if (fl) {
      const f = fl.dataset.flag, list = state.nutri.flags;
      state.nutri.flags = list.includes(f) ? list.filter((x) => x !== f) : list.concat(f);
      save(); renderNutri(); return;
    }
    const gl = e.target.closest("[data-golevel]");
    if (gl) { foodState.q = ""; foodState.group = "all"; foodState.level = gl.dataset.golevel; if (currentTab() === "foods") renderFoods(); else location.hash = "#foods"; return; }
    const ed = e.target.closest("[data-edit]");
    if (ed) { openVisit(ed.dataset.edit); return; }
    const del = e.target.closest("[data-del]");
    if (del) {
      const v = state.visits.find((x) => x.id === del.dataset.del);
      if (v && confirm(`Xoá lần khám ngày ${fmt(parseD(v.date))}?`)) {
        state.visits = state.visits.filter((x) => x.id !== v.id); save(); PhotoDB.del(v.id).catch(() => {}); toast("Đã xoá lần khám"); render(currentTab());
      }
    }
  });
  document.addEventListener("change", (e) => {
    const sp = e.target.closest("[data-supp]");
    if (sp) { if (sp.checked) state.supp[sp.dataset.supp] = true; else delete state.supp[sp.dataset.supp]; save(); toast(sp.checked ? "Đã thêm vào danh sách uống hằng ngày" : "Đã bỏ khỏi danh sách"); return; }
    const tk = e.target.closest("[data-take]");
    if (tk) {
      const key = isoOf(today());
      const day = (state.taken[key] = state.taken[key] || {});
      if (tk.checked) day[tk.dataset.take] = true; else delete day[tk.dataset.take];
      const cut = isoOf(today() - 60 * DAY);
      Object.keys(state.taken).forEach((k) => { if (k < cut) delete state.taken[k]; });
      save();
      const card = $("#today-card");
      if (card) card.innerHTML = todayCardHtml();
      return;
    }
    const md = e.target.closest("[data-mine-done]");
    if (md) {
      const m = state.mine.find((x) => x.id === md.dataset.mineDone);
      if (m) { m.done = md.checked; save(); renderSchedule(); }
      return;
    }
    const c = e.target.closest("[data-done]");
    if (!c) return;
    if (c.checked) state.done[c.dataset.done] = true; else delete state.done[c.dataset.done];
    save();
    renderSchedule();
  });
  document.addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-action=quick-search]");
    if (!f) return;
    e.preventDefault();
    goSearch(f.q.value);
  });
  function goSearch(q) {
    foodState.q = q || ""; foodState.level = "all"; foodState.group = "all";
    if (currentTab() === "foods") renderFoods(); else location.hash = "#foods";
  }

  window.addEventListener("hashchange", showTab);
  window.addEventListener("storage", (e) => { if (e.key === KEY) { state = load(); render(currentTab()); } });

  /* ---------- Sáng / tối ---------- */
  const THEME_KEY = "babiboo:theme";
  const darkMq = window.matchMedia("(prefers-color-scheme: dark)");
  function effectiveTheme() {
    const t = document.documentElement.getAttribute("data-theme");
    return t === "light" || t === "dark" ? t : darkMq.matches ? "dark" : "light";
  }
  function syncThemeUi() {
    const dark = effectiveTheme() === "dark";
    const b = $("#theme-btn");
    b.classList.toggle("is-dark", dark);
    b.setAttribute("aria-label", dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối");
    b.title = dark ? "Giao diện sáng" : "Giao diện tối";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0b0a0d" : "#f4eef3");
  }
  $("#theme-btn").addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      syncThemeUi();
      moveLens(true);
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce) document.startViewTransition(apply);
    else {
      document.documentElement.classList.add("theme-fade");
      apply();
      setTimeout(() => document.documentElement.classList.remove("theme-fade"), 450);
    }
    toast(next === "dark" ? "🌙 Giao diện tối" : "☀️ Giao diện sáng");
  });
  if (darkMq.addEventListener) darkMq.addEventListener("change", syncThemeUi);
  syncThemeUi();

  setupFoods();
  measureTabs();
  showTab(true);
  lensAt = null;
  moveLens(true);

  /* ---------- Đồng hồ FPS: thêm ?fps vào địa chỉ để đo trên máy thật ---------- */
  if (/[?&]fps\b/.test(location.search)) {
    const m = document.createElement("div");
    m.className = "fps-meter";
    document.body.appendChild(m);
    let frames = 0, last = performance.now(), worst = 0, prev = last, peak = 0;
    const loop = (now) => {
      frames++;
      worst = Math.max(worst, now - prev);
      prev = now;
      if (now - last >= 500) {
        const fps = Math.round((frames * 1000) / (now - last));
        peak = Math.max(peak, fps);
        m.className = "fps-meter " + (fps >= peak * 0.9 ? "good" : fps >= peak * 0.7 ? "mid" : "bad");
        m.innerHTML = `<b>${fps}</b> fps (max ${peak})\nchậm nhất ${worst.toFixed(1)} ms`;
        frames = 0; last = now; worst = 0;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
