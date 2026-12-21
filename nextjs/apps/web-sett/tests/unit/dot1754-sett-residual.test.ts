import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveVendorSort, toPublicUser } from '@/lib/users';

/**
 * dot-1754 Sett residual (stacked dot-1747 dd606b328, base V2.2 544f734ca;
 * verify dot-1747 CONDITIONAL PASS — fix-forward test-only literal dot1602
 * theo source dot-1637 + residual hẹp QueueBoard total cũ cạnh panel lỗi).
 * 1) Schema allowlist người dùng: SysUserRowSchema .strip() thay
 *    .passthrough() — field lạ vendor trả thêm không lọt về browser,
 *    consumer list/detail chỉ đọc 12 field đã khai. Sort client gửi key
 *    allowlist 'account' thay 'Account' rơi fallback trùng hợp (vendor
 *    vẫn nhận Account qua resolveVendorSort).
 * 2) Manual selector existence/readonly: field đích selector (patId/
 *    bxCode hồ sơ bảo hiểm) readonly như gốc — chỉ chọn dòng thật mới
 *    ghi khóa; field cùng tên không selector (bxCode tạo công ty) vẫn
 *    nhập tay. Thiếu khóa báo chọn bằng tra cứu, không báo nhập tay.
 * 3) QueueBoard/AdminOps typed narrowing: envelope unknown + guard/
 *    bffObject/bffCount thay cast thẳng; QueueBoard lỗi xóa cả total.
 * Không quyết: catalogue select-* allowlist cột (schema ngoài repo),
 * svcOrganizeId fallback org demo, formatCellValue package cross-portal.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1754 schema allowlist người dùng + sort canonical', () => {
  it('toPublicUser chỉ giữ 12 field đã khai, field lạ/nhạy cảm bị strip', () => {
    const pub = toPublicUser({
      gh: 'GH1', name: 'Nguyen Van A', departmentCode: 'K01', departmentName: 'Khoa A',
      organizeId: 'ORG1', organizeName: null, id: 'U1', topOrganizeId: 'ORG1',
      account: '000000', languageType: null, locked: false, zt: '1',
      userPassword: 'HASH_BI_LO', userSecretkey: 'SECRET_BI_LO',
      futureSensitiveField: 'KHONG_DUOC_LO', roleIdList: ['admin'],
    }) as Record<string, unknown>;
    expect(Object.keys(pub).sort()).toEqual([
      'account', 'departmentCode', 'departmentName', 'gh', 'id', 'languageType',
      'locked', 'name', 'organizeId', 'organizeName', 'topOrganizeId', 'zt',
    ]);
    expect(pub['account']).toBe('000000');
    const users = src('src/lib/users.ts');
    expect(users).toContain('.strip();');
    expect(users).not.toContain('  .passthrough();');
  });

  it('sort client là key allowlist account, vendor vẫn nhận Account', () => {
    const client = src('src/app/nguoi-dung/UsersClient.tsx');
    expect(client).toContain("sort: 'account'");
    expect(client).toContain('sort=account&order=asc');
    expect(client).not.toContain("sort: 'Account'");
    expect(client).not.toContain('sort=Account');
    expect(resolveVendorSort('account')).toBe('Account');
  });
});

describe('dot-1754 selector target readonly (existence qua chọn dòng thật)', () => {
  it('panel: chỉ field đích selector + derivedFrom mới readonly', () => {
    const panel = src('src/components/SettParityPanel.tsx');
    expect(panel).toContain(
      'const selectorTargets = new Set((section.selectors ?? []).map((s) => s.targetField));',
    );
    expect(panel).toContain('readOnly={!!f.derivedFrom || selectorTargets.has(f.name)}');
    expect(panel).toContain('Vui lòng chọn ${missing.label} bằng tra cứu phía trên');
    // Chọn dòng vẫn ghi khóa qua onPick/setField như cũ, payload nguyên.
    expect(panel).toContain('onPick(selector.targetField, value);');
    expect(panel).toContain('currentValue={values[s.targetField] ?? \'\'}');
  });

  it('patId/bxCode hồ sơ có selector; bxCode tạo công ty không selector vẫn nhập tay', () => {
    const bhyt = src('src/app/bao-hiem-y-te/page.tsx');
    const commercial = src('src/app/bao-hiem/page.tsx');
    expect(bhyt).toContain("selectors: [{ targetField: 'patId'");
    expect(commercial).toContain("{ targetField: 'patId'");
    expect(commercial).toContain("{ targetField: 'bxCode'");
    // Section tạo công ty (SybxSubmit) không có selectors nên bxCode ở đó
    // không vào selectorTargets của section mình.
    const createSection = commercial.slice(
      commercial.indexOf('CommercialInsurance_SubmitForm'),
      commercial.indexOf('Đăng ký hồ sơ'),
    );
    expect(createSection.length).toBeGreaterThan(0);
    expect(createSection).not.toContain('selectors:');
    expect(bhyt).not.toContain('vẫn sửa tay');
    expect(commercial).not.toContain('vẫn sửa tay');
  });
});

describe('dot-1754 QueueBoard/AdminOps typed + total cũ', () => {
  it('QueueBoard: envelope unknown, guard narrowing, lỗi xóa rows+total+banner', () => {
    const s = src('src/components/QueueBoard.tsx');
    expect(s).toContain('ok?: unknown;');
    expect(s).toContain('data?: unknown; // dot-1796: data/pagination qua bffObject duoi'); // dot-1801 fix-forward
    expect(s).not.toContain('list: QueueRow[]');
    expect(s).toContain('const list = bffObjectRows<QueueRow>(data.list);'); // dot-1801 fix-forward dot-1796
    expect(s).toContain('bffCount(bffObject(data.pagination)?.records, list.length)'); // dot-1801 fix-forward
    const bffError = s.slice(s.indexOf('KHÔNG dùng snapshot'), s.indexOf('const list = bffObjectRows<QueueRow>(data.list)'));
    expect(bffError).toContain('setRows(null);');
    expect(bffError).toContain('setTotal(null);');
    expect(bffError).toContain('setShowingSnapshot(false);');
    const noSnap = s.slice(s.indexOf('if (!restoreSnapshot()) {'));
    expect(noSnap).toContain('setTotal(null);');
    // Đường tươi/snapshot vẫn đặt total thật như cũ.
    expect(s).toContain('setTotal(total);');
    // dot-2140: dot-2108 nang total snapshot nho hon so dong that
    // (tong gia) bang Math.max — khoa ban that thay needle tran.
    expect(s).toContain('setTotal(Math.max(snap.data.total, snap.data.rows.length));');
  });

  it('AdminOps: ok/error unknown + bffObject narrowing, total nguyên guard', () => {
    const s = src('src/components/AdminOpsDashboard.tsx');
    expect(s).toContain('{ ok?: unknown; error?: unknown; data?: unknown }');
    expect(s).toContain('const obj = bffObject(v);');
    expect(s).not.toContain('ok: boolean; error?: string');
    expect(s.match(/Number\.isInteger\(obj\.total\)/g)).toHaveLength(2);
    expect(s).toContain('if (nextErrors.length === 0) setLastUpdated(new Date());');
  });
});
