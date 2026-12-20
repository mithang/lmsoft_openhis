import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  actionSuccessText,
  firstNonEmptyText,
  operatorShellText,
  trimmedFieldValues,
} from '@/lib/or-lookup';

/**
 * dot-1805 OR residual (stacked dot-1802 c04c0d9ff, base V2.2
 * 544f734ca; dot-1802-verify PASS tĩnh xuất hiện trước commit,
 * không fix-forward bắt buộc, foldText trùng để lại).
 * FE/BFF tĩnh, không backend: filter GridPanel/tra cứu LookupPanel
 * đệm khoảng trắng gửi trần upstream (keyword '   ' qua
 * v.keyword || null, mã ' abc ' khớp trần GetPatList) -> trim
 * trước buildParams, ActionForm ghi nguyên văn; route nguoi-dung
 * order='ASC'/' desc ' bị enum trần 400 trước chuẩn hóa dot-1768
 * ở lib -> trim/hoa-thường trước enum, order lạ vẫn 400;
 * operatorShellText/firstNonEmptyText/actionSuccessText đệm
 * khoảng trắng hiển thị nguyên văn (bản sao sót greeting
 * dot-1802) -> trim hiển thị. Không chạm users.ts/or-api.ts
 * (union merge-tree), Shell/HO71/allowlist/backend,
 * svcOrganizeId fallback/Lưu mẫu phí/BedCode, không probe
 * GetNewFieldUniqueValueDB; hủy-only/multi-cancel nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1805 OR residual', () => {
  it('trimmedFieldValues: trim từng giá trị đọc, khoảng trắng trong/key nguyên', () => {
    expect(trimmedFieldValues({ keyword: '   ', bq: ' KS01 ', djzt: '1' })).toEqual({
      keyword: '',
      bq: 'KS01',
      djzt: '1',
    });
    expect(trimmedFieldValues({ keyword: '  phẫu thuật  tim ' })).toEqual({
      keyword: 'phẫu thuật  tim',
    });
    expect(trimmedFieldValues({})).toEqual({});
    // keyword toàn khoảng trắng -> '' để v.keyword || null bỏ lọc như rỗng.
    const v = trimmedFieldValues({ keyword: '   ' });
    expect(v.keyword || null).toBeNull();
  });

  it('OrParity: GridPanel/LookupPanel trim, ActionForm ghi nguyên văn', () => {
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain('const cleanVals = trimmedFieldValues(vals);');
    expect(parity).toContain('buildParams(cleanVals, p)');
    expect(parity).toContain('{ ...cleanVals, page: p, rows: pageSize }');
    expect(parity).toContain('buildParams(trimmedFieldValues(values))');
    // ActionForm (ghi) vẫn buildParams(values) nguyên văn, đúng 1 chỗ.
    expect(parity.match(/buildParams\(values\)/g)).toHaveLength(1);
    expect(parity).not.toContain('buildParams(vals, p)');
  });

  it('route nguoi-dung: order trim/hoa-thường trước enum, lạ vẫn qua enum', () => {
    const route = read('src/app/api/nguoi-dung/route.ts');
    expect(route).toContain('rawQuery.order = rawQuery.order.trim().toLowerCase();');
    expect(route).toContain("order: z.enum(['asc', 'desc']).default('asc')");
    expect(route).toContain('const parsed = QuerySchema.safeParse(rawQuery);');
    expect(route).not.toContain('safeParse(Object.fromEntries');
    // users.ts không chạm: chuẩn hóa order dot-1768 ở lib nguyên.
    expect(read('src/lib/users.ts')).toContain(
      "order: opts.order?.trim().toLowerCase() === 'desc' ? 'desc' : 'asc'",
    );
  });

  it('operatorShellText/firstNonEmptyText/actionSuccessText: trim hiển thị', () => {
    expect(operatorShellText(' NV01 ', 'Người fixture')).toBe('NV01');
    expect(operatorShellText('   ', ' Người fixture ')).toBe('Người fixture');
    expect(operatorShellText(null, '  ')).toBe('—');
    expect(operatorShellText('NV01', null)).toBe('NV01');
    expect(firstNonEmptyText('  Chi tiết lỗi ', 'Lỗi')).toBe('Chi tiết lỗi');
    expect(firstNonEmptyText('   ', ' Lỗi thật ')).toBe('Lỗi thật');
    expect(firstNonEmptyText(null, '')).toBe('—');
    expect(actionSuccessText(' Đã lưu ', ' D01 ', ' S01 ')).toBe(
      'Đã lưu — Số đơn: D01 — Số đăng ký: S01',
    );
    expect(actionSuccessText('   ', 'D01', '  ')).toBe('Số đơn: D01');
    expect(actionSuccessText(null, '', undefined)).toBe('Thao tác thành công.');
  });
});
