import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  formulationStatusNote,
  linkedUsageLabelsForCode,
} from '@/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink';
import { DRUG_USAGE_BFF_ROWS, foldSearchText, searchTextOf } from '@/lib/drug-dictionary';

// Vòng 17 S1 — họ F4 thuốc, sẵn sàng kiểm tra trực tiếp L4.
// Defect nền 38451034c: danh sách cách dùng cắt cụt lặng ở 50 dòng,
// tìm kiếm không khớp khi gõ không dấu, mã dạng bào chế trùng chỉ
// đếm dòng đầu ở tab liên hệ và không nói trạng thái ngừng dùng,
// yplx ngoài miền 1/2 vẫn qua BFF thành danh sách rỗng.
const read = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf8');

describe('vòng 17 S1 F4 — khóa tìm kiếm không dấu', () => {
  it('bỏ dấu tiếng Việt kể cả đ/Đ, hạ chữ thường, chữ hiển thị không đổi', () => {
    expect(foldSearchText('Uống')).toBe('uong');
    expect(foldSearchText('Viên nén')).toBe('vien nen');
    expect(foldSearchText('Đông y')).toBe('dong y');
    expect(foldSearchText('Tiêm tĩnh mạch')).toBe('tiem tinh mach');
  });

  it('ghép tên/mã/nhãn thành khóa, bỏ phần rỗng', () => {
    const key = searchTextOf(['Uống', '01', null, ' ', 'Thuốc Tây', 'Đang dùng']);
    expect(key).toBe('uong 01 thuoc tay dang dung');
    expect(key.includes(foldSearchText('uong'))).toBe(true);
    expect(key.includes(foldSearchText('Uống'))).toBe(true);
    expect(searchTextOf([null, undefined, ''])).toBe('');
  });
});

describe('vòng 17 S1 F4 — BFF cách dùng: trần dòng, miền yplx, q không dấu', () => {
  it('trần lấy hết danh sách khớp nhau giữa trang và BFF, không còn 50', () => {
    expect(DRUG_USAGE_BFF_ROWS).toBe(1000);
    const route = read('src/app/api/drug-usage/route.ts');
    expect(route).toContain('rows: intQuery(1, 1000)');
    expect(route).not.toContain('intQuery(1, 50)');
    expect(read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx')).toContain(
      'rows=${DRUG_USAGE_BFF_ROWS}',
    );
  });

  it('yplx chỉ nhận 1/2, ngoài miền fail-closed 400', () => {
    const route = read('src/app/api/drug-usage/route.ts');
    expect(route).toContain('yplx: intQuery(1, 2).optional()');
    expect(route).not.toContain('2147483648');
    expect(route).toContain('status: 400');
  });

  it('q so khớp không dấu và dòng trả về gắn searchText', () => {
    const route = read('src/app/api/drug-usage/route.ts');
    expect(route).toContain('foldSearchText((parsed.data.q');
    expect(route).toContain('searchText: searchTextOf([');
    expect(route).toContain("'Thuốc Tây'");
    expect(route).toContain("'Ngừng dùng'");
  });
});

describe('vòng 17 S1 F4 — dạng bào chế: searchText và khóa tìm kiếm trang', () => {
  it('BFF dạng bào chế gắn searchText từ nhãn/mã/trạng thái', () => {
    const route = read('src/app/api/drug-formulations/route.ts');
    expect(route).toContain('searchText: searchTextOf([');
    expect(route).toContain('formulationLabel(r.jxCode, jxNames)');
    expect(route).toContain('linkedUsageLabel(r.yfCode, yfNames)');
  });

  it('hai trang F4 thêm searchText vào khóa tìm kiếm, gợi ý gõ không dấu', () => {
    const usage = read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx');
    const formulation = read('src/app/du-lieu-co-ban/dang-bao-che/page.tsx');
    expect(usage).toContain("'searchText'");
    expect(formulation).toContain("'searchText'");
    expect(usage).toContain('gõ không dấu vẫn khớp');
    expect(formulation).toContain('gõ không dấu vẫn khớp');
  });
});

describe('vòng 17 S1 F4 — tab liên hệ gộp dòng trùng mã', () => {
  const rows = [
    { jxCode: '34', yfCode: '1,2', yfLabels: ['Uống (1)', 'Tiêm (2)'], zt: '1' },
    { jxCode: '34 ', yfCode: '2,3', yfLabels: ['Tiêm (2)', 'Bôi (3)'], zt: '1' },
    { jxCode: '7', yfCode: '9', yfLabels: ['Nhỏ mắt (9)'], zt: '0' },
  ];

  it('hợp nhãn mọi dòng trùng mã, khử trùng, giữ thứ tự', () => {
    expect(linkedUsageLabelsForCode(rows, '34')).toEqual(['Uống (1)', 'Tiêm (2)', 'Bôi (3)']);
    expect(linkedUsageLabelsForCode(rows, '7')).toEqual(['Nhỏ mắt (9)']);
    expect(linkedUsageLabelsForCode(rows, '')).toEqual([]);
    expect(linkedUsageLabelsForCode(rows, '404')).toEqual([]);
  });

  it('dòng trùng nhãn rỗng vẫn lùi về mã của chính dòng đó', () => {
    expect(
      linkedUsageLabelsForCode(
        [
          { jxCode: '5', yfCode: '1', yfLabels: [] },
          { jxCode: '5', yfCode: '2', yfLabels: ['Tiêm (2)'] },
        ],
        '5',
      ),
    ).toEqual(['1', 'Tiêm (2)']);
  });

  it('ghi chú trạng thái: ngừng dùng, lẫn trạng thái, đang dùng thì rỗng', () => {
    expect(formulationStatusNote(rows, '7')).toBe('đang ngừng dùng');
    expect(formulationStatusNote(rows, '34')).toBe('');
    expect(
      formulationStatusNote(
        [
          { jxCode: '5', zt: '1' },
          { jxCode: '5', zt: '0' },
        ],
        '5',
      ),
    ).toBe('trạng thái lẫn giữa các dòng trùng mã');
    expect(formulationStatusNote([{ jxCode: '5', zt: '2' }], '5')).toBe('');
    expect(formulationStatusNote(rows, '')).toBe('');
  });
});
