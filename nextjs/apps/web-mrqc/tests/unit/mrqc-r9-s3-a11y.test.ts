import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 9 — S3 tiếp cận (a11y), components + src/app trừ
 * ChamDiemClient/trang cham-diem (S2), globals.css, src/lib, docs
 * (nền e674628c6). Khuyết thật còn lại sau vòng 1–8 S3:
 * 1) Mất focus bàn phím: Escape đóng menu ngang khi focus đang ở
 *    liên kết trong danh mục thì nút/liên kết biến mất, focus rơi về
 *    body; Tab ra khỏi thanh menu danh mục vẫn mở che nội dung. Nút
 *    Đóng chi tiết (ManageBrowse, cây loại mẫu) và Hủy sửa hạng mục
 *    tự tháo khỏi DOM nên focus cũng rơi về body; bấm Sửa hạng mục
 *    nạp biểu mẫu ở dưới mà focus/tiêu đề sửa không được thông báo.
 * 2) Nút Xem chi tiết ManageBrowse khai aria-pressed nhưng bấm lại
 *    dòng đang chọn không đóng được (pressed nói dối trạng thái).
 * 3) Landmark tìm kiếm chưa có tên: ManageBrowse (nhiều khung cùng
 *    trang /thong-bao), hồ sơ, nhân viên theo chức vụ, hạng mục —
 *    trình đọc màn hình duyệt landmark chỉ nghe "search" trùng nhau.
 * 4) Năm trường bắt buộc của biểu mẫu hạng mục không có dấu * nhìn
 *    thấy + chữ sr-only như biểu mẫu gửi tin đã sửa vòng 8.
 * 5) Menu hệ thống quản trị trong Shell dùng h2/h3 nằm TRƯỚC h1 của
 *    trang trong DOM — thứ tự tiêu đề sai; đổi thành đoạn văn cùng
 *    lớp hiển thị, section vẫn giữ aria-label theo nhóm.
 * Giữ nguyên nghiệp vụ/payload/thông báo/testid, mẫu 3 một xanh
 * #003087, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/landmark.
 * Residual cho parent (test vòng trước khóa nguyên văn, ngoài phạm
 * vi slice này): aria-invalid đúng trường ở đăng nhập/cấu hình,
 * tên Sửa/Xóa hạng mục thêm mã, id menu ngang chứa dấu cách theo
 * tên nhóm (aria-controls bị tách token).
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const shell = comp('Shell.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const bllxTree = comp('BllxTree.tsx');
const hangMuc = comp('HangMucClient.tsx');
const patient = comp('PatientSearch.tsx');
const staff = comp('StaffByDuty.tsx');

describe('MRQC r9 S3 a11y — Shell: Escape trả focus, Tab ra ngoài đóng menu, thứ tự tiêu đề', () => {
  it('Escape đóng danh mục và trả focus về nút nhóm; focus rời thanh menu thì đóng', () => {
    expect(shell).toContain('const groupButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});');
    expect(shell).toContain('groupButtonRefs.current[openGroup]?.focus();');
    expect(shell).toContain('ref={(el) => { groupButtonRefs.current[g.name] = el; }}');
    expect(shell).toContain('onBlur={(e) => {');
    expect(shell).toContain('if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenGroup(null);');
  });

  it('menu hệ thống quản trị không dùng h2/h3 trước h1 của trang', () => {
    expect(shell).not.toContain('<h2');
    expect(shell).not.toContain('<h3');
    expect(shell).toContain('aria-label={`Nhóm ${s.workspace}`}');
  });
});

describe('MRQC r9 S3 a11y — chi tiết: aria-pressed đúng, Đóng trả focus', () => {
  it('ManageBrowse: bấm lại dòng đang chọn thì đóng, Đóng trả focus về nút Xem', () => {
    expect(manageBrowse).toContain('const detailTriggerRef = useRef<HTMLButtonElement | null>(null);');
    expect(manageBrowse).toContain('detailTriggerRef.current = e.currentTarget;');
    expect(manageBrowse).toContain('setSelected(selected === row ? null : row);');
    expect(manageBrowse).toContain('detailTriggerRef.current?.focus();');
  });

  it('cây loại mẫu: 3 nút Xem ghi nút kích hoạt, Đóng trả focus về đúng nút đó', () => {
    expect(bllxTree).toContain('const detailTriggerRef = useRef<HTMLButtonElement | null>(null);');
    expect(bllxTree.split('detailTriggerRef.current = e.currentTarget;').length - 1).toBe(3);
    expect(bllxTree).toContain('detailTriggerRef.current?.focus();');
  });
});

describe('MRQC r9 S3 a11y — landmark tìm kiếm có tên riêng', () => {
  it('ManageBrowse/hồ sơ/nhân viên/hạng mục đều khai tên biểu mẫu tìm kiếm', () => {
    expect(manageBrowse).toContain('aria-label={`Biểu mẫu tìm kiếm: ${caption}`}');
    expect(patient).toContain('aria-label="Biểu mẫu tìm kiếm hồ sơ chờ kiểm soát chất lượng"');
    expect(staff).toContain('aria-label="Biểu mẫu tìm kiếm nhân viên theo chức vụ"');
    expect(hangMuc).toContain('aria-label="Biểu mẫu tải hạng mục theo loại mẫu bệnh án"');
  });
});

describe('MRQC r9 S3 a11y — hạng mục: dấu bắt buộc + focus khi sửa/hủy sửa', () => {
  it('5 trường bắt buộc có dấu * cho mắt và chữ sr-only cho trình đọc màn hình', () => {
    expect(hangMuc.split('<span aria-hidden="true"> *</span>').length - 1).toBe(5);
    expect(hangMuc.split('<span className="sr-only"> (bắt buộc)</span>').length - 1).toBe(5);
  });

  it('bấm Sửa chuyển focus tới tiêu đề sửa, Hủy sửa trả focus về nút Sửa của dòng', () => {
    expect(hangMuc).toContain('const editTriggerRef = useRef<HTMLButtonElement | null>(null);');
    expect(hangMuc).toContain('const editHeadingRef = useRef<HTMLHeadingElement | null>(null);');
    expect(hangMuc).toContain('editTriggerRef.current = e.currentTarget;');
    expect(hangMuc).toContain('editHeadingRef.current?.focus();');
    expect(hangMuc).toContain('editTriggerRef.current?.focus();');
    expect(hangMuc).toContain('tabIndex={-1}');
    expect(hangMuc).toContain('focus-visible:outline-[#003087]');
  });
});
