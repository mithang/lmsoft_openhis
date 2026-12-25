import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BASE_FORBIDDEN_FIELDS,
  sanitizeBasePayload,
} from '../../src/lib/base-actions';
import { validateDutySubmit } from '../../src/lib/duty-submit';

/**
 * dot-2547 (review83 X-22/X-23): khóa họ validator form fail-closed
 * phía BFF + audit hiển thị toàn web-base-hosp, kèm ma trận
 * docs/validation-audit-matrix.md (đếm thật tại base 090dc0349:
 * 103 export validate* trong 59 file src, 101 ở src/lib, 28 file
 * *-submit.ts, 283 required:true ở app+components, auditShape
 * spread 39 chỗ trong base-api, 180 cấu hình cột audit đều
 * hideInForm, 68 page trong đó 37 đủ 4 cột audit/6 một phần/25
 * không cột audit trực tiếp).
 *
 * Lỗ hổng thật tìm thấy khi quét X-23: BASE_FORBIDDEN_FIELDS cắt
 * creatorcode/lastmodifiercode/organizeid client khai nhưng KHÔNG
 * cắt createtime/lastmodifytime. Backend ForceIdentity
 * (BaseController.cs:574) chỉ ép OrganizeId/CreatorCode/
 * LastModifierCode, không ép hai mốc thời gian; EntityBase.Create()
 * chỉ đóng CreateTime nên LastModifyTime giả khi tạo mới lọt
 * Insert ở entity mà validator riêng chưa tự cắt (tiền lệ comment
 * sys-tcm-syndrome-submit/sys-ward-bed-submit đã phải cắt tay).
 * Vá tối thiểu tại base-actions (ngoài base-bff/base-api/Shell):
 * thêm createtime/lastmodifytime vào tập cấm sanitize đệ quy —
 * không caller UI nào gửi hai trường này làm tham số nghiệp vụ
 * (chỉ cột hideInForm hiển thị), nên cắt toàn cục không đổi flow.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory()
      ? walk(p)
      : /\.(ts|tsx)$/.test(name)
        ? [p]
        : [];
  });
}

const sources = walk(join(appRoot, 'src')).map((f) => ({
  rel: relative(appRoot, f),
  src: readFileSync(f, 'utf8'),
}));

describe('dot2547 X-22 họ validator form fail-closed', () => {
  it('đếm thật: >=103 export validate*, mọi validator đều có caller', () => {
    const validators: Array<{ name: string; rel: string }> = [];
    for (const { rel, src } of sources) {
      for (const m of src.matchAll(/export function (validate\w+)/g)) {
        validators.push({ name: m[1], rel });
      }
    }
    expect(validators.length).toBeGreaterThanOrEqual(103);
    expect(
      validators.filter((v) => v.rel.startsWith('src/lib/')).length,
    ).toBeGreaterThanOrEqual(101);
    const submitFiles = sources.filter(
      ({ rel }) => rel.startsWith('src/lib/') && rel.includes('submit'),
    );
    expect(submitFiles.length).toBeGreaterThanOrEqual(28);
    const unwired = validators.filter(({ name, rel }) => {
      const usedElsewhere = sources.some(
        (s) => s.rel !== rel && s.src.includes(name),
      );
      const own = sources.find((s) => s.rel === rel)?.src ?? '';
      const usedInOwnFile = own.split(name).length > 2;
      return !usedElsewhere && !usedInOwnFile;
    });
    expect(unwired).toEqual([]);
  });

  it('required phía UI không tụt: >=283 required:true app+components, BaseCrudClient chặn rỗng', () => {
    const requiredCount = sources
      .filter(
        ({ rel }) =>
          rel.startsWith('src/app/') || rel.startsWith('src/components/'),
      )
      .reduce(
        (n, { src }) =>
          n + (src.match(/required:\s*true/g)?.length ?? 0),
        0,
      );
    expect(requiredCount).toBeGreaterThanOrEqual(283);
    const crud = sources.find(
      ({ rel }) => rel === 'src/components/BaseCrudClient.tsx',
    )?.src;
    expect(crud).toContain("if (f.required && v.trim() === '')");
  });

  it('mẫu validator BFF fail-closed: tạo mới thiếu required/zt lạ bị chặn, hợp lệ qua', () => {
    expect(validateDutySubmit({ entity: { Code: 'BS' } })).toContain(
      'Tên',
    );
    expect(
      validateDutySubmit({ entity: { Name: 'Bác sĩ', Code: 'BS', zt: 'x' } }),
    ).not.toBeNull();
    expect(
      validateDutySubmit({
        entity: { Name: 'Bác sĩ', Code: 'BS', zt: '1' },
      }),
    ).toBeNull();
    // Sửa vắng mặt giữ overlay cũ; explicit rỗng bị chặn.
    expect(
      validateDutySubmit({ keyValue: 'id-1', entity: {} }),
    ).toBeNull();
    expect(
      validateDutySubmit({ keyValue: 'id-1', entity: { Name: ' ' } }),
    ).toContain('Tên');
  });
});

describe('dot2547 X-23 audit: sanitize + hiển thị', () => {
  it('sanitize cắt audit/identity client khai đệ quy, kể cả CreateTime/LastModifyTime', () => {
    for (const field of [
      'creatorcode',
      'lastmodifiercode',
      'createtime',
      'lastmodifytime',
      'organizeid',
      'usercode',
    ]) {
      expect(BASE_FORBIDDEN_FIELDS.has(field)).toBe(true);
    }
    const out = sanitizeBasePayload({
      entity: {
        Name: 'Bác sĩ',
        CreatorCode: 'gia-mao',
        CREATEtime: '2000-01-01T00:00:00',
        LastModifyTime: '2999-01-01T00:00:00',
        nested: [{ lastmodifiercode: 'x', LastModifyTime: '2999-01-01' }],
      },
      CreateTime: '2000-01-01T00:00:00',
    });
    expect(out).toEqual({
      entity: { Name: 'Bác sĩ', nested: [{}] },
    });
  });

  it('mọi cấu hình cột audit hideInForm, không required, không tụt số lượng', () => {
    const configs: string[] = [];
    for (const { src } of sources) {
      for (const m of src.matchAll(
        /\{\s*name:\s*'(?:CreatorCode|CreateTime|LastModifierCode|LastModifyTime)'[^}]*\}/g,
      )) {
        configs.push(m[0]);
      }
    }
    expect(configs.length).toBeGreaterThanOrEqual(180);
    expect(configs.filter((c) => !c.includes('hideInForm: true'))).toEqual(
      [],
    );
    expect(configs.filter((c) => c.includes('required'))).toEqual([]);
  });

  it('auditShape typed fail-closed trong base-api không tụt', () => {
    const baseApi = sources.find(
      ({ rel }) => rel === 'src/lib/base-api.ts',
    )?.src;
    expect(baseApi).toContain('const auditShape = {');
    for (const field of [
      'CreatorCode: nullableStr',
      'CreateTime: nonBlankStr',
      'LastModifyTime: nullableStr',
      'LastModifierCode: nullableStr',
    ]) {
      expect(baseApi).toContain(field);
    }
    expect(baseApi?.match(/\.\.\.auditShape/g)?.length).toBeGreaterThanOrEqual(
      39,
    );
  });

  it('ma trận docs/validation-audit-matrix.md tồn tại với số đếm X-22/X-23', () => {
    const docPath = join(appRoot, 'docs/validation-audit-matrix.md');
    expect(existsSync(docPath)).toBe(true);
    const doc = readFileSync(docPath, 'utf8');
    for (const marker of [
      'X-22',
      'X-23',
      '103',
      'auditShape',
      'hideInForm',
      'createtime',
      'PARTIAL',
    ]) {
      expect(doc).toContain(marker);
    }
  });
});
