import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiError, baseBffErrorStatus } from '@/lib/base-api';

/**
 * dot-3064 (pilot vòng 53): SysMedicine_GetEmpowermentPharmacyDepartment
 * 502 Connection refused trong khi GetAllYfbm 200. Chẩn đoán: cả hai
 * qua BFF -> HOSP.API 5333, nhưng GetAllYfbm đọc repo trực tiếp còn
 * Empowerment* (đọc + ghi) HTTP sang PDS.API SitePdsAPIHost
 * http://127.0.0.1:5337/ — API portal khác đang shed theo lệnh một
 * portal, không được bật lại. Sửa: HOSP.API 5333 tự truy vấn/ghi
 * xt_yp_bmypxx cross-DB (DbNames PdsDb) đúng SQL/logic PDS gốc,
 * không còn phụ thuộc 5337.
 *
 * Quyết định senior (DeleteForm ZZFAKE): khóa không tồn tại bị
 * upstream trả FAIL nghiệp vụ 40004 nhưng BFF map mọi lỗi thành
 * 502 gateway — sai ngữ nghĩa, pilot đọc như hạ tầng hỏng. Chỉ
 * action *_DeleteForm + BaseApiError code 40004 -> 400 (giữ nguyên
 * sub_msg); 404 bị loại vì 40004 còn gồm từ chối nghiệp vụ khác
 * (đang dùng/trùng) không phân biệt được chắc chắn là không-tìm-thấy.
 * Lỗi hệ thống 20000/mạng/BAD_SCHEMA/HTTP vẫn 502, action khác
 * giữ nguyên 502 (phạm vi hẹp, không đổi hợp đồng toàn BFF).
 */
describe('dot3064 empowerment 502 + DeleteForm map', () => {
  it('DeleteForm FAIL nghiệp vụ 40004 -> 400, còn lại 502', () => {
    expect(
      baseBffErrorStatus(
        'ProductUnit_DeleteForm',
        new BaseApiError('Không tìm thấy bản ghi', 40004),
      ),
    ).toBe(400);
    expect(
      baseBffErrorStatus(
        'SysMedicineUsage_DeleteForm',
        new BaseApiError('Đang được sử dụng', 40004),
      ),
    ).toBe(400);
    // Lỗi hệ thống/mạng/schema không được che thành 400.
    expect(
      baseBffErrorStatus(
        'ProductUnit_DeleteForm',
        new BaseApiError('Lỗi hệ thống', 20000),
      ),
    ).toBe(502);
    expect(
      baseBffErrorStatus(
        'ProductUnit_DeleteForm',
        new BaseApiError('Lỗi mạng', 'NETWORK'),
      ),
    ).toBe(502);
    expect(
      baseBffErrorStatus(
        'ProductUnit_DeleteForm',
        new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA'),
      ),
    ).toBe(502);
    // dot-3069 mở rộng: FAIL nghiệp vụ 40004 không sub_code -> 400
    // cho mọi action (pilot 91/100), không còn phạm vi hẹp DeleteForm.
    expect(
      baseBffErrorStatus(
        'ProductUnit_SubmitForm',
        new BaseApiError('Mã đã tồn tại', 40004),
      ),
    ).toBe(400);
    expect(baseBffErrorStatus('ProductUnit_DeleteForm', new Error('x'))).toBe(
      502,
    );
  });

  it('BFF dispatch dùng baseBffErrorStatus thay 502 cứng ở catch cuối', () => {
    const bff = readFileSync(
      join(process.cwd(), 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(bff).toContain('baseBffErrorStatus(action, e)');
  });

  it('HOSP.API không còn HTTP sang PDS 5337 cho Empowerment*', () => {
    const root = join(process.cwd(), '..', '..', '..');
    const app = readFileSync(
      join(
        root,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Application/Implementation/SystemManage/SysPharmacyDepartmentApp.cs',
      ),
      'utf8',
    );
    expect(app).not.toContain('SitePdsApiHelper.Request');
    expect(app).toContain('SelectEmpowermentYfbmByYp');
    expect(app).toContain('EmpowermentPharmacyDepartmentAndRemoveOld');

    const dmn = readFileSync(
      join(
        root,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/PharmacyDmnService.cs',
      ),
      'utf8',
    );
    expect(dmn).toContain('xt_yp_bmypxx');
    expect(dmn).toContain('DbNames.Name("PdsDb", "NewtouchHIS_PDS")');
    expect(dmn).toContain('V_C_xt_yp');

    const settings = readFileSync(
      join(
        root,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/appsettings.json',
      ),
      'utf8',
    );
    expect(settings).toContain('"ConnId": "PdsDb"');
    expect(settings).toContain('"DBName": "NewtouchHIS_PDS"');
  });
});
