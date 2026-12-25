import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseRowsSchemaForAction } from '@/lib/base-api';
import { parseNoticeRecipients } from '@/lib/notice';
import { parseNoticeSendBody } from '@/lib/notice-send';
import { validateRehabChargeItemComparisonLookup } from '@/lib/rehab-charge-item-comparison';

/**
 * dot-2596 review99 slice3 (A081 Home/Notice, A114 Notice/Get,
 * A115 Notice/SendNoticeToUser, A183 GetRehabBindSelect):
 * - A183: floating selector gốc (Form.cshtml) chỉ hiện/chọn
 *   Code/Name/py, nhưng schema lookup dùng chung form entity
 *   passthrough nên OrganizeId/audit CreatorCode/zt/sfxmId ra
 *   browser; Code/Name nullable cho dòng chọn không điền được
 *   2 field required. Nay validate đủ entity ở server rồi
 *   project đúng 3 cột selector, Code/Name không trắng.
 * - A115: segment người nhận chứa khoảng trắng/ký tự điều
 *   khiển bên trong ("000 000") qua validator, FindUser gốc
 *   khớp nguyên văn không bao giờ trúng mà ack vẫn SUCCESS +
 *   recipientCount tính cả mã phantom. Nay fail-closed 400;
 *   msgid tương tự. Dedupe giữ nguyên (disclosure r96) và UI
 *   phải ghi rõ mã trùng được gộp.
 * - A081 mobile: tin realtime chuỗi dài không khoảng trắng
 *   tràn ngang 390px (thiếu break-words/min-w-0); input người
 *   nhận cao ~36px dưới touch target 44px.
 * - A183 keyword lookup không trần/ký tự điều khiển lọt LIKE
 *   upstream; cap 128 như mã người nhận notice.
 * Không login/DB ghi/gửi notice thật/build.
 */
const REHAB_ROW = {
  sfxmId: 'id-1',
  OrganizeId: 'org-top',
  dw: null,
  CollectionMethod: 1,
  Code: 'KF01',
  Name: 'Hạng mục phục hồi 1',
  sfflCode: 'PL01',
  py: 'HM',
  duration: null,
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
  px: null,
  sfflName: 'Phân loại 1',
};

describe('dot2596 A183 lookup projection fail-closed', () => {
  const schema = baseRowsSchemaForAction(
    'RehabChargeItemComparison_GetRehabBindSelect',
  );

  it('chỉ Code/Name/py qua biên BFF, [] rỗng thật giữ nguyên', () => {
    const parsed = schema.parse([REHAB_ROW]);
    expect(parsed).toEqual([
      { Code: 'KF01', Name: 'Hạng mục phục hồi 1', py: 'HM' },
    ]);
    expect(schema.parse([])).toEqual([]);
    expect(schema.parse([{ ...REHAB_ROW, py: null }])).toEqual([
      { Code: 'KF01', Name: 'Hạng mục phục hồi 1', py: null },
    ]);
  });

  it('Code/Name null/trắng/sai kiểu và entity hỏng bị chặn', () => {
    for (const bad of [
      [{ ...REHAB_ROW, Code: null }],
      [{ ...REHAB_ROW, Code: '  ' }],
      [{ ...REHAB_ROW, Name: null }],
      [{ ...REHAB_ROW, Name: '' }],
      [{ ...REHAB_ROW, CollectionMethod: '1' }],
      [{}],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('keyword lookup cap 128 + chặn ký tự điều khiển, >=2 giữ nguyên', () => {
    expect(validateRehabChargeItemComparisonLookup({ keyword: 'ab' })).toBeNull();
    expect(
      validateRehabChargeItemComparisonLookup({ keyword: 'a'.repeat(128) }),
    ).toBeNull();
    for (const keyword of ['a'.repeat(129), 'a\u0000b', 'a\nb', 'a\tb']) {
      expect(
        validateRehabChargeItemComparisonLookup({ keyword }),
        JSON.stringify(keyword),
      ).not.toBeNull();
    }
  });
});

describe('dot2596 A115 recipient/msgid fail-closed', () => {
  it('segment chứa khoảng trắng/điều khiển bên trong bị chặn', () => {
    for (const user of ['000 000', '000000,00 01', '000\t000', '000\u0007000']) {
      expect(
        parseNoticeSendBody({ user, message: 'hi' }).ok,
        JSON.stringify(user),
      ).toBe(false);
      expect(parseNoticeRecipients(user), JSON.stringify(user)).toBeNull();
    }
  });

  it('dedupe + trim segment giữ nguyên (disclosure r96)', () => {
    const parsed = parseNoticeSendBody({
      user: ' 000000 , 000000 ,0376 ',
      message: ' hi ',
    });
    expect(parsed).toEqual({
      ok: true,
      user: '000000,0376',
      recipients: ['000000', '0376'],
      message: 'hi',
      msgid: undefined,
    });
    expect(parseNoticeRecipients('000000,000000')).toBe('000000');
  });

  it('msgid chứa khoảng trắng/điều khiển bên trong bị chặn', () => {
    for (const msgid of ['msg 1', 'msg\n1']) {
      expect(
        parseNoticeSendBody({ user: '000000', message: 'hi', msgid }).ok,
        JSON.stringify(msgid),
      ).toBe(false);
    }
    expect(
      parseNoticeSendBody({ user: '000000', message: 'hi', msgid: ' msg-1 ' }).ok,
    ).toBe(true);
  });
});

describe('dot2596 A081 UI mobile + hint dedupe', () => {
  const component = (name: string) =>
    readFileSync(join(process.cwd(), 'src/components', name), 'utf8');

  it('form gửi ghi rõ mã trùng được gộp, input touch target 44px', () => {
    const src = component('NoticeSendForm.tsx');
    expect(src).toContain('mã trùng được gộp');
    expect(src).toContain('min-h-[44px]');
  });

  it('tin realtime dài không tràn ngang mobile', () => {
    const src = component('NoticeRealtime.tsx');
    expect(src).toContain('min-w-0');
    expect(src).toContain('break-words');
  });
});
