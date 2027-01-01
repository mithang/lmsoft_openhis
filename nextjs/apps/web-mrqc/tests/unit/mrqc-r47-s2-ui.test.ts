import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 47 — S2 UI mẫu 3 (một xanh #003087, trắng chủ đạo,
 * không sidebar/gradient), chỉ component UI, rà tại nền f87773c5d.
 * Residual của fallback tên/mã vòng 45 (ChamDiem/HangMuc dropdown)
 * còn sót ở các component anh em:
 * - BllxTree: tên loại/mẫu rỗng hiện mã trần, cả tên lẫn mã rỗng
 *   hiện "—"/"↳ — (—)"; tên mẫu rỗng mà mã có thì hiện "mã (mã)"
 *   trùng; tên/mã đệm khoảng trắng (cột char) hiện nguyên đệm;
 *   "Mã loại —" không có chữ tiếng Việt. Nút mẫu (2 chỗ: trong
 *   loại + chưa ghép) thiếu sàn ngang 44px như nút loại vòng 38;
 *   khung chưa ghép/chi tiết/hàng đầu loại thiếu co ngang mobile.
 * - HangMucTypes: tên/mã loại rỗng hiện "—" trần (chỉ sr-only
 *   "Không có dữ liệu"), tên/mã đệm hiện nguyên đệm.
 * - TinNhanClient: bác sĩ không tên hiện mã trần trong dropdown
 *   người nhận, tên đệm hiện nguyên đệm trong nhãn.
 * - ManageBrowse: liên kết chi tiết dòng thiếu sàn ngang 44px
 *   (residual liên kết inline vòng 46); form/lọc client-side/kết
 *   quả/phân trang/chi tiết thiếu min-w-0/max-w-full co ngang.
 * Mẫu 3 giữ nguyên: một xanh #003087, trắng, không gradient.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const bllx = read('src/components/BllxTree.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');
const manage = read('src/components/ManageBrowse.tsx');
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';

describe('MRQC r47 S2 — BllxTree fallback tiếng Việt có dấu cho tên/mã rỗng', () => {
  it('helper nhãn loại/mẫu: rỗng thành fallback kèm mã đã trim, đệm thì trim', () => {
    expect(bllx).toContain('function typeLabel(type: BllxRecord): string {');
    expect(bllx).toContain(
      "return code ? `(không rõ tên loại bệnh án) (${code})` : '(không rõ tên loại bệnh án)';",
    );
    expect(bllx).toContain('function templateLabel(tpl: BlmbRecord): string {');
    expect(bllx).toContain(
      "return code ? `(không rõ tên mẫu bệnh án) (${code})` : '(không rõ tên mẫu bệnh án)';",
    );
    expect(bllx).toContain('return code ? `${name} (${code})` : name;');
  });

  it('chữ nhìn thấy trên nút loại/mẫu dùng nhãn fallback, hết "— (—)"/"mã (mã)"', () => {
    expect(bllx).toContain('{typeLabel(node.type)}');
    expect(bllx.split('{templateLabel(tpl)}').length - 1).toBe(2);
    expect(bllx).not.toContain(
      '{fmt(firstNonBlank(node.type.Bllxmc, node.type.Bllx))}\n                  </button>',
    );
    expect(bllx).not.toContain(
      '<span aria-hidden="true">↳ </span>{fmt(firstNonBlank(tpl.Mbmc, tpl.Mbbm))} ({fmt(tpl.Mbbm)})',
    );
  });

  it('mã loại đệm hiện đã trim, rỗng hiện "(không rõ mã loại)"', () => {
    expect(bllx).toContain(
      "Mã loại {trimmedCode(node.type.Bllx) || '(không rõ mã loại)'}",
    );
    expect(bllx).not.toContain('Mã loại {fmt(node.type.Bllx)}');
  });
});

describe('MRQC r47 S2 — BllxTree đích chạm 44px + khung co chống tràn mobile', () => {
  it('hai nút mẫu có sàn ngang 44px như nút loại vòng 38', () => {
    expect(
      bllx.split(
        `className="min-h-[44px] max-w-full ${ANYWHERE} text-left text-sm text-slate-800 underline decoration-slate-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]"`,
      ).length - 1,
    ).toBe(1);
    expect(
      bllx.split(
        `className="min-h-[44px] max-w-full ${ANYWHERE} text-left text-sm text-amber-900 underline decoration-amber-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] min-w-[44px]"`,
      ).length - 1,
    ).toBe(1);
  });

  it('hàng đầu loại, khung chưa ghép, chi tiết co ngang + bẻ chuỗi liền', () => {
    expect(bllx).toContain(
      '<div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 p-3">',
    );
    expect(bllx).toContain(
      'className="mt-3 min-w-0 max-w-full rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"',
    );
    expect(bllx).toContain(`<p className="min-w-0 max-w-full ${ANYWHERE}">`);
    expect(bllx).toContain('<ul className="mt-1 min-w-0 max-w-full">');
    expect(bllx.split('<li key={uniqueRowKey(trimmedCode(tpl.Id) || trimmedCode(tpl.Mbbm), tplIdx)} className="min-w-0 max-w-full py-1">').length - 1).toBe(2);
    expect(bllx).toContain(
      'className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(bllx).toContain(
      '<div className="flex min-w-0 max-w-full items-center justify-between gap-2">',
    );
  });
});

describe('MRQC r47 S2 — HangMucTypes fallback tên/mã loại', () => {
  it('tên loại rỗng hiện fallback có dấu, đệm thì trim', () => {
    expect(hangMucTypes).toContain(
      "{t.name.trim() ? t.name.trim() : '(không rõ tên loại bệnh án)'}",
    );
    expect(hangMucTypes).not.toContain('{t.name.trim() ? t.name :');
  });

  it('mã loại rỗng hiện "(không rõ mã loại)", đệm thì trim', () => {
    expect(hangMucTypes).toContain(
      "Mã loại {t.code.trim() ? t.code.trim() : '(không rõ mã loại)'}",
    );
    expect(hangMucTypes).not.toContain('Mã loại {t.code.trim() ? t.code :');
  });

  it('dòng loại co ngang mobile', () => {
    expect(hangMucTypes).toContain(
      'className="flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-3"',
    );
  });
});

describe('MRQC r47 S2 — TinNhanClient nhãn bác sĩ trong dropdown người nhận', () => {
  it('tên bác sĩ đệm hiện đã trim, rỗng hiện fallback kèm mã', () => {
    expect(tinNhan).toContain(
      'label: trimmedCode(d.RYXM)\n        ? `${trimmedCode(d.RYXM)} (${trimmedCode(d.RYDM)})`\n        : `(không rõ tên bác sĩ) (${trimmedCode(d.RYDM)})`,',
    );
    expect(tinNhan).not.toContain('? `${fmt(d.RYXM)} (${trimmedCode(d.RYDM)})`');
  });
});

describe('MRQC r47 S2 — ManageBrowse liên kết chi tiết 44px + khung co ngang', () => {
  it('liên kết chi tiết dòng có sàn ngang 44px như liên kết inline vòng 46', () => {
    expect(manage).toContain(
      `className="inline-flex min-h-[44px] items-center font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] max-w-full ${ANYWHERE} min-w-[44px]"`,
    );
  });

  it('form, lọc client-side, kết quả, phân trang, chi tiết co ngang', () => {
    expect(manage).toContain(
      'className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(manage).toContain(
      'className="mt-4 flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(manage).toContain(
      '<div className="mt-4 min-w-0 max-w-full" data-testid="manage-browse-result">',
    );
    expect(manage).toContain(
      'className="mt-3 flex min-w-0 max-w-full flex-wrap items-center gap-2"',
    );
    expect(manage).toContain(
      'className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(manage).toContain(
      '<div className="flex min-w-0 max-w-full items-center justify-between gap-2">',
    );
    expect(manage).toContain('<div className="min-w-0 max-w-full">');
  });
});

describe('MRQC r47 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không sidebar/gradient/text-xs trong file đã sửa', () => {
    for (const src of [bllx, hangMucTypes, tinNhan, manage]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('<aside');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});
