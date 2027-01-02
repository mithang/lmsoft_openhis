import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 80 — S2 UI mẫu 3, nền cfe136c6f. Ma trận 47/47 mục
 * hiệu dụng (DCWriter loại trừ), review 80/100. Residual họ
 * nameLabel/gạch trần: vòng 77 chặn mã gạch trần thành mã
 * chọn/gửi ở DonXin/ChamDiem/HangMuc/Drg, vòng 78–79 chặn giá
 * trị bắt buộc gạch trần ở biểu mẫu — nhưng mã gạch trần vẫn
 * thành ĐÍCH LIÊN KẾT ở hai chỗ: PatientSearch suy số nhập
 * viện bằng trimmedCode nên hồ sơ Zyh "-"/" — " (cột char đệm,
 * ô bảng đã hiện "(không rõ số nhập viện)") vẫn mở mục "Hồ sơ
 * đang chọn" ghi "số nhập viện -" kèm 7 liên kết ?zyh=-/jzh=-
 * và aria-label đọc gạch trần, tên Xm gạch trần đi nguyên văn
 * xm=- vào biểu mẫu tin nhắn; ManageBrowse detailLink kiểm
 * requireFields bằng trim() cũ nên trường bắt buộc gạch trần
 * vẫn dựng liên kết chi tiết với tham số "-" (tham số tùy chọn
 * gạch trần cũng đi nguyên văn). Nay cả hai qua nameLabel như
 * nhãn hiển thị: gạch trần như vắng mặt (không mục hồ sơ đang
 * chọn/không liên kết chi tiết, xm gạch trần thành rỗng), mã
 * thật giữ nguyên đã trim. Không đổi API/dữ liệu, không sửa
 * Shell/globals/docs/lib, không màu mới. Assertion cũ cần
 * parent cập nhật (nằm trong test đã đỏ sẵn ở nền, không đỏ
 * mới): dot1928 ghim "const zyh = trimmedCode(selected?.Zyh)",
 * dot1969 ghim encodeURIComponent(trimmedCode(selected.Xm)) —
 * bộ 2 file đó sau 3 đỏ/11 xanh, nền cfe136c6f cũng 3 đỏ/11
 * xanh đúng cùng 3 test. Regression họ S2 (81 file): 132
 * đỏ/392 xanh; nền git archive cùng bộ trừ test này (80 file):
 * 132 đỏ/389 xanh — chênh đúng 3 xanh của test này, 132 đỏ
 * sẵn giữ nguyên.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const patient = read('src/components/PatientSearch.tsx');
const manage = read('src/components/ManageBrowse.tsx');

describe('MRQC r80 S2 — mã gạch trần không còn thành đích liên kết (PatientSearch/ManageBrowse)', () => {
  it('PatientSearch: số nhập viện gạch trần như vắng mặt, không mục hồ sơ đang chọn/liên kết ?zyh=-', () => {
    expect(patient).toContain("const zyh = nameLabel(selected?.Zyh, '');");
    expect(patient).not.toContain('const zyh = trimmedCode(selected?.Zyh);');
  });

  it('PatientSearch: tên gạch trần không đi nguyên văn xm=- vào biểu mẫu tin nhắn', () => {
    expect(patient).toContain("xm=${encodeURIComponent(nameLabel(selected.Xm, ''))}");
    expect(patient).not.toContain('encodeURIComponent(trimmedCode(selected.Xm))');
  });

  it('ManageBrowse: detailLink trường bắt buộc gạch trần không dựng liên kết, tham số qua nameLabel', () => {
    expect(manage).toContain("const str = (v: unknown) => (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) ? nameLabel(v, '') : '');");
    expect(manage).not.toContain("const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');");
    // Kiểm bắt buộc + dựng tham số vẫn dùng str() đã chuẩn hóa.
    expect(manage).toContain("if (detailLink.requireFields.some((f) => str(selected[f]) === '')) return null;");
    expect(manage).toContain('Object.entries(detailLink.params).map(([param, field]) => [param, str(selected[field])])');
  });
});
