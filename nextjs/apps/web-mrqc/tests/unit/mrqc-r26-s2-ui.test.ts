import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 26 — S2 UI (chỉ src/app, trừ globals.css). Defect thật
 * còn sót sau vòng 25, đối chiếu chuẩn mẫu 3 của các màn anh em:
 * - Hai liên kết điều hướng duy nhất trong src/app còn thiếu
 *   chuẩn liên kết của portal (đích chạm 44px, gạch chân thường
 *   trực, vòng focus #003087): "Mở cây chọn người dùng…" ở
 *   /nguoi-dung và "Quay lại danh sách người dùng hệ thống" ở
 *   /nguoi-dung/chon chỉ có hover:underline — chạm mobile nhỏ,
 *   Tab tới không thấy vòng focus, không hover thì không nhận ra
 *   là liên kết. Mọi liên kết anh em (nhật ký, cài đặt, hộp tin,
 *   xem trước, thông tin cá nhân…) đều inline-flex min-h-[44px]
 *   underline + focus-visible.
 * - Giá trị rỗng "—" trần bị trình đọc màn hình đọc thành dấu
 *   gạch: vòng 23 S3 đã sửa Field ở chi tiết người dùng và
 *   ManageBrowse (aria-hidden + sr-only "Không có dữ liệu")
 *   nhưng sót Field của /thong-tin-ca-nhan (mọi trường hồ sơ/
 *   phiên trống), ô Mã tra nhanh/Loại/Hiệu lực của bảng cách
 *   dùng thuốc ở trang tổng quan, và cột Tài khoản trống/Thao
 *   tác của bảng người dùng.
 * - Checkbox cây chọn người dùng: tên rỗng/trắng thì chữ hiện
 *   "Chưa có tên" nhưng aria-label vẫn ghép tên thô thành
 *   "Chọn người dùng  (mã)" — nhãn đọc lệch chữ hiện.
 * Residual (bị test vòng trước ghim nguyên văn, ngoài phạm vi
 * vòng này chỉ được thêm test mới): ô Mã/Tên cách dùng thuốc
 * (r10), cột Tên nhân viên/Khoa/Tổ chức + aria-label chi tiết
 * (r2/r3/r10/r17), tài khoản trống ở /chon-co-so (r15), nút
 * "Bỏ chọn" 32px (r23). Cần vòng sau sửa cả test ghim rồi mới
 * nâng các chỗ này.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, chữ ≥14px,
 * tiếng Việt có dấu, không tràn ngang mobile.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const usersPage = read('src/app/nguoi-dung/page.tsx');
const selectorPage = read('src/app/nguoi-dung/chon/page.tsx');
const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');
const personal = read('src/app/thong-tin-ca-nhan/page.tsx');
const dashboard = read('src/app/page.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');

const LINK =
  'inline-flex min-h-[44px] max-w-full items-center break-words font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r26 S2 — liên kết điều hướng người dùng theo chuẩn mẫu 3', () => {
  it('cả hai liên kết có đích chạm 44px, gạch chân và vòng focus', () => {
    expect(usersPage).toContain(`className="${LINK}"`);
    expect(usersPage).toContain('Mở cây chọn người dùng theo tổ chức/khoa');
    expect(selectorPage).toContain(`className="${LINK}"`);
    expect(selectorPage).toContain('Quay lại danh sách người dùng hệ thống');
  });

  it('không còn liên kết chỉ hover:underline trong hai trang', () => {
    expect(usersPage).not.toContain('hover:underline');
    expect(selectorPage).not.toContain('hover:underline');
  });
});

describe('MRQC r26 S2 — giá trị rỗng đọc rõ là không có dữ liệu', () => {
  it('Field thông tin cá nhân bọc "—" như chi tiết người dùng vòng 23', () => {
    expect(personal).toContain("value === '—'");
    expect(personal).toContain('<span aria-hidden="true">—</span>');
    expect(personal).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });

  it('ô trống bảng cách dùng thuốc qua dashAware, giữ nhãn mã đã xác minh', () => {
    expect(dashboard).toContain('function dashAware(value: string)');
    expect(dashboard).toContain('{dashAware(r.py ?? \'—\')}');
    expect(dashboard).toContain("r.yplx ? `Mã loại ${r.yplx}` : '—'");
    expect(dashboard).toContain("r.zt ? `Mã hiệu lực ${r.zt}` : '—'");
    expect(dashboard).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });

  it('bảng người dùng: tài khoản trống và cột Thao tác trống qua dashAware', () => {
    expect(users).toContain('function dashAware(value: string)');
    expect(users).toContain('dashAware(text(r.account))');
    expect(users).toContain("dashAware('—')");
    expect(users).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });
});

describe('MRQC r26 S2 — nhãn checkbox cây chọn người dùng khớp chữ hiện', () => {
  it('tên rỗng/trắng đọc là Chưa có tên trong aria-label', () => {
    expect(selector).toContain(
      "aria-label={`Chọn người dùng ${node.text?.trim() ? node.text : 'Chưa có tên'}${node.code ? ` (${node.code})` : ''}`}",
    );
    expect(selector).not.toContain('aria-label={`Chọn người dùng ${node.text}');
  });
});
