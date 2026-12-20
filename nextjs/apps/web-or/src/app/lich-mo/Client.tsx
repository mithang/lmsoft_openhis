'use client';

import { GridPanel, useCatalogOptions } from '@/components/OrParity';
import { catalogField, parseBqList } from '@/lib/or-catalog-options';
import { djztLabel, sqztLabel } from '@/lib/or-enum-labels';

/** dot-1482: tách client để cột sqzt dùng format nhãn enum (function không
 * truyền từ Server Component được, mẫu dot-178). GetGridListOP sqzt là
 * OR_ApplyInfo.sqzt (EnumSqzt), Id là ApplyInfo.Id = Mã đơn xếp lịch;
 * ORPatList sqzt là OR_Registration.sqzt (EnumSSdjzt, VO bổ sung
 * property dot-1657); xm không có trong SQL/bảng OR_Registration
 * nên cột Họ tên cũ luôn '—' -> applyno Số đơn (VO applyno). */
export function LichMoClient() {
  // dot-1528: filter khu bệnh select danh mục gốc Getbqlist (value bqcode,
  // backend WardCode=@bq); chưa tải/lỗi/rỗng fallback nhập mã tay.
  const bqOptions = useCatalogOptions('/api/Common/Getbqlist', parseBqList);
  const bqField = catalogField({ name: 'bq', label: 'Khu bệnh', options: bqOptions, emptyLabel: 'Tất cả khu bệnh', fallbackLabel: 'Khu bệnh (mã khu bệnh)' });
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Đơn xin mổ / Lịch mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Bệnh nhân nội trú chờ đơn mổ và đơn theo bệnh nhân — dữ liệu thật từ hệ thống gốc.</p>
      <GridPanel title="Bệnh nhân nội trú" endpoint="/api/OpApply/GetPatGridList"
        columns={[{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'WardName',label:'Khu bệnh'},{key:'ch',label:'Số giường'},{key:'zdmc',label:'Chẩn đoán'},{key:'ryrq',label:'Ngày nhập viện'}]}
        filters={[{name:'keyword',label:'Từ khóa'},bqField]} />
      <GridPanel title="Đơn mổ theo bệnh nhân" endpoint="/api/OpApply/GetGridListOP"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'xm',label:'Họ tên'},{key:'ssmcn',label:'Phẫu thuật'},{key:'sssj',label:'Thời gian mổ'},{key:'sqzt',label:'Trạng thái',format:sqztLabel},{key:'Id',label:'Mã đơn'}]}
        filters={[{name:'zyh',label:'Số nhập viện'},{name:'sqlx',label:'Trạng thái đơn',type:'select',options:[
          {value:'',label:'Tất cả'},{value:'1',label:'Chờ duyệt'},
          {value:'2',label:'Đã duyệt'},{value:'3',label:'Đã hủy đơn'}]}]} />
      <GridPanel title="Đăng ký mổ của bệnh nhân" endpoint="/api/ORPatient/ORPatList"
        columns={[{key:'applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'ssmc',label:'Phẫu thuật'},{key:'ssxh',label:'Số đăng ký'},{key:'sqzt',label:'Trạng thái',format:djztLabel}]}
        filters={[{name:'zyh',label:'Số nhập viện'},{name:'ksrq',label:'Từ ngày',type:'date'},{name:'jsrq',label:'Đến ngày',type:'date'},{name:'djzt',label:'Trạng thái đăng ký',type:'select',options:[
          {value:'',label:'Tất cả trạng thái'},{value:'1',label:'Chờ đăng ký'},
          {value:'2',label:'Đã đăng ký'},{value:'3',label:'Hủy đăng ký'}]}]} />
    </>
  );
}
