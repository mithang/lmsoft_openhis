/**
 * Chuẩn hoá chuỗi hiển thị/tìm kiếm dùng chung web-cis (dot-1578).
 *
 * Residual sau dot-1535/1548/1563: nhiều điểm còn dùng `??`/`||` với
 * chuỗi chỉ-khoảng-trắng (truthy) nên fallback không chạy — tên/mã
 * trắng chặn giá trị thật phía sau, ô hiển thị trắng thay vì '—',
 * filter trắng/đệm gửi nguyên văn upstream. Cột char của vendor đệm
 * khoảng trắng nên "chỉ khoảng trắng" phải coi như thiếu ở mọi tầng
 * so khớp/hiển thị/gửi đi, nhất quán các vòng trước.
 */

/** Giá trị đầu tiên không trống sau trim; tất cả trống/thiếu -> ''. */
export function firstNonBlank(
  ...values: readonly (string | null | undefined)[]
): string {
  for (const v of values) {
    const s = (v ?? '').trim();
    if (s !== '') return s;
  }
  return '';
}

/** Ô hiển thị: null/thiếu/chỉ-khoảng-trắng -> '—', đệm -> đã trim. */
export function displayText(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  const s = String(v).trim();
  return s === '' ? '—' : s;
}

/**
 * Lọc tìm kiếm gửi BFF/upstream: trim từng giá trị, bỏ khóa
 * trống/chỉ-khoảng-trắng (trước đây `v !== ''` giữ cả '   ' và mã
 * đệm ' 01000 ' gửi nguyên văn nên khớp chính xác phía gốc trượt).
 * Giá trị '0' vẫn giữ — chỉ khoảng trắng mới là thiếu.
 */
export function cleanSearchFilters(
  filters: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(filters)) {
    const s = v.trim();
    if (s !== '') out[k] = s;
  }
  return out;
}

/**
 * Đích redirect sau đăng nhập/adopt — CHỈ path tương đối cùng origin.
 * Đệm khoảng trắng quanh path thật vẫn nhận (trim trước); URL tuyệt
 * đối, `//evil`, backslash, trống -> '/'. Dùng chung LoginForm +
 * sso-adopt để không lệch luật chống open-redirect.
 */
export function resolveSafeNextPath(next: string | null | undefined): string {
  const target = (next ?? '').trim();
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) {
    return '/';
  }
  return target;
}
