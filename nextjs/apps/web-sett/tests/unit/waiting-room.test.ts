import { describe, expect, it } from 'vitest';
import { NOTICE_ROTATE_MS, TV_AUTO_REFRESH_MS, nextNoticeIndex } from '@/lib/waiting-room';
import { latestNotices } from '@/lib/hospital-notices';

describe('waiting-room.ts — màn hình phòng chờ #43 (dot-38)', () => {
  it('tự làm mới bảng hàng đợi mỗi 60 giây (wall mode, như #11)', () => {
    expect(TV_AUTO_REFRESH_MS).toBe(60_000);
  });

  it('khối thông báo xoay vòng mỗi 12 giây', () => {
    expect(NOTICE_ROTATE_MS).toBe(12_000);
  });

  it('nextNoticeIndex quay vòng về 0 khi hết danh sách', () => {
    expect(nextNoticeIndex(0, 2)).toBe(1);
    expect(nextNoticeIndex(1, 2)).toBe(0);
    expect(nextNoticeIndex(0, 1)).toBe(0);
    expect(nextNoticeIndex(3, 2)).toBe(0);
  });

  it('nextNoticeIndex ở yên 0 khi không có tin nào', () => {
    expect(nextNoticeIndex(0, 0)).toBe(0);
    expect(nextNoticeIndex(2, 0)).toBe(0);
  });

  it('khối thông báo TV có đúng 2 tin mẫu #32 để xoay vòng', () => {
    const notices = latestNotices(2);
    expect(notices).toHaveLength(2);
    expect(notices.map((n) => n.id)).toEqual(['lich-nghi-le', 'cong-tra-cuu-moi']);
    // Mọi tin đều ghi rõ là mẫu — màn hình TV không được hiện tin mẫu như tin chính thức.
    for (const n of notices) {
      expect(n.source).toContain('chờ bệnh viện duyệt');
    }
  });
});
