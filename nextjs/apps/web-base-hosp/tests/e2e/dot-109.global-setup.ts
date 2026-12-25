import * as fs from 'node:fs';

/**
 * globalSetup dot-109 — login ĐÚNG 1 lần duy nhất cho cả vòng E2E + chụp ảnh.
 * - Nếu /tmp/dot109-storage.json đã có và còn hạn (>5 phút) thì tái dùng,
 *   KHÔNG login lại.
 * - Ngược lại POST /api/auth/login (mật khẩu gốc qua env BASEHOSP_E2E_PASSWORD,
 *   đọc read-only từ Sys_UserLogOn.UserPwdPlaintext qua rs2-sql.sh lúc chạy,
 *   đã verify MD5 670b14728ad9902aecba32e22fa4f6bd + Locked=0; tài khoản demo
 *   000000), lưu cookie ohis_next_session_base_hosp vào storageState. KHÔNG test sai mật
 *   khẩu, KHÔNG ghi mật khẩu/token vào file/log (chỉ cookie session vào /tmp,
 *   không commit).
 * Ngân sách cả vòng dot-109: tối đa 2 lần đúng 000000 (1 ở đây + 1 dự phòng
 * cho probe adopt live); 0 lần sai.
 */
const STORAGE_PATH = '/tmp/dot109-storage.json';
const BASE_URL = process.env.BASEHOSP_E2E_BASE_URL ?? 'http://127.0.0.1:3540';

export default async function globalSetup() {
  try {
    const state = JSON.parse(fs.readFileSync(STORAGE_PATH, 'utf-8')) as {
      cookies?: { name: string; value: string; expires?: number }[];
    };
    const c = state.cookies?.find((x) => x.name === 'ohis_next_session_base_hosp');
    if (c?.value && c.expires && c.expires * 1000 - Date.now() > 5 * 60 * 1000) {
      console.log('[dot-109 globalSetup] tái dùng storageState còn hạn, không login lại');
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
  );
  console.log('[dot-109 globalSetup] login đúng 1 lần, đã lưu /tmp/dot109-storage.json');
}
