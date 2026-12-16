'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogoutButton } from './LogoutButton';
import { UnreadNoticeBadge } from './UnreadNoticeBadge';
import { groupMenuByWorkspace, normalizeMenuNode, type MenuNode } from '@/lib/menu';

/**
 * Shell portal MRQC — pattern cockpit 3-pane (Epic/Cerner): sidebar điều hướng
 * theo luồng QC (danh sách hồ sơ → chấm điểm → phản hồi → thống kê) + nội dung
 * + panel trạng thái kết nối. Sidebar thu gọn ở mobile (responsive thật).
 *
 * Dot-54 (#59, phần admin): sidebar lấy menu THẬT từ BFF `GET /api/menu`
 * (BaseAPI GetMenuListbyAppId, user HospAdmin), nhóm theo workspace thay cho
 * menu tĩnh trước đây. Giới hạn thật: menu này chỉ dành cho quản trị viên —
 * trả toàn bộ module zt=1, chưa lọc theo vai trò; user thường vẫn dùng menu
 * tĩnh cho tới khi #62 xong (khi /api/menu lỗi thì sidebar tự fallback về
 * menu tĩnh + ghi chú). Mục lá .NET (urlAddress ...) chưa có trang Next.js
 * tương ứng nên hiển thị dạng xem (không đoán link).
 */
const NAV: { href: string; label: string; note?: string }[] = [
  { href: '/', label: 'Tổng quan' },
  { href: '/ho-so', label: 'Danh sách hồ sơ', note: 'Trung tâm QC' },
  { href: '/ho-so/xem-truoc', label: 'Xem trước hồ sơ' },
  { href: '/ho-so/cham-diem', label: 'Chấm điểm QC' },
  { href: '/benh-nhan-trung-tam', label: 'Bệnh nhân trung tâm', note: 'Trung tâm QC' },
  { href: '/chan-doan', label: 'Chẩn đoán', note: 'Trung tâm QC' },
  { href: '/cay-benh-an', label: 'Cây bệnh án', note: 'Trung tâm QC' },
  { href: '/y-lenh', label: 'Y lệnh', note: 'Trung tâm QC' },
  { href: '/cay-loai-mau-benh-an', label: 'Cây loại mẫu bệnh án', note: 'Trung tâm QC' },
  { href: '/loai-benh-an', label: 'Loại bệnh án', note: 'Trung tâm QC' },
  { href: '/mau-benh-an', label: 'Mẫu bệnh án', note: 'Trung tâm QC' },
  { href: '/nhom-drg', label: 'Nhóm DRG', note: 'Trung tâm QC' },
  { href: '/don-xin', label: 'Đơn xin bệnh án' },
  { href: '/tin-nhan', label: 'Tin nhắn QC' },
  { href: '/hang-muc', label: 'Hạng mục QC' },
  { href: '/nguoi-dung', label: 'Người dùng' },
  { href: '/cai-dat', label: 'Cài đặt hệ thống' },
  { href: '/nhat-ky', label: 'Nhật ký hệ thống' },
  { href: '/chon-co-so', label: 'Chọn cơ sở y tế' },
  { href: '/thong-bao', label: 'Hộp tin nhắn' },
  { href: '/thong-bao-chua-doc', label: 'Thông báo chưa đọc' },
];

interface RealMenu {
  nodes: MenuNode[];
  total: number;
  organizeId: string | null;
  organizeName: string | null;
}

export function Shell({ userCode, children }: { userCode: string; children: ReactNode }) {
  const pathname = usePathname();
  const [realMenu, setRealMenu] = useState<RealMenu | null>(null);
  const [menuFailed, setMenuFailed] = useState(false);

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
        if (alive && j?.ok && Array.isArray(j?.data?.nodes)) {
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

  const sections = realMenu ? groupMenuByWorkspace(realMenu.nodes) : [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
    {/* Bỏ qua điều hướng — tới thẳng nội dung chính (bàn phím / screen reader). */}
    <a
      href="#mrqc-main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      Bỏ qua điều hướng — tới nội dung chính
    </a>
      <aside className="border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-4 py-4">
          <p className="text-lg font-bold text-teal-800">Viet HIS — MRQC</p>
          <p className="text-xs text-slate-500">Kiểm soát chất lượng hồ sơ bệnh án</p>
        </div>
        {realMenu ? (
          <>
            <div className="mx-2 mb-2 rounded-md bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900" data-testid="admin-menu-note">
              <p className="font-semibold">Menu thật — chỉ dành cho quản trị viên (HospAdmin).</p>
              <p>
                Trả toàn bộ module zt=1 ({realMenu.total} mục), chưa lọc theo vai trò. Người dùng
                thường vẫn dùng menu tĩnh cho tới khi #62 xong.
              </p>
            </div>
            <div className="mx-2 mb-2 rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700" data-testid="org-status">
              <p className="font-semibold">Tổ chức hiện tại</p>
              <p className="break-words">{realMenu.organizeName ?? realMenu.organizeId ?? '—'}</p>
              <p>Chỉ có 1 tổ chức trên bản demo (không có tổ chức con).</p>
            </div>
            <nav
              aria-label="Menu thật MRQC (quản trị viên)"
              data-testid="real-menu"
              data-node-count={realMenu.total}
              className="flex flex-wrap gap-1 px-2 pb-2 lg:flex-col lg:overflow-y-auto lg:pb-0"
            >
              {sections.map((s) => {
                const itemCount = s.groups.reduce((n, g) => n + g.items.length, 0);
                return (
                  <section key={s.workspace} aria-label={`Nhóm ${s.workspace}`} className="min-w-0">
                    <h2 className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-teal-800">
                      {s.workspace} ({itemCount})
                    </h2>
                    {s.groups.map((g) => (
                      <div key={g.rootId ?? 'orphan'} className="min-w-0">
                        <h3 className="break-words px-3 py-1 text-sm font-semibold text-slate-900">{g.rootName}</h3>
                        {g.items.length === 0 ? (
                          <p className="px-3 pb-1 text-xs text-slate-500">(chưa có mục con)</p>
                        ) : (
                          <ul>
                            {g.items.map((n) => (
                              <li
                                key={n.id}
                                title={n.urlAddress ? `Đường dẫn .NET gốc: ${n.urlAddress}` : undefined}
                                className="min-h-[44px] break-words rounded-md px-3 py-2 text-sm text-slate-800"
                              >
                                {n.name}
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
            <p className="px-4 pb-2 text-xs text-slate-500">
              Các mục .NET gốc chưa có trang Next.js tương ứng nên hiển thị dạng xem (không bấm
              được).
            </p>
          </>
        ) : (
          <>
            {menuFailed ? (
              <div className="mx-2 mb-2 rounded-md bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900" data-testid="static-menu-note">
                <p className="font-semibold">Đang dùng menu tĩnh.</p>
                <p>
                  Menu thật chỉ dành cho quản trị viên (HospAdmin). Menu theo vai trò cho người
                  dùng thường sẽ có sau khi #62 xong.
                </p>
              </div>
            ) : null}
            <nav aria-label="Điều hướng chính MRQC" className="flex flex-wrap gap-1 px-2 pb-2 lg:flex-col lg:pb-0">
              {NAV.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    aria-current={active ? 'page' : undefined}
                    className={`min-h-[44px] shrink-0 rounded-md px-3 py-2 text-sm font-medium ${active ? 'bg-teal-700 text-white' : 'text-slate-800 hover:bg-slate-100'}`}
                  >
                    {item.label}
                    {item.href === '/thong-bao-chua-doc' ? <UnreadNoticeBadge /> : null}
                    {item.note ? <span className={`ml-1 text-xs ${active ? 'text-teal-100' : 'text-slate-500'}`}>· {item.note}</span> : null}
                  </Link>
                );
              })}
            </nav>
          </>
        )}
        <div className="mt-auto hidden px-4 py-4 lg:block">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main id="mrqc-main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <p className="text-sm text-slate-600">
            Đã đăng nhập: <strong>{userCode}</strong>
          </p>
          <LogoutButton />
        </div>
        {children}
      </main>
    </div>
  );
}
