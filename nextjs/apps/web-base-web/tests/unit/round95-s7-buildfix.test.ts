import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { stripClientIdentitySignature } from '@/lib/base-bff';

/**
 * Vòng 95 S7 web-base-web — sửa lint no-control-regex trên
 * nền 4c8761959: hai fold khóa còn sót regex chứa dấu mốc
 * điều khiển U+0001 ở bước lọc cuối (foldForbiddenKey trong
 * base-actions.ts:262, foldIdentityKey trong base-bff.ts:222)
 * nên `next build` đỏ như bốn fold vòng 93 S7 đã sửa. Nay
 * tách chuỗi theo dấu mốc, lọc từng đoạn bằng regex chữ/số
 * không chứa ký tự điều khiển rồi nối lại bằng chính dấu
 * mốc đó — tập ký tự được giữ và vị trí dấu mốc không đổi
 * (kể cả dấu mốc thô có sẵn trong khóa đầu vào), không thêm
 * eslint-disable, ngữ nghĩa fold giữ nguyên: dấu mốc khớp
 * i/l tại đúng vị trí, dấu mốc thừa ở cuối vẫn làm khóa dài
 * hơn canonical nên không khớp oan.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất hai file lib trên + test này, không merge/push,
 * không HO71) → Review (đối chiếu tiền lệ vòng 93 S7)
 * → Development (split/map/join theo dấu mốc) → Testing
 * (targeted vitest + hồi quy vòng 93/94, lint hai file)
 * → Review (đọc lại diff, tiếng Việt đầy đủ dấu)
 * → Publishing (chỉ commit branch slice, parent tích hợp).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const FOLD_FILES = ['src/lib/base-actions.ts', 'src/lib/base-bff.ts'];

describe('vòng 95 S7 — bỏ control-regex ở fold base-actions/base-bff', () => {
  it('nguồn không còn regex chứa dấu mốc hay eslint-disable', () => {
    for (const rel of FOLD_FILES) {
      const source = read(rel);
      expect(source, rel).not.toContain(
        String.raw`/[^\p{L}\p{N}\u0001]`,
      );
      expect(source, rel).not.toContain('eslint-disable');
      // Cách lọc mới: tách theo dấu mốc, lọc từng đoạn, nối
      // lại bằng dấu mốc — dấu mốc không lọt vào regex nào.
      expect(source, rel).toContain(".split('\\u0001')");
      expect(source, rel).toContain(
        "part.replace(/[^\\p{L}\\p{N}]+/gu, '')",
      );
      expect(source, rel).toContain(".join('\\u0001')");
    }
  });

  it('sanitize: biến thể leet/dấu phân cách bị cắt, dấu mốc cuối không bị nuốt', () => {
    expect(
      sanitizeBasePayload({
        identitySig: 'that',
        identityS1g: 'gia',
        'identity/sig': 'gia',
        '1astModifierCode': 'gia',
        'identitySig!': 'giu',
        'identitySig\u0001': 'giu',
        identitySignature: 'giu',
        items: [],
        checkstate: 0,
        active: false,
        note: null,
      }),
    ).toEqual({
      'identitySig!': 'giu',
      'identitySig\u0001': 'giu',
      identitySignature: 'giu',
      items: [],
      checkstate: 0,
      active: false,
      // note: null bị sanitize bỏ theo luật ngày rỗng/null cũ.
    });
  });

  it('strip chữ ký client: biến thể leet/dấu phân cách bị cắt cả lồng nhau, dấu mốc cuối giữ nguyên', () => {
    expect(
      stripClientIdentitySignature({
        identitySig: 'that',
        identityS1g: 'gia',
        'identity/sig': 'gia',
        'identitySig!': 'giu',
        entity: {
          identityNonce: 'that',
          'identity/nonce': 'gia',
          name: 'Giữ nguyên',
        },
        items: [],
        checkstate: 0,
        active: false,
        note: null,
      }),
    ).toEqual({
      'identitySig!': 'giu',
      entity: { name: 'Giữ nguyên' },
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
  });
});
