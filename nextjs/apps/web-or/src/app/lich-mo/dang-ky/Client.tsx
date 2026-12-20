'use client';

import { useEffect, useState } from 'react';
import { ActionForm, LookupPanel, useCatalogOptions } from '@/components/OrParity';
import { catalogField, catalogNameLabel, parseAnesList, parseStaffList } from '@/lib/or-catalog-options';
import { cyfsLabel, itemDictionaryLabel, parseCqfsResponse, parseItemDictionaryResponse } from '@/lib/cyfs-dictionary';
import { cardtypeLabel, ryfsLabel, zybzLabel } from '@/lib/pat-enum-labels';
import { genderLabel, hljbLabel, wzjbLabel } from '@/lib/or-enum-labels';
import { departmentNameLabel } from '@/lib/department-dictionary';
import { useDepartmentNames } from '@/lib/use-department-names';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function LichMoDangKyClient() {
  // dot-1418: dictionary SysItem cqfs thật qua BFF (org từ session) để join
  // cyfs Code -> Name. Chưa tải/lỗi tải -> map null -> cột hiện mã gốc;
  // mã lạ sau khi tải -> giữ mã chưa xác minh. Payload GetPatInfo không đổi.
  const [cqfsNames, setCqfsNames] = useState<ReadonlyMap<string, string> | null>(null);
  // dot-1556: dictionary SysItem RelativeType thật qua BFF (org từ session)
  // để join lxrgx Code -> Name như gốc Sett bindSelect. Chưa tải/lỗi tải ->
  // map null -> cột hiện mã gốc; mã lạ sau khi tải -> giữ mã chưa xác minh.
  // Payload GetPatInfo không đổi.
  const [relativeTypeNames, setRelativeTypeNames] = useState<ReadonlyMap<string, string> | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/dictionary/cqfs')
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (alive) setCqfsNames(parseCqfsResponse(json));
      })
      .catch(() => {
        if (alive) setCqfsNames(null);
      });
    fetch('/api/dictionary/relative-type')
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (alive) setRelativeTypeNames(parseItemDictionaryResponse(json));
      })
      .catch(() => {
        if (alive) setRelativeTypeNames(null);
      });
    return () => {
      alive = false;
    };
  }, []);
  const cyfsFormat = (value: unknown) => cyfsLabel(value, cqfsNames);
  const lxrgxFormat = (value: unknown) => itemDictionaryLabel(value, relativeTypeNames);
  // dot-1528: AnesCode select danh mục gốc GetAneslist (value AnesCode);
  // chưa tải/lỗi/rỗng fallback nhập mã tay, payload giữ nguyên.
  const anesOptions = useCatalogOptions('/api/Common/GetAneslist', parseAnesList);
  const anesField = catalogField({ name: 'AnesCode', label: 'Phương pháp gây mê', options: anesOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Phương pháp gây mê (mã gây mê)' });
  // dot-1586: bác sĩ mổ/gây mê chọn nhân viên thật GetStafflist (value
  // rygh=StaffGh như bindSelect/floating selector gốc ApplyOPDetail;
  // backend SubmitForm1 tự suy ysxm từ ysgh qua GetNameByGh); chưa tải/
  // lỗi/rỗng fallback nhập mã tay, payload ysgh/ysxm/mzys giữ nguyên.
  // dot-1594: cột ysgh GetPatInfo (zy_brxxk.ysgh, cùng namespace StaffGh:
  // GetPatList lọc a.ysgh=@ysgh mã người vận hành, CIS ClinicDmnService
  // join Sys_Staff c.gh=a.ysgh) join tên thật từ chính staffOptions đã
  // tải; chưa tải/lỗi hiện mã gốc, lạ ghi chưa xác minh, rỗng —.
  // ysxm bỏ required: gốc ApplyOPDetail không có ô nhập tên (postData
  // .ysxm=$('#ysgh').val()), backend SubmitApplyForm tự suy tên qua
  // GetNameByGh(ysgh) ghi đè khi tìm thấy; giữ ô tùy chọn làm fallback
  // khi mã không có trong Sys_Staff, payload ysxm vẫn gửi như cũ.
  const staffOptions = useCatalogOptions('/api/Common/GetStafflist', parseStaffList);
  // dot-1623: DeptCode (zy_brxxk, join V_S_Sys_Department.Code gốc CIS)
  // join tên khoa thật qua BFF department; ch=[BedCode] ch SQL GetPatList
  // nhãn gốc 'Số giường' (ApplyOPDetail #sq_bedcode), cwmc tên giường kèm.
  const deptNames = useDepartmentNames();
  const ysghField = catalogField({ name: 'ysgh', label: 'Bác sĩ mổ', required: true, options: staffOptions, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Mã bác sĩ mổ' });
  const mzysField = catalogField({ name: 'mzys', label: 'Bác sĩ gây mê', options: staffOptions, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã bác sĩ gây mê' });
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Đăng ký đơn mổ</h1>
      <p className="mt-1 text-sm text-slate-600">Gửi đơn xin mổ thật. Mã phẫu thuật tra ở mục Tra phẫu thuật bên dưới.</p>
      <ActionForm title="Gửi đơn xin mổ" endpoint="/api/OpApply/SubmitForm1" submitLabel="Gửi đơn"
        confirmText="Gửi đơn xin mổ này vào dữ liệu thật?"
        fields={[
          {name:'sq_zyh',label:'Số nhập viện',required:true},
          {name:'ssdm',label:'Mã phẫu thuật',required:true},
          {name:'ssmcn',label:'Tên phẫu thuật',required:true},
          {name:'sssj',label:'Thời gian mổ dự kiến',type:'datetime-local',required:true},
          {name:'ssbw',label:'Vị trí mổ'},
          anesField,
          ysghField,
          {name:'ysxm',label:'Tên bác sĩ mổ (để trống hệ thống tự lấy theo bác sĩ mổ)'},
          mzysField,
          {name:'isgl',label:'Cách ly',type:'select',required:true,options:[
          {value:'',label:'Vui lòng chọn'},{value:'0',label:'Không'},{value:'1',label:'Có'}]},
          {name:'keyValue',label:'Số đơn khi sửa (để trống khi tạo mới)'},
        ]}
        buildParams={(v) => ({ keyValue: v.keyValue || null, datas: null, entity: {
          sq_zyh: v.sq_zyh, ssdm: v.ssdm, ssmcn: v.ssmcn,
          sssj: v.sssj ? v.sssj.replace('T',' ') + ':00' : null,
          ssbw: v.ssbw || null, AnesCode: v.AnesCode || null,
          ysgh: v.ysgh || null, ysxm: v.ysxm || null, mzys: v.mzys || null, isgl: v.isgl || null,
        } })} />
      <LookupPanel title="Tra bệnh nhân" endpoint="/api/OpApply/GetPatInfo"
        columns={[{key:'zyh',label:'Số nhập viện'},{key:'blh',label:'Số bệnh án'},{key:'xm',label:'Họ tên'},{key:'sex',label:'Giới tính',format:genderLabel},{key:'nl',label:'Tuổi'},{key:'DeptCode',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)},{key:'WardCode',label:'Mã khu bệnh'},{key:'WardName',label:'Khu bệnh'},{key:'ch',label:'Số giường'},{key:'cwmc',label:'Tên giường'},{key:'zybz',label:'Dấu hiệu đang nằm viện',format:zybzLabel},{key:'ryrq',label:'Ngày nhập viện'},{key:'rqrq',label:'Ngày vào khu'},{key:'cqrq',label:'Ngày ra khỏi khu'},{key:'zdmc',label:'Chẩn đoán'},{key:'cyzdmc',label:'Chẩn đoán ra viện'},{key:'ryfs',label:'Hình thức nhập viện',format:ryfsLabel},{key:'cyfs',label:'Phương thức ra khu',format:cyfsFormat},{key:'brxzmc',label:'Loại bệnh nhân'},{key:'cardtype',label:'Loại thẻ',format:cardtypeLabel},{key:'hljb',label:'Cấp chăm sóc',format:hljbLabel},{key:'wzjb',label:'Cấp bệnh nặng',format:wzjbLabel},{key:'ysgh',label:'Bác sĩ điều trị',format:(v)=>catalogNameLabel(v,staffOptions)},{key:'lxr',label:'Người liên hệ'},{key:'lxrgx',label:'Quan hệ người liên hệ',format:lxrgxFormat},{key:'Memo',label:'Ghi chú'}]}
        fields={[{name:'zyh',label:'Số nhập viện',required:true}]}
        buildParams={(v) => ({ zyh: v.zyh })} />
      <LookupPanel title="Tra phẫu thuật" endpoint="/api/Common/GetOperations"
        fields={[{name:'code',label:'Mã/tên phẫu thuật'}]}
        buildParams={(v) => ({ ssdmData: v.code ? [v.code] : [] })}
        columns={[{key:'ssdm',label:'Mã'},{key:'ssmc',label:'Tên phẫu thuật'}]} />
    </>
  );
}
