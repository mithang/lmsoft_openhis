import { describe, expect, it } from 'vitest';
import {
  SYS_ITEMS_BFF,
  SYS_ITEMS_HREF,
  SYS_ITEMS_SOURCE,
  TU_DIEN_WRITE_ENDPOINT,
  TU_DIEN_WRITE_UNLOCK,
} from '@/lib/tu-dien';

describe('tu-dien.ts — cầu nối /tu-dien → Sys_Items thật (dot-132 #145)', () => {
  it('link đích đúng trang Sys_Items thật chỉ-đọc, không phải route ghi', () => {
    expect(SYS_ITEMS_HREF).toBe('/du-lieu-co-ban/sys-items');
    expect(SYS_ITEMS_HREF).not.toContain('tu-dien');
  });

  it('nguồn đọc nêu đúng BFF + BaseAPI GetItemDetailsList đã probe', () => {
    expect(SYS_ITEMS_BFF).toBe('GET /api/danh-muc/sys-items');
    expect(SYS_ITEMS_SOURCE).toContain('hệ thống gốc');
  });

  it('phần ghi ItemsData giữ BLOCKED-NO-API, nêu đúng SubmitForm/DeleteForm + ghi #1', () => {
    expect(TU_DIEN_WRITE_ENDPOINT).toContain('ItemsData/SubmitForm');
    expect(TU_DIEN_WRITE_ENDPOINT).toContain('DeleteForm');
    expect(TU_DIEN_WRITE_ENDPOINT).toContain('ISysItemsRepository');
    expect(TU_DIEN_WRITE_UNLOCK).toContain('ghi chờ quyết người dùng');
    expect(TU_DIEN_WRITE_UNLOCK).toContain('không có điểm cuối API ghi cho máy chủ');
  });

  it('không chứa token/secret hay dữ liệu bịa trong hằng số', () => {
    const text = [SYS_ITEMS_HREF, SYS_ITEMS_BFF, SYS_ITEMS_SOURCE, TU_DIEN_WRITE_ENDPOINT, TU_DIEN_WRITE_UNLOCK].join(' ');
    expect(text).not.toMatch(/ey[J]/);
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
