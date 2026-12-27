import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { identityVerificationSecrets } from '@/lib/env';

/**
 * dot-2909 (review161 slice4, X-04/X-09): sửa defect r160 —
 * checklist/runbook cũ bảo pha 1 đặt *_PREVIOUS = secret đang
 * dùng (trùng hiện tại), trong khi code fail-closed từ chối
 * PREVIOUS trùng hiện tại (env.ts identityVerificationSecrets,
 * backend verifier, probe readPair). Làm đúng checklist cũ là
 * tự gây lỗi cấu hình production trước khi rotation bắt đầu.
 *
 * Quy trình đúng (senior tự approve, ghi registry/runbook):
 * - Pha 1 chuẩn bị: giữ hiện tại = cũ, KHÔNG đặt *_PREVIOUS
 *   (unset/rỗng). Không đặt trước secret mới vào PREVIOUS:
 *   hủy rotation giữa chừng sẽ để lại secret thứ hai thường
 *   trực và sai ngữ nghĩa PREVIOUS. Giá trị khác hiện tại chỉ
 *   xuất hiện ở pha 2 (PREVIOUS = cũ khi hiện tại = mới).
 * - Pha 2 chuyển: verifier trước, signer sau — 5333 trước
 *   (hiện tại = mới, PREVIOUS = cũ, chấp nhận cả hai), BFF sau
 *   (cùng cặp, bắt đầu ký mới). BFF trước thì ký mới trong khi
 *   5333 còn chỉ nhận cũ -> bị từ chối lệch pha.
 * - Rollback về pha 1: signer trước, verifier sau — BFF trước
 *   (hiện tại = cũ, gỡ *_PREVIOUS), 5333 sau (cùng trạng thái);
 *   5333 còn cửa sổ dual-secret nên vẫn nhận chữ ký cũ của BFF
 *   trong lúc chờ. Không khôi phục "cặp pha trước" mơ hồ.
 * Không nới code cho PREVIOUS trùng hiện tại: trùng là dấu
 * hiệu cấu hình sai, fail-closed giữ nguyên.
 * Không tự promote X-04/X-09: live pha 1-3 thuộc parent.
 */

const OLD = 'dot2909-secret-cu-du-dai-32-ky-tu-tro-len';
const NEW = 'dot2909-secret-moi-du-dai-32-ky-tu-tro-len';
const appRoot = process.cwd();
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const flat = (s: string) => s.replace(/\s+/g, ' ');

type ProbeModule = {
  resolveSecretPairs: (env: Record<string, string>) => unknown;
};

async function loadProbe(): Promise<ProbeModule> {
  const url = pathToFileURL(
    join(appRoot, 'scripts/rotation-phase2-probe.mjs'),
  ).href;
  return (await import(/* @vite-ignore */ url)) as ProbeModule;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot2909 hợp đồng code mà checklist phải khớp', () => {
  it('pha 1 (hiện tại=cũ, không PREVIOUS) hợp lệ; PREVIOUS trùng hiện tại bị từ chối; pha 2 (mới+cũ) hợp lệ', () => {
    vi.stubEnv('BFF_SESSION_SECRET', OLD);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(identityVerificationSecrets()).toEqual([OLD]);

    // Đúng bước pha 1 của checklist cũ: code từ chối fail-closed.
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', OLD);
    expect(identityVerificationSecrets()).toBeNull();

    vi.stubEnv('BFF_SESSION_SECRET', NEW);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', OLD);
    expect(identityVerificationSecrets()).toEqual([NEW, OLD]);
  });

  it('probe: PREVIOUS trùng hiện tại báo đúng quy trình pha 1, không nêu giá trị', async () => {
    const probe = await loadProbe();
    let message = '';
    try {
      probe.resolveSecretPairs({
        BFF_SESSION_SECRET: OLD,
        BFF_SESSION_SECRET_PREVIOUS: OLD,
      });
    } catch (err) {
      message = String(err);
    }
    expect(message).toContain('BFF_SESSION_SECRET_PREVIOUS');
    expect(message).toMatch(/pha 1 không đặt PREVIOUS/);
    expect(message).not.toContain(OLD);

    // Thiếu PREVIOUS vẫn là "chưa ở cửa sổ pha 2" như cũ.
    expect(() =>
      probe.resolveSecretPairs({ BFF_SESSION_SECRET: NEW }),
    ).toThrow(/chưa ở cửa sổ pha 2/);
  });
});

describe('dot2909 registry + runbook + probe đồng bộ quy trình đúng', () => {
  const docs: Array<[string, string]> = [
    ['registry', flat(readApp('docs/identity-sig-registry.md'))],
    ['runbook', flat(readApp('docs/rotation-phase2-runbook.md'))],
  ];

  it.each(docs)('%s: không còn bước pha 1 đặt PREVIOUS trùng hiện tại', (_name, doc) => {
    expect(doc).not.toContain('đặt `*_PREVIOUS` = secret đang dùng');
    expect(doc).not.toContain(
      'đặt `BFF_SESSION_SECRET_PREVIOUS` = secret đang dùng',
    );
    expect(doc).not.toContain('đặt `*_PREVIOUS` = secret cũ ở BFF');
  });

  it.each(docs)('%s: pha 1 không đặt PREVIOUS, giá trị khác chỉ ở pha 2', (_name, doc) => {
    expect(doc).toContain('pha 1 không đặt `*_PREVIOUS`');
    expect(doc).toContain('PREVIOUS trùng hiện tại bị code từ chối fail-closed');
    expect(doc).toContain(
      'giá trị khác hiện tại chỉ xuất hiện ở pha 2',
    );
    expect(doc).toContain('hiện tại = mới, `*_PREVIOUS` = cũ');
  });

  it.each(docs)('%s: pha 2 verifier trước signer sau, rollback signer trước verifier sau', (_name, doc) => {
    expect(doc).toContain('verifier trước, signer sau');
    expect(doc).toContain('5333 trước, BFF sau');
    expect(doc).toContain('rollback về pha 1: hiện tại = cũ, gỡ `*_PREVIOUS`');
    expect(doc).toContain('signer trước, verifier sau');
    expect(doc).toContain('BFF trước, 5333 sau');
  });

  it('probe script header ghi quy trình pha 1 đúng, không hướng dẫn đặt PREVIOUS trùng', () => {
    const script = flat(readApp('scripts/rotation-phase2-probe.mjs'));
    expect(script).toContain('pha 1 không đặt `*_PREVIOUS`');
    expect(script).not.toContain('đặt `*_PREVIOUS` = secret đang dùng');
  });
});
