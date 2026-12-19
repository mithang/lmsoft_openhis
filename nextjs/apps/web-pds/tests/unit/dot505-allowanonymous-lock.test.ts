import { readdirSync, readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-505 (theo dot-504): khoa tinh be mat [AllowAnonymous] backend = 16 / 7 file.
 * Them/bot/doi attribute anonymous phai sua test nay co chu dich (kem quyet dinh
 * auth/F-API-01 tuong ung) — khong duoc mo anonymous am tham.
 * Chi dem attribute trong [...], ke ca [HttpPost, AllowAnonymous], ten day du
 * ...Authorization.AllowAnonymous va hau to Attribute; khong dem chu nhac trong
 * comment thuong. Alias `using X = ...AllowAnonymousAttribute` nam ngoai pham
 * vi khoa tinh nay.
 */
const root = resolve(__dirname, '../../../../..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'bin', 'obj', '.next']);
const ATTR =
  /\[\s*(?:[\w.]+\s*(?:\([^)]*\))?\s*,\s*)*?(?:(?:global::)?[\w.]+\.)?AllowAnonymous(?:Attribute)?\b/g;

const EXPECTED: Record<string, number> = {
  'Newtouch.HIS.Center/NewtouchHIS.AuthenticationCenter/Controllers/AuthController.cs': 3,
  'Newtouch.HIS.Center/NewtouchHIS.AuthenticationCenter/Controllers/LoginController.cs': 1,
  'Newtouch.HIS.Center/NewtouchHIS.WebAPI.Manage/Areas/HisJob/Controllers/NoticeJobController.cs': 6,
  'Newtouch.HIS.Center/NewtouchHIS.WebAPI.Manage/Controllers/AuthController.cs': 2,
  'Newtouch.HIS.Center/NewtouchHIS.WebAPI.Manage/Controllers/LoginController.cs': 1,
  'Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/LoginController.cs': 1,
  'Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/SystemController.cs': 2,
};

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const p = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(p, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.cs')) {
      out.push(p);
    }
  }
}

describe('dot-505 AllowAnonymous lock', () => {
  it('dung 16 attribute tren 7 file, dung tung file', () => {
    const files: string[] = [];
    walk(root, files);
    const found: Record<string, number> = {};
    for (const file of files) {
      const n = readFileSync(file, 'utf8').match(ATTR)?.length ?? 0;
      if (n > 0) found[relative(root, file).split(sep).join('/')] = n;
    }
    expect(Object.keys(found).length).toBe(7);
    expect(Object.values(found).reduce((a, b) => a + b, 0)).toBe(16);
    expect(found).toEqual(EXPECTED);
  }, 30_000);
});
