import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 8 — S2 UI mẫu 3 trong src/app (không api/globals.css/
 * components/lib). Planning/Review: khuyết thật còn sót trên nền
 * b3e140a4d —
 * (1) emptyDescription Hộp tin nhắn còn viết tắt "tin QC"/"Tin nhắn QC"
 *     (residual vòng 7 ghi rõ, nay sửa theo chỉ đạo QC → kiểm soát chất
 *     lượng; tên trang đích là "Tin nhắn kiểm soát chất lượng").
 *     LƯU Ý parent khi merge: tests/unit/dot1584-mrqc-empty-residual
 *     .test.ts ghim nguyên văn câu cũ "Không có tin QC nào…" — cần
 *     cập nhật 1 dòng đó sang câu mới (ngoài phạm vi slice này).
 * (2) Cột "Mã vần" (phiên âm) trang chủ khó hiểu và lệch placeholder
 *     "mã tra nhanh" của chính ô tìm kiếm → thống nhất "Mã tra nhanh".
 * (3) "Số đơn LIS" và "Nhóm DRG" là viết tắt chưa giải thích trên trang
 *     → viết đầy đủ kèm viết tắt trong ngoặc ở lần nhắc đầu.
 * (4) Placeholder "vd. 01000" ở 5 trang → "Ví dụ: 01000".
 * (5) Tràn ngang mobile: link tài khoản (font-mono, mã dài không dấu
 *     cách) và tên/mô tả mô-đun trang chủ chưa có break-words/
 *     overflow-wrap nên chữ dài không ngắt được.
 * Development sửa tối thiểu trong src/app, Testing targeted, Review tự
 * kiểm, Publishing do parent. Không đổi nghiệp vụ/API/testid/điều
 * hướng/màu mẫu 3 (#003087, trắng, chữ ≥14px, không gradient).
 */

const appDir = join(process.cwd(), 'src/app');
const read = (rel: string) => readFileSync(join(appDir, rel), 'utf8');

function appTsx(dir: string, prefix = ''): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'api') continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...appTsx(join(dir, entry.name), rel));
    else if (entry.name.endsWith('.tsx')) out.push(rel);
  }
  return out;
}

describe('mrqc r8 s2 — viết đầy đủ, không viết tắt khó hiểu trong src/app', () => {
  it('Hộp tin nhắn: emptyDescription viết đầy đủ kiểm soát chất lượng, khớp tên trang đích', () => {
    const src = read('thong-bao/page.tsx');
    expect(src).toContain(
      'emptyDescription="Không có tin kiểm soát chất lượng nào khớp trạng thái và khoảng ngày đã tìm trong dữ liệu trả về. Gửi tin mới ở trang Tin nhắn kiểm soát chất lượng."',
    );
    expect(src).not.toContain('tin QC');
    expect(src).not.toContain('Tin nhắn QC');
    expect(read('tin-nhan/page.tsx')).toContain(
      '<h1 className="text-2xl font-bold text-slate-900">Tin nhắn kiểm soát chất lượng</h1>',
    );
  });

  it('trang chủ: cột mã tra nhanh khớp placeholder, không còn "Mã vần"', () => {
    const home = read('page.tsx');
    expect(home).toContain("header: 'Mã tra nhanh'");
    expect(home).not.toContain('Mã vần');
    expect(home).toContain('placeholder="Tìm theo tên / mã / mã tra nhanh…"');
  });

  it('LIS/DRG được giải thích đầy đủ ở lần nhắc đầu trên trang', () => {
    expect(read('can-lam-sang/page.tsx')).toContain("label: 'Số đơn hệ thống xét nghiệm (LIS)'");
    expect(read('can-lam-sang/page.tsx')).not.toContain("label: 'Số đơn LIS'");
    const drg = read('nhom-drg/page.tsx');
    expect(drg).toContain('theo nhóm chẩn đoán liên quan (DRG)');
    expect(drg).toContain('không có tên nhóm chẩn đoán liên quan');
  });

  it('placeholder số nhập viện viết "Ví dụ:" đầy đủ ở mọi trang trong src/app', () => {
    for (const rel of appTsx(appDir)) {
      expect(read(rel), rel).not.toContain("placeholder: 'vd.");
      expect(read(rel), rel).not.toContain('placeholder="vd.');
    }
    for (const rel of [
      'can-lam-sang/page.tsx',
      'cay-benh-an/page.tsx',
      'chan-doan/page.tsx',
      'ho-so/xem-truoc/page.tsx',
      'y-lenh/page.tsx',
    ]) {
      expect(read(rel), rel).toContain("placeholder: 'Ví dụ: 01000'");
    }
  });
});

describe('mrqc r8 s2 — chữ dài không tràn ngang mobile, chữ ≥14px mẫu 3', () => {
  it('link tài khoản và tên/mô tả mô-đun trang chủ ngắt được chữ dài', () => {
    const users = read('nguoi-dung/UsersClient.tsx');
    expect(users).toContain(
      'className="inline-flex min-h-[44px] max-w-full items-center font-mono text-sm font-medium text-[#003087] underline [overflow-wrap:anywhere] hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
    const home = read('page.tsx');
    expect(home).toContain(
      'className="inline-flex min-h-[44px] max-w-full items-center break-words font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
    );
    expect(home).toContain('<p className="break-words text-sm text-slate-600">{m.desc}</p>');
  });

  it('toàn bộ src/app (ngoài api) không chữ <14px, không gradient', () => {
    for (const rel of appTsx(appDir)) {
      const src = read(rel);
      expect(src, rel).not.toMatch(/\btext-xs\b/);
      expect(src, rel).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src, rel).not.toContain('gradient');
    }
  });
});
