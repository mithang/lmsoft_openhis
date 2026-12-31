import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogOk } from '@/lib/catalog';

/**
 * Vòng 71 S7 web-base-web — sửa FAIL-BUILD lint trên nền
 * 01b95e5d2 do web-checker vòng 71 phát hiện, sửa đúng gốc
 * không bỏ qua lint:
 *
 * 1. OceanConfirmDialog.tsx: disable comment
 *    react-hooks/exhaustive-deps trỏ rule không tồn tại trong
 *    eslint config gốc (chỉ @eslint/js + typescript-eslint)
 *    nên chính comment là lỗi. Deps thật: restoreFocus chỉ
 *    đọc ref/document/helper import — nay ổn định bằng
 *    useCallback deps rỗng và hai effect khai [restoreFocus] /
 *    [request, restoreFocus], hành vi trả tiêu điểm giữ nguyên.
 * 2. catalog.ts catalogOk: destructure _ok/_data/_total/_source
 *    tạo bốn biến thừa bị no-unused-vars (config gốc không có
 *    ignore cho rest-sibling). Nay lọc khóa dự trữ bằng
 *    Reflect.ownKeys + Object.fromEntries: không biến thừa,
 *    extra hợp lệ giữ nguyên, __proto__ không đổi prototype,
 *    khóa không liệt kê vẫn bị bỏ như rest cũ.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const dialog = read('src/components/OceanConfirmDialog.tsx');
const catalog = read('src/lib/catalog.ts');

describe('vòng 71 S7 — bỏ disable comment rule không tồn tại', () => {
  it('OceanConfirmDialog không còn eslint-disable, deps thật đã khai', () => {
    expect(dialog).not.toContain('eslint-disable');
    expect(dialog).not.toMatch(/eslint-disable[^\n]*exhaustive-deps/);
    expect(dialog).toContain('const restoreFocus = useCallback(() => {');
    expect(dialog).toContain('}, []);');
    expect(dialog).toContain('[restoreFocus],');
    expect(dialog).toContain('}, [request, restoreFocus]);');
    // Hành vi cũ giữ nguyên: gỡ component khi đang mở vẫn trả
    // tiêu điểm, đóng qua request -> null vẫn trả tiêu điểm.
    expect(dialog).toContain('restoreFocus()');
  });

  it('catalog không còn biến thừa _ok/_data/_total/_source', () => {
    for (const pair of ['ok: _ok', 'data: _data', 'total: _total', 'source: _source']) {
      expect(catalog, pair).not.toContain(pair);
    }
    expect(catalog).not.toContain('eslint-disable');
    expect(catalog).toContain('Object.fromEntries(');
    expect(catalog).toContain('Reflect.ownKeys(extraSource)');
  });
});

describe('vòng 71 S7 — catalogOk giữ hành vi sau khi lọc khóa dự trữ', () => {
  it('extra không ghi đè ok/data/total/source, khóa hợp lệ giữ nguyên', async () => {
    const res = catalogOk([{ id: 1 }, { id: 2 }], 'GetsysNationList', {
      ok: false,
      data: [],
      total: 999,
      source: { endpoint: 'gia' },
      note: 'giu',
      orgFiltered: true,
      zero: 0,
      none: null,
    });
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.data).toEqual([{ id: 1 }, { id: 2 }]);
    expect(body.total).toBe(2);
    expect(body.source).toEqual({ endpoint: 'GetsysNationList' });
    expect(body.note).toBe('giu');
    expect(body.orgFiltered).toBe(true);
    expect(body.zero).toBe(0);
    expect(body.none).toBeNull();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('không extra / [] tổng 0 thật giữ nguyên', async () => {
    const body = (await catalogOk([], 'X').json()) as Record<string, unknown>;
    expect(body).toEqual({
      ok: true,
      data: [],
      total: 0,
      source: { endpoint: 'X' },
    });
  });

  it('__proto__ trong extra không đổi prototype, khóa không liệt kê bị bỏ', async () => {
    const extra = JSON.parse(
      '{"__proto__":{"polluted71":1},"note":"giu"}',
    ) as Record<string, unknown>;
    Object.defineProperty(extra, 'hidden', {
      value: 'an',
      enumerable: false,
    });
    const body = (await catalogOk([{ id: 1 }], 'X', extra).json()) as Record<
      string,
      unknown
    >;
    expect(body.note).toBe('giu');
    expect(body.hidden).toBeUndefined();
    expect(
      ({} as Record<string, unknown>).polluted71,
    ).toBeUndefined();
    expect(body.total).toBe(1);
  });

  it('mảng thưa / không phải mảng vẫn ném TypeError như vòng 70', () => {
    const sparse: unknown[] = [{ id: 1 }];
    sparse.length = 3;
    sparse[2] = { id: 3 };
    expect(() => catalogOk(sparse, 'X')).toThrow(TypeError);
    expect(() => catalogOk('abc' as unknown as unknown[], 'X')).toThrow(
      TypeError,
    );
  });
});
