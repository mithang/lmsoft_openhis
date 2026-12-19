import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

/**
 * dot-1695 MRQC residual (stacked dot-1688; không có verify-report
 * dot-1688, dot-1681-verify PASS tĩnh): khóa lạ trong POST body trước
 * đây bị zod strip im lặng rồi vẫn ghi thật — {shbhlist,dryRun:true}
 * vẫn phê duyệt, {code,value,organizeId} ghi tổ chức của phiên như
 * đã lọc (song song query lạ dot-1688). Nay .strict() mọi POST body
 * schema MRQC (7 route, 10 object gồm entity/item/sendvo lồng nhau);
 * client thật đã đối chiếu gửi đúng khóa schema. Payload hợp lệ,
 * apiPath, mặc định giữ nguyên; không đụng Sfzh/y-lệnh cq/
 * ManageBrowse wording/drug-usage/Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

describe('dot-1695: POST body .strict() chặn khóa lạ', () => {
  it('mỗi route POST khóa đúng số object strict', () => {
    // Đếm cả literal trong comment dot-1695 (mỗi object strict có
    // 1 comment nhắc .strict() + 1 lời gọi thật; hang-muc {item}
    // không comment riêng).
    const expected: Record<string, number> = {
      'app/api/auth/login/route.ts': 2,
      'app/api/qc/cai-dat/route.ts': 2,
      'app/api/qc/cham-diem/route.ts': 4, // entity + cấp ngoài
      'app/api/qc/don-xin/phe-duyet/route.ts': 2,
      'app/api/qc/hang-muc/route.ts': 3, // item + {item}
      'app/api/qc/tin-nhan/gui/route.ts': 4, // sendvo + cấp ngoài
      'app/api/sso-admin/route.ts': 2,
    };
    for (const [path, n] of Object.entries(expected)) {
      expect(count(read(path), '.strict()'), path).toBe(n);
    }
    expect(read('app/api/qc/hang-muc/route.ts')).toContain(
      'z.object({ item: ItemSchema }).strict().safeParse',
    );
    expect(read('app/api/qc/cham-diem/route.ts')).toContain('}).strict().refine(');
  });

  it('hành vi zod thật: khóa lạ chặn, payload client thật qua', () => {
    const pheDuyet = z.object({ shbhlist: z.string() }).strict();
    expect(pheDuyet.safeParse({ shbhlist: 'A,B' }).success).toBe(true);
    expect(pheDuyet.safeParse({ shbhlist: 'A,B', dryRun: true }).success).toBe(false);
    const caiDat = z.object({ code: z.string(), value: z.string() }).strict();
    expect(caiDat.safeParse({ code: 'X', value: '1' }).success).toBe(true);
    expect(caiDat.safeParse({ code: 'X', value: '1', organizeId: 'OTHER' }).success).toBe(false);
    const nested = z
      .object({ sendvo: z.object({ zyys: z.string() }).strict(), zyysgh: z.string() })
      .strict();
    expect(nested.safeParse({ sendvo: { zyys: 'BS' }, zyysgh: '001' }).success).toBe(true);
    expect(nested.safeParse({ sendvo: { zyys: 'BS', dryRun: 1 }, zyysgh: '001' }).success).toBe(false);
    expect(nested.safeParse({ sendvo: { zyys: 'BS' }, zyysgh: '001', organizeId: 'X' }).success).toBe(false);
  });

  it('client thật gửi đúng khóa schema (không bị strict chặn)', () => {
    expect(read('components/DonXinClient.tsx')).toContain('JSON.stringify({ shbhlist })');
    expect(read('components/SysConfigClient.tsx')).toContain('JSON.stringify({ code, value })');
    expect(read('components/LoginForm.tsx')).toContain('JSON.stringify({ username, password })');
    expect(read('components/ChamDiemClient.tsx')).toContain(
      'JSON.stringify({ entity, bllx: saveBllx, blmc, zyh: saveZyh })',
    );
    expect(read('components/HangMucClient.tsx')).toContain('JSON.stringify({ item })');
    expect(read('components/TinNhanClient.tsx')).toContain('JSON.stringify({ sendvo: form, zyysgh })');
    expect(read('components/SsoAdminGrids.tsx')).toContain(
      'JSON.stringify({ action, keyword: applied, page, rows: PAGE_ROWS })',
    );
  });
});
