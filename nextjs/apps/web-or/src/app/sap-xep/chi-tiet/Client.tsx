'use client';

import { LookupPanel } from '@/components/OrParity';
import { genderLabel, sqztLabel, ssztLabel, yesNoLabel } from '@/lib/or-enum-labels';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function SapXepChiTietClient() {
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết sắp xếp</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết lịch xếp và đơn gốc theo mã đơn — dữ liệu thật từ hệ thống gốc.</p>
      <LookupPanel title="Lịch xếp theo đơn" endpoint="/api/OpArrangement/GetArrangeObjByApplyId"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'ssxh',label:'Số đăng ký'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'xb',label:'Giới tính',format:genderLabel},{key:'nl',label:'Tuổi'},{key:'ks',label:'Khoa'},{key:'bq',label:'Khu bệnh'},{key:'ch',label:'Giường'},{key:'zd',label:'Chẩn đoán'},{key:'sqzt',label:'Trạng thái phẫu thuật',format:ssztLabel},{key:'ssmc',label:'Phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ'},{key:'oporder',label:'Thứ tự mổ'},{key:'AnesCode',label:'Mã gây mê'},{key:'ssbw',label:'Vị trí mổ'},{key:'ysgh',label:'Mã bác sĩ mổ chính'},{key:'ysxm',label:'Bác sĩ mổ chính'},{key:'zlys1name',label:'Phụ mổ 1'},{key:'zlys2name',label:'Phụ mổ 2'},{key:'zlys3',label:'Mã phụ mổ 3'},{key:'zlys4',label:'Mã phụ mổ 4'},{key:'xhhsname',label:'Y tá lưu động'},{key:'xshsname',label:'Y tá rửa tay'},{key:'arrangeId',label:'Mã lịch'}]}
        fields={[{name:'ApplyId',label:'Mã đơn',required:true}]}
        buildParams={(v) => ({ ApplyId: v.ApplyId })} />
      <LookupPanel title="Đơn gốc theo khóa" endpoint="/api/OpArrangement/GetApplyInfoByKey"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'xb',label:'Giới tính',format:genderLabel},{key:'ks',label:'Khoa'},{key:'bq',label:'Khu bệnh'},{key:'ch',label:'Giường'},{key:'ryrq',label:'Ngày nhập viện'},{key:'zd',label:'Chẩn đoán'},{key:'sqzt',label:'Trạng thái đơn',format:sqztLabel},{key:'ssmcn',label:'Phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'ysgh',label:'Mã bác sĩ mổ chính'},{key:'ysxm',label:'Bác sĩ mổ chính'},{key:'mzys',label:'Mã bác sĩ gây mê'},{key:'mzysName',label:'Tên bác sĩ gây mê'},{key:'AnesCode',label:'Mã gây mê'},{key:'ssbw',label:'Vị trí mổ'},{key:'isgl',label:'Cách ly',format:yesNoLabel}]}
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
