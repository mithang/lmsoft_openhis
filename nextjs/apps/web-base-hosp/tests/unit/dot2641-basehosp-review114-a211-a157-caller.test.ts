import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2641 review114 slice3 (A211 Staff/GetFormPicture +
 * A157 Project/UpdateProjectMx): audit UI caller thật vs gốc
 * (preview chữ ký dot-2521/2629, Mx panel dot-2520/2625) còn
 * 3 defect empty/error state:
 * (1) A211: base64 canonical nhưng byte không phải jpg/png thật
 *     (vd "AAAA") qua regex rồi gán dzqmImage thành ảnh vỡ lặng
 *     như gốc — phải rơi trạng thái lỗi + tải lại tường minh.
 * (2) A157: tải Mx lỗi (vendor 502) chỉ hiện chữ lỗi, select vẫn
 *     giữ dự án nên chọn lại cùng dự án không kích hoạt onChange
 *     — không đường thử lại ngoài chọn rỗng rồi chọn lại; nút tải
 *     lại chỉ đọc lại Mx, tuyệt đối không gửi lại POST ghi.
 * (3) A157: ứng viên rỗng do từ khóa lọc hết bị báo "không còn
 *     ứng viên từ nguồn" như hết nguồn thật; nút Thêm vào gói
 *     trùng nhãn không phân biệt được bằng trình đọc màn hình
 *     (nút xóa đã có aria-label từ dot-2625).
 * Residual trung thực: upload dzqmUpload/FileUpLoad vẫn chặn,
 * vendor sys_kmglzb/sys_kmglmx vắng + backend chưa deploy 5333
 * — không promote A211/A157 từ slice này.
 */
const staffPreview = readFileSync(
  join(process.cwd(), 'src/app/to-chuc/nhan-vien/StaffSignaturePreview.tsx'),
  'utf8',
);
const mxClient = readFileSync(
  join(process.cwd(), 'src/app/to-chuc/du-an/ProjectMxClient.tsx'),
  'utf8',
);

describe('dot2641 A211 ảnh chữ ký hỏng byte -> lỗi tường minh', () => {
  it('img có onError rơi trạng thái lỗi kèm tải lại, không ảnh vỡ lặng', () => {
    expect(staffPreview).toContain('onError');
    expect(staffPreview).toContain('không hiển thị được');
    expect(staffPreview).toContain('data-testid="staff-picture-retry"');
    // dot-2779: chọn file preview local; vẫn không upload giả/POST ghi.
    expect(staffPreview).toContain('type="file"');
    expect(staffPreview).not.toContain("action: 'Staff_FileUpLoad'");
  });
});

describe('dot2641 A157 Mx error/empty state', () => {
  it('lỗi tải Mx có nút tải lại chỉ-đọc (loadMx), không gửi lại ghi', () => {
    expect(mxClient).toContain('data-testid="project-mx-retry"');
    expect(mxClient).toMatch(/onClick=\{\(\) => void loadMx\(kmdm\)\}/);
    expect(mxClient).toContain('Tải lại chi tiết gói');
  });

  it('ứng viên rỗng do từ khóa phân biệt với hết nguồn + xóa từ khóa', () => {
    expect(mxClient).toContain('Không có ứng viên khớp từ khóa');
    expect(mxClient).toContain('Xóa từ khóa');
    expect(mxClient).toContain('Không còn ứng viên phù hợp từ nguồn');
  });

  it('nút Thêm vào gói có aria-label phân biệt từng ứng viên', () => {
    expect(mxClient).toMatch(/aria-label=\{`Thêm \$\{c\.code\}/);
  });
});
