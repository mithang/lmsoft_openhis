import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FALLBACK_MENU_ITEMS,
  MENU_EMPTY_MESSAGE,
  buildDynamicMenu,
  parseMenuResponse,
  pinnedNavItems,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2820 review148 slice2 (X-03/A020, residual r147: rebuild
 * GATE_FAIL nên menu A/B + fallback chưa live; seed dot-2809 có
 * 2 defect thật khi slice1 r147 chạy trên demo DB).
 * Defect thật:
 * 1. Seed lá B `/ItemsType/Index` không tồn tại trong Sys_Module
 *    demo (0 ứng viên, guard THROW 51463) + chain table varchar
 *    collation Latin xung đột Chinese_PRC_CI_AS của Sys_Module
 *    (Msg 468 rollback). Variant r147 đã chạy: lá B
 *    `/ItemsData/Index` Quản lý từ điển -> `/tu-dien`, chain
 *    COLLATE Chinese_PRC_CI_AS, marker Id/account giữ nguyên để
 *    cleanup gốc đảo ngược đúng. Slice này port variant vào repo
 *    (seed + verify), không chạy seed/login/ghi DB.
 * 2. Mục được cấp nhưng không hiển thị được bị nuốt lặng:
 *    unmappedCount (urlAddress không map được đích Next) và
 *    orphanCount BFF (thiếu nhóm cha) không hề hiện cho người
 *    dùng — menu một phần trông như trọn vẹn, còn cây toàn
 *    unmapped/orphan rơi `empty` với thông báo "chưa được cấp
 *    menu nào" sai sự thật (đã cấp, chỉ chưa hiển thị được).
 *    Nay authorized kèm cảnh báo đếm mục ẩn, empty-toàn-ẩn có
 *    thông báo riêng phân biệt 0-role/chưa cấp thật (dot-2815);
 *    orphanCount hỏng -> fallback fail-closed như identity echo.
 * Senior tự approve (quy trình 6 bước; least-privilege VN nhóm
 * 3/4 mục 5 + trạng thái tường minh admin console healthcare:
 * ẩn vì thiếu quyền khác ẩn vì thiếu cấu hình/đích).
 */

const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const seed = read('scripts/fake-seed/seed-zzfake146-menu.sql');
const verify = read('scripts/fake-seed/verify-zzfake146-menu.sql');
const cleanup = read('scripts/fake-seed/cleanup-zzfake146-menu.sql');
const doc = read('docs/menu-matrix.md');
const FALLBACK_HREFS = FALLBACK_MENU_ITEMS.map((i) => i.href);

function node(
  id: string,
  name: string,
  urlAddress: string | null,
  children: unknown[] = [],
) {
  return { id, name, urlAddress, ChildNodes: children };
}
function hrefs(items: DynamicMenuItem[]): (string | null)[] {
  return items.flatMap((i) => [i.href, ...hrefs(i.children)]);
}

/** Seed đã chạy r147: A Người dùng, B Quản lý từ điển. */
const payloadA = {
  ok: true,
  userCode: 'ZZFAKE_MENU_A',
  orphanCount: 0,
  authorizeMenu: [
    node('org', 'Tổ chức', null, [node('users', 'Người dùng', '/User/Index')]),
  ],
};
const payloadB = {
  ok: true,
  userCode: 'ZZFAKE_MENU_B',
  orphanCount: 0,
  authorizeMenu: [
    node('sys', 'Quản lý hệ thống', null, [
      node('dict', 'Quản lý từ điển', '/ItemsData/Index'),
    ]),
  ],
};

describe('dot-2820 seed menu A/B: lá B thật + collation (port variant r147)', () => {
  it('seed/verify dùng /ItemsData/Index -> /tu-dien, không còn lá ItemsType', () => {
    for (const sql of [seed, verify]) {
      expect(sql).toContain('/ItemsData/Index');
      expect(sql).toContain("'/tu-dien'");
      expect(sql).not.toContain('/ItemsType/Index');
      expect(sql).not.toContain('/tu-dien/loai-tu-dien');
    }
    expect(seed).toContain('Quan ly tu dien');
    expect(seed).not.toContain('Loai tu dien');
  });

  it('chain table COLLATE Chinese_PRC_CI_AS khớp Sys_Module', () => {
    expect(seed).toMatch(/@chainA TABLE \(Id varchar\(50\) COLLATE Chinese_PRC_CI_AS/);
    expect(seed).toMatch(/@chainB TABLE \(Id varchar\(50\) COLLATE Chinese_PRC_CI_AS/);
  });

  it('marker giữ nguyên để cleanup gốc đảo ngược; vẫn khóa + placeholder', () => {
    expect(seed).toContain('14600000-0000-4000-8000-000000000001');
    expect(seed).toContain('14600000-0000-4000-8000-000000000011');
    expect(seed).toContain('ZZFAKE146-LOCKED-NO-LOGIN');
    expect(cleanup).toContain('ZZFAKE_MENU_A');
    expect(cleanup).toContain('ZZFAKE_MENU_B');
    expect(verify).not.toMatch(/^\s*(INSERT|UPDATE|DELETE|MERGE)\b/im);
  });

  it('A chỉ Người dùng, B chỉ Quản lý từ điển; chéo danh tính fallback', () => {
    const a = pinnedNavItems(parseMenuResponse(payloadA, 'ZZFAKE_MENU_A'));
    const b = pinnedNavItems(parseMenuResponse(payloadB, 'ZZFAKE_MENU_B'));
    expect(hrefs(a)).toContain('/to-chuc/nguoi-dung');
    expect(hrefs(a)).not.toContain('/tu-dien');
    expect(hrefs(b)).toContain('/tu-dien');
    expect(hrefs(b)).not.toContain('/to-chuc/nguoi-dung');
    expect(parseMenuResponse(payloadB, 'ZZFAKE_MENU_A').kind).toBe('fallback');
    expect(parseMenuResponse(payloadA, 'ZZFAKE_MENU_B').kind).toBe('fallback');
  });
});

describe('dot-2820 mục cấp mà ẩn: cảnh báo tường minh, không rỗng giả', () => {
  it('authorized + 1 unmapped: vẫn hiện mục cấp được + cảnh báo đếm ẩn', () => {
    const s = parseMenuResponse(
      {
        ok: true,
        userCode: 'ZZFAKE_MENU_B',
        orphanCount: 0,
        authorizeMenu: [
          node('sys', 'Quản lý hệ thống', null, [
            node('dict', 'Quản lý từ điển', '/ItemsData/Index'),
            node('legacy', 'Mục cũ', '/ChuaCoTrang/Index'),
          ]),
        ],
      },
      'ZZFAKE_MENU_B',
    );
    expect(s.kind).toBe('authorized');
    expect(hrefs(s.items)).toContain('/tu-dien');
    expect(s.unmappedCount).toBe(1);
    expect(s.orphanCount).toBe(0);
    expect(s.message).toContain('1 mục menu được cấp chưa hiển thị');
  });

  it('authorized + orphanCount BFF > 0: cảnh báo, không trọn vẹn giả', () => {
    const s = parseMenuResponse(
      { ...payloadA, orphanCount: 2 },
      'ZZFAKE_MENU_A',
    );
    expect(s.kind).toBe('authorized');
    expect(s.orphanCount).toBe(2);
    expect(s.message).toContain('2 mục menu được cấp chưa hiển thị');
  });

  it('cây toàn unmapped: empty riêng "đã cấp nhưng chưa hiển thị", khác chưa cấp', () => {
    const s = buildDynamicMenu([
      node('legacy', 'Mục cũ', '/ChuaCoTrang/Index'),
    ]);
    expect(s.kind).toBe('empty');
    expect(s.items.map((i) => i.href)).toEqual(FALLBACK_HREFS);
    expect(s.message).not.toBe(MENU_EMPTY_MESSAGE);
    expect(s.message).toContain('đã được cấp 1 mục menu');
    expect(s.message).toContain('chưa hiển thị');
  });

  it('authorizeMenu rỗng nhưng orphan > 0: empty riêng, không "chưa cấp"', () => {
    const s = parseMenuResponse(
      { ok: true, userCode: 'ZZFAKE_MENU_A', data: [], authorizeMenu: [], orphanCount: 3 },
      'ZZFAKE_MENU_A',
    );
    expect(s.kind).toBe('empty');
    expect(s.orphanCount).toBe(3);
    expect(s.message).not.toBe(MENU_EMPTY_MESSAGE);
    expect(s.message).toContain('đã được cấp 3 mục menu');
  });

  it('root data phẳng toàn orphan/vòng cha: empty riêng đếm đúng, không fallback lỗi', () => {
    const s = parseMenuResponse(
      {
        ok: true,
        userCode: 'ZZFAKE_ROOT',
        authorizeMenu: null,
        orphanCount: 0,
        data: [
          { id: 'a', name: 'A', urlAddress: '/User/Index', parentId: 'b' },
          { id: 'b', name: 'B', urlAddress: null, parentId: 'a' },
          { id: 'c', name: 'C', urlAddress: '/ItemsData/Index', parentId: 'thieu' },
        ],
      },
      'ZZFAKE_ROOT',
    );
    expect(s.kind).toBe('empty');
    expect(s.orphanCount).toBe(3);
    expect(s.message).toContain('đã được cấp 3 mục menu');
  });

  it('0-role/chưa cấp thật giữ nguyên empty dot-2815; orphan hỏng -> fallback', () => {
    const zero = parseMenuResponse(
      { ok: true, userCode: 'ZZFAKE_ZERO', data: [], authorizeMenu: [], orphanCount: 0 },
      'ZZFAKE_ZERO',
    );
    expect(zero.kind).toBe('empty');
    expect(zero.message).toBe(MENU_EMPTY_MESSAGE);
    for (const orphanCount of [-1, 1.5, '2', null, 99999]) {
      const s = parseMenuResponse(
        { ...payloadA, orphanCount },
        'ZZFAKE_MENU_A',
      );
      expect(s.kind, String(orphanCount)).toBe('fallback');
      expect(s.items.map((i) => i.href)).toEqual(FALLBACK_HREFS);
    }
  });

  it('root chuỗi cha sâu bất thường: fallback trần sâu, không tràn stack đếm orphan', () => {
    const data = Array.from({ length: 300 }, (_, i) => ({
      id: `n${i}`,
      name: `N${i}`,
      urlAddress: i === 299 ? '/User/Index' : null,
      parentId: i === 0 ? null : `n${i - 1}`,
    }));
    const s = parseMenuResponse(
      { ok: true, userCode: 'ZZFAKE_ROOT', authorizeMenu: null, orphanCount: 0, data },
      'ZZFAKE_ROOT',
    );
    expect(s.kind).toBe('fallback');
  });

  it('docs/menu-matrix.md ghi §13 dot-2820 + lá B ItemsData', () => {
    expect(doc).toContain('dot-2820');
    expect(doc).toContain('/ItemsData/Index');
    expect(doc).toContain('Chinese_PRC_CI_AS');
  });
});
