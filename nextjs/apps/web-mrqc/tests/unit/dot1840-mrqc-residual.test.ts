import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

/**
 * dot-1840 MRQC residual (stacked dot-1827 tip b693ed176; base V2.2
 * 544f734ca; verify dot-1827 PASS tĩnh, merge-tree sạch tree
 * 81115c3f0, không fix-forward bắt buộc): carry cùng lớp trim mã
 * đệm khoảng trắng của
 * dot-1827 (cham-diem) sang zyh cay-benh-an/chan-doan/y-lenh, jzh
 * can-lam-sang, blmbId hang-muc, srz patients/benh-nhan-trung-tam.
 * Trước đây mã đệm (ô nhập tay/dán mã, kiểm trim phía client vẫn
 * qua) gửi nguyên văn lên gốc so khớp/lọc exact nên trả rỗng như
 * hồ sơ/loại mẫu không có dữ liệu; BlmbId insert đệm còn ghi hạng
 * mục mồ côi không khớp loại mẫu nào. Kèm fix-forward không chặn
 * của verify dot-1827: entity.Code cham-diem chưa trim (gốc ghi
 * ScoreCode=item.Code, JOIN a.Code=b.ScoreCode exact, kiểm trùng
 * Code nguyên văn để ' 1'/'1' lọt). Nay trim tại BFF như
 * cham-diem dot-1827/keyword dot-1681; mã chuẩn, mặc định khi vắng
 * param, rỗng 400 (zyh/jzh) và wording/guard giữ nguyên, srz/blmbId
 * rỗng thành '' như vắng param. Không đụng Sfzh/HealthCardNo,
 * ManageBrowse wording, yzlx default, health/sso-adopt/drug-usage,
 * Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1840: trim mã đệm khoảng trắng còn lại của MRQC', () => {
  it('zyh (cay-benh-an/chan-doan/y-lenh) + jzh (can-lam-sang) trim trước refine rỗng', () => {
    for (const [p, field] of [
      ['app/api/qc/cay-benh-an/route.ts', 'zyh'],
      ['app/api/qc/chan-doan/route.ts', 'zyh'],
      ['app/api/qc/y-lenh/route.ts', 'zyh'],
      ['app/api/qc/can-lam-sang/route.ts', 'jzh'],
    ] as const) {
      const src = read(p);
      expect(src).toContain(
        `${field}: z.string().trim().refine((v) => v.length > 0).optional(),`,
      );
      expect(src).not.toContain(
        `${field}: z.string().refine((v) => v.trim().length > 0).optional(),`,
      );
      // Mặc định khi vắng param + wording 400 cũ giữ nguyên.
      expect(src).toContain(`parsed.data.${field} ?? '01000'`);
      expect(src).toContain("error: 'Tham số truy vấn không hợp lệ'");
    }
    // yzlx default cq là quyết định parent, không đụng.
    expect(read('app/api/qc/y-lenh/route.ts')).toContain("parsed.data.yzlx ?? 'cq'");
  });

  it('srz patients/benh-nhan-trung-tam trim, rỗng thành không lọc', () => {
    for (const p of ['app/api/qc/patients/route.ts', 'app/api/qc/benh-nhan-trung-tam/route.ts']) {
      const src = read(p);
      expect(src).toContain('srz: z.string().trim().optional(),');
      expect(src).not.toContain('srz: z.string().optional(),');
      expect(src).toContain("srz: parsed.data.srz ?? '',");
    }
  });

  it('blmbId hang-muc GET trim + BlmbId POST trim trước refine insert', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    expect(route).toContain(
      "await getZkxmList((sp.get('blmbId') ?? '').trim(), organizeId)",
    );
    expect(route).not.toContain("await getZkxmList(sp.get('blmbId') ?? '', organizeId)");
    expect(route).toContain('BlmbId: z.string().trim().optional(),');
    expect(route).not.toContain('BlmbId: z.string().optional(),');
    // Wording/guard cũ giữ nguyên.
    expect(route).toContain("error: 'Dữ liệu hạng mục không hợp lệ'");
    expect(route).toContain("error: 'Mã hạng mục không hợp lệ'");
  });

  it('entity.Code cham-diem trim trước refine rỗng + kiểm trùng (fix-forward verify dot-1827)', () => {
    const route = read('app/api/qc/cham-diem/route.ts');
    expect(route).toContain('Code: z.string().trim().refine((v) => v.length > 0),');
    expect(route).not.toContain('Code: z.string().refine((v) => v.trim().length > 0),');
    expect(route).toContain("error: 'Dữ liệu chấm điểm không hợp lệ'");
    // Mô phỏng schema + kiểm trùng Set dot-1688 trên Code đã trim.
    const Entity = z.array(
      z.object({ Code: z.string().trim().refine((v) => v.length > 0) }).strict(),
    ).min(1).refine((es) => new Set(es.map((e) => e.Code)).size === es.length);
    const padded = Entity.safeParse([{ Code: ' 1 ' }]);
    expect(padded.success).toBe(true);
    if (padded.success) expect(padded.data[0].Code).toBe('1');
    expect(Entity.safeParse([{ Code: '1' }]).success).toBe(true);
    // Trùng sau trim (' 1' vs '1') nay bị chặn; toàn khoảng trắng vẫn chặn.
    expect(Entity.safeParse([{ Code: ' 1' }, { Code: '1' }]).success).toBe(false);
    expect(Entity.safeParse([{ Code: '   ' }]).success).toBe(false);
  });

  it('hành vi schema: mã đệm ra mã chuẩn, chuẩn giữ nguyên, toàn khoảng trắng vẫn chặn/rỗng', () => {
    // Mô phỏng đúng thứ tự transform/refine của các QuerySchema route.
    const code = z.string().trim().refine((v) => v.length > 0).optional();
    expect(code.parse(' 01000 ')).toBe('01000');
    expect(code.parse('01000')).toBe('01000');
    expect(code.parse(undefined)).toBeUndefined();
    expect(code.safeParse('').success).toBe(false);
    expect(code.safeParse('   ').success).toBe(false);

    const keyword = z.string().trim().optional();
    expect(keyword.parse(' 01000 ')).toBe('01000');
    expect(keyword.parse('   ')).toBe('');
    expect(keyword.parse(undefined)).toBeUndefined();
  });
});
