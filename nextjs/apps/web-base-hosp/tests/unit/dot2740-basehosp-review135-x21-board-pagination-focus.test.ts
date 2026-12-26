import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2740 (review135 X-21, slice2): focus-return phân trang của
 * 4 board tra cứu còn lại (ChargeItem/Material/Medicine/Supplier
 * Search, dot-2718) vẫn trả về board, chưa theo mẫu đã chốt ở
 * CatalogClient dot-2712 + Diagnose/Dictionary dot-2734.
 *
 * Defect thật trên base 75e6a3cd9: bấm "Trang sau/trước" bằng bàn
 * phím → section bảng+nav unmount lúc loading (focus rơi BODY) →
 * tải xong effect dot-2718 focus board (đầu vùng kết quả). Người
 * dùng muốn sang trang tiếp phải Tab xuyên qua toàn bộ bảng mỗi
 * lần; ở trang biên cũng không có đích nút kề. Landmark/announcer/
 * aria-controls của 4 board đã đúng (role=region + aria-live đếm
 * + aria-controls results) nên slice này chỉ sửa focus-return.
 *
 * Quy trình 6 bước — Planning: nghiên cứu mẫu tương tự trong
 * portal (Catalog dot-2712, Diagnose/Dictionary dot-2734) + WAI-
 * ARIA APG focus management cho vùng kết quả cập nhật bất đồng bộ.
 * Senior UI/UX tự approve:
 * - Phân trang: trả focus nút gốc enabled → nút kề enabled
 *   (trang biên) → board (lỗi/rỗng, nav đã unmount). Tìm kiếm:
 *   vẫn về board (target null) như dot-2718/2734.
 * - Chỉ trả khi activeElement là BODY (không cướp focus khi đã
 *   tab đi nơi khác); pending chỉ tiêu sau chu kỳ loading thật
 *   (armed gate) + hoãn microtask kiểm tra loadingRef đồng bộ
 *   trong load() để chu kỳ tải mới không làm trả focus sớm.
 * - MedicineSearch lọc client-side theo mã jx (không có chu kỳ
 *   loading): handler arm sẵn để effect tiêu pending ở commit
 *   đổi trang — bấm tới trang cuối nút gốc disabled làm focus
 *   rơi BODY thì về nút kề; nút còn enabled còn focus thì không
 *   cướp. applyClientFilter hủy load server nên tắt loadingRef.
 * - Không đổi nhãn/flow/nghiệp vụ/API/payload/aria-controls/
 *   announcer. X-21 giữ PARTIAL, ma trận không tự promote (chưa
 *   live-check lại sau sửa, parent/web-checker quyết).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

/** Khối effect trả focus (từ marker dot-2740 tới deps array). */
function focusEffect(src: string): string {
  const start = src.indexOf('// dot-2740');
  expect(start).toBeGreaterThan(-1);
  const end = src.indexOf('}, [loading, page, rows]);', start);
  expect(end).toBeGreaterThan(start);
  return src.slice(start, end);
}

describe.each([
  {
    name: 'ChargeItemSearch',
    file: 'src/components/ChargeItemSearch.tsx',
    prevId: 'charge-item-search-prev',
    nextId: 'charge-item-search-next',
  },
  {
    name: 'MaterialSearch',
    file: 'src/components/MaterialSearch.tsx',
    prevId: 'material-search-prev',
    nextId: 'material-search-next',
  },
  {
    name: 'MedicineSearch',
    file: 'src/components/MedicineSearch.tsx',
    prevId: 'medicine-search-prev',
    nextId: 'medicine-search-next',
  },
  {
    name: 'SupplierSearch',
    file: 'src/components/SupplierSearch.tsx',
    prevId: 'supplier-search-prev',
    nextId: 'supplier-search-next',
  },
])('dot-2740 X-21 $name focus phân trang về nút gốc/kề/board', ({ file, prevId, nextId }) => {
  const src = () => read(file);

  it('pending chỉ tiêu sau chu kỳ loading thật (armed gate trước khi tiêu)', () => {
    const s = src();
    expect(s).toContain('const focusArmedRef = useRef(false)');
    expect(s).toContain('const loadingRef = useRef(false)');
    const fx = focusEffect(s);
    expect(fx).toContain('focusArmedRef.current = true');
    const armGuard = fx.indexOf('if (!focusArmedRef.current) return;');
    const consume = fx.indexOf('pendingFocusRef.current = false');
    expect(armGuard).toBeGreaterThan(-1);
    expect(consume).toBeGreaterThan(armGuard);
  });

  it('tải xong hoãn qua microtask + kiểm tra lại loadingRef đồng bộ trong load()', () => {
    const fx = focusEffect(src());
    expect(fx).toContain('queueMicrotask(');
    expect(fx).toContain('if (!pendingFocusRef.current || loadingRef.current) return;');
    const s = src();
    expect(s).toContain('loadingRef.current = true');
    expect(s).toContain('loadingRef.current = false');
  });

  it('đích phân trang: nút gốc enabled → nút kề enabled → board, chỉ khi rơi BODY', () => {
    const s = src();
    expect(s).toContain(`id="${prevId}"`);
    expect(s).toContain(`id="${nextId}"`);
    expect(s).toContain(
      'const focusTargetRef = useRef<{ id: string; fallbackId: string } | null>(null)',
    );
    const fx = focusEffect(s);
    expect(fx).toContain('document.activeElement === document.body');
    expect(fx).toContain('document.getElementById(target.id)');
    expect(fx).toContain('document.getElementById(target.fallbackId)');
    expect(fx).toContain('!origin.disabled');
    expect(fx).toContain('!sibling.disabled');
    expect(fx).toContain('resultsRef.current?.focus()');
  });

  it('handler phân trang ghi nút gốc + nút kề; tìm kiếm về board (target null)', () => {
    const s = src();
    expect(s).toContain(`{ id: '${nextId}', fallbackId: '${prevId}' }`);
    expect(s).toContain(`{ id: '${prevId}', fallbackId: '${nextId}' }`);
    expect(s).toContain('focusTargetRef.current = null');
  });
});

describe('dot-2740 X-21 MedicineSearch lọc client-side (không chu kỳ loading)', () => {
  const s = () => read('src/components/MedicineSearch.tsx');

  it('handler arm sẵn khi lọc client để pending không treo; server thì chờ loading', () => {
    const src = s();
    // Cả onSearch lẫn gotoPage đều phân biệt đường client/server.
    const armedPresets = src.match(/focusArmedRef\.current = clientFilter;/g) ?? [];
    expect(armedPresets.length).toBe(2);
    expect(src).toContain("const clientFilter = selectedJx !== '' && allRowsRef.current !== null;");
  });

  it('applyClientFilter hủy load server thì tắt loadingRef đồng bộ', () => {
    const src = s();
    const start = src.indexOf('const applyClientFilter');
    const end = src.indexOf('const load = useCallback', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(src.slice(start, end)).toContain('loadingRef.current = false');
  });
});
