import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-289 kiểm tra biểu mẫu', () => {
  it('panel dùng chung Sett/MRMS/OR: noValidate + chặn số âm tiếng Việt', () => {
    const sett = read('web-sett/src/components/SettParityPanel.tsx');
    expect(sett).toContain('<form noValidate onSubmit={onSubmit}');
    expect(sett).toContain('phải là số không âm');
    const mrms = read('web-mrms/src/components/MrmsParity.tsx');
    expect(mrms.match(/<form noValidate/g)?.length).toBeGreaterThanOrEqual(2);
    // dot-2140: thong bao so am MRMS da chuyen vao helper dung chung
    // number-field (dot-2097 phan loai theo step) — panel phai dung
    // helper va helper giu nguyen cau 'phai la so khong am'.
    expect(mrms).toContain('numberFieldErrorMessage(badNum.f.label, badNum.kind)');
    expect(read('web-mrms/src/lib/number-field.ts')).toContain('phải là số không âm');
    const or = read('web-or/src/components/OrParity.tsx');
    expect(or.match(/noValidate/g)?.length).toBeGreaterThanOrEqual(3);
    expect(or).toContain('function validateFields');
    // dot-2140: nhu MRMS, thong bao so am OR da vao helper number-field.
    expect(or).toContain('numberFieldErrorMessage(badNum.f.label, badNum.kind)');
    expect(read('web-or/src/lib/number-field.ts')).toContain('phải là số không âm');
    expect(or).toContain('Vui lòng nhập');
  });

  it('EMR/CIS/MRQC: noValidate + thông báo tiếng Việt, CIS chặn số âm khi ép kiểu', () => {
    const emr = read('web-emr/src/components/EmrUi.tsx');
    expect(emr).toContain('noValidate');
    expect(emr).toContain('Vui lòng nhập ${fieldLabel(missing)}');
    const cis = read('web-cis/src/lib/cis-write.ts');
    expect(cis).toContain('if (n < 0)');
    expect(cis).toContain('phải là số không âm');
    expect(read('web-cis/src/components/CisWriteForm.tsx')).toContain('noValidate');
    const mrqc = read('web-mrqc/src/components/HangMucClient.tsx');
    expect(mrqc).toContain('<form noValidate onSubmit={save}');
    expect(mrqc).toContain('phải là số không âm');
  });
});
