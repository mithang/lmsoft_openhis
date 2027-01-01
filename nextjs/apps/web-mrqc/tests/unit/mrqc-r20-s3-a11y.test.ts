import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 20 — S3 tiếp cận (a11y), chỉ OrgSwitchList +
 * trang tổng quan (src/app/page.tsx) + test này (nền
 * 4afece107). Cụm khuyết thật còn sót: TÊN TRUY CẬP TRÙNG /
 * KHÔNG PHÂN BIỆT trên hai bề mặt mới vòng 18 chưa qua vòng
 * a11y nào (a11y dừng ở vòng 17, OrgSwitchList + chỉ số QC
 * ra ở vòng 18):
 *
 * 1) OrgSwitchList: mọi cơ sở đều một nút tên truy cập giống
 *    hệt "Chuyển đến cơ sở này" (đang bận: "Đang chuyển…").
 *    Trình đọc màn hình liệt kê nút / điều khiển bằng giọng
 *    nói không phân biệt được cơ sở đích — mà chuyển cơ sở
 *    đổi ngữ cảnh dữ liệu của toàn phiên, bấm nhầm là làm
 *    việc trên dữ liệu cơ sở khác. Mọi nút theo dòng anh em
 *    đều đã kèm đối tượng vào aria-label (Sửa/Xóa hạng mục,
 *    Xem chi tiết, Chọn hồ sơ, Chọn cấu hình). Danh sách
 *    cũng không có tiêu đề nên điều hướng theo tiêu đề
 *    không tới được khối chuyển cơ sở.
 * 2) Chỉ số QC trang tổng quan: nguồn lỗi hiện role="alert"
 *    cùng một câu "Chưa tải được từ hệ thống gốc" lặp cho
 *    từng chỉ số hỏng, không nêu chỉ số nào; thanh tỉ lệ
 *    role="img" đọc lại đúng nhãn + giá trị đã có ngay cạnh
 *    (liên kết nhãn + số lớn) nên nghe trùng ba lần.
 *
 * Sửa: aria-label chứa nguyên văn nhãn nhìn thấy (Label in
 * Name) + tên/mã cơ sở đích, cả trạng thái bận; thêm h2
 * cho danh sách cơ sở; alert chỉ số kèm tên chỉ số bằng
 * chữ sr-only (mắt thấy nguyên văn); thanh tỉ lệ trang trí
 * aria-hidden vì giá trị thật đã ở dạng chữ. Giữ nguyên
 * nghiệp vụ/payload/testid/nhãn nhìn thấy, mẫu 3 một xanh
 * #003087, tiếng Việt có dấu, đích chạm 44px không đổi.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/tên truy cập, không chứng minh trải nghiệm đọc
 * màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const orgSwitch = read('src/components/OrgSwitchList.tsx');
const home = read('src/app/page.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');

describe('MRQC r20 S3 a11y — nút chuyển cơ sở: tên truy cập phân biệt cơ sở đích', () => {
  it('tiền đề: mẫu anh em nút theo dòng đã kèm đối tượng vào aria-label', () => {
    expect(hangMuc).toContain('aria-label={`Sửa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}');
    expect(hangMuc).toContain('aria-label={`Xóa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}');
  });

  it('aria-label chứa nguyên văn nhãn nhìn thấy + tên cơ sở đích (kèm mã khi có)', () => {
    expect(orgSwitch).toContain(
      "`Chuyển đến cơ sở này: ${org.name}${org.code ? `, mã cơ sở ${org.code}` : ''}`",
    );
    // Nhãn nhìn thấy giữ nguyên cho mắt (Label in Name).
    expect(orgSwitch).toContain("{busyId === org.organizeId ? 'Đang chuyển…' : 'Chuyển đến cơ sở này'}");
  });

  it('đang chuyển vẫn nghe được cơ sở đích, không chỉ "Đang chuyển…" trơ', () => {
    expect(orgSwitch).toContain(
      "`Đang chuyển… tới cơ sở ${org.name}${org.code ? `, mã cơ sở ${org.code}` : ''}`",
    );
  });

  it('danh sách cơ sở có h2 để điều hướng theo tiêu đề tới được', () => {
    expect(orgSwitch).toContain(
      '<h2 className="text-base font-semibold text-slate-900">Cơ sở tài khoản được chuyển tới</h2>',
    );
  });

  it('regression: aria-disabled/aria-busy giữ focus, chặn bấm đúp, 44px, không disabled thật', () => {
    expect(orgSwitch).toContain('aria-disabled={busyId !== null || undefined}');
    expect(orgSwitch).toContain('aria-busy={busyId === org.organizeId || undefined}');
    expect(orgSwitch).toContain('if (busyRef.current || org.isCurrent) return;');
    expect(orgSwitch).toContain('min-h-[44px]');
    expect(orgSwitch).not.toContain(' disabled={');
    expect(orgSwitch).toContain('data-testid="org-switch-list"');
  });
});

describe('MRQC r20 S3 a11y — chỉ số QC trang tổng quan: alert nêu tên chỉ số, thanh không đọc trùng', () => {
  it('alert nguồn lỗi kèm tên chỉ số bằng sr-only, mắt thấy nguyên văn', () => {
    expect(home).toContain('Chưa tải được từ hệ thống gốc');
    expect(home).toContain('<span className="sr-only"> (chỉ số {b.label})</span>');
  });

  it('thanh tỉ lệ là trang trí aria-hidden, không role="img" đọc lại nhãn + giá trị', () => {
    expect(home).not.toContain('role="img"');
    expect(home).not.toContain('aria-label={`${b.label}: ${formatNumber(b.value ?? 0)}`}');
    expect(home).toContain('aria-hidden="true"');
    // Giá trị thật vẫn ở dạng chữ cạnh liên kết nhãn.
    expect(home).toContain('{formatNumber(b.value)}');
  });

  it('regression: liên kết chỉ số 44px + focus-visible giữ nguyên', () => {
    expect(home).toContain('data-testid="qc-indicators"');
    expect(home).toContain(
      'className="inline-flex min-h-[44px] max-w-full items-center break-words font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
  });
});
