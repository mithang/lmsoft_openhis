import { request } from '@playwright/test';
import type { FullConfig } from '@playwright/test';
import * as fs from 'node:fs';

/**
 * Global setup dot-83: login ĐÚNG 1 lần duy nhất qua BFF API (mật khẩu gốc từ
 * env MRQC_E2E_PASSWORD — đọc read-only từ Sys_UserLogOn qua rs2-sql.sh, KHÔNG
 * ghi vào file), lưu storageState để toàn bộ test E2E + script chụp ảnh §10.5
 * tái dùng cùng phiên (không login lại). Ngân sách vòng: tối đa 2 lần login
 * đúng — setup này dùng 1, để dành 1 cho coordinator verify.
 *
 * Chạy lại: tái dùng storageState còn tươi (<20 phút, session sliding 30 phút)
 * sau khi verify nhanh qua /api/auth/session — KHÔNG login lại, không tốn
 * ngân sách. Riêng dot-83 (không dùng chung file dot-60/dot-64).
 */
const STATE_PATH = '/tmp/dot83-storage.json';

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL as string | undefined;
  if (!baseURL) throw new Error('Thiếu baseURL trong config dot-83');
  if (fs.existsSync(STATE_PATH)) {
    const ageMs = Date.now() - fs.statSync(STATE_PATH).mtimeMs;
    if (ageMs < 20 * 60 * 1000) {
      const ctx = await request.newContext({ baseURL, storageState: STATE_PATH });
      try {
        const res = await ctx.get('/api/auth/session');
        const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
        if (res.ok() && json?.ok) {
          console.warn('dot-83 setup: tái dùng phiên đã login (không login lại)');
          return;
        }
      } finally {
        await ctx.dispose();
      }
      console.warn('dot-83 setup: phiên cũ hết hạn, login lại 1 lần');
    }
  }
  const password = process.env.MRQC_E2E_PASSWORD;
  if (!password) throw new Error('Thiếu env MRQC_E2E_PASSWORD — không login E2E dot-83');
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post('/api/auth/login', {
    data: { username: '000000', password },
  });
  const json = (await res.json()) as { ok?: boolean; user?: { userCode?: string } };
  if (!res.ok() || !json.ok) {
    throw new Error(`Login BFF dot-83 thất bại (HTTP ${res.status()}): ${JSON.stringify(json)}`);
  }
  if (json.user?.userCode !== '000000') throw new Error('Login BFF dot-83 trả userCode lạ, dừng');
  await ctx.storageState({ path: STATE_PATH });
  await ctx.dispose();
  if (!fs.existsSync(STATE_PATH)) throw new Error('Không lưu được storageState dot-83');
}

export default globalSetup;
