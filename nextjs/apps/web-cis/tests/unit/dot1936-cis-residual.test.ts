import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellArg } from '@/lib/text-normalize';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';

/**
 * dot-1936 CIS residual (stacked dot-1931 e383dcf79, base V2.2
 * 544f734ca): verify dot-1931 PASS tĩnh, không fix-forward bắt
 * buộc; residual của verify/report là cột workspace ngoài fixture
 * dot-1336 khác xb/zt chưa phân xử từng VO — vòng này xử 9 slug
 * theo VO gốc tại base: di-ung PatientGmxxDetailVO
 * (GetPatientGmxxList) xmCode/xmmc/gmlx/gmlxmc/gmyp/Remark/
 * CreatorName string; chuan-bi-thuoc
 * SysMedicineProfitLossReasonEntity (GetLossProfitReasonListByType)
 * syyyId/syyy/sybz/zt string, px int?; mau-benh-an
 * MRTemplateListBO (SelectTemplateList) mbId/mbmc string;
 * mau-chi-dinh InspectionTemplateTreeVO (GetTemplateListByType)
 * mbId/mbmc/dlmc string; mau-don-thuoc PresTemplateTree
 * (SelectCfTemplateList) mbmc/mbId string, cflx int; danh-muc
 * VisitDeptSetVO (SelectVisitDeptSet) staffName/
 * subordinateDeptCode/subordinateDeptName string; chi-dinh
 * CurrentViewVO (GetTodayValidService) yzId/clbz/yznr/lrz string,
 * tzsj DateTime?, yzzt int, zh int?; kho-khoa
 * VProductStorageEntity (GetProductStorage) ksName/productId/wzmc/
 * lb/slStr/lsjStr string, zkc int, lsj decimal; tu-dien-phu
 * SysAuxiliaryDictionaryEntity (GetListByOrg) zt string (Code
 * không xử — quyết menu numeric parent; ParentId đã strip).
 * Boolean/mảng/object đúng slug+cột -> null '—' thay Có/Không/
 * JSON thô; chuỗi/số thật kể cả 0 giữ nguyên. Không blanket:
 * thiếu slug/slug lạ/slug khác/Code/Gender/boolean thật giữ
 * nguyên; allowlist74 + xb/zt dot-1931 không nới. DRG scalar/
 * zdList/messages, LisPacs yjbz, KcApply, sett-query/F-API-01,
 * menu numeric không chạm; giữ widen dot-1795, userCellText
 * dot-1900, ghrq dot-1907.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Hành vi dot-1931: cột ngoài fixture/allowlist truyền thẳng thô.
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : v;

const SLUG_COLS: Record<string, string[]> = {
  'di-ung': ['xmCode', 'xmmc', 'gmlx', 'gmlxmc', 'gmyp', 'Remark', 'CreatorName'],
  'chuan-bi-thuoc': ['syyyId', 'syyy', 'sybz', 'zt', 'px'],
  'mau-benh-an': ['mbId', 'mbmc'],
  'mau-chi-dinh': ['mbId', 'mbmc', 'dlmc'],
  'mau-don-thuoc': ['mbmc', 'cflx', 'mbId'],
  'danh-muc': ['staffName', 'subordinateDeptCode', 'subordinateDeptName'],
  'chi-dinh': ['yzId', 'clbz', 'yznr', 'tzsj', 'yzzt', 'zh', 'lrz'],
  'kho-khoa': ['ksName', 'productId', 'wzmc', 'lb', 'slStr', 'zkc', 'lsjStr', 'lsj'],
  'tu-dien-phu': ['zt'],
};

describe('dot-1936 CisWorkspace cột ngoài fixture theo slug + VO gốc', () => {
  it('9 slug: boolean/mảng/object sai kiểu -> null, cũ thô; giá trị thật giữ', () => {
    for (const [slug, cols] of Object.entries(SLUG_COLS)) {
      expect(CIS_WORKSPACES[slug], slug).toBeDefined();
      for (const col of cols) {
        for (const bad of [true, false, ['x'], { x: 1 }, null, undefined]) {
          expect(workspaceCellArg(bad, col, slug), `${slug}:${col}`).toBeNull();
        }
        expect(oldArg(true)).toBe(true);
        expect(workspaceCellArg('giá trị thật', col, slug), `${slug}:${col}`).toBe('giá trị thật');
        expect(workspaceCellArg(' đệm ', col, slug), `${slug}:${col}`).toBe('đệm');
        expect(workspaceCellArg(0, col, slug), `${slug}:${col}`).toBe(0);
        expect(workspaceCellArg(1, col, slug), `${slug}:${col}`).toBe(1);
      }
    }
    // Cột/slug đệm + hoa thường vẫn khớp như dot-1931.
    expect(workspaceCellArg(true, ' XMCODE ', ' di-ung ')).toBeNull();
    expect(workspaceCellArg(false, 'ZT', 'tu-dien-phu')).toBeNull();
    expect(workspaceCellArg('0', 'zt', 'chuan-bi-thuoc')).toBe('0');
  });

  it('không blanket: thiếu slug/slug lạ/slug chéo/Code/Gender giữ nguyên', () => {
    // Chữ ký 2-arg + slug lạ không nới.
    expect(workspaceCellArg(true, 'xmCode')).toBe(true);
    expect(workspaceCellArg(true, 'mbmc')).toBe(true);
    expect(workspaceCellArg(true, 'zt')).toBe(true);
    expect(workspaceCellArg(true, 'xmCode', 'slug-la')).toBe(true);
    expect(workspaceCellArg(true, 'mbId', 'constructor')).toBe(true);
    expect(workspaceCellArg(true, 'yzId', '')).toBe(true);
    // Slug chéo: cột của VO này không chuẩn hoá ở workspace khác.
    expect(workspaceCellArg(true, 'xmCode', 'mau-benh-an')).toBe(true);
    expect(workspaceCellArg(true, 'dlmc', 'mau-benh-an')).toBe(true);
    expect(workspaceCellArg(true, 'dlmc', 'mau-don-thuoc')).toBe(true);
    expect(workspaceCellArg(true, 'cflx', 'mau-chi-dinh')).toBe(true);
    expect(workspaceCellArg(true, 'zt', 'di-ung')).toBe(true);
    expect(workspaceCellArg(true, 'xb', 'di-ung')).toBe(true);
    expect(workspaceCellArg(true, 'staffName', 'chi-dinh')).toBe(true);
    expect(workspaceCellArg(true, 'wzmc', 'danh-muc')).toBe(true);
    // Code (menu numeric parent) + Gender/boolean thật + cột lạ giữ.
    expect(workspaceCellArg(true, 'Code', 'tu-dien-phu')).toBe(true);
    expect(workspaceCellArg(true, 'Code', 'tu-van-benh-nhan')).toBe(true);
    expect(workspaceCellArg(true, 'Gender', 'he-thong')).toBe(true);
    expect(workspaceCellArg(false, 'bdsfxm', 'tu-van-dinh-duong')).toBe(false);
    expect(workspaceCellArg(true, 'cotLa', 'di-ung')).toBe(true);
    // Allowlist74 + xb/zt dot-1931 vẫn nguyên (không nới khóa cũ).
    expect(workspaceCellArg(true, 'sex', 'di-ung')).toBeNull();
    expect(workspaceCellArg(true, 'birth')).toBeNull();
    expect(workspaceCellArg(true, 'xb', 'hang-doi')).toBeNull();
    expect(workspaceCellArg(true, 'zt', 'he-thong')).toBeNull();
    expect(workspaceCellArg(true, 'xb')).toBe(true);
  });

  it('source-lock: slug wiring + needle giữ nguyên không đổi', () => {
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
