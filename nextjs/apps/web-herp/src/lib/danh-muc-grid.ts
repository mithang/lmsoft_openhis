import type { ChungTuColumn } from '@/lib/chung-tu';

/**
 * Cột tường minh các lưới còn tự suy (dot-1560) — thay cột Object.keys
 * tối đa 8 qua LABELS/fieldLabel (lộ Id/ParentId/CreatorCode/zt thô,
 * nhãn fallback 'Trường dữ liệu', cắt cột nghiệp vụ phía sau) bằng
 * colModel/entity gốc .NET, đối chiếu từng action Herp.API ->
 * service/SQL -> VO:
 * - khoa-phong: DepartmentQuery -> SysDepartmentRepo.GetList ->
 *   SysDepartmentVEntity (V_S_Sys_Department); view gốc
 *   Department/Index chỉ là stub tiêu đề nên nhãn theo summary
 *   entity, Id/OrganizeId/ParentId không hiện.
 * - giay-phep: LicenceList -> GetLicenceList -> VLicLicencesEntity;
 *   gốc Licence/Index colModel (Id/LastModifierCode/LastModifyTime
 *   hidden; cột 'Thao tác' tải xuống là nút, không phải dữ liệu).
 * - chi-phi: SfxmRelList -> SelectProductAndsfxm ->
 *   RelProductAndsfxmVo; gốc ProductSfxm/Index colModel
 *   (Id/LastModifierCode/LastModifyTime hidden).
 * - PendingCount (trang chủ): GetPendingCount -> NeedDealCountVO
 *   (object đơn, lưới 1 dòng); nhãn theo summary VO, giữ nguyên
 *   chính tả expriedWzCount của backend.
 * zt formatter toggle gốc (cellvalue === '1') -> nhãn Enumzt
 * [Description] Hiệu lực/Không hiệu lực. Chỉ hiển thị: row gốc
 * không đổi nên action/filter/form/delete/payload giữ nguyên.
 */

/** Enumzt [Description] (EnumDB.cs), formatter toggle gốc Licence/ProductSfxm. */
export const ZT_LABELS: Record<string, string> = {
  '1': 'Hiệu lực',
  '0': 'Không hiệu lực',
};

/** khoa-phong; Id/OrganizeId/ParentId trong row nhưng không hiện. */
export const DEPARTMENT_COLUMNS: ChungTuColumn[] = [
  { key: 'Code', label: 'Mã' },
  { key: 'Name', label: 'Tên khoa / phòng' },
  { key: 'py', label: 'Mã tra nhanh' },
  { key: 'yjbz', label: 'Khoa kỹ thuật y tế', format: { true: 'Có', false: 'Không' } },
  { key: 'mzzybz', label: 'Cờ ngoại trú/nội trú' },
  { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
];

/** giay-phep đúng colModel Licence/Index; Id/Last* gốc hidden. */
export const LICENCE_COLUMNS: ChungTuColumn[] = [
  { key: 'belonged', label: 'Chủ thể giấy phép' },
  { key: 'objectName', label: 'Tên đối tượng' },
  { key: 'typeName', label: 'Loại giấy phép' },
  { key: 'licenceNo', label: 'Số giấy phép' },
  { key: 'qxrq', label: 'Ngày hiệu lực' },
  { key: 'sxrq', label: 'Ngày hết hiệu lực' },
  { key: 'fileUrl', label: 'Đường dẫn tệp' },
  { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
  { key: 'CreatorCode', label: 'Người tạo' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
];

/** chi-phi đúng colModel ProductSfxm/Index; Id/Last* gốc hidden. */
export const SFXM_REL_COLUMNS: ChungTuColumn[] = [
  { key: 'sfdlmc', label: 'Hạng mục lớn' },
  { key: 'sfxmmc', label: 'Tên hạng mục' },
  { key: 'productTypeName', label: 'Loại vật tư' },
  { key: 'productName', label: 'Tên vật tư' },
  { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
  { key: 'CreatorCode', label: 'Người tạo' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
];

/** PendingCount trang chủ; nhãn summary NeedDealCountVO. */
export const PENDING_COUNT_COLUMNS: ChungTuColumn[] = [
  { key: 'tjshCount', label: 'Điều chỉnh giá chờ duyệt' },
  { key: 'tjwzCount', label: 'Vật tư điều chỉnh giá' },
  { key: 'sldshCount', label: 'Phiếu lĩnh chờ duyệt' },
  { key: 'ckdshCount', label: 'Xuất kho chờ duyệt' },
  { key: 'wbrkCount', label: 'Nhập kho ngoài chờ duyệt' },
  { key: 'nbthCount', label: 'Trả hàng nội bộ chờ duyệt' },
  { key: 'rkdshCount', label: 'Nhập kho chờ duyệt' },
  { key: 'expriedWzCount', label: 'Số lượng vật tư quá hạn' },
];
