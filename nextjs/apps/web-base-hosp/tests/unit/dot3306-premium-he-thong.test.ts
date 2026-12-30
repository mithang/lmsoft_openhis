import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3306 premium Hệ thống + Từ điển (web-base-hosp): hero đồng bộ
 * trang chủ/thông báo cho 7 trang còn tiêu đề phẳng, thẻ/bảng/form/
 * trạng thái premium trong ConsultClient + ReportClient. Chỉ trình
 * bày: chữ hiển thị gốc, id, data-testid, aria và nghiệp vụ giữ
 * nguyên; tiếng Việt có dấu.
 */
const appRoot = join(__dirname, '..', '..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const PAGES: Array<{ rel: string; title: string; eyebrow: string }> = [
  { rel: 'src/app/he-thong/cau-hinh-toan-cuc/page.tsx', title: 'Cấu hình toàn cục', eyebrow: 'Hệ thống · Base HOSP' },
  { rel: 'src/app/he-thong/dang-ky-truy-cap/page.tsx', title: 'Đăng ký truy cập', eyebrow: 'Hệ thống · Base HOSP' },
  { rel: 'src/app/he-thong/thu-vien-chung/page.tsx', title: 'Thư viện dùng chung', eyebrow: 'Hệ thống · Base HOSP' },
  { rel: 'src/app/he-thong/tu-van/page.tsx', title: 'Hội chẩn / Tư vấn', eyebrow: 'Hệ thống · Base HOSP' },
  { rel: 'src/app/he-thong/bao-cao/page.tsx', title: 'Quản lý báo cáo', eyebrow: 'Hệ thống · Base HOSP' },
  { rel: 'src/app/tu-dien/page.tsx', title: 'Quản lý từ điển', eyebrow: 'Từ điển · Base HOSP' },
  { rel: 'src/app/tu-dien/loai-tu-dien/page.tsx', title: 'Loại từ điển', eyebrow: 'Từ điển · Base HOSP' },
];

describe('dot-3306 premium hero Hệ thống + Từ điển', () => {
  for (const page of PAGES) {
    it(`${page.rel}: đầu trắng full ngang, h1 nguyên văn, tài khoản`, () => {
      const src = readApp(page.rel);
      expect(src).toContain('<header className="');
      expect(src).toContain('w-full');
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).not.toContain('bg-gradient');
      expect(src).toContain(page.eyebrow);
      expect(src).toContain('font-extrabold leading-tight tracking-tight text-[#003087]');
      expect(src).toContain(page.title);
      expect(src).toContain('Tài khoản hiện tại:');
      // Tiêu đề phẳng cũ đã bỏ, không còn h1 text-2xl.
      expect(src).not.toContain('<h1 className="text-2xl font-bold text-slate-900">');
      // Metadata title giữ nguyên hậu tố portal.
      expect(src).toContain(`title: '${page.title} | Base HOSP'`);
    });
  }

  it('giữ nguyên văn cảnh báo/ghi chú gốc', () => {
    expect(readApp('src/app/he-thong/thu-vien-chung/page.tsx')).toContain(
      'Thêm mới/Sửa tại đây ghi thẳng vào thư viện chung dùng cho mọi cơ sở — cân nhắc trước khi lưu;',
    );
    expect(readApp('src/app/he-thong/bao-cao/page.tsx')).toContain('cấu hình ReportUrl');
    expect(readApp('src/app/he-thong/bao-cao/page.tsx')).toContain('không nút giả');
    expect(readApp('src/app/tu-dien/page.tsx')).toContain('XT_YP_TSSX');
    expect(readApp('src/app/tu-dien/loai-tu-dien/page.tsx')).toContain('OrganizeType, DoctorTitle');
  });

  it('báo cáo: thẻ in ấn biểu mẫu premium, liên kết giữ nguyên', () => {
    const src = readApp('src/app/he-thong/bao-cao/page.tsx');
    expect(src).toContain('rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#C7DFEE] hover:shadow-md');
    expect(src).toContain('href={`/api/print/bieu-mau?form=${form.id}`}');
    expect(src).toContain('href="/api/print/bhyt-xml-mau"');
    expect(src).toContain('Mở bản in mẫu');
    expect(src).toContain('Tải XML mẫu');
  });
});

describe('dot-3306 premium ConsultClient', () => {
  const src = readApp('src/app/he-thong/tu-van/ConsultClient.tsx');

  it('thẻ mục his-surface vạch teal, tiêu đề có vạch nhấn', () => {
    expect(src.match(/his-surface border-t-4 border-t-\[#003087\]/g)).toHaveLength(2);
    expect(src.match(/his-surface mt-4 border-t-4 border-t-\[#003087\]/g)).toHaveLength(2);
    expect(src).not.toContain('rounded-md border border-slate-200 bg-white p-4');
  });

  it('trạng thái his-state, đếm dạng pill, bảng khung bo góc', () => {
    expect(src).toContain('his-state mt-3 text-sm font-medium text-[#00215C]');
    expect(src.match(/his-state his-state-error mt-3/g)).toHaveLength(5);
    expect(src.match(/his-state his-state-empty mt-3/g)).toHaveLength(8);
    for (const id of ['consult-dept-count', 'consult-room-count', 'consult-expert-count']) {
      expect(src).toContain(`rounded-full bg-[#F4F9FC] px-3 py-1 text-sm font-medium text-[#00215C] ring-1 ring-[#C7DFEE]" data-testid="${id}"`);
    }
    expect(src.match(/overflow-auto rounded-md border border-slate-200 shadow-sm/g)).toHaveLength(2);
  });

  it('badge hiệu lực + thẻ chọn chuyên gia, chữ giữ nguyên', () => {
    expect(src).toContain("room.zt === '1' ? 'Hiệu lực' : 'Không hiệu lực'");
    expect(src).toContain('rounded-full bg-[#F4F9FC] px-2.5 py-1 text-xs font-bold text-[#003087]');
    expect(src).toContain('hover:border-[#9CC6DE] hover:bg-[#F4F9FC]');
    expect(src).toContain('Đang tải danh sách khoa…');
    expect(src).toContain('Khoa này chưa có phòng khám.');
  });

  it('nút chính phẳng một xanh, ghost trắng viền xám', () => {
    expect(src).toContain("'inline-flex min-h-[44px] items-center rounded-md bg-[#003087] hover:bg-[#00215C]");
    expect(src).toContain("'inline-flex min-h-[44px] items-center rounded-md border");
    expect(src).not.toContain('bg-gradient');
  });
});

describe('dot-3306 premium ReportClient', () => {
  const src = readApp('src/app/he-thong/bao-cao/ReportClient.tsx');

  it('form lọc + panel thẻ his-surface, cây báo cáo thẻ bo góc', () => {
    expect(src).toContain('his-surface flex w-full flex-wrap items-end gap-3 border-t-4 border-t-[#003087]');
    expect(src).toContain('his-surface border-t-4 border-t-[#003087]');
    expect(src).toContain('divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm');
    expect(src).not.toContain('rounded-md border border-slate-200 bg-white p-4');
  });

  it('trạng thái his-state, đếm pill, badge [Dừng] nguyên văn', () => {
    expect(src).toContain('his-state text-sm font-medium text-[#00215C]');
    expect(src.match(/his-state his-state-error/g)).toHaveLength(3);
    expect(src.match(/his-state his-state-empty/g)).toHaveLength(4);
    expect(src).toContain('data-testid="report-count"');
    expect(src).toContain('>[Dừng]</span>');
    expect(src).toContain('Đang tải cây báo cáo…');
    expect(src).toContain('Không có báo cáo nào khớp điều kiện lọc.');
  });

  it('nút chính phẳng một xanh, không gradient', () => {
    expect(src).toContain("'inline-flex min-h-[44px] items-center rounded-md bg-[#003087] hover:bg-[#00215C]");
    expect(src).not.toContain('bg-gradient');
    expect(src).toContain('hover:border-red-400 hover:bg-red-50');
  });
});
