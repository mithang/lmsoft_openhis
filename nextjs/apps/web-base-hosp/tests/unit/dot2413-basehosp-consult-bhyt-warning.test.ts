import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  catalogEmptyWarning,
  xnhFromRows,
  ybMedicinesFromRows,
  ybNamesFromRows,
} from '@/app/du-lieu-co-ban/thuoc/medicine-bhyt';

/**
 * dot-2413 (fix16b, residual verify389 webcheck):
 * (1) Staff_GetConsultInfo 502: bảng phòng khám xt_zs (SysConsultEntity)
 *     / liên kết Sys_StaffConsult vắng trong demo DB -> SqlException 208
 *     (Invalid object name) không được bắt ở HOSP.API, ApiControllerBase
 *     sanitize thành "Không kết nối được cơ sở dữ liệu" + BFF 502, panel
 *     Phòng khám hiện lỗi kết nối giả. Đối chiếu Web MVC gốc
 *     StaffController.GetConsultInfo {staffId, ksCode} -> Node
 *     id=value=zsCode, text=zsmc, checkstate=Count Sys_StaffConsult;
 *     nhân viên sai/OrganizeId rỗng -> [] (giữ nguyên). Bảng vắng phải
 *     Fail tường minh nêu tên bảng, KHÔNG trả [] rỗng giả (lưu từ trạng
 *     thái rỗng sẽ xóa liên kết thật), KHÔNG nuốt lỗi DB khác.
 * (2) BHYT/XNH rỗng giả/im lặng: SysMedicineRepo.GetYbMedicineList
 *     (Cqyb_ybItemCode) / GetYbXNHMedicineList (Gaxnh_S30) catch -> null
 *     khi bảng vắng (NullNote đã hiện), nhưng live trả [] (bảng có mà
 *     chưa nạp dòng cho cơ sở / từ khóa không khớp) thì UI chỉ hiện
 *     "0 dòng" (BHYT) hoặc im lặng (XNH). Kết quả rỗng phải kèm cảnh
 *     báo thật: danh mục có thể chưa được nạp, không fake dữ liệu.
 */

describe('dot2413 BHYT/XNH cảnh báo kết quả rỗng', () => {
  it('[] thật (không phải nullResult) -> cảnh báo chưa nạp/không khớp', () => {
    const yb = catalogEmptyWarning(ybMedicinesFromRows([]), 'danh mục thuốc BHYT');
    expect(yb).toContain('danh mục thuốc BHYT');
    expect(yb).toContain('chưa được nạp');
    expect(yb).toContain('không khớp');
    const xnh = catalogEmptyWarning(xnhFromRows([]), 'danh mục BHYT nông thôn mới');
    expect(xnh).toContain('danh mục BHYT nông thôn mới');
    expect(xnh).toContain('chưa được nạp');
    const names = catalogEmptyWarning(ybNamesFromRows([]), 'danh mục tên hạng mục BHYT');
    expect(names).toContain('chưa được nạp');
  });

  it('chưa tra / nullResult (bảng vắng, NullNote riêng) / có dòng -> không cảnh báo rỗng', () => {
    expect(catalogEmptyWarning(null, 'danh mục thuốc BHYT')).toBeNull();
    expect(catalogEmptyWarning(ybMedicinesFromRows(null), 'danh mục thuốc BHYT')).toBeNull();
    expect(
      catalogEmptyWarning(
        ybMedicinesFromRows([{ ypmc: 'Paracetamol', ybdm: 'YB01' }]),
        'danh mục thuốc BHYT',
      ),
    ).toBeNull();
  });

  it('panel gắn cảnh báo rỗng cho cả 3 mục + XNH hiện số dòng như BHYT', () => {
    const client = readFileSync(
      join(process.cwd(), 'src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx'),
      'utf8',
    );
    expect(client).toContain('catalogEmptyWarning');
    expect(client).toContain("catalogEmptyWarning(yb, 'danh mục thuốc BHYT')");
    expect(client).toContain("catalogEmptyWarning(xnh, 'danh mục BHYT nông thôn mới')");
    expect(client).toContain("catalogEmptyWarning(names, 'danh mục tên hạng mục BHYT')");
    // XNH không còn im lặng khi rỗng: có dòng đếm như mục thuốc
    // BHYT (dot-2870: nhãn bền vững pagedCountStateLabel).
    expect(client).toContain('data-testid="medicine-bhyt-xnh-count"');
    expect(client).toContain('total: xnh && !xnh.nullResult ? xnh.rows.length : null,');
  });
});

describe('dot2413 Staff_GetConsultInfo bảng vắng không còn 502 generic', () => {
  const api = readFileSync(
    join(
      process.cwd(),
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.UserStaff.cs',
    ),
    'utf8',
  );

  it('bắt đúng SqlException 208 (Invalid object name) ở consult, Fail nêu tên bảng', () => {
    expect(api).toContain('Staff_GetConsultInfo');
    expect(api).toContain('208');
    expect(api).toContain('xt_zs');
    expect(api).toContain('Sys_StaffConsult');
    expect(api).toContain('chưa có trong cơ sở dữ liệu');
    expect(api).toContain('không phải danh sách phòng khám rỗng');
  });

  it('không nuốt lỗi khác thành rỗng giả: chỉ 208 mới Fail tường minh, còn lại ném tiếp', () => {
    expect(api).toContain('IsMissingTableError');
    expect(api).toMatch(/if \(!IsMissingTableError\(ex\)\) throw;/);
    // Nhân viên sai/OrganizeId rỗng vẫn [] như Web MVC gốc.
    expect(api).toContain('return new List<object>();');
  });
});
