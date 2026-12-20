'use client';

import { ActionForm, LookupPanel, useCatalogOptions } from '@/components/OrParity';
import { catalogNameLabel, parseAnesList, parseBqList } from '@/lib/or-catalog-options';
import { sqztLabel, yesNoLabel } from '@/lib/or-enum-labels';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function LichMoChiTietClient() {
  // dot-1574: AnesCode là mã danh mục OR_Anesthesia (bindSelect gốc
  // GetAneslist id=AnesCode text=AnesName) -> join AnesName thật.
  // dot-1657: bqmc GetFormJson trước đây luôn null (DTO bqmc/bedcode/
  // zdmc không cùng tên entity bq/ch/zd, MapperTo bỏ qua); backend
  // nay điền bqmc=ety.bq là MÃ WardCode (writer ety.bq=pat.WardCode)
  // nên join tên khu qua Getbqlist như cột bq mã khác, chưa tải/lỗi
  // hiện mã gốc. bedcode=ety.ch/zdmc=ety.zd giữ nguyên văn.
  const anesOptions = useCatalogOptions('/api/Common/GetAneslist', parseAnesList);
  const bqOptions = useCatalogOptions('/api/Common/Getbqlist', parseBqList);
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết đơn theo số đơn, hủy đơn và xóa phẫu thuật phụ trợ — dữ liệu thật từ hệ thống gốc.</p>
      <LookupPanel title="Chi tiết đơn" endpoint="/api/OpApply/GetFormJson"
        columns={[{key:'Applyno',label:'Số đơn'},{key:'zyh',label:'Số nhập viện'},{key:'bqmc',label:'Khu bệnh',format:(v)=>catalogNameLabel(v,bqOptions)},{key:'bedcode',label:'Số giường'},{key:'zdmc',label:'Chẩn đoán'},{key:'ssmcn',label:'Tên phẫu thuật'},{key:'ssdm',label:'Mã phẫu thuật'},{key:'sssj',label:'Thời gian mổ dự kiến'},{key:'ssbw',label:'Vị trí mổ'},{key:'AnesCode',label:'Phương pháp gây mê',format:(v)=>catalogNameLabel(v,anesOptions)},{key:'ysgh',label:'Mã bác sĩ mổ'},{key:'ysxm',label:'Tên bác sĩ mổ'},{key:'mzys',label:'Mã bác sĩ gây mê'},{key:'mzysxm',label:'Tên bác sĩ gây mê'},{key:'isgl',label:'Cách ly',format:yesNoLabel},{key:'sqzt',label:'Trạng thái đơn',format:sqztLabel}]}
        fields={[{name:'keyValue',label:'Số đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <ActionForm title="Hủy đơn mổ" endpoint="/api/OpApply/DeleteApply" submitLabel="Hủy đơn"
        confirmText="Hủy đơn mổ này trong dữ liệu thật?"
        fields={[{name:'keyValue',label:'Số đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
      <ActionForm title="Xóa phẫu thuật phụ trợ" endpoint="/api/OpApply/DeleteApplyExtend" submitLabel="Xóa phụ trợ"
        confirmText="Xóa phẫu thuật phụ trợ của đơn này?"
        fields={[{name:'keyValue',label:'Số đơn',required:true}]}
        buildParams={(v) => ({ keyValue: v.keyValue })} />
    </>
  );
}
