import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2734 (review134 X-21, slice2): sửa focus phân trang
 * DiagnoseLookup/SysDictionary rơi BODY — FAIL thật vòng 133
 * web-check (cả 2 họ × 2 viewport, next_focus_pass=False).
 *
 * Nguyên nhân (xác nhận trong code dot-2724): effect trả focus
 * phụ thuộc [loading, page, result/res] chạy ngay ở commit đổi
 * page khi `loading` còn false (load() setLoading(true) trong
 * effect chạy trước nhưng state chưa render lại) và nút phân
 * trang còn focus → effect tiêu pendingFocusRef mà không focus
 * (activeElement chưa phải BODY); commit loading sau đó unmount
 * bảng+nav làm focus rơi BODY; tải xong pending đã mất nên
 * không ai trả focus.
 *
 * Nghiên cứu app tương tự: mẫu CatalogClient dot-2712 (ghi nút
 * gốc + nút kề, effect trả focus chỉ khi focus đã rơi BODY,
 * nút gốc disabled ở trang biên thì nút kề), WAI-ARIA APG
 * focus management cho vùng kết quả cập nhật bất đồng bộ.
 * Senior UI/UX tự approve (quy trình 6 bước):
 * - Pending chỉ được tiêu sau khi đã qua một chu kỳ loading
 *   thật (focusArmedRef đặt khi effect thấy loading=true);
 *   commit đổi page với loading=false giữ nguyên pending.
 * - Khi loading xong, hoãn quyết định qua queueMicrotask và
 *   kiểm tra lại loadingRef đồng bộ trong load(): nếu một chu
 *   kỳ tải mới đã bắt đầu (kẹp trang cuối setPage + reload)
 *   thì giữ pending chờ chu kỳ đó, không trả focus sớm rồi
 *   lại rơi BODY khi nav unmount lần nữa.
 * - Đích trả focus phân trang: nút gốc nếu còn enabled, else
 *   nút kề enabled (trang biên), else board — người dùng bấm
 *   Trang sau liên tục giữ vị trí như Catalog; tìm/mở loại/
 *   quay lại vẫn trả về board. Chỉ trả khi activeElement là
 *   BODY (không cướp focus khi đã tab đi nơi khác).
 * - Tìm lại đúng từ khóa ở trang 1 không kích hoạt tải nên
 *   không đặt pending (tránh pending treo tiêu ở chu kỳ lạ).
 * - Không đổi nhãn/flow/nghiệp vụ/API/payload/aria-controls
 *   dot-2724. X-21 giữ PARTIAL, ma trận không tự promote
 *   (chưa live-check lại sau sửa).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

/** Khối effect trả focus (từ marker dot-2734 tới deps array). */
function focusEffect(src: string): string {
  const start = src.indexOf('// dot-2734');
  expect(start).toBeGreaterThan(-1);
  const end = src.indexOf('}, [loading,', start);
  expect(end).toBeGreaterThan(start);
  return src.slice(start, end);
}

describe.each([
  {
    name: 'DiagnoseLookup',
    file: 'src/components/DiagnoseLookup.tsx',
    prevId: 'chan-doan-prev',
    nextId: 'chan-doan-next',
  },
  {
    name: 'SysDictionary',
    file: 'src/components/SysDictionary.tsx',
    prevId: 'tu-dien-prev',
    nextId: 'tu-dien-next',
  },
])('dot-2734 X-21 $name focus phân trang không rơi BODY', ({ file, prevId, nextId }) => {
  const src = () => read(file);

  it('pending chỉ tiêu sau chu kỳ loading thật (armed gate trước khi tiêu)', () => {
    const s = src();
    expect(s).toContain('const focusArmedRef = useRef(false)');
    expect(s).toContain('const loadingRef = useRef(false)');
    const fx = focusEffect(s);
    // Thấy loading=true thì arm và giữ pending.
    expect(fx).toContain('focusArmedRef.current = true');
    // Chưa arm (commit đổi page, loading còn false) thì dừng,
    // KHÔNG tiêu pending như dot-2724.
    const armGuard = fx.indexOf('if (!focusArmedRef.current) return;');
    const consume = fx.indexOf('pendingFocusRef.current = false');
    expect(armGuard).toBeGreaterThan(-1);
    expect(consume).toBeGreaterThan(armGuard);
  });

  it('tải xong hoãn qua microtask + kiểm tra lại loadingRef (kẹp trang/reload)', () => {
    const fx = focusEffect(src());
    expect(fx).toContain('queueMicrotask(');
    // Chu kỳ tải mới đã bắt đầu đồng bộ trong load() thì giữ
    // pending chờ, không trả focus sớm.
    expect(fx).toContain('if (!pendingFocusRef.current || loadingRef.current) return;');
    // loadingRef đồng bộ trong load(): bật khi bắt đầu, tắt khi
    // lượt tải mới nhất kết thúc.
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

  it('handler phân trang ghi nút gốc + nút kề; tìm/mở/quay lại về board (target null)', () => {
    const s = src();
    expect(s).toContain(`{ id: '${nextId}', fallbackId: '${prevId}' }`);
    expect(s).toContain(`{ id: '${prevId}', fallbackId: '${nextId}' }`);
    expect(s).toContain('focusTargetRef.current = null');
    // Mỗi handler đặt pending đều reset armed cho chu kỳ mới.
    const resets = s.match(/focusArmedRef\.current = false/g) ?? [];
    const pendings = s.match(/pendingFocusRef\.current = true/g) ?? [];
    expect(resets.length).toBeGreaterThanOrEqual(pendings.length);
  });
});
