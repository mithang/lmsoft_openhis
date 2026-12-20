/**
 * dot-2082 (verify77 residual): mobile postBaseChecked ZodType<T> cũ suy
 * T thành input của guard shared-types -> ZodType<T, Def, unknown> để T
 * là OUTPUT (mẫu ApiClient.post dot-2081); probeSysUserPage total trần
 * -> int().nonnegative() fail-closed (mẫu dot-2080/2081).
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  join: (...parts: string[]) => string;
};
declare const __dirname: string;

const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'base-api.ts'), 'utf8');
const settSrc = fs.readFileSync(path.join(__dirname, '..', 'sett-api.ts'), 'utf8');

describe('dot-2082 mobile postBaseChecked + total', () => {
  it('postBaseChecked nhận schema output-type', () => {
    expect(src).toContain('dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>');
    expect(src).not.toContain('dataSchema: z.ZodType<T>)');
  });
  it('không còn total z.number() trần', () => {
    expect(src).toContain('total: z.number().int().nonnegative()');
    expect(src).not.toMatch(/total: z\.number\(\)[,}]/);
  });
  it('callBookingESB nhận schema output-type', () => {
    expect(settSrc).toContain('dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>');
    expect(settSrc).not.toContain('dataSchema: z.ZodType<T>,');
  });
});
