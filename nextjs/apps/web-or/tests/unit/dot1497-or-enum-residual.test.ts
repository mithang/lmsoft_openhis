import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  hljbLabel,
  languageTypeLabel,
  parseNotchGradeList,
  qkdjLabel,
  selfPayKindLabel,
  wzjbLabel,
} from '@/lib/or-enum-labels';

/**
 * dot-1497 OR enum residual (dot-1482): qkdj/hljb/wzjb/languageType/
 * selfPayKind đối chiếu EnumDB/formatter/SQL gốc từng endpoint, chỉ map
 * khi có bằng chứng, lạ giữ `Mã X (chưa xác minh ý nghĩa)`, rỗng `—`.
 * Bằng chứng gốc ghi ở lib/or-enum-labels.ts. Payload/filter không đổi,
 * không đụng or-api.ts/Shell.tsx/backend.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1497 hljb/wzjb theo Enum CIS của zy_brxxk (GetPatInfo)', () => {
  it('hljb EnumHljb 1-4, cấp 4 là Cấp đặc biệt (không mượn Cấp IV ssjb)', () => {
    expect(hljbLabel('1')).toBe('Cấp I');
    expect(hljbLabel(2)).toBe('Cấp II');
    expect(hljbLabel('3')).toBe('Cấp III');
    expect(hljbLabel('4')).toBe('Cấp đặc biệt');
    expect(hljbLabel('0')).toBe('Mã 0 (chưa xác minh ý nghĩa)');
    expect(hljbLabel('5')).toContain('chưa xác minh');
    expect(hljbLabel('')).toBe('—');
    expect(hljbLabel(null)).toBe('—');
  });

  it('wzjb EnumWzjb 1/2/3, mã 4 không thuộc hệ này', () => {
    expect(wzjbLabel('1')).toBe('Thông thường');
    expect(wzjbLabel(2)).toBe('Bệnh nặng');
    expect(wzjbLabel('3')).toBe('Nguy kịch');
    expect(wzjbLabel('4')).toBe('Mã 4 (chưa xác minh ý nghĩa)');
    expect(wzjbLabel('0')).toContain('chưa xác minh');
    expect(wzjbLabel(undefined)).toBe('—');
  });

  it('cột Tra bệnh nhân gắn đúng format hljb/wzjb', () => {
    const t = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(t).toContain("{key:'hljb',label:'Cấp chăm sóc',format:hljbLabel}");
    expect(t).toContain("{key:'wzjb',label:'Cấp bệnh nặng',format:wzjbLabel}");
    expect(t).toContain("endpoint=\"/api/OpApply/GetPatInfo\"");
  });
});

describe('dot-1497 selfPayKind/zfxz theo formatter SysChargeItem gốc', () => {
  it('map đủ 0-6 (gồm 0/2/3 dữ liệu cũ ngoài EnumZFXZv2 của form ghi)', () => {
    expect(selfPayKindLabel('0')).toBe('Được thanh toán');
    expect(selfPayKindLabel('1')).toBe('Tự trả');
    expect(selfPayKindLabel('2')).toBe('Tự trả theo loại');
    expect(selfPayKindLabel('3')).toBe('Tự túc hoàn toàn');
    expect(selfPayKindLabel('4')).toBe('Loại A');
    expect(selfPayKindLabel(5)).toBe('Loại B');
    expect(selfPayKindLabel('6')).toBe('Loại C');
    expect(selfPayKindLabel('7')).toBe('Mã 7 (chưa xác minh ý nghĩa)');
    expect(selfPayKindLabel('-1')).toContain('chưa xác minh');
    expect(selfPayKindLabel('')).toBe('—');
    expect(selfPayKindLabel(null)).toBe('—');
  });

  it('ChargeItemSearch hiện nhãn, không hiện mã thô; BFF giữ mã gốc', () => {
    const t = read('src/components/ChargeItemSearch.tsx');
    expect(t).toContain('selfPayKindLabel(row.selfPayKind)');
    expect(t).not.toContain('cell(row.selfPayKind)');
    // Giá trị normalize/payload không đổi: vẫn là mã zfxz gốc.
    expect(read('src/lib/charge-items.ts')).toContain('selfPayKind: clean(raw.zfxz)');
  });
});

describe('dot-1497 languageType chỉ "en" có bằng chứng', () => {
  it('en -> Tiếng Anh; rỗng —; giá trị khác giữ mã chưa xác minh', () => {
    expect(languageTypeLabel('en')).toBe('Tiếng Anh');
    expect(languageTypeLabel(null)).toBe('—');
    expect(languageTypeLabel('')).toBe('—');
    // Writer gốc chuẩn hóa true/en -> en, còn lại null: các giá trị này
    // không phải trạng thái lưu hợp lệ nên không tự suy nhãn.
    expect(languageTypeLabel('vi')).toBe('Mã vi (chưa xác minh ý nghĩa)');
    expect(languageTypeLabel('true')).toContain('chưa xác minh');
    expect(languageTypeLabel('EN')).toContain('chưa xác minh');
  });

  it('chi tiết người dùng dùng languageTypeLabel', () => {
    const t = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(t).toContain('value={languageTypeLabel(row.languageType)}');
    expect(t).not.toContain('value={text(row.languageType)}');
  });
});

describe('dot-1497 qkdj là Code danh mục OR_NotchGrade, không phải enum', () => {
  it('parse GetNotchGradelist PascalCase/camelCase, bỏ thiếu, dedupe', () => {
    expect(
      parseNotchGradeList([
        { Code: '1', Name: 'Vết mổ sạch' },
        { code: '2', name: 'Vết mổ nhiễm' },
        { Code: '1', Name: 'Trùng mã' },
        { Code: '', Name: 'Thiếu mã' },
        { Code: '3' },
        'không phải object',
        null,
      ]),
    ).toEqual([
      { code: '1', name: 'Vết mổ sạch' },
      { code: '2', name: 'Vết mổ nhiễm' },
    ]);
    expect(parseNotchGradeList([])).toEqual([]);
    expect(parseNotchGradeList(null)).toBeNull();
    expect(parseNotchGradeList({ Code: '1', Name: 'x' })).toBeNull();
  });

  it('nhãn theo Name thật; lạ chưa xác minh; chưa tải hiện mã gốc; rỗng —', () => {
    const grades = parseNotchGradeList([{ Code: 'I', Name: 'Cấp I vết mổ' }]);
    expect(qkdjLabel('I', grades)).toBe('Cấp I vết mổ');
    expect(qkdjLabel('X9', grades)).toBe('Mã X9 (chưa xác minh ý nghĩa)');
    expect(qkdjLabel('X9', [])).toContain('chưa xác minh');
    expect(qkdjLabel('I', null)).toBe('I');
    expect(qkdjLabel('I', undefined)).toBe('I');
    expect(qkdjLabel('', grades)).toBe('—');
    expect(qkdjLabel(null, null)).toBe('—');
  });

  it('cột + form select danh mục thật, fallback nhập mã, payload nguyên', () => {
    const t = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    expect(t).toContain("{key:'qkdj',label:'Cấp vết mổ',format:qkdjFormat}");
    expect(t).toContain("callParity('/api/Common/GetNotchGradelist', {})");
    expect(t).toContain('parseNotchGradeList(data)');
    // Option value=Code label=Name như bindSelect gốc; fallback text mã cấp.
    expect(t).toContain('...notchGrades.map((g) => ({ value: g.code, label: g.name }))');
    expect(t).toContain("{ name: 'qkdj', label: 'Cấp vết mổ (mã cấp)' }");
    // Payload ghi giữ nguyên Code, không gửi Name.
    expect(t).toContain('qkdj: v.qkdj || null');
    // Endpoint đã có sẵn trong allowlist, không mở thêm bề mặt BFF.
    expect(read('src/lib/or-parity-allowlist.ts')).toContain(
      "{ path: '/api/Common/GetNotchGradelist' }",
    );
  });
});
