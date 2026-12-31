import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 1 — S3 tiếp cận (a11y), chỉ components + test mới.
 * Khuyết thật đo trên nền e0b119410:
 * (1) SysConfigClient: dòng bảng chỉ chọn được bằng chuột (tr onClick,
 *     cursor-pointer) — bàn phím/trình đọc màn hình không tới được thao
 *     tác "điền sẵn cấu hình", dù hướng dẫn ghi "Bấm 1 dòng ở bảng".
 * (2) DonXinClient/TinNhanClient: nút lọc trạng thái chỉ phân biệt
 *     đang chọn bằng màu (bg-teal-700), không có aria-pressed — trình
 *     đọc màn hình không biết bộ lọc nào đang áp dụng; cũng thiếu
 *     vòng focus-visible rõ.
 * (3) DonXinClient: ô chọn đơn h-5 w-5 (20px) — vùng chạm dưới 44px.
 * (4) DrgGroupForm: ô số hồ sơ + 2 nút chạy nhóm py-2 text-sm
 *     (~36px, dưới 44px) và không có vòng focus-visible.
 * (5) HangMucTypes: liên kết "Xem cây…" inline ~20px, dưới 44px,
 *     không vòng focus-visible.
 * (6) UnreadNoticeBadge: aria-label đặt trên span thường (không role)
 *     bị trình đọc màn hình bỏ qua — tên truy cập của liên kết chỉ
 *     còn "(n)" khó hiểu; cần chữ sr-only + ẩn phần trang trí.
 * (7) HangMucClient: mọi dòng đều có nút "Sửa"/"Xóa" trùng tên truy
 *     cập, không phân biệt hạng mục nào; thiếu vòng focus-visible.
 * Sửa tối thiểu theo mẫu 3: xanh đậm #003087 + trắng, vòng
 * focus-visible 2px #003087, vùng chạm tối thiểu 44px. Không đổi
 * nghiệp vụ/payload/điều hướng.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const sysConfig = read('src/components/SysConfigClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');
const badge = read('src/components/UnreadNoticeBadge.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r1 S3 a11y — components', () => {
  it('SysConfig: chọn dòng cấu hình bằng nút thật 44px, tên truy cập theo mã, focus mẫu 3', () => {
    expect(sysConfig).toContain('aria-label={`Chọn cấu hình ${text(row.Code)} để sửa`}');
    expect(sysConfig).toContain('min-h-[44px] min-w-[44px]');
    expect(sysConfig).toContain(FOCUS);
    // Tiêu đề cột khai scope cho trình đọc màn hình gắn cột đúng.
    expect(sysConfig).toContain('<th key={h} scope="col"');
  });

  it('nút lọc trạng thái báo aria-pressed + focus-visible (Đơn xin, Tin nhắn)', () => {
    expect(donXin).toContain('aria-pressed={status === s.value}');
    expect(tinNhan).toContain('aria-pressed={status === s.value}');
    expect(donXin).toContain(FOCUS);
    expect(tinNhan).toContain(FOCUS);
  });

  it('ô chọn đơn có vùng chạm 44px quanh ô kiểm', () => {
    expect(donXin).toContain('inline-flex min-h-[44px] min-w-[44px] items-center justify-center');
    expect(donXin).not.toContain('className="h-5 w-5"\n                  />\n                ) : (');
  });

  it('DRG: ô nhập + 2 nút chạy nhóm tối thiểu 44px, xanh mẫu 3, focus-visible', () => {
    expect(drg).toContain('min-h-[44px] w-48');
    expect(drg.match(/min-h-\[44px\] rounded-md bg-\[#003087\]/g)?.length).toBe(2);
    expect(drg).toContain(FOCUS);
    expect(drg).not.toContain('rounded-md bg-teal-700 px-4 py-2');
  });

  it('liên kết cây loại mẫu bệnh án tối thiểu 44px + focus-visible mẫu 3', () => {
    expect(hangMucTypes).toContain('inline-flex min-h-[44px] items-center');
    expect(hangMucTypes).toContain('text-[#003087]');
    expect(hangMucTypes).toContain(FOCUS);
  });

  it('badge chưa đọc: chữ sr-only cho trình đọc màn hình, số trang trí aria-hidden', () => {
    expect(badge).toContain('<span className="sr-only">{count} tin chưa đọc</span>');
    expect(badge).toContain('aria-hidden="true"');
    expect(badge).not.toContain('aria-label={`${count} tin chưa đọc`}');
  });

  it('nút Sửa/Xóa hạng mục có tên truy cập riêng theo hạng mục + focus-visible', () => {
    expect(hangMuc).toContain('aria-label={`Sửa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}'); // r10 S3: thêm mã phân biệt dòng trùng tên
    expect(hangMuc).toContain('aria-label={`Xóa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}');
    expect(hangMuc).toContain(FOCUS);
  });
});
