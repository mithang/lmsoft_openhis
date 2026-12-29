'use client';

import { useState } from 'react';
import { BaseCrudClient, type BaseCrudConfig, type BaseField } from './BaseCrudClient';
import {
  PremiumIcon,
  type PremiumIconName,
} from '@/components/premium-he-thong';
import { commonLibraryMedicineGridColumns } from '@/lib/common-library-grid-columns';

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
 * marker nên vẫn đọc tổ chức session.
 * dot-1480: Thêm/Sửa bản ghi thư viện chung đúng gốc btn_add/edit1-5
 * (SysCommonMedicineAdd/SysCommonStuffAdd orgId="*" ->
 * /SysMedicine/submitForm OrganizeId='*', preload
 * /CommonLibrary/GetFormJson đọc xt_yp_base; SysCommonChargeCategoryForm
 * -> /ChargeCategory/SubmitForm?orgId=* preload GetFormJson orgId='*';
 * ChargeItemForm orgId="*" -> /SysChargeItem/SubmitForm
 * organizeId='*' preload GetFormJson; SysMedicalOrderFrequencyForm
 * orgId="*" -> SubmitForm preload GetFormJson orgId). Config khai
 * libraryScope + formAction/submitAction tương ứng, BFF cấp
 * orgScope="*" chỉ cho các action đó; backend ScopeOrg ghi bảng
 * Base (yzpc cùng xt_yzpc OrganizeId="*"). Field bắt buộc theo form
 * gốc/trang danh mục cùng entity, field form-only hideInTable để cột
 * lưới giữ nguyên dot-1477; sửa preload bản ghi "*" rồi Ent merge
 * old nên field ngoài form không bị xóa. Không nút Xóa (gốc không có)
 * dot-1759: tab yp/hc thêm tab kháng sinh isKss + 12 subfield
 * showWhen/submitExclude + medicineAntibiotic đúng SysCommonMedicineAdd/
 * SysCommonStuffAdd gốc (preload GetKssById, SaveKss SubmitKssForm trước,
 * isKss=0 kssId=""; Kss org session, thuốc ghi "*" qua libraryScope);
 * exact yp 52->65 có chủ đích, sfxm 36 giữ nguyên. Không ủy quyền khoa dược (kho của tổ chức session, không phải
 * "*"; submit thuốc không gửi p nên backend empowerment no-op).
 * dot-1883: panel lọc gốc CommonLibrary/Index — tab yp 3 select
 * Thuốc Đông - Tây y zxyfl ('' Tất cả selected/01 Thuốc Tây/03
 * Thuốc Đông y) + Trạng thái hiệu lực zt ('' Tất cả/0 Vô hiệu/1
 * Hiệu lực) + Phân loại thuốc ypflCode (floating selector gốc,
 * nay select FK cùng action form, option '' Tất cả), postData
 * gridList1 keyword/ypgg/ycmc/organizeId="*"/zxyfl/zt/ypflCode/
 * dlCode='' (API CommonLibrary_GetGridJson đọc P zxyfl->dlCode,
 * P zt, P ypflCode); khai ở đây ngoài fields trang yp để exact
 * yp 65 (đếm mọi name: trong page) giữ nguyên. Tab hc select
 * hczt Trạng thái hiệu lực '' Tất cả/0/1 — gốc gridList3 đọc
 * nhầm $("#zt") của tab yp (không đọc #hczt) nên lọc hc gốc
 * thực tế theo zt tab yp; nay mỗi tab gửi zt của chính nó
 * (đúng ý nhãn/select hczt, không sao chép lỗi chéo tab).
 * Tab sfxm select sfdl toolbar gốc (option '' ==Vui lòng chọn==,
 * bindSelect ChargeCategory/GetTreeSelectJson?organizeId=*,
 * change reload gridList4 postData keyword/organizeId="*"/sfdl/
 * zt=''): ô text Mã nhóm cũ -> select FK optionsAction
 * ChargeCategory_GetTreeSelectJson (libraryScope -> BFF
 * orgScope="*" qua COMMON_LIBRARY_OPTIONS_ACTIONS sẵn có),
 * nhãn Nhóm thu phí lớn như dot-1872 trang hạng mục phí.
 * Tab sfdl/yzpc gốc không select zt (gridList2 zt='' cứng,
 * gridList5 chỉ keyword/orgId) nên không thêm. Nhãn py Mã đầu
 * chữ theo lưới gốc gridList1/3/4 (py hidden) + form sfdl
 * SysCommonChargeCategoryForm py Mã đầu chu; kèm sweep toàn
 * web-base-hosp nhận py/staffPY Ma-van -> Mã đầu chu (gốc
 * HOSP.Web Views không có Ma-van, py lưới/form đều Mã đầu chu).
 * dot-1893: tab yp thêm 2 ô keyword phụ gốc txt_keyword_yp2
 * placeholder Quy cách -> postData ypgg + txt_keyword_yp3
 * placeholder Tên nhà sản xuất -> ycmc (gridList1 + reload,
 * API CommonLibrary_GetGridJson đọc P ypgg/P ycmc sẵn, BFF
 * sanitize không chặn 2 param này); khai text searchField
 * ngoài fields trang như dot-1883 nên exact yp65 giữ nguyên,
 * không defaultValue (ô gốc trống). Placeholder ô keyword
 * chính từng tab đúng txt_keyword_* gốc qua keywordPlaceholder
 * (yp Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia, sfdl Tên,
 * hc/sfxm Tên/Mã/Mã đầu chữ, yzpc Mã/Tên) thay placeholder
 * chung. Tab hc KHÔNG thêm ô phụ: txt_keyword_hc2 placeholder
 * Tên nhà sản xuất nhưng gridList3 gửi nhầm thành ypgg và ycmc
 * đọc txt_keyword_yp3 của tab yp (reload đọc txt_keyword_hc3
 * không tồn tại) — parity sao chép lỗi hay sửa theo ý nhãn
 * chưa rõ, để residual quyết riêng, không tự đoán.
 * dot-2476 review60 slice1: tab sfdl thêm 3 select hiện của
 * SysCommonChargeCategoryForm gốc còn thiếu
 * (mzprintreportcode Nhóm lớn báo cáo ngoại trú/
 * mzprintbillcode Nhóm lớn quyết toán ngoại trú/
 * reportdlcode Nhóm lớn báo cáo chung, bindSelect
 * ChargeCategory/GetTreeSelectJson organizeId="*" qua
 * libraryScope options sẵn có, hideInTable giữ cột lưới);
 * nhãn zxzqdw tab yzpc đủ "Đơn vị thời gian chu kỳ thực
 * hiện" như form/gridList5 gốc.
 * dot-2536 review79 slice3 (residual dot-2504): thứ tự/nhãn form
 * tab sfdl/sfxm/yzpc khớp form gốc từng tab, cột lưới khớp
 * gridList2/4/5 gốc, bằng field cột-only/form-only (tiền lệ
 * dot-2503/2506) — trước đây fields dùng chung lưới+form nên
 * py/ParentId sfdl ở cuối, cxjje sfxm hiện nhãn lưới trong form,
 * yzpcCode đứng đầu form. Không đổi validator/required/payload;
 * yp/hc giữ nguyên (form thuốc/vật tư 2 tab, residual riêng).
 * dot-2627 review110 X-02: 47 field text/number/textarea form
 * 4 tab + 23 field tab yp (trang thu-vien-chung) thêm
 * placeholder rỗng — form gốc ChargeItemForm/
 * SysCommonChargeCategoryForm/SysCommonMedicineAdd/
 * SysCommonStuffAdd/SysMedicalOrderFrequencyForm chỉ có
 * placeholder ở dlmc/dlCode/sn, sfxmCode, yzpcmcsm và 6 ô đơn
 * vị/hệ số (đã nguyên văn), còn lại placeholder=""/không có
 * nên BaseCrudClient mặc định trùng nhãn là lệch thật.
 */

export const commonLibraryYpSearchFields: BaseField[] = [
  { name: 'zxyfl', label: 'Thuốc Đông - Tây y', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '01', label: 'Thuốc Tây' }, { value: '03', label: 'Thuốc Đông y' }] },
  { name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] },
  { name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', optionsAction: 'SysMedicineClassification_GetListSelectJson', optionsValueField: 'ypflCode', optionsLabelField: 'ypflmc', options: [{ value: '', label: 'Tất cả' }] },
  { name: 'ypgg', label: 'Quy cách', placeholder: 'Quy cách' },
  { name: 'ycmc', label: 'Tên nhà sản xuất', placeholder: 'Tên nhà sản xuất' },
];

export const commonLibraryYpKeywordPlaceholder = 'Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia';

export const commonLibraryTabConfigs: Record<'sfdl' | 'hc' | 'sfxm' | 'yzpc', BaseCrudConfig> = {
  sfdl: {
    title: 'Nhóm thu phí lớn cơ bản',
    description:
      'Nhóm thu phí lớn trong thư viện dùng chung + đồng bộ các nhóm đã chọn vào cơ sở hiện tại. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.',
    listAction: 'ChargeCategory_GetTreeGridJson',
    keywordPlaceholder: 'Tên',
    fixedParams: { libraryScope: 'common' },
    libraryScope: true,
    formAction: 'ChargeCategory_GetFormJson',
    submitAction: 'ChargeCategory_SubmitForm',
    idField: 'dlId',
    // dot-2536 review79: form dung SysCommonChargeCategoryForm gốc
    // (Tên/Mã/py/dllb/ParentId/fjCode/3 bao cao/mzzybz/px/sn/zt),
    // cột dung gridList2 (mzzybz trước dllb, px sau audit) bằng
    // mzzybz/px cot-only + form-only; validator/required giữ nguyên.
    fields: [
      { name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' },
      { name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' },
      { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' },
      { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', hideInForm: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] },
      { name: 'dllb', label: 'Loại nhóm lớn', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc' }, { value: '2', label: 'Hạng mục điều trị' }, { value: '3', label: 'Hạng mục không điều trị' }] },
      { name: 'ParentId', label: 'Nhóm lớn cấp trên', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', optionsParams: { treeidFieldName: 'dlId' }, hideInTable: true },
      { name: 'fjmc', label: 'Phân loại sở thuộc', hideInForm: true },
      { name: 'fjCode', label: 'Phân loại sở thuộc', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1001', label: 'Phí thuốc' }, { value: '1002', label: 'Phí khám' }, { value: '1003', label: 'Phí xét nghiệm' }, { value: '1004', label: 'Phí điều trị' }, { value: '1005', label: 'Phí giường bệnh' }, { value: '1006', label: 'Phí vật tư' }, { value: '1007', label: 'Phí gây mê' }] },
      { name: 'mzprintreportcode', label: 'Nhóm lớn báo cáo ngoại trú', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' },
      { name: 'mzprintbillcode', label: 'Nhóm lớn quyết toán ngoại trú', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' },
      { name: 'reportdlcode', label: 'Nhóm lớn báo cáo chung', type: 'select', hideInTable: true, optionsAction: 'ChargeCategory_GetTreeSelectJson' },
      { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] },
      { name: 'px', label: 'Thứ tự', hideInTable: true, placeholder: '' },
      { name: 'sn', label: 'Thuế suất', type: 'number', step: 'any', submitEmptyAsZero: true, placeholder: 'Giữ tối đa 4 chữ số thập phân' },
      { name: 'zt', label: 'Hiệu lực' },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
      { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true },
      { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true },
      { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true },
      { name: 'px', label: 'Thứ tự', hideInForm: true },
    ],
    note: 'Tích chọn nhiều nhóm rồi bấm Đồng bộ: hệ thống gửi kèm danh sách mã nhóm đã chọn vào cơ sở hiện tại, đúng nút Đồng bộ của mục Nhóm thu phí lớn cơ bản gốc; nhóm đã đồng bộ sẽ bị từ chối. Thêm mới/Sửa ghi thẳng vào thư viện chung như biểu mẫu gốc.',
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
    keywordPlaceholder: 'Tên/Mã/Mã đầu chữ',
    searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }],
    libraryScope: true,
    formAction: 'CommonLibrary_GetFormJson',
    submitAction: 'SysMedicine_SubmitForm',
    medicineAntibiotic: true, // dot-1759 tab kháng sinh SysCommonStuffAdd gốc
    idField: 'ypId',
    // dot-2581 review94 A370: cột gridList3 gốc (cot-only dung
    // chung tab yp, lib/common-library-grid-columns) + form cu
    // an cột; audit/px cuối fields như gốc.
    fields: [
      ...commonLibraryMedicineGridColumns,
      { name: 'ypmc', label: 'Tên vật tư', required: true, hideInTable: true, placeholder: '' },
      { name: 'ypCode', label: 'Mã vật tư', required: true, hideInTable: true, placeholder: '' },
      { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' },
      { name: 'ypgg', label: 'Quy cách', required: true, hideInTable: true, placeholder: '' },
      { name: 'ycmc', label: 'Nhà sản xuất', hideInTable: true, placeholder: '' },
      { name: 'sfdlMc', label: 'Nhóm lớn', hideInTable: true, placeholder: '' },
      { name: 'ypflMc', label: 'Phân loại', hideInTable: true, placeholder: '' },
      { name: 'lsj', label: 'Giá bán', type: 'number', step: 'any', required: true, hideInTable: true, placeholder: '' },
      { name: 'zt', label: 'Trạng thái', hideInTable: true },
      { name: 'dlCode', label: 'Nhóm lớn', type: 'select', required: true, hideInTable: true, defaultValue: '18', options: [{ value: '18', label: 'Phí vật tư' }] },
      { name: 'bzdw', label: 'Đơn vị đóng gói', required: true, hideInTable: true, placeholder: 'Đơn vị kho thuốc', suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' },
      { name: 'jldw', label: 'Đơn vị liều', required: true, hideInTable: true, suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc', placeholder: '' },
      { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true, hideInTable: true, placeholder: '' },
      { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] },
      { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] },
      { name: 'zycldw', label: 'Đơn vị nội trú', required: true, hideInTable: true, placeholder: 'Đơn vị nội trú', suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' },
      { name: 'mzcldw', label: 'Đơn vị ngoại trú', required: true, hideInTable: true, placeholder: 'Đơn vị ngoại trú', suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' },
      { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] },
      { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] },
      { name: 'jx', label: 'Dạng bào chế', type: 'select', hideInTable: true, required: true, optionsAction: 'SysMedicineFormulation_GetListSelectJson', optionsValueField: 'jxCode', optionsLabelField: 'jxmc' },
      { name: 'yptssx', label: 'Thuộc tính thuốc', type: 'select', hideInTable: true, dictCode: 'XT_YP_TSSX' },
      { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', type: 'select', hideInTable: true, dictCode: 'tsypbz' },
      { name: 'spm', label: 'Tên thương mại', hideInTable: true, placeholder: '' },
      { name: 'pzwh', label: 'Số đăng ký', hideInTable: true, placeholder: '' },
      { name: 'mrjl', label: 'Liều dùng mặc định', type: 'number', step: 'any', hideInTable: true, placeholder: '' }, { name: 'mrpc', label: 'Tần suất mặc định', type: 'select', hideInTable: true, optionsAction: 'CommonLibrary_GetPcSelectJson' }, { name: 'mryf', label: 'Cách dùng mặc định', type: 'select', hideInTable: true, optionsAction: 'SysMedicine_GetUsageFloat', optionsValueField: 'yfCode', optionsLabelField: 'yfmc' },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInTable: true, placeholder: '' },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInTable: true, placeholder: '' },
      { name: 'ybdm', label: 'Mã BHYT', hideInTable: true, placeholder: '' },
      { name: 'ybgg', label: 'Quy cách BHYT', hideInTable: true, placeholder: '' },
      { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', hideInTable: true, placeholder: '' },
      { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true, placeholder: '' },
      { name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', hideInTable: true, placeholder: '' },
      { name: 'zxdw', label: 'Đơn vị nhỏ nhất', hideInTable: true, suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc', placeholder: '' },
      { name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', required: true, hideInTable: true, placeholder: 'Hệ số chuyển đổi nội trú' },
      { name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', required: true, hideInTable: true, placeholder: 'Hệ số chuyển đổi ngoại trú' },
      { name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: '1', hideInTable: true, required: true, placeholder: 'Hệ số chuyển đổi kho thuốc' },
      { name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', hideInTable: true, placeholder: '' },
      { name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', hideInTable: true, placeholder: '' },
      { name: 'isKss', label: 'Kháng sinh', type: 'select', hideInTable: true, defaultValue: '0', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] },
      { name: 'kssType1', label: 'Phân loại kháng sinh cấp 1', type: 'select', required: true, hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsParams: { parentId: '' } },
      { name: 'kssType2', label: 'Phân loại kháng sinh cấp 2', type: 'select', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsDependsOn: 'kssType1', optionsDependsOnParam: 'parentId', optionsDependsOnSplit: '|' },
      { name: 'qxjb', label: 'Cấp quyền kháng sinh', type: 'select', hideInTable: true, defaultValue: '0', showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, options: [{ value: '0', label: 'Thuốc dùng không hạn chế' }, { value: '1', label: 'Thuốc dùng hạn chế' }, { value: '2', label: 'Thuốc sử dụng đặc biệt' }] },
      { name: 'jlfwks', label: 'Liều một lần từ', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'jlfwjs', label: 'Liều một lần đến', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'pcfwks', label: 'Phạm vi tần suất từ (lần/giờ)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'pcfwjs', label: 'Phạm vi tần suất đến (lần/giờ)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'DDDnum', label: 'Giá trị DDD', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'DDDdw', label: 'Đơn vị DDD', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'kssjldw', label: 'Đơn vị liều kháng sinh (g)', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'xj', label: 'Hiệu giá (mg)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true },
      { name: 'kp', label: 'Bình rỗng', type: 'select', hideInTable: true, defaultValue: '0', showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
      { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true },
      { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true },
      { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true },
      { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInForm: true },
    ],
    note: 'Tích chọn nhiều vật tư rồi bấm Đồng bộ: hệ thống gửi kèm danh sách mã vật tư đã chọn vào cơ sở hiện tại, đúng nút Đồng bộ của mục Vật tư cơ bản gốc; vật tư đã đồng bộ sẽ bị từ chối. Thêm mới/Sửa ghi thẳng vào thư viện chung như biểu mẫu gốc.',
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
    keywordPlaceholder: 'Tên/Mã/Mã đầu chữ',
    fixedParams: { libraryScope: 'common' },
    libraryScope: true,
    formAction: 'SysChargeItem_GetFormJson',
    submitAction: 'SysChargeItem_SubmitForm',
    searchFields: [{ name: 'sfdl', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', options: [{ value: '', label: '==Vui lòng chọn==' }] }],
    idField: 'sfxmId',
    // dot-2536 review79: form dung ChargeItemForm gốc (Tên/Mã/py/
    // ssdj/zfxz/zfbl/jjcl/dj/dw/dwjls/sfdlCode/badlCode/zxks/pzwh/
    // gg/sccj/ybbz/gjybdm/ybdm-Ma BHYT tỉnh/mzzybz/cxjje-Giá trần
    // BHYT/gjybmc/cờ x3/sqlx/wjdm/duration/px/zt/bz; nbdlCode an
    // display:none gốc không render), cột dung gridList4 (gg/ybdm-
    // Mã BHYT/gjybdm/gjybmc/sccj trước zfxz/dj/sfdlmc/cxjje-So tiền
    // vượt giá trần/zt/audit/px) bằng cot-only + form-only cho
    // gg/ybdm/gjybdm/gjybmc/sccj/cxjje/px; validator giữ nguyên.
    fields: [
      { name: 'sfxmmc', label: 'Tên', required: true, placeholder: '' },
      { name: 'gg', label: 'Quy cách', hideInForm: true },
      { name: 'sfxmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' },
      { name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' },
      { name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }] },
      { name: 'ybdm', label: 'Mã BHYT', hideInForm: true },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInForm: true },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInForm: true },
      { name: 'sccj', label: 'Nhà sản xuất', hideInForm: true },
      { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] },
      { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', hideInTable: true, placeholder: '' },
      { name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }] },
      { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any', required: true, placeholder: '' },
      { name: 'dw', label: 'Đơn vị', required: true, hideInTable: true, placeholder: '' },
      { name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true, placeholder: '' },
      { name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true, hideInTable: true },
      { name: 'badlCode', label: 'Nhóm thu phí lớn của bệnh án', type: 'select', hideInTable: true, optionsAction: 'SysMedicalRecordChargeCategory_GetListSelectJson', optionsValueField: 'dlCode', optionsLabelField: 'dlmc' },
      { name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', optionsAction: 'Department_GetTreeSelectJson', hideInTable: true },
      { name: 'pzwh', label: 'Số đăng ký', hideInTable: true, placeholder: '' },
      { name: 'gg', label: 'Quy cách', hideInTable: true, placeholder: '' },
      { name: 'sccj', label: 'Nhà sản xuất', hideInTable: true, placeholder: '' },
      { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] },
      { name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInTable: true, placeholder: '' },
      { name: 'ybdm', label: 'Mã BHYT tỉnh', hideInTable: true, placeholder: '' },
      { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] },
      { name: 'sfdlmc', label: 'Nhóm thu phí lớn', hideInForm: true },
      { name: 'cxjje', label: 'Giá trần BHYT', hideInTable: true, placeholder: '' },
      { name: 'cxjje', label: 'Số tiền vượt giá trần', hideInForm: true },
      { name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInTable: true, placeholder: '' },
      { name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true },
      { name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', defaultValue: '0', hideInTable: true },
      { name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true },
      { name: 'sqlx', label: 'Loại đăng ký', type: 'select', hideInTable: true, dictCode: 'ExamTypeID' },
      { name: 'wjdm', label: 'Mã giá', hideInTable: true, placeholder: '' },
      { name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true, placeholder: '' },
      { name: 'px', label: 'Thứ tự', hideInTable: true, placeholder: '' },
      { name: 'zt', label: 'Hiệu lực' },
      { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true, placeholder: '' },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
      { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true },
      { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true },
      { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true },
      { name: 'px', label: 'Thứ tự', hideInForm: true },
    ],
    note: 'Tích chọn nhiều hạng mục rồi bấm Đồng bộ: hệ thống gửi kèm danh sách mã hạng mục đã chọn vào cơ sở hiện tại, đúng nút Đồng bộ của mục Hạng mục thu phí cơ bản gốc; hạng mục đã đồng bộ sẽ bị từ chối. Thêm mới/Sửa ghi thẳng vào thư viện chung như biểu mẫu gốc.',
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
    keywordPlaceholder: 'Mã/Tên',
    fixedParams: { libraryScope: 'common' },
    libraryScope: true,
    formAction: 'SysMedicalOrderFrequency_GetFormJson',
    submitAction: 'SysMedicalOrderFrequency_SubmitForm',
    idField: 'yzpcId',
    // dot-2536 review79: form dung SysMedicalOrderFrequencyForm gốc
    // (yzpcmc-Ten/yzpcmcsm/yzpcCode/zxcs/zxzq/zxzqdw/zbz/zxsj/zt),
    // cột dung gridList5 (yzpcCode/yzpcmc-Ten tan suat/...) bằng
    // yzpcCode/yzpcmc cot-only + form-only; validator giữ nguyên.
    fields: [
      { name: 'yzpcCode', label: 'Mã', hideInForm: true },
      { name: 'yzpcmc', label: 'Tên', required: true, hideInTable: true, placeholder: '' },
      { name: 'yzpcmc', label: 'Tên tần suất', hideInForm: true },
      { name: 'yzpcmcsm', label: 'Mô tả tên', required: true, placeholder: 'VD:mỗi ngày 3 lần' },
      { name: 'yzpcCode', label: 'Mã', required: true, hideInTable: true, placeholder: '' },
      { name: 'zxcs', label: 'Số lần thực hiện', type: 'number', step: '1', required: true, placeholder: '' },
      { name: 'zxzq', label: 'Chu kỳ thực hiện', type: 'number', step: '1', required: true, placeholder: '' },
      { name: 'zxzqdw', label: 'Đơn vị thời gian chu kỳ thực hiện', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'ngày' }, { value: '2', label: 'giờ' }, { value: '3', label: 'Phút' }] },
      { name: 'zbz', label: 'Cờ tuần', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] },
      { name: 'zxsj', label: 'Thời gian thực hiện', required: true, placeholder: '' },
      { name: 'zt', label: 'Hiệu lực' },
      { name: 'CreatorCode', label: 'Người tạo', hideInForm: true },
      { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true },
      { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true },
      { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true },
    ],
    note: 'Tích chọn nhiều tần suất rồi bấm Đồng bộ: hệ thống gửi kèm danh sách mã tần suất đã chọn vào cơ sở hiện tại, đúng nút Đồng bộ của mục Tần suất y lệnh gốc; tần suất đã đồng bộ sẽ bị từ chối. Thêm mới/Sửa ghi thẳng vào thư viện chung như biểu mẫu gốc.',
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
  const config =
    active === 'yp'
      ? { ...medicineConfig, searchFields: commonLibraryYpSearchFields, keywordPlaceholder: commonLibraryYpKeywordPlaceholder }
      : commonLibraryTabConfigs[active];
  const TAB_ICONS: Record<TabKey, PremiumIconName> = {
    yp: 'box',
    sfdl: 'layers',
    hc: 'box',
    sfxm: 'list',
    yzpc: 'clock',
  };
  return (
    <div className="mt-4 min-w-0 max-w-full">
      {/* dot-3321 premium đợt 5: thẻ hướng dẫn đồng bộ thư viện
          chung đúng nghiệp vụ gốc (đồng bộ vào tổ chức phiên,
          mục đã đồng bộ bị hệ thống gốc từ chối). */}
      <section
        aria-label="Cách dùng thư viện dùng chung"
        className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {[
          {
            step: '1',
            title: 'Chọn nhóm danh mục',
            body: 'Năm tab: thuốc, nhóm thu phí lớn, vật tư, hạng mục thu phí và tần suất y lệnh của thư viện chung.',
          },
          {
            step: '2',
            title: 'Chọn mục cần đồng bộ',
            body: 'Đánh dấu các mục trong lưới rồi dùng nút đồng bộ để đưa về tổ chức của phiên đăng nhập.',
          },
          {
            step: '3',
            title: 'Mục đã đồng bộ',
            body: 'Mục đã có ở tổ chức sẽ bị hệ thống gốc từ chối đồng bộ lại; kiểm tra danh mục của cơ sở trước khi chọn.',
          },
        ].map((card) => (
          <article
            key={card.step}
            className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#E3F0F7] bg-gradient-to-b from-white to-[#F4F9FC]/70 p-4 shadow-sm transition duration-200 hover:border-[#C7DFEE] hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5"
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF]" />
            <p aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-base font-extrabold text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]">
              {card.step}
            </p>
            <h2 className="mt-3 text-base font-bold leading-snug text-slate-900">{card.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{card.body}</p>
          </article>
        ))}
      </section>
      <div role="tablist" aria-label="Thư viện dùng chung" className="flex flex-wrap gap-2 rounded-2xl border border-[#E3F0F7] bg-gradient-to-br from-[#F4F9FC]/80 via-white to-[#F4F9FC]/50 p-2 shadow-sm" onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          const tabs = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
          );
          const idx = tabs.indexOf(document.activeElement as HTMLButtonElement);
          if (idx < 0 || tabs.length === 0) return;
          e.preventDefault();
          const next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          tabs[next]?.focus();
          tabs[next]?.click();
        }}>
        {TAB_ORDER.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`common-library-tab-${t.key}`}
            data-testid={`common-library-tab-${t.key}`}
            aria-controls="common-library-panel"
            aria-selected={active === t.key}
            tabIndex={active === t.key ? 0 : -1}
            onClick={() => setActive(t.key)}
            className={
              active === t.key
                ? 'inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#0A4D73] to-[#062F49] px-3 py-2 text-sm font-semibold text-white shadow-md shadow-[#062F49]/20 transition sm:flex-none'
                : 'inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-[#F4F9FC] hover:text-[#04263B] sm:flex-none'
            }
          >
            <PremiumIcon name={TAB_ICONS[t.key]} className="h-[18px] w-[18px] shrink-0" />
            {t.label}
          </button>
        ))}
      </div>
      <div id="common-library-panel" role="tabpanel" aria-labelledby={`common-library-tab-${active}`}>
        <BaseCrudClient key={active} config={config} />
      </div>
    </div>
  );
}
