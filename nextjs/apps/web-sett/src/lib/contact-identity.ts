/**
 * Thông tin liên hệ & nhân thân — tính năng #37 (bổ sung cho #2/#6, nghiên
 * cứu 2026-12-12). Logic thuần, dễ unit test; không gọi BFF/Sett.API ở đây.
 *
 * Nguồn duy nhất: các field ĐÃ CÓ trong response `OutPatientRegistrationQuery`
 * (BFF /api/sett/registration, `RegistrationRowSchema` trong lib/settapi.ts là
 * `.passthrough()` nên giữ lại toàn bộ key proc trả về) — chỉ render thêm,
 * không gọi thêm, không endpoint mới, không endpoint ghi.
 *
 * Field hiển thị (đúng tên key Sett.API trả về):
 * - Giới tính + ngày sinh + tuổi: sex / sexValue, birth, nlshow.
 * - Địa chỉ: province / city / county / ADDRESS.
 * - Người liên hệ: contPerName / contPerPhoneNum (key thật trong response —
 *   brief ghi contPerPhone nhưng proc trả contPerPhoneNum) / contPerRel (+
 *   contPerRelValue là giá trị hiển thị); ContactNum (SĐT liên hệ) chỉ hiện
 *   khi proc trả về giá trị khác null — key này CÓ trong response nhưng null
 *   trên demo (đã kiểm tra thực tế qua BFF 2026-12-12).
 * - Loại giấy tờ: zjlx / zjlxValue; số giấy tờ zjh. `idCardNo` TRÙNG zjh nên
 *   KHÔNG hiện riêng (chỉ hiện zjh một lần).
 * - Tình trạng hôn nhân: maritalStatus / maritalStatusValue.
 * - Trạng thái đăng ký: status / statusValue.
 * - Số BHYT: ybjsh, sbbh.
 *
 * Giá trị thật đã đối chiếu qua BFF (q=2410120860003, 1 dòng):
 * sex "1"/sexValue "男", birth "2000-01-01", nlshow "25 tuoi" (đã tiếng
 * Việt), province "Thanh pho Thuong Hai", city null, county "Khu moi Pho
 * Dong", ADDRESS "Khu moi Pho Dong" (trùng county — hiện đúng như API trả),
 * zjlx "1 "/zjlxValue "身份证", zjh = idCardNo "142726200001010001",
 * maritalStatus "2"/maritalStatusValue "不详", status "1"/statusValue
 * "正常挂号", ybjsh null, sbbh "10000", contPerName/contPerPhoneNum/
 * contPerRel/contPerRelValue/ContactNum đều null.
 *
 * Quy ước hiển thị (component dùng chung ContactIdentityBlock):
 * - Giá trị null/undefined -> "—" (trống thật).
 * - Giá trị còn tiếng Trung (vd sexValue "男", zjlxValue "身份证",
 *   maritalStatusValue "不详", statusValue "正常挂号") -> hiện thô + gắn nhãn
 *   "(chưa dịch)" — KHÔNG tự dịch bừa.
 * - nlshow (tuổi, giá trị thật "25 tuoi" — đã tiếng Việt) hiện thô, không
 *   gắn nhãn chưa dịch: đây là số + đơn vị tuổi, không phải chuỗi cần dịch.
 */

import { hasNonexistentIsoDate } from './money';
import type { Row } from './patient-lookup';
import type { VisitTimelineEntry } from './visit-timeline';

/** Toàn bộ field liên hệ/nhân thân của 1 dòng đăng ký chờ khám. */
export interface ContactIdentity {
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
  /** SĐT liên hệ (ContactNum) — null khi proc không trả / trả null. */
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

/** Trích các field liên hệ/nhân thân từ 1 dòng registration (Row thô). */
export function contactIdentityFromRow(row: Row): ContactIdentity {
  return {
    sex: asString(field(row, 'sex')),
    sexValue: asString(field(row, 'sexValue')),
    birth: asString(field(row, 'birth')),
    nlshow: asString(field(row, 'nlshow')),
    province: asString(field(row, 'province')),
    city: asString(field(row, 'city')),
    county: asString(field(row, 'county')),
    address: asString(field(row, 'ADDRESS')),
    contPerName: asString(field(row, 'contPerName')),
    // Key thật là contPerPhoneNum; contPerPhone chỉ là fallback nếu proc cũ trả key đó.
    contPerPhone: asString(field(row, 'contPerPhoneNum')) ?? asString(field(row, 'contPerPhone')),
    contPerRel: asString(field(row, 'contPerRel')),
    contPerRelValue: asString(field(row, 'contPerRelValue')),
    contactNum: asString(field(row, 'ContactNum')),
    zjlx: asString(field(row, 'zjlx')),
    zjlxValue: asString(field(row, 'zjlxValue')),
    zjh: asString(field(row, 'zjh')),
    maritalStatus: asString(field(row, 'maritalStatus')),
    maritalStatusValue: asString(field(row, 'maritalStatusValue')),
    status: asString(field(row, 'status')),
    statusValue: asString(field(row, 'statusValue')),
    ybjsh: asString(field(row, 'ybjsh')),
    sbbh: asString(field(row, 'sbbh')),
  };
}

/** Trích các field liên hệ/nhân thân từ 1 lần khám đã gộp (#6). */
export function contactIdentityFromEntry(entry: VisitTimelineEntry): ContactIdentity {
  entry = (typeof entry === 'object' && entry !== null ? entry : {}) as VisitTimelineEntry;
  return {
    sex: asString(entry.sex),
    sexValue: asString(entry.sexValue),
    birth: asString(entry.birth),
    nlshow: asString(entry.nlshow),
    province: asString(entry.province),
    city: asString(entry.city),
    county: asString(entry.county),
    address: asString(entry.address),
    contPerName: asString(entry.contPerName),
    contPerPhone: asString(entry.contPerPhone),
    contPerRel: asString(entry.contPerRel),
    contPerRelValue: asString(entry.contPerRelValue),
    contactNum: asString(entry.contactNum),
    zjlx: asString(entry.zjlx),
    zjlxValue: asString(entry.zjlxValue),
    zjh: asString(entry.zjh),
    maritalStatus: asString(entry.maritalStatus),
    maritalStatusValue: asString(entry.maritalStatusValue),
    status: asString(entry.status),
    statusValue: asString(entry.statusValue),
    ybjsh: asString(entry.ybjsh),
    sbbh: asString(entry.sbbh),
  };
}

/** Chuỗi có chứa ký tự CJK (tiếng Trung) không — để gắn nhãn "(chưa dịch)". */
export function hasCjk(value: string): boolean {
  return typeof value === 'string' && /[\u3400-\u9FFF\uF900-\uFAFF]/.test(value);
}

/**
 * Hiển thị 1 giá trị có cặp mã/giá trị thô (vd sexValue + sex): ưu tiên giá
 * trị, không có giá trị thì hiện "Mã <code>", cả hai đều trống thì "—".
 * Giá trị còn tiếng Trung thì giữ thô + gắn "(chưa dịch)".
 */
export function displayIdentityValue(value: string | null, code: string | null): string {
  // dot-1575: value toàn khoảng trắng/object runtime trước đây hiện ô
  // trống/"[object Object]" và chặn fallback mã; chỉ chuỗi có nội dung.
  const text = typeof value === 'string' && value.trim() !== '' ? value : null;
  const codeText = typeof code === 'string' && code.trim() !== '' ? code.trim() : null;
  const v = text ?? (codeText ? `Mã ${codeText}` : null);
  if (!v) return '—';
  return hasCjk(v) ? `${v} (chưa dịch)` : v;
}

/**
 * Ngày sinh Sett.API ("1990-05-20" hoặc "1990-05-20 00:00:00") -> DD/MM/YYYY.
 * Không parse được thì giữ thô; null/rỗng -> "—". Chỉ lấy phần ngày, không
 * gắn giờ (ngày sinh không có giờ).
 */
export function formatBirthDate(value: string | null | undefined): string {
  if (typeof value !== 'string' || value.trim() === '') return '—'; // dot-1575: runtime lạ không crash .trim
  const s = value.trim();
  if (!s) return '—';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/);
  // dot-1664: ngày sinh không tồn tại (31/02) giữ thô, không thành ngày giả.
  if (m && !hasNonexistentIsoDate(s)) return `${m[3]}/${m[2]}/${m[1]}`;
  return s;
}

/** Ghép địa chỉ từ các phần còn lại; tất cả trống thì null (hiển thị "—"). */
export function formatAddress(ci: Pick<ContactIdentity, 'province' | 'city' | 'county' | 'address'>): string | null {
  const safe = (typeof ci === 'object' && ci !== null ? ci : {}) as typeof ci;
  const parts = [safe.province, safe.city, safe.county, safe.address].filter(
    (p): p is string => typeof p === 'string' && p.trim().length > 0,
  );
  return parts.length > 0 ? parts.join(', ') : null;
}

/** Khối có ít nhất 1 field liên hệ/nhân thân nào khác null không. */
const hasText = (v: unknown): boolean => typeof v === 'string' && v.trim() !== '';

export function hasContactIdentityData(ci: ContactIdentity): boolean {
  ci = (typeof ci === 'object' && ci !== null ? ci : {}) as ContactIdentity;
  // dot-1985: undefined (ci null/hong -> {}) va chuoi trang khong phai
  // du lieu that — truoc day `!== null` dem undefined thanh co du lieu.
  return Object.values(ci).some(hasText);
}

/**
 * Nhóm "người liên hệ" (tên + SĐT + quan hệ + SĐT liên hệ) có dữ liệu thật
 * không. Trên demo nhóm này trống hoàn toàn (contPerName/contPerPhoneNum/
 * contPerRel/contPerRelValue/ContactNum đều null) — giao diện hiện ghi chú
 * trống thật khi nhóm này rỗng, dù địa chỉ/BHYT vẫn có giá trị.
 */
export function hasContactPersonData(ci: ContactIdentity): boolean {
  ci = (typeof ci === 'object' && ci !== null ? ci : {}) as ContactIdentity;
  return [ci.contPerName, ci.contPerPhone, ci.contPerRel, ci.contPerRelValue, ci.contactNum].some(
    hasText,
  );
}

/**
 * Nhóm "thông tin liên hệ" (người liên hệ + địa chỉ + số BHYT) có dữ liệu
 * thật không. Trên demo nhóm này CÓ dữ liệu (province/county/ADDRESS +
 * sbbh "10000"), chỉ riêng nhóm người liên hệ là trống — xem
 * hasContactPersonData cho ghi chú trống thật trên giao diện.
 */
export function hasContactInfoData(ci: ContactIdentity): boolean {
  ci = (typeof ci === 'object' && ci !== null ? ci : {}) as ContactIdentity;
  return [
    ci.contPerName, ci.contPerPhone, ci.contPerRel, ci.contactNum, ci.province,
    ci.city, ci.county, ci.address, ci.ybjsh, ci.sbbh,
  ].some(hasText);
}

/**
 * Lần khám mới nhất (timeline đã sắp mới nhất lên đầu) có dữ liệu liên hệ/
 * nhân thân — dùng làm nguồn cho khối duy nhất ở đầu kết quả #6. Không lần
 * nào có dữ liệu thì null (giao diện fallback lấy lần khám mới nhất để hiện
 * trạng thái trống thật).
 */
export function newestEntryWithContactIdentity(entries: VisitTimelineEntry[]): VisitTimelineEntry | null {
  for (const e of Array.isArray(entries) ? entries : []) {
    if (hasContactIdentityData(contactIdentityFromEntry(e))) return e;
  }
  return null;
}
