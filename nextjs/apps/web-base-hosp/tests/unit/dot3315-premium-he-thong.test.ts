import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3315 premium đợt 4 Hệ thống + Từ điển + Thông báo
 * (web-base-hosp): hero thẻ kính tóm tắt phạm vi thật, thẻ hướng
 * dẫn thao tác, chỉ số thật tính từ dữ liệu đang hiển thị trong
 * báo cáo/tư vấn, biểu tượng trạng thái trống/lỗi/đang tải, thẻ
 * kính theo mục cho biểu mẫu gửi thông báo. Chỉ trình bày: chữ
 * tiếng Việt có dấu, id/data-testid/aria/API/nghiệp vụ giữ nguyên,
 * không nút giả, không bịa số khi chưa tải xong.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const HERO_PAGES = [
  'src/app/he-thong/cau-hinh-toan-cuc/page.tsx',
  'src/app/he-thong/dang-ky-truy-cap/page.tsx',
  'src/app/he-thong/thu-vien-chung/page.tsx',
  'src/app/he-thong/tu-van/page.tsx',
  'src/app/he-thong/bao-cao/page.tsx',
  'src/app/tu-dien/page.tsx',
  'src/app/tu-dien/loai-tu-dien/page.tsx',
  'src/app/thong-bao/page.tsx',
];

describe('dot-3315 hero thẻ kính phạm vi màn hình', () => {
  for (const rel of HERO_PAGES) {
    it(`${rel}: lưới hero hai cột + thẻ kính, tiêu đề giữ nguyên`, () => {
      const src = read(rel);
      // Mẫu 3: đầu trắng full ngang hai cột, không thẻ kính.
      expect(src).toMatch(/grid w-full gap-[45] lg:grid-cols-\[minmax\(0,1fr\)_17rem\]/);
      expect(src).toContain('bg-white');
      expect(src).toContain('aria-label="Tóm tắt phạm vi màn hình"');
      expect(src).not.toContain('backdrop-blur');
      expect(src).not.toContain('bg-gradient');
      expect(src).toContain('Phạm vi màn hình');
      expect(src).toContain('Tài khoản hiện tại:');
      expect(src).toMatch(/<h1 className="mt-1 [^"]*font-extrabold leading-tight tracking-tight text-\[#003087\]/);
    });
  }

  it('thông tin phạm vi đúng từng màn hình, không bịa số', () => {
    expect(read('src/app/he-thong/cau-hinh-toan-cuc/page.tsx')).toContain('Áp dụng toàn cục');
    expect(read('src/app/he-thong/dang-ky-truy-cap/page.tsx')).toContain(
      'Không hiển thị tại cổng mới',
    );
    expect(read('src/app/he-thong/thu-vien-chung/page.tsx')).toContain('Năm tab danh mục');
    expect(read('src/app/he-thong/bao-cao/page.tsx')).toContain(
      '{PRINT_FORM_CATALOG.length} mẫu in và XML mẫu',
    );
    expect(read('src/app/tu-dien/page.tsx')).toContain('Nguyên văn hệ thống');
    expect(read('src/app/thong-bao/page.tsx')).toContain('Không lưu hộp tin');
  });
});

describe('dot-3315 thẻ hướng dẫn thao tác', () => {
  const GUIDES: Array<[string, string, string]> = [
    ['src/app/he-thong/cau-hinh-toan-cuc/page.tsx', 'Cách làm việc với cấu hình toàn cục', 'Kiểm tra giá trị trước khi lưu'],
    ['src/app/he-thong/dang-ky-truy-cap/page.tsx', 'Cách làm việc với đăng ký truy cập', 'Không lộ khóa truy cập'],
    ['src/app/he-thong/thu-vien-chung/page.tsx', 'Cách làm việc với thư viện dùng chung', 'Tích mục cần đồng bộ'],
    ['src/app/he-thong/tu-van/page.tsx', 'Quy trình hội chẩn và tư vấn', 'Xem phòng khám của khoa'],
    ['src/app/tu-dien/page.tsx', 'Cách tra cứu từ điển dùng chung', 'Loại trống hoặc loại thử nghiệm'],
    ['src/app/tu-dien/loai-tu-dien/page.tsx', 'Cách làm việc với loại từ điển', 'Xem loại và số mục con'],
  ];
  for (const [rel, aria, card] of GUIDES) {
    it(`${rel}: ba thẻ hướng dẫn đánh số`, () => {
      const src = read(rel);
      expect(src).toContain(`aria-label="${aria}"`);
      expect(src).toContain(card);
      expect(src.match(/before:bg-\[#003087\]/g)?.length).toBeGreaterThanOrEqual(3);
    });
  }

  it('thông báo: thẻ hướng dẫn cũ nâng cấp, chữ giữ nguyên', () => {
    const src = read('src/app/thong-bao/page.tsx');
    expect(src).toContain('aria-label="Cách đọc thông báo trên màn này"');
    expect(src).toContain('Hộp tin trống nghĩa là gì');
    expect(src).toContain('before:bg-[#003087]');
    expect(src).not.toContain('bg-gradient');
    expect(src).toContain('<NoticeCenter expectedUserCode={operator.userCode ?? \'\'} />');
    expect(src).toContain('<NoticeSendForm expectedUserCode={operator.userCode ?? \'\'} />');
  });

  it('báo cáo: thẻ biểu mẫu in có biểu tượng, mã mẫu dạng nhãn, liên kết giữ nguyên', () => {
    const src = read('src/app/he-thong/bao-cao/page.tsx');
    expect(src).toContain('grid grid-cols-1 gap-3 xl:grid-cols-2');
    expect(src).toContain('MS: {form.code}');
    expect(src).toContain('Dữ liệu mẫu · Chưa ký số thật');
    expect(src).toContain('href={`/api/print/bieu-mau?form=${form.id}`}');
    expect(src).toContain('href="/api/print/bhyt-xml-mau"');
    expect(src).toContain('không dùng cho hồ sơ thật, không gửi Cổng giám định.');
  });
});

describe('dot-3315 chỉ số thật báo cáo và tư vấn', () => {
  const report = read('src/app/he-thong/bao-cao/ReportClient.tsx');
  const consult = read('src/app/he-thong/tu-van/ConsultClient.tsx');

  it('báo cáo: chỉ số tính từ cây đang hiển thị, tải/lỗi hiện dấu gạch', () => {
    expect(report).toContain('ariaLabel="Chỉ số cây báo cáo đang hiển thị"'); // dot-3321: PremiumKpiStrip render aria-label
    expect(report).toContain("rows.filter((row) => row.kind === 'main').length");
    expect(report).toContain("rows.filter((row) => row.kind === 'detail').length");
    expect(report).toContain('rows.filter((row) => row.stopped).length');
    expect(report).toContain("!loading && !loadError && rows !== null ? rows.length : '—'");
    expect(report).toContain('data-testid="report-count"');
  });

  it('báo cáo: nhãn cấp dòng, thụt lề không tràn điện thoại, chữ gốc giữ nguyên', () => {
    expect(report).toContain("row.kind === 'root' ? 'Gốc' : row.kind === 'main' ? 'Báo cáo chính' : 'Chi tiết'");
    expect(report).toContain('min(${12 + row.depth * 24}px, 16vw)');
    expect(report).toContain('>[Dừng]</span>');
    expect(report).toContain('Đang tải cây báo cáo…');
    expect(report).toContain('Không có báo cáo nào khớp điều kiện lọc.');
    expect(report).toContain('Lọc cây báo cáo');
  });

  it('tư vấn: chỉ số khoa/phòng/chuyên gia thật từ trạng thái hiện tại', () => {
    expect(consult).toContain('ariaLabel="Chỉ số hội chẩn và tư vấn đang hiển thị"'); // dot-3321
    expect(consult).toContain("!deptLoading && !deptError && depts !== null ? depts.length : '—'");
    expect(consult).toContain('value: picked.length');
    expect(consult).toContain("selectedDept ? selectedDept.name || selectedDept.code : 'Chưa chọn'");
    for (const id of ['consult-dept-count', 'consult-room-count', 'consult-expert-count']) {
      expect(consult).toContain(`data-testid="${id}"`);
    }
  });

  it('tư vấn: thẻ chuyên gia nổi rõ khi đã tích, ô tích giữ nguyên hợp đồng', () => {
    expect(consult).toContain('has-[:checked]:border-[#003087]');
    expect(consult).toContain('has-[:checked]:bg-[#F4F9FC]');
    expect(consult).toContain('data-testid={`consult-expert-check-${expert.gh}`}');
    expect(consult).toContain('checked={picked.includes(expert.gh)}');
    expect(consult).toContain("room.zt === '1' ? 'Hiệu lực' : 'Không hiệu lực'");
    expect(consult).toContain('Khoa này chưa có phòng khám.');
  });

  it('trạng thái trống/lỗi/đang tải có biểu tượng trang trí, vai trò giữ nguyên', () => {
    for (const src of [report, consult]) {
      expect(src).toContain('motion-safe:animate-spin');
      expect(src.match(/aria-hidden="true" className="flex h-9 w-9/g)?.length).toBeGreaterThanOrEqual(5);
    }
    expect(report).toContain('role="alert"');
    expect(consult).toContain('id="consult-expert-pick-error" role="alert"');
  });
});

describe('dot-3315 biểu mẫu gửi thông báo thẻ kính theo mục', () => {
  const notice = read('src/components/NoticeSendForm.tsx');

  it('đầu thẻ kính + chip phạm vi thật, hai mục đánh số rõ ràng', () => {
    expect(notice).toContain('bg-white');
    expect(notice).not.toContain('bg-gradient');
    expect(notice).toContain('aria-label="Phạm vi gửi thông báo"');
    for (const chip of ['Đẩy theo thời gian thực', 'Không lưu hộp tin', 'Tối đa 500 mã người nhận']) {
      expect(notice).toContain(chip);
    }
    expect(notice.match(/focus-within:border-\[#9CC6DE\]/g)).toHaveLength(2);
  });

  it('logic/handler/id/aria/chữ hiển thị nguyên vẹn sau sửa xung đột', () => {
    expect(notice).toContain("fetch('/api/hosp/notice'");
    expect(notice).toContain('noticeSendFieldError(user, message)');
    expect(notice).toContain('onClick={submit}');
    for (const id of ['notice-send-panel', 'notice-recipients', 'notice-message', 'notice-send-btn']) {
      expect(notice).toContain(`id="${id}"`);
    }
    expect(notice).toContain('aria-label="Gửi thông báo"');
    expect(notice).toContain('Người nhận (mã)');
    expect(notice).toContain('Nội dung thông báo');
    expect(notice).toContain("'Gửi tin nhắn'");
    expect(notice.split('className="his-field"').length - 1).toBe(2);
    expect(notice).toContain('className="his-form-card his-surface mt-8 w-full"');
  });

  it('kết quả gửi có biểu tượng theo trạng thái, vai trò thông báo giữ nguyên', () => {
    expect(notice).toContain("role={result.ok ? 'status' : 'alert'}");
    expect(notice).toContain("{result.ok ? 'bg-[#003087]' : 'bg-red-700'}");
    expect(notice).toContain('{result.text}');
  });
});
