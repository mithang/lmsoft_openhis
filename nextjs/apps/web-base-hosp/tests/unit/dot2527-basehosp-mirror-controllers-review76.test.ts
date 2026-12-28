import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2527 review76 (X-31): 12 class controller mirror Areas↔Controllers
 * của HOSP.Web. Test parse code C# thật (không chép số liệu): khóa danh
 * sách cặp, action chênh lệch từng phía, hợp 59 action đã phủ khóa
 * allowlist BFF + route HOSP.API (trừ đúng 5 view action), và danh sách
 * 13 action chung lệch thân / 16 giống hệt. Docs:
 * docs/mirror-controllers-matrix.md — code đổi mà không cập nhật
 * docs+test cùng lúc thì FAIL có chủ đích. Không tự promote X-31.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const webRoot = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const apiControllers = join(
  repoRoot,
  'Newtouch.HIS.Base',
  'Newtouch.HIS.Base.HOSP.API',
  'Controllers',
);
const docs = readFileSync(
  join(appRoot, 'docs', 'mirror-controllers-matrix.md'),
  'utf8',
);

function controllerFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...controllerFiles(full));
    else if (entry.name.endsWith('Controller.cs')) out.push(full);
  }
  return out;
}

interface Parsed {
  actions: string[];
  bodies: Map<string, string>;
}

function parseController(file: string): Parsed {
  const src = readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  const actions: string[] = [];
  const bodies = new Map<string, string>();
  const re =
    /public\s+(?:virtual\s+|override\s+|async\s+|static\s+|sealed\s+)*(?:IActionResult|JsonResult)\s+(\w+)\s*\([^)]*\)\s*\{/g;
  for (const match of src.matchAll(re)) {
    const name = match[1];
    actions.push(name);
    let depth = 1;
    let i = (match.index ?? 0) + match[0].length;
    const start = i;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth += 1;
      else if (src[i] === '}') depth -= 1;
      i += 1;
    }
    bodies.set(name, src.slice(start, i - 1).replace(/\s+/g, ''));
  }
  return { actions, bodies };
}

const areaFiles = new Map<string, string>();
const ctrlFiles = new Map<string, string>();
for (const file of controllerFiles(webRoot)) {
  const name = file
    .split('/')
    .pop()!
    .replace(/Controller\.cs$/, '');
  if (file.includes('/Areas/')) areaFiles.set(name, file);
  else if (file.includes('/Controllers/')) ctrlFiles.set(name, file);
}
const pairNames = [...areaFiles.keys()]
  .filter((name) => ctrlFiles.has(name))
  .sort();

/** Chênh lệch đã ghi trong docs: [chỉ Areas, chỉ Controllers]. */
const EXPECTED_DIFF: Record<string, [string[], string[]]> = {
  Duty: [['GetFormJson', 'SubmitForm'], ['GetDutyList']],
  ItemsData: [[], []],
  ItemsType: [['GetFormJson', 'GetTreeSelectJson', 'SubmitForm'], []],
  Organize: [
    ['GetGridJson'],
    [
      'DeleteForm',
      'GetChildTreeSelectJson',
      'GetTreeGridJson',
      'GetTreeSelectJson',
    ],
  ],
  SysDiagnosis: [
    [],
    ['SurSubmitForm', 'Surgery', 'SurgeryFrom', 'SurgeryUpGetGridJson'],
  ],
  SysMedicineClassification: [['GetFormJson', 'submitForm'], []],
  SysMedicineFormulation: [
    [
      'CorrelationUsage',
      'GetDosageTree',
      'GetFormJson',
      'submitForm',
      'submitUsage',
    ],
    ['GetListSelectJson'],
  ],
  SysMedicineUnit: [['GetFormJson', 'submitForm'], ['GetListSelectJson']],
  SysMedicineUsage: [
    ['DeleteForm', 'Form', 'GetFormJson', 'SubmitForm'],
    [],
  ],
  SysNation: [[], []],
  SysNationality: [[], []],
  SysTCMSyndrome: [[], []],
};

/** 5 view action không có khóa API, đã có bề mặt Next (xem docs). */
const VIEW_ACTIONS = [
  'SysDiagnosis_Surgery',
  'SysDiagnosis_SurgeryFrom',
  'SysMedicineFormulation_CorrelationUsage',
  'SysMedicineUsage_Form',
  'SysMedicineUsage_Index',
];

/** 13 action chung lệch thân giữa hai phía (residual ngữ nghĩa gộp). */
const BODY_DIFF = [
  'ItemsData_GetGridJson',
  'ItemsData_GetSelectJson',
  'ItemsData_SubmitForm',
  'ItemsType_GetTreeJson',
  'Organize_GetAuthOrganizeList',
  'Organize_SubmitForm',
  'SysDiagnosis_GetGridJson',
  'SysDiagnosis_SubmitForm',
  'SysDiagnosis_SurgeryGetGridJson',
  'SysMedicineFormulation_GetGridJson',
  'SysMedicineUnit_GetGridJson',
  'SysTCMSyndrome_GetGridJson',
  'SysTCMSyndrome_SubmitForm',
];

const pairs = pairNames.map((name) => ({
  name,
  area: parseController(areaFiles.get(name)!),
  ctrl: parseController(ctrlFiles.get(name)!),
}));

describe('dot-2527 mirror controllers Areas↔Controllers (X-31)', () => {
  it('đúng 12 cặp mirror, tổng Areas 48 / Controllers 40 / hợp 59', () => {
    expect(pairNames).toEqual(Object.keys(EXPECTED_DIFF).sort());
    const areaTotal = pairs.reduce((n, p) => n + p.area.actions.length, 0);
    const ctrlTotal = pairs.reduce((n, p) => n + p.ctrl.actions.length, 0);
    const unionTotal = pairs.reduce(
      (n, p) => n + new Set([...p.area.actions, ...p.ctrl.actions]).size,
      0,
    );
    expect(areaTotal).toBe(48);
    expect(ctrlTotal).toBe(40);
    expect(unionTotal).toBe(59);
    // Không action trùng tên trong cùng một class (parse không đếm đôi).
    for (const p of pairs) {
      expect(new Set(p.area.actions).size).toBe(p.area.actions.length);
      expect(new Set(p.ctrl.actions).size).toBe(p.ctrl.actions.length);
    }
  });

  it('chênh lệch từng cặp khớp bảng docs (chỉ-Areas 19, chỉ-Controllers 11)', () => {
    let onlyArea = 0;
    let onlyCtrl = 0;
    for (const p of pairs) {
      const areaSet = new Set(p.area.actions);
      const ctrlSet = new Set(p.ctrl.actions);
      const diffArea = p.area.actions.filter((a) => !ctrlSet.has(a)).sort();
      const diffCtrl = p.ctrl.actions.filter((a) => !areaSet.has(a)).sort();
      expect([diffArea, diffCtrl], p.name).toEqual(EXPECTED_DIFF[p.name]);
      onlyArea += diffArea.length;
      onlyCtrl += diffCtrl.length;
      expect(docs).toContain(p.name);
      for (const action of [...diffArea, ...diffCtrl]) {
        expect(docs, `${p.name}.${action}`).toContain(action);
      }
    }
    expect(onlyArea).toBe(19);
    expect(onlyCtrl).toBe(11);
  });

  it('hợp action đã phủ allowlist BFF + route API, trừ đúng 5 view action', () => {
    const allow = new Set(
      [...Object.keys(BASE_READ_ACTIONS), ...Object.keys(BASE_WRITE_ACTIONS)]
        .map((k) => k.toLowerCase()),
    );
    const apiRoutes = new Set<string>();
    for (const entry of readdirSync(apiControllers)) {
      if (!entry.endsWith('.cs')) continue;
      const src = readFileSync(join(apiControllers, entry), 'utf8');
      for (const m of src.matchAll(/\[Http(?:Post|Get)\("(\w+)"\)\]/g)) {
        apiRoutes.add(m[1].toLowerCase());
      }
    }
    const uncovered: string[] = [];
    for (const p of pairs) {
      const union = new Set([...p.area.actions, ...p.ctrl.actions]);
      for (const action of union) {
        // submitForm/submitUsage gốc viết thường, khóa đã chuẩn hóa hoa.
        const key = `${p.name}_${action}`.toLowerCase();
        if (!allow.has(key) || !apiRoutes.has(key)) {
          uncovered.push(`${p.name}_${action}`);
        }
      }
    }
    expect(uncovered.sort()).toEqual([...VIEW_ACTIONS].sort());
    for (const view of VIEW_ACTIONS) expect(docs).toContain(view);
  });

  it('action chung 29: đúng 13 lệch thân đã ghi, 16 còn lại giống hệt', () => {
    const diff: string[] = [];
    let common = 0;
    for (const p of pairs) {
      for (const action of p.area.actions) {
        if (!p.ctrl.bodies.has(action)) continue;
        common += 1;
        if (p.area.bodies.get(action) !== p.ctrl.bodies.get(action)) {
          diff.push(`${p.name}_${action}`);
        }
      }
    }
    expect(common).toBe(29);
    expect(diff.sort()).toEqual([...BODY_DIFF].sort());
    for (const key of BODY_DIFF) expect(docs).toContain(key);
  });

  it('docs ghi tổng số và residual xóa Web MVC hai phía cùng lúc', () => {
    for (const needle of [
      '**12** cặp mirror',
      '**48**',
      '**40**',
      '**59**',
      '**54/59**',
      '**5/59**',
      '16 giống hệt, 13 lệch thân',
      'cả hai phía mirror',
    ]) {
      expect(docs).toContain(needle);
    }
  });
});
