import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { canMarkNoticeRead, normalizeNotice } from '@/lib/sso-admin-shared';

/**
 * dot-1419 — thu hẹp nút NoticeStuRead đúng gốc .NET SSO
 * (residual dot-1401: nút hiện rộng hơn gốc, backend không guard).
 * Gốc Notice/Index.cshtml: onClickRow -> noticeReadProc(id) chỉ gọi
 * POST /SysManage/Notice/NoticeStuRead {keyValue:id} khi
 * !!id && selrow.NoticeStu == NoticeStuEnum.Send (1)
 * (UnSend=0, Send=1, Read=2, Wait=9 — BaseEnum.cs).
 * Không gate hướng thư: msgtype 1 hộp thư đến / 2 hộp thư đi /
 * 999 quản lý (option 999 chỉ hiện khi IsHospAdministrator) đều
 * click được; controller SysNoticeBaseController.NoticeStuRead và
 * domain NoticeStuModify(Read) không guard trạng thái/recipient.
 * Trước dot này FE hiện nút khi noticeStu !== 2 (cả 0/9/null/lạ).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const client = readFileSync(
  join(appRoot, 'src/app/quan-tri/thong-bao/NoticeClient.tsx'), 'utf8',
);

describe('dot1419 canMarkNoticeRead — chỉ NoticeStu=Send(1) + có id', () => {
  it('Send(1) có id -> hiện nút', () => {
    expect(canMarkNoticeRead({ id: 'n1', noticeStu: 1 })).toBe(true);
  });

  it('UnSend(0)/Read(2)/Wait(9)/null/lạ -> không hiện (bản cũ !==2 hiện 0/9/null/lạ)', () => {
    for (const stu of [0, 2, 9, null, 7, -1]) {
      expect(canMarkNoticeRead({ id: 'n1', noticeStu: stu })).toBe(false);
    }
  });

  it('thiếu id -> không hiện kể cả Send(1)', () => {
    expect(canMarkNoticeRead({ id: '', noticeStu: 1 })).toBe(false);
  });

  it('qua normalizeNotice: NoticeStu gốc PascalCase giữ nguyên semantics', () => {
    expect(canMarkNoticeRead(normalizeNotice({ Id: 'n1', NoticeStu: 1 }))).toBe(true);
    expect(canMarkNoticeRead(normalizeNotice({ Id: 'n1', NoticeStu: 0 }))).toBe(false);
    expect(canMarkNoticeRead(normalizeNotice({ Id: 'n1' }))).toBe(false);
  });
});

describe('dot1419 NoticeClient — dùng helper, payload/hướng thư không đổi', () => {
  it('render nút qua canMarkNoticeRead, bỏ điều kiện rộng noticeStu !== 2', () => {
    expect(client).toContain('canMarkNoticeRead(r)');
    expect(client).not.toContain('noticeStu !== 2');
  });

  it('không gate thêm theo msgtype/role quanh nút (gốc không có)', () => {
    const act = client.slice(client.indexOf("key: 'act'"));
    expect(act).not.toContain('msgtype');
    expect(client).not.toContain('IsHospAdministrator');
  });

  it('payload NoticeStuRead giữ nguyên {keyValue: id}', () => {
    expect(client).toContain("ssoAdmin('NoticeStuRead', { keyValue: id })");
  });
});
