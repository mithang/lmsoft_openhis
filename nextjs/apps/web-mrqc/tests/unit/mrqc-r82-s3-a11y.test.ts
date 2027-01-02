import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 82 — S3 tiếp cận (a11y), nền f63f803f5, phạm vi
 * DonXinClient + test này (ManageBrowse/StaffByDuty chỉ đọc rà,
 * không sửa); không chạm Shell.tsx/globals.css/docs/lib, không
 * đổi endpoint/payload/logic tải/phê duyệt/lọc, chữ nhìn thấy
 * giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47 hiệu dụng
 * (DCWriter loại trừ), review 82/100.
 *
 * Rà ba component được giao theo thứ tự ưu tiên. ManageBrowse đã
 * đủ các lớp rà: nút gửi/Thử lại khóa khi tải có aria-describedby
 * tới dòng đếm status luôn mounted (vòng 71), nút Trang
 * trước/sau khóa ở biên trỏ tới dòng số trang, cứu focus vùng
 * kết quả/chi tiết khi tải lại/lọc (vòng 67), Đóng trả focus về
 * nút Xem (vòng 9), Label-in-Name nút gửi/Thử lại/Trang/link chi
 * tiết. StaffByDuty cũng đủ: nút gửi/Thử lại khóa khi tải trỏ
 * aria-describedby tới vùng status luôn mounted (vòng 72), thử
 * lại thành công chuyển focus tới dòng đếm (vòng 26), bảng không
 * có điều khiển tương tác. DonXinClient: hai nút Thử lại (vòng
 * 74) và nút Phê duyệt (vòng 60) đã có mô tả lý do khóa, nhưng
 * ba nút lọc trạng thái phê duyệt còn thiếu cùng lớp với nút lọc
 * TinNhanClient vòng 81 — bấm lọc thì aria-pressed nhảy ngay sang
 * trạng thái vừa chọn trong khi bảng/dòng đếm vẫn là dữ liệu lần
 * tải trước suốt lúc đang tải, nút lọc không có mô tả nào nói
 * đang tải nên Tab tới chỉ nghe tên + trạng thái nhấn, tưởng
 * danh sách bên dưới đã thuộc trạng thái đó. Sửa dùng lại đích
 * sẵn có vòng 74: nút lọc aria-describedby trỏ tới div
 * mrqc-don-xin-result-status luôn mounted chỉ khi đang tải
 * (trong đó thẻ p role="status" vòng 67 đã có câu đang tải/đang
 * tải lại kèm "danh sách bên dưới là của lần tải trước"), rảnh
 * thì bỏ; không thêm vùng sống mới. Cố ý KHÔNG khóa nút lọc:
 * đổi trạng thái nhanh giữa chừng là hành vi đã thiết kế (race
 * guard seqRef) và nút không bị tháo nên focus không rơi về
 * body; Label-in-Name giữ nguyên (tên truy cập bắt đầu bằng
 * đúng nhãn trạng thái đang hiện, vòng 59).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y, chạy tại nền
 * f63f803f5 trước sửa rồi chạy lại sau sửa, không stash): nền
 * 79 file, 598 test, 477 PASS, 121 FAIL đỏ sẵn; sau sửa 80 file
 * gồm test này, đúng cùng tập 121 FAIL theo tên test (diff tập
 * FAIL rỗng), test mới xanh, 0 FAIL mới, 0 FAIL hết. Đỏ sẵn
 * chứng minh bằng git show tại nền: nút lọc chỉ có aria-pressed
 * rồi onClick, chưa có dòng aria-describedby sau aria-pressed.
 * Test này đỏ trước sửa, xanh sau sửa. Không assertion cũ nào bị
 * chạm (describedby thêm dòng riêng sau aria-pressed, chuỗi
 * aria-pressed/aria-label cũ giữ nguyên) nên parent không cần
 * cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả trong mã như các vòng trước.
 */
const donXin = readFileSync(join(process.cwd(), 'src/components/DonXinClient.tsx'), 'utf8');
const manageBrowse = readFileSync(join(process.cwd(), 'src/components/ManageBrowse.tsx'), 'utf8');
const staffByDuty = readFileSync(join(process.cwd(), 'src/components/StaffByDuty.tsx'), 'utf8');

describe('MRQC r82 S3 a11y — nút lọc đơn xin nghe được lý do đang tải', () => {
  it('ba nút lọc aria-describedby trỏ vùng status dòng đếm chỉ khi đang tải, rảnh thì bỏ', () => {
    expect(donXin).toContain(
      "aria-pressed={status === s.value}\n            aria-describedby={loading ? 'mrqc-don-xin-result-status' : undefined}",
    );
    // Không gán mô tả vô điều kiện — lúc rảnh dòng đếm là kết quả
    // cũ, không phải lý do của nút lọc.
    expect(donXin).not.toContain('aria-describedby="mrqc-don-xin-result-status"');
  });

  it('đích describedby luôn mounted và đã có câu đang tải/đang tải lại', () => {
    expect(donXin).toContain('<div id="mrqc-don-xin-result-status">');
    expect(donXin).toContain('ref={resultCountRef} tabIndex={-1}');
    expect(donXin).toContain("'Đang tải danh sách đơn xin…'");
    expect(donXin).toContain('đang tải lại, danh sách bên dưới là của lần tải trước');
    // Không thêm vùng sống mới — chữ điền vào vùng status đã có.
    expect(donXin.match(/role="status"/g)?.length).toBe(4);
  });

  it('Label-in-Name giữ nguyên: tên truy cập bắt đầu bằng nhãn đang hiện', () => {
    expect(donXin).toContain(
      'aria-label={`${s.label} — lọc đơn xin theo trạng thái phê duyệt`}',
    );
    expect(donXin).toContain('{s.label}\n          </button>');
  });

  it('nút lọc không bị khóa/tháo khi đang tải — focus không rơi body, đổi lọc nhanh giữ nguyên', () => {
    const start = donXin.indexOf('role="group" aria-label="Lọc theo trạng thái phê duyệt"');
    const filterBlock = donXin.slice(start, donXin.indexOf('</button>', start));
    expect(filterBlock).not.toContain('disabled={');
    expect(filterBlock).not.toContain('aria-disabled={');
    expect(donXin).toContain('setStatus(s.value);');
    expect(donXin).toContain('void load(s.value);');
    expect(donXin).toContain('const seq = ++seqRef.current;');
  });

  it('khóa hồi quy: nút khóa thật DonXin/ManageBrowse/StaffByDuty vẫn có aria-describedby lý do khóa', () => {
    // DonXinClient vòng 74/60.
    expect(donXin).toContain(
      "aria-describedby={itemDetailsLoading ? 'mrqc-don-xin-item-details-status' : undefined}",
    );
    expect(donXin).toContain('aria-describedby="mrqc-don-xin-approve-hint"');
    // ManageBrowse vòng 71: gửi/Thử lại trỏ dòng đếm, Trang
    // trước/sau khóa ở biên trỏ dòng số trang.
    expect(manageBrowse).toContain('aria-describedby={loading ? statusId : undefined}');
    expect(manageBrowse).toContain(
      'aria-describedby={effectivePage <= 1 ? pageStatusId : undefined}',
    );
    expect(manageBrowse).toContain(
      'aria-describedby={effectivePage >= totalPages ? pageStatusId : undefined}',
    );
    // StaffByDuty vòng 72: gửi/Thử lại trỏ vùng status dòng đếm.
    expect(staffByDuty).toContain(
      "aria-describedby={loading ? 'mrqc-staff-by-duty-status' : undefined}",
    );
  });
});
