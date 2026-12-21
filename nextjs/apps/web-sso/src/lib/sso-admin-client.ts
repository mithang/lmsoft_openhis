'use client';

/** Gọi BFF dispatch quản trị SSO (dot-142) từ client component. */
export async function ssoAdmin<T = unknown>(
  action: string,
  params: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch('/api/quan-tri/sso-admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    data?: T;
    error?: string;
  };
  // dot-2132: envelope BFF ok luôn boolean — ok truthy ('false'/1)
  // hoặc body null/mảng không được coi là thành công.
  if (!res.ok || !json || typeof json !== 'object' || Array.isArray(json) || json.ok !== true) {
    // dot-2105: error object/mảng/bool qua ?? thành '[object Object]'
    // hiện thô; chỉ chuỗi có nội dung (mẫu dot-2104).
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return json.data as T;
}

export const inputCls =
  'min-h-[44px] w-full rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
export const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md border border-teal-700 bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50';
export const btnGhostCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50';
export const labelCls = 'flex flex-col gap-1 text-sm font-medium text-slate-800';
