import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 34 — S2 UI mẫu 3 (tràn mobile / đích chạm 44px / chữ
 * nhập 16px / giá trị rỗng), rà lại tại nền e77f92e8e:
 * - Shell: mọi trang truyền userCode dạng `?? ''` nên mã tài khoản
 *   rỗng/toàn khoảng trắng hiện liên kết trống (đích chạm bề ngang
 *   0), mã liền dài không khoảng trắng chưa bẻ mọi ký tự và khối
 *   phải header không flex-wrap/min-w-0 nên ép tràn ngang mobile.
 * - Shell menu hệ thống: organizeName/organizeId rỗng chuỗi vẫn
 *   qua `??` thành dòng trống thay vì "—"; tên mục gốc/mục con từ
 *   API chỉ break-words (chuỗi liền dài tràn) và tên rỗng hiện
 *   dòng trống không phân biệt được.
 * - BllxTree: ô tìm mẫu là ô nhập duy nhất của portal chưa có
 *   w-full/min-w-0/max-w-full (đích 44px + chữ 16px đã có) nên bề
 *   ngang nội tại của input ép tràn thẻ ở màn rất hẹp; nhãn bọc
 *   cũng chưa min-w-0.
 * - Thông tin cá nhân: nhãn Field w-48 cứng chưa max-w-full như
 *   chi tiết người dùng vòng 33; chip vai trò tên/mã liền dài chỉ
 *   break-words nên tràn mobile (tên/mã rỗng đã được
 *   parseHeldRoles chặn ở lib nên không claim lại ở đây).
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, một xanh, tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const shell = read('src/components/Shell.tsx');
const bllx = read('src/components/BllxTree.tsx');
const personal = read('src/app/thong-tin-ca-nhan/page.tsx');
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';

describe('MRQC r34 S2 — Shell header mã tài khoản rỗng/dài', () => {
  it('mã rỗng/toàn khoảng trắng hiện nhãn rõ, không liên kết trống', () => {
    expect(shell).toContain(
      "const displayUserCode = userCode.trim() ? userCode : 'Chưa có mã tài khoản';",
    );
    expect(shell).toContain('aria-label={`Thông tin cá nhân của tài khoản ${displayUserCode}`}');
    expect(shell).toContain('{displayUserCode}');
    expect(shell).not.toContain('aria-label={`Thông tin cá nhân của tài khoản ${userCode}`}');
  });

  it('khối phải header xuống dòng/co ngang, liên kết đích chạm 44x44 và bẻ mã liền dài', () => {
    expect(shell).toContain(
      '<div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">',
    );
    expect(shell).toContain(`<p className="min-w-0 max-w-full ${ANYWHERE} text-sm">`);
    expect(shell).toContain(
      `className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center ${ANYWHERE} font-bold text-white underline`,
    );
  });

  it('mẫu 3 giữ nguyên: header #003087, menu ngang, không sidebar/gradient', () => {
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    expect(shell).not.toContain('<aside');
    expect(shell).not.toMatch(/linear-gradient|radial-gradient/);
  });
});

describe('MRQC r34 S2 — Shell menu hệ thống giá trị rỗng/chuỗi liền dài', () => {
  it('tên/mã tổ chức rỗng chuỗi hoặc toàn khoảng trắng hiện "—", không dòng trống', () => {
    expect(shell).toContain(
      "realMenu.organizeName?.trim() ? realMenu.organizeName : realMenu.organizeId?.trim() ? realMenu.organizeId : '—'",
    );
    expect(shell).not.toContain("realMenu.organizeName ?? realMenu.organizeId ?? '—'");
    expect(shell).toContain(`<p className="min-w-0 ${ANYWHERE}">`);
  });

  it('tên mục gốc/mục con rỗng có nhãn thay thế và bẻ mọi ký tự', () => {
    expect(shell).toContain(
      `<p className="min-w-0 ${ANYWHERE} py-1 text-sm font-semibold text-slate-900">`,
    );
    expect(shell).toContain("{g.rootName.trim() ? g.rootName : 'Chưa có tên mục gốc'}");
    expect(shell).toContain(
      `className="min-h-[44px] min-w-0 max-w-full ${ANYWHERE} rounded-md px-2 py-2 text-sm text-slate-800"`,
    );
    expect(shell).toContain("{n.name.trim() ? n.name : 'Chưa có tên mục'}");
  });
});

describe('MRQC r34 S2 — BllxTree ô tìm co ngang, giữ đích 44px/chữ 16px', () => {
  it('ô tìm w-full min-w-0 max-w-full, nhãn bọc min-w-0', () => {
    expect(bllx).toContain(
      '<label className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800">',
    );
    expect(bllx).toContain(
      'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
  });
});

describe('MRQC r34 S2 — thông tin cá nhân nhãn Field và chip vai trò', () => {
  it('nhãn Field không cứng 192px trên màn hẹp hơn', () => {
    expect(personal).toContain(
      '<dt className="w-48 max-w-full shrink-0 text-sm font-medium text-slate-600">{label}</dt>',
    );
    expect(personal).not.toContain('<dt className="w-48 shrink-0');
  });

  it('chip vai trò: chuỗi liền dài bẻ mọi ký tự, hàng chip co ngang', () => {
    expect(personal).toContain('<ul className="flex min-w-0 max-w-full flex-wrap gap-2">');
    expect(personal).toContain(
      `className="max-w-full ${ANYWHERE} rounded-md border border-[#D0D7DE] bg-[#F0F4F5] px-3 py-1 text-sm font-medium text-[#003087]"`,
    );
  });
});
