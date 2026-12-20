import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  bffCount,
  bffErrorText,
  bffKeyText,
  bffMsgText,
  bffNoteText,
  bffObject,
  bffObjectRows,
} from '@/lib/bff-envelope';
import { resolveSafeNextPath } from '@/lib/safe-next';
import { fieldOf, parseSchedulePagination } from '@/lib/booking-esb';
import { filterCommercialInsurance, selectorPickValue, selectorPickedLabel } from '@/lib/sett-selector';
import { settCatalogColumns } from '@/lib/sett-catalog-columns';
import { isSettNotFound, SettApiError, settErrorMessage } from '@/lib/settapi';

/**
 * dot-1611 Sett residual (stacked dot-1602 d8bfb0c4d): residual ghi trong
 * report dot-1602 — LoginForm/Users/UserDetail/ChangePassword/SettParity
 * cùng lớp envelope, cộng hosp-api msg/token, total/records âm-lẻ-
 * Infinity còn sót (Users/Registration/dashboard/booking pagination),
 * entry hỏng selector/catalog, LoginForm open-redirect ?next=.
 * Chỉ hiển thị/điều hướng nội bộ — không đổi payload ghi/tiền.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const bad = [null, undefined, '', '   ', true, false, {}, [], ['A'], Number.NaN, Number.POSITIVE_INFINITY];

describe('dot-1611 bff-envelope mở rộng', () => {
  it('bffObject chỉ object thường; bffObjectRows bỏ entry hỏng, giữ dòng thật', () => {
    expect(bffObject({ ok: true })).toEqual({ ok: true });
    for (const v of [null, undefined, '', 'x', 0, true, [], [1]]) expect(bffObject(v)).toBeNull();
    expect(bffObject({})).toEqual({});
    expect(bffObjectRows([{ a: 1 }, null, 1, 'x', [], { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(bffObjectRows(null)).toEqual([]);
    expect(bffObjectRows({ rows: [] })).toEqual([]);
    expect(bffObjectRows([])).toEqual([]);
  });

  it('bffKeyText: chuỗi trim/số hữu hạn (0 giữ); object/bool/blank/Infinity -> null', () => {
    expect(bffKeyText(' 000000 ')).toBe('000000');
    expect(bffKeyText(0)).toBe('0');
    expect(bffKeyText(123)).toBe('123');
    for (const v of bad) expect(bffKeyText(v)).toBeNull();
  });

  it('bffMsgText: msg+sub giữ cả hai khi khác, trùng một lần, hỏng -> null', () => {
    expect(bffMsgText(' Xong ', ' chi tiết ')).toBe('Xong — chi tiết');
    expect(bffMsgText('Xong', 'Xong')).toBe('Xong');
    expect(bffMsgText(null, 'chỉ sub')).toBe('chỉ sub');
    expect(bffMsgText('chỉ msg')).toBe('chỉ msg');
    for (const v of bad) {
      expect(bffMsgText(v, v)).toBeNull();
      expect(bffErrorText(v, 'fallback')).toBe('fallback');
      expect(bffNoteText(v)).toBeNull();
    }
    expect(bffCount(0, 9)).toBe(0);
    for (const v of [-1, 1.5, Number.POSITIVE_INFINITY, '3', {}, null]) expect(bffCount(v, 9)).toBe(9);
  });
});

describe('dot-1611 safe-next (LoginForm + adopt cùng luật)', () => {
  it('chỉ path cùng origin; external/protocol-relative/backslash -> /', () => {
    expect(resolveSafeNextPath('/nguoi-dung?x=1')).toBe('/nguoi-dung?x=1');
    expect(resolveSafeNextPath('/')).toBe('/');
    for (const v of [null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil', 'nguoi-dung', 'javascript:alert(1)']) {
      expect(resolveSafeNextPath(v)).toBe('/');
    }
    const login = src('src/components/LoginForm.tsx');
    expect(login).toContain('resolveSafeNextPath(searchParams.get(\'next\'))');
    expect(login).toContain('bffErrorText(json?.error');
    expect(login).not.toContain('json.error ??');
    expect(src('src/lib/sso-adopt.ts')).toContain('return resolveSafeNextPath(next)');
  });
});

describe('dot-1611 auth/users/parity source-assert', () => {
  it('ChangePassword/Users/UserDetail qua bff helper, không raw error/total/render thô', () => {
    const change = src('src/components/ChangePasswordForm.tsx');
    expect(change).toContain('bffErrorText(json?.error');
    expect(change).toContain('bffNoteText(json.data)');
    expect(change).not.toContain('json.data ||');

    const users = src('src/app/nguoi-dung/UsersClient.tsx');
    expect(users).toContain('bffCount(body.total, list.length)');
    expect(users).toContain('bffObjectRows<UserRow>(body.data)');
    // dot-1985: account trích + guard null (dot-1832) trước encode.
    expect(users).toContain('const account = bffKeyText(r.account);');
    expect(users).toContain('encodeURIComponent(account)');
    expect(users).not.toContain('body?.error ??');
    expect(users).not.toContain("typeof body.total === 'number'");

    const detail = src('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('bffObject(body?.data)');
    expect(detail).toContain('bffErrorText(');
    expect(detail).not.toContain('body?.error ??');
    expect(detail).not.toContain('row.organizeName ??');
  });

  it('SettParityPanel: envelope/msg/sub/toRows/hideWhen fail-closed', () => {
    const panel = src('src/components/SettParityPanel.tsx');
    expect(panel).toContain('bffMsgText(json.msg, json.sub_msg)');
    expect(panel).toContain('bffErrorText(json.error');
    expect(panel).toContain('bffObjectRows<Row>(data)');
    expect(panel).toContain('bffCount(obj.records, rows.length)');
    expect(panel).toContain('bffNoteText(json.msg)');
    expect(panel).not.toContain('json.msg?.trim()');
    expect(panel).not.toContain('json.error?.trim()');
    expect(panel).not.toContain('String(row[section.rowAction.hideWhen.key]');
  });

  it('hosp-api/Registration/dashboard: msg-token-total fail-closed', () => {
    const hosp = src('src/lib/hosp-api.ts');
    expect(hosp).toContain('const token = bffNoteText(json?.data?.token)');
    expect(hosp).toContain('bffNoteText(json?.sub_msg)');
    expect(hosp).not.toContain('json?.sub_msg || json?.msg');
    expect(hosp).not.toContain('json.data.token');

    const reg = src('src/components/RegistrationSearch.tsx');
    expect(reg).toContain('bffCount(bffObject(data.pagination)?.records, list.length)'); // dot-1801
    expect(reg).not.toContain('Number.isFinite(records)');

    const dash = src('src/app/page.tsx');
    expect(dash).toContain('bffCount(registrations.pagination?.records, registrations.list.length)');
    expect(dash).toContain('bffCount(userRes.value.total, 0)');
    expect(dash).not.toContain('String(orgRes.reason)');
  });
});

describe('dot-1611 lib entry/pagination hỏng', () => {
  it('booking pagination chỉ nguyên hợp lệ; fieldOf entry hỏng -> undefined', () => {
    expect(parseSchedulePagination('{"page":1,"rows":20,"records":206}')).toEqual({ page: 1, rows: 20, records: 206 });
    expect(parseSchedulePagination('{"page":1,"rows":20,"records":0}')).toEqual({ page: 1, rows: 20, records: 0 });
    for (const s of [
      '{"page":0,"rows":20,"records":1}',
      '{"page":1,"rows":0,"records":1}',
      '{"page":1,"rows":20,"records":-1}',
      '{"page":1.5,"rows":20,"records":1}',
      '{"page":1,"rows":20,"records":1e999}',
      '{"page":1,"rows":20,"records":"206"}',
    ]) expect(parseSchedulePagination(s)).toBeNull();
    expect(fieldOf(null as never, 'mzh')).toBeUndefined();
    expect(fieldOf([] as never, 'mzh')).toBeUndefined();
    expect(fieldOf({ MZH: '1' }, 'mzh')).toBe('1');
  });

  it('selector/catalog entry hỏng không crash, khóa thật giữ', () => {
    expect(selectorPickValue(null as never, 'patid')).toBeNull();
    expect(selectorPickValue({ patid: 123 }, 'patid')).toBe('123');
    expect(selectorPickedLabel(null as never, ['blh'])).toBe('');
    expect(filterCommercialInsurance([null, { bxCode: 'BV01' }, 'x'] as never, '')).toEqual([{ bxCode: 'BV01' }]);
    expect(filterCommercialInsurance([{ bxCode: 'BV01' }], null as never)).toEqual([{ bxCode: 'BV01' }]);
    expect(settCatalogColumns('system', null as never, [null, { code: 'K1', name: 'Khoa' }] as never).map((c) => c.key)).toEqual(['code', 'name']);
    expect(settCatalogColumns('yb', {} as never, null as never).length).toBeGreaterThan(0);
  });

  it('settErrorMessage/isSettNotFound runtime không phải chuỗi không crash', () => {
    expect(settErrorMessage({ code: 20000, msg: {} as never, sub_msg: ' chi tiết ', sub_code: {} as never })).toBe('chi tiết');
    expect(settErrorMessage({ code: 20000, msg: '   ', sub_msg: null })).toBe('Sett.API trả mã 20000');
    expect(isSettNotFound(new SettApiError(40004, 'x', {} as never))).toBe(true);
    const settapi = src('src/lib/settapi.ts');
    expect(settapi).toContain('Number.isInteger(params.page)');
    expect(settapi).toContain('Number.isInteger(parsed.records)');
  });
});
