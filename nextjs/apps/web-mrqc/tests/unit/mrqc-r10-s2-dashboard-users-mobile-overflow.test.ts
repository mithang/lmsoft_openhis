import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 10 — S2 UI (chỉ src/app): tràn ngang/tràn chữ mobile còn
 * sót ở trang tổng quan (src/app/page.tsx) và danh sách người dùng
 * (src/app/nguoi-dung/UsersClient.tsx), cùng họ defect đã sửa ở
 * chấm điểm vòng 9 nhưng hai trang này chưa theo.
 *
 * Nguyên nhân cấu trúc: ô bảng AppTable render chuỗi thô (chi tiết
 * lỗi kết nối, mã/tên cách dùng thuốc; tên nhân viên, tên khoa kèm
 * mã, tên tổ chức, trạng thái) — td của AppTable không có
 * break-words nên chuỗi dài không khoảng trắng ép bảng rộng hơn
 * khung overflow-x-auto, trên mobile phải cuộn ngang mới thấy hết
 * cột. Ô chọn loại thuốc/khoa/số dòng cũng chưa có w-full + min-w-0
 * như mẫu vòng 9 nên lấy bề rộng nội tại theo option dài nhất
 * (tên khoa dài) thay vì co theo cột biểu mẫu.
 *
 * Guard khóa cấu trúc chống tràn: mọi ô chữ dài bọc span
 * break-words + [overflow-wrap:anywhere], ô chọn w-full + min-w-0 +
 * max-w-full, khung gốc/bảng người dùng min-w-0 + max-w-full.
 * Không mất cột/chức năng: đủ cột hai bảng tổng quan + bảng người
 * dùng, đích chạm 44px, chữ >= 14px (text-sm), mẫu 3 một xanh
 * #003087, tiếng Việt có dấu.
 * Residual: tràn thật trên trình duyệt mobile do web-checker vòng 10
 * đo lại sau khi build; EmptyState/ErrorState dùng chung (ui-web,
 * ngoài phạm vi src/app) chưa bẻ dòng mô tả chứa từ khóa dài.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const dashboard = read('src/app/page.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const WRAP = 'className="break-words [overflow-wrap:anywhere]"';

describe('MRQC r10 S2 — tổng quan + người dùng hết tràn ngang mobile', () => {
  it('ô bảng tổng quan bẻ dòng: kết nối 4 ô + cách dùng thuốc 5 ô', () => {
    // Bảng trạng thái kết nối: tên, nguồn, trạng thái, chi tiết lỗi.
    expect(dashboard).toContain(`render: (r) => <span ${WRAP}>{r.name}</span>`);
    expect(dashboard).toContain(`render: (r) => <span ${WRAP}>{r.endpoint}</span>`);
    expect(dashboard).toContain(`render: (r) => <span ${WRAP}>{r.detail}</span>`);
    // Bảng cách dùng thuốc: mã, tên, mã tra nhanh, loại, hiệu lực.
    expect(dashboard).toContain(`render: (r) => <span ${WRAP}>{r.yfCode}</span>`);
    expect(dashboard).toContain(`render: (r) => <span ${WRAP}>{r.yfmc}</span>`);
    expect(dashboard.split(WRAP).length - 1).toBeGreaterThanOrEqual(9);
  });

  it('ô chọn loại thuốc co theo cột biểu mẫu, vẫn 44px và chữ text-base', () => {
    expect(dashboard).toContain(
      'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"',
    );
  });

  it('khung gốc và khung bảng người dùng co được theo viewport', () => {
    expect(users).toContain('<div className="min-w-0 max-w-full">');
    expect(users).toContain('<div className="min-w-0 max-w-full" data-testid="nguoi-dung-table">');
  });

  it('ô chọn khoa/số dòng co theo cột, không lấy bề rộng option dài nhất', () => {
    // Cả hai select (khoa, số dòng/trang) cùng một lớp co giãn.
    expect(
      users.split(
        'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"',
      ).length - 1,
    ).toBe(2);
  });

  it('ô bảng người dùng bẻ dòng: tên, khoa, tổ chức, trạng thái', () => {
    expect(users.split(WRAP).length - 1).toBeGreaterThanOrEqual(4);
    expect(users).toContain(`<span ${WRAP}>{text(r.name)}</span>`);
    expect(users).toContain(`<span ${WRAP}>{r.organizeName?.trim() ? r.organizeName.trim() : '—'}</span>`);
  });

  it('không bề rộng cố định nào vượt viewport mobile 320px', () => {
    for (const src of [dashboard, users]) {
      const fixed = [...src.matchAll(/(?:^|[\s"'`])(?:min-)?w-\[(\d+)px\]/g)].map((m) => Number(m[1]));
      for (const px of fixed) expect(px).toBeLessThanOrEqual(320);
      expect(src).not.toMatch(/w-screen|min-w-max|whitespace-nowrap/);
    }
  });

  it('không mất cột/chức năng, mẫu 3 một xanh, chữ không dưới 14px', () => {
    for (const header of ['Dữ liệu', 'Nguồn dữ liệu', 'Trạng thái', 'Chi tiết', 'Mã', 'Tên cách dùng', 'Mã tra nhanh', 'Loại', 'Hiệu lực']) {
      expect(dashboard).toContain(`header: '${header}'`);
    }
    for (const header of ['Tài khoản', 'Tên nhân viên', 'Khoa', 'Tổ chức', 'Trạng thái', 'Thao tác']) {
      expect(users).toContain(`header: '${header}'`);
    }
    expect(dashboard).toContain('caption="Trạng thái kết nối hệ thống"');
    expect(dashboard).toContain('caption="Danh sách cách dùng thuốc"');
    expect(users).toContain('caption="Danh sách người dùng"');
    expect(users).toContain('Xem chi tiết');
    for (const src of [dashboard, users]) {
      expect(src).toContain('#003087');
      expect(src).not.toMatch(/bg-gradient|teal|emerald/);
      expect(src).not.toContain('text-xs');
    }
  });
});
