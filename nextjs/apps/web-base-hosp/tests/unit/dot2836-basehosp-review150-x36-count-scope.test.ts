import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2836 (review150 X-36, slice6): đối chiếu nhãn đếm với count DB
 * cùng phạm vi — thêm lock/evidence đo được trong repo cho họ danh
 * mục còn lại, không fake số.
 *
 * Planning → Review (senior tự approve): residual X-36 là chưa đối
 * chiếu live số dòng từng danh mục với count DB cùng phạm vi
 * (docs/data-counts-matrix.md dot-2608). So nhãn "Tổng N" với count
 * thô toàn bảng là sai phương pháp (User 9 vs Sys_User 10, Role 8
 * vs Sys_Role 159 — lệch org-session). Muốn web-checker đối chiếu
 * được, mỗi action lưới phải có bản đồ phạm vi trích từ source API
 * thật: trả Paged (records = Pagination.records của query) hay
 * full-list/tree (BFF suy records = độ dài mảng trần), phạm vi tổ
 * chức (Org session / ScopeOrg "*" dùng chung / TopOrg / không org),
 * param lọc phụ P(r,...), keyword, cổng IsMedicalOrganize
 * (EmptyPaged records=0 khi org không phải cơ sở y tế — không phải
 * count DB), service đích. Slice này lập bản đồ 58/58 action paged
 * trong docs/data-counts-matrix.md và khóa bằng test quét lại
 * source .NET + base-actions: lệch source/doc là đỏ. Không ghi số
 * count live nào chưa đo; lọc nội bộ service (zt/trạng thái trong
 * repo/DmnService) và đối chiếu DB live vẫn residual web-checker,
 * X-36 giữ PARTIAL, không tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

interface ScopeRow {
  action: string;
  file: string;
  ret: string;
  org: string;
  params: string;
  keyword: string;
  gate: string;
  services: string;
}

/** 58 action kind paged thật từ allowlist đọc. */
function pagedActions(): string[] {
  const src = read('src/lib/base-actions.ts');
  const section = src.split('BASE_READ_ACTIONS')[1].split('BASE_WRITE_ACTIONS')[0];
  return [...section.matchAll(/'([A-Za-z0-9_]+)':\s*'(paged|rows|row|any)'/g)]
    .filter((m) => m[2] === 'paged')
    .map((m) => m[1]);
}

/** Thân method API theo ngoặc nhọn cân bằng (không cắt cụt tree dài). */
function methodBody(src: string, action: string): string | null {
  const sig = new RegExp(`public ContentResult ${action}\\s*\\(`).exec(src);
  if (!sig) return null;
  const open = src.indexOf('{', sig.index + sig[0].length);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open, i + 1);
  }
  return null;
}

/** Bản đồ phạm vi suy lại từ source HOSP.API thật. */
function deriveScopeRows(): ScopeRow[] {
  const dir = join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers',
  );
  const files = readdirSync(dir)
    .filter((n) => n.endsWith('.cs'))
    .sort()
    .map((name) => ({ name, src: readFileSync(join(dir, name), 'utf8') }));
  return pagedActions().map((action) => {
    const hits = files
      .map((f) => ({ file: f.name, body: methodBody(f.src, action) }))
      .filter((h) => h.body !== null);
    expect(hits, `${action} phải có đúng 1 method API`).toHaveLength(1);
    const { file, body } = hits[0] as { file: string; body: string };
    const uniq = (xs: string[]) => [...new Set(xs)];
    const params = uniq([...body.matchAll(/P\(r,\s*"([^"]+)"/g)].map((m) => m[1]));
    return {
      action,
      file,
      ret: /return Paged\(|EmptyPaged/.test(body) ? 'Paged' : 'full-list',
      org: body.includes('ScopeOrg(r)')
        ? 'ScopeOrg'
        : body.includes('Org(r)')
          ? 'Org'
          : body.includes('TopOrganizeId') || body.includes('ByTopOrg')
            ? 'TopOrg'
            : 'none',
      params: params.length ? params.join(',') : '-',
      keyword: body.includes('Keyword(r)') || body.includes('keyWord') ? 'yes' : 'no',
      gate: body.includes('IsMedicalOrganize') ? 'yes' : 'no',
      services: uniq([...body.matchAll(/Svc<([A-Za-z0-9_]+)>\(\)/g)].map((m) => m[1])).join(
        ',',
      ),
    };
  });
}

/** Dòng bảng bản đồ phạm vi trong mục dot-2836 của data-counts-matrix. */
function docScopeRows(): ScopeRow[] {
  const doc = read('docs/data-counts-matrix.md');
  const section = doc.split('## Cập nhật dot-2836')[1];
  expect(section, 'thiếu mục dot-2836 trong data-counts-matrix').toBeTruthy();
  const rows: ScopeRow[] = [];
  for (const line of section.split('\n')) {
    const m =
      /^\| `([A-Za-z0-9_]+)` \| ([A-Za-z0-9_.]+) \| (Paged|full-list) \| (Org|ScopeOrg|TopOrg|none) \| ([^|]+?) \| (yes|no) \| (yes|no) \| ([^|]+?) \|$/.exec(
        line.trim(),
      );
    if (m) {
      rows.push({
        action: m[1],
        file: m[2],
        ret: m[3],
        org: m[4],
        params: m[5].trim(),
        keyword: m[6],
        gate: m[7],
        services: m[8].trim(),
      });
    }
  }
  return rows;
}

describe('dot-2836 review150 X-36 bản đồ phạm vi count 58 action paged', () => {
  it('mẫu số đo được: 58 paged = Paged 29 + full-list 29; Org 31/ScopeOrg 8/TopOrg 2/none 17', () => {
    const rows = deriveScopeRows();
    expect(rows).toHaveLength(58);
    const count = (pick: (r: ScopeRow) => string, value: string) =>
      rows.filter((r) => pick(r) === value).length;
    expect(count((r) => r.ret, 'Paged')).toBe(29);
    expect(count((r) => r.ret, 'full-list')).toBe(29);
    expect(count((r) => r.org, 'Org')).toBe(31);
    expect(count((r) => r.org, 'ScopeOrg')).toBe(8);
    expect(count((r) => r.org, 'TopOrg')).toBe(2);
    expect(count((r) => r.org, 'none')).toBe(17);
    expect(count((r) => r.keyword, 'yes')).toBe(50);
    expect(count((r) => r.keyword, 'no')).toBe(8);
    expect(count((r) => r.gate, 'yes')).toBe(4);
    expect(rows.filter((r) => r.params !== '-')).toHaveLength(16);
  });

  it('doc khớp source từng dòng: action/file/ret/org/params/keyword/gate/service 58/58', () => {
    expect(docScopeRows()).toEqual(deriveScopeRows());
  });

  it('ngữ nghĩa phạm vi khóa từ BaseController.cs + đầu nhãn BFF/client', () => {
    const base = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
      ),
      'utf8',
    );
    // Org = OrganizeId phiên (rỗng là lỗi); ScopeOrg chỉ "*" khi
    // orgScope/OrganizeId là "*", còn lại tổ chức session.
    expect(base).toContain('return req.OrganizeId.Trim();');
    expect(base).toContain('req.orgScope');
    // Paged records = Pagination.records của query, không phải rows trang.
    expect(base).toContain('records = pagination.records');
    expect(base).toContain('records = 0');
    // Full-list: BFF suy records = độ dài mảng trần; nhãn client đọc records.
    expect(read('src/lib/base-api.ts')).toContain(
      'return { rows: v, total: v.length === 0 ? 0 : 1, page: 1, records: v.length };',
    );
    expect(read('src/components/BaseCrudClient.tsx')).toContain(
      'const rawTotal = (data as Row).records ?? (data as Row).total;',
    );
  });

  it('doc ghi residual trung thực, không fake số live, X-36 giữ PARTIAL', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2836')[1] ?? '';
    expect(section).toContain('58/58');
    expect(section).toMatch(/không ghi số count live/i);
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).not.toMatch(/X-36 (đã )?PASS/);
  });
});
