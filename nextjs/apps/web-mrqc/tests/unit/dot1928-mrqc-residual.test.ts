import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildBllxTree } from '@/lib/bllx-tree';
import { summarizeHangMucTypes } from '@/lib/hang-muc';
import { groupMenuByWorkspace, type MenuNode } from '@/lib/menu';

/**
 * dot-1928 MRQC residual (stacked dot-1919 tip 5134c81b3; base V2.2
 * 544f734ca; verify dot-1919 xuất hiện trước commit: PASS tĩnh,
 * không fix-forward bắt buộc; verify dot-1912 PASS) — rà so khớp/
 * dedupe mã đệm/trùng-sau-trim còn lại ngoài ManageBrowse (cấm
 * đụng). Quét toàn src/components+lib: select/dropdown đã khóa
 * dot-1897/1912, chọn/dedupe dot-1919, zt/nhãn đã trim
 * dot-1876/1884, ApplyStatus/NoticeStu/GroupYwlx/HangMuc Id là
 * nullableNum không đệm được, NoticeGroups/nhóm trùng mã là danh
 * sách chỉ-đọc qua ManageBrowse (hiện cả hai dòng là trung thực,
 * không giấu dữ liệu). Còn sai lệch chắc chắn bằng code path +
 * schema/BFF thật: (1) buildBllxTree hai dòng loại Bllx '1'/'1   '
 * (nullableStr nguyên văn) cùng nhận danh sách mẫu của mã '1' nên
 * mẫu hiện/đếm hai lần, tổng theo loại > counts.templates và
 * summarizeHangMucTypes nhân đôi templateCount; (2) menu
 * id/parentId nguyên văn (normalizeMenuNode asString không trim):
 * parentId đệm trượt id thành mồ côi, parentId toàn khoảng trắng
 * thành mồ côi thay vì gốc, hai root trùng id sau trim nhân đôi
 * mục con; (3) PatientSearch Zyh (CenterPatientSchema nullableStr)
 * đệm đi nguyên văn vào link/tiêu đề, Zyh trắng vẫn hiện section/
 * link mã trắng, so 'Đang chọn' exact nên dòng trùng mã sau trim
 * không đồng bộ — đích cham-diem/patients BFF đều trim. Nay chỉ
 * trim khóa ghép/mã đích, giữ dòng/node đầu, không giấu dòng trùng
 * (node/root vẫn hiện, templates/con rỗng), không gộp hoa/thường
 * (quyết riêng như dot-1897). Không đụng ManageBrowse/page.tsx/
 * chon-co-so/formatCellValue/Sfzh/HealthCardNo/yzlx, Shell/HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1928 buildBllxTree — loại trùng mã sau trim không nhân đôi mẫu', () => {
  const types = [
    { Id: 't1', Bllx: '1', Bllxmc: 'Loại một' },
    { Id: 't2', Bllx: '1   ', Bllxmc: 'Loại một đệm' },
    { Id: 't3', Bllx: 'A', Bllxmc: 'Loại A' },
    { Id: 't4', Bllx: 'a', Bllxmc: 'Loại a' },
    { Id: 't5', Bllx: '   ', Bllxmc: 'Loại trắng' },
  ];
  const templates = [
    { Id: 'm1', Mbbm: 'MB1', Bllx: '1' },
    { Id: 'm2', Mbbm: 'MB2', Bllx: ' 1 ' },
    { Id: 'm3', Mbbm: 'MB3', Bllx: 'A' },
    { Id: 'm4', Mbbm: 'MB4', Bllx: 'a' },
    { Id: 'm5', Mbbm: 'MB5', Bllx: '   ' },
  ];

  it('chỉ dòng loại đầu của mã trim nhận mẫu; dòng trùng giữ node rỗng; hoa/thường tách; trắng unmatched', () => {
    const tree = buildBllxTree(types, templates);
    expect(tree.nodes.map((n) => n.type.Id)).toEqual(['t1', 't2', 't3', 't4', 't5']);
    expect(tree.nodes.map((n) => n.templates.map((t) => t.Id))).toEqual([
      ['m1', 'm2'],
      [],
      ['m3'],
      ['m4'],
      [],
    ]);
    expect(tree.unmatched.map((t) => t.Id)).toEqual(['m5']);
    expect(tree.counts).toEqual({ types: 5, templates: 5 });
    const shown = tree.nodes.reduce((sum, n) => sum + n.templates.length, 0);
    expect(shown + tree.unmatched.length).toBe(tree.counts.templates);
  });

  it('summarizeHangMucTypes không nhân đôi templateCount của mã trùng sau trim', () => {
    const summary = summarizeHangMucTypes(types, templates);
    expect(summary.types.map((t) => t.templateCount)).toEqual([2, 0, 1, 1, 0]);
    expect(summary.totalTemplates).toBe(5);
    expect(summary.unmatchedTemplates).toBe(1);
  });
});

describe('dot-1928 groupMenuByWorkspace — id/parentId đệm vẫn ghép đúng', () => {
  const n = (id: string, parentId: string | null, name: string): MenuNode => ({
    id,
    parentId,
    name,
    urlAddress: '',
    target: 'iframe',
  });

  it('parentId đệm khớp id chuẩn; parentId trắng là gốc; mồ côi thật vẫn nhóm mồ côi', () => {
    const sections = groupMenuByWorkspace([
      n('root1', null, 'Quan ly'),
      n('c1', 'root1   ', 'Hang muc'),
      n('root2', '   ', 'Trung tam'),
      n('c2', ' root2', 'Benh an'),
      n('o1', 'khong-co', 'Thong bao'),
    ]);
    const groups = sections.flatMap((s) => s.groups);
    const byRoot = new Map(groups.map((g) => [g.rootName, g.items.map((i) => i.id)]));
    expect(byRoot.get('Quan ly')).toEqual(['c1']);
    expect(byRoot.get('Trung tam')).toEqual(['c2']);
    expect(byRoot.get('Mục chưa rõ nhóm gốc')).toEqual(['o1']);
  });

  it('hai root trùng id sau trim: chỉ root đầu nhận con, root sau giữ tiêu đề rỗng; hoa/thường tách', () => {
    const sections = groupMenuByWorkspace([
      n('r1', null, 'Quan ly mot'),
      n('r1   ', null, 'Quan ly hai'),
      n('R1', null, 'Quan ly ba'),
      n('c1', ' r1 ', 'Hang muc'),
      n('c2', 'R1', 'Benh an'),
    ]);
    const groups = sections.flatMap((s) => s.groups);
    const byRoot = new Map(groups.map((g) => [g.rootName, g.items.map((i) => i.id)]));
    expect(byRoot.get('Quan ly mot')).toEqual(['c1']);
    expect(byRoot.get('Quan ly hai')).toEqual([]);
    expect(byRoot.get('Quan ly ba')).toEqual(['c2']);
    const shown = groups.reduce((sum, g) => sum + g.items.length, 0);
    expect(shown).toBe(2);
  });
});

describe('dot-1928 pin client/schema/BFF + quét vùng cấm', () => {
  it('PatientSearch khóa mã đích/so chọn bằng trimmedCode, hết so exact Zyh', () => {
    const src = read('src/components/PatientSearch.tsx');
    expect(src).toContain("import { firstNonBlank, trimmedCode, uniqueRowKey } from '@/lib/code-match';"); // import mở rộng sau dot-1928, dot-1993 cập nhật ghim
    expect(src).toContain('const zyh = trimmedCode(selected?.Zyh);');
    expect(src).toContain("selected === r ? 'Đang chọn' : 'Chọn hồ sơ'"); // dot-1969 so identity dòng, trùng Zyh không cùng 'Đang chọn' (dot-1993)
    expect(src).not.toContain('String(selected.Zyh) === String(r.Zyh)');
    expect(src).not.toContain("String(selected.Zyh ?? '')");
  });

  it('schema nguồn là chuỗi nguyên văn và BFF đích trim mã', () => {
    const manage = read('src/lib/manage-api.ts');
    expect(manage).toContain('Bllx: nullableStr,');
    expect(manage).toContain('Zyh: nullableStr,');
    expect(read('src/app/api/qc/cham-diem/route.ts')).toContain(
      "const zyh = (sp.get('zyh') ?? '').trim();",
    );
    expect(read('src/lib/menu.ts')).toContain('const keyOf = (v: string | null | undefined)');
    expect(read('src/lib/bllx-tree.ts')).toContain('const claimed = new Set<string>();');
  });

  it('quét components: so exact mã dòng còn lại chỉ ở vùng đã khóa/cấm', () => {
    const dir = join(process.cwd(), 'src/components');
    const hits: string[] = [];
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.tsx')) continue;
      const src = readFileSync(join(dir, f), 'utf8');
      if (/String\(r\.\w+\) ===|String\(selected\.\w+\) ===/.test(src)) hits.push(f);
    }
    // dot-2053: DonXin ApplyStatus cũng qua trimmedCode scalar
    // guard — không còn so exact String(r.*) nào trong components.
    expect(hits.sort()).toEqual([]);
  });
});
