import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MENU_FETCH_TIMEOUT_MS,
  fetchDynamicMenu,
  type DynamicMenuItem,
} from '@/lib/dynamic-menu';

/**
 * dot-2784 review142 slice3 (X-03/A020, quyết định VN nhóm 3/4 mục 5
 * docs/decisions-vn-group34.md): khi /api/menu bị chặn/lỗi/treo,
 * fallback tĩnh chỉ gồm tập tối thiểu trang chủ + thông báo, tuyệt
 * đối không lộ menu không quyền. Senior tự approve (quy trình 6
 * bước): bỏ cache SWR hiển thị menu authorized cũ trước khi
 * revalidate (quyền vừa thu hồi / đổi tài khoản / API bị chặn treo
 * đều lộ menu cũ vô hạn), fetch có timeout + no-store + không theo
 * redirect, route /api/menu ép Cache-Control no-store mọi response
 * (applySessionCookie chỉ ép khi gắn cookie, throttle thì không).
 */

const appRoot = join(__dirname, '..', '..');
const nav = readFileSync(
  join(appRoot, 'src', 'components', 'DynamicMenuNav.tsx'),
  'utf8',
);
const route = readFileSync(
  join(appRoot, 'src', 'app', 'api', 'menu', 'route.ts'),
  'utf8',
);
const doc = readFileSync(join(appRoot, 'docs', 'menu-matrix.md'), 'utf8');

function hrefs(items: DynamicMenuItem[]): string[] {
  return items.flatMap((i) => [
    ...(i.href ? [i.href] : []),
    ...hrefs(i.children),
  ]);
}

const authorizedBody = {
  ok: true,
  authorizeMenu: [
    {
      id: 'g',
      parentId: null,
      name: 'Tổ chức',
      urlAddress: null,
      ChildNodes: [
        {
          id: 'c',
          parentId: 'g',
          name: 'Người dùng',
          urlAddress: '/User/Index',
          ChildNodes: [],
        },
      ],
    },
  ],
  data: [],
};

describe('dot-2784 /api/menu bị chặn -> fallback tối thiểu', () => {
  it('401/403/502/abort/HTML đều fallback đúng trang chủ + thông báo', async () => {
    const blocked: Array<typeof fetch> = [
      (async () => new Response('x', { status: 401 })) as typeof fetch,
      (async () => new Response('x', { status: 403 })) as typeof fetch,
      (async () => new Response('x', { status: 502 })) as typeof fetch,
      (async () => {
        throw new DOMException('aborted', 'AbortError');
      }) as unknown as typeof fetch,
      // Redirect tới trang login HTML 200: json() hỏng -> fallback.
      (async () =>
        new Response('<html>login</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        })) as typeof fetch,
    ];
    for (const fetchFn of blocked) {
      const state = await fetchDynamicMenu(fetchFn);
      expect(state.kind).toBe('fallback');
      expect(hrefs(state.items)).toEqual(['/', '/thong-bao']);
      expect(hrefs(state.items)).not.toContain('/to-chuc/nguoi-dung');
      expect(state.message).toBeTruthy();
    }
  });

  it('fetch no-store + redirect error + signal timeout, không cache menu cũ', async () => {
    let seenUrl = '';
    let seenInit: RequestInit | undefined;
    const fetchFn = (async (url: string, init?: RequestInit) => {
      seenUrl = url;
      seenInit = init;
      return Response.json(authorizedBody);
    }) as unknown as typeof fetch;
    const state = await fetchDynamicMenu(fetchFn);
    expect(state.kind).toBe('authorized');
    expect(hrefs(state.items)).toEqual(['/to-chuc/nguoi-dung']);
    expect(seenUrl).toBe('/api/menu');
    expect(seenInit?.cache).toBe('no-store');
    expect(seenInit?.redirect).toBe('error');
    expect(seenInit?.credentials).toBe('same-origin');
    expect(seenInit?.signal).toBeInstanceOf(AbortSignal);
    expect(MENU_FETCH_TIMEOUT_MS).toBeGreaterThanOrEqual(3000);
    expect(MENU_FETCH_TIMEOUT_MS).toBeLessThanOrEqual(15000);
  });

  it('/api/menu treo (bị chặn không trả lời) -> timeout về fallback, không chờ menu cũ', async () => {
    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise<Response>((resolve, reject) => {
        const late = setTimeout(
          () => resolve(Response.json(authorizedBody)),
          400,
        );
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(late);
          reject(new DOMException('aborted', 'AbortError'));
        });
      })) as unknown as typeof fetch;
    const started = Date.now();
    const state = await fetchDynamicMenu(hanging, { timeoutMs: 25 });
    expect(Date.now() - started).toBeLessThan(350);
    expect(state.kind).toBe('fallback');
    expect(hrefs(state.items)).toEqual(['/', '/thong-bao']);
  });
});

describe('dot-2784 không hiển thị menu authorized từ cache cũ', () => {
  it('component bỏ cache SWR: mount/đổi userCode chỉ hiện tối thiểu tới khi fetch tươi xong', () => {
    expect(nav).not.toContain('cachedMenu');
    expect(nav).toContain('LOADING_STATE');
    // Đổi tài khoản cùng mount: reset về tối thiểu, không giữ menu người trước.
    expect(nav).toContain('prevUserCode');
    expect(nav).toContain('setState(LOADING_STATE)');
    // Kết quả fetch cũ (user trước) không ghi đè trạng thái user mới.
    expect(nav).toContain('cancelled');
    // Không nhúng full menu tĩnh vào component.
    expect(nav).not.toContain('/to-chuc/nguoi-dung');
    expect(nav).not.toContain('/he-thong/cau-hinh-toan-cuc');
  });

  it('route /api/menu ép no-store mọi response, kể cả 401 và khi cookie throttle', () => {
    expect(route).toContain('function noStore');
    expect(route).toContain("'Cache-Control', 'no-store'");
    // Mọi đường trả response trong GET đều qua noStore (401/400/403/200/502).
    const get = route.slice(route.indexOf('export async function GET'));
    const returns = get.match(/return /g) ?? [];
    const wrapped = get.match(/return noStore\(/g) ?? [];
    expect(returns.length).toBeGreaterThanOrEqual(5);
    expect(wrapped.length).toBe(returns.length);
  });

  it('ma trận menu ghi dot-2784, X-03/A020 vẫn PARTIAL chờ live-check', () => {
    expect(doc).toContain('dot-2784');
    expect(doc).toContain('PARTIAL');
  });
});
