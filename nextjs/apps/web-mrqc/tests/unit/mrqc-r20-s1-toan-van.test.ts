import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  recordContentErrorMessage,
  recordMetaDateText,
  recordMetaText,
  sanitizeRecordHtml,
} from '@/lib/emr-record-content';
import { isEmptyRecordHtml } from '@/lib/ho-so-xem-truoc';

/**
 * Vòng 20 S1 — rà lại đường toàn văn hồ sơ (mục 5) sau vòng 18/19.
 * Defect thật còn lại:
 * - sanitizeRecordHtml chỉ gỡ on* khi có khoảng trắng trước và
 *   href/src javascript: dạng thô: `<svg/onload=...>`,
 *   `<img src="x"onerror=...>` (trình duyệt vẫn parse thuộc tính),
 *   href mã hóa entity (`&#106;avascript:`, `java&#9;script:` —
 *   trình duyệt giải mã trước khi phân giải URL), vbscript:,
 *   data:text/html, formaction/xlink:href, ký tự điều khiển đầu
 *   scheme đều lọt vào dangerouslySetInnerHTML.
 * - EMR tắt/lỗi HTTP/thiếu cấu hình: route đưa nguyên message
 *   "HTTP 503" / "Internal Server Error" / tên biến env ra giao
 *   diện thay vì thông báo tiếng Việt rõ.
 * - Meta rỗng chuỗi '' hiện ô trống thay vì fallback/'—'; blrq ISO
 *   thô có chữ T. HTML chỉ có &nbsp;/<br> hiện hộp trắng giả rỗng;
 *   câu "tệp văn bản rỗng" khẳng định sai khi nội dung bị làm sạch.
 * - Trang xem-trước: blid/zyh toàn khoảng trắng vẫn mở toàn văn
 *   rồi lỗi 400 thay vì hướng dẫn chọn văn bản.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('r20-s1: sanitize toàn văn chặn thuộc tính sự kiện mọi dấu phân cách', () => {
  it('gỡ on* sau dấu / và ngay sau dấu nháy đóng thuộc tính trước', () => {
    const dirty =
      '<svg/onload=alert(1)></svg>' +
      '<img src="x"onerror="alert(2)">' +
      "<details/open/ontoggle=alert(3)><summary>x</summary></details>" +
      '<p>Hồ sơ bệnh án</p>';
    const clean = sanitizeRecordHtml(dirty);
    expect(clean).toContain('Hồ sơ bệnh án');
    expect(clean.toLowerCase()).not.toContain('onload');
    expect(clean.toLowerCase()).not.toContain('onerror');
    expect(clean.toLowerCase()).not.toContain('ontoggle');
  });

  it('gỡ animate/set/noscript/template nhưng giữ nội dung hiển thị', () => {
    const dirty =
      '<svg><animate onbegin=alert(1) attributeName="href" values="javascript:alert(1)"/></svg>' +
      '<noscript><p>Nội dung trong noscript</p></noscript>' +
      '<template><p>Nội dung trong template</p></template>';
    const clean = sanitizeRecordHtml(dirty);
    expect(clean).toContain('Nội dung trong noscript');
    expect(clean).toContain('Nội dung trong template');
    expect(clean.toLowerCase()).not.toContain('<animate');
    expect(clean.toLowerCase()).not.toContain('onbegin');
    expect(clean.toLowerCase()).not.toContain('<noscript');
    expect(clean.toLowerCase()).not.toContain('<template');
    expect(clean.toLowerCase()).not.toContain('javascript:');
  });
});

describe('r20-s1: sanitize toàn văn chặn scheme nguy hiểm mọi cách mã hóa', () => {
  it('gỡ href entity/ký tự điều khiển/vbscript/data:text/html/formaction/xlink:href', () => {
    const dirty =
      '<a href="&#106;avascript:alert(1)">một</a>' +
      '<a href="java&#9;script:alert(2)">hai</a>' +
      '<a href=&#x6a;avascript:alert(3)>ba</a>' +
      '<a href="\u0001javascript:alert(4)">bốn</a>' +
      '<a href="vbscript:msgbox(5)">năm</a>' +
      '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">sáu</a>' +
      '<button formaction="javascript:alert(6)">bảy</button>' +
      '<svg><a xlink:href="javascript:alert(7)"><text>tám</text></a></svg>' +
      '<a href="https://example.com/ho-so" ping="https://evil.example/track">chín</a>';
    const clean = sanitizeRecordHtml(dirty);
    const lower = clean.toLowerCase();
    expect(lower).not.toContain('javascript');
    expect(lower).not.toContain('&#106;');
    expect(lower).not.toContain('vbscript');
    expect(lower).not.toContain('data:text/html');
    expect(lower).not.toContain('formaction');
    expect(lower).not.toContain('xlink:href');
    expect(lower).not.toContain('ping=');
    // Liên kết https thật trong văn bản vẫn giữ để bấm được.
    expect(clean).toContain('href="https://example.com/ho-so"');
  });

  it('giữ nội dung trình bày thật: bảng, ảnh nhúng, style inline lành tính', () => {
    const legit =
      '<p style="color:#003087">Hồ sơ bệnh án</p>' +
      '<table><tr><td>Ô dữ liệu</td></tr></table>' +
      '<img src="data:image/png;base64,iVBORw0KGgo=" alt="Chữ ký">';
    const clean = sanitizeRecordHtml(legit);
    expect(clean).toContain('Hồ sơ bệnh án');
    expect(clean).toContain('<table>');
    expect(clean).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(clean).toContain('style="color:#003087"');
  });

  it('gỡ style chứa expression/javascript nhưng không gỡ style thường', () => {
    const dirty =
      '<p style="width:expression(alert(1))">một</p>' +
      '<p style="background:url(javascript:alert(2))">hai</p>' +
      '<p style="font-weight:bold">ba</p>';
    const clean = sanitizeRecordHtml(dirty);
    expect(clean.toLowerCase()).not.toContain('expression(');
    expect(clean.toLowerCase()).not.toContain('javascript:');
    expect(clean).toContain('style="font-weight:bold"');
  });
});

describe('r20-s1: lỗi EMR tắt/lỗi hạ tầng thành thông báo tiếng Việt rõ', () => {
  const withCode = (message: string, code: string) =>
    Object.assign(new Error(message), { code });

  it('mạng/timeout/HTTP 5xx/thiếu cấu hình không lộ message kỹ thuật', () => {
    const network = recordContentErrorMessage(withCode('fetch failed', 'NETWORK'));
    expect(network).toContain('bệnh án điện tử');
    expect(network).toContain('thử lại');
    expect(network).not.toContain('fetch');

    const http = recordContentErrorMessage(withCode('HTTP 503', 'HTTP_503'));
    expect(http).toContain('bệnh án điện tử');
    expect(http).not.toContain('HTTP');

    const english = recordContentErrorMessage(new Error('Internal Server Error'));
    expect(english).not.toContain('Internal');
    expect(english).toContain('Không tải được toàn văn hồ sơ');

    const config = recordContentErrorMessage(
      new Error('Thiếu cấu hình SVC_NEXTJS_PASSWORD (mật khẩu tài khoản dịch vụ BFF)'),
    );
    expect(config).not.toContain('SVC_NEXTJS');
    expect(config).toContain('quản trị');

    const token = recordContentErrorMessage(new Error('Token không hợp lệ hoặc đã hết hạn'));
    expect(token).not.toContain('Token');
    expect(token).toContain('bệnh án điện tử');
  });

  it('lỗi nghiệp vụ tiếng Việt của backend giữ nguyên; lỗi lạ dùng dự phòng', () => {
    expect(recordContentErrorMessage(new Error('Không tìm thấy tệp bệnh án.'))).toBe(
      'Không tìm thấy tệp bệnh án.',
    );
    expect(recordContentErrorMessage(new Error('Phiên đăng nhập thiếu mã tổ chức'))).toBe(
      'Phiên đăng nhập thiếu mã tổ chức',
    );
    expect(recordContentErrorMessage(null)).toContain('Không tải được toàn văn hồ sơ');
    expect(recordContentErrorMessage(new Error(''))).toContain('Không tải được toàn văn hồ sơ');
  });
});

describe('r20-s1: meta toàn văn không hiện ô trống giả, ngày lập dễ đọc', () => {
  it('chuỗi rỗng/toàn khoảng trắng/không phải chuỗi thành null để fallback', () => {
    expect(recordMetaText('  Nguyễn Văn A ')).toBe('Nguyễn Văn A');
    expect(recordMetaText('')).toBeNull();
    expect(recordMetaText('   ')).toBeNull();
    expect(recordMetaText(null)).toBeNull();
    expect(recordMetaText(123)).toBeNull();
  });

  it('blrq ISO thành dd/MM/yyyy HH:mm, giá trị gốc khác giữ nguyên', () => {
    expect(recordMetaDateText('2026-12-01T08:30:05')).toBe('01/12/2026 08:30');
    expect(recordMetaDateText('2026-12-01')).toBe('01/12/2026');
    expect(recordMetaDateText('')).toBeNull();
    expect(recordMetaDateText('không rõ')).toBe('không rõ');
  });
});

describe('r20-s1: văn bản chỉ có khoảng trắng không hiện hộp trắng giả', () => {
  it('rỗng thật/&nbsp;/<br> là rỗng; có chữ/bảng/ảnh là có nội dung', () => {
    expect(isEmptyRecordHtml('')).toBe(true);
    expect(isEmptyRecordHtml('   ')).toBe(true);
    expect(isEmptyRecordHtml('<p>&nbsp;</p>')).toBe(true);
    expect(isEmptyRecordHtml('<div><br></div>')).toBe(true);
    expect(isEmptyRecordHtml('<p>Hồ sơ</p>')).toBe(false);
    expect(isEmptyRecordHtml('<table><tr><td></td></tr></table>')).toBe(false);
    expect(isEmptyRecordHtml('<img src="data:image/png;base64,x">')).toBe(false);
  });

  it('component dùng kiểm tra rỗng và wording trung tính; trang trim tham số', () => {
    const comp = read('components/ToanVanHoSo.tsx');
    expect(comp).toContain('isEmptyRecordHtml(data.html)');
    expect(comp).not.toContain('tệp văn bản rỗng');
    expect(comp).toContain('không có nội dung hiển thị được');
    const page = read('app/ho-so/xem-truoc/page.tsx');
    expect(page).toContain("const blid = (sp.blid ?? '').trim()");
    expect(page).toContain("const zyh = (sp.zyh ?? '').trim()");
    const route = read('app/api/qc/toan-van-ho-so/route.ts');
    expect(route).toContain('recordContentErrorMessage(e)');
    expect(route).toContain('recordMetaText(meta.blmc)');
    expect(route).toContain('Phiên đăng nhập thiếu mã người dùng');
  });
});
