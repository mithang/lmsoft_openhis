import { describe, expect, it } from 'vitest';

import { noticeCenterState } from '@/lib/notice-center';
import {
  NoticeGroupSchema,
  NoticeItemSchema,
  summarizeNotice,
} from '@/lib/notice';

/**
 * dot-2716 review131 slice2 (respawn ke hoach dot-2711 r130,
 * khong gui notice that, 0 POST/DB): schema server lib/notice
 * dong bo strict voi client notice-center dot-2703.
 * - Dinh danh bat buoc (Id/GroupTag/OrganizeId/zt/SendFrom/
 *   Recipient) chua khoang trang/tran 256 tung qua BFF roi
 *   client tu choi ca NoticeCenter hoac khong ai chan.
 * - Field tuy chon ep so thanh chuoi gia, khong tran/ve sinh.
 * - CreateTime trim lang hai phia; summarizeNotice trim+dedupe
 *   lang AppId; looseStr zt nhan chuoi bat ky.
 */

const group = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom thong bao 1',
  GroupDesc: 'Mo ta',
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: 'Tieu de mac dinh',
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};

const item = {
  Id: 'n1',
  NoticeId: 'nt1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom thong bao 1',
  Title: 'Tieu de',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: 'Quan tri',
  Recipient: '000001',
  RecipientName: 'Nguoi nhan',
  NoticeStu: 0,
  AppId: 'MRQC',
  AppName: 'Ung dung MRQC',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};

describe('dot-2716 notice schema dinh danh bat buoc strict', () => {
  it('dong hop le giu nguyen van, ten co khoang trang van hop le', () => {
    expect(NoticeGroupSchema.parse(group)).toMatchObject(group);
    expect(NoticeItemSchema.parse(item)).toMatchObject(item);
  });

  it('dinh danh bat buoc chua khoang trang -> fail-closed', () => {
    for (const [field, bad] of [
      ['Id', ' g1'],
      ['GroupTag', 'ZK Notice01'],
      ['GroupTag', ' ZKNotice01 '],
      ['OrganizeId', 'org 1'],
      ['zt', ' 1'],
    ] as const) {
      expect(
        NoticeGroupSchema.safeParse({ ...group, [field]: bad }).success,
        `group ${field}=${JSON.stringify(bad)}`,
      ).toBe(false);
    }
    for (const [field, bad] of [
      ['GroupTag', 'ZK\tNotice01'],
      ['SendFrom', '000 000'],
      ['Recipient', '000001 '],
    ] as const) {
      expect(
        NoticeItemSchema.safeParse({ ...item, [field]: bad }).success,
        `item ${field}=${JSON.stringify(bad)}`,
      ).toBe(false);
    }
  });

  it('dinh danh bat buoc vuot tran 256 / GroupName vuot 2000 -> fail', () => {
    expect(
      NoticeGroupSchema.safeParse({ ...group, GroupTag: 'x'.repeat(257) })
        .success,
    ).toBe(false);
    expect(
      NoticeGroupSchema.safeParse({ ...group, GroupName: 'x'.repeat(2001) })
        .success,
    ).toBe(false);
    expect(
      NoticeGroupSchema.safeParse({ ...group, GroupTag: 'x'.repeat(256) })
        .success,
    ).toBe(true);
  });
});

describe('dot-2716 notice schema field tuy chon strict', () => {
  it('so/bool o field tuy chon -> null, khong ep chuoi gia', () => {
    expect(NoticeGroupSchema.parse({ ...group, AppId: 123 }).AppId).toBeNull();
    const parsed = NoticeItemSchema.parse({
      ...item,
      Id: 123,
      NoticeId: 0,
      Title: 0,
      AppName: 123,
      SendFromName: true,
    });
    expect(parsed.Id).toBeNull();
    expect(parsed.NoticeId).toBeNull();
    expect(parsed.Title).toBeNull();
    expect(parsed.AppName).toBeNull();
    expect(parsed.SendFromName).toBeNull();
  });

  it('chuoi tuy chon lech spec -> null (trang/an/bidi/tran)', () => {
    for (const bad of [' MRQC', 'MR QC', 'MR\u200bQC', 'x'.repeat(257)]) {
      expect(
        NoticeGroupSchema.parse({ ...group, AppId: bad }).AppId,
        JSON.stringify(bad),
      ).toBeNull();
    }
    for (const bad of ['\u200b', 'abc\u202edef', 'abc\ud800', 'x'.repeat(2001)]) {
      expect(
        NoticeItemSchema.parse({ ...item, Title: bad }).Title,
        JSON.stringify(bad),
      ).toBeNull();
    }
    expect(
      NoticeItemSchema.parse({ ...item, Content: 'x'.repeat(20001) }).Content,
    ).toBeNull();
    expect(
      NoticeItemSchema.parse({ ...item, Content: '\u3164' }).Content,
    ).toBeNull();
    expect(
      NoticeGroupSchema.parse({ ...group, GroupDesc: 'mo ta\u202e gia' })
        .GroupDesc,
    ).toBeNull();
    expect(
      NoticeGroupSchema.parse({ ...group, DefaultTitle: '\u2060' })
        .DefaultTitle,
    ).toBeNull();
  });

  it('chuoi tuy chon hop le giu nguyen: rong/trang ASCII/null/ZWJ emoji', () => {
    expect(NoticeGroupSchema.parse({ ...group, AppId: '' }).AppId).toBe('');
    expect(NoticeGroupSchema.parse({ ...group, AppId: '   ' }).AppId).toBe(
      '   ',
    );
    expect(NoticeGroupSchema.parse({ ...group, AppId: null }).AppId).toBeNull();
    const parsed = NoticeItemSchema.parse({
      ...item,
      Title: 'Gia dinh \u{1F468}\u200d\u{1F469}',
      Content: 'dong 1\n\tdong 2',
    });
    expect(parsed.Title).toBe('Gia dinh \u{1F468}\u200d\u{1F469}');
    expect(parsed.Content).toBe('dong 1\n\tdong 2');
  });
});

describe('dot-2716 notice CreateTime khong trim lang', () => {
  it('CreateTime bao quanh khoang trang -> fail ca server lan client', () => {
    const bad = ' 2023-11-30 21:33:46 ';
    expect(
      NoticeGroupSchema.safeParse({ ...group, CreateTime: bad }).success,
    ).toBe(false);
    expect(
      NoticeItemSchema.safeParse({ ...item, CreateTime: bad }).success,
    ).toBe(false);
    expect(
      noticeCenterState({
        ok: true,
        groups: [
          {
            GroupTag: 'ZKNotice01',
            GroupName: 'Nhom 1',
            GroupDesc: null,
            DefaultTitle: null,
            AppId: 'MRQC',
          },
        ],
        inbox: [
          {
            GroupTag: 'ZKNotice01',
            GroupName: 'Nhom 1',
            Title: 'Tieu de',
            Content: 'Noi dung',
            SendFromName: 'Quan tri',
            SendFrom: '000000',
            CreateTime: bad,
          },
        ],
        groupCount: 1,
        inboxCount: 1,
        inboxTruncated: false,
        groupAppIds: ['MRQC'],
      }),
    ).toBeNull();
  });
});

describe('dot-2716 summarizeNotice AppId strict nguyen van', () => {
  it('AppId chua trang khong trim/dedupe thanh ma that', () => {
    expect(
      summarizeNotice([{ AppId: ' MRQC' }, { AppId: 'CIS ' }], []).groupAppIds,
    ).toEqual([]);
    expect(
      summarizeNotice(
        [
          { AppId: 'MRQC' },
          { AppId: 'MRQC' },
          { AppId: 'MR QC' },
          { AppId: '' },
          { AppId: '   ' },
          { AppId: null },
          { AppId: 'CIS' },
        ],
        [],
      ).groupAppIds,
    ).toEqual(['MRQC', 'CIS']);
  });
});

describe('dot-2716 notice zt hop tin identity-strict', () => {
  it('zt chuoi lech spec -> null; vo huong .NET giu nguyen', () => {
    for (const bad of [' 1', '1 2', '\u200b', '', 'x'.repeat(257)]) {
      expect(
        NoticeItemSchema.parse({ ...item, zt: bad }).zt,
        JSON.stringify(bad),
      ).toBeNull();
    }
    expect(NoticeItemSchema.parse({ ...item, zt: '1' }).zt).toBe('1');
    expect(NoticeItemSchema.parse({ ...item, zt: 1 }).zt).toBe(1);
    expect(NoticeItemSchema.parse({ ...item, zt: true }).zt).toBe(true);
    expect(NoticeItemSchema.parse({ ...item, zt: null }).zt).toBeNull();
  });
});
