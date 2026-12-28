import { describe, expect, it } from 'vitest';
import {
  buildExpertPayload,
  expertSelectionFromRows,
} from '@/app/he-thong/tu-van/consult';

/**
 * dot-2981 (review170 slice5b, respawn dot-2977): audit tick-san
 * Consult so goc ConsultController.GetExpertListByDept (Web MVC)
 * + HOSP.API Consult_GetExpertListByDept + ExpertForm.cshtml:
 * - Goc: moi dong list la 1 Node id=value=gh, text=name,
 *   parentId=null, isexpand/complete/showcheck=true,
 *   hasChildren=false, img/Ex1/Code/Ex3=null va
 *   checkstate = list.Count(t => t.gh == item.gh) — tuc
 *   checkstate LUON bang so dong trung gh trong cung payload.
 *   wdtree getCheckedNodes() chi lay checkstate==1: gh duy nhat
 *   tick san, gh trung >=2 dong checkstate>=2 half khong tick
 *   (dot-2968 da khoi phuc tick san/half).
 * - Lech con lai o base cdfde5052: expertSelectionFromRows chi
 *   doc checkstate tung dong, khong doi chieu so dong trung.
 *   Payload trung gh ma checkstate=1 (goc khong bao gio sinh)
 *   van tick san -> bam Tao tao phong cho nguoi goc de half;
 *   dong duy nhat checkstate>=2 thanh half gia; tron 1+2 thi
 *   picked thang half. Du lieu lan/cat dong bi che thay vi
 *   fail-closed nhu tien le dot-2586/2588/2968.
 * - Senior tu approve (6 buoc trong report slice5b): bat
 *   checkstate == so dong trung gh (exact, nhu Count C#) cho
 *   moi dong, lech la MALFORMED; isexpand/complete=false hoac
 *   img/Ex1/Code/Ex3 co gia tri (Node goc co dinh true/null)
 *   cung MALFORMED khi hien dien. Khong suy tick tu so dong
 *   bo qua checkstate (che payload bi cat/lan), khong doi UI/
 *   payload/API. Mock thuan: khong DB, khong login, khong ghi.
 */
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
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
  ...over,
});

describe('dot2981 expertSelectionFromRows checkstate == Count(trung gh) goc', () => {
  it('dung goc: duy nhat tick san, trung 2/3 dong half khong tick, payload chi nguoi tick', () => {
    const sel = expertSelectionFromRows([
      row('BS01', 'BS Mot', 1),
      row('BS02', 'BS Hai', 2),
      row('BS02', 'BS Hai', 2),
      row('BS03', 'BS Ba', 3),
      row('BS03', 'BS Ba', 3),
      row('BS03', 'BS Ba', 3),
    ]);
    expect(sel.experts.map((e) => e.gh)).toEqual(['BS01', 'BS02', 'BS03']);
    expect(sel.initialPicked).toEqual(['BS01']);
    expect(sel.halfPicked).toEqual(['BS02', 'BS03']);
    expect(buildExpertPayload('K01', sel.experts, sel.initialPicked)).toEqual({
      expert: 'BS01',
      ksCode: 'K01',
    });
  });

  it('fail-closed: trung gh checkstate=1 khong duoc tick san nhu goc half', () => {
    expect(() =>
      expertSelectionFromRows([
        row('BS01', 'BS Mot', 1),
        row('BS01', 'BS Mot', 1),
      ]),
    ).toThrow(/không đúng định dạng/);
  });

  it('fail-closed: dong duy nhat checkstate>=2 la half gia, goc luon tick san', () => {
    expect(() => expertSelectionFromRows([row('BS01', 'BS Mot', 2)])).toThrow(
      /không đúng định dạng/,
    );
    expect(() => expertSelectionFromRows([row('BS01', 'BS Mot', 3)])).toThrow(
      /không đúng định dạng/,
    );
  });

  it('fail-closed: tron checkstate 1+2 / 2+3 / checkstate vuot so dong', () => {
    expect(() =>
      expertSelectionFromRows([
        row('BS01', 'BS Mot', 2),
        row('BS01', 'BS Mot', 1),
      ]),
    ).toThrow(/không đúng định dạng/);
    expect(() =>
      expertSelectionFromRows([
        row('BS01', 'BS Mot', 3),
        row('BS01', 'BS Mot', 3),
      ]),
    ).toThrow(/không đúng định dạng/);
    expect(() =>
      expertSelectionFromRows([
        row('BS01', 'BS Mot', '2'),
        row('BS01', 'BS Mot', '2'),
        row('BS02', 'BS Hai', '1'),
      ]),
    ).not.toThrow();
  });

  it('fail-closed: Node goc co dinh isexpand/complete=true, img/Ex1/Code/Ex3=null', () => {
    for (const over of [
      { isexpand: false },
      { complete: false },
      { img: 'x.png' },
      { Ex1: 'lan' },
      { Code: 'BS99' },
      { Ex3: 'lan' },
    ]) {
      expect(() =>
        expertSelectionFromRows([row('BS01', 'BS Mot', 1, over)]),
      ).toThrow(/không đúng định dạng/);
    }
  });
});
