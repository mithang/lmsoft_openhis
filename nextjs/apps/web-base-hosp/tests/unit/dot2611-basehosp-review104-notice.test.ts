import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { noticeCenterState } from '@/lib/notice-center';
import {
  normalizeNoticeGroups,
  projectNoticeItemsForClient,
  type NoticeGroup,
  type NoticeItem,
} from '@/lib/notice';
import {
  MAX_SIGNALR_MESSAGES_PER_CHUNK,
  parseSignalRFrames,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';

/**
 * dot-2611 review vòng 104 slice 3 (A081 Home/Notice + A114
 * Notice/Get + A115 Notice/SendNoticeToUser). Defect thật còn lại
 * sau dot-2558/2582/2596/2599:
 * - Hub API: đóng 1 tab đặt connStu=disconn dù tab khác còn nối
 *   -> SendNoticeToUser bỏ qua người nhận đang online. Hub Web:
 *   OnDisconnected xóa cả user khỏi map dù còn connection khác.
 * - parseSignalRFrames chỉ trần từng khung/rest: 1 chunk chứa
 *   hàng chục nghìn khung nhỏ (hub không auth, ai cũng broadcast
 *   được) làm component xử lý/setState không trần.
 * - Tin realtime nhận không trần độ dài/không lọc ký tự điều
 *   khiển/bidi: khung 256K render nguyên văn, U+202E đảo chiều
 *   text giả mạo nội dung (đường gửi đã chặn, đường nhận chưa).
 * - Nhóm/hộp tin không trần số dòng: MsgQueue trả bao nhiêu
 *   BFF/client render bấy nhiêu (DOM không trần); hộp tin thật
 *   lớn dần theo thời gian nên cắt hiển thị 500 + công bố rõ,
 *   không 502 vĩnh viễn và không cắt lặng.
 */

const apiHub = readFileSync(
  join(
    process.cwd(),
    '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Hubs/NoticeHub.cs',
  ),
  'utf8',
);
const webHub = readFileSync(
  join(
    process.cwd(),
    '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Hubs/NoticeHub.cs',
  ),
  'utf8',
);

describe('dot-2611 hub đa kết nối (A114/A115)', () => {
  it('API hub: chỉ disconn khi không còn connection nào', () => {
    expect(apiHub).toContain('user.connectionId.Count > 0');
    expect(apiHub).not.toMatch(
      /connectionId\.Remove\(Context\.ConnectionId\);\s*user\.connStu = \(int\)EnumNoticeUserConnStu\.disconn;/,
    );
  });

  it('Web hub: ngắt 1 connection không xóa cả user còn tab khác', () => {
    expect(webHub).toContain('connectionId.Remove(Context.ConnectionId)');
    expect(webHub).not.toContain('RemoveUser();');
  });
});

describe('dot-2611 trần khung SignalR (A114)', () => {
  it('chunk flood khung nhỏ bị overflow, không trả hàng chục nghìn message', () => {
    const chunk = '{"type":6}\u001e'.repeat(10_000);
    const parsed = parseSignalRFrames(chunk);
    expect(parsed.overflow).toBe(true);
    expect(parsed.messages.length).toBeLessThanOrEqual(MAX_SIGNALR_MESSAGES_PER_CHUNK);
  });

  it('chunk hợp lệ ít khung vẫn parse đủ, không overflow', () => {
    const parsed = parseSignalRFrames('{"type":6}\u001e{"type":6}\u001e');
    expect(parsed.overflow).toBe(false);
    expect(parsed.messages).toHaveLength(2);
  });
});

describe('dot-2611 vệ sinh tin realtime nhận (A114/A115)', () => {
  it('ký tự điều khiển/bidi bị gỡ, nội dung thật giữ nguyên', () => {
    const msg = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: ['Họp\u202e lúc 9h\u0007\u200b sáng'],
    });
    expect(msg?.text).toBe('Họp lúc 9h sáng');
  });

  it('tin chỉ toàn ký tự định dạng ẩn -> null, không dòng trắng giả', () => {
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'sendToUser', arguments: ['\u202e\u200b'] }),
    ).toBeNull();
  });

  it('tin dài bất thường bị cắt có dấu hiệu, không render 256K nguyên văn', () => {
    const msg = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: ['x'.repeat(100_000)],
    });
    expect(msg).not.toBeNull();
    expect(msg!.text.length).toBeLessThanOrEqual(8001);
    expect(msg!.text.endsWith('…')).toBe(true);
  });
});

const group = (i: number): NoticeGroup =>
  ({
    Id: `g${i}`,
    GroupTag: `TAG${i}`,
    GroupName: `Nhóm ${i}`,
    GroupYwlx: 1,
    NoticeRange: 1,
    OrganizeId: 'org-1',
    CreateTime: '2026-12-25 10:00:00',
    zt: '1',
  }) as NoticeGroup;

const inboxItem = {
  GroupTag: 'TAG1',
  GroupName: 'Nhóm 1',
  Title: 'Tiêu đề',
  Content: 'Nội dung',
  SendFrom: '000000',
  CreateTime: '2026-12-25 10:00:00',
};

describe('dot-2611 trần dòng nhóm/hộp tin (A081)', () => {
  it('BFF: nhóm vượt 500 là upstream lệch spec, ném tường minh', () => {
    expect(() => normalizeNoticeGroups(Array.from({ length: 501 }, (_, i) => group(i)))).toThrow();
    expect(normalizeNoticeGroups(Array.from({ length: 500 }, (_, i) => group(i)))).toHaveLength(500);
  });

  it('BFF projection hộp tin trần 500 dòng đầu', () => {
    const rows = Array.from({ length: 501 }, (_, i) => ({
      ...inboxItem,
      Title: `Tin ${i}`,
    })) as NoticeItem[];
    const projected = projectNoticeItemsForClient(rows);
    expect(projected).toHaveLength(500);
    expect(projected[499].Title).toBe('Tin 499');
  });

  it('client: groups vượt 500 -> null; hộp tin cắt 500 phải công bố truncated', () => {
    const base = {
      ok: true,
      groups: [{ GroupTag: 'TAG1', GroupName: 'Nhóm 1', AppId: 'MRQC' }],
      inbox: [inboxItem],
      groupCount: 1,
      inboxCount: 1,
      groupAppIds: ['MRQC'],
    };
    expect(noticeCenterState(base)).not.toBeNull();
    expect(
      noticeCenterState({
        ...base,
        groups: Array.from({ length: 501 }, (_, i) => ({
          GroupTag: `TAG${i}`,
          GroupName: `Nhóm ${i}`,
        })),
        groupCount: 501,
        groupAppIds: [],
      }),
    ).toBeNull();
    // Cắt lặng (count > số dòng mà không cờ truncated) -> null.
    expect(noticeCenterState({ ...base, inboxCount: 900 })).toBeNull();
    // Cờ truncated nhưng số dòng chưa chạm trần 500 -> lệch spec.
    expect(
      noticeCenterState({ ...base, inboxCount: 900, inboxTruncated: true }),
    ).toBeNull();
    const truncated = noticeCenterState({
      ...base,
      inbox: Array.from({ length: 500 }, () => inboxItem),
      inboxCount: 900,
      inboxTruncated: true,
    });
    expect(truncated?.inbox).toHaveLength(500);
    expect(truncated?.inboxCount).toBe(900);
    expect(truncated?.inboxTruncated).toBe(true);
  });
});
