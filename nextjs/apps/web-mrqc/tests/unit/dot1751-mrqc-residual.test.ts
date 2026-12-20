import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasDuplicateJsonKeys, MAX_JSON_DEPTH, parseJsonBody } from '@/lib/json-body';

/**
 * dot-1751 MRQC residual + fix-forward bắt buộc verify dot-1744
 * FAIL tĩnh (stacked dot-1744 tip 6eaf84ba1, không merge tip đó
 * nguyên trạng; đã đọc dot-1744-report + dot-1738-verify PASS tĩnh
 * + dot-1744-verify FAIL tĩnh trước commit): bộ quét khóa trùng
 * dot-1744 đệ quy không giới hạn độ sâu
 * nên body JSON lồng ~10.000 tầng (chỉ ~20KB, vd login
 * {"username":[[[...]]],"password":"x"} — chưa đăng nhập cũng gửi
 * được) ném RangeError tràn stack ra khỏi handler thành 500, trong
 * khi req.json() cũ parse được rồi schema strict trả 400. Nay quá
 * MAX_JSON_DEPTH tầng coi như body không hợp lệ (parse trả null để
 * schema cũ trả 400 wording cũ trước mọi gọi gốc/ghi): schema thật
 * sâu tối đa 3 tầng (entity[]/item/sendvo), client thật dựng body
 * từ object form nên không bao giờ gần ngưỡng. Không đụng
 * health/sso-adopt/drug-usage/logout/DELETE, Sfzh/HealthCardNo,
 * ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');
// dot-1760: parseJsonBody đọc arrayBuffer + giải mã UTF-8 fatal.
const req = (body: string) => ({
  arrayBuffer: async () => new TextEncoder().encode(body).buffer as ArrayBuffer,
});
const nest = (depth: number, inner = '1') => '['.repeat(depth) + inner + ']'.repeat(depth);

describe('dot-1751: JSON lồng quá sâu trả null 400, không tràn stack 500', () => {
  it('helper khóa ngưỡng độ sâu, 7 route POST JSON vẫn dùng parseJsonBody', () => {
    const lib = read('lib/json-body.ts');
    expect(lib).toContain('export const MAX_JSON_DEPTH = 100;');
    expect(lib).toContain('if (depth > MAX_JSON_DEPTH) return true;');
    expect(lib).toContain('const nested = scanValue(depth + 1);');
    expect(lib).not.toContain('const nested = scanValue();');
    for (const p of [
      'app/api/auth/login/route.ts',
      'app/api/qc/cai-dat/route.ts',
      'app/api/qc/cham-diem/route.ts',
      'app/api/qc/don-xin/phe-duyet/route.ts',
      'app/api/qc/hang-muc/route.ts',
      'app/api/qc/tin-nhan/gui/route.ts',
      'app/api/sso-admin/route.ts',
    ]) {
      expect(read(p), p).toContain('await parseJsonBody(req)');
    }
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/logout/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('parseJsonBody');
    }
  });

  it('hành vi thật: lồng sâu null không ném, hợp lệ dưới ngưỡng giữ nguyên', async () => {
    // Trước sửa cả 4 ca này ném RangeError ra khỏi parseJsonBody.
    await expect(
      parseJsonBody(req(`{"username":${nest(20000)},"password":"x"}`)),
    ).resolves.toBeNull();
    await expect(parseJsonBody(req(`{"a":${nest(20000, '{"x":1,"x":2}')}}`))).resolves.toBeNull();
    await expect(
      parseJsonBody(req('{"a":'.repeat(20000) + '1' + '}'.repeat(20000))),
    ).resolves.toBeNull();
    await expect(parseJsonBody(req(nest(MAX_JSON_DEPTH + 1)))).resolves.toBeNull();
    expect(hasDuplicateJsonKeys(nest(20000))).toBe(true);
    // Dưới/đúng ngưỡng và payload thật (sâu tối đa 3 tầng) qua nguyên vẹn.
    await expect(parseJsonBody(req(nest(MAX_JSON_DEPTH)))).resolves.not.toBeNull();
    await expect(
      parseJsonBody(req('{"entity":[{"Code":"A","qxs":1}],"bllx":"1","zyh":"2"}')),
    ).resolves.toEqual({ entity: [{ Code: 'A', qxs: 1 }], bllx: '1', zyh: '2' });
    await expect(parseJsonBody(req('{"username":"a","password":"x"}'))).resolves.toEqual({
      username: 'a',
      password: 'x',
    });
    // Khóa trùng nông + body hỏng vẫn null như dot-1744.
    await expect(parseJsonBody(req('{"code":"A","code":"B","value":"1"}'))).resolves.toBeNull();
    await expect(parseJsonBody(req('{"code":'))).resolves.toBeNull();
    expect(hasDuplicateJsonKeys('{"a":1,"a":2}')).toBe(true);
    expect(hasDuplicateJsonKeys('{"a":1}')).toBe(false);
  });
});
