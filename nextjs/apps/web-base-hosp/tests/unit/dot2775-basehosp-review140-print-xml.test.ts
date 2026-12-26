import { describe, expect, it, vi } from 'vitest';
import {
  PRINT_FORM_CATALOG,
  ZZFAKE_SAMPLE_PRINT_DATA,
  formatVnd,
  renderPrintFormHtml,
  summarizeCostLines,
  type PrintFormData,
} from '@/lib/print-forms';
import {
  ZZFAKE_SAMPLE_BHYT_INPUT,
  buildBhytGiamDinhXml,
  type BhytXmlInput,
} from '@/lib/bhyt-xml';

/**
 * dot-2775 (review140 slice6) — PRINT/XML X-15 bước 2 theo
 * docs/decisions-vn-group34.md mục 6+7 (senior tự approve,
 * Planning -> Review -> Development -> Testing -> Review ->
 * Publishing). Nghiên cứu mẫu tương tự: TT 32/2023/TT-BYT Phụ lục
 * XXIX (giấy cam kết chấp thuận phẫu thuật/thủ thuật/gây mê hồi
 * sức 01/BV2, phiếu chăm sóc cấp 1 37/BV2), bảng kê chi phí KCB
 * mẫu 01/KBCB (QĐ 697/QĐ-BYT 19/03/2026), XML giám định BHYT
 * QĐ 130/QĐ-BYT sửa đổi 4750/3176 (XML4 cận lâm sàng, XML5 diễn
 * biến lâm sàng, MA_LK khóa xuyên bảng, MA_BENH_CHINH/MA_BENH_KT).
 * Mục tiêu bước 2: in/XML xuất ĐÚNG dữ liệu đầu vào (không chỉ
 * mẫu cứng) + validate chặt + test khóa. Vẫn ZZFAKE/chưa ký số
 * thật, không nối hồ sơ thật, không gửi Cổng giám định.
 * IsRoot fake: không tạo cho slice này — in/xuất mẫu không cần
 * quyền root (least-privilege mục 1); tiêu chí thay thế ghi ở
 * report verify-r140-review140-slice6-report.md.
 */
const mocks = vi.hoisted(() => ({ getOrAdoptSession: vi.fn() }));
vi.mock('@/lib/session-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/session-adopt')>();
  return { ...actual, getOrAdoptSession: mocks.getOrAdoptSession };
});

const customPrint: PrintFormData = {
  facility: { name: 'ZZFAKE BV Kiểm Chứng 2775', code: 'ZZFAKE-CS-2775' },
  patient: {
    code: 'ZZFAKE-BN-2775',
    fullName: 'ZZFAKE Trần Thị Kiểm Chứng',
    dob: '02/03/1985',
    gender: 'Nữ',
    bhytCard: 'ZZFAKE-THE-2775',
  },
  encounter: {
    recordNo: 'ZZFAKE-HS-2775',
    department: 'ZZFAKE Khoa Ngoại 2775',
    admittedAt: '26/12/2026 07:30',
    diagnosis: 'ZZFAKE Chẩn đoán 2775 (K35.8)',
    doctor: 'ZZFAKE BS Kiểm Chứng',
  },
  careObservations: [
    {
      at: '26/12/2026 08:00',
      pulse: '88',
      temperature: '37,5',
      bloodPressure: '120/80',
      breathing: '18',
      spo2: '98',
      note: 'ZZFAKE Theo dõi sau mổ 2775',
      nurse: 'ZZFAKE ĐD Một',
    },
    {
      at: '26/12/2026 12:00',
      pulse: '80',
      temperature: '37,0',
      bloodPressure: '118/76',
      breathing: '16',
      spo2: '99',
      note: 'ZZFAKE Ổn định 2775',
      nurse: 'ZZFAKE ĐD Hai',
    },
  ],
  consent: {
    procedure: 'ZZFAKE Phẫu thuật nội soi 2775',
    risksExplained: 'ZZFAKE Đã giải thích rủi ro 2775',
    representative: 'ZZFAKE Người đại diện 2775',
    relationship: 'ZZFAKE Chồng',
    agreed: true,
  },
  costLines: [
    { group: 'Thuốc', code: 'ZZFAKE-T1', name: 'ZZFAKE Thuốc A', unit: 'Viên', quantity: 3, unitPrice: 33333 },
    { group: 'Dịch vụ', code: 'ZZFAKE-D1', name: 'ZZFAKE Dịch vụ B', unit: 'Lần', quantity: 2, unitPrice: 150000 },
  ],
  printedAt: '2026-12-26T05:00:00.000Z',
  printedBy: 'ZZFAKE Người in 2775 (000000)',
  fake: true,
};

describe('dot-2775 X-15 catalog đủ mẫu ưu tiên mục 6', () => {
  it('6 mẫu: 01/BV1, 15/BV1, 52/BV2, 37/BV2, 01/BV2, 01/KBCB', () => {
    expect(PRINT_FORM_CATALOG.map((f) => [f.id, f.code])).toEqual([
      ['bia-ho-so', '01/BV1'],
      ['phieu-kham', '15/BV1'],
      ['ban-tom-tat', '52/BV2'],
      ['phieu-cham-soc', '37/BV2'],
      ['giay-cam-ket', '01/BV2'],
      ['bang-ke-chi-phi', '01/KBCB'],
    ]);
  });

  it('mọi mẫu render đúng dữ liệu đầu vào tùy biến, không lẫn mẫu cứng', () => {
    for (const form of PRINT_FORM_CATALOG) {
      const html = renderPrintFormHtml(form.id, customPrint);
      expect(html).toContain('ZZFAKE BV Kiểm Chứng 2775');
      expect(html).toContain('ZZFAKE-BN-2775');
      expect(html).toContain('ZZFAKE Trần Thị Kiểm Chứng');
      expect(html).toContain('ZZFAKE Người in 2775 (000000)');
      expect(html).toContain(`MS: ${form.code}`);
      expect(html).not.toContain('ZZFAKE-BN-0001');
    }
  });

  it('phiếu chăm sóc 37/BV2: từng dòng theo dõi đúng thứ tự/giá trị', () => {
    const html = renderPrintFormHtml('phieu-cham-soc', customPrint);
    for (const v of ['120/80', '37,5', 'ZZFAKE Theo dõi sau mổ 2775', '118/76', 'ZZFAKE Ổn định 2775', 'ZZFAKE ĐD Hai']) {
      expect(html).toContain(v);
    }
    expect(html.indexOf('26/12/2026 08:00')).toBeLessThan(html.indexOf('26/12/2026 12:00'));
  });

  it('giấy cam kết 01/BV2: thủ thuật/đại diện/đồng ý đúng dữ liệu', () => {
    const html = renderPrintFormHtml('giay-cam-ket', customPrint);
    expect(html).toContain('ZZFAKE Phẫu thuật nội soi 2775');
    expect(html).toContain('ZZFAKE Đã giải thích rủi ro 2775');
    expect(html).toContain('ZZFAKE Người đại diện 2775');
    expect(html).toContain('Đồng ý');
    const refused = renderPrintFormHtml('giay-cam-ket', {
      ...customPrint,
      consent: { ...customPrint.consent, agreed: false },
    });
    expect(refused).toContain('Không đồng ý');
  });

  it('bảng kê 01/KBCB: thành tiền + tổng tính từ chi tiết, định dạng VN', () => {
    const html = renderPrintFormHtml('bang-ke-chi-phi', customPrint);
    // 3*33.333 = 99.999 ; 2*150.000 = 300.000 ; tổng 399.999
    expect(html).toContain('99.999');
    expect(html).toContain('300.000');
    expect(html).toContain('399.999');
    expect(html).toContain('ZZFAKE Thuốc A');
    expect(html).toContain('697/QĐ-BYT');
    expect(summarizeCostLines(customPrint.costLines!).total).toBe(399999);
    expect(formatVnd(399999)).toBe('399.999 đồng');
  });

  it('thiếu dữ liệu bắt buộc theo mẫu thì từ chối render', () => {
    expect(() =>
      renderPrintFormHtml('bia-ho-so', {
        ...customPrint,
        patient: { ...customPrint.patient, fullName: ' ' },
      }),
    ).toThrow(/họ và tên/i);
    expect(() =>
      renderPrintFormHtml('phieu-cham-soc', { ...customPrint, careObservations: [] }),
    ).toThrow(/theo dõi|chăm sóc/i);
    expect(() =>
      renderPrintFormHtml('giay-cam-ket', { ...customPrint, consent: {} }),
    ).toThrow(/cam kết|thủ thuật/i);
    expect(() =>
      renderPrintFormHtml('bang-ke-chi-phi', { ...customPrint, costLines: [] }),
    ).toThrow(/chi phí/i);
    expect(() =>
      renderPrintFormHtml('bang-ke-chi-phi', {
        ...customPrint,
        costLines: [{ name: 'ZZFAKE X', quantity: 0, unitPrice: 1000 }],
      }),
    ).toThrow(/chi phí|số lượng/i);
    expect(() =>
      renderPrintFormHtml('bang-ke-chi-phi', {
        ...customPrint,
        costLines: [{ name: 'ZZFAKE X', quantity: 1, unitPrice: Number.NaN }],
      }),
    ).toThrow(/chi phí|đơn giá/i);
  });

  it('mẫu ZZFAKE sẵn có render được cả 6 mẫu (route live dùng)', () => {
    for (const form of PRINT_FORM_CATALOG) {
      expect(renderPrintFormHtml(form.id, ZZFAKE_SAMPLE_PRINT_DATA)).toContain('ZZFAKE');
    }
  });
});

const customXml: BhytXmlInput = {
  ...ZZFAKE_SAMPLE_BHYT_INPUT,
  patient: {
    ...ZZFAKE_SAMPLE_BHYT_INPUT.patient,
    code: 'ZZFAKE-BN-2775',
    fullName: 'ZZFAKE Trần Thị Kiểm Chứng',
    dob: '19850302',
    gender: '2',
  },
  encounter: {
    ...ZZFAKE_SAMPLE_BHYT_INPUT.encounter,
    maLk: 'ZZFAKE-LK-2775',
    maBenh: 'K35.8',
    maBenhKhac: 'E11.9',
  },
  drugs: [{ ma: 'ZZFAKE-T1', ten: 'ZZFAKE Thuốc A', donViTinh: 'Viên', soLuong: 3, donGia: 333.33 }],
  services: [{ ma: 'ZZFAKE-D1', ten: 'ZZFAKE Dịch vụ B', donViTinh: 'Lần', soLuong: 2, donGia: 150000 }],
  canLamSang: [
    {
      maDichVu: 'ZZFAKE-CLS-01',
      tenDichVu: 'ZZFAKE Xét nghiệm mẫu 2775',
      ngayYl: '202612260900',
      ngayKq: '202612261000',
      ketQua: 'ZZFAKE Kết quả 2775',
      donViDo: 'ZZFAKE mg/dL',
    },
  ],
  dienBien: [
    { thoiGian: '202612260830', dienBien: 'ZZFAKE Diễn biến sáng 2775', nguoiThucHien: 'ZZFAKE BS Một' },
    { thoiGian: '202612261030', dienBien: 'ZZFAKE Diễn biến trưa 2775', nguoiThucHien: 'ZZFAKE BS Hai' },
  ],
};

describe('dot-2775 X-15 XML QĐ130 xuất đúng dữ liệu + XML4/XML5', () => {
  it('XML1-XML5, MA_LK xuyên bảng, MA_BENH_CHINH/KT, tổng làm tròn đúng', () => {
    const out = buildBhytGiamDinhXml(customXml);
    for (const loai of ['XML1', 'XML2', 'XML3', 'XML4', 'XML5']) {
      expect(out.xml).toContain(`<LOAIHOSO>${loai}</LOAIHOSO>`);
    }
    // MA_LK xuyên bảng: XML1/2/3/4 mỗi 1 + XML5 2 dòng diễn biến = 6
    expect(out.xml.split('<MA_LK>ZZFAKE-LK-2775</MA_LK>').length - 1).toBe(6);
    expect(out.xml).toContain('<MA_BENH_CHINH>K35.8</MA_BENH_CHINH>');
    expect(out.xml).toContain('<MA_BENH_KT>E11.9</MA_BENH_KT>');
    expect(out.xml).not.toContain('<MA_BENH>');
    expect(out.xml).toContain('ZZFAKE Xét nghiệm mẫu 2775');
    expect(out.xml).toContain('<KET_QUA>ZZFAKE Kết quả 2775</KET_QUA>');
    expect(out.xml).toContain('ZZFAKE Diễn biến sáng 2775');
    expect(out.xml.indexOf('Diễn biến sáng')).toBeLessThan(out.xml.indexOf('Diễn biến trưa'));
    // 3*333,33 = 999,99 ; dịch vụ 300.000 ; tổng 300.999,99
    expect(out.totals.thuoc).toBe(999.99);
    expect(out.totals.dichVu).toBe(300000);
    expect(out.totals.tongChi).toBe(300999.99);
    expect(out.xml).toContain('<T_TONGCHI>300999.99</T_TONGCHI>');
    expect(out.signed).toBe(false);
  });

  it('không có CLS/diễn biến thì không phát XML4/XML5 rỗng', () => {
    const out = buildBhytGiamDinhXml({
      ...customXml,
      canLamSang: undefined,
      dienBien: undefined,
    });
    expect(out.xml).not.toContain('<LOAIHOSO>XML4</LOAIHOSO>');
    expect(out.xml).not.toContain('<LOAIHOSO>XML5</LOAIHOSO>');
  });

  it('mẫu ZZFAKE sẵn có gồm XML4/XML5 (route tải live dùng)', () => {
    const out = buildBhytGiamDinhXml(ZZFAKE_SAMPLE_BHYT_INPUT);
    expect(out.xml).toContain('<LOAIHOSO>XML4</LOAIHOSO>');
    expect(out.xml).toContain('<LOAIHOSO>XML5</LOAIHOSO>');
  });

  it('validate chặt: ngày/giới tính/thẻ/vào-ra/tiền/mã bệnh sai thì chặn', () => {
    const bad = (patch: Partial<BhytXmlInput>) => () =>
      buildBhytGiamDinhXml({ ...customXml, ...patch });
    expect(bad({ patient: { ...customXml.patient, dob: '20260230' } })).toThrow(/NGAY_SINH|ngày sinh/i);
    expect(bad({ patient: { ...customXml.patient, gender: '3' as never } })).toThrow(/GIOI_TINH|giới tính/i);
    expect(
      bad({ patient: { ...customXml.patient, gtTheTu: '20261231', gtTheDen: '20260101' } }),
    ).toThrow(/GT_THE|giá trị thẻ/i);
    expect(
      bad({ encounter: { ...customXml.encounter, ngayRa: '202612260700' } }),
    ).toThrow(/NGAY_RA|ngày ra/i);
    expect(
      bad({ encounter: { ...customXml.encounter, maBenh: ' ' } }),
    ).toThrow(/MA_BENH|mã bệnh/i);
    expect(
      bad({ drugs: [{ ma: 'ZZFAKE-T', ten: 'ZZFAKE', soLuong: 1, donGia: Number.NaN }] }),
    ).toThrow(/chi phí|đơn giá/i);
    expect(
      bad({ canLamSang: [{ maDichVu: 'ZZFAKE-C', ngayYl: '202613010900' }] }),
    ).toThrow(/NGAY_YL|y lệnh/i);
  });
});

describe('dot-2775 X-15 route mẫu mới có auth', () => {
  const req = (url: string) =>
    ({ url, cookies: { get: () => undefined } }) as never;

  it('chưa đăng nhập -> 401 bảng kê; đã đăng nhập -> 200 đúng mẫu/tổng', async () => {
    const { GET: formGET } = await import('@/app/api/print/bieu-mau/route');
    const { GET: xmlGET } = await import('@/app/api/print/bhyt-xml-mau/route');
    mocks.getOrAdoptSession.mockResolvedValue(null);
    expect(
      (await formGET(req('http://127.0.0.1/api/print/bieu-mau?form=bang-ke-chi-phi'))).status,
    ).toBe(401);
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: { userCode: '000000', userName: 'ZZFAKE Người in' },
      sessionId: 's1',
      cookieHeader: null,
    });
    for (const form of ['phieu-cham-soc', 'giay-cam-ket', 'bang-ke-chi-phi']) {
      const res = await formGET(req(`http://127.0.0.1/api/print/bieu-mau?form=${form}`));
      expect(res.status).toBe(200);
      expect(await res.text()).toContain('ZZFAKE');
    }
    const xmlRes = await xmlGET(req('http://127.0.0.1/api/print/bhyt-xml-mau'));
    const xml = await xmlRes.text();
    expect(xml).toContain('<LOAIHOSO>XML4</LOAIHOSO>');
    expect(xml).toContain('<LOAIHOSO>XML5</LOAIHOSO>');
  });
});
