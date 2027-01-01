import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 37 — S2 UI mẫu 3, chỉ src/components.
 * Rà tại nền bae57cb5e: ManageBrowse đã sửa ở vòng 29 (ô bảng trả
 * chuỗi thô khiến chuỗi liền dài ép bảng phình trên mobile) nhưng
 * ba component anh em dùng cùng mẫu cellValueNode thì chưa:
 * - SsoAdminGrids: cellValueNode trả chuỗi thô vào AppTable (ô td
 *   dùng chung không có lớp bẻ chuỗi) — tài khoản/họ tên/mô tả
 *   chuỗi liền dài (email, mã, đường dẫn) ép cột, đẩy cột còn lại
 *   ra ngoài màn hình hẹp, bảng phải cuộn ngang thừa.
 * - TinNhanClient: cùng lỗi ở hai bảng tin chờ xử lý/đã gửi —
 *   tiêu đề/nội dung phản hồi/người nhận chuỗi liền dài ép bảng.
 * - SysConfigClient: cellValueNode trả chuỗi thô; các td tự mang
 *   [overflow-wrap:anywhere] trừ ô Tên chỉ có break-words —
 *   overflow-wrap: break-word không thu nhỏ bề ngang tối thiểu
 *   (min-content) của ô bảng như anywhere, nên tên cấu hình
 *   chuỗi liền dài vẫn ép bảng phình ngang trên mobile.
 * Sửa: cellValueNode của cả ba bọc span break-words +
 * [overflow-wrap:anywhere] như ManageBrowse vòng 29 — anywhere
 * trên span thu min-content của ô chứa, kể cả ô Tên cấu hình.
 * Ô rỗng vẫn gạch cho mắt +
 * chữ ẩn "Không có dữ liệu"; ô nhập của ba màn đã min-h 44px +
 * text-base (16px) nên iOS không tự phóng to, khóa regression.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, không
 * gradient/đa màu trang trí, tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const sso = read('src/components/SsoAdminGrids.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const browse = read('src/components/ManageBrowse.tsx');

const SPAN = '<span className="break-words [overflow-wrap:anywhere]">{s}</span>';

describe('MRQC r37 S2 — ô bảng chuỗi liền không ép tràn mobile', () => {
  it('tiền lệ ManageBrowse vòng 29: cellValueNode bọc span anywhere', () => {
    expect(browse).toContain(SPAN);
  });

  it('SsoAdminGrids cellValueNode bọc span anywhere, không trả chuỗi thô', () => {
    expect(sso).toContain(SPAN);
    expect(sso).not.toContain(') : (\n    s\n  );');
  });

  it('TinNhanClient cellValueNode bọc span anywhere, không trả chuỗi thô', () => {
    expect(tinNhan).toContain(SPAN);
    expect(tinNhan).not.toContain(') : (\n    s\n  );');
  });

  it('SysConfigClient cellValueNode bọc span anywhere, không trả chuỗi thô', () => {
    expect(sysConfig).toContain(SPAN);
    expect(sysConfig).not.toContain(') : (\n    s\n  );');
  });

  it('ô Tên cấu hình đi qua cellValueNode nên giá trị nằm trong span anywhere', () => {
    // td Tên chỉ break-words trần (break-word không thu min-content);
    // span anywhere của cellValueNode mới là lớp thu bề ngang tối thiểu.
    expect(sysConfig).toContain(
      '<td className="break-words px-3 py-2">{cellValueNode(text(row.Name))}</td>',
    );
    expect(sysConfig).toContain(SPAN);
  });
});

describe('MRQC r37 S2 — ô rỗng, đích chạm, chữ nhập khóa regression', () => {
  it('ô rỗng vẫn gạch cho mắt, chữ tiếng Việt cho trình đọc ở cả ba màn', () => {
    for (const src of [sso, tinNhan, sysConfig]) {
      expect(src).toContain('<span aria-hidden="true">—</span>');
      expect(src).toContain('<span className="sr-only">Không có dữ liệu</span>');
    }
  });

  it('ô nhập ba màn min-h 44px và chữ 16px (text-base)', () => {
    for (const src of [sso, tinNhan, sysConfig]) {
      expect(src).toContain('min-h-[44px] w-full min-w-0 max-w-full');
      expect(src).toContain('px-3');
      expect(src).toMatch(/text-base/);
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-5])px\]/);
    }
  });

  it('mẫu 3: một xanh #003087, không gradient', () => {
    for (const src of [sso, tinNhan, sysConfig]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('gradient');
    }
  });
});
