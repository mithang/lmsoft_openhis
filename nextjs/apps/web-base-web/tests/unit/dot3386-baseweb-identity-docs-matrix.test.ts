import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const registryPath = join(root, 'docs/identity-sig-registry.md');
const registry = readFileSync(registryPath, 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3386 vòng 7 slice 5/6 — khóa tài liệu identitySig và ma trận:
 * registry ghi đường BFF → HOSP.API phải ký, domain phía máy chủ
 * đang kiểm chứng, biến môi trường staging/production (chỉ tên
 * biến, không giá trị secret), rotation ba pha và residual
 * BaseAPI/Manage chưa ký kèm lý do. identitySig là mục đang làm,
 * chưa live: không tự nâng PASS live, ma trận giữ nguyên
 * 112/0/1/18 trên lịch sử 131 và PASS-code 112/112 trên mẫu số
 * hiệu lực. Kế hoạch kiểm tra trực tiếp chia đúng 112 mục PASS
 * theo bảy họ trang, không trùng, không thiếu, tiến tới 100 vòng
 * review thật trước khi xóa Web MVC.
 */
describe('dot-3386 tài liệu identitySig và ma trận web-base-web', () => {
  it('registry tồn tại và ghi trạng thái đã ký ở mã nguồn, sẵn sàng live, chưa live', () => {
    expect(existsSync(registryPath)).toBe(true);
    expect(registry).toContain('ĐÃ KÝ Ở MÃ NGUỒN, SẴN SÀNG LIVE, CHƯA LIVE');
    expect(registry).toContain('dot-3394');
    expect(registry).toContain('dot-3386');
    expect(registry).toContain('9dc0a53f7');
    expect(registry).toContain('không nâng bất kỳ mục nào lên');
    expect(matrix).toContain('## Vòng 7 `identitySig`: đang làm, chưa live (dot-3386)');
    expect(matrix).toContain('không tự nâng PASS live');
  });

  it('registry ghi đủ đường BFF → HOSP.API phải ký và điều kiện kèm theo', () => {
    for (const needle of [
      'POST /api/Base/<Controller>_<Action>',
      'POST /api/Auth/GetToken',
      '`identitySig` HMAC-SHA256',
      '`bffSig` HMAC',
      'IDENTITY_SIG_INVALID',
      'identityNonce',
      'bffNonce',
      'dựng envelope và nonce mới',
      'payload từ trình duyệt không ghi đè được',
    ]) {
      expect(registry, needle).toContain(needle);
    }
  });

  it('domain ghi đúng hợp đồng phía máy chủ đang kiểm chứng', () => {
    expect(registry).toContain('ohis-next-identity:base-hosp:v2');
    expect(registry).toContain('ohis-next-gettoken:base-hosp:v1');
    // Ký domain riêng mà máy chủ chưa biết thì phải sửa verifier
    // trước khi bật kiểm chứng, không bật rồi mới xử lý.
    expect(registry).toContain('trước** khi bật biến môi trường kiểm');
  });

  it('biến môi trường staging/production chỉ ghi tên biến, không giá trị secret', () => {
    for (const name of [
      'BFF_SESSION_SECRET',
      'BFF_SESSION_SECRET_PREVIOUS',
      'HOSP_API_URL',
      'SVC_NEXTJS_ACCOUNT',
      'SVC_NEXTJS_PASSWORD',
      'IDENTITY_NONCE_REDIS_CONNECTION',
      'RedisConfig__Connection',
    ]) {
      expect(registry, name).toContain(name);
    }
    expect(registry).toContain('tuyệt đối không ghi giá trị secret');
    // Không dòng gán giá trị cho biến secret/credential trong tài liệu.
    expect(registry).not.toMatch(
      /(BFF_SESSION_SECRET|SVC_NEXTJS_PASSWORD|REDIS_PASSWORD)[A-Z_]*\s*=\s*\S+/,
    );
    expect(registry).toContain('dài tối thiểu 32 ký tự');
    expect(registry).toContain('staged legacy');
  });

  it('rotation ba pha, pha chuẩn bị không đặt PREVIOUS, tối đa 90 ngày', () => {
    expect(registry).toContain('tối đa 90 ngày');
    expect(registry).toContain('**không** đặt `*_PREVIOUS` ở pha này');
    expect(registry).toContain('phía kiểm chứng trước, phía ký sau');
    expect(registry).toContain('gỡ `*_PREVIOUS` ở mọi nơi');
    expect(registry).toContain('Rollback về pha chuẩn bị');
    expect(registry).toContain('Nghi lộ secret');
  });

  it('residual BaseAPI và Manage chưa ký kèm lý do, không ký nửa vời', () => {
    expect(registry).toContain('## Residual: BaseAPI và Manage chưa ký, và lý do');
    expect(registry).toContain('BaseAPI (cổng 7001');
    expect(registry).toContain('WebAPI.Manage (cổng 8016');
    expect(registry).toContain('không có phía kiểm');
    expect(registry).toContain('web-sett chưa ký');
  });

  it('ma trận giữ nguyên số mục, không tự nâng PASS live ở vòng 7', () => {
    const rows = [
      ...matrix.matchAll(
        /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
      ),
    ];
    expect(rows).toHaveLength(131);
    const count = (s: string) => rows.filter((r) => r[4] === s).length;
    expect(count('PASS')).toBe(112);
    expect(count('PARTIAL')).toBe(0);
    expect(count('MISSING')).toBe(1);
    expect(count('BLOCKED')).toBe(18);
    expect(matrix).toContain('PASS-code 112/112');
    expect(matrix).toContain('chưa có PASS live nào được ghi');
  });

  it('kế hoạch kiểm tra trực tiếp phủ đúng 112 mục PASS theo bảy họ trang', () => {
    const plan = matrix.slice(
      matrix.indexOf('## Kế hoạch kiểm tra trực tiếp 112 mục theo họ trang'),
      matrix.indexOf('## Tiến tới 100 vòng review'),
    );
    const familyRows = [
      ...plan.matchAll(/^\| [^|]+ \| ([\d, –-]+) \| (\d+) \|/gm),
    ];
    expect(familyRows).toHaveLength(7);
    const planned: number[] = [];
    for (const row of familyRows) {
      const items: number[] = [];
      for (const part of row[1].split(',')) {
        const range = part.trim().match(/^(\d+)–(\d+)$/);
        if (range) {
          for (let n = Number(range[1]); n <= Number(range[2]); n++) items.push(n);
        } else {
          items.push(Number(part.trim()));
        }
      }
      expect(items, row[1]).toHaveLength(Number(row[2]));
      planned.push(...items);
    }
    expect(planned).toHaveLength(112);
    expect(new Set(planned).size).toBe(112);
    const passItems = [
      ...matrix.matchAll(/^\| (\d+) \| `[^`]+` \|.*\| PASS \|/gm),
    ].map((r) => Number(r[1]));
    expect([...planned].sort((a, b) => a - b)).toEqual(passItems);
    expect(plan).toContain('10 + 13 + 16 + 25 + 20 + 15 + 13 = 112');
  });

  it('kế hoạch ghi quy tắc an toàn và cổng 100 vòng review trước khi xóa Web MVC', () => {
    for (const needle of [
      'Đăng nhập demo tối đa một lần mỗi cổng',
      'sai một lần là dừng',
      'hàng giả đánh dấu rõ',
      'desktop và mobile',
      'probe âm không chạm cơ sở dữ liệu',
      '## Tiến tới 100 vòng review',
      '100 vòng review là 100 lượt kiểm tra thật, không đếm hình thức',
      'parent verify xong mới xóa Web MVC',
    ]) {
      expect(matrix, needle).toContain(needle);
    }
  });
});
