import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 29 S2 — khuyết điểm thật ở ManageBrowse + DrgGroupForm
 * (NoticeTabs không có khuyết điểm riêng; tiêu đề tin dài trong
 * bảng của nó được hưởng sửa ô bảng ở ManageBrowse):
 * - ManageBrowse: ô bảng trả chuỗi thô nên chuỗi liền dài ép bảng
 *   phình đẩy cột Chi tiết khỏi màn mobile; lọc thu hẹp danh sách
 *   khi đang ở trang cuối cho lát cắt rỗng bị hiện như trống thật;
 *   giá trị lọc client-side cũ không còn trong dữ liệu mới tải thì
 *   select hiện "Tất cả" nhưng state vẫn lọc ẩn theo giá trị đó.
 * - DrgGroupForm: thông điệp/trạng thái/lỗi nguyên văn chuỗi liền
 *   dài chưa ngắt (tràn ngang mobile), trạng thái rỗng hiện trống
 *   thay vì "—", chạy hàng loạt không nói bộ xử lý trả bao nhiêu
 *   dòng nên trả thiếu dòng vẫn tưởng đủ 2 hồ sơ kiểm chứng.
 * Giữ mẫu 3: trắng chủ đạo, một xanh #003087, không gradient.
 */
const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');
const browse = read('src/components/ManageBrowse.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const W = 'break-words [overflow-wrap:anywhere]';
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('mrqc r29 s2: ManageBrowse ô bảng ngắt chuỗi, trang/lọc không cũ', () => {
  it('ô bảng bọc span ngắt chuỗi liền, không còn trả chuỗi thô', () => {
    expect(browse).toContain(`<span className="${W}">{s}</span>`);
    expect(browse).not.toContain('  ) : (\n    s\n  );');
    expect(browse).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="manage-browse">');
    // Vòng 33 S3: dòng đếm luôn mounted, lớp hiện vẫn ngắt chuỗi liền.
    expect(browse).toContain(`'mb-2 ${W} text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'`);
    expect(browse).toContain('data-testid="manage-browse-count"');
  });

  it('trang hiệu lực bị kẹp theo tổng số trang ở lát cắt, phân trang và khóa dòng', () => {
    expect(browse).toContain('const effectivePage = Math.min(page, totalPages);');
    expect(browse).toContain(
      'const pageRows = filteredRows.slice((effectivePage - 1) * PAGE_SIZE, effectivePage * PAGE_SIZE);',
    );
    expect(browse).toContain('Trang {effectivePage} / {totalPages}');
    expect(browse).toContain('rowKey(row, (effectivePage - 1) * PAGE_SIZE + i)');
    expect(browse).not.toContain('filteredRows.slice((page - 1) * PAGE_SIZE');
    expect(browse).not.toContain('Trang {page} / {totalPages}');
  });

  it('giá trị lọc client-side mất khỏi dữ liệu mới thì bị xóa, không lọc ẩn', () => {
    expect(browse).toContain(
      "if (rows !== null && clientFilterValue !== '' && !filterOptions.some((o) => o.value === clientFilterValue)) {",
    );
    expect(browse).toContain("setClientFilterValue('');");
  });
});

describe('mrqc r29 s2: DrgGroupForm ngắt chuỗi nguyên văn, trạng thái rỗng rõ', () => {
  it('thông điệp, tiêu đề, lỗi, cảnh báo đổi số hồ sơ đều ngắt chuỗi liền', () => {
    expect(drg).toContain(`<li key={i} className="${W}">{m}</li>`);
    expect(count(drg, `<h3 className="${W} text-sm font-semibold text-slate-900">`)).toBe(2);
    expect(drg).toContain(`<p className="mt-3 ${W} text-sm text-amber-800" role="status">`);
    expect(count(drg, `className="mt-4 ${W} text-sm text-red-700" role="alert"`)).toBe(3);
    expect(drg).not.toContain('<li key={i}>{m}</li>');
  });

  it('trạng thái rỗng hiện "—" như bảng hàng loạt, dòng kết quả ngắt chuỗi', () => {
    expect(drg).toContain('{cellText(single.result.status)} — {statusNote(single.result.status)}');
    expect(drg).not.toContain('{single.result.status} — {statusNote');
    expect(drg).toContain(`<p className="mt-4 ${W} text-sm font-medium text-slate-800">`);
    for (const f of ['gender', 'age', 'dept', 'inHospitalTime']) {
      expect(drg).toContain(`<td className="${W} py-1">{single.input.${f}}</td>`);
    }
  });

  it('hàng loạt nói rõ bộ xử lý trả bao nhiêu dòng kết quả', () => {
    expect(drg).toContain('Bộ xử lý trả {batch.results.length} dòng kết quả cho lần chạy này.');
  });

  it('giữ mẫu 3: không gradient, xanh #003087 còn nguyên', () => {
    for (const src of [browse, drg]) {
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
    }
  });
});
