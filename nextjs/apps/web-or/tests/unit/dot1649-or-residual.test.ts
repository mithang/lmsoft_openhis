import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  arrangeListSsztLabel,
  registrationListDjztLabel,
  ssztLabel,
} from '@/lib/or-enum-labels';
import { columnCellText, lookupObjectRows } from '@/lib/or-lookup';

/**
 * dot-1649 OR residual chắc chắn (stacked dot-1638 67765d41f): trạng
 * thái rỗng của left join gốc bị hiện '—'/bỏ dòng thay vì nhãn chờ.
 * - GetArrangeList/GetArrangeObjByApplyId (OpArrangementDmnService):
 *   b.sqzt là OR_Arrangement.sqzt qua left join từ OR_ApplyInfo nên
 *   chưa xếp lịch thì null; filter sszt isnull(b.sqzt,1)=@sszt nên lọc
 *   "Chờ xếp lịch" gồm cả null; formatter gốc OpArrangement/Index
 *   else -> "Chờ xếp lịch", ArrangementDetail nhánh else cùng hành vi
 *   dpb=1. Grid sap-xep/phi-mo + chi tiết sap-xep cũ qua ssztLabel
 *   nên lọc Chờ xếp lịch thấy '—', chi tiết bỏ hẳn dòng trạng thái.
 * - dot-1638 registrationListDjztLabel (djzt rỗng = Chờ đăng ký) là
 *   nhánh chết trong grid: columnCellText guard dot-1424 trả '—'
 *   trước khi gọi formatter.
 * Nay arrangeListSsztLabel (rỗng = Chờ xếp lịch, mã lạ chưa xác minh)
 * + cờ opt-in formatEmpty trên cột: chỉ cột khai cờ mới cho formatter
 * quyết khi rỗng, cột thường giữ guard dot-1424/1445 nguyên vẹn.
 * Chỉ hiển thị; payload/filter/key không đổi. Không or-api.ts/Shell/
 * backend/allowlist mới, không probe GetNewFieldUniqueValueDB.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const defaultFormat = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : String(v);
const EMPTY = [null, undefined, '', '   '] as const;

describe('dot-1649 sqzt/djzt rỗng left join theo gốc .NET', () => {
  it('arrangeListSsztLabel: rỗng là chờ xếp lịch, mã thật giữ nhãn, mã lạ chưa xác minh', () => {
    for (const v of EMPTY) expect(arrangeListSsztLabel(v)).toBe('Chờ xếp lịch');
    expect(arrangeListSsztLabel('1')).toBe('Chờ xếp lịch');
    expect(arrangeListSsztLabel(2)).toBe('Đã xếp lịch');
    expect(arrangeListSsztLabel('3')).toBe('Đã hủy bỏ');
    expect(arrangeListSsztLabel('4')).toBe('Đã đăng ký');
    expect(arrangeListSsztLabel('9')).toContain('chưa xác minh');
    expect(arrangeListSsztLabel('0')).toContain('chưa xác minh');
    // ssztLabel thường không đổi: dòng lịch xếp thật rỗng vẫn '—'.
    expect(ssztLabel(null)).toBe('—');
    expect(ssztLabel('')).toBe('—');
  });

  it('columnCellText: formatEmpty cho formatter quyết khi rỗng, cột thường giữ guard dot-1424', () => {
    const arrangeCol = {
      key: 'sqzt',
      label: 'Trạng thái',
      format: arrangeListSsztLabel,
      formatEmpty: true,
    };
    const djztCol = {
      key: 'djzt',
      label: 'Trạng thái đăng ký',
      format: registrationListDjztLabel,
      formatEmpty: true,
    };
    for (const v of EMPTY) {
      expect(columnCellText(arrangeCol, v, defaultFormat)).toBe('Chờ xếp lịch');
      expect(columnCellText(djztCol, v, defaultFormat)).toBe('Chờ đăng ký');
      // Không khai cờ: formatter trả chữ cho rỗng vẫn bị chặn như cũ.
      expect(
        columnCellText({ key: 'x', label: 'X', format: () => 'Chưa có dữ liệu' }, v, defaultFormat),
      ).toBe('—');
      expect(
        columnCellText({ key: 'sqzt', label: 'T', format: arrangeListSsztLabel }, v, defaultFormat),
      ).toBe('—');
      expect(columnCellText({ key: 'xm', label: 'Họ tên' }, v, defaultFormat)).toBe('—');
    }
    // formatEmpty nhưng formatter trả rỗng/toàn khoảng trắng vẫn '—'.
    expect(
      columnCellText({ key: 'x', label: 'X', format: () => '   ', formatEmpty: true }, null, defaultFormat),
    ).toBe('—');
    // Giá trị thật/lạ qua formatter như cũ, 0 không bị nuốt.
    expect(columnCellText(arrangeCol, '2', defaultFormat)).toBe('Đã xếp lịch');
    expect(columnCellText(arrangeCol, '9', defaultFormat)).toContain('chưa xác minh');
    expect(columnCellText(djztCol, 3, defaultFormat)).toBe('Hủy đăng ký');
  });

  it('lookupObjectRows: dòng formatEmpty rỗng vẫn hiện, dòng thường rỗng vẫn bỏ', () => {
    const rows = lookupObjectRows(
      { xm: 'BN', sqzt: null, zd: '' },
      [
        { key: 'xm', label: 'Họ tên' },
        {
          key: 'sqzt',
          label: 'Trạng thái phẫu thuật',
          format: arrangeListSsztLabel,
          formatEmpty: true,
        },
        { key: 'zd', label: 'Chẩn đoán' },
      ],
      defaultFormat,
    );
    expect(rows).toEqual([
      { field: 'Họ tên', value: 'BN' },
      { field: 'Trạng thái phẫu thuật', value: 'Chờ xếp lịch' },
    ]);
    // Không khai cờ thì dòng sqzt rỗng bị bỏ như convention dot-1424.
    expect(
      lookupObjectRows(
        { sqzt: null },
        [{ key: 'sqzt', label: 'T', format: arrangeListSsztLabel }],
        defaultFormat,
      ),
    ).toEqual([]);
  });

  it('cột sqzt/djzt gắn formatEmpty ở đúng bề mặt left join, filter/payload nguyên', () => {
    const arrangeCol =
      "{key:'sqzt',label:'Trạng thái',format:arrangeListSsztLabel,formatEmpty:true}";
    const sapXep = read('src/app/sap-xep/Client.tsx');
    expect(sapXep).toContain('endpoint="/api/OpArrangement/GetGridList"');
    expect(sapXep).toContain(arrangeCol);
    // Filter sszt + payload queryParams giữ nguyên.
    expect(sapXep).toContain("{name:'sszt',label:'Trạng thái phẫu thuật',type:'select'");
    expect(sapXep).toContain('sszt:v.sszt||null');
    const phi = read('src/app/phi-mo/Client.tsx');
    expect(phi).toContain(arrangeCol);
    const chiTiet = read('src/app/sap-xep/chi-tiet/Client.tsx');
    expect(chiTiet).toContain('endpoint="/api/OpArrangement/GetArrangeObjByApplyId"');
    expect(chiTiet).toContain(
      "{key:'sqzt',label:'Trạng thái phẫu thuật',format:arrangeListSsztLabel,formatEmpty:true}",
    );
    const djztCol =
      "{key:'djzt',label:'Trạng thái đăng ký',format:registrationListDjztLabel,formatEmpty:true}";
    for (const f of [
      'src/app/bao-cao/Client.tsx',
      'src/app/phi-mo/Client.tsx',
      'src/app/ca-mo/dang-ky-sau-mo/Client.tsx',
    ]) {
      const src = read(f);
      expect(src, f).toContain('endpoint="/api/OpRegister/GetPagintionListForRegistration"');
      expect(src, f).toContain(djztCol);
    }
    // OrParity Column khai cờ để GridPanel/LookupPanel truyền qua được.
    expect(read('src/components/OrParity.tsx')).toContain('formatEmpty?: boolean;');
    expect(read('src/lib/or-lookup.ts')).toContain('formatEmpty?: boolean;');
  });
});
