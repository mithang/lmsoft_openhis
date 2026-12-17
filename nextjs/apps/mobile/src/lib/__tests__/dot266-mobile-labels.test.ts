import { BLOCKED_INTEGRATIONS, BLOCK_KIND_LABEL } from '../blocked';

describe('dot-266 nhãn mobile tiếng Việt', () => {
  it('nhãn chặn không còn identifier kỹ thuật hiển thị', () => {
    const shown = [
      ...Object.values(BLOCK_KIND_LABEL),
      ...BLOCKED_INTEGRATIONS.flatMap((item) => [item.name, item.unlock]),
    ].join('\n');
    expect(shown).not.toMatch(/JWT|BFF|AuthCenter|GetAppToken|CheckPwd|svc-nextjs|Endpoint/);
    expect(BLOCK_KIND_LABEL['BLOCKED-MOBILE-TOKEN']).toContain('mã truy cập web chỉ cấp qua máy chủ');
  });

  it('điểm cuối API cấp token dùng nhãn tiếng Việt', () => {
    const token = BLOCKED_INTEGRATIONS.find((item) => item.id === 'mobile-token');
    expect(token?.endpoint).toContain('Điểm cuối API cấp mã truy cập di động');
  });
});
