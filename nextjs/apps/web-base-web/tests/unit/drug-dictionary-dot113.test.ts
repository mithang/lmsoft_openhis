import { describe, expect, it } from 'vitest';
import { DrugFormulationUsageSchema, DrugUsageSchema } from '@his-next/shared-types';
import { DRUG_USAGE_BFF_ROWS, extractCatalogRows, splitLinkedUsageCodes } from '@/lib/drug-dictionary';
import { DRUG_FORMULATION_SAMPLES, DRUG_USAGE_SAMPLES } from '../fixtures/dot-113/drug-dictionary-fixtures';

/**
 * dot-113 — unit test bảng cách dùng thuốc + dạng bào chế (#125, Base Web).
 * Fixture là dòng THẬT từ probe sống 2026-12-14 (probe125.py, BaseAPI 7001
 * AllowAnonymous, không token). Số dòng probe-gate: cách dùng 43, dạng bào chế 36.
 */

describe('DrugUsageSchema — parse đúng sample thật từ probe dot-113', () => {
  it('parse 2 dòng cách dùng thật (yplx 2 đông y + 1 tây; py có khoảng trắng cuối vẫn giữ)', () => {
    const parsed = DRUG_USAGE_SAMPLES.map((r) => DrugUsageSchema.parse(r));
    expect(parsed.map((r) => r.yfCode)).toEqual(['00001', '5']);
    expect(parsed.map((r) => r.yfmc)).toEqual(['Sac truoc', 'Dung thuoc hit']);
    expect(parsed.map((r) => r.yplx)).toEqual(['2', '1']);
    expect(parsed[1].py).toBe('XRYY ');
    expect(parsed[1].lastModifyTime).toBeNull();
  });

  it('yplx chỉ có "1"/"2" trong dữ liệu thật (30 tây / 13 đông y trên 43 dòng probe)', () => {
    for (const r of DRUG_USAGE_SAMPLES) {
      expect(['1', '2']).toContain(DrugUsageSchema.parse(r).yplx);
    }
  });
});

describe('DrugFormulationUsageSchema — response CHỈ có 3 field', () => {
  it('parse 2 dòng dạng bào chế thật (jxCode + yfCode chuỗi mã + zt)', () => {
    const parsed = DRUG_FORMULATION_SAMPLES.map((r) => DrugFormulationUsageSchema.parse(r));
    expect(parsed.map((r) => r.jxCode)).toEqual(['1', '33']);
    expect(parsed.every((r) => r.zt === '1')).toBe(true);
  });

  it('schema KHÔNG có jxmc — tên dạng bào chế không nằm trong response AllowAnonymous', () => {
    const parsed = DrugFormulationUsageSchema.parse(DRUG_FORMULATION_SAMPLES[0]);
    expect('jxmc' in parsed).toBe(false);
  });
});

describe('splitLinkedUsageCodes — tách chuỗi mã cách dùng liên hệ', () => {
  it('jxCode 1: chuỗi 27 mã → đúng 27 mã, giữ thứ tự, giữ "008" nguyên dạng', () => {
    const codes = splitLinkedUsageCodes(DRUG_FORMULATION_SAMPLES[0].yfCode);
    expect(codes).toHaveLength(27);
    expect(codes.slice(0, 3)).toEqual(['5', '402', '601']);
    expect(codes).toContain('008');
    expect(codes[codes.length - 1]).toBe('613');
  });

  it('jxCode 33: chuỗi 13 mã gồm cả mã 5 chữ số 00001 khớp mã cách dùng thật', () => {
    const codes = splitLinkedUsageCodes(DRUG_FORMULATION_SAMPLES[1].yfCode);
    expect(codes).toHaveLength(13);
    expect(codes.slice(0, 3)).toEqual(['00001', '00002', '00003']);
    expect(codes).toContain('00000011');
  });

  it('khử trùng + bỏ rỗng/khoảng trắng, null/undefined → []', () => {
    expect(splitLinkedUsageCodes('5, 5 ,,402, 402')).toEqual(['5', '402']);
    expect(splitLinkedUsageCodes('')).toEqual([]);
    expect(splitLinkedUsageCodes(null)).toEqual([]);
    expect(splitLinkedUsageCodes(undefined)).toEqual([]);
  });
});

describe('extractCatalogRows — CatalogClient chấp nhận cả 2 dạng body BFF', () => {
  it('dạng mảng (drug-formulations) → passthrough', () => {
    expect(extractCatalogRows({ ok: true, data: DRUG_FORMULATION_SAMPLES })).toEqual(DRUG_FORMULATION_SAMPLES);
  });

  it('dạng phân trang (drug-usage: data.rows) → trích rows', () => {
    const body = { ok: true, pagedByBff: true, data: { rows: DRUG_USAGE_SAMPLES, total: 43, page: 1, records: 43 } };
    expect(extractCatalogRows(body)).toEqual(DRUG_USAGE_SAMPLES);
  });

  it('không phải danh sách → null (CatalogClient báo lỗi trung thực)', () => {
    expect(extractCatalogRows({ ok: true, data: { total: 0 } })).toBeNull();
    expect(extractCatalogRows({ ok: false, error: 'x' })).toBeNull();
    expect(extractCatalogRows(null)).toBeNull();
    expect(extractCatalogRows('chuoi')).toBeNull();
  });

  it('DRUG_USAGE_BFF_ROWS = 1000 phủ hết danh sách thật trong 1 lần gọi (vòng 17 S1: trần 50 cắt cụt lặng khi dữ liệu vượt mẫu 43 dòng)', () => {
    expect(DRUG_USAGE_BFF_ROWS).toBe(1000);
    expect(DRUG_USAGE_BFF_ROWS).toBeGreaterThanOrEqual(43);
  });
});
