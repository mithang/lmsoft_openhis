import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  auditCodeDisplay,
  auditDateDisplay,
  auditDateTimeDisplay,
} from '@/lib/audit-display';

/**
 * dot-2678 (review124 slice6, X-23 cột audit hiển thị + X-36 counts
 * tĩnh còn sót). Planning: nghiên cứu HIS/EMR master-data (OpenMRS/
 * Bahmni) + jqGrid gốc — cột audit chỉ đọc, formatter "date" Y-m-d
 * (Role/ModuleButton/Organize Areas-Sys), Consult Y-m-d H:s; portal
 * Next đã chốt hiển thị vi-VN dd/MM/yyyy (Role dot-2539) và
 * dd/MM/yyyy HH:mm:ss ở BaseCrud (formatCellValue). Senior tự
 * approve: 5 bề mặt chuyên biệt (Role/ModuleButton/OrganizeLookup/
 * Consult/ProjectMx) dùng chung lib/audit-display fail-closed —
 * mã audit rỗng/trắng -> '—' như BaseCrud, ngày không tồn tại
 * (30/02) -> '—' không cắt tiền tố thô, Consult/ProjectMx giữ giờ
 * nhưng định dạng vi-VN thay ISO thô. Không đổi nhãn/thứ tự cột/
 * payload/nghiệp vụ, không thêm cột OrganizeLookup (gốc Areas/Sys
 * chỉ 2 cột thời gian), không chạm pager/a11y/FK/session/notice.
 * X-36 counts tĩnh: đối chiếu lại inventory (read/write/listAction/
 * page/auditShape/cột audit/unit) với docs, sửa số `.each` stale
 * 24 -> 33 trong test-deploy-matrix và khóa tại đây.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(rel);
  }
  return out;
}

describe('dot-2678 audit-display thuần', () => {
  it('mã audit: giữ mã thật (trim), rỗng/trắng/sai kiểu -> —', () => {
    expect(auditCodeDisplay('000000')).toBe('000000');
    expect(auditCodeDisplay('  xzadmin ')).toBe('xzadmin');
    expect(auditCodeDisplay('')).toBe('—');
    expect(auditCodeDisplay('   ')).toBe('—');
    expect(auditCodeDisplay(null)).toBe('—');
    expect(auditCodeDisplay(undefined)).toBe('—');
    expect(auditCodeDisplay(123)).toBe('—');
    expect(auditCodeDisplay({ code: 'x' })).toBe('—');
  });

  it('ngày audit: dd/MM/yyyy từ ngày thật, hỏng -> — (không cắt thô)', () => {
    expect(auditDateDisplay('2026-01-02 03:04:05')).toBe('02/01/2026');
    expect(auditDateDisplay('2026-01-02T03:04:05.123')).toBe('02/01/2026');
    expect(auditDateDisplay('2024-02-29')).toBe('29/02/2024');
    expect(auditDateDisplay('2026-02-30')).toBe('—');
    expect(auditDateDisplay('2026-13-01')).toBe('—');
    expect(auditDateDisplay('2026-01-02 25:04:05')).toBe('—');
    expect(auditDateDisplay('')).toBe('—');
    expect(auditDateDisplay(null)).toBe('—');
    expect(auditDateDisplay('rác')).toBe('—');
  });

  it('thời gian audit: dd/MM/yyyy HH:mm:ss, nửa đêm/không giờ -> ngày', () => {
    expect(auditDateTimeDisplay('2026-12-01 08:00:00')).toBe('01/12/2026 08:00:00');
    expect(auditDateTimeDisplay('2026-12-01T08:05:09.73')).toBe('01/12/2026 08:05:09');
    expect(auditDateTimeDisplay('2026-01-01T00:00:00')).toBe('01/01/2026');
    expect(auditDateTimeDisplay('2026-01-01')).toBe('01/01/2026');
    expect(auditDateTimeDisplay('2026-02-30 08:00:00')).toBe('—');
    expect(auditDateTimeDisplay('2026-12-01 08:60:00')).toBe('—');
    expect(auditDateTimeDisplay('')).toBe('—');
    expect(auditDateTimeDisplay(undefined)).toBe('—');
  });
});

describe('dot-2678 5 bề mặt audit chuyên biệt dùng chung helper', () => {
  it('Role/ModuleButton/OrganizeLookup/Consult/ProjectMx không render audit thô', () => {
    const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    expect(role).toContain('auditCodeDisplay(row.CreatorCode)');
    expect(role).toContain('auditCodeDisplay(row.LastModifierCode)');
    expect(role).toContain('auditDateDisplay(row.CreateTime)');
    expect(role).toContain('auditDateDisplay(row.LastModifyTime)');
    expect(role).not.toContain('{row.CreatorCode}');
    expect(role).not.toContain('{row.LastModifierCode}');

    const mb = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(mb).toContain('auditCodeDisplay(row.creatorCode)');
    expect(mb).toContain('auditCodeDisplay(row.lastModifierCode)');
    expect(mb).toContain('auditDateDisplay(row.createTime)');
    expect(mb).toContain('auditDateDisplay(row.lastModifyTime)');
    expect(mb).not.toContain('function dateOnly');
    expect(mb).not.toContain('{row.creatorCode}');

    const org = read('src/app/to-chuc/OrganizeLookup.tsx');
    expect(org).toContain('auditDateDisplay(r.createTime)');
    expect(org).toContain('auditDateDisplay(r.lastModifyTime)');
    expect(org).not.toContain('{r.createTime}');
    expect(org).not.toContain('{r.lastModifyTime}');

    const consult = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(consult).toContain('auditDateTimeDisplay(room.createTime)');
    expect(consult).toContain('auditCodeDisplay(room.creatorCode)');
    expect(consult).not.toContain("room.createTime || '—'");

    const mx = read('src/app/to-chuc/du-an/ProjectMxClient.tsx');
    expect(mx).toContain('auditCodeDisplay(m.creatorCode)');
    expect(mx).toContain('auditDateTimeDisplay(m.createTime)');
    expect(mx).not.toContain("m.createTime || '—'");
  });
});

describe('dot-2678 X-36 counts tĩnh đối chiếu docs', () => {
  it('inventory: read 170 (58/54/55/3), write 101 (dot-2794), listAction 54/47, page 68', () => {
    const actions = read('src/lib/base-actions.ts');
    const block = (name: string) =>
      actions.match(new RegExp(`${name}[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`))?.[1] ?? '';
    const entries = (name: string) =>
      [...block(name).matchAll(/'([^']+)':\s*'([^']+)'/g)].map((m) => [m[1], m[2]]);
    const readActions = entries('BASE_READ_ACTIONS');
    expect(readActions).toHaveLength(170);
    const kinds = readActions.reduce<Record<string, number>>((acc, [, k]) => {
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {});
    expect(kinds).toEqual({ paged: 58, rows: 54, row: 55, any: 3 });
    expect(entries('BASE_WRITE_ACTIONS')).toHaveLength(101);

    const srcFiles = walk('src', ['.ts', '.tsx']);
    const listActions = srcFiles.flatMap((f) =>
      [...read(f).matchAll(/listAction:\s*'([^']+)'/g)].map((m) => m[1]),
    );
    expect(listActions).toHaveLength(54);
    expect(new Set(listActions).size).toBe(47);
    expect(walk('src/app', ['page.tsx'])).toHaveLength(68);

    const counts = read('docs/data-counts-matrix.md');
    expect(counts).toContain('170');
    expect(counts).toContain('58/54/55/3');
    expect(counts).toContain('54 chỗ gọi');
    expect(counts).toContain('dot-2678');
  });

  it('cột audit config 184 (49/48/44/43) hideInForm, auditShape 39', () => {
    const srcFiles = walk('src', ['.ts', '.tsx']);
    const all = srcFiles.map((f) => read(f)).join('\n');
    const field = (name: string) =>
      [...all.matchAll(new RegExp(`name:\\s*'${name}'[^}]*`, 'g'))].map((m) => m[0]);
    expect(field('CreateTime')).toHaveLength(49);
    expect(field('LastModifyTime')).toHaveLength(48);
    expect(field('CreatorCode')).toHaveLength(44);
    expect(field('LastModifierCode')).toHaveLength(43);
    for (const name of ['CreateTime', 'LastModifyTime', 'CreatorCode', 'LastModifierCode']) {
      for (const cfg of field(name)) {
        expect(cfg).toContain('hideInForm: true');
        expect(cfg).not.toContain('required');
      }
    }
    expect(read('src/lib/base-api.ts').match(/\.\.\.auditShape/g)).toHaveLength(39);
    expect(read('docs/validation-audit-matrix.md')).toContain('dot-2678');
  });

  it('test-deploy counts: .each thật 33, không còn số stale 24', () => {
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((f) =>
      f.endsWith('.test.ts'),
    );
    const eachDecls = unitFiles.reduce(
      (n, f) =>
        n +
        (read(`tests/unit/${f}`).match(/^\s*(?:it|test)\.each\s*\(/gm)?.length ?? 0),
      0,
    );
    expect(eachDecls).toBe(33);
    const doc = read('docs/test-deploy-matrix.md');
    expect(doc).toContain('33 khai báo `.each`');
    expect(doc).not.toContain('24 khai báo `.each`');
  });
});
