import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CIS_WRITE_ACTIONS,
  findCisWriteAction,
  validateCisWriteArgs,
} from '@/lib/cis-write';

/**
 * dot-454: BFF /api/cis/write deep-validate nested JSON entity required
 * fields. Chỉ sinh hiệu zyh/rq/sj có bằng chứng "bắt buộc" rõ trong nhãn
 * config; khóa placeholder khác không suy là bắt buộc.
 * LƯU Ý: test này viết trong lúc cổng tài nguyên đóng — CHƯA chạy,
 * queued cho controller verify (typecheck/unit/build/login/probe).
 */
describe('dot-454 CIS nested JSON validation ở BFF', () => {
  const vitals = findCisWriteAction('sinh-hieu', 'SubmitForm')!;

  it('sinh hiệu thiếu/rỗng khóa bắt buộc lồng nhau bị chặn, lỗi tiếng Việt nêu khóa', () => {
    expect(validateCisWriteArgs(vitals, { entity: { zyh: '01000', rq: '2026-12-17' } })?.error)
      .toContain('"sj"');
    expect(validateCisWriteArgs(vitals, { entity: { zyh: '  ', rq: '2026-12-17', sj: 8 } })?.error)
      .toContain('"zyh"');
    expect(validateCisWriteArgs(vitals, { entity: {} })?.error).toContain('bắt buộc');
    expect(validateCisWriteArgs(vitals, { entity: { zyh: '01000', rq: '2026-12-17', sj: { gio: 8 } } })?.error)
      .toContain('"sj"');
  });

  it('sinh hiệu hợp lệ qua validation, không mutate, khóa thừa và sj=0 không bị chặn', () => {
    const args = { entity: { zyh: '01000', rq: '2026-12-17', sj: 0, tw: 36.5 }, keyValue: '' };
    const snapshot = JSON.parse(JSON.stringify(args)) as unknown;
    expect(validateCisWriteArgs(vitals, args)).toBeNull();
    expect(args).toEqual(snapshot);
  });

  it('entity phải là đối tượng, danh sách JSON phải là mảng', () => {
    expect(validateCisWriteArgs(vitals, { entity: [] })?.error).toContain('đối tượng JSON');
    expect(validateCisWriteArgs(vitals, { entity: '{"zyh":"01000"}' })?.error).toContain('đối tượng JSON');
    const infusion = findCisWriteAction('truyen-dich', 'StartInfusion')!;
    expect(validateCisWriteArgs(infusion, { tags: { 1: true }, seatNum: '1' })?.error)
      .toContain('danh sách JSON');
    expect(validateCisWriteArgs(infusion, { tags: [1, 2], seatNum: '1' })).toBeNull();
  });

  it('required cấp trên thiếu bị chặn ở BFF; optional rỗng/null không bị chặn', () => {
    const allergy = findCisWriteAction('di-ung', 'SaveAllergyInfo')!;
    expect(validateCisWriteArgs(allergy, {})?.error).toContain('bắt buộc');
    // Payload hợp lệ đã khóa ở dot-149: placeholder còn xm/Result nhưng
    // không bắt buộc — không được chặn theo placeholder.
    expect(validateCisWriteArgs(allergy, { entity: { blh: '01000', xmmc: 'Penicillin' } })).toBeNull();

    const record = findCisWriteAction('kham-benh', 'SaveMedicalRecord')!;
    expect(validateCisWriteArgs(record, { jzObject: {}, blObject: {}, xydList: null })).toBeNull();
  });

  it('mọi field json có placeholder contract [ hoặc { để suy hình dạng', () => {
    for (const [slug, actions] of Object.entries(CIS_WRITE_ACTIONS)) {
      for (const a of actions) {
        for (const f of a.fields.filter((x) => x.type === 'json')) {
          expect(f.placeholder?.trim(), `${slug}/${a.action}/${f.name}`).toMatch(/^[[{]/);
        }
      }
    }
  });

  it('route BFF gọi validateCisWriteArgs và trả 400 trước khi invoke', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/cis/write/route.ts'), 'utf8',
    );
    expect(route).toContain('validateCisWriteArgs(cfg, parsed.data.args ?? {})');
    expect(route.indexOf('validateCisWriteArgs(cfg')).toBeLessThan(route.indexOf('invokeCis('));
    expect(route).toContain('status: 400');
  });
});
