'use client';

import { GridPanel, ActionForm, useCatalogOptions } from '@/components/OrParity';
import { catalogField, catalogNameLabel, parseAnesList, parseBqList, parseRoomList, parseStaffList } from '@/lib/or-catalog-options';
import { arrangeListSsztLabel } from '@/lib/or-enum-labels';
import { arrangeDateFilterDefaults } from '@/lib/or-date-defaults';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC).
 * dot-1649: sqzt GetGridList là b.sqzt left join (null = chưa xếp,
 * filter sszt isnull=1, formatter gốc else Chờ xếp lịch) ->
 * arrangeListSsztLabel + formatEmpty, không còn '—' khi lọc Chờ xếp.
 * dot-1667: filter gốc còn thiếu — ksrq/jsrq mặc định 01 tháng này ->
 * +1 tháng (Index.cshtml txt_ksrq/txt_jsrq) và Bác sĩ mổ chính ysgh
 * (stafflist gốc; backend lọc b.ysgh, 'undefined'/rỗng bỏ lọc). */
export function SapXepClient() {
  // dot-1528: selector danh mục gốc bq/room/oproom/AnesCode (bindSelect
  // Getbqlist/GetRoomlist/GetAneslist, allowlist sẵn có); chưa tải/lỗi/rỗng
  // fallback nhập mã tay, payload/filter vẫn gửi Code như gốc.
  const bqOptions = useCatalogOptions('/api/Common/Getbqlist', parseBqList);
  const roomOptions = useCatalogOptions('/api/Common/GetRoomlist', parseRoomList);
  const anesOptions = useCatalogOptions('/api/Common/GetAneslist', parseAnesList);
  const bqField = catalogField({ name: 'bq', label: 'Khu bệnh', options: bqOptions, emptyLabel: 'Tất cả khu bệnh', fallbackLabel: 'Khu bệnh (mã khu bệnh)' });
  const roomField = catalogField({ name: 'room', label: 'Phòng mổ', options: roomOptions, emptyLabel: 'Tất cả phòng mổ', fallbackLabel: 'Phòng mổ (mã phòng)' });
  const oproomField = catalogField({ name: 'oproom', label: 'Phòng mổ', required: true, options: roomOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Phòng mổ (mã phòng, tối đa 20 ký tự)' });
  const anesField = catalogField({ name: 'AnesCode', label: 'Phương pháp gây mê', required: true, options: anesOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Phương pháp gây mê (mã gây mê)' });
  // dot-1586: ekip mổ chọn nhân viên thật GetStafflist (value rygh=StaffGh
  // như bindSelect/floating selector gốc ArrangementDetail); chưa tải/lỗi/
  // rỗng fallback nhập mã tay, payload ysgh/zlys/xhhs/xshs giữ nguyên.
  const staffOptions = useCatalogOptions('/api/Common/GetStafflist', parseStaffList);
  const zlys1Field = catalogField({ name: 'zlys1', label: 'Phụ mổ 1', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã phụ mổ 1' });
  const zlys2Field = catalogField({ name: 'zlys2', label: 'Phụ mổ 2', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã phụ mổ 2' });
  const xhhsField = catalogField({ name: 'xhhs', label: 'Y tá lưu động', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã y tá lưu động' });
  const xshsField = catalogField({ name: 'xshs', label: 'Y tá rửa tay', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã y tá rửa tay' });
  const ysghField = catalogField({ name: 'ysgh', label: 'Bác sĩ mổ chính', required: true, options: staffOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Mã bác sĩ mổ chính' });
  const ysghFilterField = catalogField({ name: 'ysgh', label: 'Bác sĩ mổ chính', options: staffOptions, emptyLabel: 'Tất cả bác sĩ', fallbackLabel: 'Bác sĩ mổ chính (mã bác sĩ)' });
  const dateDefaults = arrangeDateFilterDefaults();
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Sắp xếp ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch sắp xếp thật — xếp phòng/thứ tự/ekip và hủy xếp từ hệ thống gốc.</p>
      <GridPanel title="Lịch sắp xếp" endpoint="/api/OpArrangement/GetGridList"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmc',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'oproom',label:'Phòng mổ',format:(v)=>catalogNameLabel(v,roomOptions)},{key:'oporder',label:'Thứ tự'},{key:'sqzt',label:'Trạng thái',format:arrangeListSsztLabel,formatEmpty:true},{key:'Id',label:'Mã đơn'},{key:'arrangeId',label:'Mã lịch'}]}
        filters={[{name:'keyword',label:'Từ khóa'},bqField,roomField,{name:'sszt',label:'Trạng thái phẫu thuật',type:'select',options:[
          {value:'',label:'Tất cả'},{value:'1',label:'Chờ xếp lịch'},{value:'2',label:'Đã xếp lịch'},
          {value:'3',label:'Đã hủy bỏ'},{value:'4',label:'Đã đăng ký'}]},
          {name:'ksrq',label:'Từ ngày',type:'date',defaultValue:dateDefaults.ksrq},
          {name:'jsrq',label:'Đến ngày',type:'date',defaultValue:dateDefaults.jsrq},
          ysghFilterField]}
        buildParams={(v,p) => ({ page:p, rows:20, queryParams:{ keyword:v.keyword||null, bq:v.bq||null, room:v.room||null, sszt:v.sszt||null, ksrq:v.ksrq||null, jsrq:v.jsrq||null, ysgh:v.ysgh||null } })} />
      <ActionForm title="Xếp lịch cho đơn" endpoint="/api/OpArrangement/submitForm" submitLabel="Lưu xếp lịch"
        confirmText="Lưu xếp lịch này vào dữ liệu thật?"
        fields={[
          {name:'keyValue',label:'Mã đơn',required:true},
          oproomField,
          {name:'oporder',label:'Thứ tự mổ (tối đa 2 ký tự)',maxLength:2},
          {name:'sssj',label:'Thời gian mổ',type:'datetime-local',required:true},
          zlys1Field,zlys2Field,
          xhhsField,xshsField,
          anesField,
          ysghField,{name:'isgl',label:'Cách ly',type:'select',required:true,options:[
          {value:'',label:'Vui lòng chọn'},{value:'0',label:'Không'},{value:'1',label:'Có'}]},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue, entity: {
          oproom: v.oproom || null, oporder: v.oporder || null,
          sssj: v.sssj ? v.sssj.replace('T',' ') + ':00' : null,
          zlys1: v.zlys1 || null, zlys2: v.zlys2 || null, xhhs: v.xhhs || null, xshs: v.xshs || null,
          AnesCode: v.AnesCode || null, ysgh: v.ysgh || null, isgl: v.isgl || null,
        } })} />
      <ActionForm title="Hủy xếp lịch" endpoint="/api/OpArrangement/DeleteForm" submitLabel="Hủy xếp lịch"
        confirmText="Hủy xếp lịch của đơn này?"
        fields={[{name:'keyValue',label:'Mã đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
    </>
  );
}
