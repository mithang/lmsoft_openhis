import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellArg } from '@/lib/text-normalize';

/**
 * dot-1926 CIS residual (stacked dot-1921 9d8ea7ff1, base V2.2
 * 544f734ca): verify dot-1921 PASS tĩnh (allowlist 67 cột) xuất hiện
 * trước commit, không fix-forward bắt buộc; residual của verify là
 * cột trạng thái/cờ/giới tính cần bằng chứng từng VO. Phân xử bằng
 * VO gốc tại base: shzt/qyzt/cfzt string ElectronicPrescriptionVO
 * (workspace don-thuoc-dien-tu GetGridJson), ywbz/ywlx string
 * QueueInfo (hang-doi GetQueue; ywlx int? MsgNoticeVO Center cũng
 * vô hướng), sqzt int? ClinicApplyInfoVO (hoi-chan
 * GetClinicApplyGridJson; cis-write sqzt số 1-4, boolean bị loại
 * dot-1652), sex string InpWardPatTreeVO (wardRow GetWardTree/
 * GetPatTree; BFF sex nullableStr cis-api, sexLabel boolean ->
 * '—'). Quét toàn repo base: không VO nào khai boolean/mảng cho 7
 * tên này, nên boolean/mảng/object ở đây là sai kiểu chắc chắn ->
 * null '—' thay Có/Không/JSON thô; chuỗi/số thật kể cả 0 giữ nguyên.
 * Cấm blanket: xb/zt/Gender KHÔNG thêm vì có VO boolean thật trùng
 * tên (SysDepartmentBindingVO bool xb Sett, SurgeryEntity bool zt,
 * SysStaffEntity bool? Gender) — khớp theo tên toàn cục không chắc
 * chắn; bdsfxm/Paras/Tools/Paralist/HeadIcon + cột lạ giữ nguyên.
 * DRG scalar/zdList/messages, LisPacs yjbz, KcApply, sett-query/
 * F-API-01, menu numeric không chạm; giữ widen outpRegTotalFee
 * dot-1795, userCellText dot-1900, ghrq dot-1907, allowlist 67 cột
 * dot-1913/1921 (nay 74).
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Hành vi dot-1921 với 7 cột này: non-string truyền thẳng thô.
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : v;

const NEW_SCALAR_COLS = [
  'shzt', 'qyzt', 'cfzt', 'ywbz', 'ywlx', 'sqzt', 'sex',
];

describe('dot-1926 CisWorkspace trạng thái/cờ/giới tính theo VO gốc', () => {
  it('7 cột VO string/int: boolean/mảng/object sai kiểu -> null, cũ thô', () => {
    for (const col of NEW_SCALAR_COLS) {
      for (const bad of [true, false, ['0'], { x: 1 }, null, undefined]) {
        expect(workspaceCellArg(bad, col), `${col}:${String(bad)}`).toBeNull();
      }
      // Discriminating: dot-1921 truyền thẳng cho formatCellValue
      // (boolean -> Có/Không, mảng/object -> JSON thô).
      expect(oldArg(true)).toBe(true);
      expect(oldArg(['0'])).toEqual(['0']);
    }
    expect(workspaceCellArg(true, ' Sex ')).toBeNull();
    expect(workspaceCellArg(false, 'SQZT')).toBeNull();
  });

  it('giá trị thật fixture/VO giữ nguyên: chuỗi trạng thái, số kể cả 0', () => {
    expect(workspaceCellArg('0', 'shzt')).toBe('0');
    expect(workspaceCellArg('Chưa sử dụng', 'qyzt')).toBe('Chưa sử dụng');
    expect(workspaceCellArg(' 0 ', 'cfzt')).toBe('0');
    expect(workspaceCellArg('   ', 'cfzt')).toBeNull();
    expect(workspaceCellArg('0', 'ywbz')).toBe('0');
    expect(workspaceCellArg('1', 'ywlx')).toBe('1');
    expect(workspaceCellArg(1, 'ywlx')).toBe(1);
    expect(workspaceCellArg(0, 'sqzt')).toBe(0);
    expect(workspaceCellArg(2, 'sqzt')).toBe(2);
    expect(workspaceCellArg('Nam', 'sex')).toBe('Nam');
    expect(workspaceCellArg(1, 'sex')).toBe(1);
    // Cột dot-1913/1921 cũ vẫn chuẩn hoá (không nới khóa cũ).
    expect(workspaceCellArg(true, 'birth')).toBeNull();
    expect(workspaceCellArg(true, 'BedNo')).toBeNull();
    expect(workspaceCellArg('BN A', 'xm')).toBe('BN A');
  });

  it('xb/zt/Gender boolean trùng tên + boolean/mảng thật + cột lạ giữ nguyên', () => {
    // VO boolean thật trùng tên nên không phân xử theo tên toàn cục.
    expect(workspaceCellArg(true, 'xb')).toBe(true);
    expect(workspaceCellArg(false, 'xb')).toBe(false);
    expect(workspaceCellArg(true, 'zt')).toBe(true);
    expect(workspaceCellArg('1', 'zt')).toBe('1');
    expect(workspaceCellArg(true, 'Gender')).toBe(true);
    expect(workspaceCellArg(false, 'bdsfxm')).toBe(false);
    expect(workspaceCellArg([{ p: 'zyh' }], 'Paralist')).toEqual([{ p: 'zyh' }]);
    expect(workspaceCellArg({ a: 1 }, 'Paras')).toEqual({ a: 1 });
    expect(workspaceCellArg(null, 'Tools')).toBeNull();
    expect(workspaceCellArg(null, 'HeadIcon')).toBeNull();
    expect(workspaceCellArg(true, 'cotLa')).toBe(true);
    expect(workspaceCellArg(['a'], 'cotLa')).toEqual(['a']);
  });

  it('source-lock: fixture + schema/tiền lệ + boolean chủ đích không đổi', () => {
    const fixture = readFileSync(
      join(process.cwd(), 'tests/unit/dot1336-cis-strip-cols.test.ts'),
      'utf8',
    );
    expect(fixture).toContain("shzt: '0', qyzt: '0', cfzt: '0'");
    expect(fixture).toContain("ywbz: '0', ywlx: '1'");
    expect(fixture).toContain('sqzt: 0');
    expect(fixture).toContain("sex: 'Nam'");
    expect(fixture).toContain('Gender: true');
    expect(src('lib/cis-api.ts')).toContain('sex: nullableStr,');
    expect(src('lib/cis-write.ts')).toContain(
      "{ name: 'sqzt', label: 'Trạng thái', type: 'number'",
    );
    expect(src('components/InpatientInfoSearch.tsx')).toContain(
      'export function sexLabel(sex: string | number | null | undefined): string {',
    );
    const ws = src('components/CisWorkspace.tsx');
    expect(ws).toContain('workspaceCellText(r[c], c) ?? formatCellValue(workspaceCellArg(r[c], c, slug), c)'); // dot-2058
    expect(src('components/LisPacsBrowser.tsx')).toContain(
      "key: 'yjbz', header: 'Có yêu cầu'",
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      "if (typeof value === 'boolean') return value ? 'Có' : 'Không';",
    );
    expect(src('components/OutpRegSearch.tsx')).toContain(
      'ghrq: normalizeYplxCode(r.ghrq) || null',
    );
    expect(src('lib/outp-reg.ts')).toContain('ghf?: unknown;');
    expect(src('app/nguoi-dung/UsersClient.tsx')).toContain('userCellText');
  });
});
