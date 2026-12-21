import { describe, expect, it } from 'vitest';
import {
  normalizeNotice, normalizeRole, normalizeShortcutMenu,
  normalizeSysLogGrid, normalizeTreeNode,
} from '@/lib/sso-admin-shared';

// dot-2100 (partial-fix55): px/checkstate/noticeStu + total/page/records
// lưới SysLog là int ở backend (px int?, checkstate int, NoticeStu
// (int)enum, Pagination int?) nhưng pickFiniteNumber trần cho lẻ/âm qua.
describe('dot-2100 pickIntNumber (sso)', () => {
  it('px int thật giữ nguyên (kể cả âm DB), lẻ lùi alias thật/null', () => {
    expect(normalizeRole({ id: 'r1', name: 'A', px: 3 }).px).toBe(3);
    expect(normalizeRole({ id: 'r1', name: 'A', px: -1 }).px).toBe(-1);
    expect(normalizeRole({ id: 'r1', name: 'A', px: 1.5, Px: 4 }).px).toBe(4);
    expect(normalizeRole({ id: 'r1', name: 'A', px: 1.5 }).px).toBeNull();
    expect(normalizeShortcutMenu({ id: 'm1', px: 2.5 }).px).toBeNull();
  });

  it('checkstate/noticeStu lẻ thành 0/null, int thật giữ', () => {
    expect(normalizeTreeNode({ id: 'n1', checkstate: 1 }).checkstate).toBe(1);
    expect(normalizeTreeNode({ id: 'n1', checkstate: 0.5 }).checkstate).toBe(0);
    expect(normalizeNotice({ id: 'x', noticeStu: 1 }).noticeStu).toBe(1);
    expect(normalizeNotice({ id: 'x', noticeStu: 1.5 }).noticeStu).toBeNull();
    expect(normalizeNotice({ id: 'x', noticeStu: '1', NoticeStu: 2 }).noticeStu).toBe(2);
  });

  it('lưới SysLog: total/page/records lẻ/âm -> lỗi (dot-2164), thật giữ', () => {
    expect(normalizeSysLogGrid({ rows: [{}], total: 3, page: 2, records: 25 }))
      .toMatchObject({ total: 3, page: 2, records: 25 });
    expect(() => normalizeSysLogGrid({ rows: [{}, {}], total: 2.5, page: -3, records: -5 }))
      .toThrow('không đúng định dạng');
    expect(() => normalizeSysLogGrid({ rows: [], total: 0, page: 0, records: 0 }))
      .toThrow('không đúng định dạng');
    expect(normalizeSysLogGrid({ rows: [], total: 0, page: 1, records: 0 }))
      .toMatchObject({ total: 0, page: 1, records: 0 });
  });
});
