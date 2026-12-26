import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2825 review149 slice1 (IsRoot A111/A113 + A211, residual r148):
 * r148 fake ZZFAKE_ROOT login OK nhưng 0 role/menu nên trang
 * /to-chuc/nut-chuc-nang không có nút Ủy quyền cơ sở (panel chưa
 * exercised, 0 POST); A211 driver gửi file ZZFAKE146.png trong khi
 * interlock allowlist đòi prefix ZZFAKE147 nên POST bị abort.
 * Slice này: seed grant menu/button đảo ngược cho ZZFAKE_ROOT
 * (role riêng org demo, cấp chuỗi module chứa nút test2 +
 * ItemType=2 cho chính nút test2, cleanup chỉ dòng marker) và
 * patch plan driver A211 (driver nằm hidden_files ngoài phạm vi
 * repo nên khóa bằng tài liệu patch + test này, web-checker áp).
 * Senior tự approve (quy trình 6 bước; least-privilege: chỉ 1
 * nhánh menu + 1 nút, không Administrator, không mở khóa).
 */

const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const seedPath = 'scripts/fake-seed/seed-zzfake149-isroot-grant.sql';
const cleanupPath = 'scripts/fake-seed/cleanup-zzfake149-isroot-grant.sql';
const verifyPath = 'scripts/fake-seed/verify-zzfake149-isroot-grant.sql';
const patchPath = 'scripts/fake-seed/a211-driver-zzfake147-patch.md';

describe('dot-2825 seed grant ZZFAKE_ROOT đảo ngược (script, không chạy)', () => {
  it('đủ seed/cleanup/verify + patch plan A211', () => {
    for (const p of [seedPath, cleanupPath, verifyPath, patchPath]) {
      expect(existsSync(join(appRoot, p)), p).toBe(true);
    }
  });

  it('role riêng ZZFAKE_ROOT org demo, không admin, không mở khóa/mật khẩu', () => {
    const seed = read(seedPath);
    expect(seed).toContain('ZZFAKE_ROOT');
    expect(seed).toContain('Sys_Role');
    expect(seed).toContain('Sys_UserRole');
    expect(seed).toContain('Sys_RoleAuthorize');
    expect(seed).not.toMatch(/'HospAdministrator'|'Administrator'/);
    // Không đụng LogOn: seed grant không mở khóa, không đặt mật khẩu.
    expect(seed).not.toMatch(/UPDATE[^;]*Sys_UserLogOn/i);
    expect(seed).not.toMatch(/Locked\s*=\s*0/);
  });

  it('cấp chuỗi module chứa nút test2 + ItemType=2 nút, guard THROW, transaction', () => {
    const seed = read(seedPath);
    expect(seed).toContain('test2');
    expect(seed).toContain('Sys_ModuleButton');
    expect(seed).toMatch(/ItemType/);
    // Chuỗi cha module đệ quy (thiếu cha -> orphan bị tỉa như 146).
    expect(seed).toMatch(/WITH\s+chain|ParentId/i);
    expect(seed).toContain('THROW');
    expect(seed).toMatch(/BEGIN TRANSACTION/);
    // Idempotent: chỉ insert khi chưa có.
    expect(seed).toMatch(/NOT EXISTS/);
  });

  it('cleanup đảo ngược chỉ dòng marker ZZFAKE; verify SELECT-only', () => {
    const cleanup = read(cleanupPath);
    expect(cleanup).toContain('ZZFAKE_ROOT');
    expect(cleanup).toMatch(/DELETE/i);
    expect(cleanup).toMatch(/BEGIN TRANSACTION/);
    // Không xóa user/staff/module/button thật, chỉ grant+role seed.
    expect(cleanup).not.toMatch(/DELETE\s+FROM\s+NewtouchHIS_Base\.dbo\.Sys_User\b/i);
    expect(cleanup).not.toMatch(/DELETE\s+FROM\s+NewtouchHIS_Base\.dbo\.Sys_Module\b/i);
    expect(cleanup).not.toMatch(/DELETE\s+FROM\s+NewtouchHIS_Base\.dbo\.Sys_ModuleButton\b/i);
    const verify = read(verifyPath);
    expect(verify).not.toMatch(/^\s*(INSERT|UPDATE|DELETE|MERGE)\b/im);
    expect(verify).toContain('ZZFAKE_ROOT');
    expect(verify).toContain('test2');
  });
});

describe('dot-2825 patch plan driver A211 ZZFAKE147', () => {
  it('khóa tên file ZZFAKE147.png + DATALENGTH, cấm ZZFAKE146.png ở flow lưu', () => {
    const patch = read(patchPath);
    expect(patch).toContain('ZZFAKE147.png');
    expect(patch).toContain('DATALENGTH(ImageData)');
    expect(patch).toContain('r144_a211_save');
    // Nêu rõ interlock prefix là nguồn sự thật, driver phải khớp.
    expect(patch).toMatch(/allow_seed_body|interlock/i);
  });
});
