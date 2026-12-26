import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detailsFieldsOf,
  detailsZtSelectValue,
  type BaseField,
} from '../../src/components/BaseCrudClient';
import {
  PRINT_FORM_CATALOG,
  ZZFAKE_SAMPLE_PRINT_DATA,
  renderPrintFormHtml,
} from '@/lib/print-forms';
import {
  ZZFAKE_SAMPLE_BHYT_INPUT,
  buildBhytGiamDinhXml,
} from '@/lib/bhyt-xml';

/**
 * dot-2785 (review142 slice4) — A401/A499 Details superset +
 * X-15 in 6 mau/XML theo docs/decisions-vn-group34.md muc 1+6+7
 * (senior tu approve, quy trinh 6 buoc). Khoa defect that tim
 * thay khi review lai sau dot-2772/dot-2775:
 * - Details: khong khai detailsFields van lo o mat khau/createOnly
 *   (trai nguyen tac "khong bao gio hien o Details"), khai trung
 *   ten thi trung field/key, zt la/thieu bi hien thanh "Co" (cho
 *   phep dang nhap), field showWhen bi an khoi Details du view
 *   Details goc hien vo dieu kien.
 * - Print: du lieu ZZFAKE tat co fake thi mat banner (trinh bay
 *   fake nhu that), fake:true ma khong dau ZZFAKE van in, cam ket
 *   thieu dai dien/y kien van in cau "cam ket nhu tren", dong
 *   cham soc thieu ngay gio van in, o trong hien trang thay "—",
 *   ky tu dieu khien lot vao HTML/XML (XML khong hop le).
 * - XML: cert fake chi can 1 trong 2 dau ZZFAKE (MA_LK hoac ma
 *   BN) la qua du co so/the that; ho so 0 dong chi phi, NGAY_KQ
 *   truoc NGAY_YL, ngay sinh sau ngay vao, dieu tri ngoai han the,
 *   dien bien ngoai dot dieu tri, thieu ma doi tuong/loai KCB/
 *   ket qua/tinh trang ra vien van xuat duoc.
 * Fake-flow: mau ZZFAKE/chua ky so that, cho vendor/production.
 */
const root = join(__dirname, '..', '..');
const crud = readFileSync(
  join(root, 'src/components/BaseCrudClient.tsx'),
  'utf8',
);

describe('dot-2785 A401/A499 Details khong lo mat khau, khong trung, zt trung thuc', () => {
  const fields: BaseField[] = [
    { name: 'Account', label: 'Tài khoản' },
    { name: 'UserPassword', label: 'Mật khẩu', type: 'password', createOnly: true },
    { name: 'Secret', label: 'Bí mật', type: 'password' },
    { name: 'asLoginUser', label: 'Tạo tài khoản', createOnly: true },
    { name: 'zt', label: 'Hiệu lực' },
    { name: 'px', label: 'Thứ tự' },
  ];

  it('khong khai detailsFields: van loai password/createOnly khoi Details', () => {
    expect(detailsFieldsOf(fields).map((f) => f.name)).toEqual([
      'Account',
      'zt',
      'px',
    ]);
  });

  it('khai trung ten: moi field hien dung 1 lan, giu thu tu khai dau', () => {
    expect(
      detailsFieldsOf(fields, ['zt', 'Account', 'zt', 'px', 'Account']).map(
        (f) => f.name,
      ),
    ).toEqual(['zt', 'Account', 'px']);
  });

  it('zt select: chi 1/true la Co, 0/false la Khong, la/thieu la chua ro', () => {
    expect(detailsZtSelectValue('1')).toBe('1');
    expect(detailsZtSelectValue('true')).toBe('1');
    expect(detailsZtSelectValue('0')).toBe('0');
    expect(detailsZtSelectValue('false')).toBe('0');
    expect(detailsZtSelectValue('')).toBe('');
    expect(detailsZtSelectValue(undefined)).toBe('');
    expect(detailsZtSelectValue('2')).toBe('');
    expect(crud).toContain('detailsZtSelectValue(form[f.name])');
    expect(crud).toContain('— Chưa rõ —');
  });

  it('Details hien vo dieu kien nhu view goc, showWhen chi ap dung Form sua', () => {
    expect(crud).toContain(
      "formMode === 'details' || fieldVisibleInForm(f, form)",
    );
  });
});

describe('dot-2785 X-15 in 6 mau: ZZFAKE khong mat banner, cam ket/cham soc chat', () => {
  it('du lieu ZZFAKE tat co fake van co banner ca 6 mau', () => {
    for (const form of PRINT_FORM_CATALOG) {
      const html = renderPrintFormHtml(form.id, {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        fake: false,
      });
      expect(html).toContain('KHÔNG DÙNG CHO HỒ SƠ THẬT');
    }
  });

  it('fake:true ma khong dau ZZFAKE o co so/ma BN thi tu choi in', () => {
    expect(() =>
      renderPrintFormHtml('bia-ho-so', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        facility: { name: 'Bệnh viện Không Dấu' },
        patient: { code: 'BN-001', fullName: 'Nguyễn Văn Thật' },
        fake: true,
      }),
    ).toThrow(/ZZFAKE/);
  });

  it('du lieu that (khong ZZFAKE, fake false) khong banner', () => {
    const html = renderPrintFormHtml('ban-tom-tat', {
      facility: { name: 'Bệnh viện Kiểm Chứng', code: 'CS-01' },
      patient: { code: 'BN-001', fullName: 'Nguyễn Văn Kiểm Chứng' },
      printedAt: '2026-12-26T05:00:00.000Z',
      printedBy: 'Người in (000000)',
      fake: false,
    });
    expect(html).not.toContain('KHÔNG DÙNG CHO HỒ SƠ THẬT');
  });

  it('cam ket thieu dai dien hoac chua co y kien thi tu choi in', () => {
    expect(() =>
      renderPrintFormHtml('giay-cam-ket', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        consent: { procedure: 'ZZFAKE Thủ thuật', agreed: true },
      }),
    ).toThrow(/đại diện|cam kết/i);
    expect(() =>
      renderPrintFormHtml('giay-cam-ket', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        consent: {
          procedure: 'ZZFAKE Thủ thuật',
          representative: 'ZZFAKE Đại diện',
        },
      }),
    ).toThrow(/đồng ý|cam kết/i);
    const refused = renderPrintFormHtml('giay-cam-ket', {
      ...ZZFAKE_SAMPLE_PRINT_DATA,
      consent: { ...ZZFAKE_SAMPLE_PRINT_DATA.consent, agreed: false },
    });
    expect(refused).toContain('Không đồng ý');
    expect(refused).not.toContain('cam kết như trên');
  });

  it('dong cham soc thieu ngay gio thi tu choi in', () => {
    expect(() =>
      renderPrintFormHtml('phieu-cham-soc', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        careObservations: [{ at: ' ', pulse: '80' }],
      }),
    ).toThrow(/ngày giờ|theo dõi/i);
  });

  it('o trong hien "—", ky tu dieu khien bi loai khoi HTML', () => {
    const html = renderPrintFormHtml('phieu-kham', {
      ...ZZFAKE_SAMPLE_PRINT_DATA,
      patient: {
        ...ZZFAKE_SAMPLE_PRINT_DATA.patient,
        fullName: 'ZZFAKE A\u0000B\u001fC',
        address: '   ',
      },
    });
    expect(html).toContain('ZZFAKE ABC');
    expect(html).not.toContain('\u0000');
    expect(html).toContain('<td>—</td>');
  });
});

describe('dot-2785 X-15 XML QĐ130: cert fake can du dau ZZFAKE + validate chat', () => {
  it('chi MA_LK ZZFAKE, co so/the/ma BN that -> chan cert fake', () => {
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        facilityCode: 'CS-THAT-01',
        patient: {
          ...ZZFAKE_SAMPLE_BHYT_INPUT.patient,
          code: 'BN001',
          bhytCard: 'THE-THAT-001',
        },
      }),
    ).toThrow(/ZZFAKE/);
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        patient: { ...ZZFAKE_SAMPLE_BHYT_INPUT.patient, bhytCard: 'THE-THAT' },
      }),
    ).toThrow(/ZZFAKE/);
  });

  it('ho so 0 dong chi phi thi tu choi xuat', () => {
    expect(() =>
      buildBhytGiamDinhXml({ ...ZZFAKE_SAMPLE_BHYT_INPUT, drugs: [], services: [] }),
    ).toThrow(/chi phí/i);
  });

  it('NGAY_KQ truoc NGAY_YL, dien bien ngoai dot dieu tri -> chan', () => {
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        canLamSang: [
          {
            maDichVu: 'ZZFAKE-CLS-01',
            ngayYl: '202612261000',
            ngayKq: '202612260900',
          },
        ],
      }),
    ).toThrow(/NGAY_KQ|kết quả/i);
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        dienBien: [{ thoiGian: '202612270830', dienBien: 'ZZFAKE Ngoài đợt' }],
      }),
    ).toThrow(/diễn biến|NGAY_VAO|NGAY_RA/i);
  });

  it('ngay sinh sau ngay vao, dieu tri ngoai han the -> chan', () => {
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        patient: { ...ZZFAKE_SAMPLE_BHYT_INPUT.patient, dob: '20270101' },
      }),
    ).toThrow(/NGAY_SINH|ngày sinh/i);
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        patient: { ...ZZFAKE_SAMPLE_BHYT_INPUT.patient, gtTheDen: '20261225' },
      }),
    ).toThrow(/GT_THE|giá trị thẻ|hạn thẻ/i);
  });

  it('thieu ma doi tuong/loai KCB/ket qua/tinh trang ra vien -> chan', () => {
    for (const key of [
      'maDoiTuongKcb',
      'maLoaiKcb',
      'ketQuaDtri',
      'tinhTrangRv',
    ] as const) {
      expect(() =>
        buildBhytGiamDinhXml({
          ...ZZFAKE_SAMPLE_BHYT_INPUT,
          encounter: { ...ZZFAKE_SAMPLE_BHYT_INPUT.encounter, [key]: ' ' },
        }),
      ).toThrow(/MA_|KET_QUA|TINH_TRANG|mã/i);
    }
  });

  it('ky tu dieu khien bi loai, XML van dung mau ZZFAKE XML1-XML5', () => {
    const out = buildBhytGiamDinhXml({
      ...ZZFAKE_SAMPLE_BHYT_INPUT,
      patient: {
        ...ZZFAKE_SAMPLE_BHYT_INPUT.patient,
        fullName: 'ZZFAKE A\u0000B\u000bC',
      },
    });
    expect(out.xml).toContain('<HO_TEN>ZZFAKE ABC</HO_TEN>');
    expect(out.xml).not.toContain('\u0000');
    for (const loai of ['XML1', 'XML2', 'XML3', 'XML4', 'XML5']) {
      expect(out.xml).toContain(`<LOAIHOSO>${loai}</LOAIHOSO>`);
    }
    expect(out.signed).toBe(false);
  });
});
