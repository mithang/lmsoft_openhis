import { describe, expect, it } from 'vitest';
import { EMR_BRIDGES, findEmrBridge } from '@/lib/emr-bridge';

const REAL_TARGETS = new Set([
  '/danh-muc/loai-benh-an',
  '/danh-muc',
  '/danh-muc/bac-si',
  '/xem-y-lenh',
  '/tra-cuu-cach-dung-thuoc',
]);

describe('dot-140 #150 — pack cầu nối trang con EMR', () => {
  it('đúng 16 stub thuần: 8 benh-an + 4 dieu-duong + 4 ghi-chep', () => {
    const routes = Object.keys(EMR_BRIDGES);
    expect(routes).toHaveLength(16);
    expect(routes.filter((r) => r.startsWith('/benh-an/'))).toHaveLength(8);
    expect(routes.filter((r) => r.startsWith('/dieu-duong/'))).toHaveLength(4);
    expect(routes.filter((r) => r.startsWith('/ghi-chep/'))).toHaveLength(4);
  });

  it('mọi link chỉ trỏ trang dữ liệu thật, không link stub đích', () => {
    for (const bridge of Object.values(EMR_BRIDGES)) {
      expect(bridge.targets.length).toBeGreaterThan(0);
      for (const target of bridge.targets) {
        expect(REAL_TARGETS.has(target.href)).toBe(true);
        expect(target.label.length).toBeGreaterThan(0);
        expect(target.source).toContain('chỉ đọc');
      }
    }
  });

  it('phi/phi-bao-hiem bị loại (không trang đích thật), y-lenh đã làm dot-134', () => {
    expect(findEmrBridge('/benh-an/phi')).toBeUndefined();
    expect(findEmrBridge('/benh-an/phi-bao-hiem')).toBeUndefined();
    expect(findEmrBridge('/ghi-chep/y-lenh')).toBeUndefined();
    expect(findEmrBridge('/khong-co')).toBeUndefined();
  });

  it('đích theo nhóm đúng mẫu đã wire thật', () => {
    expect(findEmrBridge('/benh-an/cay-benh-an')?.targets[0].href).toBe('/danh-muc/loai-benh-an');
    expect(findEmrBridge('/benh-an/phau-thuat')?.targets[0].href).toBe('/danh-muc');
    expect(findEmrBridge('/benh-an/danh-sach')?.targets[0].href).toBe('/xem-y-lenh');
    expect(findEmrBridge('/dieu-duong/theo-doi')?.targets.map((t) => t.href)).toEqual([
      '/tra-cuu-cach-dung-thuoc',
      '/xem-y-lenh',
    ]);
    expect(findEmrBridge('/ghi-chep/bac-si')?.targets[0].href).toBe('/danh-muc/bac-si');
  });

  it('giới hạn trung thực: mọi note nói chưa kết nối + chưa phải phần gốc', () => {
    for (const bridge of Object.values(EMR_BRIDGES)) {
      expect(bridge.note).toContain('chưa kết nối được');
      expect(bridge.note).toContain('chưa phải');
    }
  });

  it('không chứa token/secret trong hằng số cầu nối', () => {
    const text = JSON.stringify(EMR_BRIDGES);
    expect(text).not.toContain('eyJ');
    expect(text.toLowerCase()).not.toContain('bearer');
  });
});
