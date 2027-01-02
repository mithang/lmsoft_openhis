import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 83 — S3 tiếp cận (a11y), nền 1627d364c, phạm vi duy
 * nhất SysConfigClient + test này; không chạm Shell.tsx/
 * globals.css/docs/lib, không đổi endpoint/payload/logic tải/
 * lưu/chọn dòng, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu,
 * mẫu 3. Ma trận 47/47 hiệu dụng (DCWriter loại trừ), review
 * 83/100.
 *
 * Rà toàn bộ components tìm nút khóa/đang tải còn thiếu
 * aria-describedby tới vùng status lý do luôn mounted, trừ các
 * cụm đã phủ ChamDiem/HangMuc/TinNhan/DrgGroup/DonXin/Users:
 * mọi nút aria-disabled còn lại đã có describedby (BllxTree nút
 * mở/thu gọn khi đang lọc, ManageBrowse gửi/Thử lại/Trang biên
 * vòng 71, StaffByDuty vòng 72, PatientSearch Tìm/Thử lại vòng
 * 73, SysConfig Truy vấn/Thử lại/Lưu vòng 75, OrgSwitchList vòng
 * 70, LoginForm/LogoutButton vòng 70, ToanVanHoSo In/Thử lại,
 * SsoAdminGrids tìm/thử lại/phân trang). Nút chọn dòng
 * ManageBrowse/PatientSearch tháo khỏi DOM suốt lúc tải (bảng
 * thay bằng trạng thái tải, focus đã cứu vòng 66/67) nên không
 * nghe describedby được; HangMucTypes Thử lại tháo khi bấm kèm
 * cứu focus về vùng status vòng 50; NoticeTabs/NoticeGroups/
 * ContentLink/BlockedPanel/UnreadNoticeBadge không có nút khóa.
 * Điểm còn thiếu cùng lớp nút lọc TinNhan vòng 81/DonXin vòng
 * 82 là nút chọn dòng cấu hình SysConfigClient: bảng KHÔNG tháo
 * khi tải lại (dòng cũ giữ nguyên tới khi có kết quả) nên suốt
 * lúc đang tải lại nút chọn vẫn bấm được, aria-pressed/tên truy
 * cập không đổi, bấm là điền Mã/Giá trị của lần tải trước vào
 * biểu mẫu mà không mô tả nào nói bảng đang là dữ liệu cũ; lúc
 * đang lưu (busy) cũng vậy, chọn dòng khác ghi đè biểu mẫu giữa
 * chừng mà không nghe được đang lưu. Sửa dùng lại hai đích sẵn
 * có vòng 75: đang tải aria-describedby trỏ div
 * mrqc-sysconfig-result-status luôn mounted (dòng đếm trong đó
 * đã có câu "đang tải lại, số này là của lần tải trước"), đang
 * lưu trỏ span mrqc-sysconfig-save-status sr-only luôn mounted
 * ("Đang lưu cấu hình, vui lòng chờ…"), rảnh thì bỏ; không thêm
 * vùng sống mới. Cố ý KHÔNG khóa nút chọn dòng: chọn trước
 * trong lúc chờ là hành vi hiện hữu và nút không bị tháo nên
 * focus không rơi về body; Label-in-Name giữ nguyên (tên truy
 * cập bắt đầu bằng đúng mã đang hiện, vòng 51).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y, nền chứng minh
 * bằng git archive 1627d364c ra /tmp, không stash): nền 80
 * file, 603 test, 482 PASS, 121 FAIL đỏ sẵn; sau sửa 81 file
 * gồm test này, 608 test, 487 PASS, đúng cùng tập 121 FAIL
 * theo tên test (diff tập FAIL rỗng), test mới xanh 5/5, 0
 * FAIL mới, 0 FAIL hết. Test này đỏ trước sửa (1 FAIL đúng
 * assertion describedby nút chọn dòng, 4 PASS), xanh sau sửa.
 * Không assertion cũ nào bị chạm (describedby thêm dòng riêng
 * sau aria-pressed, chuỗi aria-label/aria-pressed cũ giữ
 * nguyên) nên parent không cần cập nhật assertion khi merge.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả trong mã như các vòng trước.
 */
const sysConfig = readFileSync(join(process.cwd(), 'src/components/SysConfigClient.tsx'), 'utf8');

describe('MRQC r83 S3 a11y — nút chọn dòng cấu hình nghe được lý do đang tải/lưu', () => {
  it('nút chọn dòng aria-describedby trỏ vùng status dòng đếm khi đang tải, vùng lưu khi đang lưu, rảnh thì bỏ', () => {
    expect(sysConfig).toContain(
      "aria-pressed={nameLabel(code, '') !== '' && trimmedCode(code) === trimmedCode(row.Code)}\n                    aria-describedby={loading ? 'mrqc-sysconfig-result-status' : busy ? 'mrqc-sysconfig-save-status' : undefined}",
    );
    // Không gán mô tả vô điều kiện — lúc rảnh dòng đếm là kết quả
    // cũ, không phải lý do của nút chọn dòng.
    expect(sysConfig).not.toContain('aria-describedby="mrqc-sysconfig-result-status"');
    expect(sysConfig).not.toContain('aria-describedby="mrqc-sysconfig-save-status"');
  });

  it('hai đích describedby luôn mounted và đã có câu đang tải lại/đang lưu', () => {
    expect(sysConfig).toContain('<div id="mrqc-sysconfig-result-status">');
    expect(sysConfig).toContain('đang tải lại, số này là của lần tải trước');
    expect(sysConfig).toContain(
      '<span id="mrqc-sysconfig-save-status" role="status" className="sr-only">',
    );
    expect(sysConfig).toContain("{busy ? 'Đang lưu cấu hình, vui lòng chờ…' : ''}");
    // Không thêm vùng sống mới — chữ điền vào vùng status đã có.
    expect(sysConfig.match(/role="status"/g)?.length).toBe(5);
  });

  it('Label-in-Name giữ nguyên: tên truy cập bắt đầu bằng mã đang hiện', () => {
    expect(sysConfig).toContain(
      "aria-label={`${nameLabel(row.Code, '(không rõ mã cấu hình)')} — chọn cấu hình này để sửa`}",
    );
    expect(sysConfig).toContain("{nameLabel(row.Code, '(không rõ mã cấu hình)')}");
  });

  it('nút chọn dòng không bị khóa/tháo khi đang tải/lưu — focus không rơi body, chọn dòng giữ nguyên', () => {
    const start = sysConfig.indexOf('chọn cấu hình này để sửa');
    const rowButton = sysConfig.slice(start, sysConfig.indexOf('</button>', start));
    expect(rowButton).not.toContain('disabled={');
    expect(rowButton).not.toContain('aria-disabled={');
    expect(rowButton).toContain('valueRef.current?.focus();');
  });

  it('khóa hồi quy: nút khóa thật SysConfig vòng 75 vẫn có aria-describedby lý do khóa', () => {
    expect(sysConfig).toContain(
      "aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-sysconfig-result-status' : undefined} aria-label={loading ? 'Đang tải… danh sách cấu hình' : undefined}",
    );
    expect(sysConfig).toContain(
      "aria-busy={busy || undefined} aria-describedby={busy ? 'mrqc-sysconfig-save-status' : undefined} aria-label={busy ? 'Đang lưu… cấu hình' : undefined}",
    );
  });
});
