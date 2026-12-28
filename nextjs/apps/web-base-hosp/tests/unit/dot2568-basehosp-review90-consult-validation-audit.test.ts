import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateConsultWrite } from '../../src/lib/consult-submit';

/**
 * dot-2568 (review90 slice2 X-22/X-23): họ Consult ghi
 * (A045 CreateExpertConsult + A046 CreateNormalConsult) là họ
 * PARTIAL tiếp theo sau ReportManagement dot-2566 chưa có
 * validator BFF — 2 action ghi allowlist đi đường generic của
 * base-bff, không nêu tên trong dispatch. Đối chiếu gốc:
 * ExpertForm.cshtml tick tree chuyên gia, submit
 * expert=csv gh + ksCode=keyValue khoa đã chọn; NormalForm.cshtml
 * ksCode ẩn required + zssl required number, submit {ksCode,zssl}.
 * HOSP.API BaseController.Sys2.cs Consult_CreateExpertConsult chỉ
 * chặn expert rỗng (PList) và gh không thấy nhân viên — ksCode
 * vắng/rỗng/lạ không kiểm khoa tồn tại, entity ksCode=null/rỗng/
 * khoa ma vẫn Insert xt_zs mồ côi; gh trùng/rỗng giữa csv xử lý
 * lặng (PList bỏ rỗng, trùng continue theo zsCode) và gh lạ ở
 * giữa danh sách throw sau khi đã Insert các gh trước (ghi dở).
 * Consult_CreateNormalConsult zssl=PInt??0, chỉ chặn ngoài
 * 0..200 nên thiếu/rỗng/0 = Success giả 0 phòng khám (UI Next
 * validateZssl ép 1..200 nhưng gọi thẳng /api/base bỏ qua được);
 * ksCode thiếu rơi "Không tìm thấy khoa" chung chung. P/PList đọc
 * khóa không phân biệt hoa/thường, ExtraToken lấy khóa đầu nên
 * ksCode+KSCODE lệch giá trị là mơ hồ theo thứ tự khóa.
 * Audit/identity: SysConsultEntity audit (CreatorCode/CreateTime/
 * LastModifierCode/LastModifyTime) + OrganizeId/zt/zsCode/zsmc/
 * ys/xh/py/px do API dựng từ staff/dept + Org(r) + entity.Create()
 * đóng — nhưng payload phẳng client khai kèm entity{...}/zt/
 * zsCode/xh/orgId/ksmc/scopeOrganizeId... trước đây lọt nguyên
 * qua BFF tới API (sanitize toàn cục dot-2547/2553 chỉ cắt một
 * phần). Validator allowlist đúng param gốc từng action, cắt
 * phần còn lại fail-closed, khóa alias phải khớp nhau.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');

function expertPayload(): Record<string, unknown> {
  return { expert: 'BS001,BS002', ksCode: 'KS01' };
}

function normalPayload(): Record<string, unknown> {
  return { ksCode: 'KS01', zssl: 3 };
}

describe('dot-2568 Consult CreateExpertConsult validator', () => {
  it('payload gốc hợp lệ qua, chuẩn hóa trim/dedupe csv', () => {
    const p: Record<string, unknown> = {
      expert: ' BS001 , BS002 ,BS001 ',
      ksCode: ' KS01 ',
    };
    expect(validateConsultWrite('Consult_CreateExpertConsult', p)).toBeNull();
    expect(p).toEqual({ expert: 'BS001,BS002', ksCode: 'KS01' });
  });

  it('expert mảng chuỗi (PList gốc nhận) chuẩn hóa về csv', () => {
    const p: Record<string, unknown> = {
      expert: ['BS001', ' BS002 '],
      ksCode: 'KS01',
    };
    expect(validateConsultWrite('Consult_CreateExpertConsult', p)).toBeNull();
    expect(p).toEqual({ expert: 'BS001,BS002', ksCode: 'KS01' });
  });

  it('thiếu/rỗng ksCode bị chặn (API gốc Insert ksCode null mồ côi)', () => {
    for (const p of [
      { expert: 'BS001' },
      { expert: 'BS001', ksCode: '' },
      { expert: 'BS001', ksCode: '   ' },
      { expert: 'BS001', ksCode: 123 },
      { expert: 'BS001', ksCode: 'KS 01' },
    ]) {
      expect(
        validateConsultWrite('Consult_CreateExpertConsult', { ...p }),
      ).not.toBeNull();
    }
  });

  it('expert thiếu/rỗng/phần tử rỗng/sai kiểu bị chặn trước khi ghi dở', () => {
    for (const p of [
      { ksCode: 'KS01' },
      { ksCode: 'KS01', expert: '' },
      { ksCode: 'KS01', expert: ' , ' },
      { ksCode: 'KS01', expert: 'BS001,,BS002' },
      { ksCode: 'KS01', expert: 'BS001,' },
      { ksCode: 'KS01', expert: [] },
      { ksCode: 'KS01', expert: ['BS001', ''] },
      { ksCode: 'KS01', expert: ['BS001', 2] },
      { ksCode: 'KS01', expert: 123 },
      { ksCode: 'KS01', expert: true },
      { ksCode: 'KS01', expert: 'BS 001' },
    ]) {
      expect(
        validateConsultWrite('Consult_CreateExpertConsult', { ...p }),
      ).not.toBeNull();
    }
  });

  it('khóa alias khác hoa/thường khớp thì gộp, lệch thì chặn', () => {
    const ok: Record<string, unknown> = {
      expert: 'BS001',
      Expert: 'BS001',
      ksCode: 'KS01',
      KSCODE: 'KS01',
    };
    expect(validateConsultWrite('Consult_CreateExpertConsult', ok)).toBeNull();
    expect(ok).toEqual({ expert: 'BS001', ksCode: 'KS01' });
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        expert: 'BS001',
        ksCode: 'KS01',
        KSCODE: 'KS02',
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        expert: 'BS001',
        Expert: 'BS002',
        ksCode: 'KS01',
      }),
    ).not.toBeNull();
  });
});

describe('dot-2568 Consult CreateNormalConsult validator', () => {
  it('payload gốc hợp lệ qua, zssl chuỗi số chuẩn hóa số', () => {
    const p: Record<string, unknown> = { ksCode: ' KS01 ', zssl: '3' };
    expect(validateConsultWrite('Consult_CreateNormalConsult', p)).toBeNull();
    expect(p).toEqual({ ksCode: 'KS01', zssl: 3 });
    const q = normalPayload();
    expect(validateConsultWrite('Consult_CreateNormalConsult', q)).toBeNull();
    expect(q).toEqual({ ksCode: 'KS01', zssl: 3 });
  });

  it('zssl thiếu/rỗng/0/âm/>200/lệch dạng bị chặn (không Success giả)', () => {
    for (const p of [
      { ksCode: 'KS01' },
      { ksCode: 'KS01', zssl: '' },
      { ksCode: 'KS01', zssl: 0 },
      { ksCode: 'KS01', zssl: '0' },
      { ksCode: 'KS01', zssl: -1 },
      { ksCode: 'KS01', zssl: 201 },
      { ksCode: 'KS01', zssl: 2.5 },
      { ksCode: 'KS01', zssl: '2.5' },
      { ksCode: 'KS01', zssl: 'abc' },
      { ksCode: 'KS01', zssl: true },
      { ksCode: 'KS01', zssl: [3] },
    ]) {
      expect(
        validateConsultWrite('Consult_CreateNormalConsult', { ...p }),
      ).not.toBeNull();
    }
  });

  it('thiếu/rỗng ksCode bị chặn; alias zssl lệch bị chặn', () => {
    expect(
      validateConsultWrite('Consult_CreateNormalConsult', { zssl: 3 }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateNormalConsult', {
        ksCode: ' ',
        zssl: 3,
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateNormalConsult', {
        ksCode: 'KS01',
        zssl: 3,
        ZSSL: 4,
      }),
    ).not.toBeNull();
    const ok: Record<string, unknown> = {
      ksCode: 'KS01',
      KSCode: 'KS01',
      zssl: 3,
      Zssl: '3',
    };
    expect(validateConsultWrite('Consult_CreateNormalConsult', ok)).toBeNull();
    expect(ok).toEqual({ ksCode: 'KS01', zssl: 3 });
  });
});

describe('dot-2568 Consult audit/identity prune + dispatch + docs', () => {
  it('cắt audit/identity/entity-only client khai khỏi payload', () => {
    const p: Record<string, unknown> = {
      ...expertPayload(),
      entity: {
        zsId: 9,
        zsCode: 'MA',
        zsmc: 'Phòng giả',
        ys: 'BS999',
        xh: 99,
        py: 'MA',
        px: 1,
        zt: '0',
        OrganizeId: 'org-khac',
        CreatorCode: 'admin',
        CreateTime: '2020-01-01',
        LastModifierCode: 'admin',
        LastModifyTime: '2020-01-01',
      },
      zt: '0',
      zsCode: 'MA',
      xh: 99,
      orgId: 'org-khac',
      orgName: 'Cơ sở khác',
      ksmc: 'Khoa giả',
      scopeOrganizeId: 'org-khac',
      page: 1,
      rows: 500,
    };
    expect(validateConsultWrite('Consult_CreateExpertConsult', p)).toBeNull();
    expect(p).toEqual(expertPayload());

    const q: Record<string, unknown> = {
      ...normalPayload(),
      expert: 'BS001',
      entity: { CreatorCode: 'admin', zt: '0' },
      OrganizeId: 'org-khac',
      scopeOrganizeId: 'org-khac',
    };
    expect(validateConsultWrite('Consult_CreateNormalConsult', q)).toBeNull();
    expect(q).toEqual(normalPayload());
  });

  it('action ngoài họ trả null, không sửa payload', () => {
    const p: Record<string, unknown> = { ksCode: 'KS01', zt: '0' };
    expect(validateConsultWrite('Consult_GetDeptList', p)).toBeNull();
    expect(p).toEqual({ ksCode: 'KS01', zt: '0' });
  });

  it('dispatch base-bff nối validator cho đúng 2 action ghi Consult', () => {
    const bff = readFileSync(join(appRoot, 'src/lib/base-bff.ts'), 'utf8');
    expect(bff).toContain("from './consult-submit'");
    expect(bff).toContain("action === 'Consult_CreateExpertConsult'");
    expect(bff).toContain("action === 'Consult_CreateNormalConsult'");
    expect(bff).toContain('validateConsultWrite(action, payload)');
  });

  it('gốc/API/UI khớp giả định validator (quét nguồn thật)', () => {
    const api = readFileSync(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
      ),
      'utf8',
    );
    expect(api).toContain('Consult_CreateExpertConsult');
    expect(api).toContain('PList(r, "expert")');
    expect(api).toContain('PInt(r, "zssl") ?? 0');
    expect(api).toContain('zssl < 0 || zssl > 200');
    const normalForm = readFileSync(
      join(
        repoRoot,
        'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Consult/NormalForm.cshtml',
      ),
      'utf8',
    );
    expect(normalForm).toContain('id="zssl"');
    expect(normalForm).toContain('required');
    const ui = readFileSync(
      join(appRoot, 'src/app/he-thong/tu-van/consult.ts'),
      'utf8',
    );
    expect(ui).toContain('validateZssl');
    expect(ui).toContain("action: 'Consult_CreateExpertConsult'");
    expect(ui).toContain("action: 'Consult_CreateNormalConsult'");
  });

  it('docs validation-audit-matrix ghi họ Consult dot-2568 + residual', () => {
    const docs = readFileSync(
      join(appRoot, 'docs/validation-audit-matrix.md'),
      'utf8',
    );
    expect(docs).toContain('dot-2568');
    expect(docs).toContain('Consult_CreateExpertConsult');
    expect(docs).toContain('Consult_CreateNormalConsult');
  });
});
