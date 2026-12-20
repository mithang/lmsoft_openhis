import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

/**
 * dot-1847 MRQC residual (stacked dot-1840 tip f00a33d61; base V2.2
 * 544f734ca; verify dot-1840 PASS tĩnh, merge-tree sạch tree
 * c5eb5c35e, không fix-forward bắt buộc): đóng fix-forward không
 * chặn của verify dot-1840 + carry dot-1840 — hang-muc POST
 * item.Code chưa trim (khóa JOIN a.Code=b.ScoreCode exact phía
 * cham-diem đã trim dot-1840, Code đệm ghi qua submitQcItem thành
 * hạng mục điểm chấm Code chuẩn không khớp; client thật không gửi
 * Code nên chỉ caller API trực tiếp), tin-nhan/gui sendvo.jzh
 * (số nhập viện ghi nguyên văn vào ContentData/mẫu tin) và
 * zyysgh (mã người nhận nhập tay đệm gửi nguyên văn thành
 * Recipient so khớp exact, tin tới mã không tồn tại vẫn báo thành
 * công). Nay trim tại BFF như dot-1827/1840; mã chuẩn, vắng
 * param/mặc định '' và wording/guard giữ nguyên, text tự do
 * (xm/ks/ch/zyys/fknr, Bllmbmc/Name/Remark) không trim. Không
 * đụng Sfzh/HealthCardNo, ManageBrowse wording, yzlx default,
 * health/sso-adopt/drug-usage, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1847: trim mã đệm khoảng trắng hang-muc Code + tin-nhan jzh/zyysgh', () => {
  it('hang-muc POST Code trim optional, vắng/rỗng giữ nguyên, wording cũ', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    expect(route).toContain('Code: z.string().trim().optional(),');
    expect(route).not.toContain('Code: z.string().optional(),');
    // BlmbId dot-1840 + wording/guard cũ giữ nguyên.
    expect(route).toContain('BlmbId: z.string().trim().optional(),');
    expect(route).toContain("error: 'Dữ liệu hạng mục không hợp lệ'");
    // Tên/mô tả tự do không trim theo verify dot-1840.
    expect(route).toContain('Name: z.string().refine((v) => v.trim().length > 0),');
    expect(route).toContain('Remark: z.string().refine((v) => v.trim().length > 0),');

    const code = z.string().trim().optional();
    expect(code.parse(' 1 ')).toBe('1');
    expect(code.parse('1')).toBe('1');
    expect(code.parse('')).toBe('');
    expect(code.parse('   ')).toBe('');
    expect(code.parse(undefined)).toBeUndefined();
  });

  it('tin-nhan/gui jzh trim default rỗng, zyysgh trim trước refine rỗng', () => {
    const route = read('app/api/qc/tin-nhan/gui/route.ts');
    expect(route).toContain("jzh: z.string().trim().default(''),");
    expect(route).not.toContain("jzh: z.string().default(''),");
    expect(route).toContain('zyysgh: z.string().trim().refine((v) => v.length > 0),');
    expect(route).not.toContain('zyysgh: z.string().refine((v) => v.trim().length > 0),');
    // Wording 400 cũ + text tự do giữ nguyên văn.
    expect(route).toContain(
      "error: 'Thiếu người nhận, nội dung tin hoặc ngày kiểm soát/thời hạn xử lý không hợp lệ'",
    );
    expect(route).toContain("xm: z.string().default(''),");
    expect(route).toContain("zyys: z.string().default('').refine((v) => v.trim().length > 0),");
    expect(route).toContain("fknr: z.string().default('').refine((v) => v.trim().length > 0),");

    const jzh = z.string().trim().default('');
    expect(jzh.parse(' 01000 ')).toBe('01000');
    expect(jzh.parse('01000')).toBe('01000');
    expect(jzh.parse('')).toBe('');
    expect(jzh.parse('   ')).toBe('');
    expect(jzh.parse(undefined)).toBe('');

    const zyysgh = z.string().trim().refine((v) => v.length > 0);
    expect(zyysgh.parse(' BS1 ')).toBe('BS1');
    expect(zyysgh.parse('BS1')).toBe('BS1');
    expect(zyysgh.safeParse('').success).toBe(false);
    expect(zyysgh.safeParse('   ').success).toBe(false);
  });
});
