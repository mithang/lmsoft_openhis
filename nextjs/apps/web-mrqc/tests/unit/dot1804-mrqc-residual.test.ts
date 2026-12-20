import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decimalIntParam, INT32_MAX, isCanonicalPositiveId } from '@/lib/int-param';

/**
 * dot-1804 MRQC residual (stacked dot-1799 tip 26ab42b75; base V2.2
 * 544f734ca; verify dot-1799 PASS tĩnh không fix-forward): số
 * nguyên BFF chỉ chặn ở miền an toàn JS (tới 9007199254740991,
 * dot-1676/1681) trong khi trường gốc .NET là int/int?/decimal —
 * offset OLPagination<T> `int offset`, page GetBlApplyListRequest
 * `int? page`, Id QcItemIdRequest `int Id` (hang-muc GET/DELETE),
 * Id/Px ZkxmEntityVo `int?`, ysc ScoreEntity `int?`, Score
 * `decimal`/`decimal?`. Giá trị 2147483648..9007199254740991 (hay
 * Score 1e100) qua BFF rồi tràn binding ở gốc thành 502 khó hiểu
 * thay vì 400 wording cũ. Nay trần đúng miền gốc: INT32_MAX cho
 * id/phân trang không khai max, refine miền int/decimal cho body
 * hang-muc/cham-diem. Client thật gửi offset/page/id/Id/Px/ysc/
 * Score từ dữ liệu/form thật nên không chạm trần; limit/rows/qxs
 * đã trần nhỏ hơn từ trước. Không đụng health/sso-adopt/drug-usage,
 * Sfzh/HealthCardNo, ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1804: số nguyên/Score trần đúng miền int/decimal gốc', () => {
  it('hành vi thật: biên INT32_MAX qua, vượt trần chặn, dạng cũ giữ nguyên', () => {
    expect(INT32_MAX).toBe(2147483647);
    expect(isCanonicalPositiveId('9')).toBe(true);
    expect(isCanonicalPositiveId('2147483647')).toBe(true);
    // Trước sửa các giá trị này qua BFF rồi tràn int gốc thành 502.
    expect(isCanonicalPositiveId('2147483648')).toBe(false);
    expect(isCanonicalPositiveId('9007199254740991')).toBe(false);
    expect(isCanonicalPositiveId('0')).toBe(false);
    expect(isCanonicalPositiveId('0x9')).toBe(false);
    // offset (min 0) và page (min 1) không khai max: trần INT32_MAX.
    expect(decimalIntParam(0).safeParse('0')).toMatchObject({ success: true, data: 0 });
    expect(decimalIntParam(0).safeParse('2147483647')).toMatchObject({
      success: true,
      data: 2147483647,
    });
    expect(decimalIntParam(0).safeParse('2147483648').success).toBe(false);
    expect(decimalIntParam(1).safeParse('2147483648').success).toBe(false);
    expect(decimalIntParam(1).safeParse('9999999999').success).toBe(false);
    // Trần khai tường minh nhỏ hơn (limit 100/rows 200) giữ nguyên.
    expect(decimalIntParam(1, 100).safeParse('100')).toMatchObject({ success: true, data: 100 });
    expect(decimalIntParam(1, 100).safeParse('101').success).toBe(false);
  });

  it('lib khóa trần, route phân trang/id giữ nguyên call-site + wording 400', () => {
    const lib = read('lib/int-param.ts');
    expect(lib).toContain('export const INT32_MAX = 2147483647;');
    expect(lib).toContain('Number(v) > 0 && Number(v) <= INT32_MAX');
    expect(lib).toContain('export function decimalIntParam(min: number, max: number = INT32_MAX) {');
    const users = read('app/api/nguoi-dung/route.ts');
    expect(users).toContain("offset: decimalIntParam(0).default('0'),"); // dot-1993 default chuỗi, vắng param không 400
    expect(users).toContain("error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION'");
    const donXin = read('app/api/qc/don-xin/route.ts');
    expect(donXin).toContain('page: decimalIntParam(1).optional(),');
    const hangMuc = read('app/api/qc/hang-muc/route.ts');
    expect(hangMuc).toContain('if (id && !isCanonicalPositiveId(id)) {');
    expect(hangMuc).toContain('if (!isCanonicalPositiveId(idRaw)) {');
    expect(hangMuc).toContain("error: 'Mã hạng mục không hợp lệ'");
  });

  it('body hang-muc/cham-diem refine miền int/decimal gốc, schema cũ giữ nguyên', () => {
    const hangMuc = read('app/api/qc/hang-muc/route.ts');
    expect(hangMuc).toContain(
      'Id: z.number().int().positive().refine(Number.isSafeInteger).nullable().optional(),',
    );
    expect(hangMuc).toContain(
      'Px: z.number().int().min(0).refine(Number.isSafeInteger).nullable().optional(),',
    );
    expect(hangMuc).toContain('item.Id <= 2147483647');
    expect(hangMuc).toContain('item.Px <= 2147483647');
    expect(hangMuc).toContain('item.Score <= 7.9e28');
    expect(hangMuc).toContain("error: 'Dữ liệu hạng mục không hợp lệ'");
    const chamDiem = read('app/api/qc/cham-diem/route.ts');
    expect(chamDiem).toContain('ysc: z.number().int().nullable().optional(),');
    expect(chamDiem).toContain('e.ysc >= -2147483648 && e.ysc <= 2147483647');
    expect(chamDiem).toContain('e.Score <= 7.9e28');
  });
});
