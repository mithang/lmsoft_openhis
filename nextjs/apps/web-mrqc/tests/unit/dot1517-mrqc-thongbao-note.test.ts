import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findBlocked, findCompleted } from '@/lib/blocked';

/**
 * dot-1517 (residual verify dot-1457): ghi chú ở /thong-bao-chua-doc từng nói
 * "Hộp tin nhắn" là nội dung tĩnh/đang chờ mở khóa, trong khi /thong-bao
 * (dot-143) đã liệt kê tin QC đã gửi qua BFF da-gui → MsgQueue/NoticeQuery
 * kèm nhóm thông báo, và blocked.ts xếp qc-messages ở COMPLETED.
 * Test khóa wording đúng trạng thái code hiện tại, phân biệt phạm vi hai
 * trang, không khẳng định kết nối live thành công (vòng này không probe live:
 * chỉ nói đường kết nối + hành vi lỗi/trống của ManageBrowse), và giữ nguyên
 * apiPath/value trạng thái của trang Hộp tin nhắn.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const unread = read('src/app/thong-bao-chua-doc/page.tsx');
const inbox = read('src/app/thong-bao/page.tsx');
const sentRoute = read('src/app/api/qc/thong-bao/da-gui/route.ts');
const manageApi = read('src/lib/manage-api.ts');

describe('dot-1517 MRQC ghi chú thong-bao-chua-doc khớp trạng thái Hộp tin nhắn', () => {
  it('không còn khẳng định Hộp tin nhắn là nội dung tĩnh/đang chờ mở khóa', () => {
    expect(unread).not.toContain('nội dung tĩnh/BLOCKED-JWT');
    expect(unread).not.toContain('đang chờ mở khóa quyền truy cập');
    expect(unread).not.toContain('(nội dung tĩnh,');
    // Câu phủ định đúng trạng thái thì được giữ để người đọc không hiểu nhầm.
    expect(unread).toContain('không phải nội dung tĩnh ghi sẵn');
  });

  it('phân biệt đúng phạm vi: Hộp tin nhắn = đã gửi theo trạng thái/ngày + nhóm; trang này = chưa đọc/chờ xử lý', () => {
    expect(unread).toContain('liệt kê tin kiểm soát chất lượng đã gửi theo trạng thái');
    expect(unread).toContain('nhóm thông báo đã cấu hình');
    expect(unread).toContain('chỉ tập trung tin chưa đọc');
    expect(unread).toContain('tin chờ xử lý');
  });

  it('không khẳng định đã kết nối live: chỉ nói đường kết nối, lỗi hiện lỗi, trống là không khớp điều kiện', () => {
    expect(unread).toContain('lấy danh sách qua đường kết nối dữ liệu của hệ thống gốc');
    expect(unread).toContain('kết nối bằng quyền truy cập của hệ thống, chỉ đọc');
    expect(unread).toContain('Nếu đường kết nối lỗi, trang hiện lỗi thay vì danh sách giả');
    expect(unread).toContain('danh sách trống nghĩa là');
    expect(unread).not.toContain('đã kết nối thành công');
  });

  it('đối chiếu code: Hộp tin nhắn đi BFF da-gui/NoticeQuery + NoticeGroups, qc-messages ở COMPLETED không ở BLOCKED', () => {
    expect(inbox).toContain('apiPath="/api/qc/thong-bao/da-gui"');
    expect(inbox).toContain('<NoticeGroups />');
    expect(sentRoute).toContain('getSentNotices');
    expect(manageApi).toContain("'/api/MsgQueue/NoticeQuery'");
    expect(findBlocked('qc-messages')).toBeUndefined();
    expect(findCompleted('qc-messages')).toBeDefined();
  });

  it('giữ payload/value: value trạng thái 0/1/2/9 và apiPath hai trang không đổi', () => {
    for (const v of ["value: ''", "value: '0'", "value: '1'", "value: '2'", "value: '9'"]) {
      expect(inbox).toContain(v);
    }
    expect(unread).toContain('<NoticeTabs />');
  });
});
