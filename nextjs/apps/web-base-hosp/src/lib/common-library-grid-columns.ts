import type { BaseField } from '@/components/BaseCrudClient';

/**
 * dot-2581 review94 slice3 A370 CommonLibrary/Index: cột lưới
 * gridList1 (tab Thuốc cơ bản yp) + gridList3 (tab Vật tư cơ bản
 * hc) gốc HOSP.Web Views/CommonLibrary/Index.cshtml giống hệt
 * nhau từng cột/nhãn/thứ tự (ypId/isSynch/xnhybdm/spm/py
 * hidden), audit/px ở cuối fields từng tab. Trước dot này Next
 * dùng chung fields lưới+form nên cột yp/hc thiếu
 * bzdw/mzcldw/zycldw/zfxz, thừa py/ypflMc, sai thứ tự + nhãn —
 * residual dot-2536 ("yp/hc giữ nguyên, residual riêng") nay
 * đóng bằng cột-only hideInForm dùng chung 2 tab, tiền lệ
 * dot-2536 sfdl/sfxm/yzpc: form giữ nguyên thứ tự/required/
 * payload, field form cũ ẩn cột (hideInTable). zfxz/mzzybz kèm
 * options để knownSelectCellLabel hiện nhãn formatter gốc
 * (dot-1566; mã zfxz 0/2/3 ngoài options fallback mã gốc).
 * Để ở lib (không phải CommonLibraryTabs 'use client') để trang
 * server tab yp import được cùng mảng với tab hc client.
 */
export const commonLibraryMedicineGridColumns: BaseField[] = [
  { name: 'ypCode', label: 'Mã thuốc', hideInForm: true },
  { name: 'ypmc', label: 'Tên thuốc', hideInForm: true },
  { name: 'ybdm', label: 'Mã BHYT', hideInForm: true },
  { name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInForm: true },
  { name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInForm: true },
  { name: 'ypgg', label: 'Quy cách thuốc', hideInForm: true },
  { name: 'ypzsm', label: 'Số chuẩn thuốc quốc gia', hideInForm: true },
  { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', hideInForm: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] },
  { name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any', hideInForm: true },
  { name: 'bzdw', label: 'Đơn vị đóng gói', hideInForm: true },
  { name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', hideInForm: true },
  { name: 'mzcldw', label: 'Đơn vị lẻ ngoại trú', hideInForm: true },
  { name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', hideInForm: true },
  { name: 'zycldw', label: 'Đơn vị lẻ nội trú', hideInForm: true },
  { name: 'djdw', label: 'Đơn vị định giá', hideInForm: true },
  { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', hideInForm: true },
  { name: 'sfdlMc', label: 'Nhóm lớn', hideInForm: true },
  { name: 'ycmc', label: 'Tên nhà sản xuất', hideInForm: true },
  { name: 'ypbzdm', label: 'Mã đóng gói thuốc', hideInForm: true },
  { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', hideInForm: true, options: [{ value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] },
  { name: 'cxjje', label: 'Giá trần BHYT', hideInForm: true },
  { name: 'zt', label: 'Hiệu lực', hideInForm: true },
];
