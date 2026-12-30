import { request } from '@playwright/test';
import fs from 'node:fs';

/**
 * globalSetup dot-56: login ĐÚNG 1 lần duy nhất qua BFF POST /api/auth/login
 * (BaseAPI CheckPwd, gửi PLAINTEXT — BFF tự MD5 ở server) rồi lưu storageState
 * vào /tmp/dot56-auth.json cho mọi test + chụp ảnh tái dùng. Mật khẩu qua env
 * DOT56_E2E_PASSWORD, KHÔNG ghi vào file. Nếu login thất bại → throw để dừng
 * cả suite, KHÔNG retry (0 lần sai cho phép).
 */
export default async function globalSetup() {
  const authFile = '/tmp/dot56-auth.json';
  const password = process.env.DOT56_E2E_PASSWORD;
  if (!password) {
    fs.writeFileSync(authFile, JSON.stringify({ cookies: [], origins: [] }));
    return;
  }
  const ctx = await request.newContext({ baseURL: 'http://127.0.0.1:3522' });
  const res = await ctx.post('/api/auth/login', {
    // Vòng 29 S5: middleware kiểm Origin cho request ghi /api/*
    // (chống CSRF same-site) — client không phải browser khai
    // Origin cùng cổng như browser thật.
    headers: { Origin: 'http://127.0.0.1:3522' },
    data: { username: '000000', password },
  });
  if (!res.ok()) {
    const body = await res.text().catch(() => '');
    await ctx.dispose();
    throw new Error(`dot-56 setup: login thất bại (HTTP ${res.status()}): ${body.slice(0, 200)}`);
  }
  await ctx.storageState({ path: authFile });
  await ctx.dispose();
}
