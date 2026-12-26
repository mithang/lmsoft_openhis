import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateSysMedicineSubmit } from '@/lib/common-library-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';

/**
 * dot-2829 review149 slice5 X-22/X-23 (base V2.2 11d271016,
 * ma trận 439/461 còn 22 PARTIAL): kiểm kê trọn họ
 * optionsAction (FK selector) toàn app — 21 field duy nhất.
 * 18/21 đã strict 'fk'; sfdl chỉ là ô tìm kiếm (searchFields,
 * không submit); sjkmdm đã key-check tier1 project-submit
 * (isBadKeyText + tự-cha); còn lại jx (Dạng bào chế, select
 * SysMedicineFormulation_GetListSelectJson, optionsValueField
 * jxCode ở 4 bề mặt) strict khai 'text' + tier1 text không
 * key-check nên mã rác whitespace nội bộ/phẩy/ẩn/bidi/
 * fullwidth/hỏng qua cả hai lớp — không khớp dạng bào chế
 * nào, cùng họ dict-code dot-2818/2824.
 * Senior tự approve: jx strict 'text'->'fk' + tier1 key:true
 * (rỗng explicit vẫn qua cho tier1 quyết jx/jxmc required,
 * jxmc tên khoảng trắng giữ nguyên, mã '-'/'.'/'/' hợp lệ
 * qua, không ép ASCII/enum). Mẫu số: optionsAction strict fk
 * 18/21 -> 19/21 (+1 search-only +1 tier1-key = 21/21 phân
 * loại); mẫu số con 101/48/auditShape 39 giữ nguyên.
 * X-22/X-23 vẫn PARTIAL (FK live/rule từng field/ghi live
 * đảo ngược chưa đo, worker không tự promote).
 */
const BAD = [
  'DC 01',
  'DC,01',
  'DC\u206001',
  'ＤＣ０１',
  'DC\u202e01',
  'DC\u200b01',
  '&nbsp;',
  'DC\ufffd01',
  'DC\ud80001',
  'D'.repeat(257),
];
const medicine = {
  ypmc: 'Paracetamol 500mg',
  py: 'PCM',
  dlCode: '01',
  ypCode: 'YP01',
  ypgg: '500mg',
  jldw: 'Viên',
  jl: '1',
  ybbz: '1',
  zfxz: '1',
  lsj: '1000',
  zycldw: 'Viên',
  mzcldw: 'Viên',
  bzdw: 'Hộp',
  jzlx: '1',
  jybz: '1',
  jx: '01',
  zycls: '1',
  mzcls: '1',
  bzs: '10',
  isKss: '0',
  kssId: '',
};
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2829 X-22/X-23 optionsAction FK + jx', () => {
  it('kiểm kê optionsAction 21 field: 19 strict fk, sfdl search-only, sjkmdm tier1 key; mẫu số 101/48/39 giữ nguyên', () => {
    const fields = new Set<string>();
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) {
          for (const m of readFileSync(p, 'utf8').matchAll(
            /name:\s*'([^']+)'[^{}]{0,300}?optionsAction:\s*'[^']+'/g,
          )) {
            fields.add(m[1]);
          }
        }
      }
    };
    walk(join(appRoot, 'src/app'));
    walk(join(appRoot, 'src/components'));
    expect([...fields].sort()).toEqual(
      [
        'DepartmentCode', 'ParentId', 'badlCode', 'bfCode', 'bqCode',
        'dlCode', 'jx', 'ksCode', 'mrpc', 'mryf', 'mzprintbillcode',
        'mzprintreportcode', 'parentId', 'reportdlcode', 'sfdl',
        'sfdlCode', 'sfflCode', 'sjkmdm', 'yfbmCode', 'ypflCode', 'zxks',
      ].sort(),
    );
    const strict =
      read('src/lib/core-submit-strict.ts') +
      read('src/lib/catalog-submit-strict.ts');
    for (const f of fields) {
      if (f === 'sfdl' || f === 'sjkmdm') continue;
      expect(strict, f).toMatch(new RegExp(`\\['${f}', 'fk',`));
    }
    expect(strict).not.toMatch(/\['jx', 'text',/);
    // sfdl chỉ searchFields; sjkmdm key-check ở project-submit.
    expect(read('src/components/CommonLibraryTabs.tsx')).toMatch(
      /searchFields: \[\{ name: 'sfdl'/,
    );
    expect(read('src/lib/project-submit.ts')).toMatch(
      /isBadKeyText\(sjkmdm\)/,
    );
    const ba = read('src/lib/base-actions.ts');
    const entries = [
      .../BASE_WRITE_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ba)![1].matchAll(
        /'([^']+)':\s*'([^']+)'/g,
      ),
    ];
    expect(entries).toHaveLength(101);
    expect(entries.filter(([, k]) => k.includes('SubmitForm'))).toHaveLength(48);
    expect(read('src/lib/base-api.ts').split('...auditShape')).toHaveLength(40);
  });

  it('tier1 thuốc: jx rác/số bị chặn mọi alias, jxmc tên khoảng trắng + mã hợp lệ qua, thiếu cả hai khi tạo bị chặn', () => {
    for (const bad of BAD) {
      expect(validateSysMedicineSubmit({ entity: { ...medicine, jx: bad } })).toBe(
        'Trường Dạng bào chế không hợp lệ',
      );
    }
    // Số JSON khi tạo: pre-check jx/jxmc coi như thiếu -> thông điệp required cũ.
    expect(validateSysMedicineSubmit({ entity: { ...medicine, jx: 123 } })).toBe(
      'Vui lòng nhập Dạng bào chế',
    );
    expect(
      validateSysMedicineSubmit({
        entity: { ...medicine, jx: 123, jxmc: 'Viên Nén' },
      }),
    ).toBe('Trường Dạng bào chế không hợp lệ');
    expect(
      validateSysMedicineSubmit({ keyValue: 7, entity: { JX: 'DC 01' } }),
    ).toBe('Trường Dạng bào chế không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: { ...medicine, jx: ' JX-01/02.03 ', jxmc: 'Viên Nén Bao Phim' },
    };
    expect(validateSysMedicineSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).jx).toBe('JX-01/02.03');
    // Rỗng jx nhưng có jxmc (floating gốc) vẫn qua; thiếu cả hai khi tạo chặn như cũ.
    expect(
      validateSysMedicineSubmit({
        entity: { ...medicine, jx: '', jxmc: 'Viên Nén' },
      }),
    ).toBeNull();
    expect(
      validateSysMedicineSubmit({ entity: { ...medicine, jx: '' } }),
    ).toBe('Vui lòng nhập Dạng bào chế');
  });

  it('strict core: jx rác/số bị chặn, rỗng explicit + mã hợp lệ + jxmc khoảng trắng qua', () => {
    for (const bad of BAD) {
      expect(
        validateCoreSubmitStrict('SysMedicine_SubmitForm', {
          entity: { ypmc: 'Thuốc Mẫu', ypCode: 'YP01', jx: bad },
        }),
      ).toBe('Trường Dạng bào chế không hợp lệ');
    }
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        entity: { ypmc: 'Thuốc Mẫu', ypCode: 'YP01', jx: 123 },
      }),
    ).toBe('Trường Dạng bào chế không hợp lệ');
    const ok: Record<string, unknown> = {
      entity: {
        ypmc: 'Thuốc Mẫu',
        ypCode: 'YP01',
        jx: ' JX-01 ',
        jxmc: 'Viên Nén Bao Phim',
      },
    };
    expect(validateCoreSubmitStrict('SysMedicine_SubmitForm', ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).jx).toBe('JX-01');
    expect(
      validateCoreSubmitStrict('SysMedicine_SubmitForm', {
        entity: { ypmc: 'Thuốc Mẫu', ypCode: 'YP01', jx: '' },
      }),
    ).toBeNull();
  });
});
