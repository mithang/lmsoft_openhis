'use client';

import { ChargeItemSearch } from '@/components/ChargeItemSearch';
import { ActionForm, GridPanel, LookupPanel } from '@/components/OrParity';
import { kffwLabel, mzzybzLabel, ztLabel } from '@/lib/or-enum-labels';
import { departmentNameLabel } from '@/lib/department-dictionary';
import { useDepartmentNames } from '@/lib/use-department-names';

/** dot-178: tách client để buildParams (function) không truyền từ Server Component (500 RSC). */
export function MauPhiClient() {
  // dot-1623: ks mẫu phí join V_S_Sys_Department d.code gốc
  // (SysChargeItemDmnService mb.ks=d.code) -> tên khoa thật qua BFF
  // department; chưa tải/lỗi hiện mã gốc, lạ chưa xác minh, rỗng —.
  const deptNames = useDepartmentNames();
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Mẫu phí mổ — đọc/ghi thật từ hệ thống gốc, kèm danh mục hạng mục
        phí chung để tra cứu khoản phí khi dựng mẫu.
      </p>
      <GridPanel
        title="Mẫu phí mổ"
        endpoint="/api/SysChargeTemplate/ChargeTemplate_GetGridJson"
        columns={[
          { key: 'sfmbbh', label: 'Số mẫu' },
          { key: 'sfmb', label: 'Mã mẫu' },
          { key: 'sfmbmc', label: 'Tên mẫu thu phí' },
          { key: 'zje', label: 'Tổng số tiền' },
          { key: 'mzzybz', label: 'Dấu hiệu ngoại trú/nội trú', format: mzzybzLabel },
          { key: 'ks', label: 'Khoa hạng mục thu phí', format: (v) => departmentNameLabel(v, deptNames) },
          { key: 'zt', label: 'Hiệu lực', format: ztLabel },
        ]}
        filters={[{ name: 'keyword', label: 'Từ khóa' }]}
      />
      <ActionForm
        title="Lưu mẫu phí"
        endpoint="/api/SysChargeTemplate/ChargeTemplate_SubmitForm"
        submitLabel="Lưu mẫu phí"
        confirmText="Lưu mẫu phí này vào dữ liệu thật?"
        fields={[
          { name: 'sfmbbh', label: 'Số mẫu (trống khi tạo mới)' },
          { name: 'sfmb', label: 'Mã mẫu', required: true },
          { name: 'sfmbmc', label: 'Tên mẫu', required: true },
          { name: 'mzzybz', label: 'Ngoại/nội trú', type: 'select', options: [
            { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' },
          ] },
          // dot-438: phạm vi chỉ có 3 giá trị gốc 0/1/2 — select thay ô số
          // tự do (99/1.5 trước đây gửi thẳng), payload Number(...) giữ nguyên.
          { name: 'kffw', label: 'Phạm vi', type: 'select', defaultValue: '0', options: [
            { value: '0', label: 'Toàn viện' }, { value: '1', label: 'Khoa' }, { value: '2', label: 'Cá nhân' },
          ] },
          { name: 'zt', label: 'Hiệu lực', type: 'select', options: [
            { value: '', label: 'Hiệu lực (mặc định)' }, { value: 'true', label: 'Hiệu lực' }, { value: 'false', label: 'Không hiệu lực' },
          ] },
          { name: 'xmListStr', label: 'Danh sách hạng mục',required:true },
        ]}
        buildParams={(v) => ({
          xmListStr: v.xmListStr || null,
          entity: {
            sfmbbh: v.sfmbbh || null,
            sfmb: v.sfmb,
            sfmbmc: v.sfmbmc,
            mzzybz: Number(v.mzzybz || 0),
            kffw: Number(v.kffw || 0),
            zt: v.zt || 'true',
          },
        })}
      />
      <LookupPanel
        title="Chi tiết mẫu phí"
        endpoint="/api/SysChargeTemplate/ChargeTemplate_EditForm_Data"
        columns={[{key:'TemplateEntity.sfmbbh',label:'Số mẫu'},{key:'TemplateEntity.sfmb',label:'Mã mẫu'},{key:'TemplateEntity.sfmbmc',label:'Tên mẫu'},{key:'TemplateEntity.mzzybz',label:'Dấu hiệu ngoại trú/nội trú',format:mzzybzLabel},{key:'TemplateEntity.kffw',label:'Phạm vi',format:kffwLabel},{key:'TemplateEntity.ks',label:'Khoa hạng mục thu phí',format:(v)=>departmentNameLabel(v,deptNames)},{key:'TemplateEntity.zt',label:'Hiệu lực',format:ztLabel}]}
        nestedSections={[{key:'SysList',title:'Hạng mục thu phí phẫu thuật',columns:[{key:'sfxmCode',label:'Mã hạng mục'},{key:'sfxmmc',label:'Tên hạng mục thu phí'},{key:'dw',label:'Đơn vị'},{key:'sl',label:'Số lượng'},{key:'bw',label:'Vị trí'},{key:'sfdlmc',label:'Nhóm thu phí lớn'}]}]}
        fields={[{ name: 'keyValue', label: 'Số mẫu', required: true }]}
        buildParams={(v) => ({ keyValue: v.keyValue })}
      />
      <GridPanel
        title="Hạng mục phí cho mẫu"
        endpoint="/api/SysChargeTemplate/GetDicChargeItems"
        columns={[
          { key: 'sfxmCode', label: 'Mã hạng mục' },
          { key: 'sfxmmc', label: 'Tên hạng mục' },
          { key: 'dw', label: 'Đơn vị' },
          { key: 'dj', label: 'Đơn giá' },
          { key: 'sfdlmc', label: 'Nhóm thu phí' },
        ]}
        filters={[{ name: 'keyword', label: 'Từ khóa' }]}
      />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Danh mục hạng mục phí chung</h2>
      <ChargeItemSearch />
    </>
  );
}
