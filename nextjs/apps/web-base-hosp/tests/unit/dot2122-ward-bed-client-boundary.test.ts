import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BED_STATUSES as SHARED_BED_STATUSES,
  bedCellsForArea as sharedBedCellsForArea,
  PatiAreaSchema as SharedPatiAreaSchema,
} from '@/lib/ward-bed-shared';
import {
  BED_STATUSES,
  bedCellsForArea,
  PatiAreaSchema,
} from '@/lib/ward-bed';

/**
 * dot-2122 (verify117): WardBedClient ('use client') từng import
 * types/hàm thuần từ ward-bed.ts (server-only -> baseapi.ts ->
 * node:crypto) nên `next build` fail UnhandledSchemeError node:crypto
 * và BUILD_ID bị xóa. Phần thuần chuyển sang ward-bed-shared.ts
 * (client-safe); ward-bed.ts re-export giữ nguyên API server/test.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const importLines = (code: string) =>
  code.split('\n').filter((l) => /^\s*(import|export)\b.*\bfrom\s+'/.test(l) || /^\s*}\s*from\s+'/.test(l));

describe('dot-2122 ward-bed client/server boundary', () => {
  it('WardBedClient chỉ import ward-bed-shared, không import ward-bed server', () => {
    const client = src('src/components/WardBedClient.tsx');
    expect(client).toContain("from '@/lib/ward-bed-shared'");
    expect(client).not.toContain("from '@/lib/ward-bed'");
  });

  it('ward-bed-shared không import node:*/baseapi/env (client-safe)', () => {
    const shared = src('src/lib/ward-bed-shared.ts');
    for (const line of importLines(shared)) {
      expect(line).not.toMatch(/node:|baseapi|\.\/env|ward-bed'/);
    }
    expect(shared).toContain("import { z } from 'zod';");
  });

  it('ward-bed re-export đúng cùng tham chiếu từ shared (semantics không đổi)', () => {
    expect(BED_STATUSES).toBe(SHARED_BED_STATUSES);
    expect(bedCellsForArea).toBe(sharedBedCellsForArea);
    expect(PatiAreaSchema).toBe(SharedPatiAreaSchema);
    // dot-2223: dòng khu phải đủ bqId/organizeId/zt theo spec.
    expect(SharedPatiAreaSchema.parse({
      bqId: 1, bqCode: '00000012', bqmc: 'Khu A', organizeId: 'org-1', py: null, zt: '1',
    })).toMatchObject({ bqCode: '00000012', bqmc: 'Khu A' });
  });
});
