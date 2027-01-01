import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 11 — S2 UI (src/app + src/components, không lib/globals):
 * defect thật còn sót sau vòng 1–10.
 *
 * (1) Chữ <14px: vòng 4/8 chỉ quét src/app nên components còn 17 chỗ
 *     text-xs (12px, globals.css không ghi đè text-xs) — phụ đề thanh
 *     trên, ghi chú menu hệ thống/tổ chức, nhãn dt, gợi ý biểu mẫu,
 *     badge số chưa đọc, cảnh báo đăng xuất. Mẫu 3 chốt chữ >= 14px
 *     nên nâng tất cả lên text-sm, giữ nguyên nội dung/nhãn.
 * (2) Tràn mobile trang Nhóm DRG (DrgGroupForm): lưới mã MDC/ADRG/DRG
 *     grid-cols-3 cố định ép 3 thẻ đệm p-4 chữ text-2xl vào ~360px,
 *     dòng "— (bộ xử lý không trả mã)" bị bóp; bảng kết quả hàng loạt
 *     6 cột không có khung overflow-x-auto nên ép tràn ngang trang;
 *     ô bảng dữ liệu đầu vào (khoa, danh sách chẩn đoán) không
 *     break-words nên chuỗi dài không khoảng trắng tràn khung.
 *     Sửa: lưới 1 cột trên mobile -> 3 cột từ sm, bảng bọc khung
 *     min-w-0 max-w-full overflow-x-auto, ô dữ liệu break-words.
 * Không mất chức năng/nhãn: đủ 3 mã, 6 cột bảng hàng loạt, gợi ý
 * mrqc-drg-zyh-hint, mẫu 3 top bar #003087 menu ngang không sidebar,
 * nội dung full màn hình (max-w-none).
 * Residual: tràn thật trên trình duyệt mobile do web-checker đo lại
 * sau build; print 9.5pt trong globals.css là cỡ in, ngoài phạm vi.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

function tsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (relative(root, p) === 'src/app/api') continue;
      out.push(...tsxFiles(p));
    } else if (name.endsWith('.tsx')) {
      out.push(p);
    }
  }
  return out;
}

const shell = read('src/components/Shell.tsx');
const drg = read('src/components/DrgGroupForm.tsx');

describe('MRQC r11 S2 — chữ >=14px toàn bộ src/app + components', () => {
  it('không còn text-xs hay text-[<14px] trong src/app (ngoài api) và src/components', () => {
    const files = [...tsxFiles(join(root, 'src/app')), ...tsxFiles(join(root, 'src/components'))];
    expect(files.length).toBeGreaterThan(30);
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      const rel = relative(root, f);
      expect(src, rel).not.toMatch(/\btext-xs\b/);
      expect(src, rel).not.toMatch(/text-\[(?:[0-9]|1[0-3])(?:\.[0-9]+)?px\]/);
    }
  });

  it('nhãn/ghi chú cũ giữ nguyên, chỉ nâng cỡ chữ lên text-sm', () => {
    expect(shell).toContain('<p className="text-sm text-slate-200">Kiểm soát chất lượng hồ sơ bệnh án</p>');
    expect(shell).toContain('data-testid="static-menu-note"');
    expect(shell).toContain('data-testid="admin-menu-note"');
    expect(shell).toContain('data-testid="org-status"');
    expect(shell).toContain('(chưa có mục con)');
    expect(drg).toContain('id="mrqc-drg-zyh-hint" className="mt-2 text-sm text-slate-600"');
    expect(read('src/components/LogoutButton.tsx')).toContain(
      'rounded-md bg-white px-2 py-1 text-sm font-medium text-red-800',
    );
    expect(read('src/components/UnreadNoticeBadge.tsx')).toContain(
      'rounded-full bg-[#003087] px-2 py-0.5 text-sm font-bold text-white',
    );
  });
});

describe('MRQC r11 S2 — Nhóm DRG hết tràn ngang mobile', () => {
  it('lưới mã MDC/ADRG/DRG 1 cột mobile, 3 cột từ sm, thẻ co được', () => {
    expect(drg).toContain(
      '<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3" data-testid="drg-codes">',
    );
    expect(drg).toContain('className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4 text-center"');
    for (const label of ['MDC', 'ADRG', 'DRG']) expect(drg).toContain(`'${label}'`);
  });

  it('bảng kết quả hàng loạt 6 cột nằm trong khung cuộn ngang, không ép tràn trang', () => {
    // r24 S3: khung cuộn thêm role/tabIndex a11y sau className.
    expect(drg).toContain('<div className="mt-4 min-w-0 max-w-full overflow-x-auto');
    expect(drg).toContain('<table className="w-full min-w-[560px] text-sm" data-testid="drg-batch-result">');
    for (const col of ['Thứ tự', 'Trạng thái xử lý', 'MDC', 'ADRG', 'DRG', 'Loại hồ sơ']) {
      expect(drg).toContain(`>${col}</th>`);
    }
  });

  it('ô bảng dữ liệu đầu vào bẻ dòng chuỗi dài (khoa, chẩn đoán)', () => {
    expect(drg).toContain('<td className="break-words py-1">{single.input.dept}</td>');
    expect(drg).toContain(
      '<td className="break-words [overflow-wrap:anywhere] py-1">{single.input.zdList.join(\', \')}</td>',
    );
  });
});

describe('MRQC r11 S2 — mẫu 3 giữ nguyên', () => {
  it('top bar #003087, menu ngang, không sidebar, nội dung full màn hình, một xanh', () => {
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    expect(shell).not.toMatch(/<aside\b/);
    expect(shell).toContain('className="w-full max-w-none flex-1 px-4 py-6"');
    expect(shell).not.toMatch(/gradient/);
    expect(drg).not.toMatch(/gradient/);
  });
});
