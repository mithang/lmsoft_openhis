import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 93 slice S3 web-base-web — nội dung rỗng/dấu gạch/chữ
 * SVG chưa có tên truy cập tương đương.
 *
 * Quy trình 6 bước: Planning (rà src/components theo lớp
 * khuyết sr-only ô trống/accessible name sau vòng 92 đóng
 * aria-describedby trong label; còn 5 điểm: mã ứng dụng rỗng
 * ở ô bảng + chi tiết SystemAppsClient — vòng 87 đã sửa
 * tên miền/máy chủ cùng tệp nhưng sót appId, parser
 * regAppRowsState cho phép appId rỗng nên ô hiện trắng
 * trơn; tên nhóm '—' trong tiêu đề panel ChargeFeeBrowse
 * hiện nguyên dấu gạch trong ngoặc; chữ trục "Số người" và
 * nhóm điểm tháng trong SVG VisitNumChart chưa aria-hidden
 * trong khi nhãn tick cùng SVG đã aria-hidden) → Review
 * (ô trắng/dấu gạch bị trình đọc màn hình bỏ qua hoặc đọc
 * dấu câu vô nghĩa, không biết thiếu dữ liệu gì; chữ SVG
 * con của role="img" có thể bị đọc rời rạc từng "Tháng N"
 * không kèm số liệu, trùng/lệch aria-label tổng của biểu
 * đồ và bảng số liệu ngay dưới — số liệu thật đã có ở
 * aria-label + bảng, tooltip chuột giữ nguyên. Sửa giữ
 * nguyên hình học mẫu 3: dấu gạch aria-hidden kèm sr-only
 * nêu rõ thiếu gì như mẫu vòng 45/71/85/87, chữ thật giữ
 * nguyên, không đổi dữ liệu/API/data-testid/đích 44px) →
 * Development (test đỏ trước) → Testing (targeted + hồi
 * quy a11y liên quan + tsc nếu RAM đủ) → Review (diff chỉ
 * 3 tệp src/components + test vòng 93, không
 * Shell.tsx/globals.css/src/app/lib, không đổi nghiệp vụ)
 * → Publishing (1 commit branch slice, không merge/push —
 * parent quyết).
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const systemApps = read('src/components/SystemAppsClient.tsx');
const chargeFee = read('src/components/ChargeFeeBrowse.tsx');
const visitNum = read('src/components/VisitNumChart.tsx');

describe('vòng 93 S3 — ô trống/dấu gạch/chữ SVG có tên truy cập', () => {
  it('SystemAppsClient: mã ứng dụng rỗng ở ô bảng có sr-only', () => {
    expect(systemApps).toContain('{r.appId}');
    expect(systemApps).toContain(
      "{!r.appId ? <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có mã ứng dụng</span></> : null}",
    );
  });

  it('SystemAppsClient: mã ứng dụng rỗng ở chi tiết có sr-only', () => {
    expect(systemApps).toContain('{selected.appId}');
    expect(systemApps).toContain(
      "{!selected.appId ? <><span aria-hidden=\"true\">—</span><span className=\"sr-only\">Chưa có mã ứng dụng</span></> : null}",
    );
  });

  it('ChargeFeeBrowse: tên nhóm dấu gạch trong tiêu đề panel có sr-only', () => {
    expect(chargeFee).toContain("selected.dlmc === '—'");
    expect(chargeFee).toContain(
      '<span aria-hidden="true">—</span><span className="sr-only">chưa có tên nhóm</span>',
    );
    // Tên nhóm thật vẫn hiện nguyên trong ngoặc như cũ.
    expect(chargeFee).toContain(': selected.dlmc})');
  });

  it('VisitNumChart: chữ trục và nhóm điểm tháng trong SVG aria-hidden', () => {
    // Nhãn tick đã aria-hidden từ trước; chữ trục + tháng phải cùng mẫu.
    expect(visitNum).toContain('<g key={f} aria-hidden="true">');
    expect(visitNum).toMatch(/<text[^>]*aria-hidden="true"[^>]*>Số người<\/text>/);
    expect(visitNum).toContain('<g key={m.month} aria-hidden="true">');
    // Số liệu vẫn tới được qua aria-label tổng + bảng tháng dưới biểu đồ.
    expect(visitNum).toContain('role="img"');
    expect(visitNum).toContain('Tháng {m.month}');
  });
});
