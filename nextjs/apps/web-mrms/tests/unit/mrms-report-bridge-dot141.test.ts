import { describe, expect, it } from 'vitest';
import { MRMS_REPORT_BRIDGES, findMrmsReportBridge } from '@/lib/mrms-report-bridge';

const EXPECTED: Record<string, string> = {
  '/bao-cao/khoa': '/danh-muc/khoa',
  '/bao-cao/noi-tru': '/danh-muc/khoa',
  '/bao-cao/noi-tru/chuyen-vien-khoa': '/danh-muc/khoa',
  '/bao-cao/noi-tru/thong-ke-nam-vien': '/danh-muc/khoa',
  '/bao-cao/phau-thuat': '/danh-muc/phi',
  '/bao-cao/dang-ky-phau-thuat': '/danh-muc/phi',
};

// 9 stub không có đích thật hợp lý — phải vắng mặt trong map (không bịa cầu nối).
const EXCLUDED = [
  '/bao-cao/bao-cao',
  '/bao-cao/bao-cao/trang-dau',
  '/bao-cao/bao-cao/in-trang-dau',
  '/bao-cao/benh-tat',
  '/bao-cao/tu-vong',
  '/bao-cao/lich-su-benh-nhan',
  '/bao-cao/noi-tru/tom-tat-benh-an',
  '/bao-cao/noi-tru/sap-xep',
  '/bao-cao/noi-tru/chuyen-vien-khu-vuc',
];

describe('dot-141 #151 — cầu nối báo cáo MRMS → trang dữ liệu thật', () => {
  it('đúng 6 route cầu nối, đích là danh mục khoa/phí thật (dot-118)', () => {
    expect(Object.keys(MRMS_REPORT_BRIDGES).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const [route, href] of Object.entries(EXPECTED)) {
      const bridge = findMrmsReportBridge(route);
      expect(bridge?.targets).toHaveLength(1);
      expect(bridge?.targets[0].href).toBe(href);
      expect(bridge?.targets[0].source).toContain('chỉ đọc');
    }
  });

  it('không link tới trang chặn benh-tat/tu-vong hay 9 stub bị loại', () => {
    for (const route of EXCLUDED) {
      expect(findMrmsReportBridge(route)).toBeUndefined();
    }
    const hrefs = Object.values(MRMS_REPORT_BRIDGES).flatMap((b) => b.targets.map((t) => t.href));
    expect(hrefs).not.toContain('/bao-cao/benh-tat');
    expect(hrefs).not.toContain('/bao-cao/tu-vong');
  });

  it('giới hạn trung thực: mọi note nói chưa phải báo cáo gốc', () => {
    for (const bridge of Object.values(MRMS_REPORT_BRIDGES)) {
      expect(bridge.note).toContain('chưa kết nối được');
      expect(bridge.note).toContain('chưa phải');
    }
  });

  it('không chứa token/secret trong hằng số cầu nối', () => {
    const text = JSON.stringify(MRMS_REPORT_BRIDGES);
    expect(text).not.toContain('eyJ');
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
