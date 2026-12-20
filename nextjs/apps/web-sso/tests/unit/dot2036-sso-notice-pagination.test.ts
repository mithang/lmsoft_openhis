import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clampNoticePage,
  noticePageCount,
  NOTICE_PAGE_SIZE,
} from '@/lib/sso-admin-shared';

/**
 * dot-2036 Partial: danh sách thông báo SSO cố định offset 0/limit 50
 * — thông báo thứ 51+ không xem được dù tổng số hiện đúng, không dấu
 * hiệu cắt. Nay phân trang thật (Trang trước/sau, đổi tab về trang 1,
 * đánh dấu đã đọc tải lại đúng trang đang xem).
 */
const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2036 web-sso thông báo phân trang', () => {
  it('số trang từ tổng thật, tổng hỏng/âm lùi 1', () => {
    expect(NOTICE_PAGE_SIZE).toBe(50);
    expect(noticePageCount(0)).toBe(1);
    expect(noticePageCount(50)).toBe(1);
    expect(noticePageCount(51)).toBe(2);
    expect(noticePageCount(125)).toBe(3);
    expect(noticePageCount(Number.NaN)).toBe(1);
    expect(noticePageCount(-5)).toBe(1);
  });

  it('kẹp trang vào [1, số trang]', () => {
    expect(clampNoticePage(0, 125)).toBe(1);
    expect(clampNoticePage(2, 125)).toBe(2);
    expect(clampNoticePage(99, 125)).toBe(3);
    expect(clampNoticePage(Number.NaN, 125)).toBe(1);
  });

  it('UI gửi offset theo trang, có nút chuyển trang, không còn cố định 50 đầu', () => {
    const client = src('app/quan-tri/thong-bao/NoticeClient.tsx');
    expect(client).toContain('offset: (Math.max(1, pageNo) - 1) * NOTICE_PAGE_SIZE');
    expect(client).toContain('data-testid="notice-prev"');
    expect(client).toContain('data-testid="notice-next"');
    expect(client).toContain('await load(msgtype, page)');
    expect(client).not.toContain('offset: 0, limit: 50');
  });
});
