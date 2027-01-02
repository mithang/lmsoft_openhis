import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 74 — S2 UI mẫu 3, nền 9962b7ea7. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 74/100. Residual họ
 * nameLabel vòng 67–73: ô bảng/nhãn đã chặn gạch trần "-"/" — "
 * nhưng ba đường vào UI còn lọt placeholder/đệm khoảng trắng:
 * - Thông điệp máy chủ: error/message trả "-"/" — " (cột char
 *   đệm) qua kiểm trim() cũ thành alert/thông báo gạch trần
 *   ("- Danh sách… trống…", "- (loại mẫu …)") ở ChamDiem,
 *   HangMuc, TinNhan, BllxTree, HangMucTypes — nay qua nameLabel
 *   lùi fallback tiếng Việt có dấu sẵn có (kèm HTTP khi tải),
 *   thông điệp thật giữ nguyên đã trim.
 * - Tham số URL khởi tạo: TinNhan initialXm/initialJzh chưa
 *   trim/chặn gạch như ChamDiem initialZyh vòng 60 (ô Họ tên/
 *   Số nhập viện giữ đệm, gạch trần gửi đi như giá trị thật);
 *   initialZyh gạch trần cũng lọt vào ô — nay cả ba qua
 *   nameLabel, gạch trần như vắng mặt (ChamDiem lùi mặc định
 *   01000 như toàn trắng vòng 42).
 * - Điền sẵn form sửa HangMuc: Name/Bllmbmc/Remark đệm khoảng
 *   trắng hiện nguyên đệm, gạch trần qua kiểm bắt buộc trim
 *   rồi lưu thành tên/ghi chú "-"; zklx gạch trần điền vào
 *   select trống mà vẫn qua bắt buộc — nay qua nameLabel như
 *   ô bảng, gạch trần thành trống để kiểm bắt buộc chặn kèm
 *   nhãn, giá trị thật hiện đã trim (sai kiểu vẫn trống như
 *   scalarFormText dot-2053).
 * Không đổi API/dữ liệu/logic chọn-gửi (echo Name/Remark khi
 * lưu điểm giữ nguyên), không sửa Shell/globals/docs/lib và
 * component S3. Assertion cũ cần parent cập nhật: dot1562 ghim
 * thân setMessage ChamDiem dạng kiểm trim, dot1584 ghim throw
 * BllxTree dạng kiểm trim, dot1624 ghim throw gửi tin dạng
 * kiểm trim, dot1919 ghim preload zklx qua trimmedCode,
 * dot2053 ghim preload Name qua scalarFormText, mrqc-r50-s3
 * ghim thân hiện lỗi BllxTree/HangMucTypes dạng kiểm trim,
 * mrqc-r60 ghim useState initialZyh dạng kiểm trim. Đỏ sẵn
 * trên nền (git archive HEAD thư mục tạm, cùng bộ 9 file):
 * dot1335×1, dot1562×3, dot1584×1, dot1624×1, dot1919×1,
 * mrqc-r60×1 (nameLabel), mrqc-r70×1; mới đỏ do vòng này:
 * dot2053×1, mrqc-r50-s3×1, mrqc-r60×1 (initialZyh).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const cham = read('src/components/ChamDiemClient.tsx');
const hang = read('src/components/HangMucClient.tsx');
const tin = read('src/components/TinNhanClient.tsx');
const bllx = read('src/components/BllxTree.tsx');
const hangTypes = read('src/components/HangMucTypes.tsx');

describe('MRQC r74 S2 — thông điệp máy chủ/khởi tạo/điền sẵn gạch trần thành fallback có dấu', () => {
  it('ChamDiem: error/message gạch trần lùi fallback, initialZyh gạch trần như vắng mặt', () => {
    expect(cham).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được danh sách loại mẫu bệnh án (HTTP ${res.status})`));",
    );
    expect(cham).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được bảng chấm điểm (HTTP ${res.status})`));",
    );
    expect(cham).toContain("throw new Error(nameLabel(json?.error, 'Lưu điểm chấm thất bại'));");
    expect(cham).toContain(
      "setMessage(`${nameLabel(json.message, 'Đã lưu điểm chấm')} (loại mẫu ${trimmedCode(saveBllx)}, số nhập viện ${trimmedCode(saveZyh)})`);",
    );
    expect(cham).toContain("useState(nameLabel(initialZyh, '') || '01000')");
    expect(cham).not.toContain('json.error.trim()');
    expect(cham).not.toContain('json.message.trim()');
    expect(cham).not.toContain('initialZyh?.trim()');
  });

  it('HangMuc: error/message gạch trần lùi fallback, điền sẵn form sửa trim/chặn gạch', () => {
    expect(hang).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được danh sách loại mẫu bệnh án (HTTP ${res.status})`));",
    );
    expect(hang).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được hạng mục QC (HTTP ${res.status})`));",
    );
    expect(hang).toContain("throw new Error(nameLabel(json?.error, 'Lưu hạng mục thất bại'));");
    expect(hang).toContain(
      "setMessage(`${nameLabel(json.message, 'Đã lưu hạng mục')} (loại mẫu ${trimmedCode(saveBlmbId)})`);",
    );
    expect(hang).toContain("throw new Error(nameLabel(json?.error, 'Xóa hạng mục thất bại'));");
    expect(hang).toContain(
      "setMessage(`${nameLabel(json.message, 'Đã xóa hạng mục')} (hạng mục ${nameLabel(row.Name, '(không rõ tên hạng mục)')})`);",
    );
    // điền sẵn: đệm trim, gạch trần thành trống cho kiểm bắt buộc
    expect(hang).toContain("Name: nameLabel(r.Name, ''),");
    expect(hang).toContain("Bllmbmc: nameLabel(r.Bllmbmc, ''),");
    expect(hang).toContain("zklx: nameLabel(r.zklx, ''),");
    expect(hang).toContain("Remark: nameLabel(r.Remark, ''),");
    expect(hang).not.toContain('json.error.trim()');
    expect(hang).not.toContain('json.message.trim()');
    expect(hang).not.toContain('scalarFormText(r.');
  });

  it('TinNhan: error/message gạch trần lùi fallback, initialXm/initialJzh trim/chặn gạch', () => {
    expect(tin).toContain('throw new Error(nameLabel(json?.error, `${fallback} (HTTP ${res.status})`));');
    expect(tin).toContain(
      "throw new Error(nameLabel(json?.error, `Không tải được danh sách bác sĩ (HTTP ${res.status})`));",
    );
    expect(tin).toContain("throw new Error(nameLabel(json?.error, 'Gửi tin nhắn thất bại'));");
    expect(tin).toContain(
      "setMessage(nameLabel(json.message, 'Gửi tin nhắn kiểm soát chất lượng thành công'));",
    );
    expect(tin).toContain("xm: nameLabel(initialXm, ''),");
    expect(tin).toContain("jzh: nameLabel(initialJzh, ''),");
    expect(tin).not.toContain('json.error.trim()');
    expect(tin).not.toContain('json.message.trim()');
    expect(tin).not.toContain('initialXm ??');
    expect(tin).not.toContain('initialJzh ??');
  });

  it('BllxTree/HangMucTypes: error gạch trần lùi fallback kèm HTTP, thân alert không gạch trần', () => {
    expect(bllx).toContain(
      "throw new Error(nameLabel(json?.error, `Tải dữ liệu thất bại (HTTP ${res.status})`));",
    );
    expect(bllx).toContain("{nameLabel(error, 'Không tải được dữ liệu')}");
    expect(hangTypes).toContain(
      "throw new Error(nameLabel(json?.error ?? '', `Tải dữ liệu thất bại (HTTP ${res.status})`));",
    );
    expect(hangTypes).toContain("{nameLabel(error ?? '', 'Không tải được dữ liệu')}");
    expect(bllx).not.toContain('json.error.trim()');
    expect(hangTypes).not.toContain('json.error.trim()');
  });
});
