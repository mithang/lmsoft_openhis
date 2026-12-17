import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const VISITED = [
  'src/app/page.tsx',
  'src/app/ho-so/page.tsx',
  'src/app/don-xin/page.tsx',
  'src/app/hang-muc/page.tsx',
  '../web-base-hosp/src/app/page.tsx',
  '../web-base-hosp/src/app/du-lieu-co-ban/thuoc/page.tsx',
  '../web-base-hosp/src/app/du-lieu-co-ban/danh-muc-thu-phi/page.tsx',
  '../web-base-hosp/src/app/to-chuc/khoa-phong/page.tsx',
  '../web-base-web/src/app/page.tsx',
  '../web-base-web/src/app/danh-muc-thuoc/page.tsx',
  '../web-base-web/src/app/du-lieu-co-ban/khoa/page.tsx',
  '../web-base-web/src/app/du-lieu-co-ban/sys-items/page.tsx',
  '../web-sso/src/app/quan-tri/vai-tro/page.tsx',
  '../web-sso/src/app/quan-tri/nguoi-dung/page.tsx',
  '../web-sso/src/app/quan-tri/thong-bao/page.tsx',
];

const BANNED = [
  'domain service',
  'app-token',
  'qua BFF',
  'BFF đã lọc',
  'POST api/',
  'GET /api/',
  '.NET Base',
  'cổng 8016',
  'cổng 5320',
  'MsgQueue',
  'AllowAnonymous',
  'server-side',
  'SysChargeItemVO',
  'Đọc/ghi thật qua API gốc trên HOSP.API',
];

describe('dot-300 rà luồng MRQC/Base/SSO', () => {
  it('trang chính đã rà không hiện identifier kỹ thuật trong chuỗi hiển thị', () => {
    for (const rel of VISITED) {
      const displayed = read(rel)
        .split('\n')
        .filter((line) => !/^\s*(\*|\/\/)/.test(line))
        .join('\n');
      for (const banned of BANNED) {
        expect(displayed, `${rel} còn "${banned}"`).not.toContain(banned);
      }
    }
  });

  it('mô tả nguồn dữ liệu dùng tiếng Việt', () => {
    expect(read('src/app/ho-so/page.tsx')).toContain(
      'dữ liệu thật từ hệ thống gốc',
    );
    expect(
      read('../web-base-web/src/app/du-lieu-co-ban/sys-items/page.tsx'),
    ).toContain('source="Dữ liệu thật từ hệ thống gốc."');
    expect(read('../web-sso/src/app/quan-tri/vai-tro/page.tsx')).toContain(
      'dữ liệu thật từ hệ thống gốc',
    );
  });
});
