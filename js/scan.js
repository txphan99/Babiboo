/*
 * Đọc chữ từ ảnh sổ khám / phiếu siêu âm / đơn thuốc (Tesseract.js, chạy ngay trên trình duyệt)
 * và phân tích văn bản thành các trường của một lần khám.
 * Ảnh không được gửi lên máy chủ nào; chỉ thư viện và bộ dữ liệu tiếng Việt được tải từ CDN ở lần đầu.
 */
(function () {
  "use strict";

  const TESS_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  let loading = null;
  let workerPromise = null;
  let progressCb = null;

  function loadLib() {
    if (window.Tesseract) return Promise.resolve();
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = TESS_URL;
        s.async = true;
        s.crossOrigin = "anonymous";
        s.onload = () => resolve();
        s.onerror = () => { loading = null; reject(new Error("Không tải được thư viện đọc chữ")); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  function getWorker() {
    if (!workerPromise) {
      workerPromise = loadLib()
        .then(() => window.Tesseract.createWorker("vie", 1, { logger: (m) => progressCb && progressCb(m) }))
        .catch((e) => { workerPromise = null; throw e; });
    }
    return workerPromise;
  }

  /* Thu nhỏ ảnh quá lớn, phóng ảnh quá nhỏ, chuyển xám + tăng tương phản cho dễ đọc */
  function prepImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight;
          const longest = Math.max(w, h);
          const scale = longest > 2400 ? 2400 / longest : longest < 1100 ? 1.8 : 1;
          const c = document.createElement("canvas");
          c.width = Math.round(w * scale);
          c.height = Math.round(h * scale);
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, c.width, c.height);
          if ("filter" in ctx) ctx.filter = "grayscale(1) contrast(1.3)";
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c);
        } catch (e) { reject(e); }
        finally { URL.revokeObjectURL(url); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Không mở được ảnh")); };
      img.src = url;
    });
  }

  async function recognize(file, onProgress) {
    progressCb = onProgress || null;
    try {
      const worker = await getWorker();
      const canvas = await prepImage(file);
      const { data } = await worker.recognize(canvas);
      return String(data && data.text || "").normalize("NFC");
    } finally {
      progressCb = null;
    }
  }

  /* ================= Phân tích văn bản ================= */

  // Bỏ dấu, giữ nguyên độ dài chuỗi để dùng chung chỉ số với văn bản gốc.
  function foldChar(c) {
    const b = c.normalize("NFD").replace(/[̀-ͯ]/g, "");
    const r = (b || c).replace(/[đĐ]/g, "d").toLowerCase();
    return r.length ? r[0] : c;
  }
  function fold(s) { let o = ""; for (let i = 0; i < s.length; i++) o += foldChar(s[i]); return o; }
  // Sửa lỗi OCR hay gặp trong số: chữ o/O lẫn giữa các chữ số, dấu phẩy thập phân
  function fixDigits(s) { return s.replace(/(\d)[oO](?=\d)/g, "$10").replace(/(\d)[oO]\b/g, "$10").replace(/\b[oO](\d)/g, "0$1"); }
  const toNum = (s) => { const n = parseFloat(String(s).replace(",", ".")); return Number.isFinite(n) ? n : null; };
  const pad = (n) => String(n).padStart(2, "0");

  function mkDate(d, m, y) {
    d = +d; m = +m; y = +y;
    if (y < 100) y += 2000;
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2015 && y <= 2045)) return null;
    const t = Date.UTC(y, m - 1, d);
    if (new Date(t).getUTCDate() !== d) return null;
    return `${y}-${pad(m)}-${pad(d)}`;
  }
  function datesIn(f) {
    const out = [];
    let m;
    const re1 = /ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})\s*nam\s*(\d{4})/g;
    while ((m = re1.exec(f))) { const d = mkDate(m[1], m[2], m[3]); if (d) out.push({ iso: d, i: m.index }); }
    const re2 = /(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4}|\d{2})(?!\d)/g;
    while ((m = re2.exec(f))) { const d = mkDate(m[1], m[2], m[3]); if (d) out.push({ iso: d, i: m.index }); }
    return out.sort((a, b) => a.i - b.i);
  }
  function addDays(iso, n) {
    const [y, m, d] = iso.split("-").map(Number);
    const t = new Date(Date.UTC(y, m - 1, d) + n * 86400000);
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
  }
  function titleCase(s) {
    if (s !== s.toUpperCase()) return s;
    return s.toLowerCase().replace(/(^|\s)(\S)/g, (a, sp, ch) => sp + ch.toUpperCase());
  }
  function cleanLine(s) { return s.replace(/[|_~]{2,}/g, " ").replace(/\s{2,}/g, " ").replace(/^[\s.:;,\-–•*]+/, "").trim(); }

  const RE = {
    next: /(tai kham|hen kham|ngay hen|hen tai|kham lai|lich hen|hen gap)/,
    excludeDate: /(sinh|\bns\b|kinh cuoi|\bkcc\b|\bdkkc\b|\bedd\b|\blmp\b|du kien sinh)/,
    visit: /(ngay kham|ngay vao|ngay tiep nhan|ngay sieu am|ngay xet nghiem|ngay lap|ngay chi dinh)/,
    place: /(benh vien|\bbv\b|phong kham|\bpk\b|trung tam y te|\bttyt\b|khoa san|tram y te|hospital|clinic|medical)/,
    doctor: /(bac si|\bbs\b|\bbs\.|\bbsck|\bths\.?\s?bs|\bts\.?\s?bs|\bpgs)/,
    momWeight: /(can nang|\bcn\b|trong luong|\bp\s*[:=])/,
    notMom: /(thai|uoc tinh|\befw\b|\bbe\b|du kien|\bulct\b|\bcnut\b|truoc mang|truoc khi)/,
    bp: /(huyet ap|\bha\b|\bbp\b|mm\s*hg)/,
    fhr: /(tim thai|nhip tim thai|\bfhr\b|\bfhb\b|\btt\s*[:=])/,
    efw: /(uoc tinh|\befw\b|\bctu\b|\bulct\b|\bcnut\b|can nang thai|trong luong thai|can nang du kien|can nang be|can nang cua be)/,
    tests: /(sieu am|xet nghiem|ket qua|ket luan|chan doan|do mo da gay|\bnt\b|double ?test|triple ?test|\bnipt\b|\bbpd\b|\bfl\b|\bac\b|\bhc\b|\bcrl\b|chi so oi|\bafi\b|nuoc oi|banh nhau|nhau bam|ngoi thai|ngoi dau|ngoi mong|co tu cung|glucose|\bogtt\b|duong huyet|hemoglobin|\bhgb\b|\bhb\b|protein|nuoc tieu|\bgbs\b|lien cau|tuoi thai|mot thai|song thai|tim thai|doppler|nguy co|dong mach|tui thai|phoi thai|hinh thai)/,
    notes: /(loi dan|dan do|\bdan\s*:|chu y|luu y|nghi ngoi|han che|tranh |kieng|an uong|uong nhieu nuoc|den vien ngay|dau hieu|theo doi|tap the duc|di bo|ngu nghieng|dem cu dong)/,
    medHead: /^(?:\d+[.)]\s*)?(don thuoc|toa thuoc|thuoc dieu tri|thuoc dung|thuoc ke|thuoc uong|ke don|chi dinh thuoc|thuoc\s*[:\-]|thuoc$|\brx\b)/,
    otherHead: /^(?:\d+[.)]\s*)?(loi dan|dan do|tai kham|hen\b|ngay\s*\d{1,2}\s*thang|ngay kham|ngay hen|bac si|\bbs\b|chan doan|ket luan|ket qua|sieu am|xet nghiem|cong khoan|tong|ghi chu|chu y|luu y|nguoi ke|ky ten)/,
    dose: /(\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|ug|ui|iu|ml)\b|\b\d+\s*(?:vien|goi|ong|lo|chai|hop|tuyp|vi)\b|\bx\s*\d+|\bsl\s*[:.]?\s*\d+|so luong)/,
    usage: /(\buong\b|ngay\s*\d+\s*lan|moi ngay|\d+\s*lan\s*\/?\s*ngay|\bsang\b|\btrua\b|\bchieu\b|\btoi\b|truoc an|sau an|luc doi|\bngam\b|dat am dao|dat duoi luoi|\bboi\b|\btiem\b|\bngay\s*\d+\s*(?:vien|goi|ong))/,
    medName: /(\bsat\b|folic|canxi|calci|calcium|\bdha\b|omega|vitamin|\bvit\b|elevit|obimin|pregnacare|blackmores|ferrovit|tardyferon|ferlatum|fogyma|hemopoly|duphaston|utrogestan|progesteron|cyclogest|crinone|magne|magnesi|aspirin|aspegic|spasfon|no-?spa|drotaverin|paracetamol|efferalgan|panadol|hapacol|metformin|insulin|nifedipin|methyldopa|dopegyt|labetalol|cefalexin|cefuroxim|amoxicillin|augmentin|\bzinc\b|\bkem\b|\biod\b|i-?ot|men vi sinh|probiotic|lactobacillus|enterogermina|smecta|duphalac|forlax|gaviscon|maalox|domperidon|motilium|ondansetron|\bb6\b|\bb12\b|siro|lovenox|enoxaparin|heparin)/,
  };

  function parse(rawText) {
    const text = fixDigits(String(rawText || "").normalize("NFC"));
    const lines = text.split(/\r?\n/).map(cleanLine).filter((l) => l.length > 1);
    const F = lines.map(fold);
    const out = {};
    const used = new Set();

    /* ---- Ngày khám & ngày hẹn ---- */
    let visit = null, next = null;
    F.forEach((f, i) => {
      if (visit || RE.next.test(f) || RE.excludeDate.test(f)) return;
      if (RE.visit.test(f)) { const d = datesIn(f)[0]; if (d) visit = d.iso; }
    });
    if (!visit) {
      // ngày ký cuối phiếu ("Ngày 01 tháng 12 năm 2026") thường là ngày khám
      for (let i = F.length - 1; i >= 0 && !visit; i--) {
        if (RE.next.test(F[i]) || RE.excludeDate.test(F[i])) continue;
        const m = /ngay\s*\d{1,2}\s*thang/.test(F[i]) ? datesIn(F[i])[0] : null;
        if (m) visit = m.iso;
      }
    }
    if (!visit) {
      for (let i = 0; i < F.length && !visit; i++) {
        if (RE.next.test(F[i]) || RE.excludeDate.test(F[i])) continue;
        const d = datesIn(F[i])[0];
        if (d) visit = d.iso;
      }
    }
    F.forEach((f, i) => {
      if (next || !RE.next.test(f)) return;
      const same = datesIn(f)[0];
      if (same) { next = same.iso; return; }
      const rel = f.match(/sau\s*(\d{1,2})\s*(tuan|ngay|thang)/);
      if (rel && visit) { next = addDays(visit, +rel[1] * (rel[2] === "tuan" ? 7 : rel[2] === "thang" ? 30 : 1)); return; }
      const nl = F[i + 1] && !RE.excludeDate.test(F[i + 1]) ? datesIn(F[i + 1])[0] : null;
      if (nl) next = nl.iso;
    });
    if (visit) out.date = visit;
    if (next && (!visit || next > visit)) out.nextDate = next;

    /* ---- Nơi khám ---- */
    for (let i = 0; i < lines.length; i++) {
      if (!RE.place.test(F[i]) || /^(so y te|bo y te)/.test(F[i])) continue;
      let s = lines[i];
      const c = s.indexOf(":");
      if (c > -1 && c < 20 && /(noi|co so|don vi|benh vien)/.test(F[i].slice(0, c))) s = s.slice(c + 1);
      s = cleanLine(s).slice(0, 80);
      if (s.length >= 4) { out.place = titleCase(s); used.add(i); break; }
    }

    /* ---- Bác sĩ ---- */
    for (let i = 0; i < lines.length && !out.doctor; i++) {
      const f = F[i];
      const m = f.match(/(?:\b(?:ths|ts|pgs|gs)\.?\s*)?(?:bac si|\bbsck\s*i{0,2}|\bbs)\.?\s*(?:ck\s*i{1,2}\.?\s*)?(?:dieu tri|kham benh|kham|phu trach|chi dinh|sieu am)?\s*[:.\-]?\s*/);
      if (!m) continue;
      let name = cleanLine(lines[i].slice(m.index + m[0].length));
      if (name.length < 4 && lines[i + 1]) {
        const cand = cleanLine(lines[i + 1].replace(/^(?:ths|ts|bs|bsck\s*i*)\.?\s*/i, ""));
        if (/^[^\d:]{4,40}$/.test(cand) && cand.split(/\s+/).length >= 2 && cand.split(/\s+/).length <= 5) name = cand;
      }
      name = name.replace(/[^A-Za-zÀ-ỹĐđ\s.]/g, "").replace(/\s{2,}/g, " ").trim();
      const words = name.split(/\s+/).filter(Boolean);
      if (words.length >= 2 && words.length <= 6 && name.length <= 50) { out.doctor = "BS. " + titleCase(name); used.add(i); }
    }

    /* ---- Cân nặng mẹ ---- */
    for (let i = 0; i < F.length && out.momWeight == null; i++) {
      const f = F[i];
      if (!RE.momWeight.test(f) || RE.notMom.test(f)) continue;
      const m = f.match(/(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:kg|kilo)?/);
      const n = m && toNum(m[1]);
      if (n >= 35 && n <= 150) out.momWeight = n;
    }
    for (let i = 0; i < F.length && out.momWeight == null; i++) {
      if (RE.notMom.test(F[i])) continue;
      const m = F[i].match(/(\d{2,3}(?:[.,]\d)?)\s*kg\b/);
      const n = m && toNum(m[1]);
      if (n >= 35 && n <= 150) out.momWeight = n;
    }

    /* ---- Huyết áp ---- */
    for (let i = 0; i < F.length && out.bpSys == null; i++) {
      if (!RE.bp.test(F[i])) continue;
      const m = F[i].match(/(\d{2,3})\s*[\/|\\]\s*(\d{2,3})/);
      if (!m) continue;
      const s = +m[1], d = +m[2];
      if (s >= 70 && s <= 220 && d >= 40 && d <= 140 && s > d) { out.bpSys = s; out.bpDia = d; }
    }

    /* ---- Tim thai ---- */
    for (let i = 0; i < F.length && out.fhr == null; i++) {
      const f = F[i];
      let n = null;
      if (RE.fhr.test(f)) {
        const after = f.slice(f.search(RE.fhr));
        const m = after.match(/(\d{2,3})(?!\s*(?:mm|cm|tuan))/);
        n = m && +m[1];
      } else if (!/mach/.test(f)) {
        const m = f.match(/(\d{2,3})\s*(?:l\s*\/\s*ph?|lan\s*\/\s*phut|nhip\s*\/\s*phut|ck\s*\/\s*ph?|bpm)/);
        n = m && +m[1];
      }
      if (n >= 90 && n <= 200) out.fhr = n;
    }

    /* ---- Cân nặng ước tính của bé ---- */
    for (let i = 0; i < F.length && out.efw == null; i++) {
      const f = F[i];
      if (!RE.efw.test(f)) continue;
      const after = f.slice(f.search(RE.efw));
      const m = after.match(/(\d{1,2}[.,]\d{3}|\d+(?:[.,]\d+)?)\s*(kg|gr|gram|g)?\b/);
      if (!m) continue;
      let raw = m[1], unit = m[2] || "";
      let n;
      if (/^\d{1,2}[.,]\d{3}$/.test(raw) && unit !== "kg") n = +raw.replace(/[.,]/, "");
      else n = toNum(raw);
      if (unit === "kg" || (n != null && n < 10)) n = Math.round(n * 1000);
      if (n >= 5 && n <= 6000) out.efw = Math.round(n);
    }

    /* ---- Thuốc ---- */
    const meds = [];
    let inMed = false;
    const isMeasure = (f) => RE.tests.test(f) || RE.efw.test(f) || (RE.momWeight.test(f) && /kg/.test(f)) || RE.bp.test(f);
    for (let i = 0; i < lines.length; i++) {
      const f = F[i];
      if (RE.medHead.test(f)) {
        inMed = true;
        used.add(i);
        const rest = cleanLine(lines[i].replace(/^[^:]*:/, ""));
        if (rest && rest !== lines[i] && rest.length > 2) meds.push(rest);
        continue;
      }
      if (RE.otherHead.test(f) && !RE.medName.test(f)) { inMed = false; continue; }
      if (isMeasure(f) && !RE.medName.test(f)) continue;
      const hasName = RE.medName.test(f), hasDose = RE.dose.test(f), hasUse = RE.usage.test(f);
      const line = cleanLine(lines[i].replace(/^\s*(?:\d{1,2}\s*[.)\/\-]|[-•*+])\s*/, ""));
      if (!line) continue;
      if (meds.length && hasUse && !hasName && !/^\d{1,2}\s*[.)]/.test(lines[i]) && line.length < 90 && (inMed || used.has(i - 1))) {
        meds[meds.length - 1] += " — " + line;
        used.add(i);
        continue;
      }
      if ((inMed && (hasName || hasDose || hasUse || /^[A-Z]/.test(line))) || (hasName && (hasDose || hasUse)) || (hasDose && hasUse)) {
        meds.push(line);
        used.add(i);
      }
    }
    if (meds.length) out.meds = meds.slice(0, 15).join("\n");

    /* ---- Kết quả & lời dặn ---- */
    const tests = [], notes = [];
    let inNotes = false;
    for (let i = 0; i < lines.length; i++) {
      const f = F[i];
      if (/^(loi dan|dan do|chu y|luu y|ghi chu)/.test(f)) inNotes = true;
      else if (RE.medHead.test(f) || /^(ket qua|ket luan|chan doan|sieu am|xet nghiem|bac si|\bbs\b|ngay\s*\d)/.test(f)) inNotes = false;
      if (/^ngay\s*\d{1,2}\s*thang/.test(f) || /^(bac si|nguoi ke|ky ten)/.test(f)) continue;
      if (used.has(i)) continue;
      if (RE.tests.test(f) && !inNotes) tests.push(lines[i]);
      else if (inNotes || RE.notes.test(f) || RE.next.test(f)) notes.push(lines[i]);
    }
    if (tests.length) out.tests = tests.slice(0, 20).join("\n");
    if (notes.length) out.notes = notes.slice(0, 15).join("\n");

    return out;
  }

  window.BabibooScan = { recognize, parse, preload: () => getWorker() };
})();
