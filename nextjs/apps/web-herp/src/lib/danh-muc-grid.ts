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

/** dot-1636 chủ thể giấy phép đúng colModel LicenceBelonged gốc; Id hidden. */
export const LICENCE_BELONGED_COLUMNS: ChungTuColumn[] = [
  { key: 'belonged', label: 'Tên chủ thể' },
  { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
  { key: 'CreatorCode', label: 'Người tạo' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
  { key: 'LastModifierCode', label: 'Người sửa cuối' },
  { key: 'LastModifyTime', label: 'Thời gian sửa cuối' },
];

/** dot-1636 loại giấy phép đúng colModel LicenceType gốc; Id/belongedId hidden (belongedId chỉ để prefill Sửa). */
export const LICENCE_TYPE_COLUMNS: ChungTuColumn[] = [
  { key: 'typeName', label: 'Tên loại' },
  { key: 'belonged', label: 'Chủ thể' },
  { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
  { key: 'CreatorCode', label: 'Người tạo' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
  { key: 'LastModifierCode', label: 'Người sửa cuối' },
  { key: 'LastModifyTime', label: 'Thời gian sửa cuối' },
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

/**
 * dot-1570: 3 panel chi tiết còn tự suy Object.keys slice(0,8)
 * (lộ Id/OrganizeId/supplierId/unitId/productId, cắt cột sau) ->
 * cột tường minh đúng colModel/SQL gốc:
 * - WarehouseProducts (kho-hang): WarehouseProductQuery colModel
 *   (lsj/productId hidden) trên VWarehouseProductEntity; formatter
 *   kzbz 1 Bình thường/khác Kiểm soát, wzzt 1 Có thể dùng/khác
 *   Không hiệu lực, sflkc/sffy/sfgt 1 Có/khác Không.
 * - SupplierContacts (nha-cung-cap): Supplier/Form colModel
 *   (Id/OrganizeId hidden, cột Thao tác là nút) trên
 *   GysContactsEntity; zt/Creator/supplierId gốc không hiện.
 * - ProductUnits (vat-tu): SQL SelectProductUnits chọn
 *   unitId/dwmc/zhyz/productId; gốc Product/Form lưới đơn vị
 *   (unitId hidden) hiện Đơn vị + Hệ số chuyển đổi, nên dwmc/zhyz.
 *   dot-1620: panel vat-tu chuyển sang ProductUnitList (rel
 *   entity như GetProductUnitGridJson gốc: Id/unit/unitId/zhyz)
 *   để sửa/xóa được theo Id — ProductUnits distinct không có
 *   Id nên cột tên là unit thay dwmc.
 * Chỉ hiển thị: row/action/detailParam giữ nguyên.
 */
export const WAREHOUSE_PRODUCT_COLUMNS: ChungTuColumn[] = [
  { key: 'kzbz', label: 'Cờ kiểm soát', format: { '1': 'Bình thường', '0': 'Kiểm soát' } },
  { key: 'wzzt', label: 'Trạng thái vật tư', format: { '1': 'Có thể dùng', '0': 'Không hiệu lực' } },
  { key: 'wzmc', label: 'Tên' },
  { key: 'gjybdm', label: 'Mã bảo hiểm y tế quốc gia' },
  { key: 'py', label: 'Mã đầu chữ' },
  { key: 'lb', label: 'Loại' },
  { key: 'zxqds', label: 'Số lượng đặt tối thiểu' },
  { key: 'zxdwmc', label: 'Đơn vị' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'brand', label: 'Thương hiệu' },
  { key: 'sccj', label: 'Nhà sản xuất' },
  { key: 'sflkc', label: 'Có tồn kho bằng 0 không', format: { '1': 'Có', '0': 'Không' } },
  { key: 'sffy', label: 'Có tái sử dụng không', format: { '1': 'Có', '0': 'Không' } },
  { key: 'sfgt', label: 'Có theo ca không', format: { '1': 'Có', '0': 'Không' } },
];

export const SUPPLIER_CONTACT_COLUMNS: ChungTuColumn[] = [
  { key: 'contactName', label: 'Họ tên' },
  { key: 'duties', label: 'Chức vụ' },
  { key: 'phone', label: 'Điện thoại cố định' },
  { key: 'telphone', label: 'Di động' },
  { key: 'email', label: 'Email' },
];

export const PRODUCT_UNIT_COLUMNS: ChungTuColumn[] = [
  { key: 'unit', label: 'Đơn vị' },
  { key: 'zhyz', label: 'Hệ số chuyển đổi' },
];

/** dot-1605: formatter supplierType gốc Supplier/Index +
 * EnumSupplierType [Description] (0 Khác/1 Nhà sản xuất/2 Nhà
 * phân phối); giá trị lạ gốc trả '' (format map không khớp thì
 * HerpViews hiện giá trị thô — giữ để không che dữ liệu lạ). */
export const SUPPLIER_TYPE_LABELS: Record<string, string> = {
  '0': 'Khác',
  '1': 'Nhà sản xuất',
  '2': 'Nhà phân phối',
};

/** dot-1570: formatter crkbz gốc ProductCrkfs/Index (1 Xuất/0 Nhập). */
export const CRKBZ_LABELS: Record<string, string> = {
  '1': 'Xuất kho',
  '0': 'Nhập kho',
};
