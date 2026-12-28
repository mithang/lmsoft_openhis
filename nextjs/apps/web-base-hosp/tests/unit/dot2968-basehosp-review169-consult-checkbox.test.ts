import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  buildExpertPayload,
  expertSelectionFromRows,
  expertsFromRows,
  fetchExpertSelection,
  type ConsultFetch,
} from '@/app/he-thong/tu-van/consult';

/**
 * dot-2968 (review169 slice3): audit checkbox chon chuyen gia
 * Consult so goc ConsultController.GetExpertListByDept +
 * ExpertForm.cshtml (wdtree tree.js):
 * - Goc: checkstate = Count(trung gh trong list); wdtree
 *   getCheckedNodes() chi lay showcheck && checkstate==1, click
 *   toggle checkstate !=1 -> 1. Chuyen gia duy nhat luon
 *   checkstate=1 = TICK SAN khi mo form, bam Tao ngay tao phong
 *   cho tat ca (da co thi backend continue). Trung gh >=2 dong
 *   checkstate>=2 = half, KHONG nam getCheckedNodes.
 * - Next truoc dot-2968 bo qua checkstate, picked=[] khi mo
 *   panel: 0 chon, bam Tao ra loi — lech goc, de thieu chuyen
 *   gia khi tao hang loat. Senior tu approve: khoi phuc tick
 *   san checkstate==1 + half indeterminate cho trung gh, ghi
 *   ro trong legend de khong tao hang loat ngoai y muon; van
 *   invalid-first khi bo tick het (0 POST), 44px/label giu.
 * - Fail-closed shape bo sung: showcheck=false (goc khong render
 *   checkbox, getCheckedNodes loai), parentId/hasChildren/
 *   ChildNodes la (Node goc phang parentId=null), trung gh
 *   khac hoa/thuong (cung nhan vien SQL CI, BFF dedupe CI —
 *   2 checkbox mot nguoi dem chon sai) deu MALFORMED.
 * - expertsFromRows giu nguyen shape {gh,name} (lock cu).
 */
const root = join(__dirname, '..', '..');
const client = readFileSync(
  join(root, 'src/app/he-thong/tu-van/ConsultClient.tsx'),
  'utf8',
);

const row = (gh: string, name: string, checkstate: unknown = 1, over = {}) => ({
  id: gh,
  text: name,
  value: gh,
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate,
  hasChildren: false,
  ...over,
});

describe('dot2968 expertSelectionFromRows (checkstate goc)', () => {
  it('chuyen gia duy nhat checkstate=1 tick san tat ca nhu wdtree getCheckedNodes', () => {
    const sel = expertSelectionFromRows([
      row('BS01', 'BS Mot'),
      row('BS02', 'BS Hai'),
    ]);
    expect(sel.experts).toEqual([
      { gh: 'BS01', name: 'BS Mot' },
      { gh: 'BS02', name: 'BS Hai' },
    ]);
    expect(sel.initialPicked).toEqual(['BS01', 'BS02']);
    expect(sel.halfPicked).toEqual([]);
    // Payload khi bam Tao ngay (khong cham checkbox) = csv tat ca nhu goc.
    expect(buildExpertPayload('K01', sel.experts, sel.initialPicked)).toEqual({
      expert: 'BS01,BS02',
      ksCode: 'K01',
    });
  });

  it('trung gh checkstate>=2: gop 1 option, half, khong tick san', () => {
    const sel = expertSelectionFromRows([
      row('BS01', 'BS Mot', 2),
      row('BS01', 'BS Mot', 2),
      row('BS02', 'BS Hai', 1),
    ]);
    expect(sel.experts).toEqual([
      { gh: 'BS01', name: 'BS Mot' },
      { gh: 'BS02', name: 'BS Hai' },
    ]);
    expect(sel.initialPicked).toEqual(['BS02']);
    expect(sel.halfPicked).toEqual(['BS01']);
  });

  it('expertsFromRows giu shape cu {gh,name}; rong hop le', () => {
    expect(expertsFromRows([row('BS01', 'BS Mot')])).toEqual([
      { gh: 'BS01', name: 'BS Mot' },
    ]);
    expect(expertSelectionFromRows([])).toEqual({
      experts: [],
      initialPicked: [],
      halfPicked: [],
    });
  });

  it('fail-closed: showcheck=false / parentId la / hasChildren / ChildNodes', () => {
    expect(() =>
      expertSelectionFromRows([row('BS01', 'BS Mot', 1, { showcheck: false })]),
    ).toThrow(/không đúng định dạng/);
    expect(() =>
      expertSelectionFromRows([row('BS01', 'BS Mot', 1, { parentId: 'K01' })]),
    ).toThrow(/không đúng định dạng/);
    expect(() =>
      expertSelectionFromRows([row('BS01', 'BS Mot', 1, { hasChildren: true })]),
    ).toThrow(/không đúng định dạng/);
    expect(() =>
      expertSelectionFromRows([
        row('BS01', 'BS Mot', 1, { ChildNodes: [row('BS02', 'BS Hai')] }),
      ]),
    ).toThrow(/không đúng định dạng/);
  });

  it('fail-closed: trung gh khac hoa/thuong la cung mot nhan vien', () => {
    expect(() =>
      expertSelectionFromRows([row('BS01', 'BS Mot'), row('bs01', 'BS Mot')]),
    ).toThrow(/không đúng định dạng/);
  });

  it('fetchExpertSelection GET dung action/ksCode, thieu khoa khong goi', async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: [row('BS01', 'BS Mot')] }),
    })) as unknown as ConsultFetch;
    await expect(fetchExpertSelection(fetchFn, 'K01')).resolves.toEqual({
      experts: [{ gh: 'BS01', name: 'BS Mot' }],
      initialPicked: ['BS01'],
      halfPicked: [],
    });
    expect(fetchFn).toHaveBeenCalledWith(
      '/api/base?action=Consult_GetExpertListByDept&ksCode=K01',
      { headers: { accept: 'application/json' } },
    );
    await expect(fetchExpertSelection(fetchFn, ' ')).rejects.toThrow(
      'Vui lòng chọn khoa.',
    );
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('dot2968 ConsultClient tick san + a11y checkbox', () => {
  it('mo panel nap initialPicked/halfPicked, khong con picked rong sau khi tai xong', () => {
    expect(client).toContain('fetchExpertSelection(browserFetch, dept.code)');
    expect(client).toContain('setPicked(selection.initialPicked)');
    expect(client).toContain('setHalfPicked(selection.halfPicked)');
    expect(client).toContain('dot-2968');
  });

  it('checkbox 44px + label + aria-label + indeterminate half, toggle xoa half', () => {
    expect(client).toContain(
      'className="h-11 w-11 shrink-0 p-2.5 accent-teal-700"',
    );
    expect(client).toContain(
      '<label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-900">',
    );
    expect(client).toContain(
      'aria-label={`Chọn chuyên gia ${expert.name} (${expert.gh})`}',
    );
    expect(client).toContain('el.indeterminate =');
    expect(client).toContain('halfPicked.includes(expert.gh)');
    expect(client).toContain(
      'setHalfPicked((prev) => prev.filter((gh) => gh !== expert.gh))',
    );
  });

  it('legend ghi ro tick san nhu ban goc + bo tick nguoi khong tao', () => {
    expect(client).toContain('được chọn sẵn như bản gốc');
    expect(client).toContain('bỏ tick người không tạo');
    expect(client).toContain('Đã chọn {picked.length} chuyên gia.');
  });
});
