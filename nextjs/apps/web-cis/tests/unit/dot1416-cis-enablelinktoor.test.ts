import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findCisWriteAction, pickCisWriteArgs } from '@/lib/cis-write';

/**
 * dot-1416: residual dot-1406 — DelForm gốc ghi đè conflinktoOR từ cấu
 * hình EnableLinkToOR (DoctorsAdviceController.DelForm ->
 * AppConfig.Get("EnableLinkToOR") = _config[key] ?? ""), 'true' đúng chữ
 * thường mới mở nhánh xóa liên kết OR trong AdviceDel. dot-1406 bỏ field
 * FE/BFF nên nhánh OR tắt qua Next.js kể cả khi server bật cấu hình.
 * Backend CisController.Bind phải tự điền từ cấu hình server, không nhận
 * từ client. API host không gọi AppConfig.Init (chỉ CIS Web gọi) nên
 * đọc thẳng IConfiguration — API Program.cs nạp đúng appsettings CIS Web
 * + env như Web.
 */
const backend = readFileSync(
  '../../../Newtouch.HIS.CIS/Newtouch.CIS.API/Controllers/CisController.cs',
  'utf8',
);

describe('dot-1416 backend tự điền conflinktoOR từ EnableLinkToOR', () => {
  it('inject IConfiguration vào CisController', () => {
    expect(backend).toContain('using Microsoft.Extensions.Configuration;');
    expect(backend).toContain('private readonly IConfiguration _config;');
    expect(backend).toContain(
      'public CisController(TokenStore tokenStore, IServiceProvider sp, IConfiguration config)',
    );
  });

  it('Bind: conflinktoOR (string) luôn trả cấu hình server, thiếu key -> ""', () => {
    expect(backend).toContain('string.Equals(name, "conflinktoOR", StringComparison.OrdinalIgnoreCase)');
    expect(backend).toContain('return _config?["EnableLinkToOR"] ?? "";');
    // Không bịa giá trị mặc định mở nhánh OR.
    expect(backend).not.toMatch(/conflinktoOR[^\n]*=\s*"true"/);
    expect(backend).not.toContain('return "true";');
  });

  it('nhánh cấu hình đứng trước bind giá trị client/identity', () => {
    const bind = backend.slice(backend.indexOf('private object Bind('));
    const branch = bind.indexOf('if (IsServerConfigParam(p.Name) && t == typeof(string))');
    expect(branch).toBeGreaterThan(-1);
    expect(branch).toBeLessThan(bind.indexOf('if (IsIdentityParam(p.Name)'));
    expect(branch).toBeLessThan(bind.indexOf('if (prop == null'));
    // Trong nhánh không đọc prop client.
    const slice = bind.slice(branch, bind.indexOf('if (IsIdentityParam(p.Name)'));
    expect(slice).not.toContain('prop');
  });

  it('Score không thưởng điểm cho conflinktoOR client gửi kèm', () => {
    const score = backend.slice(backend.indexOf('private static int Score'));
    expect(score.indexOf('if (IsServerConfigParam(p.Name)) s += 1;'))
      .toBeLessThan(score.indexOf('args.Property(p.Name'));
  });

  it('identity/session giữ nguyên (EffOrgId/EffAccount không đổi)', () => {
    expect(backend).toContain('private string EffOrgId =>');
    expect(backend).toContain('private string EffAccount =>');
  });
});

describe('dot-1416 hợp đồng FE/BFF không đổi (dot-1406)', () => {
  it('DelForm vẫn không có field conflinktoOR, BFF vẫn bỏ giá trị tiêm', () => {
    const cfg = findCisWriteAction('chi-dinh', 'DelForm')!;
    expect(cfg.fields.map((f) => f.name)).toEqual(['yzId', 'yzlx', 'zyh', 'iszt']);
    expect(pickCisWriteArgs(cfg, { yzId: '1', conflinktoOR: 'true' })).toEqual({ yzId: '1' });
    expect(cfg.service).toBe('IDoctorserviceDmnService');
    expect(cfg.method).toBe('AdviceDel');
  });
});

describe('dot-1416 mô phỏng Bind + điều kiện AdviceDel', () => {
  // Mô phỏng đúng 2 dòng quyết định: Bind trả config ?? ""; AdviceDel chỉ
  // mở nhánh OR khi giá trị == "true" (không chuẩn hóa hoa/thường).
  const bind = (config: string | undefined, _client?: string) => config ?? '';
  const orBranch = (v: string) => v.trim() !== '' && v === 'true';

  it.each([
    [undefined, 'true', '', false], // thiếu key + client tiêm -> tắt như gốc
    ['', 'true', '', false],
    ['true', undefined, 'true', true], // server bật -> mở, FE không gửi
    ['true', 'false', 'true', true], // client không tắt được cấu hình
    ['false', 'true', 'false', false],
    ['True', undefined, 'True', false], // JSON bool -> "True", như gốc
  ])('config=%s client=%s -> bind=%s or=%s', (config, client, bound, or) => {
    expect(bind(config, client)).toBe(bound);
    expect(orBranch(bind(config, client))).toBe(or);
  });
});
