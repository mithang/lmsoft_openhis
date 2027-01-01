import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 63 — S2 UI mẫu 3 (top bar xanh đậm #003087, menu
 * ngang, trắng, không gradient/màu mè), nền f4edab96b.
 *
 * Truy vết console mờ "JSHandle@object" khi bấm nhóm "Hồ sơ QC"
 * (tái hiện vòng 60–62, sweep /ho-so console=0): rà toàn bộ
 * component client khu vực điều hướng/menu/Hồ sơ QC + packages
 * ui-web/i18n — KHÔNG có console.log/debug/warn/error nào phía
 * client, nút nhóm chỉ setOpenGroup, lỗi fetch đều vào state
 * (không nuốt, không log object). console.* duy nhất trong app là
 * server route sso-adopt (chuỗi đã làm sạch) và logger mặc định
 * của api-client phía server, không component client nào import.
 * "JSHandle@object" là cách Playwright in một đối số object của
 * console message khi sweep chỉ lấy msg.text() — không tái hiện
 * được từ code app; ghim guard chống console.* lọt vào client để
 * vòng sau phân biệt được nguồn (framework/dev overlay/sweep).
 *
 * Khiếm khuyết UI thật cùng khu vực thay thế: Shell hiện tên/mã
 * tổ chức và mã tài khoản nguyên văn đệm khoảng trắng (cột char),
 * tổ chức rỗng hiện "—" trần; ToanVanHoSo (Xem trước hồ sơ)
 * blmc toàn khoảng trắng vẫn truthy nên tiêu đề/aria-label nút In
 * dính hậu tố trắng, meta hiện nguyên đệm. Nay trim trước khi
 * hiện, rỗng thành fallback tiếng Việt có dấu.
 *
 * Assertion cũ cần parent cập nhật: mrqc-r34-s2-ui ghim
 * displayUserCode nguyên văn + dòng tổ chức "—" trần của Shell;
 * mrqc-r21-s3-a11y/mrqc-r30-s3-a11y/mrqc-r59-s3-a11y ghim tiêu
 * đề/aria-label blmc nguyên văn của ToanVanHoSo.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const shell = read('src/components/Shell.tsx');
const toanVan = read('src/components/ToanVanHoSo.tsx');

const CLIENT_COMPONENTS = [
  'src/components/Shell.tsx',
  'src/components/PatientSearch.tsx',
  'src/components/ToanVanHoSo.tsx',
  'src/components/ChamDiemClient.tsx',
  'src/components/HangMucClient.tsx',
  'src/components/HangMucTypes.tsx',
  'src/components/DonXinClient.tsx',
  'src/components/TinNhanClient.tsx',
  'src/components/UnreadNoticeBadge.tsx',
  'src/components/LogoutButton.tsx',
];

describe('MRQC r63 S2 — truy vết JSHandle@object + nhãn đệm/rỗng khu vực menu/Hồ sơ QC', () => {
  it('không console.* phía client khu vực điều hướng/Hồ sơ QC (guard nguồn JSHandle@object)', () => {
    for (const file of CLIENT_COMPONENTS) {
      const src = read(file);
      expect(src, file).not.toMatch(/console\.(log|debug|info|warn|error|trace)\s*\(/);
      expect(src, file).not.toContain('debugger');
    }
    // Nút nhóm "Hồ sơ QC" chỉ mở/đóng danh mục, không log/không fetch.
    expect(shell).toContain('onClick={() => setOpenGroup(open ? null : g.name)}');
    expect(shell).toContain("{ href: '/ho-so', label: 'Danh sách hồ sơ', group: 'Hồ sơ QC' }");
  });

  it('Shell: mã tài khoản trim đệm trước khi hiện/gắn aria-label', () => {
    expect(shell).toContain(
      "const displayUserCode = userCode.trim() ? userCode.trim() : 'Chưa có mã tài khoản';",
    );
    expect(shell).not.toContain(
      "const displayUserCode = userCode.trim() ? userCode : 'Chưa có mã tài khoản';",
    );
  });

  it('Shell: tổ chức hiện tại trim đệm, rỗng thành fallback có dấu thay "—" trần', () => {
    expect(shell).toContain(
      "realMenu.organizeName?.trim() ? realMenu.organizeName.trim() : realMenu.organizeId?.trim() ? realMenu.organizeId.trim() : '(không rõ tổ chức hiện tại)'",
    );
    expect(shell).not.toContain(
      "realMenu.organizeName?.trim() ? realMenu.organizeName : realMenu.organizeId?.trim() ? realMenu.organizeId : '—'",
    );
  });

  it('ToanVanHoSo: blmc trim — toàn khoảng trắng không dính hậu tố trắng vào tiêu đề/nút In', () => {
    expect(toanVan).toContain("const recordName = data?.meta.blmc?.trim() ? data.meta.blmc.trim() : '';");
    expect(toanVan).toContain("Toàn văn hồ sơ{recordName ? `: ${recordName}` : ''}");
    expect(toanVan).toContain("aria-label={`In hồ sơ — toàn văn${recordName ? ` ${recordName}` : ''}`}");
    expect(toanVan).not.toContain('data?.meta.blmc ?');
  });

  it('ToanVanHoSo: meta trim đệm khi hiện, rỗng giữ gạch + chữ sr-only (mẫu S3)', () => {
    expect(toanVan).toContain('return v.trim() ? (\n    v.trim()\n  ) : (');
    expect(toanVan).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });
});
