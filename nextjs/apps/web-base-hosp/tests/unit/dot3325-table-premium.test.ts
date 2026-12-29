import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3325 — PREMIUM bảng dưới hero, cơ sở V2.2 78371d719.
 * Bảng dùng chung BaseCrudClient (61 route) còn thường dưới hero
 * đậm: header gradient teal rất nhạt, cột số căn trái,
 * empty/loading một dòng chữ trần. Nâng cấp chỉ trình bày trong
 * style tự chứa .bh-crud3292 của chính component (không sửa
 * globals.css/Shell/route): header gradient navy->teal đậm dính
 * + chữ trắng đậm, khung thẻ bo góc/bóng lớp, zebra/hover/
 * focus-within/đã chọn, số liệu căn phải tabular-nums, badge
 * trạng thái gradient + chấm vòng, empty/loading biểu tượng +
 * khung xương, mobile cuộn ngang mượt không vỡ. Giữ nguyên
 * props/config, handler, API, dữ liệu, chữ trạng thái và
 * empty/loading, id/testid/aria. Tiếng Việt có dấu đầy đủ.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => {
  const path = join(appRoot, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
};
const crud = read('src/components/BaseCrudClient.tsx');
const count = (s: string, sub: string) => s.split(sub).length - 1;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3325 bảng premium BaseCrudClient', () => {
  it('khung bảng thẻ bo góc lớn, viền tint, bóng lớp, cuộn mượt', () => {
    expect(crud).toContain('.bh-crud3292 .bh-table-wrap{max-height:min(72vh,760px)');
    expect(crud).toContain('border:1px solid #c9e2db;border-radius:1.25rem');
    expect(crud).toContain('0 18px 38px -22px rgb(8 47 73/.35)');
    expect(crud).toContain('-webkit-overflow-scrolling:touch');
    expect(crud).toContain('scrollbar-width:thin;scrollbar-color:#99c9bd #eef6f3');
    expect(crud).toContain('.bh-table-wrap::-webkit-scrollbar-thumb');
    expect(count(crud, 'bh-table-wrap mt-4 max-w-full overflow-auto')).toBe(2);
  });

  it('header dính gradient navy->teal đậm, chữ trắng đậm giãn chữ, bo góc đầu', () => {
    expect(crud).toContain('.bh-crud3292 .bh-table thead th{position:sticky;top:0;z-index:3');
    expect(crud).toContain('background:linear-gradient(180deg,#123a52,#0d5c55);color:#fff');
    expect(crud).toContain('font-weight:800;letter-spacing:.055em;text-transform:uppercase');
    expect(crud).toContain('border-bottom:2px solid #14b8a6');
    expect(crud).toContain('thead th:first-child{border-top-left-radius:1.2rem}');
    expect(crud).toContain('thead th:last-child{border-top-right-radius:1.2rem}');
    // Không còn header nhạt trông thường của dot-3292.
    expect(crud).not.toContain('linear-gradient(180deg,#f0fdfa,#e2f2ee)');
    // Chữ trắng trên cả hai đầu gradient đạt AA.
    expect(contrast('#ffffff', '#123a52')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0d5c55')).toBeGreaterThanOrEqual(4.5);
  });

  it('zebra/hover/focus-within/đã chọn rõ, ô tabular + viền tinh tế', () => {
    expect(crud).toContain('tbody tr:nth-child(even){background:#f2f8f7}');
    expect(crud).toContain('tbody tr:hover{background:#e2f2ec;box-shadow:inset 3px 0 0 #14b8a6}');
    expect(crud).toContain('tbody tr:focus-within{background:#d3ede3');
    expect(crud).toContain('tr:has(>td input[type="checkbox"]:checked){background:#c9ead9');
    expect(crud).toContain('tbody td{padding:.8rem 1rem;border-bottom:1px solid #e3eeea;font-variant-numeric:tabular-nums}');
  });

  it('số liệu căn phải: cột numeric + khóa số thật, header và ô cùng class bh-num', () => {
    expect(crud).toContain(
      '.bh-crud3292 .bh-table .bh-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
    );
    // Header và ô dữ liệu dùng cùng điều kiện, không phụ thuộc giá trị dòng.
    expect(count(crud, "c.numeric || formatViDecimalCell(0, c.key) !== null ? ' bh-num' : ''")).toBe(2);
    // Định dạng số vi-VN giữ nguyên, không đổi dữ liệu hiển thị.
    expect(crud).toContain('formatViDecimalDisplay(row[c.key])');
    expect(crud).toContain('formatViDecimalCell(row[c.key], c.key)');
  });

  it('badge trạng thái gradient + chấm vòng, chữ Đang dùng/Ngừng dùng giữ nguyên, AA', () => {
    expect(crud).toContain('<span className={badgeOnCls}>Đang dùng (1)</span>');
    expect(crud).toContain('<span className={badgeOffCls}>Ngừng dùng (0)</span>');
    expect(crud).toContain('.bh-badge-on{background:linear-gradient(180deg,#ecfdf5,#d1fae5);border-color:#6ee7b7;color:#065f46}');
    expect(crud).toContain('.bh-badge-off{background:linear-gradient(180deg,#fff7ed,#ffedd5);border-color:#fdba74;color:#9a3412}');
    expect(crud).toContain('.bh-badge::before{content:""');
    expect(contrast('#065f46', '#d1fae5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#9a3412', '#ffedd5')).toBeGreaterThanOrEqual(4.5);
  });

  it('empty/loading có biểu tượng + khung xương, giữ nguyên chữ và role=status', () => {
    expect(count(crud, 'bh-table-state px-4 py-10')).toBe(4);
    expect(count(crud, 'className="bh-state-spinner"')).toBe(2);
    expect(count(crud, 'className="bh-state-skeleton"')).toBe(2);
    expect(crud).toContain('<span role="status">Đang tải dữ liệu thật…</span>');
    expect(crud).toContain('<span role="status">Đang tải quyền đã gán…</span>');
    expect(crud).toContain("'Không tải được dữ liệu — chưa xác định được danh mục có rỗng hay không.'");
    expect(crud).toContain("'Trang này không còn dữ liệu — danh mục vẫn còn bản ghi ở trang trước.'");
    expect(crud).toContain("'Chưa có dữ liệu.'");
    expect(crud).toContain("'Nhân viên này chưa được gán quyền ủy quyền thuốc.'");
    // Biểu tượng/khung xương thuần trang trí, ẩn khỏi cây trợ năng.
    expect(count(crud, 'aria-hidden="true" className="bh-state-icon"')).toBe(4);
    expect(count(crud, 'aria-hidden="true" className="bh-state-skeleton"')).toBe(2);
  });

  it('mobile cuộn ngang trong khung + bóng gợi ý mép, guard motion/forced-colors/print', () => {
    expect(crud).toContain('@media (max-width:640px)');
    expect(crud).toContain('inset -14px 0 14px -14px rgb(8 47 73/.4)');
    expect(crud).toContain('.bh-table thead th{padding:.8rem .75rem}');
    expect(crud).toContain('min-w-[560px]');
    expect(crud).toContain('@media (prefers-reduced-motion:reduce)');
    expect(crud).toContain('.bh-state-spinner,.bh-crud3292 .bh-state-skeleton span{animation:none}');
    expect(crud).toContain('@media (forced-colors:active)');
    expect(crud).toContain('background:Canvas;color:CanvasText');
    const print = crud.slice(crud.indexOf('@media print{.bh-crud3292'));
    expect(print).toContain('max-height:none;overflow:visible');
    expect(print).toContain('background:#fff;color:#000');
  });

  it('không đổi props/handler/API: tìm kiếm, thêm mới, sửa, xóa, phân trang giữ nguyên', () => {
    expect(crud).toContain('export function BaseCrudClient({ config }: { config: BaseCrudConfig })');
    expect(crud).toContain('onClick={applySearch}');
    expect(crud).toContain('onClick={openAdd}');
    expect(crud).toContain('onClick={() => void deleteRow(row)}>Xóa</button>');
    expect(crud).toContain('void load(p, appliedKeyword, appliedSearch)');
    expect(crud).toContain('data-testid="base-crud-count"');
    expect(crud).not.toContain('globals.css');
    expect(crud).not.toContain("from '@/components/Shell'");
  });
});
