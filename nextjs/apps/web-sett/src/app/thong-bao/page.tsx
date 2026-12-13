import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import {
  HOSPITAL_NOTICES,
  NOTICES_LIMITS,
  NOTICES_PENDING_FIELDS,
  NOTICES_UPDATED,
  NOTICES_VERSION,
  SAMPLE_BADGE,
  pendingField,
} from '@/lib/hospital-notices';

export const dynamic = 'force-dynamic';

/**
 * /thong-bao — Bảng tin / thông báo bệnh viện (trang tĩnh, tính năng #32).
 * Một route hub duy nhất, 3 mục là anchor section trong trang:
 * danh sách thông báo (nhóm theo phân loại) / thông tin liên hệ đang chờ
 * bệnh viện cung cấp / giới hạn và nguồn.
 * Chỉ nhân viên đăng nhập mới xem (requireOperator), theo đúng mẫu #16
 * /huong-dan và #29 /so-tay-nhan-vien. Không BFF mới, không endpoint mới,
 * không nút ghi. Nội dung riêng của bệnh viện (giờ làm việc, SĐT, địa chỉ,
 * người liên hệ) KHÔNG bịa — hiển thị rõ "Chưa có thông tin — chờ bệnh
 * viện cung cấp". Mọi tin hiện tại đều là mẫu, ghi rõ SAMPLE_BADGE.
 */
function PendingBox({ id }: { id: string }) {
  const field = pendingField(id);
  if (!field) return null;
  return (
    <div
      data-testid={`pending-${field.id}`}
      className="rounded-md border border-amber-300 bg-amber-50 p-3"
    >
      <p className="text-sm font-semibold text-amber-900">{field.label}</p>
      <p className="mt-1 text-sm text-amber-800">
        Chưa có thông tin — chờ bệnh viện cung cấp.
      </p>
      <p className="mt-1 text-sm text-amber-700">Cần điền: {field.needed}</p>
    </div>
  );
}

const TOC = [
  { href: '#danh-sach-thong-bao', label: '1. Danh sách thông báo' },
  { href: '#thong-tin-lien-he', label: '2. Thông tin liên hệ — chờ bệnh viện cung cấp' },
  { href: '#gioi-han', label: '3. Giới hạn và nguồn' },
];

/** Nhóm tin theo phân loại, giữ thứ tự xuất hiện đầu tiên của từng nhóm. */
function groupByCategory() {
  const groups: { category: string; notices: typeof HOSPITAL_NOTICES }[] = [];
  for (const notice of HOSPITAL_NOTICES) {
    const group = groups.find((g) => g.category === notice.category);
    if (group) group.notices.push(notice);
    else groups.push({ category: notice.category, notices: [notice] });
  }
  return groups;
}

export default async function HospitalNoticesPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <div data-testid="hospital-notices">
        <h1 className="text-2xl font-bold text-slate-900">Thông báo</h1>
        <p className="mt-1 text-sm text-slate-600">
          Thông báo của bệnh viện cho bệnh nhân và người nhà — xem trước khi
          đến viện. Chỉ nhân viên đăng nhập mới xem được trang này. Nội dung
          cập nhật ngày {NOTICES_UPDATED} — phiên bản {NOTICES_VERSION}.
          Các tin hiện tại đều là nội dung mẫu, chờ bệnh viện duyệt — chưa
          phải thông báo chính thức.
        </p>

        <nav aria-label="Mục lục bảng tin" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-900">Mục lục</h2>
          <ul className="mt-2 space-y-1">
            {TOC.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="text-sm font-medium text-teal-700 hover:underline">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section id="danh-sach-thong-bao" aria-labelledby="h-danh-sach-thong-bao" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-danh-sach-thong-bao" className="text-lg font-semibold text-slate-900">
            1. Danh sách thông báo
          </h2>
          {groupByCategory().map((group) => (
            <div key={group.category} className="mt-4">
              <h3 className="font-semibold text-slate-900">{group.category}</h3>
              <div className="mt-2 space-y-4">
                {group.notices.map((notice) => (
                  <article
                    key={notice.id}
                    data-testid={`notice-${notice.id}`}
                    className="rounded-md border border-slate-200 bg-white p-4"
                  >
                    <h4 className="text-lg font-semibold text-slate-900">{notice.title}</h4>
                    <p className="mt-1 text-sm text-slate-600">{notice.dateLabel}</p>
                    <p className="mt-1 text-sm text-slate-600">Phân loại: {notice.category}</p>
                    <p className="mt-1 text-sm text-slate-600">Nguồn: {notice.source}</p>
                    <p className="mt-1 text-sm text-slate-600">{notice.scope}</p>
                    <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                      {SAMPLE_BADGE}
                    </p>
                    <p className="mt-2 text-sm text-slate-700">{notice.summary}</p>
                    {notice.guideHref && notice.guideLabel ? (
                      <p className="mt-3 text-sm text-slate-700">
                        Xem thêm:{' '}
                        <a
                          href={notice.guideHref}
                          data-testid={`link-guide-${notice.id}`}
                          className="font-semibold text-teal-700 hover:underline"
                        >
                          {notice.guideLabel}
                        </a>
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            </div>
          ))}
          <div className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4">
            <p className="text-sm text-slate-700">
              Cần hướng dẫn khám bệnh, nằm viện và bảo hiểm y tế? Xem{' '}
              <a
                href="/huong-dan"
                data-testid="link-patient-guide"
                className="font-semibold text-teal-700 hover:underline"
              >
                Hướng dẫn bệnh nhân
              </a>
              . Nhân viên lễ tân / thu ngân xem thêm{' '}
              <a
                href="/so-tay-nhan-vien"
                data-testid="link-staff-handbook"
                className="font-semibold text-teal-700 hover:underline"
              >
                Sổ tay nhân viên
              </a>{' '}
              — quy trình đăng ký khám và bảng mã trạng thái.
            </p>
          </div>
        </section>

        <section id="thong-tin-lien-he" aria-labelledby="h-thong-tin-lien-he" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-thong-tin-lien-he" className="text-lg font-semibold text-slate-900">
            2. Thông tin liên hệ — chờ bệnh viện cung cấp
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Giờ làm việc, số điện thoại, địa chỉ và người liên hệ của bệnh
            viện chưa có trên trang này — bệnh viện cung cấp sau, không tự
            bịa. Khi có thông báo chính thức, các mục dưới đây sẽ được điền
            bằng thông tin thật đã duyệt.
          </p>
          <div className="mt-3 space-y-3">
            <PendingBox id="gio-lam-viec" />
            <PendingBox id="sdt-lien-he" />
            <PendingBox id="dia-chi" />
            <PendingBox id="nguoi-lien-he" />
          </div>
        </section>

        <section id="gioi-han" aria-labelledby="h-gioi-han" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-gioi-han" className="text-lg font-semibold text-slate-900">
            3. Giới hạn và nguồn
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {NOTICES_LIMITS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-600">
            Cập nhật ngày {NOTICES_UPDATED} — phiên bản {NOTICES_VERSION}.
            Nội dung do bệnh viện cung cấp; sửa bằng cách sửa file nội dung
            trong repo rồi deploy lại (không có CMS).
          </p>
          <p className="mt-3 text-sm text-slate-600">
            Tổng số mục đang chờ bệnh viện cung cấp trên trang này:{' '}
            {NOTICES_PENDING_FIELDS.length}.
          </p>
        </section>
      </div>
    </Shell>
  );
}
