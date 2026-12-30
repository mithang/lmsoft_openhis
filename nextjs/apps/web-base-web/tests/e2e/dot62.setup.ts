import { request } from '@playwright/test';
import type { FullConfig } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * Global setup dot-62: login ĐÚNG 1 lần duy nhất qua BFF API (mật khẩu gốc từ
 * env DOT62_E2E_PASSWORD — đọc read-only từ Sys_UserLogOn qua rs2-sql.sh, KHÔNG
 * ghi vào file), lưu storageState để toàn bộ test E2E + script chụp ảnh §10.5
 * tái dùng cùng phiên (không login lại). Ngân sách vòng: tối đa 2 lần login
 * đúng — setup này dùng 1, để dành 1 cho coordinator verify.
 *
 * Chạy lại: tái dùng storageState còn tươi (<20 phút, session sliding 30 phút)
 * sau khi verify nhanh qua /api/auth/session — KHÔNG login lại, không tốn
 * ngân sách.
 */
const STATE_PATH = '/tmp/dot62-storage.json';

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL as string | undefined;
  if (!baseURL) throw new Error('Thiếu baseURL trong config dot-62');
  if (fs.existsSync(STATE_PATH)) {
    // Luôn verify session thật trước: còn sống thì tái dùng, không login lại
    // (kể cả khi file >20 phút — session sliding 30 phút có thể vẫn sống).
    // LƯU Ý: cookie session có flag Secure nên APIRequestContext của Playwright
    // KHÔNG tự gửi nó qua http:// (dù browser thì gửi được vì 127.0.0.1 là
    // loopback đáng tin) — vì vậy gửi Cookie header thủ công thay vì dựa vào
    // storageState của request context.
    const stored = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as {
      cookies?: { name: string; value: string }[];
    };
    const cookieHeader = (stored.cookies ?? []).map((c) => `${c.name}=${c.value}`).join('; ');
    const ctx = await request.newContext({ baseURL });
    try {
      const res = await ctx.get('/api/auth/session', {
        headers: cookieHeader ? { Cookie: cookieHeader } : {},
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (res.ok() && json?.ok) {
        console.log('dot-62 setup: tái dùng phiên đã login (không login lại)');
        return;
      }
    } finally {
      await ctx.dispose();
    }
    console.log('dot-62 setup: phiên cũ hết hạn, login lại 1 lần');
  }
  const password = process.env.DOT62_E2E_PASSWORD;
  if (!password) throw new Error('Thiếu env DOT62_E2E_PASSWORD — không login E2E dot-62');
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post('/api/auth/login', {
    // Vòng 29 S5: middleware kiểm Origin cho request ghi /api/*
    // (chống CSRF same-site) — client không phải browser khai
    // Origin cùng cổng như browser thật.
    headers: { Origin: new URL(baseURL).origin },
    data: { username: '000000', password },
  });
  const json = (await res.json()) as { ok?: boolean; user?: { userCode?: string } };
  if (!res.ok() || !json.ok) {
    throw new Error(`Login BFF dot-62 thất bại (HTTP ${res.status()}): ${JSON.stringify(json)}`);
  }
  if (json.user?.userCode !== '000000') throw new Error('Login BFF dot-62 trả userCode lạ, dừng');
  await ctx.storageState({ path: STATE_PATH });
  await ctx.dispose();
  if (!fs.existsSync(STATE_PATH)) throw new Error('Không lưu được storageState dot-62');
}

export default globalSetup;
