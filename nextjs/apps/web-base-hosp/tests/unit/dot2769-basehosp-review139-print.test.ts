import { describe, expect, it, vi } from 'vitest';
import {
  PRINT_FORM_CATALOG,
  ZZFAKE_SAMPLE_PRINT_DATA,
  formatPrintTime,
  renderPrintFormHtml,
} from '@/lib/print-forms';
import {
  ZZFAKE_SAMPLE_BHYT_INPUT,
  buildBhytGiamDinhXml,
} from '@/lib/bhyt-xml';

/**
 * dot-2769 (review139 slice6) — PRINT X-15 bước 1 theo
 * docs/decisions-vn-group34.md mục 6 (senior tự approve,
 * Planning -> Review -> Development -> Testing -> Review ->
 * Publishing; nghiên cứu mẫu tương tự: TT 32/2023/TT-BYT Phụ lục
 * XXVIII mã BV1/BV2, XML giám định BHYT QĐ 130/QĐ-BYT sửa đổi
 * 4750/3176 gồm XML1 tổng hợp + XML2 thuốc + XML3 DVKT/VTYT):
 * (a) render HTML in/PDF-ready 3 biểu mẫu ưu tiên bìa hồ sơ
 * 01/BV1, phiếu khám 15/BV1, bản tóm tắt 52/BV2 — có tên cơ sở,
 * mã người bệnh, thời gian in, người in, dữ liệu ZZFAKE mẫu;
 * (b) xuất XML giám định BHYT mẫu ZZFAKE CHƯA ký số thật, cert
 * fake đánh dấu rõ, không trình bày là hồ sơ gửi cổng được.
 * Residual: phiếu theo dõi/chăm sóc 37/BV2 + giấy cam kết, bảng
 * kê chi phí, XML4/XML5+ và ký số tổ chức thật, nối dữ liệu hồ
 * sơ thật từ API — bước sau, X-15 chưa promote ở slice này.
 */
const mocks = vi.hoisted(() => ({ getOrAdoptSession: vi.fn() }));
vi.mock('@/lib/session-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/session-adopt')>();
  return { ...actual, getOrAdoptSession: mocks.getOrAdoptSession };
});

describe('dot-2769 X-15 biểu mẫu in TT32/2023', () => {
  it('catalog mẫu ưu tiên (dot-2775 mở rộng 6 mẫu, khóa ở test r140)', () => {
    expect(PRINT_FORM_CATALOG.map((f) => [f.id, f.code])).toEqual([
      ['bia-ho-so', '01/BV1'],
      ['phieu-kham', '15/BV1'],
      ['ban-tom-tat', '52/BV2'],
      ['phieu-cham-soc', '37/BV2'],
      ['giay-cam-ket', '01/BV2'],
      ['bang-ke-chi-phi', '01/KBCB'],
    ]);
  });

  it.each(PRINT_FORM_CATALOG.map((f) => f.id))(
    'render %s: cơ sở/mã NB/thời gian in/người in/MS/@page A4/ZZFAKE',
    (id) => {
      const html = renderPrintFormHtml(id, ZZFAKE_SAMPLE_PRINT_DATA);
      expect(html).toContain('<!doctype html>');
      expect(html).toContain('@page');
      expect(html).toContain('size: A4');
      expect(html).toContain(ZZFAKE_SAMPLE_PRINT_DATA.facility.name);
      expect(html).toContain(ZZFAKE_SAMPLE_PRINT_DATA.patient.code);
      expect(html).toContain(ZZFAKE_SAMPLE_PRINT_DATA.printedBy);
      expect(html).toContain(
        formatPrintTime(ZZFAKE_SAMPLE_PRINT_DATA.printedAt),
      );
      expect(html).toContain('ZZFAKE');
      expect(html).toContain('KHÔNG DÙNG CHO HỒ SƠ THẬT');
      const form = PRINT_FORM_CATALOG.find((f) => f.id === id)!;
      expect(html).toContain(`MS: ${form.code}`);
      expect(html).toMatch(/32\/2023\/TT-BYT|697\/QĐ-BYT/);
    },
  );

  it('escape HTML dữ liệu người bệnh (không chèn script)', () => {
    const html = renderPrintFormHtml('phieu-kham', {
      ...ZZFAKE_SAMPLE_PRINT_DATA,
      patient: {
        ...ZZFAKE_SAMPLE_PRINT_DATA.patient,
        fullName: '<script>alert(1)</script>',
      },
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('thiếu tên cơ sở/mã người bệnh/người in thì từ chối render', () => {
    expect(() =>
      renderPrintFormHtml('bia-ho-so', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        facility: { name: '  ' },
      }),
    ).toThrow(/cơ sở/);
    expect(() =>
      renderPrintFormHtml('bia-ho-so', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        patient: { ...ZZFAKE_SAMPLE_PRINT_DATA.patient, code: '' },
      }),
    ).toThrow(/mã người bệnh/);
    expect(() =>
      renderPrintFormHtml('bia-ho-so', {
        ...ZZFAKE_SAMPLE_PRINT_DATA,
        printedBy: '',
      }),
    ).toThrow(/người in/);
  });

  it('dữ liệu ZZFAKE tắt cờ fake vẫn có banner (dot-2785 siết)', () => {
    // dot-2785: truoc day assert nay ky vong mat banner khi
    // fake:false du du lieu ZZFAKE — trinh bay fake nhu that,
    // trai decisions muc 7; nay banner theo dau ZZFAKE.
    const html = renderPrintFormHtml('ban-tom-tat', {
      ...ZZFAKE_SAMPLE_PRINT_DATA,
      fake: false,
    });
    expect(html).toContain('KHÔNG DÙNG CHO HỒ SƠ THẬT');
  });
});

describe('dot-2769 X-15 XML giám định BHYT QĐ130 mẫu ZZFAKE', () => {
  it('XML1/XML2/XML3, tổng tiền khớp chi tiết, chưa ký số thật', () => {
    const out = buildBhytGiamDinhXml(ZZFAKE_SAMPLE_BHYT_INPUT);
    expect(out.signed).toBe(false);
    expect(out.certMark).toContain('ZZFAKE');
    expect(out.xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(out.xml).toContain('<GIAMDINHHS>');
    for (const loai of ['XML1', 'XML2', 'XML3']) {
      expect(out.xml).toContain(`<LOAIHOSO>${loai}</LOAIHOSO>`);
    }
    expect(out.xml).toContain('<MA_LK>ZZFAKE-LK-0001</MA_LK>');
    expect(out.xml).toContain('ZZFAKE-CHUA-KY-SO-THAT');
    expect(out.xml).toContain('130/QĐ-BYT');
    const drugTotal = ZZFAKE_SAMPLE_BHYT_INPUT.drugs.reduce(
      (s, d) => s + d.soLuong * d.donGia,
      0,
    );
    const svcTotal = ZZFAKE_SAMPLE_BHYT_INPUT.services.reduce(
      (s, d) => s + d.soLuong * d.donGia,
      0,
    );
    expect(out.totals.thuoc).toBe(drugTotal);
    expect(out.totals.dichVu).toBe(svcTotal);
    expect(out.totals.tongChi).toBe(drugTotal + svcTotal);
    expect(out.xml).toContain(`<T_TONGCHI>${drugTotal + svcTotal}</T_TONGCHI>`);
  });

  it('cert fake không được gắn dữ liệu không có dấu ZZFAKE', () => {
    expect(() =>
      buildBhytGiamDinhXml({
        ...ZZFAKE_SAMPLE_BHYT_INPUT,
        encounter: {
          ...ZZFAKE_SAMPLE_BHYT_INPUT.encounter,
          maLk: 'LK-THAT-001',
        },
        patient: { ...ZZFAKE_SAMPLE_BHYT_INPUT.patient, code: 'BN001' },
      }),
    ).toThrow(/ZZFAKE/);
  });

  it('escape XML và chặn phá CDATA', () => {
    const out = buildBhytGiamDinhXml({
      ...ZZFAKE_SAMPLE_BHYT_INPUT,
      patient: {
        ...ZZFAKE_SAMPLE_BHYT_INPUT.patient,
        fullName: 'A & B ]]> <x>',
      },
    });
    expect(out.xml).not.toContain(']]> <x>');
    expect(out.xml).toContain('A &amp; B');
  });
});

describe('dot-2769 X-15 route in/tải mẫu có auth', () => {
  it('chưa đăng nhập -> 401 cả biểu mẫu lẫn XML', async () => {
    mocks.getOrAdoptSession.mockResolvedValue(null);
    const { GET: formGET } = await import('@/app/api/print/bieu-mau/route');
    const { GET: xmlGET } = await import('@/app/api/print/bhyt-xml-mau/route');
    const req = (url: string) =>
      ({ url, cookies: { get: () => undefined } }) as never;
    expect(
      (await formGET(req('http://127.0.0.1/api/print/bieu-mau?form=phieu-kham')))
        .status,
    ).toBe(401);
    expect(
      (await xmlGET(req('http://127.0.0.1/api/print/bhyt-xml-mau'))).status,
    ).toBe(401);
  });

  it('đã đăng nhập -> HTML in + XML tải xuống, form lạ -> 400', async () => {
    mocks.getOrAdoptSession.mockResolvedValue({
      operator: { userCode: '000000', userName: 'ZZFAKE Người in' },
      sessionId: 's1',
      cookieHeader: null,
    });
    const { GET: formGET } = await import('@/app/api/print/bieu-mau/route');
    const { GET: xmlGET } = await import('@/app/api/print/bhyt-xml-mau/route');
    const req = (url: string) =>
      ({ url, cookies: { get: () => undefined } }) as never;
    const formRes = await formGET(
      req('http://127.0.0.1/api/print/bieu-mau?form=ban-tom-tat'),
    );
    expect(formRes.status).toBe(200);
    expect(formRes.headers.get('content-type')).toContain('text/html');
    const formBody = await formRes.text();
    expect(formBody).toContain('MS: 52/BV2');
    expect(formBody).toContain('000000');
    expect(
      (await formGET(req('http://127.0.0.1/api/print/bieu-mau?form=la'))).status,
    ).toBe(400);
    const xmlRes = await xmlGET(req('http://127.0.0.1/api/print/bhyt-xml-mau'));
    expect(xmlRes.status).toBe(200);
    expect(xmlRes.headers.get('content-disposition')).toContain('ZZFAKE');
    expect(await xmlRes.text()).toContain('ZZFAKE-CHUA-KY-SO-THAT');
  });
});
