import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellArg } from '@/lib/text-normalize';

/**
 * dot-1921 CIS residual (stacked dot-1913 4c56d1856, base V2.2
 * 544f734ca): verify dot-1913 chưa xuất hiện khi mở vòng/trước
 * commit nên không fix-forward bắt buộc; verify dot-1907 PASS.
 * Mở rộng allowlist workspaceCellArg từng cột còn lại của fixture
 * VO dot-1336 (expectedCols 12 workspace CisWorkspace): mã/tên
 * Id/cfId/gh/zjlx/Name/py/DepartmentCode/zc/ghks/kdks/ywlsh/
 * brxz/brly/ks/ysgh/bqCode/bqmc/BedNo/RptName/RptSource/
 * CreatorCode/DietType/DietGroup/hljb, tên hlysname/brfoodname/
 * pfqkname/gdhlname, tuổi nl, giờ sj — fixture đều chuỗi/số/null;
 * corroborate schema BFF nullableStr/optStr (Id/zjlx/brxz/ks/
 * bqCode), nhãn gh 'Mã nhân viên'/cfId 'Mã đơn thuốc'/py 'Mã vần'/
 * bqmc 'Tên khu bệnh'/sj giờ (cis-write sj:8); LastModifierCode
 * cùng cặp cột hiển thị CreatorCode (cis-sensitive). Boolean/
 * mảng/object ở các cột này là sai kiểu chắc chắn -> null '—'
 * thay Có/Không/JSON thô. Cấm blanket: cột boolean/mảng thật
 * Gender/bdsfxm/Paras/Tools/Paralist/HeadIcon, giới tính/trạng
 * thái/cờ sex/xb/zt/shzt/qyzt/cfzt/sqzt/ywbz/ywlx và cột lạ giữ
 * nguyên. DRG scalar/zdList/messages, LisPacs yjbz boolean,
 * KcApply, sett-query/F-API-01, menu numeric không chạm; giữ
 * widen outpRegTotalFee dot-1795, userCellText dot-1900, ghrq
 * dot-1907, workspaceCellArg dot-1913.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Hành vi dot-1913 với cột mới: non-string truyền thẳng thô.
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : v;

const NEW_SCALAR_COLS = [
  'Id', 'cfId', 'gh', 'zjlx', 'Name', 'py', 'DepartmentCode', 'zc',
  'ghks', 'kdks', 'ywlsh', 'brxz', 'brly', 'ks', 'ysgh', 'nl',
  'bqCode', 'bqmc', 'BedNo', 'RptName', 'RptSource', 'CreatorCode',
  'LastModifierCode', 'DietType', 'DietGroup', 'hljb', 'hlysname',
  'brfoodname', 'pfqkname', 'gdhlname', 'sj',
];

describe('dot-1921 CisWorkspace allowlist mở rộng fixture dot-1336', () => {
  it('cột mã/tên/tuổi/giờ mới: boolean/mảng/object sai kiểu -> null, cũ thô', () => {
    for (const col of NEW_SCALAR_COLS) {
      for (const bad of [true, false, ['x'], { x: 1 }, null, undefined]) {
        expect(workspaceCellArg(bad, col), `${col}:${String(bad)}`).toBeNull();
      }
      // Discriminating: dot-1913 truyền thẳng cho formatCellValue
      // (boolean -> Có/Không, mảng/object -> JSON thô).
      expect(oldArg(true)).toBe(true);
      expect(oldArg(['x'])).toEqual(['x']);
    }
    expect(workspaceCellArg(true, ' BedNo ')).toBeNull();
    expect(workspaceCellArg(false, 'NAME')).toBeNull();
  });

  it('giá trị thật fixture giữ nguyên: mã/tên đệm trim, số kể cả 0', () => {
    expect(workspaceCellArg('1', 'Id')).toBe('1');
    expect(workspaceCellArg(0, 'Id')).toBe(0);
    expect(workspaceCellArg('bs01', 'gh')).toBe('bs01');
    expect(workspaceCellArg(' BS A ', 'Name')).toBe('BS A');
    expect(workspaceCellArg('   ', 'Name')).toBeNull();
    expect(workspaceCellArg('K01', 'DepartmentCode')).toBe('K01');
    expect(workspaceCellArg('G01', 'BedNo')).toBe('G01');
    expect(workspaceCellArg('30', 'nl')).toBe('30');
    expect(workspaceCellArg(0, 'nl')).toBe(0);
    expect(workspaceCellArg(8, 'sj')).toBe(8);
    expect(workspaceCellArg(0, 'sj')).toBe(0);
    expect(workspaceCellArg('admin', 'CreatorCode')).toBe('admin');
    // Cột dot-1913 cũ vẫn chuẩn hoá (không nới khóa cũ).
    expect(workspaceCellArg(true, 'birth')).toBeNull();
    expect(workspaceCellArg('BN A', 'xm')).toBe('BN A');
  });

  it('boolean/mảng thật + trạng thái/cờ/giới tính + cột lạ giữ nguyên', () => {
    expect(workspaceCellArg(true, 'Gender')).toBe(true);
    expect(workspaceCellArg(false, 'bdsfxm')).toBe(false);
    expect(workspaceCellArg([{ p: 'zyh' }], 'Paralist')).toEqual([{ p: 'zyh' }]);
    expect(workspaceCellArg({ a: 1 }, 'Paras')).toEqual({ a: 1 });
    expect(workspaceCellArg(null, 'Tools')).toBeNull();
    expect(workspaceCellArg(null, 'HeadIcon')).toBeNull();
    // dot-1926 đã phân xử shzt/qyzt/cfzt/sqzt/ywbz/ywlx/sex bằng VO
    // gốc string/int (test dot1926); xb/zt có VO boolean trùng tên
    // nên vẫn giữ nguyên, không nới khóa này.
    for (const col of ['xb', 'zt']) {
      expect(workspaceCellArg(true, col), col).toBe(true);
      expect(workspaceCellArg('0', col), col).toBe('0');
    }
    expect(workspaceCellArg(true, 'cotLa')).toBe(true);
    expect(workspaceCellArg(['a'], 'cotLa')).toEqual(['a']);
  });

  it('source-lock: fixture bằng chứng + tiền lệ/boolean chủ đích không đổi', () => {
    const fixture = readFileSync(
      join(process.cwd(), 'tests/unit/dot1336-cis-strip-cols.test.ts'),
      'utf8',
    );
    expect(fixture).toContain("gh: 'bs01', zjlx: '1'");
    expect(fixture).toContain("bqCode: 'BQ1', bqmc: 'Khu A'");
    expect(fixture).toContain("rq: '2026-12-20', sj: 8");
    expect(fixture).toContain('Gender: true');
    expect(fixture).toContain('bdsfxm: false');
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
