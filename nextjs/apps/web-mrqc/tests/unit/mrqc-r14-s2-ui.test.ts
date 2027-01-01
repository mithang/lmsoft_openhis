import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 14 — S2 UI (chỉ src/app, không globals.css): mã thô
 * còn sót sau vòng 12–13.
 *
 * Defect thật:
 * - Mã LẠ (ngoài bảng đã xác minh) bị hiện như TÊN đọc được:
 *   dashboard cách dùng thuốc hiện 'Loại 3' / 'Hiệu lực 2' cho mã
 *   yplx/zt chưa rõ nghĩa; danh sách + chi tiết người dùng hiện
 *   'Trạng thái 7' cho mã zt lạ. Người đọc tưởng đó là tên trạng
 *   thái/loại thật. Sửa thành 'Mã loại …' / 'Mã hiệu lực …' /
 *   'Mã trạng thái …', KHÔNG bịa bảng dịch; mã đã xác minh
 *   (1/2 thuốc tây/đông y, zt 1/0, hiệu lực 1/0) giữ nguyên.
 *   Mã rỗng ở dashboard hiện '—', không hiện 'Mã loại —'.
 * - Nhãn lựa chọn lọc còn tiền tố mã số thô ('1 — Đang nằm viện',
 *   '0 — Chưa gửi'…): mã đã nằm ở value gửi đi, nhãn chỉ cần tên
 *   tiếng Việt có dấu. Bỏ tiền tố, giữ nguyên value.
 * Mẫu 3 giữ nguyên: một xanh #003087, không gradient/nhiều màu,
 * chữ >= 14px, vùng chạm >= 44px, nội dung full màn hình.
 * Residual: Bazt/Fylb/SyncStatus chưa đủ căn cứ mã hay tên (vòng
 * 12–13 đã ghi) nên giữ nguyên; nhãn trong src/components do
 * worker khác; tràn mobile thật do web-checker đo sau build.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const dashboard = read('src/app/page.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
const benhNhan = read('src/app/benh-nhan-trung-tam/page.tsx');
const thongBao = read('src/app/thong-bao/page.tsx');

describe('MRQC r14 S2 — mã lạ phải ghi Mã, không ghi như tên', () => {
  it('dashboard: yplx/zt lạ là Mã loại/Mã hiệu lực, rỗng là —', () => {
    expect(dashboard).toContain("r.yplx ? `Mã loại ${r.yplx}` : '—'");
    expect(dashboard).toContain("r.zt ? `Mã hiệu lực ${r.zt}` : '—'");
    expect(dashboard).not.toContain('`Loại ${r.yplx');
    expect(dashboard).not.toContain('`Hiệu lực ${r.zt');
    // Mã đã xác minh giữ nguyên nghĩa.
    expect(dashboard).toContain("r.yplx === '1' ? 'Thuốc tây' : r.yplx === '2' ? 'Thuốc đông y'");
    expect(dashboard).toContain("r.zt === '1'");
    expect(dashboard).toContain("r.zt === '0' ? 'Ngừng dùng'");
  });

  it('người dùng: zt lạ là Mã trạng thái ở danh sách và chi tiết', () => {
    expect(users).toContain('`Mã trạng thái ${r.zt}`');
    expect(users).not.toContain('`Trạng thái ${r.zt}`');
    expect(userDetail).toContain('`Mã trạng thái ${row.zt}`');
    expect(userDetail).not.toContain('`Trạng thái ${row.zt}`');
    for (const src of [users, userDetail]) {
      expect(src).toContain("'Đang dùng'");
      expect(src).toContain("'Ngừng dùng'");
    }
  });
});

describe('MRQC r14 S2 — nhãn lựa chọn không tiền tố mã số thô', () => {
  it('loại bệnh nhân: nhãn thuần tiếng Việt, value giữ nguyên', () => {
    expect(benhNhan).toContain("{ value: '1', label: 'Đang nằm viện' }");
    expect(benhNhan).toContain("{ value: '2', label: 'Xuất viện' }");
    expect(benhNhan).toContain("{ value: '3', label: 'Ngoại trú' }");
    expect(benhNhan).not.toMatch(/label: '\d+ — /);
  });

  it('trạng thái tin: nhãn thuần tiếng Việt, value giữ nguyên', () => {
    expect(thongBao).toContain("{ value: '0', label: 'Chưa gửi' }");
    expect(thongBao).toContain("{ value: '1', label: 'Đã gửi' }");
    expect(thongBao).toContain("{ value: '2', label: 'Đã đọc' }");
    expect(thongBao).toContain("{ value: '9', label: 'Chờ xử lý' }");
    expect(thongBao).not.toMatch(/label: '\d+ — /);
    // Bảng dịch cột/chi tiết đã xác minh giữ nguyên.
    expect(thongBao).toContain("map: { '0': 'Chưa gửi', '1': 'Đã gửi', '2': 'Đã đọc', '9': 'Chờ xử lý' }");
  });
});

describe('MRQC r14 S2 — mẫu 3 giữ nguyên, không đổi dữ liệu', () => {
  it('một xanh #003087, không gradient, chữ >=14px, chạm >=44px', () => {
    for (const src of [dashboard, users, userDetail, benhNhan, thongBao]) {
      expect(src).not.toMatch(/gradient/);
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])(?:\.[0-9]+)?px\]/);
    }
    expect(dashboard).toContain('bg-[#003087]');
    expect(dashboard).toContain('min-h-[44px]');
    expect(users).toContain('min-h-[44px]');
  });

  it('apiPath/field gửi đi giữ nguyên ở trang đã sửa nhãn', () => {
    expect(benhNhan).toContain('apiPath="/api/qc/benh-nhan-trung-tam"');
    expect(benhNhan).toContain("defaultParams={{ brbz: '1'");
    expect(thongBao).toContain('apiPath="/api/qc/thong-bao/da-gui"');
    expect(thongBao).toContain("name: 'status'");
  });
});
