import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bffObject, bffObjectRows } from '@/lib/bff-envelope';
import { resolveSafeNextPath } from '@/lib/safe-next';

/**
 * dot-1621 Sett residual (stacked dot-1611 599fb0e71):
 * 1) safe-next bypass tab/newline (verify dot-1611 CONDITIONAL):
 *    '/\t/evil.example' trước đây trả nguyên, URL parser xoá tab/LF/CR
 *    thành http://evil.example/ — nay từ chối mọi ký tự \u0000-\u0020,
 *    đóng cả LoginForm lẫn sso-adopt (dùng chung resolveSafeNextPath).
 * 2) Envelope JSON null guard ở MỌI component còn lại (dot-1611 mới làm
 *    LoginForm/Users/ChangePassword/SettParityPanel): `res.json()` không
 *    catch + `!json.ok` crash khi body là JSON null/không phải JSON.
 * 3) Null array elements: `data: [null, ...]` lọt vào state render
 *    `row.field` crash panel / đếm tổng giả -> bffObjectRows trước setRows.
 * 4) Server: parity route body null crash body.action; settapi envelope/
 *    data sai dạng ném SyntaxError/ZodError thô; sett-parity msg/sub_msg/
 *    sub_code object crash .trim(). Không đổi payload ghi/tiền, không
 *    đụng formatCellValue (package i18n).
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1621 safe-next chặn control/space (tab/LF/CR bypass)', () => {
  it('path thật giữ nguyên; tab/LF/CR/space/control -> /', () => {
    expect(resolveSafeNextPath('/')).toBe('/');
    expect(resolveSafeNextPath('/nguoi-dung?x=1')).toBe('/nguoi-dung?x=1');
    expect(resolveSafeNextPath('/tong-quan#muc-1')).toBe('/tong-quan#muc-1');
    for (const v of [
      '/\t/evil.example',
      '/\n/evil.example',
      '/\r/evil.example',
      '/\r\n/evil.example',
      '/ /evil.example',
      ' /\t/evil.example',
      '/\u0000/evil.example',
      '/\u000b/evil.example',
      '/\u000c/evil.example',
      '/\u001f/evil.example',
      '/nguoi dung',
      '/nguoi-dung\t',
      '\t/nguoi-dung',
      '//evil.example',
      'https://evil.example',
      '/\\evil.example',
      '',
      null,
      undefined,
    ]) {
      expect(resolveSafeNextPath(v)).toBe('/');
    }
    // Chứng minh bypass cũ thật: URL parser xoá tab -> host ngoài.
    expect(new URL('/\t/evil.example', 'http://127.0.0.1:3000').href).toBe('http://evil.example/');
    expect(new URL(resolveSafeNextPath('/\t/evil.example'), 'http://127.0.0.1:3000').href).toBe(
      'http://127.0.0.1:3000/',
    );
  });

  it('một luật chung cho LoginForm + sso-adopt, regex đúng khoảng cấm', () => {
    // dot-1985: kiem charCode tuong duong regex cu (lint no-control-regex).
    expect(src('src/lib/safe-next.ts')).toContain('code <= 0x20');
    expect(src('src/lib/safe-next.ts')).toContain('code >= 0x7f && code <= 0x9f');
    expect(src('src/components/LoginForm.tsx')).toContain(
      "resolveSafeNextPath(searchParams.get('next'))",
    );
    expect(src('src/lib/sso-adopt.ts')).toContain('return resolveSafeNextPath(next)');
  });
});

describe('dot-1621 envelope JSON null guard toàn web-sett', () => {
  it('mọi .json() ở component đều catch null; không !json.ok trần (trừ parity đã normalize {})', () => {
    const dir = join(process.cwd(), 'src/components');
    const files = readdirSync(dir).filter((f) => f.endsWith('.tsx'));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const text = readFileSync(join(dir, f), 'utf8');
      expect(text, f).not.toContain('.json()) as');
      if (f !== 'SettParityPanel.tsx') {
        expect(text, f).not.toContain('!json.ok');
        expect(text, f).not.toContain('bffErrorText(json.error');
        expect(text, f).not.toContain('bffNoteText(json.note');
      }
    }
    // fetchJson helper normalize envelope null/mảng/chuỗi -> { ok: false }
    for (const f of [
      'InHosSummary',
      'KioskLookup',
      'PatientLookup',
      'RecordSummary',
      'UpcomingAppointments',
      'VisitTimeline',
    ]) {
      expect(src(`src/components/${f}.tsx`), f).toContain(
        'bffObject(await res.json().catch(() => null)) ?? { ok: false }',
      );
    }
    expect(bffObject(null)).toBeNull();
    expect(bffObject([null])).toBeNull();
    expect(bffObject({ ok: true })).toEqual({ ok: true });
  });

  it('null array elements bị bỏ trước setRows/render/đếm, dòng thật giữ', () => {
    expect(bffObjectRows([null, { xm: 'A' }, null, 1, 'x', [], { xm: 'B' }])).toEqual([
      { xm: 'A' },
      { xm: 'B' },
    ]);
    const banned = [
      'setRows(json.data)',
      'setDetailRows(json.data)',
      'setUnpaid(json.data)',
      'setOrders(json.data)',
      'setScheduleRows(json.data)',
      'rows: json.data as Row[]',
      '(json.data as { list: Row[] }).list',
      'setUsage(json.data)',
      'setForms(json.data)',
      'nameFromRows(json.data)',
      'partitionInHosByDischarge(json.data)',
      'const rows = json.data as Row[]',
    ];
    const dir = join(process.cwd(), 'src/components');
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.tsx'))) {
      const text = readFileSync(join(dir, f), 'utf8');
      for (const b of banned) expect(text, `${f}: ${b}`).not.toContain(b);
    }
    for (const f of [
      'AdminOpsDashboard',
      'BillUnpaidLookup',
      'DepartmentCatalog',
      'DischargeList',
      'DrugUsageDictionary',
      'InHosList',
      'InHosPatientSearch',
      'ItemizedStatement',
      'KioskLookup',
      'LisReportSearch',
      'OrderSearch',
      'PatientLookup',
      'RecordSummary',
      'RegRecordSearch',
      'ShiftHandoverBoard',
    ]) {
      expect(src(`src/components/${f}.tsx`), f).toContain('bffObjectRows<');
    }
    // Discharge đếm tổng từ rows đã lọc, không đếm null thành bệnh nhân.
    expect(src('src/components/DischargeList.tsx')).toContain('setTotalInHos(rows.length)');
  });
});

describe('dot-1621 server envelope fail-closed', () => {
  it('parity route: body null/mảng -> 400, không crash body.action', () => {
    const route = src('src/app/api/sett/parity/route.ts');
    expect(route).toContain('const body = bffObject(parsed);');
    expect(route).toContain('const params = bffObject(body.params) ?? {};');
    expect(route).not.toContain('as { action?: unknown; params?: unknown }');
  });

  it('settapi: envelope/data safeParse -> SettApiError, không parse thô', () => {
    const settapi = src('src/lib/settapi.ts');
    expect(settapi).toContain('SettResponseSchema.safeParse(await res.json().catch(() => null))');
    expect(settapi).toContain('dataSchema.safeParse(env.data.data)');
    expect(settapi).not.toContain('SettResponseSchema.parse(json)');
    expect(settapi).not.toContain('dataSchema.parse(env.data)');
    expect(settapi).not.toContain('await res.json()) as unknown');
  });

  it('sett-parity: envelope/msg/sub/code normalize trước .trim()/route', () => {
    const parity = src('src/lib/sett-parity.ts');
    expect(parity).toContain('const raw = bffObject(await res.json().catch(() => null));');
    expect(parity).toContain('msg: bffNoteText(raw.msg)');
    expect(parity).toContain('sub_code: bffNoteText(raw.sub_code)');
    expect(parity).toContain('sub_msg: bffNoteText(raw.sub_msg)');
    expect(parity).toContain('Number.isInteger(raw.code)');
  });
});
