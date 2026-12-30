import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { browsePageLabel } from '@/components/ServerPagedBrowse';

/**
 * Vòng 33 slice S2 web-base-web — a11y/focus/form, họ disjoint:
 * nút phân trang biên của năm danh sách chỉ-đọc (CatalogClient,
 * UsersClient, DiagnoseLookup, ChargeFeeBrowse,
 * ServerPagedBrowse). Vòng 22 S4/23 S3 đã nêu trang đích trong
 * nhãn và cứu tiêu điểm về dòng trạng thái khi tới biên, vòng
 * 25–32 đã bỏ disabled gốc ở các biểu mẫu ghi, nhưng chính nút
 * phân trang biên vẫn dùng disabled gốc. Tránh Shell.tsx,
 * globals.css và họ CRUD dùng chung (BaseCrudClient) của slice
 * khác có thể chạm.
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA — 2.1.1 bàn
 * phím, 2.4.3 thứ tự tiêu điểm, 2.4.6 tiêu đề/nhãn, 2.4.7 tiêu
 * điểm nhìn thấy, 4.1.2 tên/vai trò/trạng thái, 1.4.3 tương
 * phản, 2.5.8 đích chạm. Lỗi thật: ở trang đầu nút "Trang
 * trước" và ở trang cuối nút "Trang sau" dùng disabled gốc nên
 * bị loại khỏi thứ tự Tab và trình đọc màn hình bỏ qua — người
 * dùng không tới được nút để nghe vì sao không chuyển tiếp
 * được, nhãn cũ còn nói "tới trang 1" ngay khi đang ở trang 1.
 * Senior tự duyệt: chuyển đúng điều kiện biên cũ sang
 * aria-disabled (nút vẫn nhận tiêu điểm, trạng thái khóa đọc
 * được tại chỗ), guard ở đầu handler chặn chuyển trang ngoài
 * biên (bấm/Enter khi aria-disabled là no-op, tiêu điểm ở lại
 * nút), nhãn biên nói rõ "đã ở trang đầu tiên/cuối cùng" thay
 * vì nêu trang đích không tồn tại, kiểu aria-disabled mờ +
 * cursor-not-allowed giữ tương phản chữ phụ, cứu tiêu điểm về
 * dòng trạng thái sau khi chuyển tới biên giữ nguyên như vòng
 * 22/23. Không đổi API/nghiệp vụ/data-testid/đích chạm ≥44px.
 * (2) Review kế hoạch: 5 file mã + test này + tài liệu vòng;
 * cập nhật tương đương khóa cũ dot-r22-s4 (chuỗi gọi nhãn phân
 * trang) nếu chuỗi đổi, không nới điều kiện chặn. (3)
 * Development như trên. (4) Testing: test đỏ trước, targeted
 * xanh + dot-r22-s4 + dot-r23-s3, tsc phạm vi app, không
 * build/login/POST thật. (5) Review kết quả: đối chiếu điều
 * kiện aria-disabled bằng đúng điều kiện disabled cũ, guard
 * chặn mọi đường chuyển ngoài biên, nhãn biên đúng ngữ cảnh.
 * (6) Publishing: parent merge/push, worker chỉ commit trên
 * nhánh dot-r33-baseweb-s2-a11y.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
 * trong slice này; web-checker live của vòng cần xác nhận bằng
 * bàn phím thật: Tab tới nút biên nghe trạng thái khóa + lý do
 * biên, Enter tại nút biên không đổi trang và không mất tiêu
 * điểm, chuyển tới biên tiêu điểm về dòng trạng thái trang.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const charge = read('src/components/ChargeFeeBrowse.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const all = { catalog, users, diagnose, charge, serverPaged };

describe('vòng 33 S2 a11y — nhãn biên phân trang', () => {
  it('nhãn thường giữ nguyên, nhãn biên nói rõ đã ở đầu/cuối', () => {
    expect(browsePageLabel('prev', 2, 'danh mục chẩn đoán')).toBe(
      'Trang trước, tới trang 2 — danh mục chẩn đoán',
    );
    expect(browsePageLabel('prev', 0, 'nhóm thu phí', 'first')).toBe(
      'Trang trước — đã ở trang đầu tiên, không có trang trước — nhóm thu phí',
    );
    expect(browsePageLabel('next', 13, 'nhóm thu phí', 'last')).toBe(
      'Trang sau — đã ở trang cuối cùng, không có trang sau — nhóm thu phí',
    );
    expect(browsePageLabel('next', 3, '  ', 'last')).toBe(
      'Trang sau — đã ở trang cuối cùng, không có trang sau — danh mục',
    );
  });
});

describe('vòng 33 S2 a11y — bỏ disabled gốc ở nút phân trang biên', () => {
  it('cả năm danh sách không còn disabled gốc, dùng aria-disabled đúng điều kiện cũ', () => {
    for (const [name, src] of Object.entries(all)) {
      expect(src, name).not.toMatch(/(?<![-\w])disabled\s*=/);
      expect(src, name).toContain('aria-disabled:cursor-not-allowed');
    }
    expect(catalog).toContain('aria-disabled={safePage <= 1}');
    expect(catalog).toContain('aria-disabled={safePage >= totalPages}');
    expect(users).toContain('aria-disabled={page <= 1}');
    expect(users).toContain('aria-disabled={page >= totalPages}');
    expect(diagnose).toContain('aria-disabled={page <= 1}');
    expect(diagnose).toContain('aria-disabled={page >= totalPages}');
    expect(charge).toContain('aria-disabled={catPage <= 1}');
    expect(charge).toContain('aria-disabled={catPage >= totalCatPages}');
    expect(serverPaged).toContain('aria-disabled={page <= 1}');
    expect(serverPaged).toContain('aria-disabled={page >= totalPages}');
  });

  it('nhãn biên gắn đúng ngữ cảnh từng danh sách', () => {
    expect(serverPaged).toContain(
      "browsePageLabel('prev', page - 1, caption, page <= 1 ? 'first' : undefined)",
    );
    expect(serverPaged).toContain(
      "browsePageLabel('next', page + 1, caption, page >= totalPages ? 'last' : undefined)",
    );
    expect(diagnose).toContain(
      "browsePageLabel('prev', page - 1, 'danh mục chẩn đoán', page <= 1 ? 'first' : undefined)",
    );
    expect(charge).toContain(
      "browsePageLabel('next', catPage + 1, 'nhóm thu phí', catPage >= totalCatPages ? 'last' : undefined)",
    );
    expect(catalog).toContain('đã ở trang đầu tiên, không có trang trước');
    expect(catalog).toContain('đã ở trang cuối cùng, không có trang sau');
    expect(users).toContain('đã ở trang đầu tiên, không có trang trước');
    expect(users).toContain('đã ở trang cuối cùng, không có trang sau');
  });

  it('guard chặn chuyển trang ngoài biên ở mọi handler', () => {
    expect(catalog).toContain('if (next < 1 || next > totalPages) return;');
    expect(serverPaged).toContain('if (next < 1 || next > totalPages) return;');
    expect(charge).toContain('if (next < 1 || next > totalCatPages) return;');
    expect(diagnose).toContain('if (page <= 1) return;');
    expect(diagnose).toContain('if (page >= totalPages) return;');
    expect(users).toContain('if (page <= 1) return;');
    expect(users).toContain('if (page >= totalPages) return;');
  });

  it('cứu tiêu điểm về dòng trạng thái sau khi chuyển tới biên giữ nguyên', () => {
    expect(catalog).toContain('pageStatusRef.current?.focus()');
    expect(charge).toContain('pageStatusRef.current?.focus()');
    expect(users).toContain("pendingFocusRef.current = 'count'");
    expect(diagnose).toContain('pendingResultFocusRef.current = true');
    expect(serverPaged).toContain('pendingResultFocusRef.current = true');
  });
});
