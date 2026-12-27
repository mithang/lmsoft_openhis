import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2885 (review157 X-36, slice6): khóa nhãn Tổng/scope 34 họ còn
 * lại sau dot-2873 đo DB 58/58 + bảng live-check cho web-checker.
 *
 * Planning → Review (senior tự approve, ghi trong doc/script):
 * nhãn kỳ vọng suy từ measuredR156.scoped của registry dot-2873
 * theo đúng bề mặt UI thật từng họ (BaseCrud paged/full-list,
 * OrganizeLookup, ModuleButton, Combination hệ thống/BHYT,
 * Gzyb, Antibiotic đếm dòng), không bịa một mẫu "Tổng N" chung.
 * Nhãn sai kỳ vọng sửa tại registry/doc (disjoint: không sửa src):
 * Antibiotic không có nhãn Tổng (đếm dòng), Staff 2 bề mặt (panel
 * HisDoctor phía trên khác lưới Staff_GetGridJson Tổng 3 phía
 * dưới), Organize lookup "Trang 1/1 — 1 bản ghi" + cây Tổng 3
 * (câu mô tả "0 dòng" cũ không phải kỳ vọng), ItemsData scope '*'
 * không có bề mặt UI, BHYT idle/ds1 chưa xác định ≠ Tổng 0.
 * Live-check thật thuộc web-checker sau merge + rebuild;
 * X-36 giữ PARTIAL, worker không login/build/tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

interface ScopeRow {
  action: string;
  scope: string;
  ret: string;
  measuredR156: { raw: number; scoped: number };
}
interface LabelRow {
  action: string;
  route: string;
  surface: string;
  labelKind: string;
  unit: string;
  pageSize: number | null;
  sample: string;
  note: string;
  anchors: [string, string][];
}

async function registry(): Promise<{
  REMAINING_COUNT_ROWS: ScopeRow[];
  LABEL_LIVECHECK_ROWS: LabelRow[];
  expectedCountLabel: (label: LabelRow, scope: ScopeRow) => string;
  verifyLabelAnchors: () => string[];
}> {
  const path = join(appRoot, 'scripts/x36-count-scope-remaining.mjs');
  expect(existsSync(path), 'thiếu scripts/x36-count-scope-remaining.mjs').toBe(true);
  return import(path);
}

describe('dot-2885 X-36 nhãn Tổng 34 họ + bảng live-check', () => {
  it('registry nhãn phủ đúng 34 họ dot-2873, route/bề mặt/mẫu ghi rõ, anchor UI khớp', async () => {
    const { REMAINING_COUNT_ROWS, LABEL_LIVECHECK_ROWS, verifyLabelAnchors } = await registry();
    const scopeActions = [...new Set(REMAINING_COUNT_ROWS.map((r) => r.action))].sort();
    expect(scopeActions.length).toBe(34);
    expect(LABEL_LIVECHECK_ROWS.map((r) => r.action).sort()).toEqual(scopeActions);
    for (const row of LABEL_LIVECHECK_ROWS) {
      expect(row.route, row.action).toMatch(/^\//);
      expect(row.surface.length, row.action).toBeGreaterThan(3);
      expect(row.sample.length, row.action).toBeGreaterThan(3);
      expect(row.anchors.length, row.action).toBeGreaterThan(0);
    }
    expect(verifyLabelAnchors()).toEqual([]);
  });

  it('nhãn kỳ vọng suy đúng từ scoped từng dòng phạm vi (52 dòng)', async () => {
    const { REMAINING_COUNT_ROWS, LABEL_LIVECHECK_ROWS, expectedCountLabel } = await registry();
    const byAction = new Map(LABEL_LIVECHECK_ROWS.map((r) => [r.action, r]));
    const label = (action: string, scope: string) => {
      const s = REMAINING_COUNT_ROWS.find((r) => r.action === action && r.scope === scope);
      expect(s, `${action}|${scope}`).toBeTruthy();
      return expectedCountLabel(byAction.get(action)!, s!);
    };
    // BaseCrud paged: records + ceil(N/20); full-list/tree: trang 1/1
    expect(label('Staff_GetGridJson', 'org-duty-dedupe')).toBe('Tổng 3 bản ghi — trang 1/1');
    expect(label('SysMedicine_GetGridJson', 'org')).toBe('Tổng 304 bản ghi — trang 1/16');
    expect(label('SysChargeItem_GetGridJson', 'org-zt1')).toBe('Tổng 5854 bản ghi — trang 1/293');
    expect(label('SysChargeItem_GetGridJson', 'star-base')).toBe('Tổng 0 bản ghi — trang 1/1');
    expect(label('Module_GetTreeGridJson', 'org-or-null')).toBe('Tổng 52 bản ghi — trang 1/1');
    expect(label('ItemsData_GetGridJson', 'org-sample-jytj')).toBe('Tổng 24 bản ghi — trang 1/1');
    expect(label('CommonLibrary_GetGridJson', 'star-yp')).toBe('Tổng 0 bản ghi — trang 1/1');
    expect(label('Registor_GetRegistorList', 'org-zt1')).toBe('Tổng 1 bản ghi — trang 1/1');
    // Bề mặt riêng: không ép mẫu Tổng chung
    expect(label('Organize_GetGridJson', 'parent-null')).toBe('Trang 1/1 — 1 bản ghi');
    expect(label('Organize_GetTreeGridJson', 'tree-org')).toBe('Tổng 3 bản ghi — trang 1/1');
    expect(label('ModuleButton_GetGridJson', 'sample-module2')).toBe('Tổng 3 nút chức năng');
    expect(label('AntibioticType_SelectGridList', 'level1-root')).toContain('3 dòng');
    expect(label('AntibioticType_SelectGridList', 'level1-root')).toContain('không nhãn Tổng');
    expect(label('AntibioticType_SelectGridList', 'level2-sample-ceph')).toContain('1 dòng');
    expect(label('GzybBaseInfo_CatalogueData', 'tbname-1301')).toBe('Tổng 0 bản ghi — trang 1/1');
    // Combination hệ thống pageSize từng tab; BHYT trần 200, ds1 vắng ≠ Tổng 0
    expect(label('Combination_GetYpxxList', 'type-qb')).toBe('Tổng 304 bản ghi · Trang 1/31');
    expect(label('Combination_GetClxxList', 'type-qb')).toBe('Tổng 8 bản ghi · Trang 1/1');
    expect(label('Combination_GetXmxxList', 'type-qb')).toBe('Tổng 5854 bản ghi · Trang 1/293');
    expect(label('Combination_GetMldzxxList', 'type101-absent-xt_mldz')).toContain('chưa xác định');
    expect(label('Combination_GetMldzxxList', 'type101-absent-xt_mldz')).not.toContain('Tổng 0');
    expect(label('Combination_GetYpypxxList', 'ds1-absent-view')).toContain('chưa xác định tổng số dòng BHYT');
    expect(label('Combination_GetYpypxxList', 'ds2-top200')).toContain('Tổng 0 dòng BHYT');
    // Mọi dòng scope đều sinh nhãn; scoped=-1 không bao giờ Tổng 0
    for (const s of REMAINING_COUNT_ROWS) {
      const text = expectedCountLabel(byAction.get(s.action)!, s);
      expect(text.length, `${s.action}|${s.scope}`).toBeGreaterThan(3);
      if (s.measuredR156.scoped === -1) expect(text).not.toContain('Tổng 0');
      if (s.measuredR156.scoped >= 0 && byAction.get(s.action)!.labelKind !== 'antibiotic-rows') {
        expect(text, `${s.action}|${s.scope}`).toContain(String(s.measuredR156.scoped));
      }
    }
  });

  it('nhãn sai kỳ vọng cũ được sửa rõ: Staff 2 bề mặt, Organize, ItemsData star, BHYT idle', async () => {
    const { LABEL_LIVECHECK_ROWS } = await registry();
    const by = new Map(LABEL_LIVECHECK_ROWS.map((r) => [r.action, r]));
    expect(by.get('Staff_GetGridJson')!.note).toContain('HisDoctor');
    expect(by.get('Staff_GetGridJson')!.note).toContain('phía dưới');
    expect(by.get('Organize_GetTreeGridJson')!.note).toContain('0 dòng');
    expect(by.get('ItemsData_GetGridJson')!.note).toContain('không có bề mặt UI');
    expect(by.get('Combination_GetYpypxxList')!.note).toContain('idle');
    expect(by.get('AntibioticType_SelectGridList')!.labelKind).toBe('antibiotic-rows');
  });

  it('doc dot-2885 có bảng live-check đủ 34 họ + residual PARTIAL', async () => {
    const { LABEL_LIVECHECK_ROWS } = await registry();
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2885')[1];
    expect(section).toBeTruthy();
    expect(section).toContain('bảng live-check');
    expect(section).toContain('web-checker');
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).toContain('0 POST ghi');
    for (const row of LABEL_LIVECHECK_ROWS) {
      expect(section, row.action).toContain(`\`${row.action}\``);
      expect(section, row.action).toContain(row.route);
    }
  });
});
