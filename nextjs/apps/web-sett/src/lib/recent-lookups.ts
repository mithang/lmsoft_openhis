import { hasNonexistentIsoDate, hasRollingSettDateTime } from './money';

/**
 * Lịch sử tra cứu gần đây — tính năng #27, Sett dot-20 (nghiên cứu đợt 4,
 * pattern "Recent Patients" iSalus OfficeEMR + "Recent Requests" PMP AWARxE).
 *
 * Lưu CỤC BỘ trên máy nhân viên (localStorage), KHÔNG lưu lên server, không
 * endpoint mới, không đồng bộ giữa các máy. Mỗi entry chỉ lưu mã đã tra cứu
 * (kh/mzh/zyh) + tên BN lấy từ kết quả tra cứu + giờ tra cứu; bấm một dòng
 * thì chạy LẠI tra cứu mới qua đúng BFF đã wire (lấy dữ liệu tươi — không
 * hiện snapshot cũ, vì lib này không lưu kết quả).
 *
 * Giới hạn riêng tư (ghi rõ trên giao diện ở RecentLookups.tsx): máy dùng
 * chung nhiều ca thì lịch sử ca trước có thể lộ tên BN cho ca sau — PHẢI
 * xóa khi đăng xuất (LogoutButton gọi clearRecentLookups) + mã chỉ hiện 4
 * ký tự cuối (maskLookupCode).
 */

/** Khóa localStorage cho lịch sử tra cứu (đổi version nếu đổi hình dạng entry). */
export const RECENT_LOOKUPS_KEY = 'his-sett-recent-lookups-v1';

/** Tối đa 10 BN vừa tra cứu (đúng pattern Recent Patients). */
export const MAX_RECENT_LOOKUPS = 10;

export type LookupField = 'mzh' | 'kh' | 'zyh';
export type LookupYwlx = '1' | '2';

export interface RecentLookup {
  /** Mã đã tra cứu (kh / mzh / zyh) — lưu nguyên để gọi lại BFF. */
  code: string;
  /** Tên BN lấy từ kết quả tra cứu; null khi tra cứu 0 dòng / không có tên. */
  name: string | null;
  /** Giờ tra cứu, ISO 8601. */
  at: string;
  /**
   * Trường đã dùng khi tra cứu ở /tra-cuu-xet-nghiem (LisReportSearch):
   * mzh / kh / zyh — BẮT BUỘC để gọi lại đúng trường, vì lịch sử dùng chung
   * giữa các trang (vd VisitTimeline ghi kh='10000', PatientLookup ghi
   * mzh='2410120860003'; ép kh=10000 thành mzh sẽ trả 0 dòng sai).
   * Tùy chọn để tương thích ngược với entry cũ (không có field -> mặc định
   * 'mzh' khi đọc lại ở LisReportSearch). PatientLookup / VisitTimeline
   * không ghi field vì BFF của chúng nhận mã chung kh/mzh/zyh.
   */
  field?: LookupField;
  /** Loại nghiệp vụ đã dùng khi tra cứu ở /tra-cuu-xet-nghiem ('1' ngoại trú / '2' nội trú). */
  ywlx?: LookupYwlx;
}

/** Kiểu tối thiểu của storage để test được trong môi trường node (vitest). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function browserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// dot-1895: field/ywlx quanh khoang trang (entry sua tay/ban cu
// localStorage) trim truoc khi so nhu code/name/at da trim tu
// dot-1590 — truoc day " 1 "/" kh " bi isRecentLookup loai ca entry
// hoac addRecentLookup lam mat ywlx/field, bam lai lich su goi sai
// truong/loai mac dinh. Gia tri la (ke ca so/object) van khong hop le.
function lookupFieldOf(v: unknown): LookupField | undefined {
  const s = typeof v === 'string' ? v.trim() : '';
  return s === 'mzh' || s === 'kh' || s === 'zyh' ? s : undefined;
}
function lookupYwlxOf(v: unknown): LookupYwlx | undefined {
  const s = typeof v === 'string' ? v.trim() : '';
  return s === '1' || s === '2' ? s : undefined;
}
/** Chuan hoa field/ywlx cua entry hop le ve ban da trim (parse/add). */
function normalizeLookupKind(e: RecentLookup): RecentLookup {
  const field = lookupFieldOf(e.field);
  const ywlx = lookupYwlxOf(e.ywlx);
  return { ...e, ...(field ? { field } : {}), ...(ywlx ? { ywlx } : {}) };
}

/** Kiểm tra 1 entry đã parse có đúng hình dạng RecentLookup không. */
export function isRecentLookup(v: unknown): v is RecentLookup {
  if (!isRecord(v)) return false;
  const fieldOk = v.field === undefined || lookupFieldOf(v.field) !== undefined;
  const ywlxOk = v.ywlx === undefined || lookupYwlxOf(v.ywlx) !== undefined;
  return (
    typeof v.code === 'string' &&
    v.code.trim().length > 0 &&
    (v.name === null || (typeof v.name === 'string' && v.name.trim().length > 0)) &&
    typeof v.at === 'string' &&
    !hasNonexistentIsoDate(v.at.trim()) && !hasRollingSettDateTime(v.at.trim()) && // dot-1664/1675
    Number.isFinite(Date.parse(v.at.trim())) &&
    fieldOk &&
    ywlxOk
  );
}

/**
 * Parse chuỗi JSON đã lưu thành danh sách entry hợp lệ (lọc entry hỏng, cắt
 * tối đa 10). JSON hỏng / không phải mảng -> [].
 */
export function parseRecentLookups(raw: string | null): RecentLookup[] {
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // dot-1590: chuẩn hóa code/name/at có khoảng trắng quanh khi đọc
    // lại localStorage — mã giữ nguyên khoảng trắng gọi BFF sai, tên
    // toàn khoảng trắng hiện ô trống ở RecentLookups.
    // dot-1857: addRecentLookup dedupe theo code nhung parse lai
    // localStorage khong — entry trung code (ban cu/may dung chung/
    // sua tay, ke ca code chi khac khoang trang quanh) hien trung dong
    // + trung React key code-at o RecentLookups va an het slot 10
    // truoc slice. Dedupe theo code da trim, giu entry dau (moi nhat
    // dung dau nhu addRecentLookup), roi moi cat 10.
    const seen = new Set<string>();
    return parsed
      .filter(isRecentLookup)
      .map((e) => normalizeLookupKind({ ...e, code: e.code.trim(), name: e.name?.trim() ?? null, at: e.at.trim() }))
      .filter((e) => {
        if (seen.has(e.code)) return false;
        seen.add(e.code);
        return true;
      })
      .slice(0, MAX_RECENT_LOOKUPS);
  } catch {
    return [];
  }
}

/** Đọc danh sách đã lưu (mặc định từ localStorage của browser). */
export function loadRecentLookups(storage: StorageLike | null = browserStorage()): RecentLookup[] {
  if (!storage) return [];
  try {
    return parseRecentLookups(storage.getItem(RECENT_LOOKUPS_KEY));
  } catch {
    return [];
  }
}

/**
 * Thêm 1 lần tra cứu vào đầu danh sách: dedupe theo mã (mã tra lại thì lên
 * đầu, cập nhật tên + giờ mới + trường/ywlx mới nếu có), tối đa 10 (dòng cũ
 * nhất rớt). Entry cũ không có field/ywlx thì giữ nguyên (không bịa field).
 */
export function addRecentLookup(list: RecentLookup[], entry: RecentLookup): RecentLookup[] {
  const safeList = (Array.isArray(list) ? list : []).filter(isRecentLookup).map(normalizeLookupKind);
  // dot-1590: entry runtime lạ (code/name object, at không phải ngày)
  // trước đây crash .trim hoặc lưu vào localStorage rồi bị lọc khi đọc
  // lại (lịch sử biến mất im lặng). Fail-closed giữ danh sách cũ.
  if (!isRecord(entry) || typeof entry.code !== 'string') return safeList;
  const code = entry.code.trim();
  if (!code || typeof entry.at !== 'string' || hasNonexistentIsoDate(entry.at.trim()) || hasRollingSettDateTime(entry.at.trim()) || !Number.isFinite(Date.parse(entry.at.trim()))) return safeList;
  const name = typeof entry.name === 'string' && entry.name.trim() !== '' ? entry.name.trim() : null;
  const clean: RecentLookup = { code, name, at: entry.at.trim() };
  const field = lookupFieldOf(entry.field);
  if (field) clean.field = field;
  const ywlx = lookupYwlxOf(entry.ywlx);
  if (ywlx) clean.ywlx = ywlx;
  return [clean, ...safeList.filter((e) => e.code.trim() !== code)].slice(0, MAX_RECENT_LOOKUPS);
}

/** Ghi danh sách xuống storage (mặc định localStorage). */
export function saveRecentLookups(list: RecentLookup[], storage: StorageLike | null = browserStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(RECENT_LOOKUPS_KEY, JSON.stringify(list.slice(0, MAX_RECENT_LOOKUPS)));
  } catch {
    // localStorage đầy / bị chặn: lịch sử chỉ là tiện ích, không chặn tra cứu.
  }
}

/** Ghi 1 lần tra cứu mới vào storage, trả về danh sách mới. */
export function recordRecentLookup(entry: RecentLookup, storage: StorageLike | null = browserStorage()): RecentLookup[] {
  const next = addRecentLookup(loadRecentLookups(storage), entry);
  saveRecentLookups(next, storage);
  return next;
}

/** Xóa toàn bộ lịch sử (nút "Xóa lịch sử" + tự xóa khi đăng xuất). */
export function clearRecentLookups(storage: StorageLike | null = browserStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(RECENT_LOOKUPS_KEY);
  } catch {
    // Không chặn được thì thôi — lịch sử không phải dữ liệu nghiệp vụ.
  }
}

/**
 * Che mã để hiển thị: chỉ hiện 4 ký tự cuối, phần trước thay bằng '•'.
 * Mã ngắn (<= 4 ký tự) thì che toàn bộ trừ ký tự cuối — không lộ mã ngắn.
 */
export function maskLookupCode(code: string): string {
  const c = (typeof code === 'string' ? code : typeof code === 'number' && Number.isFinite(code) ? String(code) : '').trim();
  // dot-1664: cắt theo code point, không tách surrogate pair thành ký tự hỏng.
  const chars = [...c];
  if (chars.length === 0) return '';
  if (chars.length <= 4) return '•'.repeat(chars.length - 1) + chars[chars.length - 1];
  return '•'.repeat(chars.length - 4) + chars.slice(-4).join('');
}

/**
 * Lấy tên BN từ 1 dòng kết quả Sett.API: thử các khóa tên theo thứ tự
 * (không phân biệt hoa/thường): brxm (đăng ký chờ khám) rồi xm (hồ sơ).
 * Trả null khi không có tên thật — KHÔNG bịa tên.
 */
export function nameFromRows(rows: Record<string, unknown>[], keys: string[] = ['brxm', 'xm']): string | null {
  const wanted = (Array.isArray(keys) ? keys : []).filter((k) => typeof k === 'string').map((k) => k.toLowerCase());
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!isRecord(row)) continue;
    // dot-1664: ưu tiên theo thứ tự keys (brxm trước xm) như doc, không
    // theo thứ tự key trong JSON (xm đứng trước thì lấy nhầm nguồn tên).
    for (const want of wanted) {
      const k = Object.keys(row).find((x) => x.toLowerCase() === want);
      const v = k ? row[k] : undefined;
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
  }
  return null;
}
