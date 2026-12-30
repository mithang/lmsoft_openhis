import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BaseAckSchema,
  baseAckError,
  baseEnvelopeErrorMessage,
  mapBaseBackendDisplayMessage,
  parseBaseEnvelope,
} from '@/lib/base-api';
import { validateChargeCategorySubmit } from '@/lib/common-library-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * Slice S3 vòng sửa nhãn web-base-hosp (base V2.2 4405e8d26,
 * mẫu 3 full màn hình giữ nguyên): nhãn "Phân loại sở thuộc"
 * của fjCode/fjmc dịch sai/khó hiểu -> "Nhóm phân loại phí".
 *
 * Căn cứ ngữ nghĩa: fjCode là enum EnumSffjdlmc gốc
 * (Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs)
 * 1001 Phí thuốc / 1002 Phí khám / 1003 Phí xét nghiệm /
 * 1004 Phí điều trị / 1005 Phí giường bệnh / 1006 Phí vật tư /
 * 1007 Phí gây mê; fjmc là tên suy từ fjCode ở backend
 * (GetFjmcByCode trong BaseController.Settlement.cs). Tức
 * trường này cho biết nhóm phân loại phí mà nhóm thu phí lớn
 * thuộc về — không phải "sở thuộc" (cơ quan chủ quản).
 * Chỉ đổi nhãn hiển thị + thông báo lỗi; field name fjCode/
 * fjmc, giá trị 1001-1007 và API giữ nguyên.
 */
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const LABEL_FILES = [
  'src/components/CommonLibraryTabs.tsx',
  'src/lib/common-library-submit.ts',
  'src/lib/core-submit-strict.ts',
  'src/app/thanh-toan/phan-loai-phi/page.tsx',
] as const;

describe('label-s3: nhãn Nhóm phân loại phí (fjCode/fjmc)', () => {
  it('bỏ hẳn nhãn cũ, dùng nhãn mới ở cả 4 file nguồn', () => {
    for (const rel of LABEL_FILES) {
      const src = read(rel);
      expect(src, rel).not.toContain('Phân loại sở thuộc');
      expect(src, rel).not.toContain('sở thuộc');
      expect(src, rel).toContain('Nhóm phân loại phí');
    }
  });

  it('field name và giá trị 1001-1007 giữ nguyên', () => {
    for (const rel of [
      'src/components/CommonLibraryTabs.tsx',
      'src/app/thanh-toan/phan-loai-phi/page.tsx',
    ] as const) {
      const src = read(rel);
      expect(src, rel).toContain(
        "{ name: 'fjmc', label: 'Nhóm phân loại phí', hideInForm: true }",
      );
      expect(src, rel).toContain(
        "{ name: 'fjCode', label: 'Nhóm phân loại phí', type: 'select', required: true",
      );
      for (const [value, label] of [
        ['1001', 'Phí thuốc'],
        ['1002', 'Phí khám'],
        ['1003', 'Phí xét nghiệm'],
        ['1004', 'Phí điều trị'],
        ['1005', 'Phí giường bệnh'],
        ['1006', 'Phí vật tư'],
        ['1007', 'Phí gây mê'],
      ] as const) {
        expect(src, `${rel} ${value}`).toContain(
          `{ value: '${value}', label: '${label}' }`,
        );
      }
    }
    expect(read('src/lib/common-library-submit.ts')).toContain(
      "kind: { enum: ['1001', '1002', '1003', '1004', '1005', '1006', '1007'] }",
    );
    expect(read('src/lib/core-submit-strict.ts')).toContain(
      "['fjCode', 'code', 'Nhóm phân loại phí']",
    );
  });

  it('thông báo lỗi tier1 dùng nhãn mới, giá trị hợp lệ vẫn qua', () => {
    const base = {
      dlmc: 'Nhóm Mẫu',
      dlCode: 'DL01',
      py: 'NM',
      dllb: '1',
      mzzybz: '0',
    };
    expect(
      validateChargeCategorySubmit({ entity: { ...base, fjCode: '9999' } }),
    ).toBe('Vui lòng nhập Nhóm phân loại phí');
    expect(
      validateChargeCategorySubmit({ entity: { ...base, fjCode: '1007' } }),
    ).toBeNull();
  });

  it('thông báo lỗi strict dùng nhãn mới', () => {
    expect(
      validateCoreSubmitStrict('ChargeCategory_SubmitForm', {
        entity: { dlmc: 'Nhóm Mẫu', fjCode: { bad: true } },
      }),
    ).toBe('Trường Nhóm phân loại phí không hợp lệ');
  });

  // Mẫu 3 S2: nhãn cứng trong src đã đổi ở label-s3 nhưng backend
  // HOSP.API vẫn trả "Phân loại sở thuộc không đúng định dạng."
  // (fjCode không parse được, BaseController.Settlement.cs) qua
  // envelope sub_msg/msg — hiển thị phải map sang nhãn mới,
  // message khác và key fjmc giữ nguyên.
  it('message backend fjmc map sang nhãn mới ở mọi đường hiển thị', () => {
    const backendMsg = 'Phân loại sở thuộc không đúng định dạng.';
    const shown = 'Nhóm phân loại phí không đúng định dạng.';
    expect(mapBaseBackendDisplayMessage(backendMsg)).toBe(shown);
    expect(
      baseEnvelopeErrorMessage({ code: 40004, sub_msg: backendMsg }),
    ).toBe(shown);
    expect(
      baseEnvelopeErrorMessage({ code: 40004, sub_msg: null, msg: backendMsg }),
    ).toBe(shown);
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: null, sub_msg: backendMsg, data: null },
        BaseAckSchema,
      ),
    ).toThrowError(shown);
    expect(() =>
      parseBaseEnvelope(
        { httpStatus: 400, message: backendMsg, busData: null },
        BaseAckSchema,
      ),
    ).toThrowError(shown);
    expect(
      baseAckError('ReportManagement_SubmitFormMain', {
        result: { message: backendMsg },
      }),
    ).toBe(shown);
  });

  it('message backend khác giữ nguyên văn, không map lan', () => {
    expect(mapBaseBackendDisplayMessage('Mã danh mục đã tồn tại')).toBe(
      'Mã danh mục đã tồn tại',
    );
    expect(
      baseEnvelopeErrorMessage({
        code: 40004,
        sub_msg: 'Chọn nhóm lớn cấp trên sai',
      }),
    ).toBe('Chọn nhóm lớn cấp trên sai');
    // Key fjmc trong schema/cột không đổi (chỉ nhãn hiển thị đổi).
    expect(read('src/lib/base-api.ts')).toContain('fjmc: nullableStr,');
  });
});
