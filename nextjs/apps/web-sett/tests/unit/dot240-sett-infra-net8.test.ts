import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-240: Sett.Infrastructure net8 (het CS1705 Lib.Base net8). */
const root = join(process.cwd(), '..', '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

describe('dot-240 Sett.Infrastructure net8', () => {
  it('target net8.0 + pin va transitive SqlSugarCore', () => {
    const s = read('Newtouch.Sett.Infrastructure/Newtouch.Sett.Infrastructure.csproj');
    expect(s).toContain('<TargetFramework>net8.0</TargetFramework>');
    expect(s).not.toContain('<TargetFramework>net6.0</TargetFramework>');
    expect(s).toContain('Microsoft.Bcl.Cryptography" Version="10.0.16"');
    expect(s).toContain('System.Text.Json" Version="10.0.16"');
  });
});
