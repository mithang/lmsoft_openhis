'use client';

import { useEffect, useState } from 'react';
import { GridPanel, ActionForm, LookupPanel, callParity, useCatalogOptions, type Field } from '@/components/OrParity';
import { catalogField, catalogNameLabel, parseAnesList, parseBqList, parseRoomList, parseStaffList } from '@/lib/or-catalog-options';
import {
  genderLabel,
  parseNotchGradeList,
  qkdjLabel,
  registrationListDjztLabel,
  ssjbLabel,
  yesNoLabel,
  type NotchGradeOption,
} from '@/lib/or-enum-labels';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function CaMoDangKySauMoClient() {
  // dot-1497: qkdj là Code danh mục OR_NotchGrade (form gốc bindSelect
  // GetNotchGradelist id=Code text=Name), không phải enum. Tải danh mục
  // thật qua endpoint allowlist sẵn có để cột hiện Name + form chọn như
  // gốc; chưa tải/lỗi tải/rỗng -> cột hiện mã gốc, form nhập mã cấp tay
  // (payload qkdj giữ nguyên Code). Mã lạ sau khi tải -> chưa xác minh.
  const [notchGrades, setNotchGrades] = useState<NotchGradeOption[] | null>(null);
  useEffect(() => {
    let alive = true;
    callParity('/api/Common/GetNotchGradelist', {})
      .then((data) => {
        if (alive) setNotchGrades(parseNotchGradeList(data));
      })
      .catch(() => {
        if (alive) setNotchGrades(null);
      });
    return () => {
      alive = false;
    };
  }, []);
  const qkdjFormat = (value: unknown) => qkdjLabel(value, notchGrades);
  // dot-1528: selector danh mục gốc bq/oproom/AnesCode (bindSelect
  // Getbqlist/GetRoomlist/GetAneslist, allowlist sẵn có); chưa tải/lỗi/rỗng
  // fallback nhập mã tay, payload/filter vẫn gửi Code như gốc.
  const bqOptions = useCatalogOptions('/api/Common/Getbqlist', parseBqList);
  const roomOptions = useCatalogOptions('/api/Common/GetRoomlist', parseRoomList);
  const anesOptions = useCatalogOptions('/api/Common/GetAneslist', parseAnesList);
  const bqField = catalogField({ name: 'bq', label: 'Khu bệnh', options: bqOptions, emptyLabel: 'Tất cả khu bệnh', fallbackLabel: 'Khu bệnh (mã khu bệnh)' });
  const oproomField = catalogField({ name: 'oproom', label: 'Phòng mổ', required: true, options: roomOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Phòng mổ (mã phòng)' });
  const anesField = catalogField({ name: 'AnesCode', label: 'Phương pháp gây mê', required: true, options: anesOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Phương pháp gây mê (mã gây mê)' });
  // dot-1586: ekip mổ chọn nhân viên thật GetStafflist (value rygh=StaffGh
  // như bindSelect/floating selector gốc PostoperativeReg; backend ghi tra
  // tên qua GetStafflist(gh)); chưa tải/lỗi/rỗng fallback nhập mã tay,
  // payload ysgh/zlys/xhhs/xshs/mzys giữ nguyên.
  const staffOptions = useCatalogOptions('/api/Common/GetStafflist', parseStaffList);
  const ysghField = catalogField({ name: 'ysgh', label: 'Bác sĩ mổ chính', required: true, options: staffOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Mã bác sĩ mổ chính' });
  const zlys1Field = catalogField({ name: 'zlys1', label: 'Phụ mổ 1', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã phụ mổ 1' });
  const zlys2Field = catalogField({ name: 'zlys2', label: 'Phụ mổ 2', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã phụ mổ 2' });
  const xhhsField = catalogField({ name: 'xhhs', label: 'Y tá lưu động', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã y tá lưu động' });
  const xshsField = catalogField({ name: 'xshs', label: 'Y tá rửa tay', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã y tá rửa tay' });
  const mzysField = catalogField({ name: 'mzys', label: 'Bác sĩ gây mê', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã bác sĩ gây mê' });
  const qkdjField: Field = notchGrades?.length
    ? {
        name: 'qkdj',
        label: 'Cấp vết mổ',
        type: 'select',
        options: [
          { value: '', label: 'Vui lòng chọn' },
          ...notchGrades.map((g) => ({ value: g.code, label: g.name })),
        ],
      }
    : { name: 'qkdj', label: 'Cấp vết mổ (mã cấp)' };
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký sau mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Đăng ký phẫu thuật sau mổ thật — danh sách, ghi đăng ký, hủy đăng ký từ hệ thống gốc.</p>
      <GridPanel title="Danh sách đăng ký" endpoint="/api/OpRegister/GetPagintionListForRegistration"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'oproom',label:'Phòng mổ',format:(v)=>catalogNameLabel(v,roomOptions)},{key:'djzt',label:'Trạng thái đăng ký',format:registrationListDjztLabel,formatEmpty:true},{key:'registrationId',label:'Mã đăng ký'},{key:'arrangeId',label:'Mã lịch'}]}
        filters={[{name:'keyword',label:'Từ khóa'},bqField,{name:'djzt',label:'Trạng thái đăng ký',type:'select',options:[
          {value:'',label:'Tất cả trạng thái'},{value:'1',label:'Chờ đăng ký'},
          {value:'2',label:'Đã đăng ký'},{value:'3',label:'Hủy đăng ký'}]}]} />
      {/* dot-456: sqzt ở đây nhận text djzt đã format như view gốc OpRegister/Index
          (Chờ/Đã/Hủy đăng ký), không phải mã EnumSqzt 1/2/3; service chỉ rẽ nhánh
          khi sqzt="Đã đăng ký" (hoặc "4"), còn lại là nhánh đã xếp lịch. */}
      <LookupPanel title="Chi tiết đăng ký theo lịch" endpoint="/api/OpRegister/getRegistrationInfo"
        columns={[{key:'applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'xb',label:'Giới tính',format:genderLabel},{key:'nl',label:'Tuổi'},{key:'bq',label:'Khu bệnh',format:(v)=>catalogNameLabel(v,bqOptions)},{key:'ch',label:'Số giường'},{key:'ssxh',label:'Số đăng ký'},{key:'zd',label:'Chẩn đoán'},{key:'ryzdmc',label:'Chẩn đoán nhập viện'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sszdmc',label:'Chẩn đoán phẫu thuật'},{key:'ssjb',label:'Cấp phẫu thuật',format:ssjbLabel},{key:'oproom',label:'Phòng mổ',format:(v)=>catalogNameLabel(v,roomOptions)},{key:'oporder',label:'Thứ tự mổ'},{key:'AnesCode',label:'Phương pháp gây mê',format:(v)=>catalogNameLabel(v,anesOptions)},{key:'ssbw',label:'Vị trí mổ'},{key:'qkdj',label:'Cấp vết mổ',format:qkdjFormat},{key:'isgl',label:'Cách ly',format:yesNoLabel},{key:'isjun',label:'Vô khuẩn',format:yesNoLabel},{key:'sssqsj',label:'Thời gian đăng ký mổ'},{key:'ssapsj',label:'Thời gian xếp lịch'},{key:'sskssj',label:'Giờ bắt đầu mổ'},{key:'ssjssj',label:'Giờ kết thúc mổ'},{key:'shuxl',label:'Lượng truyền máu'},{key:'shixl',label:'Lượng mất máu'},{key:'zrxl',label:'Tổng lượng vào'},{key:'zcxl',label:'Tổng lượng ra'},{key:'shbq',label:'Tình trạng bệnh'},{key:'ysxm',label:'Bác sĩ mổ chính'},{key:'zlys1name',label:'Phụ mổ 1'},{key:'zlys2name',label:'Phụ mổ 2'},{key:'xhhsname',label:'Y tá lưu động'},{key:'xshsname',label:'Y tá rửa tay'},{key:'mzysname',label:'Bác sĩ gây mê'},{key:'memo',label:'Ghi chú'},{key:'arrangeId',label:'Mã lịch'}]}
        nestedSections={[{key:'ss',title:'Danh sách phẫu thuật',columns:[{key:'px',label:'Thứ tự'},{key:'ssmc',label:'Tên phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'}]}]}
        fields={[{name:'arrangeId',label:'Mã lịch',required:true},{name:'sqzt',label:'Trạng thái đăng ký',type:'select',options:[
          {value:'',label:'Vui lòng chọn'},{value:'Chờ đăng ký',label:'Chờ đăng ký'},
          {value:'Đã đăng ký',label:'Đã đăng ký'},{value:'Hủy đăng ký',label:'Hủy đăng ký'}]}]}
        buildParams={(v) => ({ arrangeId: v.arrangeId, sqzt: v.sqzt || null })} />
      <ActionForm title="Ghi đăng ký sau mổ" endpoint="/api/OpRegister/submitForm" submitLabel="Lưu đăng ký"
        confirmText="Lưu đăng ký sau mổ này vào dữ liệu thật?"
        fields={[
          {name:'arrangeId',label:'Mã lịch đã xếp',required:true},
          {name:'keyValue',label:'Mã đăng ký khi sửa (trống khi tạo mới)'},
          ysghField,zlys1Field,zlys2Field,
          xhhsField,xshsField,mzysField,
          oproomField,{name:'oporder',label:'Thứ tự mổ',required:true,maxLength:2},anesField,{name:'isgl',label:'Cách ly',type:'select',required:true,options:[
          {value:'',label:'Vui lòng chọn'},{value:'0',label:'Không'},{value:'1',label:'Có'}]},{name:'isjun',label:'Vô khuẩn',type:'select',required:true,options:[
          {value:'',label:'Vui lòng chọn'},{value:'0',label:'Không'},{value:'1',label:'Có'}]},
          {name:'sszdmc',label:'Chẩn đoán phẫu thuật'},qkdjField,
          {name:'sskssj',label:'Giờ bắt đầu mổ',type:'datetime-local',required:true},{name:'ssjssj',label:'Giờ kết thúc mổ',type:'datetime-local',required:true},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue || null, entity: {
          arrangeId: v.arrangeId, ysgh: v.ysgh || null, zlys1: v.zlys1 || null, zlys2: v.zlys2 || null,
          xhhs: v.xhhs || null, xshs: v.xshs || null, mzys: v.mzys || null,
          oproom: v.oproom || null, oporder: v.oporder || null, AnesCode: v.AnesCode || null, isgl: v.isgl || null, isjun: v.isjun || null,
          sszdmc: v.sszdmc || null, qkdj: v.qkdj || null,
          sskssj: v.sskssj ? v.sskssj.replace('T',' ') + ':00' : null,
          ssjssj: v.ssjssj ? v.ssjssj.replace('T',' ') + ':00' : null,
        } })} />
      <ActionForm title="Hủy đăng ký" endpoint="/api/OpRegister/DeleteData" submitLabel="Hủy đăng ký"
        confirmText="Hủy đăng ký phẫu thuật này?"
        fields={[{name:'keyValue',label:'Mã đăng ký',required:true},{name:'arrangeId',label:'Mã lịch',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue, arrangeId: v.arrangeId })} />
    </>
  );
}
