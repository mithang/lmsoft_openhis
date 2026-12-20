import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellArg } from '@/lib/text-normalize';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';

/**
 * dot-1931 CIS residual (stacked dot-1926 3fff53952, base V2.2
 * 544f734ca): verify dot-1926 PASS tĩnh xuất hiện trước commit,
 * không fix-forward bắt buộc, residual của verify là xb/zt/Gender
 * khớp theo workspace/VO (chữ ký slug) — vòng này xử lý đúng mục
 * đó; verify dot-1921 PASS.
 * xb/zt phân xử theo slug workspace + VO gốc thay tên toàn cục:
 * xb string QueueInfo (hang-doi GetQueue), ClinicApplyInfoVO
 * (hoi-chan/lich-hen-phong-kham GetClinicApplyGridJson),
 * OperatPatVO (chi-dinh-phau-thuat GetOperationPatSearchList),
 * OutpatientDetailVO (tra-cuu-ngoai-tru
 * GetOutpatientDetailGridJson) — đều trong slice-10 hiển thị;
 * OutpatientNursequeryVO (dieu-duong-ngoai-tru skintesfrom) xb
 * string ngoài slice-10. zt string QueueInfo/ClinicApplyInfoVO,
 * SysStaffEntity (he-thong GetStaffListByOrg),
 * InPatientPatientSearchVO (benh-an-goc/nhap-vien
 * GetInPatSearchPaginationList), ReportConfigVO (bao-cao
 * ReportList), InpatientDietBaseEntity (tu-van-dinh-duong
 * GetGridList), InpatientVitalSignsEntity base Dto (sinh-hieu
 * GetPaginationList) — zt ngoài slice-10 hiện tại. Boolean/mảng/
 * object ở đúng slug+cột này là sai kiểu chắc chắn -> null '—'
 * thay Có/Không/JSON thô; chuỗi/số thật kể cả 0 giữ nguyên.
 * Cấm blanket: thiếu slug/slug lạ/slug khác giữ nguyên (bool xb
 * SysDepartmentBindingVO Sett, bool zt SurgeryEntity ngoài map);
 * Gender không slug nào (he-thong SysStaffEntity bool? Gender
 * boolean thật); bdsfxm/Paras/Tools/Paralist/HeadIcon + cột lạ
 * giữ nguyên. DRG scalar/zdList/messages, LisPacs yjbz, KcApply,
 * sett-query/F-API-01, menu numeric không chạm; giữ widen
 * outpRegTotalFee dot-1795, userCellText dot-1900, ghrq dot-1907,
 * allowlist 74 cột dot-1913/1921/1926.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Hành vi dot-1926: xb/zt non-string truyền thẳng thô mọi slug.
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : v;

const XB_SLUGS = [
  'hang-doi',
  'hoi-chan',
  'lich-hen-phong-kham',
  'chi-dinh-phau-thuat',
  'tra-cuu-ngoai-tru',
  'dieu-duong-ngoai-tru',
];
const ZT_SLUGS = [
  'hang-doi',
  'hoi-chan',
  'lich-hen-phong-kham',
  'he-thong',
  'benh-an-goc',
  'nhap-vien',
  'bao-cao',
  'tu-van-dinh-duong',
  'sinh-hieu',
];

describe('dot-1931 CisWorkspace xb/zt theo slug workspace + VO gốc', () => {
  it('xb string đúng slug: boolean/mảng/object sai kiểu -> null, cũ thô', () => {
    for (const slug of XB_SLUGS) {
      expect(CIS_WORKSPACES[slug], slug).toBeDefined();
      for (const bad of [true, false, ['Nam'], { x: 1 }, null, undefined]) {
        expect(workspaceCellArg(bad, 'xb', slug), `${slug}:${String(bad)}`).toBeNull();
      }
      expect(oldArg(true)).toBe(true);
      expect(oldArg(['Nam'])).toEqual(['Nam']);
    }
    expect(workspaceCellArg(true, ' XB ', ' hang-doi ')).toBeNull();
    expect(workspaceCellArg('Nam', 'xb', 'hang-doi')).toBe('Nam');
    expect(workspaceCellArg(' Nữ ', 'xb', 'hoi-chan')).toBe('Nữ');
    expect(workspaceCellArg('   ', 'xb', 'chi-dinh-phau-thuat')).toBeNull();
    expect(workspaceCellArg(1, 'xb', 'tra-cuu-ngoai-tru')).toBe(1);
    expect(workspaceCellArg(0, 'xb', 'dieu-duong-ngoai-tru')).toBe(0);
  });

  it('zt string đúng slug: boolean/mảng/object sai kiểu -> null, cũ thô', () => {
    for (const slug of ZT_SLUGS) {
      expect(CIS_WORKSPACES[slug], slug).toBeDefined();
      for (const bad of [true, false, ['1'], { x: 1 }, null, undefined]) {
        expect(workspaceCellArg(bad, 'zt', slug), `${slug}:${String(bad)}`).toBeNull();
      }
      expect(oldArg(false)).toBe(false);
    }
    expect(workspaceCellArg(false, 'ZT', 'he-thong')).toBeNull();
    expect(workspaceCellArg('1', 'zt', 'he-thong')).toBe('1');
    expect(workspaceCellArg(' 0 ', 'zt', 'bao-cao')).toBe('0');
    expect(workspaceCellArg(0, 'zt', 'sinh-hieu')).toBe(0);
    expect(workspaceCellArg(1, 'zt', 'nhap-vien')).toBe(1);
  });

  it('không blanket: thiếu slug/slug lạ/slug khác/Gender/boolean thật giữ nguyên', () => {
    // Chữ ký 2-arg dot-1913/1921/1926 không nới.
    expect(workspaceCellArg(true, 'xb')).toBe(true);
    expect(workspaceCellArg(true, 'zt')).toBe(true);
    expect(workspaceCellArg(true, 'xb', 'slug-la')).toBe(true);
    expect(workspaceCellArg(true, 'zt', 'constructor')).toBe(true);
    expect(workspaceCellArg(true, 'xb', '')).toBe(true);
    // Slug chỉ có zt không chuẩn hoá xb và ngược lại.
    expect(workspaceCellArg(true, 'xb', 'he-thong')).toBe(true);
    expect(workspaceCellArg(true, 'xb', 'bao-cao')).toBe(true);
    expect(workspaceCellArg(true, 'zt', 'chi-dinh-phau-thuat')).toBe(true);
    expect(workspaceCellArg(true, 'zt', 'tra-cuu-ngoai-tru')).toBe(true);
    // Gender bool? thật ở he-thong + boolean/mảng thật + cột lạ.
    expect(workspaceCellArg(true, 'Gender', 'he-thong')).toBe(true);
    expect(workspaceCellArg(false, 'Gender', 'hang-doi')).toBe(false);
    expect(workspaceCellArg(false, 'bdsfxm', 'tu-van-dinh-duong')).toBe(false);
    expect(workspaceCellArg([{ p: 'zyh' }], 'Paralist', 'bao-cao')).toEqual([{ p: 'zyh' }]);
    expect(workspaceCellArg({ a: 1 }, 'Paras', 'bao-cao')).toEqual({ a: 1 });
    expect(workspaceCellArg(null, 'HeadIcon', 'he-thong')).toBeNull();
    expect(workspaceCellArg(true, 'cotLa', 'hang-doi')).toBe(true);
    // Allowlist 74 cũ vẫn chuẩn hoá có/không slug (không nới khóa cũ).
    expect(workspaceCellArg(true, 'sex', 'hang-doi')).toBeNull();
    expect(workspaceCellArg(true, 'birth')).toBeNull();
    expect(workspaceCellArg('BN A', 'xm', 'hoi-chan')).toBe('BN A');
  });

  it('source-lock: slug wiring + fixture + boolean chủ đích không đổi', () => {
    const fixture = readFileSync(
      join(process.cwd(), 'tests/unit/dot1336-cis-strip-cols.test.ts'),
      'utf8',
    );
    expect(fixture).toContain("xb: 'Nam'");
    expect(fixture).toContain('Gender: true');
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
