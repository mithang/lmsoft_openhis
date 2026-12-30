import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3321 premium đợt 5 Hệ thống/Từ điển/Thông báo/Sản phẩm/Phục
 * hồi (web-base-hosp): dải chỉ số thật có biểu tượng, đầu mục
 * premium, trạng thái trống/lỗi/đang tải có biểu tượng, bảng
 * gradient/zebra/hover, thẻ kính phạm vi + thẻ hướng dẫn cho sáu
 * màn sản phẩm/phục hồi, tóm tắt trực quan form gửi thông báo.
 * Chỉ trình bày: id/data-testid/aria/API/nghiệp vụ giữ nguyên,
 * chưa tải xong hiện dấu gạch, không bịa số, tiếng Việt có dấu.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-3321 khối premium dùng chung trong phạm vi', () => {
  const src = read('src/components/premium-he-thong.tsx');
  it('chỉ số thật, đầu mục và biểu tượng trạng thái', () => {
    expect(src).toContain('export function PremiumKpiStrip');
    expect(src).toContain('export function PremiumSectionHead');
    expect(src).toContain('export function PremiumStateIcon');
    expect(src).toContain('tabular-nums');
    expect(src).toContain('absolute inset-x-0 top-0 h-1 bg-[#003087]');
    expect(src).not.toContain('bg-gradient');
    expect(src).toContain("variant === 'loading' ? 'motion-safe:animate-spin' : ''");
    // Không gọi API, không giữ trạng thái nghiệp vụ.
    expect(src).not.toContain('fetch(');
    expect(src).not.toContain('useState');
  });
});

describe('dot-3321 thông báo', () => {
  it('hộp tin: chỉ số thật, đầu mục, bảng premium, trạng thái biểu tượng', () => {
    const src = read('src/components/NoticeCenter.tsx');
    expect(src).toContain('ariaLabel="Chỉ số thông báo đang hiển thị"');
    expect(src).toContain("value: !loading && !error && res ? groups.length : '—'");
    expect(src).toContain('value: !loading && !error && res ? res.inboxCount : \'—\'');
    expect(src).toContain('title="Nhóm thông báo"');
    expect(src).toContain('title="Hộp tin"');
    expect(src).toContain('<thead className="bg-[#003087] text-white">');
    expect(src).not.toContain('bg-gradient');
    expect(src).toContain('even:bg-[#F4F9FC]/40 hover:bg-[#F4F9FC]');
    expect(src).toContain('<PremiumStateIcon variant="loading" />');
    expect(src).toContain('<PremiumStateIcon variant="error" />');
    expect(src).toContain('<PremiumStateIcon variant="empty" />');
    for (const id of [
      'thong-bao-count',
      'thong-bao-loading',
      'thong-bao-error',
      'thong-bao-groups',
      'thong-bao-inbox',
      'thong-bao-groups-empty',
      'thong-bao-inbox-empty',
    ]) {
      expect(src).toContain(`data-testid="${id}"`);
    }
  });

  it('thời gian thực: chỉ số phiên thật và trạng thái kênh', () => {
    const src = read('src/components/NoticeRealtime.tsx');
    expect(src).toContain('ariaLabel="Chỉ số thông báo thời gian thực trong phiên"');
    expect(src).toContain('value: rows.length');
    expect(src).toContain("'Đã kết nối'");
    expect(src).toContain('data-testid="thong-bao-realtime-status"');
    expect(src).toContain('data-testid="thong-bao-realtime-empty"');
  });

  it('form gửi: tóm tắt đếm thật theo mục, nút có biểu tượng', () => {
    const src = read('src/components/NoticeSendForm.tsx');
    expect(src).toContain("label: 'Người nhận'");
    expect(src).toContain("label: 'Ký tự còn lại'");
    expect(src).toContain('value: 8000 - message.length');
    expect(src).toContain("name={busy ? 'refresh' : 'send'}");
    expect(src).toContain('id="notice-recipients"');
    expect(src).toContain('id="notice-message"');
    expect(src).toContain('id="notice-send-btn"');
  });
});

describe('dot-3321 từ điển và thư viện chung', () => {
  it('tra cứu từ điển: thanh tìm kính, chỉ số thật, bảng premium', () => {
    const src = read('src/components/SysDictionary.tsx');
    expect(src).toContain('ariaLabel="Chỉ số từ điển đang hiển thị"');
    expect(src).toContain('res.typeCount');
    expect(src).toContain('res.itemCount');
    expect(src).toContain('{row.itemCount} mục');
    expect(src).toContain('<tr className="text-white bg-[#003087]">');
    expect(src).not.toContain('bg-gradient');
    for (const id of [
      'tu-dien-keyword',
      'tu-dien-search',
      'tu-dien-back',
      'tu-dien-total',
      'tu-dien-table',
      'tu-dien-empty',
      'tu-dien-prev',
      'tu-dien-next',
    ]) {
      expect(src).toContain(id);
    }
  });

  it('cây loại từ điển: đầu mục, chỉ số thật, dòng chọn gradient', () => {
    const src = read('src/components/ItemsDataByType.tsx');
    expect(src).toContain('ariaLabel="Chỉ số cây loại từ điển"');
    expect(src).toContain('value: !loading && !error ? nodes.length : \'—\'');
    expect(src).toContain("'bg-[#003087] font-semibold text-white");
    expect(src).not.toContain('bg-gradient');
    expect(src).toContain('id="items-type-panel"');
    expect(src).toContain('role="tree"');
    expect(src).toContain('role="treeitem"');
  });

  it('thư viện chung: thẻ hướng dẫn đồng bộ và tab kính có biểu tượng', () => {
    const src = read('src/components/CommonLibraryTabs.tsx');
    expect(src).toContain('aria-label="Cách dùng thư viện dùng chung"');
    expect(src).toContain('Mục đã đồng bộ');
    expect(src).toContain('TAB_ICONS');
    expect(src).toContain('role="tablist"');
    expect(src).toContain('data-testid={`common-library-tab-${t.key}`}');
  });
});

describe('dot-3321 sản phẩm và phục hồi', () => {
  const PAGES: Array<[string, string, string]> = [
    ['src/app/san-pham/loai-san-pham/page.tsx', 'Loại sản phẩm', 'Chọn cấp trên từ cây'],
    ['src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx', 'Phương thức nhập/xuất', 'Chọn đúng chiều kho'],
    ['src/app/san-pham/don-vi-san-pham/page.tsx', 'Đơn vị sản phẩm', 'Đối chiếu ở panel dưới'],
    ['src/app/phuc-hoi/phan-loai-phi/page.tsx', 'Phân loại phí phục hồi', 'Giữ mã đầu chữ đúng'],
    ['src/app/phuc-hoi/hang-muc-phi/page.tsx', 'Hạng mục phí phục hồi', 'Không xóa hạng mục'],
    ['src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx', 'Đối chiếu hạng mục', 'Kiểm tra trước khi lưu'],
  ];
  for (const [rel, title, guide] of PAGES) {
    it(`${rel}: hero thẻ kính phạm vi + hướng dẫn thao tác`, () => {
      const src = read(rel);
      expect(src).toContain('className="grid w-full gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"');
      expect(src).toContain('aria-label="Tóm tắt phạm vi màn hình"');
      expect(src).not.toContain('backdrop-blur');
      expect(src).not.toContain('bg-gradient');
      expect(src).toContain(title);
      expect(src).toContain(guide);
      expect(src).toContain('<BaseCrudClient');
    });
  }

  it('panel đơn vị hiệu lực: chỉ số thật và trạng thái biểu tượng', () => {
    const src = read('src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx');
    expect(src).toContain('aria-label="Chỉ số đơn vị hiệu lực đang đối chiếu"');
    expect(src).toContain('value: rows !== null && !busy && !error ? rows.length : \'—\'');
    expect(src).toContain('data-testid="product-unit-count"');
    expect(src).toContain('data-testid="product-unit-empty"');
    expect(src).toContain('id="product-unit-select"');
  });
});

describe('dot-3321 báo cáo và tư vấn', () => {
  it('chỉ số thật giữ nguyên nhãn/giá trị, thêm biểu tượng', () => {
    const report = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    expect(report).toContain('ariaLabel="Chỉ số cây báo cáo đang hiển thị"');
    expect(report).toContain("label: 'Dòng cây báo cáo'");
    expect(report).toContain('data-testid="report-count"');
    const consult = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(consult).toContain('ariaLabel="Chỉ số hội chẩn và tư vấn đang hiển thị"');
    expect(consult).toContain("label: 'Chuyên gia đã chọn'");
    expect(consult).toContain('data-testid="consult-dept-count"');
  });
});
