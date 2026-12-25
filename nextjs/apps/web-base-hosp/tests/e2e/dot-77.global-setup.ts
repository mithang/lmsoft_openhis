import * as fs from 'node:fs';

/**
 * globalSetup dot-77 — login ĐÚNG 1 lần duy nhất cho cả vòng E2E + chụp ảnh.
 * - Nếu /tmp/dot77-storage.json đã có và còn hạn (>5 phút) thì tái dùng,
 *   KHÔNG login lại.
 * - Ngược lại POST /api/auth/login (mật khẩu gốc qua env BASEHOSP_E2E_PASSWORD,
 *   đọc read-only từ Sys_UserLogOn.UserPwdPlaintext qua rs2-sql.sh lúc chạy;
 *   BFF tự MD5 ở server; tài khoản demo 000000), lưu cookie
 *   ohis_next_session_base_hosp vào storageState. KHÔNG test sai mật khẩu, KHÔNG ghi
 *   mật khẩu/token vào file/log (chỉ cookie session vào /tmp, không commit).
 * Chạy qua config override /tmp/dot77-playwright.config.ts (globalSetup).
 * Ngân sách cả vòng dot-77: tối đa 1 lần đúng 000000 ở đây (probe-gate dùng
 * svc-nextjs nên không tính).
 */
const STORAGE_PATH = '/tmp/dot77-storage.json';
const BASE_URL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3526';

export default async function globalSetup() {
  try {
    const state = JSON.parse(fs.readFileSync(STORAGE_PATH, 'utf-8')) as {
      cookies?: { name: string; value: string; expires?: number }[];
    };
    const c = state.cookies?.find((x) => x.name === 'ohis_next_session_base_hosp');
    if (c?.value && c.expires && c.expires * 1000 - Date.now() > 5 * 60 * 1000) {
      console.log('[dot-77 globalSetup] tái dùng storageState còn hạn, không login lại');
      return;
    }
  } catch {
    // Chưa có file hoặc hỏng → login mới bên dưới.
  }
  const password = process.env.BASEHOSP_E2E_PASSWORD;
  if (!password) throw new Error('Thiếu env BASEHOSP_E2E_PASSWORD — không login được (KHÔNG đoán mật khẩu)');
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    // dot-2538 X-10: khai Origin như browser thật (CSRF fail-closed).
    headers: { 'Content-Type': 'application/json', Origin: new URL(BASE_URL).origin },
    body: JSON.stringify({ username: '000000', password }),
  });
  if (res.status !== 200) throw new Error(`Login BFF thất bại: HTTP ${res.status} — DỪNG, không retry`);
  const body = (await res.json()) as { ok: boolean; user?: { userCode: string } };
  if (!body.ok || body.user?.userCode !== '000000') {
    throw new Error('Login BFF không trả userCode 000000 — DỪNG, không retry');
  }
  const setCookie = res.headers.get('set-cookie') ?? '';
  const m = setCookie.match(/ohis_next_session_base_hosp=([^;]+)/);
  if (!m?.[1]) throw new Error('Login 200 nhưng thiếu cookie ohis_next_session_base_hosp');
  const expires = Math.floor(Date.now() / 1000) + 30 * 60;
  fs.writeFileSync(
    STORAGE_PATH,
    JSON.stringify({
      cookies: [
        {
          name: 'ohis_next_session_base_hosp',
          value: m[1],
          domain: '127.0.0.1',
          path: '/',
          expires,
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ],
      origins: [],
    }),
    'utf-8',
  );
  console.log('[dot-77 globalSetup] login đúng 1 lần, đã lưu storageState');
}
