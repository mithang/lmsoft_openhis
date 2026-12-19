'use client';

import { useState } from 'react';
import { BaseCrudClient, type BaseCrudConfig } from './BaseCrudClient';

/**
 * dot-1477: 5 tab thư viện dùng chung đúng gốc HOSP.Web
 * CommonLibrary/Index.cshtml (myTab): Thuốc cơ bản (yp, gridList1),
 * Nhóm thu phí lớn cơ bản (sfdl, gridList2), Vật tư cơ bản (hc,
 * gridList3), Hạng mục thu phí cơ bản (sfxm, gridList4), Tần suất
 * y lệnh (yzpc, gridList5). Mỗi tab lưới đọc thư viện chung
 * OrganizeId="*" như postData gốc và nút Đồng bộ gửi
 * CommonLibrary_Sync {Type, idList: selarrrow} vào tổ chức session
 * (backend Org(r)); mục đã đồng bộ backend từ chối như gốc.
 * Chỉ tab đang chọn mới mount (key theo tab): yp/hc dùng chung
 * listAction CommonLibrary_GetGridJson nhưng khác fixedParams
 * (hc dlCode='18' đúng gridList3 gốc) nên phải remount để tải lại
 * đúng lưới, đồng thời xóa chọn của tab trước như reloadGrid gốc.
 * Đọc "*": hc/yp qua CommonLibrary_GetGridJson (BFF tự orgScope);
 * sfdl/sfxm/yzpc khai fixedParams libraryScope='common' để BFF cấp
 * orgScope="*" cho đúng 3 action lưới này — trang danh mục thường
 * dùng chung action (phân loại phí/hạng mục phí/tần suất) không khai
 * marker nên vẫn đọc tổ chức session. Thêm/sửa bản ghi thư viện
 * chung (form SysCommon* orgId="*" gốc) chưa wiring ở dot này:
 * không hiện nút Thêm/Sửa giả, ghi rõ trên trang.
 */

export const commonLibraryTabConfigs: Record<'sfdl' | 'hc' | 'sfxm' | 'yzpc', BaseCrudConfig> = {
  sfdl: {
    title: 'Nhóm thu phí lớn cơ bản',
    description:
      'Nhóm thu phí lớn trong thư viện dùng chung + đồng bộ các nhóm đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.',
    listAction: 'ChargeCategory_GetTreeGridJson',
    fixedParams: { libraryScope: 'common' },
    idField: 'dlId',
    fields: [
      { name: 'dlmc', label: 'Tên' },
      { name: 'dlCode', label: 'Mã' },
      { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú' },
      { name: 'dllb', label: 'Loại nhóm lớn' },
      { name: 'fjmc', label: 'Phân loại sở thuộc' },
      { name: 'sn', label: 'Thuế suất' },
      { name: 'zt', label: 'Hiệu lực' },
      { name: 'px', label: 'Thứ tự' },
    ],
    note: 'Tích chọn nhiều nhóm rồi bấm Đồng bộ: hệ thống gửi Type=sfdl kèm danh sách mã nhóm đã chọn (idList) vào cơ sở hiện tại, đúng nút Đồng bộ của tab Nhóm thu phí lớn cơ bản gốc; nhóm đã đồng bộ sẽ bị từ chối.',
    toolbarActions: [
      {
        label: 'Đồng bộ nhóm thu phí đã chọn',
        action: 'CommonLibrary_Sync',
        params: { Type: '=sfdl' },
        selectedIdsParam: 'idList',
        confirm: 'Đồng bộ các nhóm thu phí lớn đã chọn từ thư viện chung vào cơ sở hiện tại?',
      },
    ],
  },
  hc: {
    title: 'Vật tư cơ bản',
    description:
      'Vật tư (nhóm lớn 18) trong thư viện dùng chung + đồng bộ các vật tư đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.',
    listAction: 'CommonLibrary_GetGridJson',
    fixedParams: { dlCode: '18' },
    idField: 'ypId',
    fields: [
      { name: 'ypmc', label: 'Tên vật tư' },
      { name: 'ypCode', label: 'Mã vật tư' },
      { name: 'py', label: 'Mã vần' },
      { name: 'ypgg', label: 'Quy cách' },
      { name: 'ycmc', label: 'Nhà sản xuất' },
      { name: 'sfdlMc', label: 'Nhóm lớn' },
      { name: 'ypflMc', label: 'Phân loại' },
      { name: 'lsj', label: 'Giá bán' },
      { name: 'zt', label: 'Trạng thái' },
    ],
    note: 'Tích chọn nhiều vật tư rồi bấm Đồng bộ: hệ thống gửi Type=hc kèm danh sách mã vật tư đã chọn (idList) vào cơ sở hiện tại, đúng nút Đồng bộ của tab Vật tư cơ bản gốc; vật tư đã đồng bộ sẽ bị từ chối.',
    toolbarActions: [
      {
        label: 'Đồng bộ vật tư đã chọn',
        action: 'CommonLibrary_Sync',
        params: { Type: '=hc' },
        selectedIdsParam: 'idList',
        confirm: 'Đồng bộ các vật tư đã chọn từ thư viện chung vào cơ sở hiện tại?',
      },
    ],
  },
  sfxm: {
    title: 'Hạng mục thu phí cơ bản',
    description:
      'Hạng mục thu phí trong thư viện dùng chung + đồng bộ các hạng mục đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.',
    listAction: 'SysChargeItem_GetGridJson',
    fixedParams: { libraryScope: 'common' },
    searchFields: [{ name: 'sfdl', label: 'Mã nhóm thu phí lớn', placeholder: 'Mã nhóm (sfdlCode)' }],
    idField: 'sfxmId',
    fields: [
      { name: 'sfxmmc', label: 'Tên' },
      { name: 'gg', label: 'Quy cách' },
      { name: 'sfxmCode', label: 'Mã' },
      { name: 'ybdm', label: 'Mã BHYT' },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia' },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia' },
      { name: 'sccj', label: 'Nhà sản xuất' },
      { name: 'dj', label: 'Đơn giá' },
      { name: 'sfdlmc', label: 'Nhóm thu phí lớn' },
      { name: 'cxjje', label: 'Số tiền vượt giá trần' },
      { name: 'zt', label: 'Hiệu lực' },
      { name: 'px', label: 'Thứ tự' },
    ],
    note: 'Tích chọn nhiều hạng mục rồi bấm Đồng bộ: hệ thống gửi Type=sfxm kèm danh sách mã hạng mục đã chọn (idList) vào cơ sở hiện tại, đúng nút Đồng bộ của tab Hạng mục thu phí cơ bản gốc; hạng mục đã đồng bộ sẽ bị từ chối.',
    toolbarActions: [
      {
        label: 'Đồng bộ hạng mục đã chọn',
        action: 'CommonLibrary_Sync',
        params: { Type: '=sfxm' },
        selectedIdsParam: 'idList',
        confirm: 'Đồng bộ các hạng mục thu phí đã chọn từ thư viện chung vào cơ sở hiện tại?',
      },
    ],
  },
  yzpc: {
    title: 'Tần suất y lệnh',
    description:
      'Tần suất y lệnh trong thư viện dùng chung + đồng bộ các tần suất đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.',
    listAction: 'SysMedicalOrderFrequency_GetGridJson',
    fixedParams: { libraryScope: 'common' },
    idField: 'yzpcId',
    fields: [
      { name: 'yzpcCode', label: 'Mã' },
      { name: 'yzpcmc', label: 'Tên tần suất' },
      { name: 'yzpcmcsm', label: 'Mô tả tên' },
      { name: 'zxcs', label: 'Số lần thực hiện' },
      { name: 'zxzq', label: 'Chu kỳ thực hiện' },
      { name: 'zxzqdw', label: 'Đơn vị thời gian chu kỳ' },
      { name: 'zbz', label: 'Cờ tuần' },
      { name: 'zxsj', label: 'Thời gian thực hiện' },
      { name: 'zt', label: 'Hiệu lực' },
    ],
    note: 'Tích chọn nhiều tần suất rồi bấm Đồng bộ: hệ thống gửi Type=yzpc kèm danh sách mã tần suất đã chọn (idList) vào cơ sở hiện tại, đúng nút Đồng bộ của tab Tần suất y lệnh gốc; tần suất đã đồng bộ sẽ bị từ chối.',
    toolbarActions: [
      {
        label: 'Đồng bộ tần suất đã chọn',
        action: 'CommonLibrary_Sync',
        params: { Type: '=yzpc' },
        selectedIdsParam: 'idList',
        confirm: 'Đồng bộ các tần suất y lệnh đã chọn từ thư viện chung vào cơ sở hiện tại?',
      },
    ],
  },
};

const TAB_ORDER = [
  { key: 'yp', label: 'Thuốc cơ bản' },
  { key: 'sfdl', label: 'Nhóm thu phí lớn cơ bản' },
  { key: 'hc', label: 'Vật tư cơ bản' },
  { key: 'sfxm', label: 'Hạng mục thu phí cơ bản' },
  { key: 'yzpc', label: 'Tần suất y lệnh' },
] as const;

type TabKey = (typeof TAB_ORDER)[number]['key'];

export function CommonLibraryTabs({ medicineConfig }: { medicineConfig: BaseCrudConfig }) {
  const [active, setActive] = useState<TabKey>('yp');
  const config = active === 'yp' ? medicineConfig : commonLibraryTabConfigs[active];
  return (
    <div className="mt-4 min-w-0 max-w-full">
      <div role="tablist" aria-label="Thư viện dùng chung" className="flex flex-wrap gap-1 border-b border-slate-200">
        {TAB_ORDER.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active === t.key}
            onClick={() => setActive(t.key)}
            className={
              active === t.key
                ? 'min-h-[40px] rounded-t-md bg-teal-700 px-3 py-2 text-sm font-medium text-white'
                : 'min-h-[40px] rounded-t-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50'
            }
          >
            {t.label}
          </button>
        ))}
      </div>
      <BaseCrudClient key={active} config={config} />
    </div>
  );
}
