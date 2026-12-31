import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import {
  codeDisplayLabel,
  isCodeSelectorCleared,
  parseCodeSelectorOptions,
} from '@/lib/code-selector';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1604 — residual chắc chắn Ward (khu bệnh): grid + form gốc
 * HOSP.Web có Trưởng khoa kzr_gh / Y tá trưởng hsz_gh / Trưởng kỹ
 * thuật viên phục hồi chức năng kfzlsz_gh (floating selector
 * /Ward/Selectzccx xz=1/2/3, chọn ghi gh), entity SysWardEntity
 * khai 3 string, SELECT list nạp staff.Name alias đúng 3 field,
 * Ward_GetFormJson FindEntity trả mã gh thật — nhưng config
 * BaseCrud khu-benh chưa có 3 field nên không xem/sửa được.
 * Action Ward_Selectzccx đã allowlist 'rows' sẵn (không mở mới);
 * tùy chọn như gốc nên chọn rỗng khi sửa xóa thật null tường minh
 * (mirror zxks/sqlx/zdlx). Backend: Selectzccx xz=3 trước đây
 * hardcode OrganizeId GUID lạ thay @organizeId như xz=1/2 (join
 * list cũng staff cùng tổ chức) → sửa về @organizeId.
 * flCode/badlCode/nbdlCode không tự mở.
 */
const FIELDS = [
  { name: 'kzr_gh', label: 'Trưởng khoa', xz: '1', zc: 'zrys' },
  { name: 'hsz_gh', label: 'Y tá trưởng', xz: '2', zc: 'hsz' },
  {
    name: 'kfzlsz_gh',
    label: 'Trưởng kỹ thuật viên phục hồi chức năng',
    xz: '3',
    zc: 'zlsz',
  },
] as const;

describe('dot-1604 BaseWeb Ward trưởng khoa/y tá trưởng/trưởng KTV PHCN', () => {
  it('gốc: grid + form + selector xz=1/2/3 + entity + SELECT alias tên', () => {
    const idx = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Ward/Index.cshtml',
    );
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Ward/Form.cshtml',
    );
    const ent = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysWardEntity.cs',
    );
    const wardRepo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysWardRepo.cs',
    );
    for (const f of FIELDS) {
      expect(idx, f.name).toContain(`name: '${f.name}'`);
      expect(form, f.name).toContain(`id="${f.name}" name="${f.name}"`);
      expect(form, f.name).toContain(`return "xz=${f.xz}"`);
      expect(form, f.name).toContain(`$('#${f.name}').val($thistr.attr('data-gh'))`);
      expect(ent, f.name).toContain(`public string ${f.name} { get; set; }`);
      expect(wardRepo, f.name).toMatch(new RegExp(`zc\\s*=\\s*'${f.zc}'`)); // xz=2 gốc viết zc = 'hsz'
    }
    expect(form).toContain("url: '/Ward/Selectzccx'");
    // List trả TÊN nhân viên alias vào 3 field (cột hiện tên như gốc),
    // join staff cùng tổ chức với khu bệnh.
    expect(wardRepo).toContain(
      'staff.Name hsz_gh,staff1.Name kzr_gh,staff2.Name kfzlsz_gh',
    );
    expect(wardRepo).toContain('staff.gh=bq.hsz_gh and staff.OrganizeId=bq.OrganizeId');
    // Getcz {gh, Name, zc} là shape selector trả về.
    const getcz = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/Getcz.cs',
    );
    expect(getcz).toContain('public string gh { get; set; }');
    expect(getcz).toContain('public string Name { get; set; }');
    // API: Selectzccx nhận xz; GetFormJson FindEntity (mã gh thật khi sửa).
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(api).toContain('Selectzccx(Org(r), PInt(r, "xz") ?? 0)');
    expect(api).toContain('Svc<ISysWardRepo>().FindEntity(KeyInt(r))');
  });

  it('xz=3 dùng @organizeId như xz=1/2, không hardcode GUID tổ chức lạ', () => {
    const wardRepo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysWardRepo.cs',
    );
    expect(wardRepo).toContain("OrganizeId=@organizeId and zt='1' and zc='zlsz'");
    expect(wardRepo).not.toContain('9bb029d0-5da0-4118-9d19-06b829eede46');
    expect(
      wardRepo.match(/from Sys_Staff staff where\s+OrganizeId=@organizeId/g),
    ).toHaveLength(3);
  });

  it('FE khu-benh: 3 selector tùy chọn đúng thứ tự form gốc, action allowlist sẵn', () => {
    const page = read('src/app/du-lieu-co-ban/khu-benh/page.tsx');
    for (const f of FIELDS) {
      expect(page, f.name).toContain(
        `{ name: '${f.name}', label: '${f.label}', type: 'select', codeSelector: { action: 'Ward_Selectzccx', params: { xz: '${f.xz}' }, valueFields: ['gh'], labelFields: ['Name'] } }`,
      );
      // Tùy chọn như form gốc (không required)
      expect(page, f.name).not.toContain(
        `name: '${f.name}', label: '${f.label}', type: 'select', required`,
      );
      expect(page.split(`name: '${f.name}'`).length - 1, f.name).toBe(1);
    }
    // Thứ tự form gốc px → kzr → hsz → kfz → zt, audit vẫn cuối sau zt.
    const order = ['px', 'kzr_gh', 'hsz_gh', 'kfzlsz_gh', 'zt', 'CreatorCode'].map(
      (n) => page.indexOf(`name: '${n}'`),
    );
    expect(order.every((v) => v >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'Ward_Selectzccx': 'rows'");
  });

  it('selector: hiện Tên (gh), gửi gh; cột list tên sẵn giữ nguyên tên', () => {
    const opts = parseCodeSelectorOptions(
      [
        { gh: 'NV01', Name: 'Nguyễn Văn A', zc: 'Trưởng khoa' },
        { gh: 'NV02', Name: 'Trần Thị B', zc: 'Trưởng khoa' },
      ],
      { valueFields: ['gh'], labelFields: ['Name'] },
    );
    expect(opts.map((o) => [o.value, o.label])).toEqual([
      ['NV01', 'Nguyễn Văn A (NV01)'],
      ['NV02', 'Trần Thị B (NV02)'],
    ]);
    // Cột bảng: list đã là tên (alias staff.Name) → không khớp gh nào
    // thì giữ nguyên tên; giá trị mã (nếu có) hiện Tên (mã); rỗng → —.
    expect(codeDisplayLabel(opts, 'Nguyễn Văn A')).toBe('Nguyễn Văn A');
    expect(codeDisplayLabel(opts, 'NV01')).toBe('Nguyễn Văn A (NV01)');
    expect(codeDisplayLabel(opts, '')).toBe('—');
    expect(codeDisplayLabel(opts, null)).toBe('—');
    // Vòng 51 S4: dòng thiếu gh không còn bỏ lặng.
    expect(() =>
      parseCodeSelectorOptions([{ gh: '', Name: 'Thiếu mã', zc: '' }], {
        valueFields: ['gh'],
        labelFields: ['Name'],
      }),
    ).toThrow('Dữ liệu danh sách chọn mã không hợp lệ');
  });

  it('xóa thật: chọn rỗng khi sửa → entity 3 field null qua sanitize, còn lại giữ nguyên', () => {
    for (const f of FIELDS) {
      expect(isCodeSelectorCleared('12', undefined, 'NV01', ''), f.name).toBe(true);
    }
    expect(isCodeSelectorCleared('', undefined, 'NV01', '')).toBe(false); // tạo mới
    expect(isCodeSelectorCleared('12', true, 'NV01', '')).toBe(false); // required
    expect(isCodeSelectorCleared('12', undefined, '', '')).toBe(false); // cũ đã rỗng

    const out = sanitizeBasePayload({
      keyValue: '12',
      kzr_gh: null,
      entity: {
        bqCode: 'KB01',
        kzr_gh: null,
        hsz_gh: null,
        kfzlsz_gh: null,
        bz: null,
        OrganizeId: 'org-khac',
      },
      items: [{ kzr_gh: null }],
    });
    expect(out).toEqual({
      keyValue: '12',
      entity: { bqCode: 'KB01', kzr_gh: null, hsz_gh: null, kfzlsz_gh: null },
      items: [{}],
    });
    expect(sanitizeBasePayload({ entity: { kzr_gh: 'NV01' } })).toEqual({
      entity: { kzr_gh: 'NV01' },
    });
    // Backend Ent overlay: vắng mặt giữ cũ, null tường minh xóa.
    const base = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
    );
    expect(base).toContain('field null tường minh thì xóa');
  });

  it('flCode/badlCode/nbdlCode không tự mở allowlist', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
  });
});
