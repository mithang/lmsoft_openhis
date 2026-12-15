import { describe, expect, it } from 'vitest';
import { findParityEndpoint, PARITY_ENDPOINTS } from '@/lib/pds-parity-allowlist';

describe('dot-151 lõi kho PDS parity', () => {
  it('allowlist chứa endpoint lõi kho đọc/ghi đúng cờ write', () => {
    expect(findParityEndpoint('/api/DrugStorage/SaveInStorageInfo')?.write).toBe(true);
    expect(findParityEndpoint('/api/DrugStorage/SaveOutStorageInfo')?.write).toBe(true);
    expect(findParityEndpoint('/api/DrugStorage/SubmitRequuest')?.write).toBe(true);
    expect(findParityEndpoint('/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList')?.write).toBeUndefined();
    expect(findParityEndpoint('/api/PharmacyDrugStorage/StartInventory')?.write).toBe(true);
    expect(findParityEndpoint('/api/PharmacyDrugStorage/SelectStockTotal')?.write).toBeUndefined();
    expect(findParityEndpoint('/api/OutOrInStored/SubmitReturnInwardToGys')?.write).toBe(true);
    expect(findParityEndpoint('/api/OutOrInStored/RequestInfo')?.write).toBeUndefined();
    expect(findParityEndpoint('/api/Bill/SubmitApplyOutStock')?.write).toBe(true);
    expect(findParityEndpoint('/api/HospitalizationPharmacy/DispensingDrugs')?.write).toBe(true);
    expect(findParityEndpoint('/api/HospitalizationPharmacy/ExecuteReturnDrugV2')?.write).toBe(true);
    expect(findParityEndpoint('/api/ReportManage/GetDrugDeliveryList')?.write).toBeUndefined();
  });

  it('tổng endpoint parity dot-150 + dot-151, không trùng path', () => {
    expect(PARITY_ENDPOINTS.length).toBe(194);
    const paths = PARITY_ENDPOINTS.map((e) => e.path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
