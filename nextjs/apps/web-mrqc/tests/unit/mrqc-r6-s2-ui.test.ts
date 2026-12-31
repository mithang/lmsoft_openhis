import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 6 — S2 UI mẫu 3 trong src/app (trừ api, trừ globals.css;
 * không components/lib). Workflow: Planning/Review ghi tại đây,
 * Development sửa tối thiểu, Testing targeted + tsc, Review tự kiểm,
 * Publishing do parent.
 * Khuyết thật còn sót sau vòng 1–5 (đo trên nền 2941c4430):
 * (1) Chữ giao diện lệch nghĩa: nhãn ô tìm cận lâm sàng "Số nhập viện
 *     mã khám" thiếu dấu gạch nên đọc thành một khái niệm, trong khi
 *     chính trang đó ở đoạn giới thiệu/thông báo rỗng đều viết "số nhập
 *     viện hoặc mã khám"; đoạn giới thiệu trang Đơn xin bệnh án lại gọi
 *     là "Đơn đăng ký hồ sơ kiểm soát chất lượng" — khác tên trang/bảng;
 *     mô tả metadata gốc lặp "Cổng MRQC cổng mới" và cụt "qua máy chủ —
 *     hệ thống gốc".
 * (2) Tràn ngang di động còn sót sau vòng 5: select loại thuốc trang
 *     chủ thiếu max-w-full/bg-white như select người dùng; hai nhãn
 *     Khoa/Số dòng của biểu mẫu người dùng là flex item không min-w-0
 *     nên tên khoa dài đẩy biểu mẫu quá màn hình hẹp; chữ động dài
 *     không điểm ngắt (lời chào kèm tên/mã tài khoản trang chủ, từ
 *     khóa/khoa trong dòng đếm và ghi chú chưa áp dụng, lỗi danh sách
 *     khoa, lỗi vai trò chi tiết người dùng, chip trạng thái mô-đun)
 *     gây tràn ngang khi giá trị thật dài không khoảng trắng.
 * Không đổi nghiệp vụ/API/testid/điều hướng/màu mẫu 3 (#003087, trắng,
 * chữ ≥14px, không gradient/teal/amber/chip màu mè).
 */

const appDir = join(process.cwd(), 'src/app');
const read = (rel: string) => readFileSync(join(appDir, rel), 'utf8');

describe('mrqc r6 s2 — chữ giao diện đúng nghĩa, tiếng Việt có dấu', () => {
  it('nhãn cận lâm sàng có dấu gạch; giới thiệu đơn xin khớp tên trang; metadata không lặp chữ', () => {
    const cls = read('can-lam-sang/page.tsx');
    expect(cls).toContain("label: 'Số nhập viện / mã khám'");
    expect(cls).not.toContain("label: 'Số nhập viện mã khám'");

    const donXin = read('don-xin/page.tsx');
    expect(donXin).toContain('Đơn xin bệnh án — lọc theo trạng thái');
    expect(donXin).not.toContain('Đơn đăng ký hồ sơ kiểm soát chất lượng');

    const layout = read('layout.tsx');
    expect(layout).not.toContain('Cổng MRQC cổng mới');
    expect(layout).toContain(
      'Cổng kiểm soát chất lượng hồ sơ bệnh án MRQC: danh sách hồ sơ chờ kiểm soát chất lượng, chấm điểm, tin nhắn phản hồi và đơn xin bệnh án. Dữ liệu thật từ hệ thống gốc.',
    );
  });
});

describe('mrqc r6 s2 — biểu mẫu và chữ động dài không tràn ngang', () => {
  it('select loại thuốc trang chủ co trong màn hình hẹp, nền trắng như select người dùng', () => {
    expect(read('page.tsx')).toContain(
      'className="min-h-[44px] max-w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"',
    );
  });

  it('hai nhãn Khoa/Số dòng người dùng co được; dòng đếm/ghi chú/lỗi khoa ngắt chữ dài', () => {
    const users = read('nguoi-dung/UsersClient.tsx');
    expect(users.match(/className="flex min-w-0 max-w-full flex-col gap-1 text-sm font-medium text-slate-800"/g)?.length).toBe(2);
    expect(users).toContain('className="mb-2 break-words text-sm text-red-700"');
    expect(users).toContain('className="mb-2 break-words text-sm text-slate-600" role="status">');
    expect(users).toContain('className="mb-2 break-words text-sm text-slate-600" role="status" data-testid="nguoi-dung-count"');
    expect(users).toContain('className="mt-2 flex flex-wrap items-center gap-2 break-words text-sm text-slate-600"');
  });

  it('lời chào trang chủ, khối mô-đun và lỗi vai trò ngắt chữ dài', () => {
    const home = read('page.tsx');
    expect(home).toContain('<p className="mt-1 break-words text-sm text-slate-600">');
    expect(home).toContain('<div className="min-w-0">');
    expect(home).toContain('max-w-full break-words rounded-md border px-2 py-1 text-sm font-semibold');
    expect(read('nguoi-dung/[account]/UserDetailClient.tsx')).toContain(
      'className="mt-1 break-words rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-roles"',
    );
  });
});
