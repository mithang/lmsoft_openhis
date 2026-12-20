import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mrmsEnumLabel } from '@/lib/mrms-enum-format';

// dot-1532: residual MRMS tren tip dot-1521 (826a0dee5), chi sua chac chan.
// - tra-cuu-xuat-vien: OutHosPatQuery.cshtml khong co DeptName/cyzdmc;
//   EMRDmnService.GetPatList khong select DeptName nen cot "Khoa" luon
//   rong. Cot goc :78 xm, :80-92 sex "Gioi tinh", :94 zyh, :95 bqmc
//   "Khu benh", :96 BedCode "So giuong", :97 cyts, :102 RecordStuMS;
//   cyzdmc (co trong SQL) nhan theo Receive.cshtml:447 "Chan doan xuat
//   vien"; filter keyword formTitle :33 "Ho ten/So noi tru".
// - Enum o luoi: EnumSex/Enumbazt/EnumRecordStu (EnumDB.cs) + formatter
//   MainRecord/Index.cshtml (XB, bazt 2="Cho luu tru") va
//   OutHosPatQuery.cshtml RecordStuMS. Rong -> "—" thong nhat.
// - ShortCode -> "Ma viet tat" (MrFeeRepo.cs:59 loi backend cung ten).
// - "So nhap vien" khong ton tai trong MRMS Web goc (grep 0); zyh/ZYH
//   deu "So noi tru" -> xem-truoc/xem-truoc-v2/trang-dau guidang.
// - chi-tiet-phi: getFeeTree value=list.Id (GUID, CatalogControllers)
//   bo cot; prefill code tu id=Code vao SavebyHISsfdl theo
//   MrFeeItem/Index.cshtml btn_add (code=treeNodeSelected.id) +
//   Form.cshtml SavebyHISsfdl code. DeleteForm/chinh-sua khong prefill
//   (khong chac namespace Id, xem mrms-prefill-id.ts).
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const traCuu = read('src/app/trang-dau-benh-an/tra-cuu-xuat-vien/page.tsx');
const chiTietPhi = read('src/app/danh-muc/chi-tiet-phi/page.tsx');
const parity = read('src/components/MrmsParity.tsx');

describe('dot-1532 enum MRMS hien nhan thay ma tho', () => {
  it('XB/sex EnumSex, ma la Chua ro, text san giu nguyen', () => {
    expect(mrmsEnumLabel('1', 'XB')).toBe('Nam');
    expect(mrmsEnumLabel(2, 'sex')).toBe('Nữ');
    expect(mrmsEnumLabel('0', 'XB')).toBe('Giới tính chưa rõ');
    expect(mrmsEnumLabel('9', 'XB')).toBe('Giới tính chưa rõ');
    expect(mrmsEnumLabel('5', 'XB')).toBe('Chưa rõ');
    expect(mrmsEnumLabel('Nam', 'XB')).toBeNull();
  });

  it('bazt theo formatter luoi Index, RecordStu theo RecordStuMS', () => {
    expect(mrmsEnumLabel('1', 'bazt')).toBe('Chờ nhập');
    expect(mrmsEnumLabel('2', 'bazt')).toBe('Chờ lưu trữ');
    expect(mrmsEnumLabel('3', 'bazt')).toBe('Đã lưu trữ');
    expect(mrmsEnumLabel('1', 'RecordStu')).toBe('Đã gửi');
    expect(mrmsEnumLabel('2', 'RecordStu')).toBe('Đã trả lại');
    expect(mrmsEnumLabel('3', 'RecordStu')).toBe('Đã ký nhận');
    expect(mrmsEnumLabel('4', 'RecordStu')).toBe('Chưa gửi');
    // Ma la giu nguyen (khong doan, khong giau), key khac khong dung.
    expect(mrmsEnumLabel('7', 'bazt')).toBeNull();
    expect(mrmsEnumLabel('1', 'zyh')).toBeNull();
    expect(mrmsEnumLabel('1')).toBeNull();
  });

  it('rong/null -> chuoi rong de cell hien — thong nhat', () => {
    expect(mrmsEnumLabel(null, 'XB')).toBe('');
    expect(mrmsEnumLabel(undefined, 'bazt')).toBe('');
    expect(mrmsEnumLabel('', 'RecordStu')).toBe('');
    expect(parity).toContain("if (label === '') return '—';");
    expect(parity).toContain('return label ?? formatCellValue(v, key);');
  });
});

describe('dot-1532 tra-cuu-xuat-vien dung OutHosPatQuery + GetPatList', () => {
  it('cot sex/bqmc/BedCode goc, bo DeptName rong, cyzdmc xuat vien', () => {
    const cols = [...traCuu.matchAll(/\{"key": "([^"]+)", "label": "([^"]+)"\}/g)]
      .map((m) => [m[1], m[2]]);
    expect(cols).toEqual([
      ['zyh', 'Số nội trú'],
      ['xm', 'Tên bệnh nhân'],
      ['sex', 'Giới tính'],
      ['bqmc', 'Khu bệnh'],
      ['BedCode', 'Số giường'],
      ['cyzdmc', 'Chẩn đoán xuất viện'],
      ['RecordStu', 'Trạng thái bệnh án'],
      ['cyts', 'Số ngày xuất viện'],
    ]);
    expect(traCuu).not.toContain('DeptName');
    expect(traCuu).not.toContain('Chẩn đoán ra viện');
    expect(traCuu).toContain('{"name": "keyword", "label": "Họ tên/Số nội trú"}');
    expect(traCuu).toContain('endpoint="/api/MainRecord/GetEMRPatGridList"');
  });
});

describe('dot-1532 nhan tho + chi-tiet-phi GUID/prefill code', () => {
  it('ShortCode Ma viet tat, zyh So noi tru khong con So nhap vien', () => {
    expect(read('src/app/danh-muc/phi/page.tsx'))
      .toContain("{name:'ShortCode',label:'Mã viết tắt'}");
    for (const rel of [
      'src/app/trang-dau-benh-an/page.tsx',
      'src/app/nhan-ho-so/xem-truoc/page.tsx',
      'src/app/nhan-ho-so/xem-truoc-v2/page.tsx',
      'src/components/ReceiveSearch.tsx',
      'src/components/RecordSearch.tsx',
    ]) {
      expect(read(rel), rel).not.toContain('Số nhập viện');
      expect(read(rel), rel).not.toContain('số nhập viện');
    }
    expect(read('src/app/trang-dau-benh-an/page.tsx'))
      .toContain("{name:'zyhArchive',label:'Số nội trú',required:true}");
  });

  it('chi-tiet-phi bo cot GUID value, prefill code, DeleteForm khong gan', () => {
    expect(chiTietPhi).not.toContain('"key": "value"');
    expect(chiTietPhi).toContain(
      'prefillIdChannel="mrms-chi-tiet-phi-code" prefillRowKeys={[\'id\']} endpoint="/api/MrFeeItem/getFeeTree"',
    );
    expect(chiTietPhi).toContain(
      'prefillIdChannel="mrms-chi-tiet-phi-code" prefillIdField="code" title="Gán khoản thu theo loại thu HIS"',
    );
    const del = chiTietPhi.split('\n').find((l) => l.includes('DeleteForm')) ?? '';
    expect(del).not.toContain('prefillId');
    // chinh-sua van khong prefill (Id GetFormJson co the la zy_brjbxx).
    expect(read('src/app/trang-dau-benh-an/chinh-sua/page.tsx'))
      .not.toContain('prefillId');
  });
});
