import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateSysChargeClassificationSubmit } from '@/lib/sys-charge-classification-submit';

/**
 * label-s1 (vòng sửa nhãn web-base-hosp, mẫu 3 giữ nguyên):
 * trang Danh mục phân loại phí (SysChargeClassification) nhãn
 * CreatorCode 'Sửa người dùng' sai nghĩa -> 'Người tạo' đồng bộ
 * toàn portal; nhãn py 'Pinyin' -> 'Mã đầu chữ'; thông báo lỗi
 * 'Trường Pinyin ...' -> 'Trường Mã đầu chữ ...'. Chỉ đổi nhãn
 * hiển thị/thông báo, KHÔNG đổi field name/key/API (py,
 * CreatorCode, SysChargeClassification_* giữ nguyên).
 */
const appRoot = process.cwd();
const page = readFileSync(
  join(appRoot, 'src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx'),
  'utf8',
);
const submitLib = readFileSync(
  join(appRoot, 'src/lib/sys-charge-classification-submit.ts'),
  'utf8',
);

describe('label-s1 nhãn CreatorCode/py danh mục phân loại phí', () => {
  it('CreatorCode nhãn Người tạo, không còn Sửa người dùng trên trang', () => {
    expect(page).toContain(
      "{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }",
    );
    expect(page).not.toContain('Sửa người dùng');
  });

  it('py nhãn Mã đầu chữ, không còn nhãn Pinyin trên trang', () => {
    expect(page).toContain(
      "{ name: 'py', label: 'Mã đầu chữ', placeholder: '', hideInTable: true }",
    );
    expect(page).not.toContain("label: 'Pinyin'");
    expect(page).not.toContain('Pinyin');
  });

  it('field name/key/API không đổi', () => {
    expect(page).toContain("name: 'py'");
    expect(page).toContain("name: 'CreatorCode'");
    expect(page).toContain("listAction: 'SysChargeClassification_GetTreeGridJson'");
    expect(page).toContain("formAction: 'SysChargeClassification_GetFormJson'");
    expect(page).toContain("submitAction: 'SysChargeClassification_SubmitForm'");
  });

  it('py lệch dạng -> lỗi Trường Mã đầu chữ, không còn Trường Pinyin', () => {
    const err = validateSysChargeClassificationSubmit({
      entity: { flCode: 'A', flmc: 'B', py: 3 },
    });
    expect(err).toBe('Trường Mã đầu chữ không hợp lệ');
    expect(submitLib).not.toContain('Trường Pinyin');
    expect(
      submitLib.split("return 'Trường Mã đầu chữ không hợp lệ';").length - 1,
    ).toBe(2);
  });

  it('py hợp lệ vẫn qua validator (key py giữ nguyên)', () => {
    const payload: Record<string, unknown> = {
      entity: { flCode: 'A', flmc: 'B', py: ' pla ' },
    };
    expect(validateSysChargeClassificationSubmit(payload)).toBeNull();
    expect(
      (payload.entity as Record<string, unknown>).py,
    ).toBe('pla');
  });
});
