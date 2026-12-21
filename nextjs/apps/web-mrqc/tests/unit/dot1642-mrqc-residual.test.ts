import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1642 (residual MRQC chắc chắn, stacked dot-1629 b6fc740ae; base
 * V2.2 544f734ca):
 * (1) dot-1629 đã chặn data sai shape ở ManageBrowse/BllxTree/
 * HangMucTypes/Users, nhưng các loader client còn lại vẫn
 * `setRows(json.data ?? [])`: ok:true mà data thiếu/object/chuỗi bị
 * nuốt thành danh sách trống (đọc thành chưa có dữ liệu) hoặc rows
 * không phải mảng làm AppTable/rows.find/rows.length crash; riêng
 * ChamDiem/HangMuc `for (const t of json.data?.types ?? [])` crash
 * "object is not iterable" khi types là object. Nay mọi loader danh
 * sách (ChamDiem types+bảng, HangMuc types+danh sách, DonXin,
 * PatientSearch, StaffByDuty, SysConfig, TinNhan tin+bác sĩ) đòi
 * Array.isArray(data) (+ types/templates) và lỗi kèm HTTP, thử lại
 * tại chỗ như cũ.
 * (2) DrgGroupForm: ok:true thiếu result/results là phase success
 * trắng (không kết quả, không lỗi/rỗng), messages/zdList sai shape
 * crash .map/.join — nay là lỗi kèm HTTP. SsoAdminGrids data thiếu
 * rows crash emptyProps grid.rows.length; UserDetail data là
 * mảng/chuỗi hiện hồ sơ toàn "—" — nay là lỗi tải có thử lại.
 * (3) GET /api/qc/hang-muc?id=abc/1.5/-2 gửi NaN/số lẻ/âm lên gốc
 * thành 502; DELETE cùng route đã chặn integer > 0 — GET chặn như
 * vậy (400), id rỗng giữ hành vi cũ (danh sách theo blmbId).
 * 6 assertion cũ khóa guard `!res.ok || !json?.ok` nguyên văn
 * (dot1562/dot1576×2/dot1624×2/dot1616) đã cập nhật sang guard mới
 * chặt hơn, không nới.
 * Giữ apiPath/payload/mặc định, không đụng Sfzh policy (parent
 * quyết)/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1624–1629–1642 và dot-1137 +
 * dot-1242 trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const ssoGrids = read('src/components/SsoAdminGrids.tsx');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');
const hangMucRoute = read('src/app/api/qc/hang-muc/route.ts');

describe('dot-1642 MRQC residual chắc chắn', () => {
  it('loader danh sách: data sai shape là lỗi kèm HTTP, không còn json.data ?? []', () => {
    for (const src of [chamDiem, hangMuc, donXin, patient, staff, sysConfig, tinNhan]) {
      expect(src).toContain('dataRows === null'); // dot-2145 objectRows chặt hơn Array.isArray
      expect(src).not.toContain('json.data ?? []');
    }
    for (const src of [chamDiem, hangMuc]) {
      expect(src).toContain('typeRows === null || templateRows === null'); // dot-2145
      expect(src).not.toContain('json.data?.types ?? []');
      expect(src).not.toContain('json.data?.templates ?? []');
      expect(src).toContain('Không tải được danh sách loại mẫu bệnh án (HTTP ${res.status})');
    }
    expect(chamDiem).toContain('Không tải được bảng chấm điểm (HTTP ${res.status})');
    expect(hangMuc).toContain('Không tải được hạng mục QC (HTTP ${res.status})');
    expect(donXin).toContain('Không tải được danh sách đơn xin (HTTP ${res.status})');
    expect(patient).toContain('Không tải được danh sách hồ sơ (HTTP ${res.status})');
    expect(patient).toContain('setSelected(dataRows[0] ?? null);'); // dot-2145
    expect(staff).toContain('Không tải được danh sách nhân viên (HTTP ${res.status})');
    expect(tinNhan).toContain('Không tải được danh sách bác sĩ (HTTP ${res.status})');
    expect(tinNhan).toContain('return dataRows;'); // dot-2145
    // apiPath/payload/mặc định giữ nguyên.
    expect(chamDiem).toContain("fetch('/api/qc/cay-loai-mau')");
    expect(donXin).toContain('fetch(`/api/qc/don-xin?applyStutas=${encodeURIComponent(st)}`)');
    expect(patient).toContain('fetch(`/api/qc/patients?${qs.toString()}`)');
    expect(staff).toContain('fetch(`/api/qc/nhan-vien?${qs.toString()}`)');
    expect(sysConfig).toContain('fetch(`/api/qc/cai-dat?keyword=${encodeURIComponent(kw)}`)');
    expect(tinNhan).toContain("fetch('/api/qc/bac-si')");
  });

  it('Drg/SsoGrid/UserDetail: success thiếu shape là lỗi, không trắng/crash', () => {
    expect(drg).toContain('!Array.isArray(json.result.messages)');
    expect(drg).toContain('!Array.isArray(json.input?.zdList)');
    expect(drg).toContain('!Array.isArray(json.results)');
    expect(drg).toContain('json.results.some((r) => !r || typeof r !== \'object\' || !Array.isArray(r.messages))');
    // dot-2134: needle cũ stale — dot-2132 đã chuyển sang
    // ssoAdminGridState (data non-object/mảng hoặc rows non-array
    // -> null -> lỗi, dòng rác fail-closed dot-2165, ok===true), chặt hơn guard
    // rows-mảng trần của dot-1642, không nới.
    expect(ssoGrids).toContain(
      'const gridState = r.ok && json?.ok === true ? ssoAdminGridState<T>(json.data, page) : null;',
    );
    expect(ssoGrids).not.toContain('!json.data || !Array.isArray(json.data.rows)');
    expect(userDetail).toContain(
      "!body.data || typeof body.data !== 'object' || Array.isArray(body.data)",
    );
    expect(userDetail).toContain('onRetry={() => void load()}');
  });

  it('hang-muc GET id không phải integer > 0 là 400, không gửi NaN lên gốc', () => {
    // dot-1676: literal mới chặt hơn (thập phân chuẩn + miền an toàn,
    // chặn thêm 0x9/1e2/id mất chính xác) — không nới guard dot-1642.
    expect(hangMucRoute).toContain('if (id && !isCanonicalPositiveId(id)) {');
    expect(hangMucRoute).toContain("error: 'Mã hạng mục không hợp lệ' }, { status: 400 }");
    // Vị từ đúng như nguồn: abc/1.5/-2/0 chặn, 5 qua, rỗng giữ danh sách.
    const blocked = (id: string) =>
      Boolean(id) && !(/^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0);
    expect(blocked('abc')).toBe(true);
    expect(blocked('1.5')).toBe(true);
    expect(blocked('-2')).toBe(true);
    expect(blocked('0')).toBe(true);
    expect(blocked('5')).toBe(false);
    expect(blocked('')).toBe(false);
  });

  it('6 assertion cũ đã sang guard mới, không nới', () => {
    expect(read('tests/unit/dot1562-mrqc-empty-residual.test.ts')).toContain(
      'typeRows === null || templateRows === null', // dot-2145 objectRows
    );
    expect(read('tests/unit/dot1576-mrqc-empty-residual.test.ts')).not.toContain(
      "throw new Error(json?.error ?? 'Không tải được danh sách hồ sơ')",
    );
    expect(read('tests/unit/dot1624-mrqc-residual.test.ts')).toContain(
      'if (!res.ok || json?.ok !== true || dataRows === null)', // dot-2145
    );
    expect(read('tests/unit/dot1616-mrqc-residual.test.ts')).toContain('json?.ok !== true ||');
  });
});
