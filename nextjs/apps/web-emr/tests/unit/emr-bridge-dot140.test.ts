import { describe, expect, it } from 'vitest';
import { EMR_BRIDGES, findEmrBridge } from '@/lib/emr-bridge';

describe('dot-140 #150 → dot-145 — cầu nối trang con EMR', () => {
  it('dot-145 gỡ cả 13 cầu nối: các trang đã nối dữ liệu thật qua EMR.API', () => {
    expect(Object.keys(EMR_BRIDGES)).toHaveLength(0);
    for (const route of [
      '/benh-an/cau-truc', '/benh-an/xem-truoc', '/benh-an/phau-thuat',
      '/benh-an/lich-su', '/benh-an/noi-tru',
      '/dieu-duong/vao', '/dieu-duong/ra', '/dieu-duong/theo-doi', '/dieu-duong/sau-mo',
      '/ghi-chep/bac-si', '/ghi-chep/gop', '/ghi-chep/in', '/ghi-chep/xem-truoc',
    ]) {
      expect(findEmrBridge(route)).toBeUndefined();
    }
  });

  it('route không có cầu nối vẫn trả undefined (phi/y-lenh/không tồn tại)', () => {
    expect(findEmrBridge('/benh-an/phi')).toBeUndefined();
    expect(findEmrBridge('/benh-an/phi-bao-hiem')).toBeUndefined();
    expect(findEmrBridge('/ghi-chep/y-lenh')).toBeUndefined();
    expect(findEmrBridge('/khong-co')).toBeUndefined();
  });
});
