import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parityEnvelope, sanitizeParityParams, USER_YFBM_LIST_ENDPOINT } from '@/lib/pds-parity';
import { findParityEndpoint } from '@/lib/pds-parity-allowlist';
import { toSelectOptions, YFBM_OPTIONS, YFBM_OPTIONS_ENDPOINT } from '@/lib/yfbm-options';

/**
 * dot-1487: yfbmCode động theo phiên, bỏ hardcode kho demo 00000018–21.
 * Gốc: LoginController.OprBeforeSave (Is_UserYfbmRelated=true) đặt
 * CurrentYfbm = FirstOrDefault(GetYfbmCodeListByUserId); SetUserPharmacy
 * chỉ cho chuyển trong danh sách kho của user. Endpoint dùng lại đã
 * allowlist dot-151 PharmacyDrugStorage/PharmacyDepartmentList
 * (GetUserPharmacyDepartmentList: Sys_UserYfbm + xt_yfbm zt=1, đúng org).
 * BFF chèn userId từ session, client không tự khai được. Kho hiện tại
 * mặc định phần tử đầu; kho đích/nhận/xuất không mặc định (phải chọn).
 * Payload yfbmCode giữ nguyên tên/định dạng chuỗi mã kho backend trả.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../..', rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe('dot-1487 yfbmCode dynamic', () => {
  it('endpoint catalog đã allowlist (đọc, không write) và khớp BFF inject', () => {
    expect(YFBM_OPTIONS_ENDPOINT).toBe('/api/PharmacyDrugStorage/PharmacyDepartmentList');
    expect(USER_YFBM_LIST_ENDPOINT).toBe(YFBM_OPTIONS_ENDPOINT);
    expect(findParityEndpoint(YFBM_OPTIONS_ENDPOINT)).toEqual({ path: YFBM_OPTIONS_ENDPOINT });
    expect(YFBM_OPTIONS).toEqual({
      optionsEndpoint: YFBM_OPTIONS_ENDPOINT,
      idField: 'yfbmCode',
      textField: 'yfbmmc',
    });
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(api).toContain('GetUserPharmacyDepartmentList(req.OrganizeId, userId)');
    const svc = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/SystemManage/SysUserExDmnService.cs');
    expect(svc).toContain('Sys_UserYfbm');
    expect(svc).toContain("C.zt = '1'");
  });

  it('gốc: CurrentYfbm = phần tử đầu danh sách kho của user', () => {
    const login = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Web/Controllers/LoginController.cs');
    expect(login).toContain('GetYfbmCodeListByUserId(opr.UserId, opr.OrganizeId)');
    expect(login).toContain('var curYfbmCode = opr.yfbmCodeList.FirstOrDefault();');
    expect(login).toContain('Constants.SetCurrentYfbm(opr.UserId');
  });

  it('BFF: client không lái userId; chỉ endpoint danh sách kho nhận userId session', () => {
    expect(sanitizeParityParams({ userId: 'hacker', entity: { UserId: 'x', ypCode: 'A' } })).toEqual({
      entity: { ypCode: 'A' },
    });
    const op = { organizeId: 'org-1', userCode: '000000', userId: 'user-1' };
    expect(parityEnvelope(op, { userId: 'hacker' }, USER_YFBM_LIST_ENDPOINT).userId).toBe('user-1');
    expect(parityEnvelope(op, {}, '/api/PharmacyDrugStorage/UpdateFph')).not.toHaveProperty('userId');
    expect(parityEnvelope(op, { yfbmCode: 'KHO-A' }).yfbmCode).toBe('KHO-A');
  });

  it('toSelectOptions: bỏ mã rỗng/trùng, giữ thứ tự backend, nhãn thiếu dùng mã', () => {
    expect(
      toSelectOptions(
        [
          { yfbmCode: 'KHO-A', yfbmmc: 'Kho A' },
          { yfbmCode: 'KHO-A', yfbmmc: 'Trùng' },
          { yfbmCode: '', yfbmmc: 'Rỗng' },
          { yfbmCode: null, yfbmmc: 'Null' },
          { yfbmCode: 'KHO-B', yfbmmc: null },
        ],
        'yfbmCode',
        'yfbmmc',
      ),
    ).toEqual([
      { value: 'KHO-A', label: 'Kho A' },
      { value: 'KHO-B', label: 'KHO-B' },
    ]);
    expect(toSelectOptions(null, 'yfbmCode', 'yfbmmc')).toEqual([]);
    expect(toSelectOptions({ rows: [] }, 'yfbmCode', 'yfbmmc')).toEqual([]);
  });

  it('không còn hardcode kho demo trong src (trừ comment lịch sử probe)', () => {
    const files = walk(join(process.cwd(), 'src')).filter((f) => /\.(ts|tsx)$/.test(f));
    const offenders: string[] = [];
    for (const f of files) {
      for (const line of readFileSync(f, 'utf8').split('\n')) {
        if (/0000001[89]|0000002[01]/.test(line) && !line.trim().startsWith('*')) {
          offenders.push(`${f}: ${line.trim()}`);
        }
      }
    }
    expect(offenders).toEqual([]);
    expect(readApp('src/lib/pds-api.ts')).not.toContain('PHARMACIES');
  });

  it('43 field/filter kho dùng YFBM_OPTIONS; đích/xuất/nhận không defaultFirst', () => {
    const pages = walk(join(process.cwd(), 'src/app')).filter((f) => f.endsWith('page.tsx'));
    const all = pages.map((f) => readFileSync(f, 'utf8')).join('\n');
    // dot-1588: bỏ filter yfbmCode chết ở panel danh sách kiem-ke
    // (SelectInventoryInfoList không đọc yfbmCode, kho = CurrentYfbm
    // server; thay bằng pdId động defaultFirst như ddlRQ gốc).
    // Số thực trên stacked chain trước dot-1588 là 45 YFBM/42
    // defaultFirst (test cũ 44/41 đã stale +1/+1); sau khi bỏ 1 filter
    // kho và thêm pdId defaultFirst: 44/42.
    // dot-1603: xuat-kho thêm yfbmCode kho hiện tại defaultFirst (+1/+1)
    // và rkbm đích bỏ defaultFirst (-0/-1); bao-cao + duoc-khoa bỏ
    // filter yfbmCode chết của SelectStockTotal (-2/-2): 43/40.
    // dot-1622: rkbm xuat-kho (filter + field) sang lower-list (-2/-0): 41/40.
    // dot-1630: chuyen-kho thêm filter fybm nhà thuốc phát (+1/-0): 42/40.
    expect(all.match(/\.\.\.YFBM_OPTIONS/g)).toHaveLength(42);
    expect(all.match(/defaultFirstOption: true/g)).toHaveLength(40);
    for (const seg of [
      "{ name: 'yfbmCode', label: 'Kho đích', type: 'select', required: true, ...YFBM_OPTIONS }",
      "{ name: 'fybmCode', label: 'Khoa phát thuốc', type: 'select', required: true, ...YFBM_OPTIONS }", // dot-1740: nhãn gốc RequisitionForm
      "{ name: 'rkbm', label: 'Nhà thuốc đích', type: 'select', required: true, optionsEndpoint: '/api/DrugStorage/GetTheLowerYfbmCodeList'",
      "{ name: 'slbmCode', label: 'Khoa lĩnh', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true }", // dot-1740
    ]) {
      expect(all).toContain(seg);
    }
  });

  it('panel nạp options động, mặc định phần tử đầu, rỗng thì báo chưa gán kho', () => {
    for (const rel of ['src/components/ParityPanel.tsx', 'src/components/StockActionPanel.tsx']) {
      const t = readApp(rel);
      expect(t, rel).toContain('fetchParityOptions(');
      expect(t, rel).toContain('defaultFirstOption');
      expect(t, rel).toContain('Chưa có kho được gán');
    }
    const stock = readApp('src/app/api/pds/stock/route.ts');
    expect(stock).toContain('USER_YFBM_LIST_ENDPOINT');
    expect(stock).toContain('Tài khoản chưa được gán kho/nhà thuốc nào');
    expect(stock).not.toContain("default('00000018')");
  });
});
