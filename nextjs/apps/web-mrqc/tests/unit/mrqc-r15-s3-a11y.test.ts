import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 15 — S3 tiếp cận (a11y), chỉ src/components + test này
 * (nền V2.2 aa18e5ebc). Cụm khuyết thật: tham chiếu ARIA trỏ tới
 * phần tử không tồn tại / id không hợp lệ.
 * 1) Shell: id danh mục thả xuống dựng từ tên nhóm tiếng Việt có
 *    dấu cách ("Hồ sơ QC", "Danh mục bệnh án"...) — id HTML không
 *    được chứa khoảng trắng và aria-controls (danh sách IDREF tách
 *    bằng khoảng trắng) bị tách thành các token không tồn tại nên
 *    trình đọc màn hình không lần được nút nhóm tới danh mục của
 *    nó. Residual này đã ghi từ vòng 9, nay sửa: slug ASCII ổn định
 *    theo thứ tự nhóm, id và aria-controls dùng chung một slug.
 * 2) aria-controls trỏ tới vùng chưa render: danh mục Shell khi
 *    đang đóng, danh sách mẫu cây loại mẫu khi đang thu gọn, vùng
 *    chi tiết cây loại mẫu/ManageBrowse khi chưa chọn dòng (hoặc
 *    chọn dòng khác), tabpanel thông báo của tab không active
 *    (panel không mount để khỏi tải thừa) — mọi nút đều khai
 *    aria-controls tới id vắng mặt trong DOM. Sửa: chỉ khai
 *    aria-controls khi vùng đích đang thật sự render; aria-expanded/
 *    aria-pressed/aria-selected vẫn nói trạng thái như cũ.
 * 3) Landmark tìm kiếm ChamDiemClient role="search" chưa có tên
 *    (sót họ vòng 9: ManageBrowse/hồ sơ/nhân viên/hạng mục đã có
 *    tên, chấm điểm lúc đó thuộc slice khác) — duyệt landmark chỉ
 *    nghe "search" không phân biệt được.
 * Giữ nguyên nghiệp vụ/payload/testid, mẫu 3 một xanh #003087,
 * tiếng Việt có dấu, đích chạm 44px không đổi.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test chỉ khóa cấu trúc ARIA/id, không chứng
 * minh trải nghiệm đọc màn hình.
 * Residual khi merge (test cũ khóa nguyên văn, ngoài phạm vi slice):
 * mrqc-r4-s3-a11y dòng 133–134 khóa aria-controls/id theo
 * `mrqc-nav-group-${g.name}`; mrqc-r8-s3-a11y dòng 64 khóa
 * aria-controls vô điều kiện của cây loại mẫu, dòng 69 đếm 3 lần
 * aria-controls="mrqc-bllx-detail", dòng 75 khóa
 * aria-controls={detailId} vô điều kiện; dot1629-mrqc-residual
 * dòng 127 khóa aria-controls="notice-panel-chua-doc" vô điều
 * kiện — parent cập nhật các assertion này sang dạng điều kiện.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const shell = comp('Shell.tsx');
const bllxTree = comp('BllxTree.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const noticeTabs = comp('NoticeTabs.tsx');
const chamDiem = comp('ChamDiemClient.tsx');

describe('MRQC r15 S3 a11y — Shell: id danh mục là slug ASCII, aria-controls không tách token', () => {
  it('tên nhóm vẫn có dấu cách cho mắt, nhưng id không dựng từ tên nhóm nữa', () => {
    // Tiền đề khuyết: tên nhóm hiển thị chứa khoảng trắng + dấu.
    expect(shell).toContain("group: 'Hồ sơ QC'");
    expect(shell).toContain("group: 'Danh mục bệnh án'");
    expect(shell).not.toContain('mrqc-nav-group-${g.name}');
  });

  it('slug ổn định theo thứ tự nhóm; id và aria-controls dùng chung slug, chỉ khai khi mở', () => {
    expect(shell).toContain('slug: `mrqc-nav-group-${index}`');
    expect(shell).toContain('aria-controls={open ? g.slug : undefined}');
    expect(shell).toContain('<ul id={g.slug}');
    // Trạng thái mở/đóng vẫn do aria-expanded nói.
    expect(shell).toContain('aria-expanded={open}');
  });
});

describe('MRQC r15 S3 a11y — aria-controls chỉ khi vùng đích đang render', () => {
  it('cây loại mẫu: nút mở/thu chỉ trỏ danh sách mẫu khi đang mở', () => {
    expect(bllxTree).toContain(
      'aria-controls={isOpen ? `mrqc-bllx-templates-${node.nodeIndex}` : undefined}',
    );
    expect(bllxTree).toContain('id={`mrqc-bllx-templates-${node.nodeIndex}`}');
    expect(bllxTree).toContain('aria-expanded={isOpen}');
  });

  it('cây loại mẫu: 3 nút Xem chỉ trỏ vùng chi tiết khi dòng đó đang chọn', () => {
    expect(bllxTree).toContain(
      "aria-controls={selectedType === node.type ? 'mrqc-bllx-detail' : undefined}",
    );
    expect(
      bllxTree.split("aria-controls={selectedTemplate === tpl ? 'mrqc-bllx-detail' : undefined}")
        .length - 1,
    ).toBe(2);
    expect(bllxTree).not.toContain('aria-controls="mrqc-bllx-detail"');
    expect(bllxTree).toContain('id="mrqc-bllx-detail"');
  });

  it('ManageBrowse: nút Xem chỉ trỏ vùng chi tiết khi dòng đó đang chọn', () => {
    expect(manageBrowse).toContain('const detailId = useId();');
    expect(manageBrowse).toContain('aria-controls={selected === row ? detailId : undefined}');
    expect(manageBrowse).not.toContain('aria-controls={detailId}');
    expect(manageBrowse).toContain('id={detailId}');
  });

  it('tab thông báo: chỉ tab active khai aria-controls tới tabpanel đang mount', () => {
    expect(noticeTabs).toContain(
      "aria-controls={tab === 'chua-doc' ? 'notice-panel-chua-doc' : undefined}",
    );
    expect(noticeTabs).toContain(
      "aria-controls={tab === 'cho-xu-ly' ? 'notice-panel-cho-xu-ly' : undefined}",
    );
    expect(noticeTabs).not.toContain('aria-controls="notice-panel-');
    expect(noticeTabs).toContain('role="tabpanel" id="notice-panel-chua-doc"');
    expect(noticeTabs).toContain('role="tabpanel" id="notice-panel-cho-xu-ly"');
  });
});

describe('MRQC r15 S3 a11y — landmark tìm kiếm chấm điểm có tên', () => {
  it('form role=search của chấm điểm khai aria-label phân biệt được', () => {
    expect(chamDiem).toContain('role="search"');
    expect(chamDiem).toContain(
      'aria-label="Biểu mẫu tải bảng chấm điểm kiểm soát chất lượng"',
    );
  });
});
