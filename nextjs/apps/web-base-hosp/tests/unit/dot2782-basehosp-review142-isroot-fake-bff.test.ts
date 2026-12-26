import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { resolveRootAuthorityWith } from '../../src/lib/authority';
import {
  FAKE_ROOT_AUTH_ACTIONS,
  FAKE_ROOT_BUTTON_ID,
  FAKE_ROOT_SEED_USER_ID,
  hasFakeRootSeedMarker,
  isSeededFakeRootOperator,
} from '../../src/lib/module-button-isroot-fake';

/**
 * dot-2782 review142 slice1 (IsRoot fake wiring BFF): residual
 * dot-2778 — panel ZZFAKE mở nhưng POST ghi vẫn 403 vì base-bff
 * gate bằng resolveRootAuthority thật. Nay resolveRootAuthority
 * công nhận tài khoản seed ZZFAKE_ROOT (IsRoot=1 logic, dấu
 * ZZFAKE) CHỈ khi đủ 4 điều kiện fail-closed: env demo
 * HIS_DEMO_FAKE_ISROOT='1' + userCode ZZFAKE_ROOT + userName
 * chứa ZZFAKE + userId đúng Id seed cố định, và CHỈ cho đúng
 * 3 action ủy quyền Organizes trên nút test2 (dot-2850;
 * least-privilege dot-2778 giữ
 * nguyên: không Submit/Delete, không root toàn cục cho page/
 * A346 reset mật khẩu). Production không đặt env = 403 như
 * non-root; user thường mượn tên ZZFAKE (userId khác) = 403.
 * Seed đảo ngược ở scripts/fake-seed/*zzfake142-root.sql,
 * khóa tài khoản + mật khẩu placeholder, không credential thật.
 */
const DEMO = { HIS_DEMO_FAKE_ISROOT: '1' };
const FAKE = {
  userId: FAKE_ROOT_SEED_USER_ID,
  userCode: 'ZZFAKE_ROOT',
  userName: 'ZZFAKE Quan tri goc demo (IsRoot=1)',
  isRoot: false,
};
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const nonRootFetcher = vi.fn(async (op: { userId?: string | null }) => ({
  userId: op.userId ?? '',
  isRoot: false,
  isAdministrator: false,
  isHospAdministrator: false,
}));

describe('dot2782 IsRoot fake wiring base-bff', () => {
  it('seed marker: đúng Id seed + mã + tên ZZFAKE, env demo bật', () => {
    expect(FAKE_ROOT_SEED_USER_ID).toBe('14200000-0000-4000-8000-000000000001');
    expect(hasFakeRootSeedMarker(FAKE)).toBe(true);
    expect(isSeededFakeRootOperator(FAKE, DEMO)).toBe(true);
    // Env tắt/thiếu/'true' (production) -> không công nhận.
    expect(isSeededFakeRootOperator(FAKE, {})).toBe(false);
    expect(isSeededFakeRootOperator(FAKE, { HIS_DEMO_FAKE_ISROOT: 'true' })).toBe(false);
    // Marker vẫn nhận diện được để audit kể cả khi env tắt.
    expect(hasFakeRootSeedMarker(FAKE)).toBe(true);
  });

  it('user thường mượn dấu ZZFAKE (userId khác/thiếu, suffix, tên thiếu) đều bị từ chối', () => {
    for (const op of [
      { ...FAKE, userId: '00000000-0000-4000-8000-000000000099' },
      { ...FAKE, userId: '' },
      { ...FAKE, userId: null },
      { ...FAKE, userCode: 'ZZFAKE_ROOT_142' },
      { ...FAKE, userCode: 'zzfake_root' },
      { ...FAKE, userName: 'Quan tri goc' },
      { userId: FAKE_ROOT_SEED_USER_ID, userCode: '000000', userName: 'Admin' },
      null,
      undefined,
    ]) {
      expect(isSeededFakeRootOperator(op, DEMO)).toBe(false);
      expect(hasFakeRootSeedMarker(op)).toBe(false);
    }
  });

  it('resolveRootAuthorityWith: fake qua đúng 3 action Organizes, không cần enrich', async () => {
    nonRootFetcher.mockClear();
    for (const action of FAKE_ROOT_AUTH_ACTIONS) {
      await expect(
        resolveRootAuthorityWith(FAKE, nonRootFetcher, { action, env: DEMO, payload: { keyValue: FAKE_ROOT_BUTTON_ID } }),
      ).resolves.toBe(true);
    }
    expect(nonRootFetcher).not.toHaveBeenCalled();
  });

  it('least-privilege: fake không qua Submit/Delete, không root toàn cục (page/A346 không truyền action)', async () => {
    for (const action of [
      'ModuleButton_SubmitForm',
      'ModuleButton_DeleteForm',
      'User_SubmitRevisePassword',
      'Organize_SubmitForm',
      undefined,
    ]) {
      await expect(
        resolveRootAuthorityWith(FAKE, nonRootFetcher, { action, env: DEMO }),
      ).resolves.toBe(false);
    }
    // Không options (caller cũ page/A346) -> hành vi cũ, fake = non-root.
    await expect(resolveRootAuthorityWith(FAKE, nonRootFetcher)).resolves.toBe(false);
  });

  it('env tắt (production) + user thường: fake marker vẫn 403-path (false), root thật vẫn qua', async () => {
    const action = 'ModuleButton_UpdateAuthOrganizeList';
    await expect(
      resolveRootAuthorityWith(FAKE, nonRootFetcher, { action, env: {} }),
    ).resolves.toBe(false);
    await expect(
      resolveRootAuthorityWith(
        { ...FAKE, userId: 'user-thuong' },
        nonRootFetcher,
        { action, env: DEMO },
      ),
    ).resolves.toBe(false);
    // Root thật: cờ session hoặc enrich, không cần env/marker.
    await expect(
      resolveRootAuthorityWith({ ...FAKE, userId: 'root1', isRoot: true }, nonRootFetcher, {
        action: 'ModuleButton_DeleteForm',
        env: {},
      }),
    ).resolves.toBe(true);
    await expect(
      resolveRootAuthorityWith({ userId: 'root2' }, async () => ({
        userId: 'root2',
        isRoot: true,
        isAdministrator: false,
        isHospAdministrator: false,
      })),
    ).resolves.toBe(true);
  });

  it('base-bff wiring: gate root-only truyền action, audit fake riêng, denied marker audit', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('resolveRootAuthority(operator, { action, payload: rawInput })'); // dot-2850: payload khóa fake đúng test2
    expect(bff).toContain('isSeededFakeRootOperator(operator, process.env)');
    expect(bff).toContain('hasFakeRootSeedMarker(operator)');
    expect(bff).toContain('fakeRootDemo');
    const audit = read('src/lib/authz-audit.ts');
    expect(audit).toContain('allowed_fake_root_demo');
    // Page panel dùng cùng seeded marker như BFF (không mở panel cho suffix không seed).
    const page = read('src/app/to-chuc/nut-chuc-nang/page.tsx');
    expect(page).toContain('fakeRootPanelState(operator, process.env)'); // dot-2831: panel 3 mức, cùng marker/env như BFF
  });

  it('seed ZZFAKE_ROOT đảo ngược: guard demo, khóa + placeholder, không credential/role thật', () => {
    const seed = read('scripts/fake-seed/seed-zzfake142-root.sql');
    const cleanup = read('scripts/fake-seed/cleanup-zzfake142-root.sql');
    const verify = read('scripts/fake-seed/verify-zzfake142-root.sql');
    for (const sql of [seed, cleanup, verify]) {
      expect(sql).toContain('ZZFAKE_ROOT');
      expect(sql).toContain(FAKE_ROOT_SEED_USER_ID);
    }
    // Guard org demo DY + chống chiếm tài khoản/gh trùng Id khác.
    expect(seed).toContain("Code = 'DY'");
    expect(seed).toContain('THROW');
    expect(seed).toContain('BEGIN TRANSACTION');
    expect(seed).toContain('IsRoot=1');
    // Tài khoản khóa, mật khẩu placeholder không đăng nhập được, không plaintext.
    expect(seed).toContain('ZZFAKE142-LOCKED-NO-LOGIN');
    expect(seed).toMatch(/Locked[^)]*1|,\s*1\s*,\s*NULL\)/);
    expect(seed).not.toMatch(/UserPwdPlaintext[^)]*'[A-Za-z0-9]/);
    // Không cấp role (không HospAdministrator/admin), không sửa dòng thật.
    expect(seed).not.toContain('INSERT INTO NewtouchHIS_Base.dbo.Sys_UserRole');
    // dot-2831: backfill khoa dot-2808 là UPDATE Sys_Staff duy
    // nhất được phép (đúng dòng marker, DepartmentCode NULL);
    // UPDATE Sys_User / Sys_Staff khác vẫn cấm.
    expect(seed).not.toMatch(/UPDATE\s+NewtouchHIS_Base\.dbo\.Sys_User\b/);
    expect(seed.match(/UPDATE\s+NewtouchHIS_Base\.dbo\.Sys_Staff\b/g)).toHaveLength(1);
    expect(seed).toContain('DepartmentCode IS NULL');
    expect(seed).not.toMatch(/DELETE\s+FROM/);
    // Idempotent: mọi INSERT có guard NOT EXISTS.
    expect(seed.match(/INSERT INTO/g)?.length).toBe(
      seed.match(/IF NOT EXISTS/g)?.length,
    );
    // Cleanup chỉ xóa dòng marker cố định + role link của seed user, transaction.
    expect(cleanup).toContain('BEGIN TRANSACTION');
    expect(cleanup).toContain("CreatorCode = 'ZZFAKE_ROOT'");
    expect(cleanup).toContain('Sys_UserRole');
    expect(cleanup).not.toMatch(/DELETE\s+FROM\s+NewtouchHIS_Base\.dbo\.Sys_Log\b/);
    // Verify chỉ đọc.
    expect(verify).not.toMatch(/INSERT INTO|UPDATE\s|DELETE\s+FROM/);
    expect(verify).toContain('ZZFAKE142');
  });

  it('docs: wiring xong, production tắt env + cleanup ZZFAKE=0, residual live-check parent', () => {
    const doc = read('docs/isroot-fake-zzfake141.md');
    expect(doc).toContain('dot-2782');
    expect(doc).toContain('seed-zzfake142-root.sql');
    expect(doc).toContain('allowed_fake_root_demo');
    expect(doc).toContain('HIS_DEMO_FAKE_ISROOT');
  });
});
