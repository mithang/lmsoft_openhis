import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 49 — S2 UI mẫu 3 (trắng, một xanh #003087, không
 * sidebar/gradient/màu mè), chỉ LoginForm/Shell/OrgSwitchList/
 * DrgGroupForm (chưa ai chạm vòng 47–48), nền 1cbd1176d.
 * Lỗi UI thật còn sót:
 * - LoginForm: hai ô đăng nhập thiếu enterKeyHint (bàn phím mobile
 *   không gợi ý "Tiếp"/"Đi"); ô tên đăng nhập bị trình duyệt tự
 *   viết hoa/sửa chính tả làm sai tài khoản gõ trên điện thoại.
 * - Shell: summary menu hệ thống chứa số mục không bẻ chuỗi liền
 *   dài; khối tiêu đề header + ghi chú menu cố định + details menu
 *   hệ thống thiếu co ngang/bẻ chuỗi mobile.
 * - OrgSwitchList: tên cơ sở rỗng render thêm một dòng trống trên
 *   nhãn "Chưa có tên cơ sở" (hai dòng cho một cơ sở); mã cơ sở đệm
 *   khoảng trắng hiện nguyên đệm; nhãn "Cơ sở hiện tại" cao dưới
 *   44px lệch hàng nút chuyển; thông báo đã chuyển đọc từ
 *   sessionStorage toàn khoảng trắng hiện câu cụt đuôi.
 * - DrgGroupForm: hộp giới hạn/hai section/gợi ý/mô tả hàng loạt/
 *   trạng thái rỗng thiếu co ngang + bẻ chuỗi liền mobile.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const login = read('src/components/LoginForm.tsx');
const shell = read('src/components/Shell.tsx');
const org = read('src/components/OrgSwitchList.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';

describe('MRQC r49 S2 — LoginForm phím mobile + không tự sửa tên đăng nhập', () => {
  it('ô tên đăng nhập enterKeyHint next, tắt viết hoa/sửa chính tả', () => {
    expect(login).toContain('enterKeyHint="next"');
    expect(login).toContain('autoCapitalize="none"');
    expect(login).toContain('autoCorrect="off"');
    expect(login).toContain('spellCheck={false}');
  });

  it('ô mật khẩu enterKeyHint go', () => {
    expect(login).toContain('enterKeyHint="go"');
  });

  it('dòng mô tả dưới tiêu đề co ngang, bẻ chuỗi liền', () => {
    expect(login).toContain(`<p className="mt-1 min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-600">`);
  });
});

describe('MRQC r49 S2 — Shell co ngang/bẻ chuỗi mobile', () => {
  it('summary menu hệ thống bẻ chuỗi liền (số mục dài không tràn)', () => {
    expect(shell).toContain(
      `<summary className="min-h-[44px] min-w-0 max-w-full cursor-pointer ${ANYWHERE} py-2 text-sm font-semibold text-[#003087]`,
    );
  });

  it('khối tiêu đề header co ngang, hai dòng chữ bẻ chuỗi liền', () => {
    expect(shell).toContain('<div className="min-w-0 max-w-full">');
    expect(shell).toContain(`<p className="min-w-0 max-w-full ${ANYWHERE} text-lg font-bold leading-tight">`);
    expect(shell).toContain(`<p className="min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-200">`);
  });

  it('ghi chú menu cố định + details menu hệ thống co ngang mobile', () => {
    expect(shell).toContain('className="min-w-0 max-w-full border-b border-slate-300 border-l-4 border-l-[#003087] bg-white px-4 py-2');
    expect(shell).toContain('<details open className="min-w-0 max-w-full border-b border-slate-300 bg-white px-4 py-2">');
  });
});

describe('MRQC r49 S2 — OrgSwitchList tên/mã rỗng, nhãn 44px, thông báo cụt', () => {
  it('tên rỗng chỉ hiện một dòng nhãn thay thế, không dòng trống phía trên', () => {
    expect(org).toContain('{org.name.trim() ? (');
    expect(org).toContain(
      '{org.name.trim() ? (\n                <span className="block break-words [overflow-wrap:anywhere] text-sm font-semibold text-slate-900">{org.name}</span>\n              ) : null}',
    );
    expect(org).toContain('Chưa có tên cơ sở');
  });

  it('mã cơ sở hiển thị đã cắt đệm khoảng trắng như aria-label', () => {
    expect(org).toContain('Mã cơ sở: {org.code.trim()}');
    expect(org).not.toContain('Mã cơ sở: {org.code}</span>');
  });

  it('nhãn Cơ sở hiện tại cao tối thiểu 44px, căn giữa như nút chuyển', () => {
    expect(org).toContain(
      `className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center ${ANYWHERE} rounded-md border border-[#003087] px-3 py-2`,
    );
  });

  it('thông báo đã chuyển toàn khoảng trắng không hiện câu cụt đuôi', () => {
    expect(org).toContain('if (name?.trim()) setDoneName(name.trim());');
    expect(org).toContain('setDoneName(name.trim());');
  });

  it('tiêu đề danh sách + khung danh sách co ngang, bẻ chuỗi liền', () => {
    expect(org).toContain(`<h2 className="min-w-0 max-w-full ${ANYWHERE} text-base font-semibold text-slate-900">`);
    expect(org).toContain('className="mt-2 min-w-0 max-w-full divide-y divide-slate-200 rounded-md border border-slate-300 bg-white"');
  });
});

describe('MRQC r49 S2 — DrgGroupForm co ngang/bẻ chuỗi mobile', () => {
  it('hộp giới hạn + các mục liệt kê co ngang, bẻ chuỗi liền', () => {
    expect(drg).toContain('className="min-w-0 max-w-full rounded-lg border border-amber-300 bg-amber-50 p-4');
    expect(drg.split(`<li className="min-w-0 ${ANYWHERE}">`).length - 1).toBe(4);
  });

  it('hai section tra cứu co ngang, tiêu đề bẻ chuỗi liền', () => {
    expect(drg.split('className="min-w-0 max-w-full rounded-lg border border-slate-200 bg-white p-4"').length - 1).toBe(2);
    expect(drg.split(`<h2 className="min-w-0 max-w-full ${ANYWHERE} text-lg font-semibold text-slate-900">`).length - 1).toBe(2);
  });

  it('gợi ý số hồ sơ + mô tả hàng loạt + trạng thái chưa tra bẻ chuỗi liền', () => {
    expect(drg).toContain(`<p id="mrqc-drg-zyh-hint" className="mt-2 min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-600">`);
    expect(drg).toContain(`<p className="mt-1 min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-600">`);
    expect(drg).toContain(`className="mt-4 min-w-0 max-w-full ${ANYWHERE} text-sm text-slate-600" data-testid="drg-empty"`);
  });

  it('mẫu 3 giữ nguyên: một xanh #003087, không gradient/sidebar', () => {
    for (const src of [login, shell, org, drg]) {
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
  });
});
