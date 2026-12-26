import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2839 (review151 X-36, slice3): đối chiếu count DB cùng phạm vi
 * cho họ danh mục, dùng bản đồ phạm vi dot-2836 (58 action paged).
 *
 * Planning → Review (senior tự approve): residual X-36 là chưa đối
 * chiếu số dòng từng danh mục với count DB cùng phạm vi; so nhãn
 * "Tổng N" với count thô toàn bảng là sai (User top-org 12/child-org 9 vs 13, Role 10 vs
 * 161 tại r151). Slice này trích lọc nội bộ service/repo thật cho
 * 24/58 action (28 dòng phạm vi vì Diagnosis/Frequency/ChargeCategory
 * có 2 phạm vi theo chỗ gọi, User 2 phạm vi theo nhánh — dot-2844),
 * dựng script registry + SQL SELECT-only
 * (scripts/x36-count-scope.mjs) và đo count DB demo org DY qua
 * rs2-sql.sh (keyword rỗng, zt mặc định client, cổng IsMedicalOrganize
 * Hospital). Khóa mapping nhãn Tổng N (records Paged / rows.length
 * full-list) ↔ query scope bằng anchor source: lệch source/script/doc
 * là đỏ. Không login/ghi DB; nhãn live từng họ vẫn thuộc web-checker
 * sau merge, X-36 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

interface CountRow {
  action: string;
  scope: string;
  caller: string;
  ret: string;
  org: string;
  table: string;
  from: string;
  where: string;
  anchors: [string, string][];
  measuredR151: { raw: number; scoped: number };
}

async function registry(): Promise<{
  COUNT_SCOPE_ROWS: CountRow[];
  buildCountSql: (org: string) => string;
}> {
  const path = join(appRoot, 'scripts/x36-count-scope.mjs');
  expect(existsSync(path), 'thiếu scripts/x36-count-scope.mjs').toBe(true);
  return import(path);
}

/** Bản đồ phạm vi dot-2836 trong doc: action -> {ret, org}. */
function scopeMap(): Map<string, { ret: string; org: string }> {
  const doc = read('docs/data-counts-matrix.md');
  const section = doc.split('## Cập nhật dot-2836')[1].split('## Cập nhật dot-2839')[0];
  const map = new Map<string, { ret: string; org: string }>();
  for (const line of section.split('\n')) {
    const m =
      /^\| `([A-Za-z0-9_]+)` \| [A-Za-z0-9_.]+ \| (Paged|full-list) \| (Org|ScopeOrg|TopOrg|none) \|/.exec(
        line.trim(),
      );
    if (m) map.set(m[1], { ret: m[2], org: m[3] });
  }
  return map;
}

describe('dot-2839 review151 X-36 count DB cùng phạm vi họ danh mục', () => {
  it('registry 24/58 action, 28 dòng phạm vi, khớp ret/org bản đồ dot-2836', async () => {
    const { COUNT_SCOPE_ROWS } = await registry();
    const map = scopeMap();
    expect(map.size).toBe(58);
    expect(COUNT_SCOPE_ROWS).toHaveLength(28);
    expect(new Set(COUNT_SCOPE_ROWS.map((r) => r.action)).size).toBe(24);
    for (const row of COUNT_SCOPE_ROWS) {
      const base = map.get(row.action);
      expect(base, `${row.action} không có trong bản đồ dot-2836`).toBeTruthy();
      expect(row.ret, `${row.action} ret lệch dot-2836`).toBe(base?.ret);
      expect(row.org, `${row.action} org lệch dot-2836`).toBe(base?.org);
      // Nhãn Tổng N: Paged đọc records query, full-list đọc độ dài mảng.
      expect(['Paged', 'full-list']).toContain(row.ret);
    }
    // 4 action hai phạm vi (3 theo chỗ gọi + User theo nhánh) đủ cả hai dòng.
    for (const action of [
      'SysDiagnosis_GetGridJson',
      'SysMedicalOrderFrequency_GetGridJson',
      'ChargeCategory_GetTreeGridJson',
      'User_GetGridJson',
    ]) {
      expect(COUNT_SCOPE_ROWS.filter((r) => r.action === action)).toHaveLength(2);
    }
  });

  it('anchor lọc nội bộ service/repo thật còn nguyên trong source', async () => {
    const { COUNT_SCOPE_ROWS } = await registry();
    for (const row of COUNT_SCOPE_ROWS) {
      expect(row.anchors.length, `${row.action}:${row.scope} thiếu anchor`).toBeGreaterThan(0);
      for (const [file, snippet] of row.anchors) {
        expect(readRepo(file), `${row.action} anchor lệch ${file}`).toContain(snippet);
      }
    }
  });

  it('SQL dựng ra SELECT-only, đủ 28 dòng, org qua tham số, không ghi DB', async () => {
    const { COUNT_SCOPE_ROWS, buildCountSql } = await registry();
    const sql = buildCountSql('ORG-DEMO-TEST');
    expect(sql).toContain("DECLARE @org nvarchar(100) = 'ORG-DEMO-TEST';");
    expect(sql).not.toMatch(/\b(INSERT|UPDATE|DELETE|DROP|ALTER|EXEC|MERGE|TRUNCATE)\b/i);
    for (const row of COUNT_SCOPE_ROWS) {
      expect(sql).toContain(`'${row.action}|${row.scope}'`);
      expect(sql).toContain(row.table);
    }
    expect(() => buildCountSql("x'; DROP TABLE Sys_User; --")).toThrow();
  });

  it('doc dot-2839 khớp snapshot đo DB r151: 19 khớp raw, 9 lệch có giải thích scope', async () => {
    const { COUNT_SCOPE_ROWS } = await registry();
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2839')[1] ?? '';
    expect(section, 'thiếu mục dot-2839 trong data-counts-matrix').toBeTruthy();
    let match = 0;
    let explained = 0;
    for (const row of COUNT_SCOPE_ROWS) {
      const { raw, scoped } = row.measuredR151;
      const verdict = raw === scoped ? 'khớp' : 'lệch-scope';
      if (raw === scoped) match++;
      else explained++;
      expect(section, `${row.action}:${row.scope} thiếu dòng doc`).toContain(
        `| \`${row.action}\` | ${row.scope} | ${row.table} | ${raw} | ${scoped} | ${verdict} |`,
      );
    }
    expect(match).toBe(19);
    expect(explained).toBe(9);
    expect(section).toContain('24/58');
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).not.toMatch(/X-36 (đã )?PASS/);
  });

  it('mẫu nhãn live cũ đối chiếu được: User/Application/Product khớp, Role trừ ZZFAKE, Frequency tab chung 0', async () => {
    const { COUNT_SCOPE_ROWS } = await registry();
    const scoped = (action: string, scope: string) =>
      COUNT_SCOPE_ROWS.find((r) => r.action === action && r.scope === scope)?.measuredR151
        .scoped;
    // Mẫu live: User Tổng 12 r150/r151 = nhánh top-org; 9 = nhánh child-org (dot-2844).
    expect(scoped('User_GetGridJson', 'top-org')).toBe(12);
    expect(scoped('User_GetGridJson', 'child-org')).toBe(9);
    expect(scoped('Application_GetGridJson', 'none')).toBe(4);
    expect(scoped('ProductType_GetTypeGridJson', 'none')).toBe(27);
    expect(scoped('ProductUnit_GetUnitGridJson', 'none')).toBe(48);
    expect(scoped('ProductCrkfs_GetCrkfsGridJson', 'none')).toBe(7);
    // Role live Tổng 8 (r102); r151 scope 10 = 8 + 2 ZZFAKE_MENU seed.
    expect(scoped('Role_GetGridJson', 'org')).toBe(10);
    // Frequency: trang org Tổng 25; tab thư viện chung scope '*' rỗng seed.
    expect(scoped('SysMedicalOrderFrequency_GetGridJson', 'org')).toBe(25);
    expect(scoped('SysMedicalOrderFrequency_GetGridJson', 'star')).toBe(0);
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2839')[1] ?? '';
    expect(section).toContain('ZZFAKE_MENU');
    expect(section).toMatch(/tab thư viện chung.*0|scope '\*'.*0/);
  });
});
