/**
 * Lịch sử khám ngoại trú — timeline hành chính (tính năng #6, nghiên cứu
 * 2026-12-12). Logic thuần, dễ unit test; không gọi BFF/Sett.API ở đây.
 *
 * Gộp 2 BFF ĐÃ WIRE, không endpoint mới, không endpoint ghi:
 * - reg-record: GET /api/sett/reg-record?kh=…&mzh=… -> OutpatRegRecord
 *   (mzh/kh/xm/blh/ghf/zlf/ghrq/brxz; probe live kh=10000 -> 4 dòng thật).
 * - registration: GET /api/sett/registration?q=… -> OutPatientRegistrationQuery
 *   (ksmc/ysxm/queno/mjzbz/mjzbzValue/brxzmc/ghsj; probe live
 *   q=2410120860003 -> 1 dòng thật "A Binh", Khoa Noi, queno 3).
 *
 * Gộp theo khóa mzh ở phía client (mẫu lib/patient-lookup.ts: đúng field gốc
 * kh/mzh, dedupe, 40004 -> rỗng thật). Vì registration chỉ tìm theo keyword
 * (q=10000 trả 0 dòng — keyword không khớp kh), phải tra registration theo
 * TỪNG mzh lấy từ reg-record thì mới bổ sung được khoa/bác sĩ/số thứ tự cho
 * đủ các lần khám (2 pha: reg-record trước, registration theo mzh sau).
 *
 * Lần khám chỉ có ở 1 trong 2 nguồn thì hiển thị đúng field có được, ghi rõ
 * field nào chưa có (visitMissingLabels) — không bịa thêm lần khám, không
 * bịa khoa/bác sĩ/số thứ tự. Chỉ hành chính + phí: KHÔNG có chẩn đoán/ghi
 * chú/vitals/đơn thuốc -> là "timeline hành chính", KHÔNG gắn nhãn
 * "After Visit Summary" hay "Tóm tắt sau khám". Giá trị thô Sett.API giữ
 * nguyên (vd mjzbzValue có thể còn chữ Trung) — không tự dịch bừa.
 */

import { formatCountValue } from './booking-esb';
import { dedupeRows, normalizeLookupCode, type Row } from './patient-lookup';
import { formatDateTimeVi, formatVND } from './money';

/** Một lần khám ngoại trú sau khi gộp 2 nguồn theo khóa mzh. */
export interface VisitTimelineEntry {
  mzh: string | null;
  kh: string | null;
  /** Họ tên: xm (reg-record) hoặc brxm (registration). */
  name: string | null;
  blh: string | null;
  /** Ngày/giờ đăng ký: ghrq (reg-record) ưu tiên, ghsj (registration) nếu không có. */
  visitDate: string | null;
  ksmc: string | null;
  ysxm: string | null;
  queno: number | null;
  /** Phí khám đã trả (ghf) / phí chẩn đoán (zlf), VND. */
  ghf: number | null;
  zlf: number | null;
  /** Đối tượng: mã brxz (reg-record) + tên brxzmc (registration). */
  brxz: string | null;
  brxzmc: string | null;
  /** Loại khám / trạng thái đăng ký: mã mjzbz + giá trị thô mjzbzValue. */
  mjzbz: string | null;
  mjzbzValue: string | null;
  /** Trạng thái hồ sơ đăng ký (ghzt, reg-record) — mã thô, không dịch. */
  ghzt: string | null;
  /**
   * Liên hệ & nhân thân (#37) — CHỈ từ dòng registration (OutPatientRegistrationQuery),
   * reg-record không trả các field này. Null khi dòng registration không có.
   */
  sex: string | null;
  sexValue: string | null;
  birth: string | null;
  nlshow: string | null;
  province: string | null;
  city: string | null;
  county: string | null;
  address: string | null;
  contPerName: string | null;
  contPerPhone: string | null;
  contPerRel: string | null;
  contPerRelValue: string | null;
  contactNum: string | null;
  zjlx: string | null;
  zjlxValue: string | null;
  zjh: string | null;
  maritalStatus: string | null;
  maritalStatusValue: string | null;
  status: string | null;
  statusValue: string | null;
  ybjsh: string | null;
  sbbh: string | null;
  /** Nguồn nào có lần khám này (đủ 2 nguồn = đầy đủ field nhất). */
  sources: ('reg-record' | 'registration')[];
}

/** Lấy giá trị field không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
function field(row: Row, name: string): unknown {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const k = Object.keys(row).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? row[k] : undefined;
}

function asString(v: unknown): string | null {
  if (typeof v === 'string' && v.trim()) return v.trim();
  // dot-1575: số không hữu hạn không phải mã/tên thật ("Infinity"/"NaN").
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function asNumber(v: unknown): number | null {
  // dot-1575: Infinity lọt qua !isNaN thành queno/zyts/ghf/zlf/tổng phí
  // không hữu hạn ở entry; chỉ số hữu hạn, 0 thật giữ nguyên.
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Khóa gộp: mzh; dòng không có mzh thì khóa riêng theo kh + ngày đăng ký. */
export function visitKeyOf(row: Row): string {
  const mzh = asString(field(row, 'mzh'));
  if (mzh) return `mzh:${mzh}`;
  const kh = asString(field(row, 'kh')) ?? '';
  const d = asString(field(row, 'ghrq')) ?? asString(field(row, 'ghsj')) ?? '';
  return `nokey:${kh}|${d}`;
}

/** Pha 1 — gọi BFF reg-record theo đúng vai trò field kh và mzh. */
export function timelineRegRecordCalls(code: string): { section: string; url: string }[] {
  const c = normalizeLookupCode(code);
  const q = (p: Record<string, string>) => new URLSearchParams(p).toString();
  return [
    { section: 'reg-record', url: `/api/sett/reg-record?${q({ kh: c })}` },
    { section: 'reg-record', url: `/api/sett/reg-record?${q({ mzh: c })}` },
  ];
}

/** Pha 2 — gọi BFF registration theo từng mzh riêng (dedupe, tối đa 50 mzh). */
export function registrationCallsForMzhs(mzhs: string[]): { section: string; url: string }[] {
  const seen = new Set<string>();
  const out: { section: string; url: string }[] = [];
  for (const raw of Array.isArray(mzhs) ? mzhs : []) {
    const mzh = normalizeLookupCode(raw);
    if (!mzh || seen.has(mzh)) continue;
    seen.add(mzh);
    if (out.length >= 50) break;
    out.push({
      section: 'registration',
      url: `/api/sett/registration?${new URLSearchParams({ q: mzh, rows: '50', page: '1' }).toString()}`,
    });
  }
  return out;
}

/** Các mzh riêng biệt trong danh sách dòng reg-record (để gọi pha 2). */
export function distinctMzhs(rows: Row[]): string[] {
  const out: string[] = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const mzh = asString(field(r, 'mzh'));
    if (mzh && !out.includes(mzh)) out.push(mzh);
  }
  return out;
}

/**
 * Parse ngày/giờ Sett.API ("2024-10-22 17:33:16", giờ Việt Nam, không kèm
 * múi giờ) thành ms epoch để sắp xếp; chuỗi không parse được -> null.
 * Cùng quy ước múi giờ với lib/money.ts formatDateTimeVi (naive = +07:00).
 */
export function parseVisitDate(value: string | null | undefined): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const s = value.trim();
  let d: Date;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s)) {
    d = new Date(`${s.replace(' ', 'T')}+07:00`);
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(s)) {
    d = new Date(`${s}+07:00`);
  } else {
    d = new Date(s);
  }
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

/** Gộp reg-record + registration theo khóa mzh, mới nhất lên đầu. */
export function mergeVisitTimeline(regRecords: Row[], registrations: Row[]): VisitTimelineEntry[] {
  const byKey = new Map<string, VisitTimelineEntry>();
  const order: string[] = [];
  const ensure = (row: Row): VisitTimelineEntry | null => {
    const key = visitKeyOf(row);
    let e = byKey.get(key);
    if (!e) {
      e = {
        mzh: null,
        kh: null,
        name: null,
        blh: null,
        visitDate: null,
        ksmc: null,
        ysxm: null,
        queno: null,
        ghf: null,
        zlf: null,
        brxz: null,
        brxzmc: null,
        mjzbz: null,
        mjzbzValue: null,
        ghzt: null,
        sex: null,
        sexValue: null,
        birth: null,
        nlshow: null,
        province: null,
        city: null,
        county: null,
        address: null,
        contPerName: null,
        contPerPhone: null,
        contPerRel: null,
        contPerRelValue: null,
        contactNum: null,
        zjlx: null,
        zjlxValue: null,
        zjh: null,
        maritalStatus: null,
        maritalStatusValue: null,
        status: null,
        statusValue: null,
        ybjsh: null,
        sbbh: null,
        sources: [],
      };
      byKey.set(key, e);
      order.push(key);
    }
    return e;
  };
  const take = (e: VisitTimelineEntry, source: 'reg-record' | 'registration') => {
    if (!e.sources.includes(source)) e.sources.push(source);
  };

  for (const row of dedupeRows(regRecords)) {
    const e = ensure(row);
    if (!e) continue;
    take(e, 'reg-record');
    e.mzh = e.mzh ?? asString(field(row, 'mzh'));
    e.kh = e.kh ?? asString(field(row, 'kh'));
    e.name = e.name ?? asString(field(row, 'xm'));
    e.blh = e.blh ?? asString(field(row, 'blh'));
    e.visitDate = e.visitDate ?? asString(field(row, 'ghrq'));
    e.ghf = e.ghf ?? asNumber(field(row, 'ghf'));
    e.zlf = e.zlf ?? asNumber(field(row, 'zlf'));
    e.brxz = e.brxz ?? asString(field(row, 'brxz'));
    e.mjzbz = e.mjzbz ?? asString(field(row, 'mjzbz'));
    e.ghzt = e.ghzt ?? asString(field(row, 'ghzt'));
  }
  for (const row of dedupeRows(registrations)) {
    const e = ensure(row);
    if (!e) continue;
    take(e, 'registration');
    e.mzh = e.mzh ?? asString(field(row, 'mzh'));
    e.kh = e.kh ?? asString(field(row, 'kh'));
    e.name = e.name ?? asString(field(row, 'brxm'));
    e.blh = e.blh ?? asString(field(row, 'blh'));
    e.visitDate = e.visitDate ?? asString(field(row, 'ghsj'));
    e.ksmc = e.ksmc ?? asString(field(row, 'ksmc'));
    e.ysxm = e.ysxm ?? asString(field(row, 'ysxm'));
    e.queno = e.queno ?? asNumber(field(row, 'queno'));
    e.brxz = e.brxz ?? asString(field(row, 'brxz'));
    e.brxzmc = e.brxzmc ?? asString(field(row, 'brxzmc'));
    e.mjzbz = e.mjzbz ?? asString(field(row, 'mjzbz'));
    e.mjzbzValue = e.mjzbzValue ?? asString(field(row, 'mjzbzValue'));
    // #37 — liên hệ & nhân thân, chỉ từ dòng registration (passthrough giữ
    // lại toàn bộ key proc trả về; giá trị null thì giữ null = trống thật).
    e.sex = e.sex ?? asString(field(row, 'sex'));
    e.sexValue = e.sexValue ?? asString(field(row, 'sexValue'));
    e.birth = e.birth ?? asString(field(row, 'birth'));
    e.nlshow = e.nlshow ?? asString(field(row, 'nlshow'));
    e.province = e.province ?? asString(field(row, 'province'));
    e.city = e.city ?? asString(field(row, 'city'));
    e.county = e.county ?? asString(field(row, 'county'));
    e.address = e.address ?? asString(field(row, 'ADDRESS'));
    e.contPerName = e.contPerName ?? asString(field(row, 'contPerName'));
    // Key thật là contPerPhoneNum (brief ghi contPerPhone); fallback key cũ.
    e.contPerPhone =
      e.contPerPhone ?? asString(field(row, 'contPerPhoneNum')) ?? asString(field(row, 'contPerPhone'));
    e.contPerRel = e.contPerRel ?? asString(field(row, 'contPerRel'));
    e.contPerRelValue = e.contPerRelValue ?? asString(field(row, 'contPerRelValue'));
    e.contactNum = e.contactNum ?? asString(field(row, 'ContactNum'));
    e.zjlx = e.zjlx ?? asString(field(row, 'zjlx'));
    e.zjlxValue = e.zjlxValue ?? asString(field(row, 'zjlxValue'));
    e.zjh = e.zjh ?? asString(field(row, 'zjh'));
    e.maritalStatus = e.maritalStatus ?? asString(field(row, 'maritalStatus'));
    e.maritalStatusValue = e.maritalStatusValue ?? asString(field(row, 'maritalStatusValue'));
    e.status = e.status ?? asString(field(row, 'status'));
    e.statusValue = e.statusValue ?? asString(field(row, 'statusValue'));
    e.ybjsh = e.ybjsh ?? asString(field(row, 'ybjsh'));
    e.sbbh = e.sbbh ?? asString(field(row, 'sbbh'));
  }

  const entries = order.map((k) => byKey.get(k)!);
  entries.sort((a, b) => {
    const da = parseVisitDate(a.visitDate);
    const db = parseVisitDate(b.visitDate);
    if (da === null && db === null) return 0;
    if (da === null) return 1;
    if (db === null) return -1;
    return db - da;
  });
  return entries;
}

/** Nhãn các field chưa có ở lần khám này (hiển thị rõ, không giấu). */
export function visitMissingLabels(entry: VisitTimelineEntry): string[] {
  const safe = (typeof entry === 'object' && entry !== null ? entry : {}) as VisitTimelineEntry;
  entry = safe;
  const missing: string[] = [];
  if (!entry.ksmc) missing.push('khoa');
  if (!entry.ysxm) missing.push('bác sĩ');
  if (entry.queno === null) missing.push('số thứ tự');
  if (entry.ghf === null && entry.zlf === null) missing.push('phí khám đã trả');
  if (!entry.brxzmc && !entry.brxz) missing.push('loại đối tượng');
  if (!entry.mjzbzValue && !entry.mjzbz) missing.push('loại khám / trạng thái đăng ký');
  return missing;
}

/** Tổng phí khám đã trả (ghf + zlf); null khi cả hai đều chưa có. */
export function visitTotalFee(entry: VisitTimelineEntry): number | null {
  // dot-1575: một phía phí không hữu hạn -> null fail-closed như tổng
  // CSV dot-1561 (không cộng thô ra Infinity, không bỏ phía hỏng để
  // hiện tổng thiếu); 0 thật + phí hữu hạn giữ nguyên.
  const ghf = typeof entry === 'object' && entry !== null ? (entry.ghf ?? null) : null;
  const zlf = typeof entry === 'object' && entry !== null ? (entry.zlf ?? null) : null;
  if (ghf === null && zlf === null) return null;
  if ((ghf !== null && !Number.isFinite(ghf)) || (zlf !== null && !Number.isFinite(zlf))) return null;
  return (ghf ?? 0) + (zlf ?? 0);
}

/**
 * #33 — So sánh 2 lần khám ngoại trú, đặt cạnh nhau. CHỈ hành chính + phí
 * (ngày/giờ đăng ký, khoa, bác sĩ, số thứ tự, ghf, zlf, tổng phí, loại đối
 * tượng, trạng thái đăng ký) — KHÔNG có chẩn đoán/vitals/đơn thuốc (Sett.API
 * không trả dữ liệu lâm sàng). Ô nào khác nhau thì `different: true` để giao
 * diện tô đậm. Thiếu phí hiển thị "—" (formatVND(null)); so sánh khác nhau
 * tính trên giá trị thô (null khác 0, cả hai null thì giống nhau).
 */
export interface VisitCompareField {
  key: 'visitDate' | 'ksmc' | 'ysxm' | 'queno' | 'ghf' | 'zlf' | 'totalFee' | 'brxzmc' | 'status';
  label: string;
  a: string;
  b: string;
  different: boolean;
}

/**
 * dot-1561 residual dot-1545: VisitTimeline entry.queno đã qua
 * formatCountValue nhưng compareVisits còn String(queno) thô — asNumber ở
 * mergeVisitTimeline chỉ chặn NaN nên Infinity lọt thành "Infinity" (NaN
 * runtime thành "NaN"), và text rỗng/toàn khoảng trắng/object runtime
 * hiện ô trống/"BS   "/"[object Object]" thay vì '—', đồng thời cờ
 * different tính trên giá trị thô nên hai ô cùng hiện '—' vẫn bị tô khác.
 * Chuẩn hoá fail-closed cho CẢ hiển thị lẫn different: text chỉ nhận
 * chuỗi có nội dung (số hữu hạn runtime -> chuỗi như asString) còn lại
 * null; count/fee chỉ nhận số hữu hạn (chuỗi số runtime cho count) còn
 * lại null — 0 thật vẫn khác null, fee hữu hạn giữ nguyên amount/format.
 */
function compareTextOf(v: unknown): string | null {
  if (typeof v === 'string' && v.trim() !== '') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function compareCountOf(v: unknown): number | null {
  const n =
    typeof v === 'number'
      ? v
      : typeof v === 'string' && v.trim() !== ''
        ? Number(v.trim())
        : NaN;
  return Number.isFinite(n) ? n : null;
}

function compareFeeOf(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function compareStatusOf(e: VisitTimelineEntry): string | null {
  const value = compareTextOf(e?.mjzbzValue);
  if (value) return value;
  const code = compareTextOf(e?.mjzbz);
  return code ? `Mã ${code}` : null;
}

function compareObjectOf(e: VisitTimelineEntry): string | null {
  const value = compareTextOf(e?.brxzmc);
  if (value) return value;
  const code = compareTextOf(e?.brxz);
  return code ? `Mã ${code}` : null;
}

function dash(v: string | null): string {
  return v ?? '—';
}

export function compareVisits(a: VisitTimelineEntry, b: VisitTimelineEntry): VisitCompareField[] {
  a = (typeof a === 'object' && a !== null ? a : {}) as VisitTimelineEntry;
  b = (typeof b === 'object' && b !== null ? b : {}) as VisitTimelineEntry;
  const totalA = compareFeeOf(visitTotalFee(a));
  const totalB = compareFeeOf(visitTotalFee(b));
  const visitDateA = compareTextOf(a.visitDate);
  const visitDateB = compareTextOf(b.visitDate);
  const ksmcA = compareTextOf(a.ksmc);
  const ksmcB = compareTextOf(b.ksmc);
  const ysxmA = compareTextOf(a.ysxm);
  const ysxmB = compareTextOf(b.ysxm);
  const ghfA = compareFeeOf(a.ghf);
  const ghfB = compareFeeOf(b.ghf);
  const zlfA = compareFeeOf(a.zlf);
  const zlfB = compareFeeOf(b.zlf);
  return [
    {
      key: 'visitDate',
      label: 'Ngày/giờ đăng ký',
      a: formatDateTimeVi(visitDateA),
      b: formatDateTimeVi(visitDateB),
      different: visitDateA !== visitDateB,
    },
    {
      key: 'ksmc',
      label: 'Khoa',
      a: dash(ksmcA),
      b: dash(ksmcB),
      different: ksmcA !== ksmcB,
    },
    {
      key: 'ysxm',
      label: 'Bác sĩ',
      a: ysxmA ? `BS ${ysxmA}` : '—',
      b: ysxmB ? `BS ${ysxmB}` : '—',
      different: ysxmA !== ysxmB,
    },
    {
      key: 'queno',
      label: 'Số thứ tự',
      a: formatCountValue(a.queno),
      b: formatCountValue(b.queno),
      different: compareCountOf(a.queno) !== compareCountOf(b.queno),
    },
    {
      key: 'ghf',
      label: 'Phí khám',
      a: formatVND(ghfA),
      b: formatVND(ghfB),
      different: ghfA !== ghfB,
    },
    {
      key: 'zlf',
      label: 'Phí chẩn đoán',
      a: formatVND(zlfA),
      b: formatVND(zlfB),
      different: zlfA !== zlfB,
    },
    {
      key: 'totalFee',
      label: 'Tổng phí khám',
      a: formatVND(totalA),
      b: formatVND(totalB),
      different: totalA !== totalB,
    },
    {
      key: 'brxzmc',
      label: 'Loại đối tượng',
      a: dash(compareObjectOf(a)),
      b: dash(compareObjectOf(b)),
      different: compareObjectOf(a) !== compareObjectOf(b),
    },
    {
      key: 'status',
      label: 'Trạng thái đăng ký',
      a: dash(compareStatusOf(a)),
      b: dash(compareStatusOf(b)),
      different: compareStatusOf(a) !== compareStatusOf(b),
    },
  ];
}

/** Bật/tắt chọn một lần khám để so sánh: tối đa 2; đủ 2 rồi thì không thêm nữa. */
export function toggleCompareSelection(selected: string[], key: string): string[] {
  const list = (Array.isArray(selected) ? selected : []).filter(
    (k): k is string => typeof k === 'string' && k.trim() !== '',
  );
  if (typeof key !== 'string' || key.trim() === '') return list;
  if (list.includes(key)) return list.filter((k) => k !== key);
  if (list.length >= 2) return list;
  return [...list, key];
}
