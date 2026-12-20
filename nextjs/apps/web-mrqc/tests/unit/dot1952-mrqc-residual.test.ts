import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dedupeRowsByTrimmedCode, isActionableRowId, uniqueRowKey } from '@/lib/code-match';

/**
 * dot-1952 MRQC residual (stacked dot-1948 tip 497ed9309; base V2.2
 * 544f734ca) — verify dot-1948 PASS tĩnh, không fix-forward. Ba chỗ
 * đệm/dedupe/race còn sót chứng minh schema/BFF:
 * 1) ChamDiemClient: dedupe dot-1919 giữ mọi dòng Code trắng/vắng
 *    (ScoreItemSchema.Code nullableStr) nhưng qxs khóa theo Code trim
 *    nên các dòng đó chung khóa '' — init ghi đè, ô số lỗi gương
 *    nhau, entity cùng qxs. Nay khóa qxs = uniqueRowKey(Code, chỉ
 *    số) gắn __qxsKey lúc tải (không vào entity map tường minh),
 *    Code gửi vẫn trim, dòng trùng vẫn hiện.
 * 2) HangMucClient: QcItemSchema.Id nullableNum nên Id vắng/null/0/
 *    âm/lẻ/vượt int vẫn hiện Sửa/Xóa — Sửa Id vắng điền form Id=''
 *    thành czlx=insert nhân đôi im lặng, Xóa gửi id=null/0/-1/1.5
 *    bị BFF isCanonicalPositiveId/POST Id nguyên dương <=INT32_MAX
 *    chặn 400 chắc chắn. Nay chỉ Id nguyên dương trong miền int gốc
 *    mới có nút thao tác, dòng còn lại vẫn hiện '—'.
 * 3) UsersClient.loadDeptOptions không seq-guard (mọi load khác đều
 *    có): Tải lại danh sách khoa chồng lần đầu, phản hồi cũ về muộn
 *    kể cả lỗi ghi đè options/lỗi của lần mới. Nay deptSeqRef guard
 *    cả thành công lẫn lỗi.
 * Không Shell/HO71, ManageBrowse IsRoot/wording, Sfzh, yzlx, gộp
 * hoa/thường. Giữ 1569/1616/1629/1646/1709/1751/1865.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1952 ChamDiem qxs dòng Code trắng không chung ô', () => {
  it('khóa qxs mỗi dòng một khóa kể cả Code trắng/vắng/trùng sau dedupe', () => {
    const rows = dedupeRowsByTrimmedCode(
      [
        { Code: '1', qxs: 2 },
        { Code: '1   ', qxs: 5 },
        { Code: '   ', qxs: 1 },
        { Code: null, qxs: 3 },
        { Code: '', qxs: 4 },
      ],
      'Code',
    ).map((r, i) => ({ ...r, __qxsKey: uniqueRowKey(r.Code, i) }));
    expect(rows.map((r) => r.Code)).toEqual(['1', '   ', null, '']);
    const init: Record<string, string> = {};
    for (const r of rows) init[r.__qxsKey] = String(r.qxs ?? 0);
    expect(Object.values(init)).toEqual(['2', '1', '3', '4']);
    expect(new Set(rows.map((r) => r.__qxsKey)).size).toBe(rows.length);
  });

  it('client khóa qxs theo __qxsKey, hết khóa Code trim chung', () => {
    const src = read('src/components/ChamDiemClient.tsx');
    expect(src).toContain('__qxsKey: uniqueRowKey(r.Code, i)');
    expect(src.split('qxs[String(r.__qxsKey)]').length - 1).toBe(3);
    expect(src).toContain('[String(r.__qxsKey)]: e.target.value');
    expect(src).not.toContain('qxs[trimmedCode(r.Code)]');
    expect(src).not.toContain('init[trimmedCode(r.Code)]');
    // Code gửi đi vẫn là mã trim (dot-1919), entity không kèm __qxsKey.
    expect(src).toContain('Code: trimmedCode(r.Code),');
    expect(read('src/lib/mrqc-api.ts')).toContain('Code: nullableStr,');
  });
});

describe('dot-1952 HangMuc Id không hợp lệ không Sửa/Xóa', () => {
  it('chỉ Id nguyên dương trong miền int gốc mới thao tác được', () => {
    for (const ok of [1, 7, 2147483647]) expect(isActionableRowId(ok)).toBe(true);
    for (const bad of [null, undefined, 0, -1, 1.5, 2147483648, NaN, Infinity, '7', ''])
      expect(isActionableRowId(bad)).toBe(false);
  });

  it('client ẩn nút + guard remove, schema/BFF chứng minh miền Id', () => {
    const src = read('src/components/HangMucClient.tsx');
    expect(src).toContain('!isActionableRowId(r.Id) ? (');
    expect(src).toContain('if (!isActionableRowId(id)) return;');
    expect(src).toContain('if (removingId !== null) return;');
    expect(read('src/lib/mrqc-api.ts')).toContain('Id: nullableNum,');
    const bff = read('src/app/api/qc/hang-muc/route.ts');
    expect(bff).toContain('isCanonicalPositiveId(idRaw)');
    expect(bff).toContain("item.czlx !== 'update' || (item.Id !== null && item.Id !== undefined)");
  });
});

describe('dot-1952 UsersClient loadDeptOptions race guard', () => {
  it('deptSeqRef guard cả thành công lẫn lỗi, load chính giữ nguyên', () => {
    const src = read('src/app/nguoi-dung/UsersClient.tsx');
    expect(src).toContain('const deptSeqRef = useRef(0);');
    expect(src).toContain('const seq = ++deptSeqRef.current;');
    expect(src.split('if (seq !== deptSeqRef.current) return;').length - 1).toBe(2);
    expect(src).toContain('setDeptOptions(buildDepartmentOptions(body.data));');
  });
});
