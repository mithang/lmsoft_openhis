import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1342 (xếp chồng dot-1311): ackMessage không in key thô `${k}:`
 * (vd "djId: …, zt: 1") — dùng LABELS[k] ?? fieldLabel(k) như cột
 * chi tiết; bỏ key kỹ thuật/nhạy cảm (organizeId, token/pwd/password/
 * secret) và giá trị object lồng (JSON.stringify lộ key thô bên trong).
 * LABELS Id/id 'ID' -> 'Mã' (đổi nhãn, không ẩn cột).
 */
const views = readFileSync(join(process.cwd(), 'src/components/HerpViews.tsx'), 'utf8');
const ack = views.slice(views.indexOf('function ackMessage'), views.indexOf('export function HerpGridView'));

describe('dot-1342 Herp ack label + Id Mã', () => {
  it('ack dùng nhãn LABELS/fieldLabel, không còn template key thô', () => {
    // dot-1741: nhãn ack qua herpFallbackLabel (biến thể casing
    // DJH/FPH giữ nhãn), vẫn fallback fieldLabel như cũ.
    expect(ack).toContain('herpFallbackLabel(LABELS, k) ?? fieldLabel(k)');
    expect(ack).not.toContain('`${k}: ${formatCellValue(v, k)}`');
    expect(ack).not.toContain('${k}:');
  });

  it('ack bỏ key kỹ thuật/nhạy cảm + object lồng, giữ số chứng từ/hóa đơn', () => {
    expect(views).toMatch(/ACK_HIDDEN_KEY_RE\s*=\s*\/[^/]*organizeid[^/]*token[^/]*pwd[^/]*password[^/]*secret[^/]*\/i/);
    expect(ack).toContain('ACK_HIDDEN_KEY_RE.test(k)');
    expect(ack).toContain("typeof v !== 'object'");
    // Nhãn nghiệp vụ người dùng cần vẫn có trong LABELS.
    expect(views).toContain("djh: 'Số chứng từ'");
    expect(views).toContain("fph: 'Số hóa đơn'");
    expect(views).toContain("zt: 'Trạng thái'");
    expect(views).toContain("djId: 'Mã chứng từ'");
    expect(views).toContain("djlx: 'Loại chứng từ'");
  });

  it("LABELS Id/id là 'Mã', không còn 'ID' thuần", () => {
    expect(views).toContain("Id: 'Mã', id: 'Mã'");
    expect(views).not.toContain("Id: 'ID'");
    expect(views).not.toContain("id: 'ID'");
  });
});
