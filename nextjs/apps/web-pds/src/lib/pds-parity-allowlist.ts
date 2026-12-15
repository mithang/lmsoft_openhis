/**
 * dot-150 — allowlist endpoint parity PDS.API mà BFF web-pds được gọi.
 * Chỉ các action đã bọc từ controller gốc trong vòng này; endpoint ngoài
 * danh sách bị BFF chặn 403 (không proxy tự do vào PDS.API).
 * `write: true` = action ghi (UI phải xác nhận; backend vẫn validate gốc).
 */
export interface ParityEndpoint {
  path: string;
  write?: boolean;
}

export const PARITY_ENDPOINTS: ParityEndpoint[] = [
  // AntibioticType (phân loại kháng sinh)
  { path: '/api/AntibioticType/SelectGridList' },
  { path: '/api/AntibioticType/GetById' },
  { path: '/api/AntibioticType/GetSelectJson' },
  { path: '/api/AntibioticType/submitForm', write: true },
  { path: '/api/AntibioticType/DeleteData', write: true },
  // PharmacyWindow (quầy thuốc)
  { path: '/api/PharmacyWindow/GetWindowsInformation' },
  { path: '/api/PharmacyWindow/GetFormJson' },
  { path: '/api/PharmacyWindow/submitForm', write: true },
  { path: '/api/PharmacyWindow/PharmacyDepartmentList' },
  // MedicineStorageIOMode (phương thức xuất/nhập)
  { path: '/api/MedicineStorageIOMode/MedicineStorageIOModeList' },
  // Dictionaries (syyy / Fypz / KsFypz)
  { path: '/api/Dictionaries/GetPagintionGridJson' },
  { path: '/api/Dictionaries/GetSyyyFormJson' },
  { path: '/api/Dictionaries/SubmitSyyyForm', write: true },
  { path: '/api/Dictionaries/DeleteSyyyForm', write: true },
  { path: '/api/Dictionaries/GetFypzPagintionGridJson' },
  { path: '/api/Dictionaries/GetFypzFormJson' },
  { path: '/api/Dictionaries/SubmitFypzForm', write: true },
  { path: '/api/Dictionaries/DeleteFypzForm', write: true },
  { path: '/api/Dictionaries/GetCodeSelectJson' },
  { path: '/api/Dictionaries/GetYFYKCodeSelectJson' },
  { path: '/api/Dictionaries/GetKsFypzGridJson' },
  { path: '/api/Dictionaries/GetKsFypzFormJson' },
  { path: '/api/Dictionaries/SubmitKsFypzForm', write: true },
  { path: '/api/Dictionaries/DeleteKsFypzForm', write: true },
  { path: '/api/Dictionaries/GetKsCodeSelectJson' },
  // PharmacyDepartment (kho dược / bộ phận nhà thuốc)
  { path: '/api/PharmacyDepartment/GetGridJson' },
  { path: '/api/PharmacyDepartment/GetFormJson' },
  { path: '/api/PharmacyDepartment/submitForm', write: true },
  // HospitalizationPharmacy (phát thuốc nội trú — đọc)
  { path: '/api/HospitalizationPharmacy/DispensePatientInfoQuery' },
  { path: '/api/HospitalizationPharmacy/GetDispenseDrugDetail' },
  { path: '/api/HospitalizationPharmacy/DispenseApplySendInfoQuery' },
  { path: '/api/HospitalizationPharmacy/GetDeptApplySendList' },
  { path: '/api/HospitalizationPharmacy/GetDeptApplyReturnList' },
  { path: '/api/HospitalizationPharmacy/GetYPSelectJson' },
  { path: '/api/HospitalizationPharmacy/GetBQSelectJson' },
  { path: '/api/HospitalizationPharmacy/GetZYFYCXDBGridJson' },
  { path: '/api/HospitalizationPharmacy/GetZYFYCXDBGridJsonV2' },
  { path: '/api/HospitalizationPharmacy/GetZytybrGridJsonV2' },
  { path: '/api/HospitalizationPharmacy/GetReturnDrugDetail' },
  { path: '/api/HospitalizationPharmacy/GetReturnDrugDetailNoBatch' },
  { path: '/api/HospitalizationPharmacy/GetReturnDrugDetailV2' },
  { path: '/api/HospitalizationPharmacy/GetReturnDrugDetailNoBatchV2' },
  { path: '/api/HospitalizationPharmacy/GetZyTyApplyNo' },
  { path: '/api/HospitalizationPharmacy/GetFybdBrxxTree' },
  { path: '/api/HospitalizationPharmacy/GetFybdList' },
  { path: '/api/HospitalizationPharmacy/GetFybdComboboxList' },
  { path: '/api/HospitalizationPharmacy/GetZycfGridJson' },
  { path: '/api/HospitalizationPharmacy/GetZycfGridDetailJson' },
  // Pharmacy (lĩnh thuốc nội bộ)
  { path: '/api/Pharmacy/RequisitionFybmSele' },
  { path: '/api/Pharmacy/RequisitionSrmSele' },
  { path: '/api/Pharmacy/RequisitionGridJson' },
  { path: '/api/Pharmacy/RequisitionDetailList' },
  { path: '/api/Pharmacy/GetYpKcslAndYpdw' },
  { path: '/api/Pharmacy/SubmitRequisition', write: true },
  // SysMedicine (danh mục thuốc hệ thống)
  { path: '/api/SysMedicine/GetGridJson' },
  { path: '/api/SysMedicine/GetFormJson' },
  { path: '/api/SysMedicine/submitForm', write: true },
  { path: '/api/SysMedicine/GetPcSelectJson' },
  { path: '/api/SysMedicine/GetKssById' },
  { path: '/api/SysMedicine/GetAllYfbm' },
  { path: '/api/SysMedicine/GetEmpowermentPharmacyDepartment' },
  { path: '/api/SysMedicine/GetItemDetailsByCode' },
  { path: '/api/SysMedicine/GetUsageFloat' },
  { path: '/api/SysMedicine/GetListSelectJson' },
  { path: '/api/SysMedicine/GetSelectJson' },
  { path: '/api/SysMedicine/GetTreeSelectJson' },
  { path: '/api/SysMedicine/GetypjxListSelectJson' },
  { path: '/api/SysMedicine/GetypdwListSelectJson' },
  { path: '/api/SysMedicine/GetFloatingYPXXJson' },
  { path: '/api/SysMedicine/GetYbName' },
  { path: '/api/SysMedicine/GetFloatingYPXNHXXJson' },
  // Purchase (mua thuốc / hóa đơn)
  { path: '/api/Purchase/GetPurchaseGridJson' },
  { path: '/api/Purchase/QueryPurchasebyId' },
  { path: '/api/Purchase/QueryPurchaseDetailbyId' },
  { path: '/api/Purchase/QueryPurchaseStorebyId' },
  { path: '/api/Purchase/SubmitPurchase', write: true },
  { path: '/api/Purchase/PurchaseDelete', write: true },
  { path: '/api/Purchase/PurchaseStateUpdate', write: true },
  { path: '/api/Purchase/UpdateFph', write: true },
  { path: '/api/Purchase/GetBillStoreGridJson' },
  { path: '/api/Purchase/QueryBillStorebyId' },
  // Bill (phiếu lĩnh / chứng từ nhập-xuất)
  { path: '/api/Bill/ApplyMainInfoSearch' },
  { path: '/api/Bill/ApplyDetailSearch' },
  { path: '/api/Bill/ApplyOutStockDetailSearch' },
  { path: '/api/Bill/Abandonzt', write: true },
  { path: '/api/Bill/QueryOutOrInStorageBillDetail' },
  { path: '/api/Bill/SelectDrupreparationInfoMX' },
  // DrugStockSearch (tồn theo lô/hạn, quá hạn, chứng từ)
  { path: '/api/DrugStockSearch/DrugAndStockSearchByPage' },
  { path: '/api/DrugStockSearch/DrugAndStockSearch' },
  { path: '/api/DrugStockSearch/DrugAndStockSearchByFph' },
  { path: '/api/DrugStockSearch/StockGroupByBatchSearch' },
  { path: '/api/DrugStockSearch/StockGroupByBatchSearchByPage' },
  { path: '/api/DrugStockSearch/ExpiredDrugsQuery' },
  { path: '/api/DrugStockSearch/GetStockExpiredSearchByPage' },
  { path: '/api/DrugStockSearch/GetCrkMxAll' },
  { path: '/api/DrugStockSearch/GetCrkDjh' },
  { path: '/api/DrugStockSearch/UpdateKcxxZt', write: true },
  { path: '/api/DrugStockSearch/UpdateExpired', write: true },
];

const BY_PATH = new Map(PARITY_ENDPOINTS.map((e) => [e.path, e]));

export function findParityEndpoint(path: string): ParityEndpoint | null {
  return BY_PATH.get(path) ?? null;
}
