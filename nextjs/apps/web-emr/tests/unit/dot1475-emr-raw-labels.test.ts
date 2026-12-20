import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fieldLabel } from '@his-next/i18n';
import {
  EMR_DENIED_AUTO_COLS, NURSING_CHECKBOX_FIELDS,
  emrFieldLabel, emrFieldLabelOverride, emrLocalLabel,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1475 nhãn thô/tiếng Anh còn lại UI web-emr: quét cho thấy 0 chuỗi
 * tiếng Anh hiển thị (chỉ còn data-testid/action nội bộ + thương hiệu
 * 'Viet HIS — EMR' ở Shell), nhưng 46 khóa khai tường minh trong
 * requiredFields/ensureFields/fields/checkbox chưa có nhãn nên form hiện
 * 'Trường dữ liệu' trùng lặp. Nhãn bổ sung theo view gốc .NET đã dịch
 * (HljlGraph, NursingRecord Form/Index, MRHomePage MainPatInfo,
 * Blys/Form, BlmlAdd, MedicalRules). Khóa trùng tên khác nghĩa theo DTO
 * (xy/nl/ysmc) dùng fieldLabels override của đúng form/lưới.
 * Test trích khóa tường minh từ source để khóa mới thêm sau cũng bị chặn.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function explicitKeys(): string[] {
  const keys = new Set<string>([...NURSING_CHECKBOX_FIELDS]);
  for (const file of walk(join(root, 'src'))) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const src = readFileSync(file, 'utf8');
    // Mảng *_COLS (trừ denylist cột tự động — không bao giờ thành cột).
    for (const m of src.matchAll(/const (\w+_COLS)\s*(?::[^=]+)?=\s*\[([^\]]*)\]/g)) {
      if (m[1] === 'EMR_DENIED_AUTO_COLS') continue;
      for (const k of m[2].matchAll(/'([^']+)'/g)) keys.add(k[1]);
    }
    // preferred/requiredFields/ensureFields/fields khai inline (kể cả
    // fallback `?? [...]` của StructureAddView).
    for (const m of src.matchAll(/(?:preferred|requiredFields|ensureFields|fields)=\{\[([^\]]*)\]\}/g)) {
      for (const k of m[1].matchAll(/'([^']+)'/g)) keys.add(k[1]);
    }
    for (const m of src.matchAll(/fields=\{[^}]*\?\? \[([^\]]*)\]\}/g)) {
      for (const k of m[1].matchAll(/'([^']+)'/g)) keys.add(k[1]);
    }
    for (const m of src.matchAll(/(?:fieldOptions|fieldTypes)=\{\{([^}]*)\}\}/g)) {
      for (const k of m[1].matchAll(/(?:^|[,{]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g)) keys.add(k[1]);
    }
  }
  return [...keys];
}

describe('dot-1475 — nhãn thô còn lại web-emr', () => {
  it('mọi khóa khai tường minh trong form/lưới có nhãn ≠ Trường dữ liệu', () => {
    const keys = explicitKeys();
    expect(keys.length).toBeGreaterThan(150);
    const missing = keys.filter((k) => emrFieldLabel(k, fieldLabel) === 'Trường dữ liệu');
    expect(missing).toEqual([]);
  });

  it('nhãn bổ sung đúng view gốc (Hljl/phiếu/trang bìa/Blys/cấu trúc)', () => {
    const expected: Record<string, string> = {
      cxxdjc: 'Liên tục theo dõi điện tim', xroyx: 'Thở oxy (L/phút)',
      pbjyxkt: 'Vỗ lưng và ho khạc hiệu quả', ycyf: 'Phòng ngừa loét do tì đè',
      mb: 'Mạch (lần/phút)', hx: 'Hô hấp (lần/phút)', ybhd: 'Độ bão hòa oxy (%)',
      hlgcjg: 'Theo dõi tình trạng bệnh và biện pháp', gms: 'Tiền sử dị ứng',
      zbdmbz: 'Mạch động mạch mu chân', glbz: 'Dấu hiệu cách ly',
      fcssaqb: 'Phát bảng kiểm tra an toàn phẫu thuật',
      JKKH: 'Số hồ sơ bệnh án', GJ: 'Quốc tịch', MZ: 'Dân tộc',
      GZDWJDZ: 'Địa chỉ nơi làm việc', LXRXM: 'Người liên hệ',
      LXRDH: 'Điện thoại người liên hệ',
      BackgroundText: 'Nền văn bản', DataSource: 'Nguồn dữ liệu',
      AutoUpdate: 'Có tự động cập nhật không', TypeName: 'Loại phần tử',
      EditStyle: 'Kiểu sửa', Regex: 'Khớp biểu thức chính quy',
      czlx: 'Loại thao tác', ysbm: 'Mã yếu tố',
    };
    for (const [k, label] of Object.entries(expected)) {
      expect(emrLocalLabel(k), k).toBe(label);
    }
  });

  it('override theo ngữ cảnh thắng nhãn toàn cục cho xy/nl/ysmc', () => {
    // Toàn cục giữ nghĩa phiếu điều dưỡng/trang bìa/lưới bệnh nhân.
    expect(emrFieldLabel('xy', fieldLabel)).toBe('Thở oxy');
    expect(emrFieldLabel('nl', fieldLabel)).toBe('Tuổi');
    expect(emrFieldLabel('ysmc', fieldLabel)).toBe('Bác sĩ');
    // Form Hljl + lưới/form Blys truyền override đúng gốc của chúng.
    const hljl = { xy: 'Huyết áp (mmHg)', nl: 'Lượng nước tiểu (ml)' };
    expect(emrFieldLabelOverride('xy', hljl, fieldLabel)).toBe('Huyết áp (mmHg)');
    expect(emrFieldLabelOverride('NL', hljl, fieldLabel)).toBe('Lượng nước tiểu (ml)');
    expect(emrFieldLabelOverride('ysmc', { ysmc: 'Tên phần tử' }, fieldLabel))
      .toBe('Tên phần tử');
    // Không override / khóa khác: hành vi cũ nguyên vẹn.
    expect(emrFieldLabelOverride('xy', undefined, fieldLabel)).toBe('Thở oxy');
    expect(emrFieldLabelOverride('tw', hljl, fieldLabel)).toBe('Nhiệt độ');
    // Call site thật đã gắn override.
    expect(read('src/components/EmrNursingViews145.tsx'))
      .toContain("fieldLabels={{ xy: 'Huyết áp (mmHg)', nl: 'Lượng nước tiểu (ml)' }}");
    expect(read('src/components/EmrRecordViews145.tsx'))
      .toContain("fieldLabels={{ ysmc: 'Tên phần tử' }}");
  });

  it('denylist cột tự động không đổi (LXRDH có nhãn form nhưng vẫn bị chặn ở detail/cột tự động)', () => {
    expect(EMR_DENIED_AUTO_COLS).toContain('lxrdh');
    expect(emrLocalLabel('LXRDH')).toBe('Điện thoại người liên hệ');
  });
});
