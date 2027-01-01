import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 33 — S2 UI mẫu 3, hai component người dùng:
 * UserDetailClient (chi tiết + gán vai trò) và UserSelectorClient
 * (chọn người dùng). Residual ghi các vòng trước khi rà lại tại
 * nền 77198eeac: disabled gốc và đích chạm 40px đã hết từ vòng
 * 23/29 (chỉ còn aria-disabled, mọi min-h đều 44px) — vòng này
 * khóa regression hai điểm đó và đóng khe còn sót thật:
 * - UserDetailClient: nút aria-disabled vẫn đổi màu khi hover
 *   như nút dùng được (mâu thuẫn trạng thái khóa), checkbox khóa
 *   chưa có con trỏ cấm; thông báo/lỗi máy chủ, tóm tắt xác
 *   nhận, nhãn checkbox vai trò và chip vai trò chứa chuỗi liền
 *   dài (mã/tên vai trò, URL lỗi) chưa bẻ mọi ký tự nên tràn
 *   mobile; nhãn Field w-48 cứng không max-w-full.
 * - UserSelectorClient: lỗi tải/xác nhận/sao chép chứa chuỗi
 *   liền dài chưa bẻ, fieldset tùy chọn và cây lồng nhau chưa
 *   co ngang (min-width auto của flex ép tràn màn hẹp).
 * Bẻ chuỗi đặt ở gốc hai màn (overflow-wrap kế thừa xuống khối
 * con, gồm ErrorState) cộng chốt min-w-0/max-w-full tại khối
 * động; class bị test vòng cũ ghim nguyên văn (nút Bỏ chọn, liên
 * kết quay lại, khối vai trò) giữ nguyên, không sửa test cũ.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, không
 * gradient, tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');
const count = (src: string, needle: string) => src.split(needle).length - 1;
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';

describe('MRQC r33 S2 — residual disabled gốc / đích 40px đã đóng, khóa regression', () => {
  it('không disabled gốc ở cả hai màn, chỉ aria-disabled kèm handler chặn', () => {
    for (const src of [detail, selector]) {
      expect(src).not.toMatch(/(?<!aria-)\bdisabled\s*[={]/);
      expect(src).not.toContain(' disabled:');
      expect(src).toContain('aria-disabled=');
    }
  });

  it('không đích chạm 40px trở xuống; mọi min-h đều 44px', () => {
    for (const src of [detail, selector]) {
      expect(src).not.toMatch(/min-h-\[(?:[0-3]\d|40)px\]/);
      expect(src).not.toMatch(/\bh-(?:8|9|10)\b[^"]*"(?:[^"]*\b(?:button|summary)\b)?/);
    }
    // Chi tiết: 2 liên kết quay lại + btnPrimary + btnGhost + nhãn checkbox.
    expect(count(detail, 'min-h-[44px]')).toBe(5);
    // Chọn người dùng: 11 chỗ như vòng 29 đã đếm.
    expect(count(selector, 'min-h-[44px]')).toBe(11);
  });

  it('nút khóa aria-disabled ở chi tiết không đổi màu hover như nút dùng được', () => {
    expect(detail).toContain('aria-disabled:hover:bg-[#003087]');
    expect(detail).toContain('aria-disabled:hover:bg-white');
    expect(detail).toContain('aria-disabled:cursor-not-allowed');
  });
});

describe('MRQC r33 S2 — UserDetailClient chống tràn chuỗi liền mobile', () => {
  it('gốc ba trạng thái (lỗi/tải/hồ sơ) co ngang và bẻ chuỗi liền kế thừa xuống con', () => {
    expect(count(detail, `className="min-w-0 max-w-full ${ANYWHERE}" data-testid="nguoi-dung-detail`)).toBe(3);
  });

  it('nhãn Field không cứng 192px trên màn hẹp hơn, khối hồ sơ co ngang', () => {
    expect(detail).toContain('<dt className="w-48 max-w-full shrink-0');
    expect(detail).toContain('<dl className="min-w-0 max-w-full rounded-md border border-slate-200 bg-white px-4 py-2">');
    expect(detail).toContain('className="flex min-w-0 max-w-full flex-col gap-0.5');
  });

  it('chip vai trò bẻ mọi ký tự, hàng chip co ngang', () => {
    expect(detail).toContain('<ul className="flex min-w-0 max-w-full flex-wrap gap-2">');
    expect(detail).toMatch(/<li key=\{r\.id\} className="max-w-full break-words rounded-md[^"]*\[overflow-wrap:anywhere\]"/);
  });

  it('thông báo/lỗi gán vai trò và lỗi tải danh sách bẻ chuỗi liền máy chủ trả', () => {
    expect(detail).toContain(`className="mb-3 min-w-0 ${ANYWHERE} rounded-md border border-slate-300`);
    expect(detail).toContain(`className="mb-3 min-w-0 ${ANYWHERE} rounded-md border border-red-300`);
    expect(detail).toContain(`<p role="alert" className="min-w-0 ${ANYWHERE} text-sm text-slate-700">Chưa tải được danh sách vai trò:`);
  });

  it('nhãn checkbox vai trò và tóm tắt xác nhận co, tên/mã vai trò liền bẻ dòng', () => {
    expect(detail).toContain('className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 break-words');
    // Span tên vai trò giữ trần (test vòng 24 ghim); bẻ chuỗi kế
    // thừa từ gốc màn, nhãn flex đã min-w-0 nên không ép tràn.
    expect(detail).toContain('<span>{o.name}');
    expect(count(detail, `<li key={\`add-\${o.id}\`} className="min-w-0 ${ANYWHERE}">`)).toBe(1);
    expect(count(detail, `<li key={\`rm-\${o.id}\`} className="min-w-0 ${ANYWHERE}">`)).toBe(1);
  });

  it('nút gán vai trò đủ đích chạm ngang, không vượt khối, nhãn dài bẻ dòng', () => {
    expect(count(detail, `min-h-[44px] min-w-[44px] max-w-full items-center justify-center ${ANYWHERE}`)).toBe(2);
  });
});

describe('MRQC r33 S2 — UserSelectorClient chống tràn chuỗi liền mobile', () => {
  it('gốc màn co ngang, bẻ chuỗi liền kế thừa xuống lỗi/kết quả', () => {
    expect(selector).toContain(`<div className="mt-4 min-w-0 max-w-full ${ANYWHERE}">`);
  });

  it('fieldset tùy chọn cây co ngang thay vì min-content ép tràn màn hẹp', () => {
    expect(selector).toContain('<fieldset className="flex min-w-0 max-w-full flex-wrap items-center gap-4">');
  });

  it('lỗi tải, lỗi xác nhận, lỗi sao chép co và bẻ chuỗi liền', () => {
    expect(selector).toContain(`className="mt-3 min-w-0 max-w-full ${ANYWHERE} rounded-md border border-red-300`);
    expect(selector).toContain(`<p className="min-w-0 ${ANYWHERE} text-sm font-medium text-red-800" role="alert">`);
    expect(count(selector, `min-w-0 ${ANYWHERE} text-sm font-medium text-red-800`)).toBe(2);
  });

  it('khung cây, cây lồng nhau và hàng nút kết quả co ngang', () => {
    expect(selector).toContain('className="mt-3 min-w-0 max-w-full max-h-[560px] overflow-auto');
    expect(selector).toContain('<ul className="min-w-0 max-w-full space-y-1" data-testid="user-selector-tree">');
    expect(selector).toContain('<li key={`${n.id}-${n.parentId ?? \'root\'}`} className="min-w-0 max-w-full text-sm text-slate-800">');
    expect(selector).toContain('<div className="mt-4 flex min-w-0 max-w-full flex-wrap items-center gap-3">');
    expect(selector).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="selector-result">');
    expect(selector).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="selector-selected">');
  });

  it('mẫu 3 giữ nguyên: trắng, một xanh #003087, không gradient', () => {
    for (const src of [detail, selector]) {
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
      expect(src).toContain('bg-white');
    }
  });
});
