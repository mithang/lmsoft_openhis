import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 45 — S2 UI mẫu 3, chỉ ChamDiemClient + HangMucClient.
 * Rà tại nền fb83c8311 (sau vòng 44), các khe thật còn sót:
 * - enterKeyHint residual vòng 44: ô mã trực tiếp HangMucClient
 *   đã có enterKeyHint="search" (r44 S2) nhưng cả ba ô chữ trong
 *   biểu mẫu role=search của ChamDiemClient (mã loại mẫu trực
 *   tiếp, số nhập viện, tên hồ sơ — Enter đều tải bảng chấm
 *   điểm) chưa có gợi ý phím Tìm trên bàn phím mobile.
 * - Fallback tiếng Việt có dấu: nhãn dropdown loại mẫu ở cả hai
 *   file hiện "— (mã)" khi tên loại mẫu rỗng/toàn khoảng trắng
 *   và "Mẫu: <mã thô>" khi tên mẫu rỗng — không có chữ tiếng
 *   Việt cho biết thiếu tên như fallback "(không rõ số hồ sơ)"
 *   vòng 44; tên đệm khoảng trắng (cột char) cũng hiện nguyên
 *   đệm. Mã loại mẫu/số nhập viện đã tải gõ tay đệm khoảng
 *   trắng hiện nguyên đệm trong cảnh báo chưa tải lại, dòng đếm
 *   kết quả và thông báo lưu hạng mục.
 * - Tràn mobile: khối bọc nút Tải hạng mục của HangMucClient là
 *   <div> trần, thiếu min-w-0/max-w-full như khối bọc nút của
 *   ChamDiemClient (r31 S2); hàng nút Sửa/Xóa trong ô bảng cũng
 *   thiếu min-w-0/max-w-full để co theo ô hẹp thay vì ép bảng.
 * Mẫu 3 giữ nguyên: một xanh #003087, trắng chủ đạo, không
 * gradient/đa màu trang trí, đích chạm 44px, chữ nhập text-base.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');

function inputTag(src: string, name: string): string {
  const at = src.indexOf(`name="${name}"`);
  expect(at).toBeGreaterThan(-1);
  return src.slice(src.lastIndexOf('<input', at), src.indexOf('/>', at));
}

describe('MRQC r45 S2 — ChamDiemClient phím Tìm mobile (residual vòng 44)', () => {
  it('ba ô chữ trong biểu mẫu tìm/tải đều có enterKeyHint="search"', () => {
    for (const name of ['bllxDirect', 'zyh', 'blmc']) {
      const input = inputTag(chamDiem, name);
      expect(input).toContain('autoComplete="off"');
      expect(input).toContain('enterKeyHint="search"');
    }
    expect(chamDiem.match(/enterKeyHint="search"/g)).toHaveLength(3);
  });

  it('ô mã trực tiếp HangMucClient giữ enterKeyHint vòng 44, không trùng', () => {
    expect(inputTag(hangMuc, 'blmbIdDirect')).toContain('enterKeyHint="search"');
    expect(hangMuc.match(/enterKeyHint="search"/g)).toHaveLength(1);
  });

  it('ô nhập vẫn đích chạm 44px và chữ text-base qua inputCls hai file', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain(
        "'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base",
      );
    }
  });
});

describe('MRQC r45 S2 — fallback tiếng Việt có dấu cho nhãn dropdown loại mẫu', () => {
  it('cả hai file có helper tên nhãn: rỗng thành fallback, đệm thì trim', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain('function nameLabel(v: unknown, fallback: string): string {');
      expect(src).toContain("return text === '—' ? fallback : text.trim();");
    }
  });

  it('tên loại mẫu rỗng hiện "(không rõ tên loại mẫu)" kèm mã đã trim', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain(
        "label: `${nameLabel(t.Bllxmc, '(không rõ tên loại mẫu)')} (${trimmedCode(firstNonBlank(t.Bllx, t.Id))})`",
      );
      expect(src).not.toContain('label: `${fmt(t.Bllxmc)} (${fmt(firstNonBlank(t.Bllx, t.Id))})`');
    }
  });

  it('tên mẫu rỗng hiện "(không rõ tên mẫu, mã …)" thay vì mã thô trần', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain(
        "label: `Mẫu: ${nameLabel(firstNonBlank(t.Blmc, t.Mbmc), `(không rõ tên mẫu, mã ${trimmedCode(id)})`)}`",
      );
      expect(src).not.toContain('label: `Mẫu: ${fmt(firstNonBlank(t.Blmc, t.Mbmc, id))}`');
    }
  });
});

describe('MRQC r45 S2 — mã đã tải đệm khoảng trắng hiển thị đã trim', () => {
  it('ChamDiemClient cảnh báo chưa tải lại và dòng đếm dùng mã đã trim', () => {
    expect(chamDiem).toContain(
      'bảng bên dưới và nút Lưu vẫn thuộc loại mẫu ${trimmedCode(loadedFor.bllx)}, số nhập viện ${trimmedCode(loadedFor.zyh)} đã tải.',
    );
    expect(chamDiem).toContain(
      'cho loại mẫu {trimmedCode(loadedFor.bllx)}, số nhập viện {trimmedCode(loadedFor.zyh)}: {rows.length}',
    );
  });

  it('HangMucClient cảnh báo, dòng đếm và thông báo lưu dùng mã đã trim', () => {
    expect(hangMuc).toContain(
      'thao tác lưu/xóa vẫn thuộc loại mẫu ${trimmedCode(loadedFor)} đã tải.',
    );
    expect(hangMuc).toContain('` cho loại mẫu ${trimmedCode(loadedFor)}`');
    expect(hangMuc).toContain('} (loại mẫu ${trimmedCode(saveBlmbId)})`);');
  });
});

describe('MRQC r45 S2 — HangMucClient khung co chống tràn mobile', () => {
  it('khối bọc nút Tải hạng mục có min-w-0/max-w-full như ChamDiemClient', () => {
    const at = hangMuc.indexOf("'Tải hạng mục'");
    expect(at).toBeGreaterThan(-1);
    const before = hangMuc.slice(hangMuc.lastIndexOf('<div', at), at);
    expect(before).toContain('min-w-0');
    expect(before).toContain('max-w-full');
    expect(hangMuc).not.toContain('        <div>\n          <AppButton type="submit"');
  });

  it('hàng nút Sửa/Xóa trong ô bảng co theo ô hẹp, nút giữ 44px', () => {
    expect(hangMuc).toContain('<span className="flex min-w-0 max-w-full flex-wrap gap-2">');
    expect(hangMuc).toContain('min-h-[44px] min-w-[44px]');
  });
});

describe('MRQC r45 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không gradient, không text-xs', () => {
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});
