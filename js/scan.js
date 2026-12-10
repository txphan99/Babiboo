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
        .then(async (w) => {
          // giữ khoảng trắng giữa các cột (Sáng/Trưa/Chiều/Tối), báo đúng độ phân giải cho bộ đọc
          try { await w.setParameters({ preserve_interword_spaces: "1", user_defined_dpi: "300" }); } catch (e) { /* bỏ qua */ }
          return w;
        })
        .catch((e) => { workerPromise = null; throw e; });
    }
    return workerPromise;
  }

  /*
   * Chuẩn bị ảnh cho dễ đọc (chạy được cả trên Safari iPhone, không cần ctx.filter):
   * 1. Đưa về cỡ chữ bộ đọc thích nhất (cạnh dài ~2400 px, ảnh nhỏ thì phóng to).
   * 2. Chuyển xám, ước lượng nền (thu nhỏ rồi phóng lại = làm mờ) và chia cho nền
   *    → xoá bóng đổ, chỗ tối chỗ sáng khi chụp bằng điện thoại.
   * 3. Kéo giãn tương phản để chữ đen rõ trên nền trắng.
   */
  function prepImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth, h = img.naturalHeight;
          const longest = Math.max(w, h);
          const target = 2400;
          const scale = longest > target ? target / longest : longest < 1600 ? Math.min(2.5, target / longest) : 1;
          const W = Math.round(w * scale), H = Math.round(h * scale);
          const c = document.createElement("canvas");
          c.width = W; c.height = H;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, W, H);
          ctx.drawImage(img, 0, 0, W, H);

          // nền: thu nhỏ ~1/28 rồi phóng lại
          const sw = Math.max(8, Math.round(W / 28)), sh = Math.max(8, Math.round(H / 28));
          const small = document.createElement("canvas");
          small.width = sw; small.height = sh;
          const sctx = small.getContext("2d");
          sctx.imageSmoothingEnabled = true;
          sctx.imageSmoothingQuality = "high";
          sctx.drawImage(c, 0, 0, sw, sh);
          const bgc = document.createElement("canvas");
          bgc.width = W; bgc.height = H;
          const bctx = bgc.getContext("2d", { willReadFrequently: true });
          bctx.imageSmoothingEnabled = true;
          bctx.drawImage(small, 0, 0, W, H);

          const im = ctx.getImageData(0, 0, W, H), d = im.data;
          const bg = bctx.getImageData(0, 0, W, H).data;
          const hist = new Uint32Array(256);
          for (let i = 0; i < d.length; i += 4) {
            const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const b = 0.299 * bg[i] + 0.587 * bg[i + 1] + 0.114 * bg[i + 2];
            // nền ước lượng hơi tối vì lẫn chữ → nâng nhẹ lên
            let v = (g / Math.max(40, Math.min(255, b * 1.08))) * 255;
            v = v > 255 ? 255 : v;
            d[i] = v;
            hist[v | 0]++;
          }
          // kéo giãn tương phản theo phân vị 1%–60% (đa phần ảnh là nền trắng)
          const total = d.length / 4;
          let acc = 0, lo = 0, hi = 255;
          for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * 0.01) { lo = v; break; } }
          acc = 0;
          for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * 0.6) { hi = v; break; } }
          if (hi - lo < 40) { lo = Math.max(0, hi - 120); }
          const k = 255 / Math.max(1, hi - lo);
          for (let i = 0; i < d.length; i += 4) {
            let v = (d[i] - lo) * k;
            v = v < 0 ? 0 : v > 255 ? 255 : v;
            d[i] = d[i + 1] = d[i + 2] = v;
            d[i + 3] = 255;
          }
          ctx.putImageData(im, 0, 0);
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
      // rotateAuto: tự xoay thẳng ảnh chụp hơi nghiêng
      const { data } = await worker.recognize(canvas, { rotateAuto: true });
      return fixWords(String(data && data.text || "").normalize("NFC"));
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
  /*
   * Sửa chữ sai dấu thường gặp khi đọc ảnh, dựa trên các cụm từ hay có trong phiếu khám/đơn thuốc.
   * So khớp trên chuỗi đã bỏ dấu (cùng độ dài) rồi thay bằng cụm có dấu chuẩn, giữ kiểu chữ hoa/thường.
   */
  const PHRASES = [
    "chỉ định dùng thuốc", "trong giới hạn bình thường", "dự kiến ngày sinh", "thực phẩm chức năng", "nhiễm sắc thể",
    "không quan sát thấy", "quan sát thấy", "túi noãn hoàng", "chiều dài đầu mông", "buồng tử cung",
    "chiều dài phôi", "nhịp tim thai", "lời dặn và theo dõi", "khi tái khám", "bác sĩ khám bệnh", "dược phát thuốc",
    "khối bất thường", "và khoáng chất", "hình ảnh", "kích thước", "tương đương", "tử cung", "buồng trứng", "phần phụ", "túi thai", "túi cùng", "phôi thai", "chiều dài", "đường kính", "tim thai",
    "tuổi thai", "thai nhi", "chẩn đoán", "kết quả", "kết luận", "lời dặn", "theo dõi", "bất thường", "bình thường",
    "bổ sung", "tổng hợp", "khoáng chất", "ngày sinh", "năm sinh", "xuất huyết", "màng đệm", "không có dịch",
    "hình thái", "cấu trúc", "siêu âm", "xét nghiệm", "khám lại", "tái khám", "theo hẹn", "đau bụng", "ra máu",
    "nước ối", "âm đạo", "bánh nhau", "ngôi đầu", "ngôi mông", "cân nặng", "huyết áp", "chiều cao", "đơn thuốc",
    "cách dùng", "trước ăn", "sau ăn", "trước khi ăn", "sau khi ăn", "phát triển", "giới hạn", "thai khỏe", "sàng lọc", "dị tật",
    "ống thần kinh", "phát hiện", "họ và tên", "họ tên", "giới tính", "địa chỉ", "đối tượng", "nhiệt độ",
    "thai máy", "phù chân", "nghỉ ngơi", "axit folic", "viên sắt", "canxi", "vitamin tổng hợp", "đơn vị",
    "ngày khám", "ngày hẹn", "hẹn khám", "uống", "mỗi ngày", "mỗi lần",
  ];
  const MISREAD = [["tui hoan hoang", "túi noãn hoàng"], ["noan hoan", "noãn hoàng"]];
  let PH = null;
  function fixWords(text) {
    if (!PH) {
      PH = PHRASES.slice().sort((a, b) => b.length - a.length).map((p) => ({
        p, re: new RegExp("(^|[^a-z0-9])(" + fold(p).replace(/ /g, "\\s") + ")(?=$|[^a-z0-9])", "g"),
      })).concat(MISREAD.map(([bad, p]) => ({ p, re: new RegExp("(^|[^a-z0-9])(" + bad.replace(/ /g, "\\s") + ")(?=$|[^a-z0-9])", "g") })));
    }
    const lines = String(text).normalize("NFC").split("\n");
    return lines.map((line) => {
      const f = fold(line);
      const chars = Array.from(line);
      if (chars.length !== line.length) return line; // ký tự ngoài BMP: bỏ qua cho an toàn
      let out = line.split("");
      for (const { p, re } of PH) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(f))) {
          const at = m.index + m[1].length, len = m[2].length;
          const orig = line.slice(at, at + len);
          let rep = p;
          if (orig === orig.toUpperCase() && /[A-ZĐ]/.test(orig)) rep = p.toUpperCase();
          else if (orig.charAt(0) !== orig.charAt(0).toLowerCase()) rep = p.charAt(0).toUpperCase() + p.slice(1);
          if (rep.length === len) for (let j = 0; j < len; j++) out[at + j] = rep[j];
        }
      }
      let r = out.join("");
      // "6 tuân 0 ngay" → "6 tuần 0 ngày"; "20 Ông/vien" → "20 Ống/viên"
      r = r.replace(/(\d)(\s*)(tu[aâầấẩẫậ]n|TU[AÂẦẤẨẪẬ]N)\b/g, (_, d, sp, w) => d + sp + (w === w.toUpperCase() ? "TUẦN" : "tuần"))
           .replace(/(\d)(\s*)(ng[aàáảãạ]y|NG[AÀÁẢÃẠ]Y)\b/g, (_, d, sp, w) => d + sp + (w === w.toUpperCase() ? "NGÀY" : "ngày"))
           .replace(/(\d\s*)([VvÔôOoGg])(i[eêềếểễệ]n|ng|ói|oi)\b/g, (m0, d, a, b) => {
             const w = fold(a + b);
             const map = { vien: "viên", ong: "ống", goi: "gói" };
             if (!map[w]) return m0;
             const t = map[w];
             return d + (/[A-ZÔĐ]/.test(a) ? t.charAt(0).toUpperCase() + t.slice(1) : t);
           });
      return r;
    }).join("\n");
  }

  // Sửa lỗi OCR hay gặp trong số: chữ o/O lẫn giữa các chữ số, dấu phẩy thập phân
  function fixDigits(s) { return s.replace(/Ø/g, "0").replace(/(\d)[oO](?=\d)/g, "$10").replace(/(\d)[oO]\b/g, "$10").replace(/\b[oO](\d)/g, "0$1"); }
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
  function cleanLine(s) {
    return s.replace(/[|_~]{2,}/g, " ").replace(/\s{2,}/g, " ")
      .replace(/^[\s.:;,\-–•*·●○◦▪■□►▸›»®©#°„"'`]+/, "")
      // dấu chấm tròn đầu dòng hay bị đọc thành "s ", "e ", "o ", "a "
      .replace(/^[seoac]\s+(?=[A-ZÀ-ỸĐ])/, "")
      .trim();
  }
  // Dòng rác (con dấu, chữ ký, chữ viết tay): quá ít từ có nghĩa
  function junky(s) {
    const words = s.split(/\s+/).filter((w) => /^[A-Za-zÀ-ỹĐđ]{2,}[.,:;)]*$/.test(w) && /[aeiouyàáảãạăâèéẻẽẹêìíỉĩịòóỏõọôơùúủũụưỳýỷỹỵ]/i.test(w));
    return words.length < 3 && !/\d/.test(s);
  }
  // Cắt đuôi rác: dãy chấm điền tay, giờ ký, chữ "Bác sĩ siêu âm", ThS...
  function trimTail(s) {
    return s.replace(/\.{3,}.*$/, "")
      .replace(/\s*\d{1,2}\/\d{1,2}\/\d{2,4}\s*[-–]?\s*\d{1,2}[:.\-h]\d{2}\s*(?:CH|SA|AM|PM)?\b/i, "")
      .replace(/\s+B[ẮÁAÀẠ]C\s+S[ĨIỸÝYỶ]\b.*$/, "")
      .replace(/\s*(?:B[ÁA]C S[ĨIỸY]|BS)\s*(?:SI[ÊE]U [ÂA]M|KH[ÁA]M|ĐI[ỀE]U TR[ỊI])?\s*$/i, "")
      .replace(/\s*\b(?:ThS|TS|BS)\.?\s.*$/, "")
      .replace(/:\s*([^:]{6,})$/, (m, rest) => (realWords(rest) === 0 && symRatio(rest) > 0.5 ? "" : m))
      .replace(/[\s\-–_|;,.]+$/, (m) => (m.trim().startsWith(".") ? "." : ""))
      .trim()
      .split(/\s+/).reduceRight((acc, t) => (acc.done || /\d/.test(t) || /^[A-Za-zÀ-ỹĐđ]{2,}[.,;:!?)]*$/.test(t) || /^:?\(?[+\-]\)?$/.test(t) ? { done: true, w: [t].concat(acc.w) } : acc), { done: false, w: [] }).w.join(" ")
      .replace(/[\s\-–_|;,]+$/, "");
  }
  function symRatio(s) {
    const t = s.replace(/\s+/g, "");
    const al = (t.match(/[A-Za-zÀ-ỹĐđ0-9]/g) || []).length;
    return (t.length - al) / Math.max(1, al);
  }
  function realWords(s) {
    return s.split(/\s+/).filter((w) => /^[A-Za-zÀ-ỹĐđ]{2,}[.,:;)]*$/.test(w) && /[aeiouyàáảãạăâèéẻẽẹêìíỉĩịòóỏõọôơùúủũụưỳýỷỹỵ]/i.test(w)).length;
  }

  const RE = {
    next: /(tai kham|hen kham|ngay hen|hen tai|kham lai|lich hen|hen gap)/,
    footer: /(xin vui long|nho (?:dem|mang) theo|vui long mang|mang theo (?:giay|phieu|so) nay|sieu am khong the phat hien)/,
    excludeDate: /(sinh|\bns\b|kinh cuoi|\bkcc\b|\bdkkc\b|\bedd\b|\blmp\b|du kien sinh)/,
    visit: /(ngay kham|ngay vao|ngay tiep nhan|ngay sieu am|ngay xet nghiem|ngay lap|ngay chi dinh)/,
    place: /(benh vien|\bbv\b|phong kham|\bpk\b|trung tam y te|\bttyt\b|khoa san|tram y te|hospital|clinic|medical)/,
    doctor: /(bac si|bac sy|\bbs\b|\bbs\.|\bbsck|\bths\.?\s?bs|\bts\.?\s?bs|\bpgs)/,
    momWeight: /(can nang|\bcn\b|trong luong|\bp\s*[:=])/,
    notMom: /(thai|uoc tinh|\befw\b|\bbe\b|du kien|\bulct\b|\bcnut\b|truoc mang|truoc khi)/,
    bp: /(huyet ap|\bha\b|\bbp\b|mm\s*hg)/,
    fhr: /(tim thai|nhip tim thai|\bfhr\b|\bfhb\b|\btt\s*[:=])/,
    efw: /(uoc tinh|\befw\b|\bctu\b|\bulct\b|\bcnut\b|can nang thai|trong luong thai|can nang du kien|can nang be|can nang cua be)/,
    tests: /(sieu am|xet nghiem|ket qua|ket luan|chan doan|do mo da gay|\bnt\b|double ?test|triple ?test|\bnipt\b|\bbpd\b|\bfl\b|\bac\b|\bhc\b|\bcrl\b|chi so oi|\bafi\b|nuoc oi|banh nhau|nhau bam|ngoi thai|ngoi dau|ngoi mong|co tu cung|glucose|\bogtt\b|duong huyet|hemoglobin|\bhgb\b|\bhb\b|protein|nuoc tieu|\bgbs\b|lien cau|tuoi thai|mot thai|song thai|tim thai|doppler|nguy co|dong mach|tui thai|phoi thai|hinh thai|tui hoang|hoa?n hoang|noan hoang|tui cung|tu cung|buong trung|phan phu|douglas|du kien (?:ngay )?sinh|thai khoe|trong gioi han|phat trien binh thuong|\bcrl\b|chieu dai dau mong|duong kinh)/,
    notes: /(loi dan|dan do|\bdan\s*:|chu y|luu y|nghi ngoi|han che|tranh |kieng|an uong|uong nhieu nuoc|den vien ngay|dau hieu|theo doi|tap the duc|di bo|ngu nghieng|dem cu dong)/,
    medHead: /^(?:\d+[.)]\s*)?(chi dinh dung thuoc|don thuoc|toa thuoc|thuoc dieu tri|thuoc dung|thuoc ke|thuoc uong|ke don|chi dinh thuoc|thuoc\s*[:\-]|thuoc$|\brx\b)/,
    otherHead: /^(?:\d+[.)]\s*)?(loi dan|dan do|tai kham|hen\b|ngay\s*\d{1,2}\s*thang|ngay kham|ngay hen|bac si|\bbs\b|chan doan|ket luan|ket qua|sieu am|xet nghiem|cong khoan|tong|ghi chu|chu y|luu y|nguoi ke|ky ten)/,
    dose: /(\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|ug|ui|iu|ml)\b|\b\d+\s*(?:vien|goi|ong|lo|chai|hop|tuyp|vi)\b|\bx\s*\d+|\bsl\s*[:.]?\s*\d+|so luong)/,
    usage: /(\buong\b|ngay\s*\d+\s*lan|moi ngay|\d+\s*lan\s*\/?\s*ngay|\bsang\b|\btrua\b|\bchieu\b|\btoi\b|truoc an|sau an|luc doi|\bngam\b|dat am dao|dat duoi luoi|\bboi\b|\btiem\b|\bngay\s*\d+\s*(?:vien|goi|ong))/,
    medName: /(\bsat\b|folic|canxi|calci|calcium|\bdha\b|omega|vitamin|\bvit\b|elevit|obimin|pregnacare|blackmores|ferrovit|tardyferon|ferlatum|fogyma|hemopoly|duphaston|utrogestan|progesteron|cyclogest|crinone|magne|magnesi|aspirin|aspegic|spasfon|no-?spa|drotaverin|paracetamol|efferalgan|panadol|hapacol|metformin|insulin|nifedipin|methyldopa|dopegyt|labetalol|cefalexin|cefuroxim|amoxicillin|augmentin|\bzinc\b|\bkem\b|\biod\b|i-?ot|men vi sinh|probiotic|lactobacillus|enterogermina|smecta|duphalac|forlax|gaviscon|maalox|domperidon|motilium|ondansetron|\bb6\b|\bb12\b|siro|lovenox|enoxaparin|heparin)/,
  };

  /* ================= Đơn thuốc dạng bảng ================= */
  // Mỗi thuốc: tên, hoạt chất/ghi chú, liều Sáng/Trưa/Chiều/Tối, cách dùng, số ngày, tổng số lượng
  const MED_KEYS = ["name", "note", "s", "tr", "c", "t", "use", "days", "qty"];
  function medsToText(list) {
    return list.filter((m) => m && MED_KEYS.some((k) => String(m[k] || "").trim()))
      .map((m) => MED_KEYS.map((k) => String(m[k] == null ? "" : m[k]).replace(/\s*\|\s*/g, " / ").replace(/\s+/g, " ").trim()).join(" | ").replace(/( \| )+$/, ""))
      .join("\n");
  }
  function medsFromText(str) {
    return String(str || "").split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => {
      if (!l.includes(" | ")) return medFromLoose(l);
      const p = l.split(" | ");
      const m = {};
      MED_KEYS.forEach((k, i) => { m[k] = (p[i] || "").trim(); });
      return m;
    });
  }
  const QTY_UNIT = "vi[eê]n|[oô]ng|g[oó]i|chai|l[oọ]|tu[yý]p|h[oộ]p|v[iỉ]|ml|g|tube|b[iị]ch|mi[eế]ng";
  // Tách số ngày & tổng số lượng: "x 10 ngày = 20 Ống", "SL: 30 viên", "… 30 viên"
  function takeQty(m, text) {
    const f = fold(text);
    let r = f.match(/x\s*(\d{1,3})\s*ngay\s*[=:\-]?\s*(\d{1,4})\s*([a-z]+)?/);
    if (r) {
      m.days = r[1];
      m.qty = r[2] + (r[3] ? " " + text.substr(r.index + r[0].length - r[3].length, r[3].length) : "");
      return (text.slice(0, r.index) + text.slice(r.index + r[0].length)).trim();
    }
    r = f.match(new RegExp("(?:\\bsl\\b|so luong|\\bx)\\s*[:.]?\\s*(\\d{1,4})\\s*(" + fold(QTY_UNIT).replace(/\[[^\]]*\]/g, (x) => x) + ")?\\b"));
    if (!r) r = f.match(new RegExp("(\\d{1,4})\\s*(" + QTY_UNIT.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d") + ")\\s*$"));
    if (r) {
      m.qty = text.substr(r.index, r[0].length).replace(/^(?:SL|sl|Số lượng|so luong|x)\s*[:.]?\s*/i, "").trim();
      return (text.slice(0, r.index) + text.slice(r.index + r[0].length)).trim();
    }
    return text;
  }
  // Tách tên và hoạt chất trong ngoặc: "Esapbe (NT) 40mg (Esomeprazol - 678)"
  function splitName(m, text) {
    const re = /\(([^()]*)(\)|$)/g;
    let r, note = null;
    while ((r = re.exec(text))) {
      const inner = r[1].trim();
      if (inner.length > 3 && !/^(nt|tt|bh|bhyt|dv)$/i.test(inner)) { note = { at: r.index, len: r[0].length, inner, open: !r[2] }; break; }
    }
    if (note) {
      m.note = note.inner.replace(/[\s\-–,;]+$/, "");
      m._open = note.open;
      text = (text.slice(0, note.at) + text.slice(note.at + note.len)).trim();
    }
    m.name = text.replace(/[\s\-–,;:]+$/, "").replace(/\s{2,}/g, " ").trim();
  }
  // "Sáng: 1   Trưa:   Chiều: 1   Tối:" → s=1, c=1
  function takeSched(m, line, f) {
    const re = /\b(sang|trua|chieu|toi)\b\s*[:.;]?/g;
    const hits = [];
    let r;
    while ((r = re.exec(f))) hits.push({ k: { sang: "s", trua: "tr", chieu: "c", toi: "t" }[r[1]], end: r.index + r[0].length, at: r.index });
    hits.forEach((h, i) => {
      const seg = line.slice(h.end, i + 1 < hits.length ? hits[i + 1].at : line.length);
      const v = seg.match(/^\s*(\d{1,2}(?:[.,]\d)?(?:\s*\/\s*\d)?|½|¼)(?!\d)/);
      if (v) m[h.k] = v[1].replace(/\s+/g, "").replace("½", "1/2").replace("¼", "1/4");
    });
    return hits.length;
  }
  function medFromLoose(line) {
    const m = {};
    let [a, ...rest] = String(line).split(/\s+[—–]\s+/);
    a = takeQty(m, a);
    splitName(m, a);
    delete m._open;
    if (rest.length) m.use = rest.join("; ");
    return m;
  }
  const MED_END = /(khi tai kham|nho (?:dem|mang) theo|duoc (?:phat|si)|bac si kham|nguoi ke|ky ten|ky ghi ro|cong khoan|tong (?:so|cong)|^loi dan|^dan do|^ngay\s*\d{1,2}\s*thang|xin vui long)/;
  function parseMedItems(lines, F, used) {
    const items = [];
    let inSec = false, cur = null;
    for (let i = 0; i < lines.length; i++) {
      const f = F[i], raw = lines[i];
      if (RE.medHead.test(f) || /^(chi dinh (dung )?thuoc|don thuoc|toa thuoc)/.test(f)) { inSec = true; used.add(i); cur = null; continue; }
      if (MED_END.test(f)) { if (inSec || cur) { inSec = false; cur = null; } continue; }
      const nm = raw.match(/^\s*(\d{1,2})\s*[.)\/,:]\s*(.{3,})$/);
      const schedN = (f.match(/\b(sang|trua|chieu|toi)\b/g) || []).length;
      // dòng liều theo buổi
      if (cur && schedN >= 2) { takeSched(cur, raw, f); used.add(i); continue; }
      // dòng cách dùng
      if (cur && /^(cach dung|cach uong|huong dan|lieu dung)/.test(f)) {
        const u = cleanLine(raw.replace(/^[^:;]*[:;]/, "")).replace(/[\s.;,]+$/, "");
        if (u) cur.use = cur.use ? cur.use + "; " + u : u;
        used.add(i);
        continue;
      }
      // dòng mở đầu một thuốc: "1. Tên thuốc …"
      const nameOk = nm && /[A-Za-zÀ-ỹ]{3,}/.test(nm[2]) && !/^(sang|trua|chieu|toi|cach dung|ngay)/.test(fold(nm[2]));
      if (nameOk && (inSec || RE.medName.test(f) || RE.dose.test(f))) {
        cur = {};
        let t = takeQty(cur, nm[2]);
        splitName(cur, t);
        items.push(cur);
        inSec = true;
        used.add(i);
        continue;
      }
      if (!cur) continue;
      // phần hoạt chất bị xuống dòng: "719+ Bacillus Subtilis - 718)"
      if (cur._open) {
        const k = raw.indexOf(")");
        cur.note = (cur.note + " " + (k > -1 ? raw.slice(0, k) : raw)).replace(/\s+/g, " ").trim();
        if (k > -1) { cur._open = false; const after = raw.slice(k + 1).trim(); if (after && !cur.qty) takeQty(cur, after); }
        used.add(i);
        continue;
      }
      if (!cur.qty && /x\s*\d{1,3}\s*ngay/.test(f)) { takeQty(cur, raw); used.add(i); continue; }
      if (RE.usage.test(f) && raw.length < 80) { const u = cleanLine(raw).replace(/[\s.;,]+$/, ""); cur.use = cur.use ? cur.use + "; " + u : u; used.add(i); continue; }
    }
    items.forEach((m) => { delete m._open; });
    return items.filter((m) => m.name && m.name.length >= 2).slice(0, 20);
  }

  function parse(rawText) {
    const text = fixWords(fixDigits(String(rawText || "").normalize("NFC")));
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
      else { const k = F[i].search(RE.place); if (k > 0) s = s.slice(k); }
      let w = cleanLine(s).slice(0, 80).split(/\s+/);
      const bad = (t) => !/[A-Za-zÀ-ỹĐđ]{2,}/.test(t) || (t.replace(/[^A-Za-zÀ-ỹĐđ]/g, "").length < 2 && !/^[A-ZĐ]$/.test(t));
      // bỏ đuôi rác (chữ bị che/mờ): mẩu 1–2 chữ cái, lẫn số, toàn dấu
      while (w.length > 2 && (bad(w[w.length - 1]) || /\d/.test(w[w.length - 1]) || w[w.length - 1].replace(/[^A-Za-zÀ-ỹĐđ]/g, "").length <= 2)) w.pop();
      s = w.join(" ").replace(/[\s,.;:\-]+$/, "");
      if (s.length >= 4) { out.place = titleCase(s); used.add(i); break; }
    }

    /* ---- Bác sĩ ---- */
    for (let i = 0; i < lines.length && !out.doctor; i++) {
      const f = F[i];
      const m = f.match(/(?:\b(?:ths|ts|pgs|gs)\.?\s*)?(?:bac s[iy]|\bbsck\s*i{0,2}|\bbs)\.?\s*(?:ck\s*i{1,2}\.?\s*)?(?:dieu tri|kham benh|kham|phu trach|chi dinh|sieu am)?\s*[:.\-]?\s*/);
      if (!m) continue;
      let name = cleanLine(lines[i].slice(m.index + m[0].length));
      if (name.length < 4 && lines[i + 1]) {
        const cand = cleanLine(lines[i + 1].replace(/^(?:ths|ts|bs|bsck\s*i*)\.?\s*/i, ""));
        if (/^[^\d:]{4,40}$/.test(cand) && cand.split(/\s+/).length >= 2 && cand.split(/\s+/).length <= 5) name = cand;
      }
      name = name.replace(/[^A-Za-zÀ-ỹĐđ\s.]/g, "").replace(/\s{2,}/g, " ").trim();
      const words = name.split(/\s+/).filter(Boolean);
      if (/^(si+e*u\s*a+m|kham|dieu|phu trach|chi dinh|ky|ghi ro|truong khoa)/.test(fold(name).replace(/[^a-z\s]/g, ""))) continue;
      if (words.length >= 2 && words.length <= 6 && name.length <= 50) { out.doctor = "BS. " + titleCase(name); used.add(i); }
    }

    /* ---- Cân nặng mẹ ---- */
    for (let i = 0; i < F.length && out.momWeight == null; i++) {
      const f = F[i];
      if (!RE.momWeight.test(f) || RE.notMom.test(f)) continue;
      const mk = f.match(RE.momWeight);
      const m = f.slice(mk.index + mk[0].length).match(/^\s*[:=.]?\s*(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:kg|kilo)?/);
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
      } else if (!/mach|\bm\s*[:=]/.test(f)) {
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

    /* ---- Thuốc: tách từng thuốc thành bảng ---- */
    const items = parseMedItems(lines, F, used);
    if (items.length) out.meds = medsToText(items);
    else {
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
      if (meds.length) out.meds = medsToText(meds.slice(0, 15).map(medFromLoose));

    }

    /* ---- Kết quả & lời dặn ---- */
    const tests = [], notes = [], seen = new Set();
    let inNotes = false, inConcl = false;
    for (let i = 0; i < lines.length; i++) {
      const f = F[i];
      if (RE.footer.test(f)) break; // chân phiếu in sẵn: lời nhắn mang phiếu, lưu ý chung
      if (/^k?\s?e\s?t\s?lu[a]n/.test(f)) inConcl = true;
      else if (/^(loi dan|dan do|chu y|luu y|ghi chu|bac si)/.test(f) || RE.medHead.test(f)) inConcl = false;
      if (/^l?\W?oi!?\s*dan|^(dan do|chu y|luu y|ghi chu)/.test(f)) inNotes = true;
      else if (RE.medHead.test(f) || /^(ket qua|ket luan|chan doan|sieu am|xet nghiem|bac si|\bbs\b|ngay\s*\d)/.test(f)) inNotes = false;
      if (/^ngay\s*\d{1,2}\s*thang/.test(f) || /^(bac si|nguoi ke|ky ten)/.test(f)) continue;
      if (used.has(i)) continue;
      const hm = f.match(/^(?:k?\s?e\s?t\s?lu\s?a\s?n|l?\W?oi\W?\s*dan(?:\s*va\s*theo\s*doi)?)\s*[:;.!\]]*\s*/);
      let line = trimTail(hm ? lines[i].slice(hm[0].length) : lines[i]);
      if (!line || junky(line)) continue;
      if (/:$/.test(line) && line.split(/\s+/).length <= 6) continue; // tiêu đề mục trống: "KẾT QUẢ:", "2. Thai nhi:"
      const key = fold(line).replace(/[^a-z0-9]/g, "");
      if (seen.has(key)) continue;
      seen.add(key);
      if ((RE.tests.test(f) || inConcl) && !inNotes) tests.push(line);
      else if (inNotes || RE.notes.test(f) || RE.next.test(f)) notes.push(line);
    }
    if (tests.length) out.tests = tests.slice(0, 20).join("\n");
    if (notes.length) out.notes = notes.slice(0, 15).join("\n");

    return out;
  }

  window.BabibooScan = { recognize, parse, medsToText, medsFromText, fixWords, preload: () => getWorker() };
})();
