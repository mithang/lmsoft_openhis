/**
 * dot-2410 (review vòng 14, A357): Ward/Selectzccx — Views/Ward/
 * Form floating selector cho kzr_gh (xz=1), hsz_gh (xz=2),
 * kfzlsz_gh (xz=3), cột Họ tên Name / Mã nhân viên gh / Chức danh
 * zc, nhấp đúp điền gh. Repo SysWardRepo.Selectzccx: Sys_Staff
 * theo tổ chức phiên, zt='1', zc='zrys'/'hsz'/'zlsz' và CASE trả
 * nhãn Trưởng khoa / Y tá trưởng / Trưởng kỹ thuật viên phục hồi
 * chức năng; xz khác 1/2 (kể cả thiếu -> API mặc định 0) rơi nhánh
 * zlsz nên client chỉ gửi xz 1/2/3 tường minh và chặn xz hỏng
 * trước khi gọi mạng. Caption gốc cả 3 selector đều ghi
 * "Trưởng khoa" (sao chép) — panel dùng nhãn đúng vai. HOSP.API
 * Ward_Selectzccx ép Org(session), allowlist BFF 'rows' đã có.
 * Chỉ đọc: chọn dòng xem trước gh sẽ điền, không tự ghi khu bệnh.
 */

export interface WardHeadRole {
  xz: number;
  field: string;
  label: string;
}

export const WARD_HEAD_ROLES: WardHeadRole[] = [
  { xz: 1, field: 'kzr_gh', label: 'Trưởng khoa' },
  { xz: 2, field: 'hsz_gh', label: 'Y tá trưởng' },
  { xz: 3, field: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng' },
];

export interface WardHeadRow {
  Name: string;
  gh: string;
  zc: string;
}

export type WardHeadFetch = (
  input: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

const MALFORMED =
  'Dữ liệu nhân viên phụ trách khu bệnh trả về không đúng định dạng, chưa thể hiển thị';

export function wardHeadRole(xz: number): WardHeadRole {
  const role = WARD_HEAD_ROLES.find((r) => r.xz === xz);
  if (!role) throw new Error('Vai phụ trách khu bệnh không hợp lệ');
  return role;
}

function requiredText(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) throw new Error(MALFORMED);
  return v.trim();
}

/**
 * Fail-closed: mảng Getcz, Name/gh đủ, zc phải đúng nhãn CASE của
 * xz đã hỏi (lệch vai = dữ liệu không khớp truy vấn), trùng gh
 * làm giá trị điền mơ hồ nên lỗi. [] là rỗng thật (tổ chức chưa có
 * nhân viên vai này hiệu lực), khác lỗi BFF/malformed.
 */
export function wardHeadsFromRows(data: unknown, xz: number): WardHeadRow[] {
  const role = wardHeadRole(xz);
  if (!Array.isArray(data)) throw new Error(MALFORMED);
  const seen = new Set<string>();
  return data.map((v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) {
      throw new Error(MALFORMED);
    }
    const r = v as Record<string, unknown>;
    const row: WardHeadRow = {
      Name: requiredText(r.Name),
      gh: requiredText(r.gh),
      zc: requiredText(r.zc),
    };
    if (row.zc !== role.label || seen.has(row.gh)) throw new Error(MALFORMED);
    seen.add(row.gh);
    return row;
  });
}

/** Lọc client theo họ tên/mã nhân viên. */
export function filterWardHeads(
  rows: WardHeadRow[],
  keyword: string,
): WardHeadRow[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return rows;
  return rows.filter((r) =>
    [r.Name, r.gh].some((s) => s.toLowerCase().includes(kw)),
  );
}

/** Giá trị form khu bệnh gốc nhận khi chọn: field theo xz = gh. */
export function wardHeadFill(
  row: WardHeadRow,
  xz: number,
): Record<string, string> {
  return { [wardHeadRole(xz).field]: row.gh };
}

export async function fetchWardHeads(
  fetchFn: WardHeadFetch,
  xz: number,
): Promise<WardHeadRow[]> {
  wardHeadRole(xz);
  const qs = new URLSearchParams({ action: 'Ward_Selectzccx', xz: String(xz) });
  const res = await fetchFn(`/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return wardHeadsFromRows(json.data, xz);
}
