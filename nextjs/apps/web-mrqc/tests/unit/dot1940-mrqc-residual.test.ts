import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { trimmedCode, uniqueRowKey } from '@/lib/code-match';
import { findUserByAccount } from '@/lib/users';

/**
 * dot-1940 MRQC residual (stacked dot-1928 tip f4d74315c; base V2.2
 * 544f734ca) — đệm/dedupe/khóa dòng còn sót ngoài ManageBrowse.
 * Quét loại trừ: select/dropdown dot-1897/1912, chọn/dedupe dot-1919,
 * ghép cây/menu/Zyh dot-1928, zt/nhãn trim dot-1876/1884, sắp xếp
 * GroupTag/CreateTime/tên khoa dot-1890, race seq-guard các client
 * (1569/1616/1629/1646/1709/1751/1865 giữ nguyên), ApplyStatus/
 * NoticeStu/GroupYwlx/HangMuc Id nullableNum không đệm được,
 * SysConfig Code BFF zod trim khi lưu (dot-1928), menu/chon-co-so org
 * GUID không có schema đệm chứng minh được. Còn sai chắc chắn bằng
 * schema/BFF thật: (1) account user optStr nguyên văn — BFF
 * [account] trim segment nhưng so dòng không trim nên dòng đệm
 * '000000   ' bấm từ danh sách vẫn 404 giả, href/testid/rowKey phía
 * client cũng nguyên văn/trùng khóa, account trắng vẫn có link mã
 * trắng; (2) BllxTree nodeId = Id nullableStr nguyên văn — hai loại
 * Id trắng/trùng chung khóa React + chung expanded, chỉ số visible
 * sau lọc tìm kiếm còn làm khóa nhảy node, khóa mẫu Id/Mbbm trùng/
 * trắng tương tự; (3) HangMucTypes key id||code nguyên văn — id
 * trắng truthy chặn fallback code, loại trùng mã sau trim (node rỗng
 * dot-1928) trùng khóa. Nay chỉ trim khóa ghép/đích + chỉ số dòng
 * gốc, mọi dòng/node vẫn hiện (không giấu trùng), payload/hiển thị
 * gốc không đổi, hoa/thường account giữ hành vi BFF cũ, mã khác vẫn
 * tách. Không đụng ManageBrowse IsRoot/wording, Shell/HO71,
 * Sfzh/HealthCardNo, yzlx, gộp hoa/thường departmentCode/dropdown.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1940 findUserByAccount — account đệm không 404 giả', () => {
  const rows = [
    { account: '000000   ', name: 'Quản trị đệm' },
    { account: 'NV01', name: 'Nhân viên một' },
    { account: ' nv01 ', name: 'Trùng sau trim/hoa thường' },
    { account: '   ', name: 'Trắng' },
    { account: null, name: 'Vắng' },
  ];

  it('trim hai phía, giữ hoa/thường BFF cũ, trùng lấy dòng đầu, trắng không khớp', () => {
    expect(findUserByAccount(rows, '000000')?.name).toBe('Quản trị đệm');
    expect(findUserByAccount(rows, ' 000000 ')?.name).toBe('Quản trị đệm');
    expect(findUserByAccount(rows, 'nv01')?.name).toBe('Nhân viên một');
    expect(findUserByAccount(rows, 'NV02')).toBeUndefined();
    expect(findUserByAccount(rows, '   ')).toBeUndefined();
    expect(findUserByAccount(rows, '')).toBeUndefined();
    // Dòng gốc không bị sửa/giấu.
    expect(rows.map((r) => r.account)).toEqual(['000000   ', 'NV01', ' nv01 ', '   ', null]);
  });

  it('BFF dùng helper, segment vẫn trim + quét trang dot-1799 giữ nguyên', () => {
    const route = read('src/app/api/nguoi-dung/[account]/route.ts');
    expect(route).toContain('findUserByAccount,');
    expect(route).toContain('row = findUserByAccount(page.rows, account);');
    expect(route).toContain(
      "const account = decodeAccountParam((await params).account ?? '').trim();",
    );
    expect(route).toContain('while (!row && scanned < 1000) {');
    expect(route).not.toContain('r.account.toLowerCase() === account.toLowerCase()');
    const lib = read('src/lib/users.ts');
    expect(lib).toContain('account: optStr,');
    expect(lib).toContain('r.account.trim().toLowerCase() === want');
  });

  it('UsersClient đích/testid/rowKey là mã trim, trắng không link', () => {
    const client = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(client).toContain(
      "import { trimmedCode, uniqueRowKey } from '@/lib/code-match';",
    );
    expect(client).toContain(
      'href={`/nguoi-dung/${encodeURIComponent(trimmedCode(r.account))}`}',
    );
    expect(client).toContain('data-testid={`nguoi-dung-row-${trimmedCode(r.account)}`}');
    expect(client).toContain(
      'getRowKey={(row: UserRow, i: number) => uniqueRowKey(trimmedCode(row.account) || trimmedCode(row.id), i)}',
    );
    expect(client).not.toContain('encodeURIComponent(r.account');
    expect(client).not.toContain('row.account ?? row.id');
  });
});

describe('dot-1940 uniqueRowKey — khóa dòng trùng/đệm/trắng tách nhau', () => {
  it('mã trim + chỉ số; trắng/vắng rơi row; hoa/thường tách', () => {
    expect(uniqueRowKey('1   ', 0)).toBe('1-0');
    expect(uniqueRowKey('1', 1)).toBe('1-1');
    expect(uniqueRowKey('   ', 2)).toBe('row-2');
    expect(uniqueRowKey(null, 3)).toBe('row-3');
    expect(uniqueRowKey(undefined, 4)).toBe('row-4');
    expect(uniqueRowKey('A', 0)).not.toBe(uniqueRowKey('a', 0));
    const keys = ['   ', '   ', 't1', 't1   ', null].map((id, i) => uniqueRowKey(id, i));
    expect(new Set(keys).size).toBe(keys.length);
    expect(trimmedCode('   ') || trimmedCode(' MB1 ')).toBe('MB1');
  });

  it('BllxTree node/mẫu + HangMucTypes dùng khóa duy nhất, nodeIndex gốc', () => {
    const tree = read('src/components/BllxTree.tsx');
    expect(tree).toContain(
      'const nodeId = (type: BllxRecord, idx: number) => uniqueRowKey(type.Id, idx);',
    );
    expect(tree).toContain('.map((n, nodeIndex) => ({');
    expect(tree).toContain('expanded[nodeId(n.type, n.nodeIndex)]');
    expect(tree).toContain('const id = nodeId(node.type, node.nodeIndex);');
    expect(tree).toContain(
      'key={uniqueRowKey(trimmedCode(tpl.Id) || trimmedCode(tpl.Mbbm), tplIdx)}',
    );
    expect(tree).not.toContain('type.Id ?? `node-');
    expect(tree).not.toContain('tpl.Id ??');
    const types = read('src/components/HangMucTypes.tsx');
    expect(types).toContain(
      'key={uniqueRowKey(trimmedCode(t.id) || trimmedCode(t.code), i)}',
    );
    expect(types).not.toContain('key={t.id || t.code}');
    // Schema chứng minh Id/Mbbm/Bllx là chuỗi nguyên văn nullableStr.
    const api = read('src/lib/manage-api.ts');
    expect(api).toContain('Id: nullableStr,');
    expect(api).toContain('Mbbm: nullableStr,');
  });
});
