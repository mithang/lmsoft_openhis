import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 5 — S2 UI mẫu 3 trong src/app (trừ api, trừ Shell/layout,
 * không globals/components/lib). Workflow: Planning/Review ghi tại đây,
 * Development sửa tối thiểu, Testing targeted + tsc, Review tự kiểm,
 * Publishing do parent.
 * Khuyết thật còn sót sau vòng 1–4 (đo trên nền 78e1396a7):
 * (1) Ba thẻ số liệu trang chủ khi lỗi chỉ hiện ErrorState tiêu đề trơ
 *     "Không tải được" — không mô tả, người dùng không phân biệt được
 *     lỗi tải với số 0/rỗng và không biết cách thử lại (bảng cách dùng
 *     thuốc ngay dưới đã có mô tả, ba thẻ thì không).
 * (2) Trang thông báo chưa đọc còn nói "số tin chưa đọc trên thanh bên"
 *     và chú thích "badge sidebar": mẫu 3 là menu ngang không sidebar,
 *     và Shell hiện không hiện số tin chưa đọc nào — chữ trên giao diện
 *     khẳng định một chỗ hiển thị không tồn tại.
 * (3) Chữ dài không có điểm ngắt gây tràn ngang trên di động: mã lỗi
 *     (digest) ở error.tsx, mã tài khoản trong h1 chi tiết người dùng,
 *     tên cơ sở/tài khoản ở chọn cơ sở, chip vai trò dài; ô tìm kiếm
 *     trang chủ/người dùng thiếu min-w-0, select khoa dài hơn màn hình
 *     thiếu max-w-full, thanh phân trang trang chủ thiếu flex-wrap.
 * Không đổi nghiệp vụ/API/testid/điều hướng/màu mẫu 3 (#003087, trắng).
 */

const appDir = join(process.cwd(), 'src/app');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'api' ? [] : tsxFiles(p);
    return e.name.endsWith('.tsx') ? [p] : [];
  });
}

const read = (rel: string) => readFileSync(join(appDir, rel), 'utf8');

describe('mrqc r5 s2 — trạng thái lỗi thẻ số liệu trang chủ có mô tả', () => {
  it('không còn ErrorState tiêu đề trơ; cả ba thẻ lỗi nói rõ không phải số 0 và cách thử lại', () => {
    const src = read('page.tsx');
    expect(src).not.toContain('<ErrorState title="Không tải được" />');
    const descriptions = src.match(/description="[^"]*không có nghĩa là 0[^"]*Tải lại trang để thử lại\."/g) ?? [];
    expect(descriptions.length).toBe(3);
  });
});

describe('mrqc r5 s2 — không còn chữ sidebar/thanh bên sai mẫu 3', () => {
  it('src/app không nhắc sidebar/thanh bên; ghi chú rỗng không khẳng định số tin ở chỗ không có', () => {
    for (const f of tsxFiles(appDir)) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/sidebar|thanh bên/i);
    }
    const note = read('thong-bao-chua-doc/page.tsx');
    expect(note).toContain('bảng sẽ hiện tin đó sau khi tải lại trang');
  });
});

describe('mrqc r5 s2 — chữ dài không tràn ngang, biểu mẫu co được trên di động', () => {
  it('mã lỗi, mã tài khoản h1, tên cơ sở, chip vai trò đều ngắt được', () => {
    expect(read('error.tsx')).toMatch(/className="mt-2 break-all text-sm text-slate-600">Mã lỗi:/);
    expect(read('nguoi-dung/[account]/page.tsx')).toContain('font-mono text-[22px] break-all');
    const org = read('chon-co-so/page.tsx');
    expect(org.match(/<dd className="min-w-0 break-words">/g)?.length).toBe(2);
    expect(read('nguoi-dung/[account]/UserDetailClient.tsx')).toMatch(
      /<li key=\{r\.id\} className="max-w-full break-words rounded-md/,
    );
  });

  it('ô tìm kiếm/select/phân trang co trong khung màn hình hẹp', () => {
    const home = read('page.tsx');
    expect(home).toContain('min-h-[44px] min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-base');
    expect(home).toContain('className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700"');
    const users = read('nguoi-dung/UsersClient.tsx');
    expect(users).toContain('className="flex min-w-0 grow flex-col gap-1 text-sm font-medium text-slate-800"');
    expect(users).toContain('className="min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 text-base');
    expect(users.match(/max-w-full rounded-md border border-slate-300 bg-white px-3 text-base/g)?.length).toBe(2);
  });
});
