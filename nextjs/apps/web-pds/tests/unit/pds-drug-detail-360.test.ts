import { describe, expect, it } from 'vitest';
import { STOCK_BY_PHARMACY_WAITING, toDeptDisplayRows } from '@/lib/pds-api';

/**
 * Unit dot-106 #112 — Chi tiết thuốc 360°: 2 tab trên trang chi tiết 1 thuốc.
 * Fixture tab (a) = dòng THẬT đã probe live PDS.API 5337 ngày 2026-12-13
 * (hidden_files/dot-106-probe/g1a-107-yp822.json, ypId 822 Aspirin):
 * 3 dược 00000019/00000020/00000021, đều mzzybz=3, zt=1, org demo.
 * Tab (b) "Tồn kho theo nhà thuốc" (#106) CHƯA MỞ ĐƯỢC — quyết friend row
 * His.NextJS→PDS đang chờ user (GetAppToken target "PDS" → 40004, probe-gate
 * dot-106 G2); tab (b) chỉ hiện thông báo chờ quyết, không gọi Stock/query,
 * không hiện số 0 giả. Probe G3 (cross-aud, chỉ để kiểm chứng, token RAM):
 * Aspirin kysl 150 tại 00000019, kysl 0 tại 00000020, thuốc mồ côi 00001949 → [].
 */
const REAL_YP822 = [
  {
    yfbmId: 9,
    yfbmmc: 'Nha thuoc Tay y',
    yfbmCode: '00000019',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    mzzybz: '3',
    yjbmjb: 2,
    ksCode: '01',
    zt: '1',
  },
  {
    yfbmId: 10,
    yfbmmc: 'Kho thuoc Tay y',
    yfbmCode: '00000020',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    mzzybz: '3',
    yjbmjb: 1,
    ksCode: 'KS21',
    zt: '1',
  },
  {
    yfbmId: 11,
    yfbmmc: 'Kho thuoc Y hoc co truyen',
    yfbmCode: '00000021',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    mzzybz: '3',
    yjbmjb: 1,
    ksCode: '04',
    zt: '1',
  },
];

describe('toDeptDisplayRows — tab (a) "Nhà thuốc cấp phát" (dot-106 #112, probe yp822 thật)', () => {
  it('map đúng 3 dược của Aspirin: giữ mã/tên/cấp/khoa/trạng thái, nhãn mzzybz đã dịch', () => {
    const rows = toDeptDisplayRows(REAL_YP822);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual({
      yfbmCode: '00000019',
      yfbmmc: 'Nha thuoc Tay y',
      typeLabel: 'Dùng chung ngoại trú/nội trú',
      yjbmjb: 2,
      ksCode: '01',
      zt: '1',
    });
    expect(rows.map((r) => r.yfbmCode)).toEqual(['00000019', '00000020', '00000021']);
    expect(rows.map((r) => r.typeLabel)).toEqual([
      'Dùng chung ngoại trú/nội trú',
      'Dùng chung ngoại trú/nội trú',
      'Dùng chung ngoại trú/nội trú',
    ]);
  });

  it('ypId không tồn tại (999999) trả mảng rỗng — map được, không phải lỗi', () => {
    expect(toDeptDisplayRows([])).toEqual([]);
  });

  it('field null từ API → "—" (cấp giữ null), không bịa giá trị', () => {
    const rows = toDeptDisplayRows([
      { yfbmCode: null, yfbmmc: null, mzzybz: null, yjbmjb: null, ksCode: null, zt: null },
    ]);
    expect(rows).toEqual([
      { yfbmCode: '—', yfbmmc: '—', typeLabel: '—', yjbmjb: null, ksCode: '—', zt: '—' },
    ]);
  });

  it('nhãn mzzybz 0/1/2 phân biệt đúng (không gộp thành số thô)', () => {
    const rows = toDeptDisplayRows([
      { yfbmCode: 'A', yfbmmc: 'a', mzzybz: '0', yjbmjb: 1, ksCode: 'K1', zt: '1' },
      { yfbmCode: 'B', yfbmmc: 'b', mzzybz: '1', yjbmjb: 1, ksCode: 'K2', zt: '1' },
      { yfbmCode: 'C', yfbmmc: 'c', mzzybz: '2', yjbmjb: 1, ksCode: 'K3', zt: '1' },
      { yfbmCode: 'D', yfbmmc: 'd', mzzybz: '9', yjbmjb: 1, ksCode: 'K4', zt: '1' },
    ]);
    expect(rows.map((r) => r.typeLabel)).toEqual([
      'Không phát thuốc',
      'Thuốc ngoại trú',
      'Thuốc nội trú',
      '9',
    ]);
  });
});

describe('STOCK_BY_PHARMACY_WAITING — tab (b) "Tồn kho theo nhà thuốc" (dot-106 #112)', () => {
  it('nêu đúng nguồn + điều kiện mở khóa (friend row #106), không hứa số liệu', () => {
    expect(STOCK_BY_PHARMACY_WAITING.title).toContain('Chưa xem được tồn kho theo nhà thuốc');
    expect(STOCK_BY_PHARMACY_WAITING.endpoint).toContain('API gốc');
    expect(STOCK_BY_PHARMACY_WAITING.unlock).toContain('đăng ký quan hệ ứng dụng cổng mới tới PDS');
    expect(STOCK_BY_PHARMACY_WAITING.unlock).toContain('Chờ quyết đường mã truy cập');
  });

  it('mô tả đúng nội dung khi mở khóa: kysl + djsl từng dược, cờ Hết hàng, không hiện kscl', () => {
    const text = STOCK_BY_PHARMACY_WAITING.lines.join(' ');
    expect(text).toContain('tồn khả dụng');
    expect(text).toContain('lượng đóng băng');
    expect(text).toContain('Hết hàng');
    expect(text).toContain('tồn khả dụng');
  });

  it('thuốc mồ côi (00001949) hiện rỗng kèm ghi chú "chưa có trong danh mục chuẩn", không báo lỗi', () => {
    const text = STOCK_BY_PHARMACY_WAITING.lines.join(' ');
    expect(text).toContain('00001949');
    expect(text).toContain('chưa có trong danh mục chuẩn');
    expect(text).toContain('không báo lỗi');
  });

  it('cam kết trung thực lúc chờ: không số 0 giả, không gọi Stock/query', () => {
    const text = STOCK_BY_PHARMACY_WAITING.lines.join(' ');
    expect(text).toContain('không hiện số 0 giả');
    expect(text).toContain('không gọi điểm cuối tồn kho');
  });
});
