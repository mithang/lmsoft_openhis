import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mrmsEnumLabel } from '@/lib/mrms-enum-format';
import { receiveDateRange } from '@/lib/mrms-receive-range';

// dot-1554: residual ky nhan chac chan, stacked dot-1532 caf35f8f1.
// - Cot bah "So luu tru" luon rong: EMRDmnService.GetPagintionList
//   (ca 2 nhanh SQL) khong select bah/BAH (chi GetPatList tra-cuu
//   moi join mr_basy c.BAH). Bo cot; them cot goc con thieu cua
//   colModel Receive.cshtml:408-448 — zybz "Trang thai", sex
//   "Gioi tinh", cqrq "Thoi gian xuat vien", zdmc "Chan doan nhap
//   vien" (ca 4 deu co trong SQL GetPagintionList). RecordStu
//   (co trong SQL) doi nhan "Trang thai benh an" de khong trung
//   zybz "Trang thai", nhat quan tra-cuu/trang-dau.
// - zybz formatter Receive.cshtml:410-424 (EnumZYBZ EnumDB.cs:21):
//   2/3 Xuat vien, 1 Dang noi tru, 7 Chuyen khu, 9 Huy nhap vien,
//   con lai ke ca 0 "Khac".
// - type: postData goc Receive.cshtml:403 co dinh type=2 (nhanh
//   Djz/Ycy zybz in (3,2) chi xuat vien). FE cu de o nhap tu do,
//   trong -> API typeCode 0 -> loc a.ysgh=@ysgh (benh nhan cua
//   toi) khac goc. Ghim initialParams type '2', bo o nhap.
// - kssj/jssj: goc txt_ksrq 01/thang nay, txt_jsrq ngay mai
//   (Receive.cshtml:120-122), gui ca init() lan btn_search;
//   backend loc cqrq between khi ca hai co. FE cu khong co 2
//   filter nay nen khong gioi han thang. Them filter date mac
//   dinh receiveDateRange() theo Asia/Ho_Chi_Minh.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const nhanHoSo = read('src/app/nhan-ho-so/page.tsx');

describe('dot-1554 zybz formatter Receive.cshtml', () => {
  it('EnumZYBZ dung formatter goc, 0/ma la Khac, text giu, rong —', () => {
    expect(mrmsEnumLabel(1, 'zybz')).toBe('Đang nội trú');
    expect(mrmsEnumLabel('2', 'zybz')).toBe('Xuất viện');
    expect(mrmsEnumLabel(3, 'zybz')).toBe('Xuất viện');
    expect(mrmsEnumLabel('7', 'zybz')).toBe('Chuyển khu');
    expect(mrmsEnumLabel('9', 'zybz')).toBe('Hủy nhập viện');
    expect(mrmsEnumLabel(0, 'zybz')).toBe('Khác');
    expect(mrmsEnumLabel('5', 'zybz')).toBe('Khác');
    expect(mrmsEnumLabel('Xuất viện', 'zybz')).toBeNull();
    expect(mrmsEnumLabel(null, 'zybz')).toBe('');
    expect(mrmsEnumLabel('', 'zybz')).toBe('');
    // Key khac khong bi anh huong.
    expect(mrmsEnumLabel('2', 'RecordStu')).toBe('Đã trả lại');
    expect(mrmsEnumLabel('2', 'zyh')).toBeNull();
  });
});

describe('dot-1554 luoi ky nhan cot/type/khoang ngay goc', () => {
  it('cot dung colModel goc + RecordStu, khong con bah rong', () => {
    const cols = [...nhanHoSo.matchAll(/\{"key": "([^"]+)", "label": "([^"]+)"\}/g)]
      .map((m) => [m[1], m[2]]);
    expect(cols).toEqual([
      ['zybz', 'Trạng thái'],
      ['zyh', 'Số nội trú'],
      ['xm', 'Họ tên'],
      ['DeptName', 'Khoa xuất viện'],
      ['sex', 'Giới tính'],
      ['cqrq', 'Thời gian xuất viện'],
      ['zdmc', 'Chẩn đoán nhập viện'],
      ['cyzdmc', 'Chẩn đoán xuất viện'],
      ['RecordStu', 'Trạng thái bệnh án'],
    ]);
    expect(nhanHoSo).not.toContain('"key": "bah"');
    expect(nhanHoSo).not.toContain('Số lưu trữ');
  });

  it('type=2 co dinh nhu postData goc, khong o nhap type tu do', () => {
    expect(nhanHoSo).toContain("initialParams={{ type: '2' }}");
    expect(nhanHoSo).not.toContain('{"name": "type"');
    expect(nhanHoSo).not.toContain('Loại truy vấn');
    // blzt tab goc giu nguyen mac dinh 1 Da gui.
    expect(nhanHoSo).toContain('{"name": "blzt", "label": "Trạng thái bệnh án", "defaultValue": "1"');
  });

  it('filter kssj/jssj date mac dinh receiveDateRange', () => {
    expect(nhanHoSo).toContain('{"name": "kssj", "label": "Từ ngày xuất viện", "type": "date", "defaultValue": range.kssj}');
    expect(nhanHoSo).toContain('{"name": "jssj", "label": "Đến ngày xuất viện", "type": "date", "defaultValue": range.jssj}');
    expect(nhanHoSo).toContain('const range = receiveDateRange();');
  });
});

describe('dot-1554 receiveDateRange 01/thang nay -> ngay mai (VN)', () => {
  it('ngay thuong, cuoi thang, cuoi nam, lech TZ UTC/VN', () => {
    // 2026-12-20 03:10 VN.
    expect(receiveDateRange(new Date('2026-12-19T20:10:00Z')))
      .toEqual({ kssj: '2026-12-01', jssj: '2026-12-21' });
    // Cuoi thang VN 31/01 -> ngay mai 01/02.
    expect(receiveDateRange(new Date('2026-01-31T05:00:00Z')))
      .toEqual({ kssj: '2026-01-01', jssj: '2026-02-01' });
    // Cuoi nam VN 31/12 -> ngay mai 01/01 nam sau.
    expect(receiveDateRange(new Date('2026-12-31T05:00:00Z')))
      .toEqual({ kssj: '2026-12-01', jssj: '2027-01-01' });
    // 18:00 UTC 31/12 = 01:00 VN 01/01 nam sau: thang moi.
    expect(receiveDateRange(new Date('2026-12-31T18:00:00Z')))
      .toEqual({ kssj: '2027-01-01', jssj: '2027-01-02' });
  });
});
