import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2873 (review156 X-36, slice3): đo count DB cùng phạm vi cho
 * 34 action paged còn lại của dot-2870 (58 = 24 đã đo + 34).
 *
 * Planning → Review (senior tự approve, ghi trong doc/script):
 * trích lọc nội bộ service/repo/proc thật từng action, đo SELECT-only
 * qua rs2-sql.sh org demo DY, keyword rỗng + param mặc định client
 * (type=qb/101, dataSource 1+2, zt mặc định từng trang, mẫu cố định
 * moduleId/itemId/parentId/tbname ghi rõ). Object vắng (xt_mldz,
 * vw_gb_ypxx/clxx/sfxm) ghi scoped=-1 = kỳ vọng 502 + nhãn chưa xác
 * định, không Tổng 0 giả. Nhãn Tổng live đối chiếu số scope này vẫn
 * thuộc web-checker sau merge + rebuild; X-36 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

interface Row {
  action: string;
  scope: string;
  ret: string;
  org: string;
  anchors: [string, string][];
  measuredR156: { raw: number; scoped: number };
}

async function registry(): Promise<{
  REMAINING_COUNT_ROWS: Row[];
  buildRemainingCountSql: (org: string) => string;
  verifyRemainingAnchors: () => string[];
}> {
  const path = join(appRoot, 'scripts/x36-count-scope-remaining.mjs');
  expect(existsSync(path), 'thiếu scripts/x36-count-scope-remaining.mjs').toBe(true);
  return import(path);
}

/** 34 action còn lại theo bảng dot-2870 trong doc: action -> {ret, org}. */
function remaining34(): Map<string, { ret: string; org: string }> {
  const doc = read('docs/data-counts-matrix.md');
  const section = doc.split('## Cập nhật dot-2870')[1].split('## Cập nhật dot-2873')[0];
  const map = new Map<string, { ret: string; org: string }>();
  for (const line of section.split('\n')) {
    const m =
      /^\| \d+ \| `([A-Za-z0-9_]+)` \| (Paged|full-list) \| (Org|ScopeOrg|TopOrg|none) \|/.exec(
        line.trim(),
      );
    if (m) map.set(m[1], { ret: m[2], org: m[3] });
  }
  return map;
}

describe('dot-2873 X-36 đo 34 action còn lại', () => {
  it('registry phủ đúng 34 action dot-2870, ret/org khớp, không trùng dòng scope', async () => {
    const { REMAINING_COUNT_ROWS } = await registry();
    const expected = remaining34();
    expect(expected.size).toBe(34);
    const actions = new Set(REMAINING_COUNT_ROWS.map((r) => r.action));
    expect([...actions].sort()).toEqual([...expected.keys()].sort());
    for (const row of REMAINING_COUNT_ROWS) {
      expect(row.ret, row.action).toBe(expected.get(row.action)?.ret);
      expect(row.org, row.action).toBe(expected.get(row.action)?.org);
    }
    const keys = REMAINING_COUNT_ROWS.map((r) => `${r.action}|${r.scope}`);
    expect(new Set(keys).size).toBe(keys.length);
    // 34 action -> 52 dòng phạm vi (nhánh caller/param phụ + 12 tbname Gzyb)
    expect(REMAINING_COUNT_ROWS.length).toBe(52);
  });

  it('anchor source khớp thật, SQL sinh ra SELECT-only', async () => {
    const { buildRemainingCountSql, verifyRemainingAnchors } = await registry();
    expect(verifyRemainingAnchors()).toEqual([]);
    const sql = buildRemainingCountSql('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(sql).toContain('USE NewtouchHIS_Base;');
    expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|EXEC|CREATE|ALTER|TRUNCATE|MERGE)\b/i);
    expect(() => buildRemainingCountSql("x'; DROP TABLE Sys_User;--")).toThrow();
  });

  it('snapshot đo r156 khóa số then chốt + object vắng = -1', async () => {
    const { REMAINING_COUNT_ROWS } = await registry();
    const by = new Map(REMAINING_COUNT_ROWS.map((r) => [`${r.action}|${r.scope}`, r.measuredR156]));
    // lệch-scope giải thích bằng predicate, không so raw
    expect(by.get('Staff_GetGridJson|org-duty-dedupe')).toEqual({ raw: 9, scoped: 3 });
    expect(by.get('Module_GetTreeGridJson|org-or-null')).toEqual({ raw: 58, scoped: 52 });
    expect(by.get('SysMedicine_GetGridJson|org')).toEqual({ raw: 308, scoped: 304 });
    expect(by.get('SysChargeItem_GetGridJson|org-zt1')).toEqual({ raw: 5854, scoped: 5854 });
    expect(by.get('SysChargeItem_GetGridJson|star-base')).toEqual({ raw: 0, scoped: 0 });
    expect(by.get('ItemsData_GetGridJson|org-sample-jytj')).toEqual({ raw: 391, scoped: 24 });
    // object vắng: scoped -1 (502/chưa xác định), raw là số dòng view nền nếu có
    expect(by.get('Combination_GetMldzxxList|type101-absent-xt_mldz')?.scoped).toBe(-1);
    expect(by.get('Combination_GetYpypxxList|ds1-absent-view')?.scoped).toBe(-1);
    expect(by.get('Combination_GetYbclxxList|ds1-absent-view')?.scoped).toBe(-1);
    expect(by.get('Combination_GetYbxmxxList|ds1-absent-view')?.scoped).toBe(-1);
    const absent = REMAINING_COUNT_ROWS.filter((r) => r.measuredR156.scoped === -1);
    expect(absent.length).toBe(4);
    for (const r of REMAINING_COUNT_ROWS) {
      expect(r.measuredR156.raw).toBeGreaterThanOrEqual(0);
      expect(r.measuredR156.scoped).toBeGreaterThanOrEqual(-1);
      if (r.measuredR156.scoped >= 0) {
        expect(r.measuredR156.scoped, `${r.action}|${r.scope}`).toBeLessThanOrEqual(
          Math.max(r.measuredR156.raw, 200),
        );
      }
    }
  });

  it('doc dot-2873 ghi bảng đo + residual chờ web-checker, X-36 PARTIAL', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2873')[1];
    expect(section).toBeTruthy();
    expect(section).toContain('34/34');
    expect(section).toContain('xt_mldz');
    expect(section).toContain('vw_gb_ypxx');
    expect(section).toContain('web-checker');
    expect(section).toContain('X-36 giữ PARTIAL');
    // mọi action 34 đều xuất hiện trong bảng đo dot-2873
    for (const action of remaining34().keys()) {
      expect(section, action).toContain(`\`${action}\``);
    }
    expect(readRepoAnchor()).toBe(true);
  });
});

function readRepoAnchor(): boolean {
  return readFileSync(
    join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysStaffDmnService.cs',
    ),
    'utf8',
  ).includes('exec wj_xtrycx');
}
