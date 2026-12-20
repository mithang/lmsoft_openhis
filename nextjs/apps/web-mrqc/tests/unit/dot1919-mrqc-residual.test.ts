import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dedupeRowsByTrimmedCode, trimmedCode } from '@/lib/code-match';

/**
 * dot-1919 MRQC residual (stacked dot-1912 tip 8e5c582bf; base V2.2
 * 544f734ca; verify dot-1912 xuất hiện trước commit: PASS tĩnh,
 * không fix-forward bắt buộc; verify dot-1897 PASS) — rà dropdown/dedupe/
 * so khớp đệm trắng còn lại sau dot-1912. Quét toàn src: mọi <select>
 * còn lại là option tĩnh (page-size/wtdj/zklx/brbz/page.tsx), khoa
 * (dot-1897), loại mẫu + bác sĩ (dot-1912), ManageBrowse (cấm đụng,
 * distinctFilterOptions/filterRows đã trim dot-1871); localeCompare
 * đã khóa dot-1912; ApplyStatus/NoticeStu/GroupYwlx/RecipientType/
 * QueueExecType/HangMuc Id là nullableNum (JSON số, không đệm được)
 * nên không trim nhãn của chúng. Còn sai lệch chắc chắn bằng code
 * path + BFF thật: (1) DonXin Id (nullableStr nguyên văn) đệm char
 * vào tập chọn -> shbhlist đệm/trùng sau trim bị BFF phe-duyet
 * dot-1681 từ chối 400; (2) ChamDiem hai dòng Code '1'/'1   ' hai ô
 * qxs riêng -> BFF trim Code dot-1840 + kiểm trùng sau trim từ chối
 * cả lần lưu; (3) HangMuc Sửa điền zklx đệm vào select 1/2 -> select
 * trống + BFF z.enum(['1','2']) không trim 400; (4) BllxTree IsRoot
 * chuỗi đệm '1   ' mất nhãn 'Gốc'. Nay lib/code-match client-safe:
 * trimmedCode + dedupeRowsByTrimmedCode (giữ dòng đầu, dòng mã trắng
 * giữ nguyên không giấu dữ liệu), không gộp hoa/thường (quyết riêng).
 * Không đụng ManageBrowse/page.tsx/chon-co-so/formatCellValue/Sfzh/
 * HealthCardNo/yzlx, Shell/HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1919 code-match — so khớp/dedupe mã đệm còn lại', () => {
  it('trimmedCode: đệm hai đầu thành mã chuẩn; trắng/vắng thành rỗng; hoa/thường giữ tách', () => {
    expect(trimmedCode('A1   ')).toBe('A1');
    expect(trimmedCode(' 1 ')).toBe('1');
    expect(trimmedCode('   ')).toBe('');
    expect(trimmedCode('')).toBe('');
    expect(trimmedCode(null)).toBe('');
    expect(trimmedCode(undefined)).toBe('');
    expect(trimmedCode(7)).toBe('7');
    expect(trimmedCode('a1')).not.toBe(trimmedCode('A1'));
  });

  it('DonXin: Id đệm/trùng dòng gộp 1 mục chọn chuẩn qua được refine BFF phe-duyet', () => {
    const checked = new Set(
      [{ Id: 'A1   ' }, { Id: 'A1' }, { Id: ' A2' }, { Id: '   ' }]
        .map((r) => trimmedCode(r.Id))
        .filter((id) => id !== ''),
    );
    const shbhlist = [...checked].join(',');
    expect(shbhlist).toBe('A1,A2');
    // Đúng refine dot-1681 phía BFF: mọi đoạn không rỗng, không đệm,
    // không trùng.
    const ids = shbhlist.split(',');
    expect(ids.every((id) => id.length > 0 && id === id.trim())).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ChamDiem: dedupe dòng Code đệm giữ dòng đầu/thứ tự; mã trắng giữ; hoa/thường tách', () => {
    const rows = [
      { Code: '1', qxs: 2 },
      { Code: '1   ', qxs: 5 },
      { Code: ' 2', qxs: 0 },
      { Code: '   ', qxs: 1 },
      { Code: null, qxs: 3 },
      { Code: 'a', qxs: 0 },
      { Code: 'A', qxs: 0 },
    ];
    expect(dedupeRowsByTrimmedCode(rows, 'Code')).toEqual([
      { Code: '1', qxs: 2 },
      { Code: ' 2', qxs: 0 },
      { Code: '   ', qxs: 1 },
      { Code: null, qxs: 3 },
      { Code: 'a', qxs: 0 },
      { Code: 'A', qxs: 0 },
    ]);
    expect(dedupeRowsByTrimmedCode([], 'Code')).toEqual([]);
  });

  it('4 client dùng hàm thật; đích BFF/schema đúng như mô tả', () => {
    const donXin = read('src/components/DonXinClient.tsx');
    expect(donXin).toContain("import { firstNonBlank, trimmedCode, uniqueRowKey } from '@/lib/code-match';"); // import mở rộng sau dot-1919, dot-1993 cập nhật ghim
    expect(donXin).toContain('const id = trimmedCode(r.Id);');
    expect(donXin).toContain("trimmedCode(r.ApplyStatus) === '0' && id !== ''"); // dot-2053 scalar guard
    expect(donXin).not.toContain('checked.has(String(r.Id))');
    expect(read('src/app/api/qc/don-xin/phe-duyet/route.ts')).toContain(
      'ids.every((id) => id.length > 0 && id === id.trim())',
    );
    // Id là chuỗi nguyên văn, ApplyStatus là số (không đệm được).
    expect(read('src/lib/mrqc-api.ts')).toContain('Id: nullableStr,');
    expect(read('src/lib/mrqc-api.ts')).toContain('ApplyStatus: nullableNum,');

    const chamDiem = read('src/components/ChamDiemClient.tsx');
    expect(chamDiem).toContain('dedupeRowsByTrimmedCode(json.data, \'Code\')');
    expect(chamDiem).toContain('__qxsKey: uniqueRowKey(r.Code, i),'); // dot-1952 khóa qxs duy nhất theo dòng, dot-1993 cập nhật ghim
    expect(chamDiem).toContain('scalarNumber(r.qxs)'); // dot-2053 qxs scalar guard
    expect(chamDiem).toContain('Code: trimmedCode(r.Code),');
    expect(chamDiem).not.toContain('qxs[String(r.Code)]');
    expect(read('src/app/api/qc/cham-diem/route.ts')).toContain(
      'Code: z.string().trim().refine((v) => v.length > 0)',
    );
    expect(read('src/app/api/qc/cham-diem/route.ts')).toContain(
      'new Set(body.entity.map((e) => e.Code)).size === body.entity.length',
    );

    const hangMuc = read('src/components/HangMucClient.tsx');
    expect(hangMuc).toContain('zklx: trimmedCode(r.zklx),');
    expect(hangMuc).not.toContain("zklx: String(r.zklx ?? ''),");
    expect(read('src/app/api/qc/hang-muc/route.ts')).toContain("zklx: z.enum(['1', '2']),");
    expect(read('src/lib/mrqc-api.ts')).toContain('zklx: nullableStr,');

    const tree = read('src/components/BllxTree.tsx');
    expect(tree).toContain("trimmedCode(selectedType.IsRoot) === '1' ? 'Gốc'");
    expect(tree).not.toContain("fmt(selectedType.IsRoot) === '1'");
    expect(read('src/lib/manage-api.ts')).toContain('IsRoot: nullableStrNum,');

    // Lib client-safe: không kéo server-only vào bundle.
    const lib = read('src/lib/code-match.ts');
    expect(lib).not.toContain('next/server');
    expect(lib).not.toContain("from './manage-api'");
    expect(lib).not.toContain("from './mrqc-api'");
  });

  it('quét <select> toàn src: không còn dropdown dữ liệu ngoài các chỗ đã dedupe/tĩnh/cấm đụng', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    const hits = walk('src')
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => read(f).includes('<select'))
      .sort();
    expect(hits).toEqual(
      [
        'src/app/nguoi-dung/UsersClient.tsx',
        'src/app/page.tsx',
        'src/components/ChamDiemClient.tsx',
        'src/components/HangMucClient.tsx',
        'src/components/ManageBrowse.tsx',
        'src/components/PatientSearch.tsx',
        'src/components/TinNhanClient.tsx',
      ].sort(),
    );
  });
});
