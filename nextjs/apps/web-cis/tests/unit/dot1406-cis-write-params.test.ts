import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CIS_WRITE_ACTIONS, findCisWriteAction, pickCisWriteArgs } from '@/lib/cis-write';

/**
 * dot-1406: rà write params web-cis vs backend CIS.API (Bind theo tên
 * interface, case-insensitive) + gốc .NET. Top-level tên/kiểu khớp hết;
 * 3 param gốc tự suy/cấu hình mà FE cho nhập + args thừa lọt BFF:
 * - DelForm conflinktoOR: controller gốc ghi đè từ EnableLinkToOR;
 *   'true' mở nhánh xóa liên kết OR trong AdviceDel.
 * - SaveYy yyId: gốc luôn ''; SaveYY DeleteById(yyId) trước khi thêm.
 * - Grouping groupNo: gốc CreateGroupNo(kh, mzh) phía server.
 * - Args ngoài allowlist (startDateTime/Iskf...) gọi thẳng BFF lọt Bind.
 */
const read = (p: string) => readFileSync(p, 'utf8');
const fields = (slug: string, action: string) =>
  findCisWriteAction(slug, action)!.fields.map((f) => f.name);

describe('dot-1406 param gốc tự suy không còn field nhập', () => {
  it('DelForm không có conflinktoOR, giữ yzId/yzlx/zyh/iszt', () => {
    expect(fields('chi-dinh', 'DelForm')).toEqual(['yzId', 'yzlx', 'zyh', 'iszt']);
  });

  it('SaveYy (2 slug) không có yyId, giữ brId/blh/zjlx/zjh', () => {
    for (const slug of ['lich-hen-phong-kham', 'dang-ky-kham']) {
      expect(fields(slug, 'SaveYy')).toEqual(['brId', 'blh', 'zjlx', 'zjh']);
      expect(fields(slug, 'CancelYy')).toEqual(['id']);
    }
  });

  it('Grouping nhập kh/mzh như gốc, không nhập groupNo', () => {
    expect(fields('truyen-dich', 'Grouping')).toEqual(['tags', 'kh', 'mzh']);
  });

  it('không action nào còn field conflinktoOR/yyId/groupNo', () => {
    const all = Object.values(CIS_WRITE_ACTIONS).flatMap((a) => a.flatMap((x) => x.fields.map((f) => f.name)));
    for (const bad of ['conflinktoOR', 'yyId', 'groupNo']) expect(all).not.toContain(bad);
  });
});

describe('dot-1406 pickCisWriteArgs chặn args tiêm qua BFF', () => {
  it('DelForm: conflinktoOR=true bị bỏ, field hợp lệ giữ nguyên', () => {
    const cfg = findCisWriteAction('chi-dinh', 'DelForm')!;
    expect(pickCisWriteArgs(cfg, { yzId: '1', zyh: '01', conflinktoOR: 'true', orgId: 'X' }))
      .toEqual({ yzId: '1', zyh: '01' });
  });

  it('SaveYy: yyId có sẵn bị bỏ (không xóa hẹn đó)', () => {
    const cfg = findCisWriteAction('dang-ky-kham', 'SaveYy')!;
    expect(pickCisWriteArgs(cfg, { yyId: 'victim', brId: 'b1', zjlx: 1 }))
      .toEqual({ brId: 'b1', zjlx: 1 });
  });

  it('StartInfusion/EndInfusion: startDateTime/endDateTime lùi giờ bị bỏ', () => {
    const start = findCisWriteAction('truyen-dich', 'StartInfusion')!;
    expect(pickCisWriteArgs(start, { tags: [1], seatNum: '3', startDateTime: '2020-01-01' }))
      .toEqual({ tags: [1], seatNum: '3' });
    const end = findCisWriteAction('truyen-dich', 'EndInfusion')!;
    expect(pickCisWriteArgs(end, { tags: [1], endDateTime: '2020-01-01' })).toEqual({ tags: [1] });
  });

  it('OrderAuditSubmitbyPat: Iskf/zxks/IsRehabAuthtoNurse bị bỏ', () => {
    const cfg = findCisWriteAction('duyet-y-lenh', 'submitOrderListbyPat')!;
    expect(pickCisWriteArgs(cfg, {
      patList: '01', Yzxz: 1, orderList: [], Iskf: true, zxks: 'K1', IsRehabAuthtoNurse: '1',
    })).toEqual({ patList: '01', Yzxz: 1, orderList: [] });
  });

  it('Grouping: groupNo client gửi bị bỏ, kh/mzh giữ', () => {
    const cfg = findCisWriteAction('truyen-dich', 'Grouping')!;
    expect(pickCisWriteArgs(cfg, { tags: [1, 2], kh: 'K', mzh: 'M', groupNo: '99' }))
      .toEqual({ tags: [1, 2], kh: 'K', mzh: 'M' });
  });

  it('args hợp lệ đầy đủ không đổi (SaveMedicalRecord)', () => {
    const cfg = findCisWriteAction('kham-benh', 'SaveMedicalRecord')!;
    const args = { jzObject: { mzh: 'M' }, xydList: [], blObject: {}, cfDto: [] };
    expect(pickCisWriteArgs(cfg, args)).toEqual(args);
  });
});

describe('dot-1406 BFF route nối pick + CreateGroupNo', () => {
  const route = read('src/app/api/cis/write/route.ts');
  it('route pick args trước validate/invoke', () => {
    expect(route).toContain('pickCisWriteArgs(cfg, parsed.data.args ?? {})');
  });
  it('Grouping suy groupNo qua CreateGroupNo(kh, mzh) rồi mới Grouping', () => {
    expect(route).toContain("invokeCis('IInfusionApp', 'CreateGroupNo', { kh, mzh }, identity)");
    expect(route).toContain('{ tags: args.tags, groupNo: groupNo.trim() }');
  });
});
