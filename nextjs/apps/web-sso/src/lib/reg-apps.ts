/**
 * Kiểu + helper thuần cho ứng dụng đã đăng ký (AuthAppVO) — KHÔNG import
 * node:* hay ApiClient, để client component (AppsClient) dùng được.
 * Nguồn field: openhis-core AuthAppVO (AuthId, AppId, AppName, Domain, Host,
 * AuthType 1=Web, 2=WebApi). Endpoint KHÔNG trả zt — service lọc zt=1 ở
 * server nên mọi dòng trả về đều đang hoạt động.
 */
export interface RegApp {
  authId: string;
  appId: string;
  appName: string;
  domain: string;
  host: string;
  authType: number | null;
}

// dot-2068 (residual verify63, mẫu Base dot-2067): alias đầu rác
// (mảng/object/bool/số) hoặc chỉ-khoảng-trắng từng chặn alias thật
// phía sau qua `??`; mã 'Infinity'/'NaN' dạng chữ coi như thiếu,
// tên/domain/host giữ nguyên văn (trim đệm). Số vẫn không thành mã.
const pickString = (...values: unknown[]): string => {
  for (const v of values) {
    if (typeof v !== 'string') continue;
    const t = v.trim();
    if (t !== '') return t;
  }
  return '';
};
const pickId = (...values: unknown[]): string => {
  for (const v of values) {
    const t = pickString(v);
    if (t !== '' && !/^[+-]?(Infinity|NaN)$/.test(t)) return t;
  }
  return '';
};
// dot-2102: AuthType backend là int? (AuthAppVO) / enum Web=1,
// WebApi=2 — lẻ 1.5 từng hiện 'Không rõ (1.5)' như mã thật; chỉ số
// nguyên mới là mã (mã nguyên lạ 9/-3 giữ để hiện 'Không rõ (9)'),
// lẻ/bool/mảng/object/chuỗi bỏ qua alias sau như rác dot-2067.
const pickIntNumber = (...values: unknown[]): number | null => {
  for (const v of values) {
    if (typeof v === 'number' && Number.isInteger(v)) return v;
  }
  return null;
};

/** Chuẩn hóa 1 dòng AuthAppVO — chấp nhận cả camelCase lẫn PascalCase. */
export function normalizeRegApp(raw: unknown): RegApp {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    authId: pickId(r.authId, r.AuthId),
    appId: pickId(r.appId, r.AppId),
    appName: pickString(r.appName, r.AppName),
    domain: pickString(r.domain, r.Domain),
    host: pickString(r.host, r.Host),
    authType: pickIntNumber(r.authType, r.AuthType),
  };
}

/** Nhãn loại cấp quyền (enum AuthType vendor: Web=1, WebApi=2). */
export function authTypeLabel(authType: number | null): string {
  if (authType === 1) return 'Web';
  if (authType === 2) return 'WebApi';
  // dot-2068: Infinity/NaN runtime không hiện 'Không rõ (Infinity)'.
  // dot-2102: lẻ runtime cũng không hiện 'Không rõ (1.5)'.
  return authType === null || !Number.isInteger(authType) ? 'Không rõ' : `Không rõ (${authType})`;
}
