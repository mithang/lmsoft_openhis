import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ADVICE_COLS, BLCTGL_COLS, BLYS_GRID_COLS, BLYS_TREE_COLS, DIAG_COLS,
  EMR_DENIED_AUTO_COLS, HLJL_COLS, LIS_PACS_COLS, NURSING_PAT_COLS,
  OUTPATIENT_COLS, OUTPATIENT_TREE_COLS, PAT_COLS, RULES_TREE_COLS,
  STRUCTURE_COLS, SURGERY_COLS, TREE_COLS, YZ_COLS_CQ, YZ_COLS_LS,
  isDeniedAutoColumn, pickColumns, scalarEntries,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1377 (residual verify dot-1369, chồng dot-1369): nhánh preferred của
 * pickColumns trước đây không qua denylist dot-1344/1356 — preferred mới
 * thêm sau có thể vô tình lộ OrganizeId/AppId/CreatorCode... thành cột.
 * Khóa: denylist áp cho cả preferred (kể cả rows rỗng, mọi biến thể
 * hoa/thường), cột nghiệp vụ preferred hiện tại giữ đủ từng danh sách,
 * EntityForm/scalarEntries giữ nguyên trường sửa (ranh giới dot-1356).
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/** Từng danh sách preferred inline riêng lẻ (không gộp, để so khớp đủ cột). */
function inlinePreferredLists(file: string): string[][] {
  const src = read(file);
  return [...src.matchAll(/(?:preferred=\{|const HL_COLS = )\[([^\]]*)\]/g)]
    .map((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
}

const EXPORTED_COLS: string[][] = [
  PAT_COLS, TREE_COLS, OUTPATIENT_TREE_COLS, YZ_COLS_CQ, YZ_COLS_LS,
  STRUCTURE_COLS, RULES_TREE_COLS, BLCTGL_COLS, DIAG_COLS, OUTPATIENT_COLS,
  NURSING_PAT_COLS, HLJL_COLS, ADVICE_COLS, LIS_PACS_COLS, BLYS_TREE_COLS,
  BLYS_GRID_COLS, SURGERY_COLS,
];
const INLINE_COLS: string[][] = [
  ...inlinePreferredLists('src/components/MrqcScoreView.tsx'),
  ...inlinePreferredLists('src/components/SysStaffClient.tsx'),
  ...inlinePreferredLists('src/components/EmrAdminViews145.tsx'),
  ...inlinePreferredLists('src/components/EmrNursingViews145.tsx'),
  ...inlinePreferredLists('src/components/PrintDataView.tsx'),
];

describe('dot-1377 — pickColumns preferred qua denylist', () => {
  const row = {
    zyh: '1', xm: 'An', cwmc: 'G1',
    appId: 'app', organizeId: 'org', OrganizeId: 'org2', AppId: 'app2',
    TopOrganizeId: 'top', CreatorCode: 'u1', LastModifierCode: 'u2',
    sfzh: '001', cardno: '003', lxrdh: '090', accessToken: 't',
  };

  it('preferred chứa appId/organizeId bị loại, preferred nghiệp vụ giữ đủ đúng thứ tự', () => {
    const cols = pickColumns(
      [row],
      ['zyh', 'appId', 'xm', 'organizeId', 'cwmc'],
      10,
    );
    expect(cols).toEqual(['zyh', 'xm', 'cwmc']);
  });

  it('mọi trường denylist + credential bị loại dù khai preferred, mọi hoa/thường', () => {
    const deniedPreferred = [
      'OrganizeId', 'organizeId', 'ORGANIZEID', 'TopOrganizeId', 'topOrganizeId',
      'AppId', 'appId', 'APPID', 'CreatorCode', 'creatorCode',
      'LastModifierCode', 'lastModifierCode', 'sfzh', 'cardno', 'lxrdh',
      'accessToken', 'refresh_token', 'userPwd', 'appSecret',
    ];
    const cols = pickColumns([row], ['zyh', ...deniedPreferred, 'xm'], 30);
    expect(cols).toEqual(['zyh', 'xm', 'cwmc']);
    for (const k of EMR_DENIED_AUTO_COLS) expect(isDeniedAutoColumn(k)).toBe(true);
  });

  it('preferred denylist không chiếm slot max, cột nghiệp vụ tự suy lấp đủ', () => {
    expect(pickColumns([row], ['appId', 'organizeId', 'zyh'], 2)).toEqual(['zyh', 'xm']);
  });

  it('rows rỗng: preferred denylist cũng bị loại khỏi header', () => {
    expect(pickColumns([], ['zyh', 'appId', 'xm', 'OrganizeId'], 8)).toEqual(['zyh', 'xm']);
    expect(pickColumns([], ['CreatorCode', 'LastModifierCode'], 8)).toEqual([]);
  });

  it('không preferred hiện tại nào thuộc denylist (export + inline)', () => {
    const all = [...EXPORTED_COLS.flat(), ...INLINE_COLS.flat()];
    expect(new Set(all.map((k) => k.toLowerCase())).size).toBeGreaterThan(80);
    expect(all.filter((k) => isDeniedAutoColumn(k))).toEqual([]);
  });

  it('từng danh sách preferred hiện tại giữ đủ cột, không mất cột nào', () => {
    for (const cols of EXPORTED_COLS) {
      const sample = Object.fromEntries(cols.map((k) => [k, 'v']));
      expect(pickColumns([sample], cols, cols.length)).toEqual(cols);
      expect(pickColumns([], cols, cols.length)).toEqual(cols);
    }
    // inline: SysStaff khai trùng hoa/thường (Name/name...) nên so theo
    // khóa thường hóa duy nhất; danh sách còn lại so khớp nguyên vẹn
    expect(INLINE_COLS.length).toBeGreaterThanOrEqual(5);
    for (const cols of INLINE_COLS) {
      const sample = Object.fromEntries(cols.map((k) => [k, 'v']));
      const got = pickColumns([sample], cols, cols.length + 5)
        .map((k) => k.toLowerCase());
      const want = [...new Set(cols.map((k) => k.toLowerCase()))];
      expect(got).toEqual(want);
    }
  });

  it('Id nghiệp vụ (STRUCTURE/RULES/BLCTGL/BLYS) vẫn giữ', () => {
    expect(pickColumns([{ Id: 'x', xm: 'An' }], STRUCTURE_COLS, 8)).toContain('Id');
    expect(isDeniedAutoColumn('Id')).toBe(false);
  });

  it('EntityForm không đổi: scalarEntries giữ nguyên trường sửa kể cả denylist', () => {
    const keys = scalarEntries({
      xm: 'An', OrganizeId: 'org', LXRDH: '090', CreatorCode: 'u1', AppId: 'app',
    }).map(([k]) => k);
    expect(keys).toEqual(['xm', 'OrganizeId', 'LXRDH', 'CreatorCode', 'AppId']);
    const ui = read('src/components/EmrUi.tsx');
    expect(ui).toContain('scalarEntries(initial)');
    expect(ui).not.toContain('isDeniedAutoColumn');
  });
});
