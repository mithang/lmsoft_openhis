import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { workspaceCellArg } from '@/lib/text-normalize';
import { CIS_WORKSPACES } from '@/lib/cis-workspaces';

/**
 * dot-1944 CIS residual (stacked dot-1936 e58cadc7a, base V2.2
 * 544f734ca): phân xử nốt workspace ngoài fixture dot-1336 còn
 * lại của residual dot-1936 theo VO gốc tại base —
 * benh-an-goc/nhap-vien InPatientPatientSearchVO
 * (GetInPatSearchPaginationList) WardCode/WardName/bedCode string;
 * tra-cuu-ngoai-tru OutpatientDetailVO
 * (GetOutpatientDetailGridJson) brxzmc/jzks string, cfs/jcs int,
 * cfje/jcje/fjxm decimal; chi-dinh-xet-nghiem YCYL_DtxdscDTO
 * (GetJcDtxdmc) 10 cột string; dieu-duong-ngoai-tru
 * OutpatientNursequeryVO (skintesfrom) cfmxId/ypcode/ypmc/zh/
 * cfmxnr/yfcode/ypyfmc/lrjg/barcode/yscode/ysmc/CreatorName/
 * LastModifierName/cancel/iscancel/gmxxid string, cflx int?,
 * je decimal; in-an-dieu-tri TreatmentPrintVO (GetDetailGridJson)
 * zxrq DateTime, mcsl/zyxz/fzxh int?, dw/yznr/lrz/zt/bedcode/clbz
 * string; in-an-ngoai-le ExecReportReportRightVO
 * (QueryExecDetailGridJson) yzId/clbz/yzh/yznr/shz/zxz/ypyfdm/
 * isjf string, zh/lyxh int?, zxsj DateTime?, yzlx int, dj/sl/je
 * decimal?; nghiep-vu-chinh/danh-sach-benh-nhan/kham-benh
 * PatientVisitInfoVO (GetPatientVisitList) jzlx/jzlxmc/jzId/
 * mzzyh/ksmc/jszt/jsztmc string; don-thuoc getdzcfnrxs
 * List<string> -> {value} string; kho-khoa VProductStorageEntity
 * ngoài slice-10 (verify dot-1936 bổ sung) lsze/jj/minjj/jjze
 * decimal, bmdwmc/zxdwmc/gg/brand/sccj/yxqStr/pc/ph string, yxq
 * DateTime?, zhyz/kykcsl int, kcyjz int?, wzjj/wzlsj decimal?.
 * chi-dinh-phau-thuat OperatPatVO
 * hết cột (allowlist + xb dot-1931); RehabVO Code không xử (menu
 * numeric parent). Boolean/mảng/object đúng slug+cột -> null '—';
 * chuỗi/số thật kể cả 0 giữ. Không blanket: thiếu slug/slug lạ/
 * slug chéo/Code/Gender/boolean thật giữ nguyên; allowlist74 +
 * xb/zt dot-1931 + slug dot-1936 không nới. DRG scalar/zdList/
 * messages, LisPacs yjbz, KcApply, sett-query/F-API-01, menu
 * numeric không chạm; giữ widen dot-1795, userCellText dot-1900,
 * ghrq dot-1907.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

// Hành vi dot-1936: cột ngoài fixture/allowlist truyền thẳng thô.
const oldArg = (v: unknown) =>
  typeof v === 'string' ? v.trim() || null : v;

const SLUG_COLS: Record<string, string[]> = {
  'benh-an-goc': ['WardCode', 'WardName', 'bedCode'],
  'nhap-vien': ['WardCode', 'WardName', 'bedCode'],
  'tra-cuu-ngoai-tru': ['brxzmc', 'jzks', 'cfs', 'cfje', 'jcs', 'jcje', 'fjxm'],
  'chi-dinh-xet-nghiem': [
    'PatientID', 'PlaceerOrderNo', 'FileType', 'FileNo', 'FileTotalNum',
    'FileStreams', 'FileHash', 'CheckNumber', 'FileDesc', 'Sjscjgmc',
  ],
  'dieu-duong-ngoai-tru': [
    'cfmxId', 'ypcode', 'ypmc', 'zh', 'cfmxnr', 'yfcode', 'ypyfmc', 'lrjg',
    'cflx', 'barcode', 'yscode', 'ysmc', 'CreatorName', 'LastModifierName',
    'cancel', 'iscancel', 'gmxxid', 'je',
  ],
  'in-an-dieu-tri': [
    'zxrq', 'mcsl', 'dw', 'zyxz', 'yznr', 'lrz', 'zt', 'bedcode', 'clbz', 'fzxh',
  ],
  'in-an-ngoai-le': [
    'yzId', 'clbz', 'yzh', 'zh', 'yznr', 'zxsj', 'shz', 'zxz', 'yzlx',
    'ypyfdm', 'lyxh', 'isjf', 'dj', 'sl', 'je',
  ],
  'nghiep-vu-chinh': ['jzlx', 'jzlxmc', 'jzId', 'mzzyh', 'ksmc', 'jszt', 'jsztmc'],
  'danh-sach-benh-nhan': ['jzlx', 'jzlxmc', 'jzId', 'mzzyh', 'ksmc', 'jszt', 'jsztmc'],
  'kham-benh': ['jzlx', 'jzlxmc', 'jzId', 'mzzyh', 'ksmc', 'jszt', 'jsztmc'],
  'don-thuoc': ['value'],
  'kho-khoa': [
    'lsze', 'jj', 'minjj', 'jjze', 'bmdwmc', 'zxdwmc', 'gg', 'brand', 'sccj',
    'yxqStr', 'yxq', 'zhyz', 'kykcsl', 'kcyjz', 'wzjj', 'wzlsj', 'pc', 'ph',
  ],
};

describe('dot-1944 CisWorkspace workspace ngoài fixture còn lại theo slug + VO gốc', () => {
  it('12 slug: boolean/mảng/object sai kiểu -> null, cũ thô; giá trị thật giữ', () => {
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
    // Cột/slug đệm + hoa thường vẫn khớp như dot-1931/1936.
    expect(workspaceCellArg(true, ' WARDCODE ', ' benh-an-goc ')).toBeNull();
    expect(workspaceCellArg(false, 'VALUE', 'don-thuoc')).toBeNull();
    expect(workspaceCellArg('0', 'zt', 'in-an-dieu-tri')).toBe('0');
  });

  it('không blanket: thiếu slug/slug lạ/slug chéo/Code/Gender giữ nguyên', () => {
    // Chữ ký 2-arg + slug lạ không nới.
    expect(workspaceCellArg(true, 'WardCode')).toBe(true);
    expect(workspaceCellArg(true, 'value')).toBe(true);
    expect(workspaceCellArg(true, 'je')).toBe(true);
    expect(workspaceCellArg(true, 'WardCode', 'slug-la')).toBe(true);
    expect(workspaceCellArg(true, 'jzId', 'constructor')).toBe(true);
    expect(workspaceCellArg(true, 'FileNo', '')).toBe(true);
    // Slug chéo: cột của VO này không chuẩn hoá ở workspace khác.
    expect(workspaceCellArg(true, 'WardCode', 'tra-cuu-ngoai-tru')).toBe(true);
    expect(workspaceCellArg(true, 'brxzmc', 'benh-an-goc')).toBe(true);
    expect(workspaceCellArg(true, 'FileNo', 'dieu-duong-ngoai-tru')).toBe(true);
    expect(workspaceCellArg(true, 'ypmc', 'chi-dinh-xet-nghiem')).toBe(true);
    expect(workspaceCellArg(true, 'zxrq', 'in-an-ngoai-le')).toBe(true);
    expect(workspaceCellArg(true, 'yzh', 'in-an-dieu-tri')).toBe(true);
    expect(workspaceCellArg(true, 'jzId', 'don-thuoc')).toBe(true);
    expect(workspaceCellArg(true, 'value', 'kham-benh')).toBe(true);
    expect(workspaceCellArg(true, 'xb', 'benh-an-goc')).toBe(true);
    expect(workspaceCellArg(true, 'zt', 'tra-cuu-ngoai-tru')).toBe(true);
    // Code (menu numeric parent, RehabVO) + Gender/boolean thật + cột lạ giữ.
    expect(workspaceCellArg(true, 'Code', 'tu-van-benh-nhan')).toBe(true);
    expect(workspaceCellArg(true, 'Code', 'vat-ly-tri-lieu')).toBe(true);
    expect(workspaceCellArg(true, 'Gender', 'he-thong')).toBe(true);
    expect(workspaceCellArg(false, 'bdsfxm', 'tu-van-dinh-duong')).toBe(false);
    expect(workspaceCellArg(true, 'cotLa', 'kham-benh')).toBe(true);
    // Allowlist74 + xb/zt dot-1931 + slug dot-1936 vẫn nguyên.
    expect(workspaceCellArg(true, 'sex', 'kham-benh')).toBeNull();
    expect(workspaceCellArg(true, 'birth')).toBeNull();
    expect(workspaceCellArg(true, 'xb', 'chi-dinh-phau-thuat')).toBeNull();
    expect(workspaceCellArg(true, 'zt', 'benh-an-goc')).toBeNull();
    expect(workspaceCellArg(true, 'xmCode', 'di-ung')).toBeNull();
    expect(workspaceCellArg(true, 'xb')).toBe(true);
  });

  it('allowlist74 không nới: parse nguồn đúng 74 unique, không xb/zt/gender', () => {
    const text = src('lib/text-normalize.ts');
    const block = /const WORKSPACE_SCALAR_COLUMNS[^=]*= new Set\(\[([\s\S]*?)\]\);/.exec(text);
    expect(block).not.toBeNull();
    const cols = [...(block?.[1] ?? '').matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
    expect(cols).toHaveLength(74);
    expect(new Set(cols).size).toBe(74);
    expect(cols).not.toContain('xb');
    expect(cols).not.toContain('zt');
    expect(cols).not.toContain('gender');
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
