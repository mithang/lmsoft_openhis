import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 66 — S2 UI mẫu 3 (top bar xanh đậm #003087, menu
 * ngang, không sidebar, trắng chủ đạo, một màu xanh, không
 * gradient/thẻ nhiều màu), nền 6e37f4635. Ma trận 47/47, review
 * 66/100.
 * Residual họ nameLabel/gạch trần "-" (vòng 64 chốt "-" là
 * placeholder ở BlockedPanel/OrgSwitchList/HangMucTypes, vòng 65
 * ở StaffByDuty/SsoAdminGrids) còn sót ở hai màn vòng 63 S2 mới
 * trim/rỗng, chưa chặn gạch trần:
 * - Shell: mã tài khoản "-"/"—" (kể cả đệm " - ", cột char hệ
 *   gốc) hiện nguyên gạch ở header + aria-label thay "Chưa có mã
 *   tài khoản"; tên tổ chức placeholder chặn mã tổ chức thật ở
 *   organizeId (hiện gạch dù có mã, như ô Khoa StaffByDuty vòng
 *   65); tên mục gốc/mục con menu hệ thống kiểm trim nhưng hiện
 *   nguyên văn đệm khoảng trắng, gạch trần hiện nguyên gạch thay
 *   fallback "Chưa có tên mục (gốc)".
 * - ToanVanHoSo: blmc "-"/"—" dính hậu tố gạch vào tiêu đề +
 *   aria-label nút In; meta Số nhập viện/Mã loại mẫu placeholder
 *   chặn tham số zyh/bllx thật của URL (vòng 41 mới lùi khi meta
 *   trắng); meta Người lập/Ngày lập "-" hiện gạch trần không có
 *   chữ sr-only "Không có dữ liệu" như ô rỗng.
 * Nay cả hai qua nameLabel(): trim đệm, rỗng/gạch trần thành
 * fallback tiếng Việt có dấu, chữ/mã lạ thật giữ nguyên đã trim,
 * không đổi API/dữ liệu thật/logic tải/in.
 * Assertion cũ cần parent cập nhật: mrqc-r63-s2-ui ghim
 * displayUserCode dạng trim-rồi-fallback, dòng tổ chức
 * organizeName?.trim() lồng organizeId?.trim(), recordName dạng
 * blmc?.trim() và thân metaValue v.trim() ? v.trim();
 * mrqc-r34-s2-ui ghim "{g.rootName.trim() ? g.rootName : …}" +
 * "{n.name.trim() ? n.name : …}" của Shell; mrqc-r41-s2-ui ghim
 * metaValue(data.meta.zyh?.trim() ? data.meta.zyh : zyh) và
 * nhánh bllx tương tự của ToanVanHoSo.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const shell = read('src/components/Shell.tsx');
const toanVan = read('src/components/ToanVanHoSo.tsx');

const NAME_LABEL =
  "function nameLabel(v: string | null | undefined, fallback: string): string {\n  const text = v?.trim() ?? '';\n  return text === '' || text === '—' || text === '-' ? fallback : text;\n}";

describe('MRQC r66 S2 — Shell + ToanVanHoSo hết gạch trần "-"/"—" chặn fallback', () => {
  it('nameLabel hai component: gạch trần đệm thành fallback có dấu, thật thì trim', () => {
    expect(shell).toContain(NAME_LABEL);
    expect(toanVan).toContain(NAME_LABEL);
  });

  it('Shell: mã tài khoản gạch trần thành fallback, mã lạ thật giữ nguyên đã trim', () => {
    expect(shell).toContain(
      "const displayUserCode = nameLabel(userCode, 'Chưa có mã tài khoản');",
    );
    expect(shell).not.toContain('userCode.trim() ? userCode.trim()');
    // Header + aria-label vẫn dùng chung một nhãn đã chuẩn hóa.
    expect(shell).toContain('aria-label={`Thông tin cá nhân của tài khoản ${displayUserCode}`}');
    expect(shell).toContain('{displayUserCode}');
  });

  it('Shell: tên tổ chức placeholder không chặn mã tổ chức thật', () => {
    expect(shell).toContain(
      "{nameLabel(realMenu.organizeName, '') || nameLabel(realMenu.organizeId, '(không rõ tổ chức hiện tại)')}",
    );
    expect(shell).not.toContain('realMenu.organizeName?.trim() ?');
  });

  it('Shell: tên mục gốc/mục con trim đệm, gạch trần thành fallback có dấu', () => {
    expect(shell).toContain("{nameLabel(g.rootName, 'Chưa có tên mục gốc')}");
    expect(shell).toContain("{nameLabel(n.name, 'Chưa có tên mục')}");
    expect(shell).not.toContain('g.rootName.trim() ? g.rootName');
    expect(shell).not.toContain('n.name.trim() ? n.name');
  });

  it('ToanVanHoSo: blmc gạch trần không dính hậu tố gạch vào tiêu đề/nút In', () => {
    expect(toanVan).toContain("const recordName = nameLabel(data?.meta.blmc, '');");
    expect(toanVan).not.toContain('data?.meta.blmc?.trim() ?');
    expect(toanVan).toContain("Toàn văn hồ sơ{recordName ? `: ${recordName}` : ''}");
    expect(toanVan).toContain("aria-label={`In hồ sơ — toàn văn${recordName ? ` ${recordName}` : ''}`}");
  });

  it('ToanVanHoSo: meta placeholder không chặn zyh/bllx thật, gạch trần có chữ sr-only', () => {
    expect(toanVan).toContain(
      "function metaValue(v: string) {\n  const text = nameLabel(v, '');\n  return text ? (\n    text\n  ) : (",
    );
    expect(toanVan).toContain('{metaValue(nameLabel(data.meta.zyh, \'\') || zyh)}');
    expect(toanVan).toContain('{metaValue(nameLabel(data.meta.bllx, \'\') || bllx)}');
    expect(toanVan).not.toContain('data.meta.zyh?.trim() ?');
    expect(toanVan).not.toContain('data.meta.bllx?.trim() ?');
    expect(toanVan).toContain('<span aria-hidden="true">—</span>');
    expect(toanVan).toContain('<span className="sr-only">Không có dữ liệu</span>');
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [shell, toanVan]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
    expect(shell).toContain('bg-[#003087]');
  });
});
