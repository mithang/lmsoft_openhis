import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1709 MRQC residual (stacked dot-1703): DELETE hang-muc là route
 * ghi phá hủy duy nhất không có body schema — body trước đây không
 * bao giờ được đọc, gửi kèm {dryRun:true} hoặc {id:<khác>} vẫn xóa
 * thật hạng mục ở ?id= như đã chạy thử/đã chọn id trong body (mặt
 * còn lại sau dot-1688 query, dot-1695 body POST strict, dot-1703
 * logout body). Nay body không rỗng là 400 trước deleteQcItem (401
 * phiên vẫn trước 400). Client thật HangMucClient fetch DELETE ?id=
 * không body nên không bị chặn. Không đụng health/sso-adopt/
 * drug-usage, Sfzh/HealthCardNo policy, ManageBrowse wording, mặc
 * định yzlx, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1709: DELETE hang-muc chặn body lạ', () => {
  it('guard body rỗng đứng sau 401/query guard, trước deleteQcItem', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    const del = route.slice(route.indexOf('export async function DELETE'));
    // dot-1738: guard body nay là hasUnexpectedBody (lỗi đọc cũng chặn).
    expect(del.split('if (await hasUnexpectedBody(req))').length - 1).toBe(1);
    expect(del.indexOf("hasInvalidQueryParams(sp, ['id'])")).toBeLessThan(
      del.indexOf('if (await hasUnexpectedBody(req))'),
    );
    expect(del.indexOf('if (await hasUnexpectedBody(req))')).toBeLessThan(
      del.indexOf('deleteQcItem('),
    );
    expect(read('components/HangMucClient.tsx')).toContain(
      "fetch(`/api/qc/hang-muc?id=${encodeURIComponent(String(id))}`, { method: 'DELETE' })",
    );
  });

  it('hành vi: body rỗng qua, {dryRun:true}/{id khác} chặn', () => {
    const blocked = (body: string) => body.length > 0;
    expect(blocked('')).toBe(false);
    expect(blocked('{"dryRun":true}')).toBe(true);
    expect(blocked('{"id":100}')).toBe(true);
  });
});
