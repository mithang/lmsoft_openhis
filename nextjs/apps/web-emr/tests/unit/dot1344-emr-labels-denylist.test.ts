import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fieldLabel } from '@his-next/i18n';
import {
  ADVICE_COLS, BLCTGL_COLS, BLYS_GRID_COLS, BLYS_TREE_COLS, DIAG_COLS,
  EMR_DENIED_AUTO_COLS, HLJL_COLS, LIS_PACS_COLS, NURSING_PAT_COLS,
  OUTPATIENT_COLS, OUTPATIENT_TREE_COLS, PAT_COLS, RULES_TREE_COLS,
  STRUCTURE_COLS, SURGERY_COLS, TREE_COLS, YZ_COLS_CQ, YZ_COLS_LS,
  emrFieldLabel, emrLocalLabel, isDeniedAutoColumn, pickColumns,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1344 (raw-headers-scan §2.8/5.4, chồng dot-1332): nhãn cục bộ EMR cho
 * key preferred chưa có trong map chung + denylist cột tự động pickColumns.
 * Khóa: MỌI key preferred/*_COLS hiện có phải có nhãn ≠ 'Trường dữ liệu'
 * (danh sách không xác định: RỖNG — zc/ysqk/mlqx đã đối chiếu VO gốc:
 * zc='Chức danh', ysqk='Tình hình ăn uống', qx/mlqx='Quyền thư mục').
 * Preferred khai inline trong component được trích từ source để key mới
 * thêm sau này cũng bị khóa, không chỉ các mảng *_COLS export.
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

function inlinePreferred(file: string): string[] {
  const src = read(file);
  const out: string[] = [];
  for (const m of src.matchAll(/(?:preferred=\{|const HL_COLS = )\[([^\]]*)\]/g)) {
    out.push(...[...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  }
  return out;
}

const ALL_PREFERRED = [
  ...PAT_COLS, ...TREE_COLS, ...OUTPATIENT_TREE_COLS, ...YZ_COLS_CQ,
  ...YZ_COLS_LS, ...STRUCTURE_COLS, ...RULES_TREE_COLS, ...BLCTGL_COLS,
  ...DIAG_COLS, ...OUTPATIENT_COLS, ...NURSING_PAT_COLS, ...HLJL_COLS,
  ...ADVICE_COLS, ...LIS_PACS_COLS, ...BLYS_TREE_COLS, ...BLYS_GRID_COLS,
  ...SURGERY_COLS,
  ...inlinePreferred('src/components/MrqcScoreView.tsx'),
  ...inlinePreferred('src/components/SysStaffClient.tsx'),
  ...inlinePreferred('src/components/EmrAdminViews145.tsx'),
  ...inlinePreferred('src/components/EmrNursingViews145.tsx'),
  ...inlinePreferred('src/components/PrintDataView.tsx'),
];

describe('dot-1344 — nhãn cục bộ EMR cho preferred', () => {
  it('trích được preferred inline (Mrqc/SysStaff/rules/nursing/HL) để khóa', () => {
    for (const k of ['Score', 'zc', 'rulesType', 'hllx', 'ysqk']) {
      expect(ALL_PREFERRED).toContain(k);
    }
    expect(new Set(ALL_PREFERRED.map((k) => k.toLowerCase())).size).toBeGreaterThan(80);
  });

  it('mọi preferred key có nhãn ≠ Trường dữ liệu (cục bộ hoặc map chung)', () => {
    const missing = [...new Set(ALL_PREFERRED)]
      .filter((k) => emrFieldLabel(k, fieldLabel) === 'Trường dữ liệu');
    expect(missing).toEqual([]);
  });

  it('nhãn chốt theo VO gốc, không phân biệt hoa/thường', () => {
    expect(emrLocalLabel('zc')).toBe('Chức danh');
    expect(emrLocalLabel('ysqk')).toBe('Tình hình ăn uống');
    expect(emrLocalLabel('qx')).toBe('Quyền thư mục');
    expect(emrLocalLabel('mlqx')).toBe('Quyền thư mục');
    expect(emrLocalLabel('SEX')).toBe('Giới tính');
    expect(emrLocalLabel('Age')).toBe('Tuổi');
    expect(emrLocalLabel('birth')).toBe('Ngày sinh');
    expect(emrLocalLabel('cqrq')).toBe('Ngày ra khu');
    // xy theo entity bl_hljl_yb gốc là thở oxy, không phải huyết áp (scan đoán)
    expect(emrLocalLabel('xy')).toBe('Thở oxy');
    // key generic chỉ đúng nghĩa cục bộ EMR, map chung không bị phình
    expect(emrLocalLabel('text')).toBe('Tên');
    expect(fieldLabel('text')).toBe('Trường dữ liệu');
    // ghi đè cục bộ nơi map chung sai nghĩa trong EMR
    expect(emrFieldLabel('name', fieldLabel)).toBe('Tên');
    expect(emrFieldLabel('kssj', fieldLabel)).toBe('Thời gian bắt đầu');
    // key ngoài map cục bộ vẫn qua map chung
    expect(emrFieldLabel('zyh', fieldLabel)).toBe(fieldLabel('zyh'));
    expect(emrFieldLabel('zyh', fieldLabel)).not.toBe('Trường dữ liệu');
  });

  it('component dùng nhãn cục bộ (DataTable/DetailList/EntityForm/dt/h3)', () => {
    for (const f of [
      'src/components/EmrRecordViews.tsx',
      'src/components/EmrAdminViews145.tsx',
    ]) {
      const src = read(f);
      expect(src).toContain('emrFieldLabel');
      expect(src).not.toMatch(/\{fieldLabel\(/);
    }
    // dot-1992: EmrUi EntityForm cố ý alias `const fieldLabel = formLabelOf`
    // (dot-1987, khóa needle dot-409 ở web-sett) nên regex \{fieldLabel\(
    // báo dương tính giả: fieldLabel ở đó là nhãn cục bộ EMR + ghi đè
    // fieldLabels, không phải map chung import. Thay vì nới regex, khóa
    // đúng binding + đúng 2 call-site (missing/badNum) sau alias; thêm
    // call-site fieldLabel mới hoặc đổi binding sẽ làm test đỏ để rà lại.
    const ui = read('src/components/EmrUi.tsx');
    expect(ui).toContain('emrFieldLabel');
    expect(ui).toContain(
      'const formLabelOf = (key: string) => emrFieldLabelOverride(key, fieldLabels, fieldLabel);',
    );
    expect(ui.match(/const fieldLabel = formLabelOf;/g)).toHaveLength(1);
    const aliasIdx = ui.indexOf('const fieldLabel = formLabelOf;');
    const calls = [...ui.matchAll(/\$\{fieldLabel\(/g)];
    expect(calls).toHaveLength(2);
    for (const c of calls) expect(c.index).toBeGreaterThan(aliasIdx);
    expect(ui).toContain('Vui lòng nhập ${fieldLabel(missing)}');
    expect(ui).toContain('Trường ${fieldLabel(badNum)} phải là số hợp lệ');
  });
});

describe('dot-1344 — pickColumns denylist cột tự động', () => {
  const row = {
    zyh: '1', xm: 'An', OrganizeId: 'org', TopOrganizeId: 'top',
    sfzh: '001', zjh: '002', cardno: '003', lxrdh: '090', CreatorCode: 'u1',
    LastModifierCode: 'u2', AppId: 'app', accessToken: 't', userPwd: 'p',
    appSecret: 's', cwmc: 'G1', zdmc: 'Chẩn đoán',
  };

  it('cột nhạy cảm/kỹ thuật không lấp vào cột tự động, cột nghiệp vụ giữ', () => {
    const cols = pickColumns([row], ['zyh', 'xm'], 10);
    for (const denied of [
      'OrganizeId', 'TopOrganizeId', 'sfzh', 'zjh', 'cardno', 'lxrdh',
      'CreatorCode', 'LastModifierCode', 'AppId', 'accessToken', 'userPwd',
      'appSecret',
    ]) {
      expect(cols).not.toContain(denied);
    }
    expect(cols).toEqual(['zyh', 'xm', 'cwmc', 'zdmc']);
  });

  it('denylist không phân biệt hoa/thường, khớp đoạn credential', () => {
    for (const k of ['organizeid', 'SFZH', 'CardNo', 'LXRDH', 'creatorcode',
      'appid', 'refresh_token', 'Password', 'apiKey', 'jwtToken']) {
      expect(isDeniedAutoColumn(k)).toBe(true);
    }
    for (const k of ['zyh', 'xm', 'cwmc', 'MobilePhone', 'gh', 'Id']) {
      expect(isDeniedAutoColumn(k)).toBe(false);
    }
    expect(EMR_DENIED_AUTO_COLS).toContain('OrganizeId');
  });

  it('preferred nghiệp vụ không bị denylist giết; preferred denylist bị chặn (dot-1377)', () => {
    // Id là preferred chủ đích của STRUCTURE/RULES/BLCTGL/BLYS_COLS, không thuộc denylist
    expect(pickColumns([{ Id: 'x', xm: 'An' }], STRUCTURE_COLS, 8)).toContain('Id');
    // dot-1377 đảo hành vi cũ: key thuộc denylist khai tường minh cũng chặn,
    // không chỉ chặn cột tự suy (guard residual verify dot-1369)
    expect(pickColumns([row], ['cardno'], 8)).not.toContain('cardno');
    expect(pickColumns([row], [], 10)).not.toContain('cardno');
  });

  it('không preferred nào hiện tại thuộc denylist', () => {
    expect(ALL_PREFERRED.filter((k) => isDeniedAutoColumn(k))).toEqual([]);
  });
});
