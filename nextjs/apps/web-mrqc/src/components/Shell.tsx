'use client';

import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LogoutButton } from './LogoutButton';
import { UnreadNoticeBadge } from './UnreadNoticeBadge';
import { groupMenuByWorkspace, normalizeMenuNode, type MenuNode } from '@/lib/menu';
import { claimClientNavigation } from '@/lib/nav-guard';

/**
 * Shell portal MRQC — MẪU 3 người dùng đã chọn (vòng 2 S2, như
 * web-base-hosp/web-base-web): thanh trên xanh biển đậm phẳng
 * #003087, menu NGANG trắng ngay dưới theo nhóm thả xuống, KHÔNG
 * thanh bên, trắng trong nghiêm túc một xanh duy nhất, nội dung
 * FULL màn hình không gom giữa.
 *
 * Menu điều hướng thật (22 mục Next.js) LUÔN hiện trên thanh ngang.
 * Trước đây khi menu hệ thống tải được, menu thật bị thay hẳn bằng
 * danh sách chỉ-để-xem nên quản trị viên không bấm đi đâu được; nay
 * menu hệ thống nằm ở panel riêng dưới thanh menu (thu gọn được,
 * mở mặc định), giữ nguyên ghi chú trung thực: menu đó chỉ dành
 * cho quản trị viên (toàn bộ module zt=1, chưa lọc theo vai trò),
 * mục lá .NET chưa có trang Next.js tương ứng nên chỉ hiển thị để
 * xem (không đoán link). Khi /api/menu lỗi vẫn ghi chú đang dùng
 * menu cố định.
 */
const NAV: { href: string; label: string; group: string }[] = [
  { href: '/', label: 'Tổng quan', group: 'Tổng quan' },
  { href: '/ho-so', label: 'Danh sách hồ sơ', group: 'Hồ sơ QC' },
  { href: '/ho-so/xem-truoc', label: 'Xem trước hồ sơ', group: 'Hồ sơ QC' },
  { href: '/ho-so/cham-diem', label: 'Chấm điểm QC', group: 'Hồ sơ QC' },
  { href: '/don-xin', label: 'Đơn xin bệnh án', group: 'Hồ sơ QC' },
  { href: '/tin-nhan', label: 'Tin nhắn QC', group: 'Hồ sơ QC' },
  { href: '/hang-muc', label: 'Hạng mục QC', group: 'Hồ sơ QC' },
  { href: '/benh-nhan-trung-tam', label: 'Bệnh nhân trung tâm', group: 'Danh mục bệnh án' },
  { href: '/chan-doan', label: 'Chẩn đoán', group: 'Danh mục bệnh án' },
  { href: '/cay-benh-an', label: 'Cây bệnh án', group: 'Danh mục bệnh án' },
  { href: '/y-lenh', label: 'Y lệnh', group: 'Danh mục bệnh án' },
  { href: '/cay-loai-mau-benh-an', label: 'Cây loại mẫu bệnh án', group: 'Danh mục bệnh án' },
  { href: '/loai-benh-an', label: 'Loại bệnh án', group: 'Danh mục bệnh án' },
  { href: '/mau-benh-an', label: 'Mẫu bệnh án', group: 'Danh mục bệnh án' },
  { href: '/nhom-drg', label: 'Nhóm DRG', group: 'Danh mục bệnh án' },
  { href: '/thong-bao', label: 'Hộp tin nhắn', group: 'Thông báo' },
  { href: '/thong-bao-chua-doc', label: 'Thông báo chưa đọc', group: 'Thông báo' },
  { href: '/nguoi-dung', label: 'Người dùng', group: 'Hệ thống' },
  { href: '/nguoi-dung/chon', label: 'Chọn người dùng', group: 'Hệ thống' },
  { href: '/thong-tin-ca-nhan', label: 'Thông tin cá nhân', group: 'Hệ thống' },
  { href: '/cai-dat', label: 'Cài đặt hệ thống', group: 'Hệ thống' },
  { href: '/nhat-ky', label: 'Nhật ký hệ thống', group: 'Hệ thống' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế', group: 'Hệ thống' },
];

// MRQC r15 S3: slug ASCII ổn định cho id danh mục thả xuống — tên
// nhóm tiếng Việt có dấu cách nên id dựng từ tên nhóm không hợp lệ
// và aria-controls bị tách token, trình đọc màn hình không lần
// được nút nhóm tới danh mục của nó.
const NAV_GROUPS: { name: string; slug: string; items: typeof NAV }[] = [
  ...new Set(NAV.map((i) => i.group)),
].map((name, index) => ({
  name,
  slug: `mrqc-nav-group-${index}`,
  items: NAV.filter((i) => i.group === name),
}));

interface RealMenu {
  nodes: MenuNode[];
  total: number;
  organizeId: string | null;
  organizeName: string | null;
}

// MRQC r66 S2: họ nameLabel vòng 64/65 — gạch trần "—"/"-" (kể
// cả đệm khoảng trắng, cột char hệ gốc) là placeholder chưa có
// dữ liệu, không phải mã/tên thật: trim đệm, rỗng/gạch trần
// thành fallback tiếng Việt có dấu, chữ/mã lạ thật giữ nguyên
// đã trim.
function nameLabel(v: string | null | undefined, fallback: string): string {
  const text = v?.trim() ?? '';
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

// MRQC r69 S2: liên kết điều hướng chính tự điều hướng client
// khi bấm thường thay next/link — Link tắt tải trước theo
// viewport vẫn tải trước RSC khi rê chuột/chạm mục (Next
// 15.5.31), trang đích force-dynamic nên hover bắn fetch thật,
// bấm ngay sau đó hủy stream đang bay và Firefox ghi
// "TypeError: Error in input stream" ra console (lỗi r68 khi
// bấm nhóm Hồ sơ QC). NavLink giữ href thật (mở tab mới, sao
// chép địa chỉ), phím bổ trợ/chuột giữa để trình duyệt xử lý,
// bấm thường router.push giữ điều hướng RSC như cũ.
// MRQC r72 S2: bấm thường qua chốt chống điều hướng chồng
// (nav-guard) — bấm đúp/bấm lại mục của trang hiện tại không
// mở thêm fetch RSC chồng stream đang bay; danh mục thả xuống
// đóng ngay khi bấm thường (kể cả bấm trùng trang hiện tại, lúc
// đó pathname không đổi nên hiệu ứng đóng theo pathname không
// chạy) để không bấm tiếp mục khác trong lúc đang chuyển trang.
function NavLink({
  href,
  className,
  'aria-current': ariaCurrent,
  'aria-label': ariaLabel,
  onPlainClick,
  children,
}: {
  href: string;
  className?: string;
  'aria-current'?: 'page';
  'aria-label'?: string;
  onPlainClick?: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    onPlainClick?.();
    if (!claimClientNavigation(href, window.location.pathname + window.location.search)) {
      return;
    }
    router.push(href);
  };
  return (
    <a href={href} onClick={onClick} className={className} aria-current={ariaCurrent} aria-label={ariaLabel}>
      {children}
    </a>
  );
}

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  const [realMenu, setRealMenu] = useState<RealMenu | null>(null);
  const [menuFailed, setMenuFailed] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  // MRQC r9 S3: nút nhóm để trả focus khi Escape đóng danh mục.
  const groupButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    let alive = true;
    fetch('/api/menu')
      .then(async (r) => {
        if (!r.ok) {
          if (alive) setMenuFailed(true);
          return;
        }
        const j = (await r.json()) as {
          ok?: boolean;
          data?: { nodes?: unknown[]; total?: number; organization?: { organizeId?: string | null; organizeName?: string | null } };
        };
        if (alive && j?.ok === true && Array.isArray(j?.data?.nodes)) {
          const nodes = j.data.nodes.map(normalizeMenuNode);
          setRealMenu({
            nodes,
            total: j.data.total ?? nodes.length,
            organizeId: j.data.organization?.organizeId ?? null,
            organizeName: j.data.organization?.organizeName ?? null,
          });
        } else if (alive) {
          setMenuFailed(true);
        }
      })
      .catch(() => {
        if (alive) setMenuFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Đổi trang thì đóng danh mục đang mở; bấm ra ngoài thanh menu
  // hoặc nhấn Escape cũng đóng, không để danh mục che nội dung.
  useEffect(() => {
    setOpenGroup(null);
  }, [pathname]);

  useEffect(() => {
    if (!openGroup) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenGroup(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // MRQC r9 S3: focus đang ở liên kết trong danh mục thì danh
        // mục tháo khỏi DOM làm focus rơi về body — trả focus về
        // nút nhóm vừa đóng.
        setOpenGroup(null);
        groupButtonRefs.current[openGroup]?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openGroup]);

  const sections = realMenu ? groupMenuByWorkspace(realMenu.nodes) : [];
  // MRQC r34 S2: trang truyền userCode dạng `?? ''` nên mã rỗng/
  // toàn khoảng trắng từng hiện liên kết trống bề ngang 0 ở header.
  // MRQC r63 S2: mã thật đệm khoảng trắng (cột char) hiện nguyên
  // đệm ở header + aria-label — trim trước khi hiện.
  // MRQC r66 S2: mã gạch trần "-"/"—" cũng là chưa có mã, hiện
  // fallback có dấu thay gạch trần ở header + aria-label.
  const displayUserCode = nameLabel(userCode, 'Chưa có mã tài khoản');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
      <a
        href="#mrqc-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#003087] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087]"
      >
        Bỏ qua điều hướng — tới nội dung chính
      </a>

      {/* Thanh trên mẫu 3: xanh biển đậm phẳng, tên hệ thống + phiên. */}
      <header className="bg-[#003087] text-white">
        <div className="flex w-full max-w-none flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          {/* MRQC r49 S2: khối tiêu đề co ngang, chữ bẻ chuỗi
              liền — màn hẹp không đẩy khối phiên tràn ngang. */}
          <div className="min-w-0 max-w-full">
            <p className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-lg font-bold leading-tight">Viet HIS — MRQC</p>
            <p className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-200">Kiểm soát chất lượng hồ sơ bệnh án</p>
          </div>
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
            <p className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm">
              Đã đăng nhập:{' '}
              {/* Vòng 18 S6 (mục 30): header gốc có liên kết "Thông
                  tin cá nhân" tới PersonalInfo của chính tài khoản. */}
              <NavLink
                href="/thong-tin-ca-nhan"
                aria-label={`Thông tin cá nhân của tài khoản ${displayUserCode}`}
                className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center break-words [overflow-wrap:anywhere] font-bold text-white underline hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {displayUserCode}
              </NavLink>
            </p>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Menu ngang trắng: nhóm thả xuống, xuống dòng khi hẹp (không cuộn ngang vì sẽ cắt danh mục thả xuống). */}
      <nav
        ref={navRef}
        onBlur={(e) => {
          // MRQC r9 S3: Tab ra khỏi thanh menu thì đóng danh mục,
          // không để danh mục mở che nội dung phía dưới.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenGroup(null);
        }}
        aria-label="Điều hướng chính MRQC"
        className="relative z-40 border-b border-slate-300 bg-white"
      >
        <ul className="flex w-full max-w-none flex-wrap items-stretch gap-1 px-2">
          {NAV_GROUPS.map((g) => {
            const groupActive = g.items.some((i) => i.href === pathname);
            if (g.items.length === 1) {
              const item = g.items[0];
              const active = pathname === item.href;
              return (
                <li key={g.name} className="shrink-0">
                  <NavLink
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] items-center whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
                      active
                        ? 'border-[#003087] font-bold text-[#003087]'
                        : 'border-transparent text-slate-800 hover:bg-slate-100 hover:text-[#003087]'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                </li>
              );
            }
            const open = openGroup === g.name;
            return (
              <li key={g.name} className="relative shrink-0">
                <button
                  type="button"
                  ref={(el) => { groupButtonRefs.current[g.name] = el; }}
                  // MRQC r52 S3: không khai popup kiểu menu — danh
                  // mục thả xuống là danh sách liên kết điều hướng
                  // thường (mẫu APG disclosure navigation: chỉ
                  // aria-expanded + aria-controls), khai kiểu menu
                  // hứa hẹn phím mũi tên/role menu không có thật.
                  aria-expanded={open}
                  aria-controls={open ? g.slug : undefined}
                  onClick={() => setOpenGroup(open ? null : g.name)}
                  className={`flex min-h-[44px] items-center gap-1 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
                    groupActive
                      ? 'border-[#003087] font-bold text-[#003087]'
                      : 'border-transparent text-slate-800 hover:bg-slate-100 hover:text-[#003087]'
                  }`}
                >
                  {g.name}
                  {g.name === 'Thông báo' ? <UnreadNoticeBadge /> : null}
                  <span aria-hidden="true" className="text-sm">
                    {open ? '▴' : '▾'}
                  </span>
                </button>
                {open ? (
                  <ul id={g.slug} className="absolute left-0 top-full z-50 w-64 max-w-[calc(100vw-1rem)] border border-slate-300 bg-white py-1 shadow-lg">
                    {g.items.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <li key={item.href}>
                          <NavLink
                            href={item.href}
                            onPlainClick={() => setOpenGroup(null)}
                            aria-current={active ? 'page' : undefined}
                            className={`flex min-h-[44px] items-center px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
                              active
                                ? 'bg-slate-100 font-bold text-[#003087]'
                                : 'text-slate-800 hover:bg-slate-100 hover:text-[#003087]'
                            }`}
                          >
                            {item.label}
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* MRQC r49 S3: vùng role="status" LUÔN mounted (trống
          sr-only) — trước đây ghi chú chỉ mount kèm nội dung khi
          /api/menu lỗi và không có vai trò vùng sống nên trình
          đọc màn hình không được biết đang dùng menu cố định. */}
      <div
        role="status"
        className={
          menuFailed && !realMenu
            ? 'min-w-0 max-w-full border-b border-slate-300 border-l-4 border-l-[#003087] bg-white px-4 py-2 text-sm leading-relaxed text-slate-700'
            : 'sr-only'
        }
        data-testid="static-menu-note"
      >
        {menuFailed && !realMenu ? (
          <>
            <p className="font-semibold">Đang dùng menu cố định.</p>
            <p>
              Menu hệ thống chỉ dành cho quản trị viên bệnh viện. Menu theo vai trò cho người dùng
              thường sẽ được bổ sung sau.
            </p>
          </>
        ) : (
          ''
        )}
      </div>

      {realMenu ? (
        <details open className="min-w-0 max-w-full border-b border-slate-300 bg-white px-4 py-2">
          {/* MRQC r49 S2: summary bẻ chuỗi liền, số mục dài không tràn mobile. */}
          <summary className="min-h-[44px] min-w-0 max-w-full cursor-pointer break-words [overflow-wrap:anywhere] py-2 text-sm font-semibold text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
            Menu hệ thống — quản trị viên ({realMenu.total} mục, chỉ để xem)
          </summary>
          <div
            className="mb-2 border-l-4 border-l-[#003087] bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-800"
            data-testid="admin-menu-note"
          >
            <p className="font-semibold">Menu hệ thống — chỉ dành cho quản trị viên bệnh viện.</p>
            <p>
              Hiển thị toàn bộ mô-đun đang dùng ({realMenu.total} mục), chưa lọc theo vai trò.
              Người dùng thường vẫn dùng menu cố định cho tới khi có menu theo vai trò.
            </p>
          </div>
          <div
            className="mb-2 bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700"
            data-testid="org-status"
          >
            <p className="font-semibold">Tổ chức hiện tại</p>
            {/* MRQC r63 S2: tên/mã tổ chức trim đệm cột char, rỗng
                thành fallback tiếng Việt có dấu thay "—" trần.
                MRQC r66 S2: tên tổ chức gạch trần là placeholder,
                không chặn mã tổ chức thật ở organizeId. */}
            <p className="min-w-0 break-words [overflow-wrap:anywhere]">{nameLabel(realMenu.organizeName, '') || nameLabel(realMenu.organizeId, '(không rõ tổ chức hiện tại)')}</p>
            <p>Chuyển cơ sở tại trang Chọn cơ sở y tế (menu Hệ thống).</p>
          </div>
          <nav
            aria-label="Menu hệ thống MRQC (quản trị viên)"
            data-testid="real-menu"
            data-node-count={realMenu.total}
            className="grid gap-x-6 gap-y-2 pb-2 sm:grid-cols-2 xl:grid-cols-4"
          >
            {sections.map((s) => {
              const itemCount = s.groups.reduce((n, g) => n + g.items.length, 0);
              return (
                <section key={s.workspace} aria-label={`Nhóm ${s.workspace}`} className="min-w-0">
                  {/* MRQC r9 S3: đoạn văn, không phải h2 — menu này nằm trước h1 của trang trong DOM. */}
                  {/* MRQC r39 S2: tên workspace từ menu DB gốc là
                      chuỗi liền dài thì bẻ như mục gốc/mục con dưới. */}
                  <p className="min-w-0 break-words [overflow-wrap:anywhere] pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-[#003087]">
                    {s.workspace} ({itemCount})
                  </p>
                  {s.groups.map((g) => (
                    <div key={g.rootId ?? 'orphan'} className="min-w-0">
                      <p className="min-w-0 break-words [overflow-wrap:anywhere] py-1 text-sm font-semibold text-slate-900">
                        {/* MRQC r66 S2: tên mục gốc trim đệm cột
                            char, gạch trần thành fallback có dấu
                            thay hiện nguyên văn đệm/gạch. */}
                        {nameLabel(g.rootName, 'Chưa có tên mục gốc')}
                      </p>
                      {g.items.length === 0 ? (
                        <p className="pb-1 text-sm text-slate-500">(chưa có mục con)</p>
                      ) : (
                        <ul>
                          {g.items.map((n) => (
                            <li
                              key={n.id}
                              className="min-h-[44px] min-w-0 max-w-full break-words [overflow-wrap:anywhere] rounded-md px-2 py-2 text-sm text-slate-800"
                            >
                              {nameLabel(n.name, 'Chưa có tên mục')}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </section>
              );
            })}
          </nav>
          <p className="pb-2 text-sm text-slate-500">
            Các mục của hệ thống gốc chưa có trang tương ứng nên chỉ hiển thị để xem (không bấm
            được).
          </p>
        </details>
      ) : null}

      <main id="mrqc-main-content" tabIndex={-1} className="w-full max-w-none flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
