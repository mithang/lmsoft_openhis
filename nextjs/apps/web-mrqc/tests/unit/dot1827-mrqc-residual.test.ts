import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

/**
 * dot-1827 MRQC residual (stacked dot-1817 tip 9d6f8268d; base V2.2
 * 544f734ca; verify dot-1817 PASS tĩnh không fix-forward): mã
 * bllx/zyh/keyword của cham-diem đệm khoảng trắng (ô nhập tay/dán
 * mã ở ChamDiemClient, kiểm trim phía client vẫn qua) trước đây
 * gửi nguyên văn lên gốc so khớp exact — Getybbxbldata
 * BlmbId=' MB1' trả bảng rỗng như loại mẫu chưa có hạng mục,
 * Zyh=' 01000' trượt LEFT JOIN Mr_Qc_Score nên qxs toàn 0 như hồ
 * sơ chưa chấm; POST SaveScoreDate xóa/ghi theo Zyh/BllxId exact
 * nên cùng mã đệm ghi dòng điểm mồ côi mà vẫn báo lưu thành công,
 * điểm thật không được cập nhật. Nay GET trim bllx/zyh/keyword
 * như dutyCode/keyword nhan-vien (dot-1681), POST schema trim
 * bllx/zyh cấp ngoài + BlmbId/Zyh trong entity trước refine rỗng/
 * khớp đích (dot-1688); mã không đệm, rỗng 400 và wording giữ
 * nguyên. Không đụng health/sso-adopt/drug-usage, Sfzh/
 * HealthCardNo, ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1827: cham-diem trim mã đệm khoảng trắng', () => {
  it('route GET trim bllx/zyh/keyword, POST trim mã đích ghi', () => {
    const route = read('app/api/qc/cham-diem/route.ts');
    expect(route).toContain("const bllx = (sp.get('bllx') ?? '').trim();");
    expect(route).toContain("const zyh = (sp.get('zyh') ?? '').trim();");
    expect(route).toContain("if (!bllx || (tyzkxm !== '1' && !zyh)) {");
    expect(route).toContain(
      "await getTyzkxm(bllx, (sp.get('keyword') ?? '').trim(), organizeId)",
    );
    expect(route).toContain('await getScoreData(bllx, zyh, organizeId)');
    expect(route).toContain('BlmbId: z.string().trim().optional(),');
    expect(route).toContain('Zyh: z.string().trim().optional(),');
    expect(route).toContain('bllx: z.string().trim().refine((v) => v.length > 0),');
    expect(route).toContain('zyh: z.string().trim().refine((v) => v.length > 0),');
    // Wording/guard cũ giữ nguyên.
    expect(route).toContain("error: 'Thiếu mã loại mẫu bệnh án hoặc số nhập viện'");
    expect(route).toContain("error: 'Dữ liệu chấm điểm không hợp lệ'");
    expect(route).not.toContain("const bllx = sp.get('bllx') ?? '';");
  });

  it('hành vi schema: mã đệm hai phía qua đã trim, lệch đích vẫn chặn, rỗng vẫn chặn', () => {
    // Mô phỏng đúng thứ tự transform/refine của BodySchema route.
    const Body = z
      .object({
        entity: z
          .array(
            z.object({
              Code: z.string().trim().refine((v) => v.length > 0), // dot-1840
              qxs: z.number().int().min(0).max(20),
              BlmbId: z.string().trim().optional(),
              Zyh: z.string().trim().optional(),
            }).strict(),
          )
          .min(1),
        bllx: z.string().trim().refine((v) => v.length > 0),
        zyh: z.string().trim().refine((v) => v.length > 0),
      })
      .strict()
      .refine(
        (body) =>
          new Set(body.entity.map((e) => e.Code)).size === body.entity.length &&
          body.entity.every(
            (e) =>
              (!e.Zyh?.trim() || e.Zyh === body.zyh) &&
              (!e.BlmbId?.trim() || e.BlmbId === body.bllx),
          ),
      );
    // Client thật: loadedFor đệm -> entity + cấp ngoài đệm như nhau.
    const padded = Body.safeParse({
      entity: [{ Code: '1', qxs: 2, BlmbId: ' MB1 ', Zyh: ' 01000 ' }],
      bllx: ' MB1 ',
      zyh: ' 01000 ',
    });
    expect(padded.success).toBe(true);
    if (padded.success) {
      expect(padded.data.bllx).toBe('MB1');
      expect(padded.data.zyh).toBe('01000');
      expect(padded.data.entity[0].BlmbId).toBe('MB1');
      expect(padded.data.entity[0].Zyh).toBe('01000');
    }
    // Mã chuẩn giữ nguyên; đích lệch thật vẫn 400 như dot-1688.
    expect(
      Body.safeParse({
        entity: [{ Code: '1', qxs: 0, BlmbId: 'MB1', Zyh: '01000' }],
        bllx: 'MB1',
        zyh: '01000',
      }).success,
    ).toBe(true);
    expect(
      Body.safeParse({
        entity: [{ Code: '1', qxs: 0, Zyh: ' 99999 ' }],
        bllx: 'MB1',
        zyh: '01000',
      }).success,
    ).toBe(false);
    // Toàn khoảng trắng vẫn rỗng sau trim -> chặn như dot-1646.
    expect(
      Body.safeParse({ entity: [{ Code: '1', qxs: 0 }], bllx: '  ', zyh: '01000' }).success,
    ).toBe(false);
  });
});
