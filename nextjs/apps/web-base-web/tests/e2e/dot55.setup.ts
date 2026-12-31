import { request } from '@playwright/test';
import fs from 'node:fs';

/**
 * globalSetup dot-55: login ĐÚNG 1 lần duy nhất qua BFF POST /api/auth/login
 * (BaseAPI CheckPwd, gửi PLAINTEXT — BFF tự MD5 ở server) rồi lưu storageState
 * vào /tmp/dot55-auth.json cho mọi test tái dùng. Mật khẩu qua env
 * DOT55_E2E_PASSWORD, KHÔNG ghi vào file. Nếu login thất bại → throw để dừng
 * cả suite, KHÔNG retry (0 lần sai cho phép).
 *
 * Vòng 53 S2: rà lại khớp giao diện/hợp đồng hiện tại — payload login
 * vẫn {username, password} (src/app/api/auth/login/route.ts), cổng
 * staging 3529 khớp baseURL trong playwright.dot55.config.ts; đổi cổng
 * phải đổi cả hai nơi (config ngoài phạm vi slice này). Login qua API
 * nên không phụ thuộc selector/nhãn giao diện mẫu 3.
 */
// Khớp baseURL trong playwright.dot55.config.ts (staging vòng 3529).
const BASE_URL = 'http://127.0.0.1:3529';

export default async function globalSetup() {
  const authFile = '/tmp/dot55-auth.json';
  const password = process.env.DOT55_E2E_PASSWORD;
  if (!password) {
    fs.writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
    return;
  }
  const ctx = await request.newContext({ baseURL: BASE_URL });
  const res = await ctx.post('/api/auth/login', {
    // Vòng 29 S5: middleware kiểm Origin cho request ghi /api/*
    // (chống CSRF same-site) — client không phải browser khai
    // Origin cùng cổng như browser thật.
    headers: { Origin: BASE_URL },
    data: { username: '000000', password },
  });
  if (!res.ok()) {
    const body = await res.text().catch(() => '');
    await ctx.dispose();
    throw new Error(`dot-55 setup: login thất bại (HTTP ${res.status()}): ${body.slice(0, 200)}`);
  }
  await ctx.storageState({ path: authFile });
  await ctx.dispose();
}
