import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isVisitNumEmpty, normalizeVisitNum } from '@/lib/visit-num';
import { noticeCenterState } from '@/lib/notice-center';
import { noticeSendSuccessText } from '@/lib/notice-send';
import { orgRowsState } from '@/lib/orgs';

/**
 * dot-2473 review59 slice Home (A077/A079/A080/A081/A083), tiep dot-2458:
 * - Default.cshtml: panel "So luot kham" + "Thong ke loai kham", truc
 *   "1 Thang".."12 Thang", doughnut tong 0 -> "Chua co so lieu luot
 *   kham de ve bieu do." Next thieu nhan goc + trang thai rong.
 * - NoticeCenter cast tran json BFF: groups/inbox khong phai mang vo
 *   render, count lech hien so gia, field object qua cellText.
 * - NoticeSendForm bao "Da gui ... toi <input tho>" du BFF da dedupe
 *   (recipientCount dot-2459) va backend SUCCESS ke ca ma khong ton
 *   tai/khong ket noi (FindUser) — qua muc thanh cong gia.
 * - orgRowsState loc dong rac/coerce field rac thanh '' (dot-2132):
 *   BFF /api/co-so spec {organizeId:string,name:string}[] nen dong
 *   lech la upstream hong, khong duoc thanh co so "(chua dat ten)" gia.
 */
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-2473 A077/A079 visit-num rong + nhan goc Default', () => {
  it('isVisitNumEmpty: hasData tong 0 -> rong; root/co so -> khong', () => {
    expect(isVisitNumEmpty(normalizeVisitNum({ OutpatientList: [], InpatientList: [] }))).toBe(true);
    expect(isVisitNumEmpty(normalizeVisitNum(null))).toBe(false);
    expect(isVisitNumEmpty(normalizeVisitNum({ OutpatientList: [{ num: 1 }], InpatientList: [] }))).toBe(false);
  });
  it('chart/trang chu dung nhan goc + cau rong goc, truc "N Thang"', () => {
    const chart = src('src/components/VisitNumChart.tsx');
    expect(chart).toContain('Thống kê loại khám');
    expect(chart).toContain('Chưa có số liệu lượt khám để vẽ biểu đồ.');
    expect(chart).toContain('isVisitNumEmpty(data)');
    expect(chart).toContain('{m.month} Tháng');
    expect(src('src/app/page.tsx')).toContain('>Số lượt khám</h2>');
  });
});

describe('dot-2473 A081 noticeCenterState fail-closed', () => {
  const ok = {
    ok: true,
    groups: [{ GroupTag: 'ZKNotice01', GroupName: 'Nhom 1', GroupDesc: null, DefaultTitle: null, AppId: 'MRQC' }],
    inbox: [{ Id: null, GroupTag: 'ZKNotice01', GroupName: 'Nhom 1', Title: null, Content: 'x', SendFromName: null, SendFrom: '000000', CreateTime: '2026-12-24 10:00:00' }],
    groupCount: 1,
    inboxCount: 1,
    groupAppIds: ['MRQC'],
  };
  it('hop le giu nguyen; rong that [] giu', () => {
    expect(noticeCenterState(ok)?.groups).toHaveLength(1);
    expect(noticeCenterState({ ok: true, groups: [], inbox: [], groupCount: 0, inboxCount: 0, groupAppIds: [] })).not.toBeNull();
  });
  it('lech spec -> null: khong mang, count lech, field object, thieu dinh danh nhom', () => {
    for (const bad of [
      null, [], { ok: 'true', groups: [], inbox: [] },
      { ...ok, groups: {} }, { ...ok, inbox: 'x' },
      { ...ok, groupCount: 99 }, { ...ok, inboxCount: '1' },
      { ...ok, groupAppIds: [5] },
      { ...ok, groups: [{ GroupTag: 'A' }] },
      { ...ok, groups: [{ GroupTag: 'A', GroupName: { x: 1 } }] },
      { ...ok, inbox: [null] },
      { ...ok, inbox: [{ GroupName: 'G', Title: ['x'] }] },
    ]) {
      expect(noticeCenterState(bad)).toBeNull();
    }
  });
  it('component dung validator, khong cast tran/set tran', () => {
    const c = src('src/components/NoticeCenter.tsx');
    expect(c).toContain('noticeCenterState(json)');
    expect(c).not.toContain('as NoticeResponse');
  });
});

describe('dot-2473 A081 noticeSendSuccessText theo recipientCount BFF', () => {
  it('ack hop le -> text theo so ma da dedupe + caveat phien ket noi', () => {
    const text = noticeSendSuccessText({ ok: true, data: { recipientCount: 2 } });
    expect(text).toContain('2 mã người nhận');
    expect(text).toContain('đang kết nối');
  });
  it('ack lech -> null, khong bao thanh cong gia', () => {
    for (const bad of [null, {}, { ok: true }, { ok: true, data: {} }, { ok: true, data: { recipientCount: 0 } }, { ok: true, data: { recipientCount: '2' } }, { ok: true, data: { recipientCount: 1.5 } }, { ok: false, data: { recipientCount: 1 } }]) {
      expect(noticeSendSuccessText(bad)).toBeNull();
    }
  });
  it('form dung helper + nut nhan goc "Gui tin nhan", khong echo input tho', () => {
    const f = src('src/components/NoticeSendForm.tsx');
    expect(f).toContain('noticeSendSuccessText(json)');
    expect(f).not.toContain('Đã gửi thông báo tới ${user.trim()}');
    expect(f).toContain('Gửi tin nhắn');
  });
});

describe('dot-2473 A083 orgRowsState fail-closed theo spec BFF', () => {
  it('hop le: trim, ma/ten rong giu dong', () => {
    expect(orgRowsState([{ organizeId: ' org-1 ', name: ' Benh vien ' }, { organizeId: '', name: '' }])).toEqual([
      { organizeId: 'org-1', name: 'Benh vien' },
      { organizeId: '', name: '' },
    ]);
    expect(orgRowsState([])).toEqual([]);
  });
  it('dong/field lech -> null toan bo, khong loc/coerce thanh co so gia', () => {
    for (const bad of [
      [null], ['x'], [[1]],
      [{ organizeId: null, name: 'A' }],
      [{ name: 'A' }],
      [{ organizeId: {}, name: ['x'] }],
      [{ organizeId: 'a', name: 5 }],
      [{ organizeId: 'a', name: 'A' }, null],
    ]) {
      expect(orgRowsState(bad)).toBeNull();
    }
  });
  it('OrgsClient rong that khong bao thu tu khoa khac', () => {
    const c = src('src/components/OrgsClient.tsx');
    expect(c).toContain("orgs.length === 0 ? 'Chưa có cơ sở nào'");
  });
});
