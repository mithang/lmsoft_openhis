import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildRecordContentEnvelope,
  EMR_RECORD_TOKEN_TYPE,
  RecordContentSchema,
  sanitizeRecordHtml,
} from '@/lib/emr-record-content';
import { buildFullPreviewHref, XEM_TRUOC_FULL_BFF } from '@/lib/ho-so-xem-truoc';

/**
 * Vòng 18 S5 — mục 5 MedicalCenter/PreView toàn văn hồ sơ.
 * Gốc: Index chọn dòng cây (BlId/Bllx/Zyh/Mblj) -> FileOpen(Mblj) ->
 * DCSoft LoadDocumentFromFile đọc file XML -> xem trước khi in.
 * Đường đọc tương đương đã có: EMR.API GetRecordContent(blid,bllx,zyh)
 * đọc file HTML cùng văn bản (blxtml/blxtmc_yj) với kiểm tra quan hệ
 * hồ sơ theo tổ chức + số nhập viện. BFF web-mrqc gọi đường đó bằng
 * tài khoản dịch vụ (TokenType=EMR, mẫu web-emr dot-145).
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('r18-s5: envelope GetRecordContent không bị payload ghi đè identity', () => {
  it('TokenType EMR, identity/tổ chức từ phiên, blid/bllx/zyh nguyên văn đã trim ở route', () => {
    const env = buildRecordContentEnvelope(
      { blid: 'bl-1', bllx: '101', zyh: '01000' },
      'tok',
      { userCode: '000000', rygh: '000000' },
      'org-1',
      new Date('2027-01-01T09:00:00+07:00'),
    );
    expect(EMR_RECORD_TOKEN_TYPE).toBe('EMR');
    expect(env).toMatchObject({
      AppId: 'His.NextJS',
      OrganizeId: 'org-1',
      Token: 'tok',
      TokenType: 'EMR',
      userCode: '000000',
      rygh: '000000',
      blid: 'bl-1',
      bllx: '101',
      zyh: '01000',
    });
    expect(String(env.Timestamp)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });
});

describe('r18-s5: schema toàn văn fail-closed', () => {
  it('html chuỗi + meta object mới qua; thiếu/null/sai kiểu bị chặn', () => {
    expect(RecordContentSchema.safeParse({ html: '<p>Hồ sơ</p>', meta: { blid: 'b1' } }).success).toBe(true);
    expect(RecordContentSchema.safeParse({ html: '', meta: {} }).success).toBe(true);
    expect(RecordContentSchema.safeParse({ html: null, meta: {} }).success).toBe(false);
    expect(RecordContentSchema.safeParse({ meta: {} }).success).toBe(false);
    expect(RecordContentSchema.safeParse({ html: '<p>x</p>', meta: null }).success).toBe(false);
    expect(RecordContentSchema.safeParse(null).success).toBe(false);
  });
});

describe('r18-s5: sanitize HTML văn bản trước khi trả browser', () => {
  it('gỡ script/iframe/form/style, thuộc tính sự kiện và javascript:; giữ nội dung', () => {
    const dirty =
      '<p onclick="x()">Hồ sơ bệnh án</p><script>alert(1)</script>' +
      '<iframe src="https://evil.example"></iframe><style>body{display:none}</style>' +
      '<a href="javascript:alert(1)">bấm</a><img src=x onerror=alert(1)>';
    const clean = sanitizeRecordHtml(dirty);
    expect(clean).toContain('Hồ sơ bệnh án');
    expect(clean.toLowerCase()).not.toContain('<script');
    expect(clean.toLowerCase()).not.toContain('<iframe');
    expect(clean.toLowerCase()).not.toContain('<style');
    expect(clean.toLowerCase()).not.toContain('onclick');
    expect(clean.toLowerCase()).not.toContain('onerror');
    expect(clean.toLowerCase()).not.toContain('javascript:');
  });
});

describe('r18-s5: link xem toàn văn từ dòng cây', () => {
  it('chỉ dòng văn bản có BlId mới có link; dòng gốc/trống thì không', () => {
    expect(buildFullPreviewHref({ BlId: 'bl-1', Bllx: '101', Zyh: '01000', IsRoot: '0' })).toBe(
      '/ho-so/xem-truoc?zyh=01000&blid=bl-1&bllx=101#toan-van',
    );
    expect(buildFullPreviewHref({ BlId: '', Bllx: '1', Zyh: '', IsRoot: '1' })).toBeNull();
    expect(buildFullPreviewHref({ BlId: null, Bllx: '101', Zyh: '01000', IsRoot: '0' })).toBeNull();
    expect(buildFullPreviewHref({ BlId: 'bl-1', Bllx: '101', Zyh: '  ', IsRoot: '0' })).toBeNull();
  });

  it('BFF toàn văn đúng route mới và trang không còn BlockedPanel toàn văn', () => {
    expect(XEM_TRUOC_FULL_BFF).toBe('/api/qc/toan-van-ho-so');
    const page = read('app/ho-so/xem-truoc/page.tsx');
    expect(page).not.toContain('BlockedPanel');
    expect(page).toContain('ToanVanHoSo');
    const route = read('app/api/qc/toan-van-ho-so/route.ts');
    expect(route).toContain("hasInvalidQueryParams(sp, ['blid', 'bllx', 'zyh'])");
    expect(route).toContain('requireApiOperator');
  });
});
