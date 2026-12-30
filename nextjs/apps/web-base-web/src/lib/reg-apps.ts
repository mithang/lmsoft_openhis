/**
 * Kiểu + helper thuần cho ứng dụng hệ thống đã đăng ký (AuthAppVO) — dot-123
 * #135. KHÔNG import node:* hay ApiClient, để client component dùng được.
 * Nguồn field: probe-gate dot-123 (GetRegAppList, 12 dòng, code 10000):
 * authId, appId, appName, domain, host, authType. Endpoint KHÔNG trả zt —
 * service lọc zt=1 ở server nên mọi dòng trả về đều đang hoạt động
 * (mẫu SSO web-sso/src/lib/reg-apps.ts dot-53).
 */
export interface RegApp {
  authId: string;
  appId: string;
  appName: string;
  domain: string;
  host: string;
  authType: number | null;
}

// dot-2067: alias đầu rác (mảng/object/bool/số) hoặc chỉ-khoảng-trắng
// từng chặn alias thật phía sau qua `??` — lấy chuỗi không trống đầu
// tiên; mã 'Infinity'/'NaN' dạng chữ coi như thiếu (mẫu dot-2064),
// tên/domain/host giữ nguyên văn. Số vẫn không thành mã (hợp đồng cũ).
const pickString = (...values: unknown[]): string => {
  for (const v of values) {
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s !== '') return s;
  }
  return '';
};
const pickId = (...values: unknown[]): string => {
  for (const v of values) {
    const s = pickString(v);
    if (s !== '' && !/^[+-]?(Infinity|NaN)$/.test(s)) return s;
  }
  return '';
};
// dot-2067: authType Infinity/NaN từng hiện 'Không rõ (Infinity)';
// chuỗi/rác ở khóa đầu cũng chặn AuthType thật phía sau.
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

/** Nhãn loại cấp quyền (enum AuthType vendor: Web=1, WebApi=2 — mẫu SSO). */
export function authTypeLabel(authType: number | null): string {
  if (authType === 1) return 'Web';
  if (authType === 2) return 'WebApi';
  // dot-2102: Infinity/NaN/lẻ runtime không hiện 'Không rõ (1.5)'.
  return authType === null || !Number.isInteger(authType) ? 'Không rõ' : `Không rõ (${authType})`;
}

/** Lọc theo từ khóa tên/AppId/domain, không phân biệt hoa/thường. */
export function filterRegApps(apps: RegApp[], keyword: string): RegApp[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return apps;
  return apps.filter((a) => `${a.appName} ${a.appId} ${a.domain}`.toLowerCase().includes(q));
}

/**
 * dot-2132 (partial-fix86): chốt danh sách ứng dụng phía client —
 * BFF GET /api/applications trả catalogOk {ok:true,
 * data:normalizeRegApp[]} nên mỗi dòng spec là chuỗi đã trim +
 * authType int|null (mã nguyên lạ/âm/0 giữ để hiện 'Không rõ (n)').
 * Component trước đây setApps trần (base-hosp) hoặc chỉ lọc
 * non-object (base-web dot-2054): dòng null vỡ filterRegApps,
 * appId/appName object vỡ render, authType lẻ/chuỗi/1e21 hiện
 * nhãn giả. Sai shape -> null để hiện lỗi, không rỗng giả.
 */
export function regAppRowsState(data: unknown): RegApp[] | null {
  if (!Array.isArray(data)) return null;
  // Vòng 18 S1: mảng thưa có lỗ từng bị filter bỏ lặng thành danh
  // sách thiếu/rỗng giả; trùng authId (khóa chính Sys_Auth_App)
  // hoặc appId không trống (khóa chọn chi tiết ở giao diện) từng
  // hiện tổng số ứng dụng giả/chọn nhầm dòng. Lệch spec -> null để
  // hiện lỗi; [] thật giữ nguyên. authType gốc là int32? nên giá
  // trị ngoài trần int32 thành không rõ như lẻ/chuỗi ở dot-2132,
  // còn 0/null/biên int32 thật giữ nguyên.
  for (let i = 0; i < data.length; i += 1) {
    if (!(i in data)) return null;
  }
  // Vòng 19 S1: dòng không phải đối tượng từng bị lọc lặng thành
  // danh sách thiếu/rỗng giả. BFF /api/applications đã typed
  // fail-closed phía máy chủ (AuthAppRowSchema) nên dòng rác ở đây
  // là lệch hợp đồng -> null để hiện lỗi; trường rác trong dòng
  // đối tượng vẫn chuẩn hóa như hợp đồng cũ, [] thật giữ nguyên.
  if (
    !data.every((r) => !!r && typeof r === 'object' && !Array.isArray(r))
  ) {
    return null;
  }
  const rows = (data as Record<string, unknown>[]).map((r) => {
    const app = normalizeRegApp(r);
    return {
      ...app,
      authType:
        app.authType !== null &&
        app.authType >= -2147483648 &&
        app.authType <= 2147483647
          ? app.authType
          : null,
    };
  });
  const seenAuthIds = new Set<string>();
  const seenAppIds = new Set<string>();
  for (const row of rows) {
    if (row.authId) {
      if (seenAuthIds.has(row.authId)) return null;
      seenAuthIds.add(row.authId);
    }
    if (row.appId) {
      if (seenAppIds.has(row.appId)) return null;
      seenAppIds.add(row.appId);
    }
  }
  return rows;
}
