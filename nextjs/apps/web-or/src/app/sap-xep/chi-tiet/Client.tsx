'use client';

import { LookupPanel, useCatalogOptions } from '@/components/OrParity';
import { catalogNameLabel, parseAnesList, parseBqList, parseRoomList, parseStaffList } from '@/lib/or-catalog-options';
import { applyInfoSqztLabel, arrangeListSsztLabel, genderLabel, yesNoLabel } from '@/lib/or-enum-labels';
import { departmentNameLabel } from '@/lib/department-dictionary';
import { useDepartmentNames } from '@/lib/use-department-names';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function SapXepChiTietClient() {
  // dot-1574: semantics theo endpoint (residual dot-1556) —
  // GetArrangeObjByApplyId: bq=a.bq MÃ (ety.bq=pat.WardCode), oproom
  // OR_Room.Code, AnesCode mã gây mê -> join Name danh mục gốc;
  // GetApplyInfoByKey: bq=bqmc TÊN sẵn (left join xt_bq) -> giữ nguyên,
  // không qua catalogNameLabel kẻo tên bị ghi "mã chưa xác minh".
  // dot-1623: ks=ety.ks=pat.DeptCode join tên khoa thật Sys_Department
  // qua BFF /api/dictionary/department (GetsysDepartList lọc org session;
  // DeptCode=e.Code V_S_Sys_Department gốc CIS). Chưa tải/lỗi hiện mã
  // gốc, lạ ghi chưa xác minh, rỗng —. ch nhãn gốc 'Số giường'
  // (ArrangementDetail #ch) — giá trị lưu lẫn BedCode/cwmc theo writer
  // nên không format join, giữ nguyên văn.
  const bqOptions = useCatalogOptions('/api/Common/Getbqlist', parseBqList);
  const roomOptions = useCatalogOptions('/api/Common/GetRoomlist', parseRoomList);
  const anesOptions = useCatalogOptions('/api/Common/GetAneslist', parseAnesList);
  // dot-1594: zlys3/zlys4 là mã phụ mổ 3/4 (OR_Arrangement/ArrangeListVO,
  // cùng hệ zlys1/zlys2 mà backend suy zlys1name qua OR_OpStaffRecord
  // rygh=zlys1) nhưng không có cột tên kèm -> join tên thật GetStafflist
  // (allowlist sẵn có dot-1586); writer gốc ghi null nên thường rỗng —,
  // có giá trị thì hiện tên, lạ ghi chưa xác minh. ysgh/mzys đã có cột
  // tên kèm nên giữ mã trung thực, không join trùng.
  const staffOptions = useCatalogOptions('/api/Common/GetStafflist', parseStaffList);
  const deptNames = useDepartmentNames();
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết sắp xếp</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết lịch xếp và đơn gốc theo mã đơn — dữ liệu thật từ hệ thống gốc.</p>
      <LookupPanel title="Lịch xếp theo đơn" endpoint="/api/OpArrangement/GetArrangeObjByApplyId"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'ssxh',label:'Số đăng ký'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'xb',label:'Giới tính',format:genderLabel},{key:'nl',label:'Tuổi'},{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)},{key:'bq',label:'Khu bệnh',format:(v)=>catalogNameLabel(v,bqOptions)},{key:'ch',label:'Số giường'},{key:'zd',label:'Chẩn đoán'},{key:'sqzt',label:'Trạng thái phẫu thuật',format:arrangeListSsztLabel,formatEmpty:true},{key:'ssmc',label:'Phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ',format:(v)=>catalogNameLabel(v,roomOptions)},{key:'oporder',label:'Thứ tự mổ'},{key:'AnesCode',label:'Phương pháp gây mê',format:(v)=>catalogNameLabel(v,anesOptions)},{key:'ssbw',label:'Vị trí mổ'},{key:'ysgh',label:'Mã bác sĩ mổ chính'},{key:'ysxm',label:'Bác sĩ mổ chính'},{key:'zlys1name',label:'Phụ mổ 1'},{key:'zlys2name',label:'Phụ mổ 2'},{key:'zlys3',label:'Phụ mổ 3',format:(v)=>catalogNameLabel(v,staffOptions)},{key:'zlys4',label:'Phụ mổ 4',format:(v)=>catalogNameLabel(v,staffOptions)},{key:'xhhsname',label:'Y tá lưu động'},{key:'xshsname',label:'Y tá rửa tay'},{key:'arrangeId',label:'Mã lịch'}]}
        fields={[{name:'ApplyId',label:'Mã đơn',required:true}]}
        buildParams={(v) => ({ ApplyId: v.ApplyId })} />
      {/* dot-1657: sqzt GetApplyInfoByKey đã là text Description EnumSqzt
          do controller gốc đổi, không phải mã — applyInfoSqztLabel. */}
      <LookupPanel title="Đơn gốc theo khóa" endpoint="/api/OpArrangement/GetApplyInfoByKey"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'xb',label:'Giới tính',format:genderLabel},{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)},{key:'bq',label:'Khu bệnh'},{key:'ch',label:'Số giường'},{key:'ryrq',label:'Ngày nhập viện'},{key:'zd',label:'Chẩn đoán'},{key:'sqzt',label:'Trạng thái đơn',format:applyInfoSqztLabel},{key:'ssmcn',label:'Phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'ysgh',label:'Mã bác sĩ mổ chính'},{key:'ysxm',label:'Bác sĩ mổ chính'},{key:'mzys',label:'Mã bác sĩ gây mê'},{key:'mzysName',label:'Tên bác sĩ gây mê'},{key:'AnesCode',label:'Phương pháp gây mê',format:(v)=>catalogNameLabel(v,anesOptions)},{key:'ssbw',label:'Vị trí mổ'},{key:'isgl',label:'Cách ly',format:yesNoLabel}]}
        nestedSections={[{key:'ss',title:'Danh sách phẫu thuật',columns:[{key:'px',label:'Thứ tự'},{key:'ssmc',label:'Tên phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'}]}]}
        fields={[{name:'keyValue',label:'Mã đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <LookupPanel title="Mã lịch theo đơn" endpoint="/api/OpArrangement/getArrangeIdByApplyId"
        columns={[{key:'arrangeId',label:'Mã lịch'}]}
        fields={[{name:'ApplyId',label:'Mã đơn',required:true}]}
        buildParams={(v) => ({ ApplyId: v.ApplyId })} />
    </>
  );
}
