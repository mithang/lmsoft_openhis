import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 81 — S3 tiếp cận (a11y), nền 72407b604, phạm vi duy
 * nhất TinNhanClient + test này; không chạm Shell.tsx/
 * globals.css/docs/lib, không đổi endpoint/payload/logic tải/
 * gửi/lọc, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3.
 * Ma trận 47/47 hiệu dụng (DCWriter loại trừ), review 81/100.
 *
 * Rà lại residual "nút khóa chưa có aria-describedby lý do khóa"
 * trên TinNhanClient: bốn nút khóa thật (Thử lại bác sĩ, Gửi tin,
 * Thử lại tin chờ xử lý, Thử lại tin đã gửi) đã có aria-describedby
 * tới vùng status luôn mounted từ vòng 77 — khóa hồi quy ở dưới,
 * không sửa lại. Điểm còn thiếu cùng lớp là năm nút lọc trạng
 * thái tin đã gửi: lúc đang tải lại hai danh sách, aria-pressed
 * đã nhảy sang trạng thái vừa chọn trong khi bảng/dòng đếm vẫn
 * là dữ liệu lần tải trước, aria-busy trên nhóm lọc không thành
 * lời đáng tin cậy và nút không có mô tả nào nói đang tải — Tab
 * tới nút lọc chỉ nghe tên + trạng thái nhấn, tưởng danh sách
 * bên dưới đã thuộc trạng thái đó. Sửa theo mẫu vòng 77/79/80:
 * một span role="status" sr-only luôn mounted (trống khi rảnh)
 * nói lý do, năm nút lọc aria-describedby trỏ tới đó chỉ khi
 * đang tải, rảnh thì bỏ. Cố ý KHÔNG khóa nút lọc bằng
 * aria-disabled/disabled: đổi trạng thái nhanh giữa chừng là
 * hành vi đã thiết kế (race guard seqRef, dot-1624) và nút
 * không bị tháo/khóa nên focus không rơi về body khi thử lại/
 * lọc lại; Label-in-Name giữ nguyên (tên truy cập bắt đầu bằng
 * đúng nhãn trạng thái đang hiện, vòng 29/39).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y, chạy tại nền
 * 72407b604 trước sửa rồi chạy lại sau sửa, không stash): nền
 * 78 file, 593 test, 472 PASS, 121 FAIL đỏ sẵn; sau sửa 79 file
 * gồm test này, đúng cùng tập 121 FAIL theo tên test (diff tập
 * FAIL rỗng), test mới xanh, 0 FAIL mới, 0 FAIL hết. Đỏ sẵn
 * chứng minh bằng git show tại nền: file gốc không có id
 * mrqc-tin-nhan-filter-status (grep -c = 0). Test này đỏ trước
 * sửa, xanh sau sửa. Không assertion cũ nào bị chạm (describedby
 * thêm dòng riêng sau aria-pressed, span sr-only mới không đổi
 * chữ nhìn thấy) nên parent không cần cập nhật assertion khi
 * merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả trong mã như các vòng trước.
 */
const tinNhan = readFileSync(join(process.cwd(), 'src/components/TinNhanClient.tsx'), 'utf8');

describe('MRQC r81 S3 a11y — nút lọc tin đã gửi nghe được lý do đang tải', () => {
  it('vùng status lý do lọc luôn mounted, sr-only, trống khi rảnh', () => {
    expect(tinNhan).toContain(
      '<span id="mrqc-tin-nhan-filter-status" role="status" className="sr-only">',
    );
    expect(tinNhan).toContain(
      "{loadingLists ? 'Đang tải danh sách tin theo trạng thái đã chọn, vui lòng chờ…' : ''}",
    );
    // Không bọc trong điều kiện render — đích describedby phải
    // tồn tại trong DOM trước khi chữ đổi mới được thông báo.
    expect(tinNhan).not.toContain('{loadingLists ? (\n        <span id="mrqc-tin-nhan-filter-status"');
  });

  it('năm nút lọc aria-describedby trỏ vùng status chỉ khi đang tải, rảnh thì bỏ', () => {
    expect(tinNhan).toContain(
      "aria-pressed={status === s.value}\n            aria-describedby={loadingLists ? 'mrqc-tin-nhan-filter-status' : undefined}",
    );
    expect(tinNhan).not.toContain('aria-describedby="mrqc-tin-nhan-filter-status"');
  });

  it('Label-in-Name giữ nguyên: tên truy cập bắt đầu bằng nhãn đang hiện', () => {
    expect(tinNhan).toContain('aria-label={`${s.label} — lọc tin đã gửi theo trạng thái`}');
    expect(tinNhan).toContain('{s.label}\n          </button>');
  });

  it('nút lọc không bị khóa/tháo khi đang tải — focus không rơi body, đổi lọc nhanh giữ nguyên', () => {
    const filterBlock = tinNhan.slice(tinNhan.indexOf('role="group" aria-label="Lọc trạng thái tin"'));
    const buttons = filterBlock.slice(0, filterBlock.indexOf('</button>'));
    expect(buttons).not.toContain('disabled');
    expect(buttons).not.toContain('aria-disabled');
    expect(tinNhan).toContain('setStatus(s.value);');
    expect(tinNhan).toContain('void loadSent(s.value);');
  });

  it('khóa hồi quy vòng 77: bốn nút khóa thật vẫn có aria-describedby lý do khóa', () => {
    expect(tinNhan).toContain(
      "aria-describedby={doctorsLoading ? 'mrqc-tin-nhan-doctors-status' : undefined}",
    );
    expect(tinNhan).toContain(
      "aria-describedby={sending ? 'mrqc-tin-nhan-send-status' : undefined}",
    );
    expect(tinNhan).toContain(
      "aria-describedby={loadingLists ? 'mrqc-tin-nhan-dcl-retry-status' : undefined}",
    );
    expect(tinNhan).toContain(
      "aria-describedby={loadingLists ? 'mrqc-tin-nhan-sent-retry-status' : undefined}",
    );
  });
});
