import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  auditCellDisplay,
  auditDateTimeDisplay,
} from '@/lib/audit-display';

/**
 * dot-2696 (review127 slice6, X-23 audit-display bề mặt còn lại).
 *
 * Planning: sau dot-2678 (5 bề mặt chuyên biệt) + dot-2690 (ISO
 * múi giờ), bề mặt audit còn lại lớn nhất là lưới BaseCrudClient
 * dùng chung (184 cấu hình cột audit) vẫn qua formatCellValue
 * packages/i18n: ngày không tồn tại '2026-02-30' hiện '30/02/2026',
 * giờ '25:00' hiện nguyên, offset '+15:00' bị Date quy lặng lẽ,
 * mã audit số/bool hiện như mã thật. CatalogClient/Combination
 * không có cột audit (0 config), NoticeCenter CreateTime là thời
 * gian tin thuộc slice notice — ngoài phạm vi.
 * Review (senior tự approve): không sửa packages/i18n dùng chung
 * 11 portal; thêm auditCellDisplay(key, raw) trong audit-display
 * của app (chỉ 4 khóa audit PascalCase + camelCase, khóa khác
 * null để caller fallback nguyên hành vi cũ) và nối vào ô bảng
 * BaseCrudClient trước nhánh select/flag/số. Mã -> auditCodeDisplay,
 * thời gian -> auditDateTimeDisplay (giữ dd/MM/yyyy HH:mm:ss như
 * BaseCrud hiện hành, nửa đêm chỉ ngày). Nửa đêm kèm phần lẻ giây
 * khác 0 không còn bị rút thành chỉ ngày (mất dữ liệu).
 * Counts tĩnh khớp docs/x-coverage-denominators.md khóa lại tại
 * đây; inventory test-deploy-matrix KHÔNG tự sửa (parent chốt
 * khi merge — thêm file test này làm unit-files/decls lệch +1/+N
 * và '.each' doc 33 đã stale so thực tế 36 từ trước dot này).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(appRoot, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel));
    else if (e.name.endsWith('.tsx') || e.name.endsWith('.ts')) out.push(rel);
  }
  return out;
}

describe('dot-2696 auditCellDisplay cho lưới BaseCrudClient', () => {
  it('thời gian audit hỏng fail-closed, không bịa ngày/giờ', () => {
    expect(auditCellDisplay('CreateTime', '2026-02-30')).toBe('—');
    expect(auditCellDisplay('CreateTime', '2026-02-30 08:00:00')).toBe('—');
    expect(auditCellDisplay('LastModifyTime', '2026-01-02 25:00:00')).toBe('—');
    expect(auditCellDisplay('createTime', '2026-12-01T08:00:00+15:00')).toBe('—');
    expect(auditCellDisplay('lastModifyTime', '2026-12-01T08:00:00+07:60')).toBe('—');
    expect(auditCellDisplay('CreateTime', '')).toBe('—');
    expect(auditCellDisplay('CreateTime', null)).toBe('—');
    expect(auditCellDisplay('CreateTime', 20261201)).toBe('—');
    expect(auditCellDisplay('CreateTime', { d: 1 })).toBe('—');
  });

  it('thời gian audit hợp lệ giữ định dạng BaseCrud hiện hành', () => {
    expect(auditCellDisplay('CreateTime', '2026-12-01 08:00:00')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditCellDisplay('LastModifyTime', '2026-12-01T01:00:00Z')).toBe(
      '01/12/2026 08:00:00',
    );
    expect(auditCellDisplay('CreateTime', '2026-01-01T00:00:00')).toBe(
      '01/01/2026',
    );
  });

  it('mã audit sai kiểu/rỗng fail-closed, mã thật giữ nguyên', () => {
    expect(auditCellDisplay('CreatorCode', '000000')).toBe('000000');
    expect(auditCellDisplay('lastModifierCode', ' xzadmin ')).toBe('xzadmin');
    expect(auditCellDisplay('CreatorCode', '')).toBe('—');
    expect(auditCellDisplay('CreatorCode', 123)).toBe('—');
    expect(auditCellDisplay('LastModifierCode', true)).toBe('—');
    expect(auditCellDisplay('CreatorCode', ['000000'])).toBe('—');
  });

  it('khóa không phải audit -> null, caller fallback như cũ', () => {
    expect(auditCellDisplay('zt', '1')).toBeNull();
    expect(auditCellDisplay('ypCode', '2026-02-30')).toBeNull();
    expect(auditCellDisplay('CreatorName', 'Nguyễn Văn A')).toBeNull();
    expect(auditCellDisplay('LastModierCode', '000000')).toBeNull();
    expect(auditCellDisplay('', 'x')).toBeNull();
  });

  it('nửa đêm kèm lẻ giây khác 0 không rút thành chỉ ngày', () => {
    expect(auditDateTimeDisplay('2026-01-01T00:00:00.500')).toBe(
      '01/01/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2025-12-31T17:00:00.500Z')).toBe(
      '01/01/2026 00:00:00',
    );
    expect(auditDateTimeDisplay('2026-01-01T00:00:00.000')).toBe(
      '01/01/2026',
    );
  });

  it('BaseCrudClient nối auditCellDisplay vào ô bảng', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain("from '@/lib/audit-display'");
    expect(src).toContain('auditCellDisplay(c.key, row[c.key])');
  });
});

describe('dot-2696 counts tĩnh khớp docs X-23', () => {
  it('184 cấu hình cột audit (49/48/44/43), auditShape 39, 68 page', () => {
    const srcFiles = walk('src');
    const counts: Record<string, number> = {};
    for (const f of srcFiles) {
      const src = read(f);
      for (const m of src.matchAll(
        /name: '(CreatorCode|CreateTime|LastModifierCode|LastModifyTime)'/g,
      )) {
        counts[m[1]] = (counts[m[1]] ?? 0) + 1;
      }
    }
    expect(counts).toEqual({
      CreateTime: 49,
      LastModifyTime: 48,
      CreatorCode: 44,
      LastModifierCode: 43,
    });
    expect(
      read('src/lib/base-api.ts').match(/\.\.\.auditShape/g),
    ).toHaveLength(39);
    const pages = walk('src/app').filter((f) => f.endsWith('/page.tsx'));
    expect(pages).toHaveLength(68);
    const doc = read('docs/x-coverage-denominators.md');
    expect(doc).toContain('184 cấu hình cột audit (CreateTime 49, LastModifyTime 48,');
    expect(doc).toContain('41/68');
  });
});
