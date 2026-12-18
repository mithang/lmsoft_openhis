import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import {
  A11Y_GUIDE_STEPS,
  A11Y_LIMITS,
  BEFORE_VISIT_DOCS,
  BHYT_DOCS,
  BHYT_INVALID_CASES,
  BHYT_SPECIAL_CASES,
  BHYT_STEPS,
  GUIDE_FAQ,
  GUIDE_LIMITS,
  GUIDE_PATTERN_SOURCES,
  GUIDE_SOURCES,
  GUIDE_UPDATED,
  INPATIENT_BRING,
  INPATIENT_DONT_BRING,
  PENDING_FIELDS,
  pendingField,
} from '@/lib/patient-guide';

export const dynamic = 'force-dynamic';

/**
 * /huong-dan — Hướng dẫn bệnh nhân (trang tĩnh, tính năng #16).
 * Một route hub duy nhất, 4 mục là anchor section trong trang:
 * trước khi khám / nằm viện – thăm bệnh / BHYT / FAQ + liên hệ.
 * Không BFF mới, không endpoint mới, không nút ghi.
 * Nội dung riêng của bệnh viện (giờ, SĐT, địa chỉ) KHÔNG bịa — hiển thị
 * rõ "Chưa có thông tin — chờ bệnh viện cung cấp".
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
  { href: '#truoc-khi-kham', label: '1. Trước khi khám' },
  { href: '#nam-vien', label: '2. Nằm viện và thăm bệnh' },
  { href: '#bhyt', label: '3. Bảo hiểm y tế (NĐ 188/2025)' },
  { href: '#faq-lien-he', label: '4. Câu hỏi thường gặp và liên hệ' },
  { href: '#tro-nang', label: '5. Trợ năng (cỡ chữ, tương phản cao, trình đọc màn hình)' },
];

export default async function PatientGuidePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <div data-testid="patient-guide">
        <h1 className="text-2xl font-bold text-slate-900">Hướng dẫn bệnh nhân</h1>
        <p className="mt-1 text-sm text-slate-600">
          Hướng dẫn khám bệnh, nằm viện, thăm bệnh và quy trình bảo hiểm y tế.
          Nội dung cập nhật ngày {GUIDE_UPDATED}. Các mục ghi rõ &ldquo;chưa có
          thông tin&rdquo; là nội dung riêng của bệnh viện, đang chờ bệnh viện cung cấp
          và xác nhận — không phải thông tin chính thức.
        </p>

        <nav aria-label="Mục lục hướng dẫn" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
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

        <div className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4">
          <p className="text-sm text-slate-700">
            Nhân viên lễ tân / thu ngân xem thêm{' '}
            <a
              href="/so-tay-nhan-vien"
              data-testid="link-staff-handbook"
              className="font-semibold text-teal-700 hover:underline"
            >
              Sổ tay nhân viên
            </a>{' '}
            — quy trình đăng ký khám, bảng mã trạng thái, quy tắc 2 định danh
            và đường dây leo thang.
          </p>
        </div>

        <div className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4">
          <p className="text-sm text-slate-700">
            Thông báo mới của bệnh viện (lịch nghỉ lễ, cổng tra cứu mới) xem tại{' '}
            <a
              href="/thong-bao"
              data-testid="link-hospital-notices"
              className="font-semibold text-teal-700 hover:underline"
            >
              Bảng tin — Thông báo bệnh viện
            </a>{' '}
            (chỉ nhân viên đăng nhập). Các tin hiện tại đều là
            nội dung mẫu, chờ bệnh viện duyệt.
          </p>
        </div>

        <section id="truoc-khi-kham" aria-labelledby="h-truoc-khi-kham" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-truoc-khi-kham" className="text-lg font-semibold text-slate-900">
            1. Trước khi khám
          </h2>
          <h3 className="mt-3 font-semibold text-slate-900">Giấy tờ mang theo</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {BEFORE_VISIT_DOCS.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <div className="mt-4 space-y-3">
            <PendingBox id="gio-lam-viec" />
            <PendingBox id="den-som" />
          </div>
          <h3 className="mt-4 font-semibold text-slate-900">
            Quy trình khám BHYT — 7 bước (quy trình chung, theo Bệnh viện Bạc Hà)
          </h3>
          <ol className="mt-1 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {BHYT_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="font-semibold text-slate-900">
                  Bước {i + 1}: {s.title}.
                </span>{' '}
                {s.detail}
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <PendingBox id="quy-trinh-rieng" />
          </div>
        </section>

        <section id="nam-vien" aria-labelledby="h-nam-vien" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-nam-vien" className="text-lg font-semibold text-slate-900">
            2. Nằm viện và thăm bệnh
          </h2>
          <h3 className="mt-3 font-semibold text-slate-900">Đồ mang theo khi nhập viện</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {INPATIENT_BRING.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <h3 className="mt-3 font-semibold text-slate-900">Đồ không nên mang theo</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {INPATIENT_DONT_BRING.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <h3 className="mt-3 font-semibold text-slate-900">Giờ thăm bệnh</h3>
          <div className="mt-2 space-y-3">
            <PendingBox id="gio-tham-benh" />
            <PendingBox id="so-khach-toi-da" />
            <PendingBox id="gio-yen-tinh" />
            <PendingBox id="tre-em-tham-benh" />
          </div>
        </section>

        <section id="bhyt" aria-labelledby="h-bhyt" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-bhyt" className="text-lg font-semibold text-slate-900">
            3. Bảo hiểm y tế — theo Nghị định 188/2025/NĐ-CP
          </h2>
          <h3 className="mt-3 font-semibold text-slate-900">Giấy tờ xuất trình khi khám BHYT</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {BHYT_DOCS.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <h3 className="mt-3 font-semibold text-slate-900">Trường hợp đặc biệt</h3>
          <ul className="mt-1 list-disc space-y-2 pl-5 text-sm text-slate-700">
            {BHYT_SPECIAL_CASES.map((c) => (
              <li key={c.title}>
                <span className="font-semibold text-slate-900">{c.title}:</span> {c.detail}
              </li>
            ))}
          </ul>
          <h3 className="mt-3 font-semibold text-slate-900">Thẻ BHYT được xem là không hợp lệ khi</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {BHYT_INVALID_CASES.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-600">
            Cơ sở khám, chữa bệnh và cơ quan BHXH không được quy định thêm thủ tục
            khám, chữa bệnh BHYT ngoài các thủ tục theo quy định.
          </p>
        </section>

        <section id="faq-lien-he" aria-labelledby="h-faq" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-faq" className="text-lg font-semibold text-slate-900">
            4. Câu hỏi thường gặp và liên hệ
          </h2>
          <dl className="mt-2 space-y-3">
            {GUIDE_FAQ.map((f) => (
              <div key={f.q}>
                <dt className="text-sm font-semibold text-slate-900">{f.q}</dt>
                <dd className="mt-1 text-sm text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-4 font-semibold text-slate-900">Liên hệ từng khoa</h3>
          <div className="mt-2 space-y-3">
            <PendingBox id="sdt-tung-khoa" />
            <PendingBox id="dia-chi" />
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Tổng số mục đang chờ bệnh viện cung cấp trên trang này: {PENDING_FIELDS.length}.
          </p>
        </section>

        <section id="tro-nang" aria-labelledby="h-tro-nang" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-tro-nang" className="text-lg font-semibold text-slate-900">
            5. Trợ năng — cỡ chữ lớn, tương phản cao, trình đọc màn hình
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Mục “Trợ năng” ở đầu mỗi trang (cả trang đăng nhập) cho phép chỉnh cỡ chữ, bật tương phản cao
            và chế độ tối. Lựa chọn được lưu trên máy này, không cần tài khoản.
          </p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {A11Y_GUIDE_STEPS.map((s) => (
              <li key={s.title}>
                <span className="font-semibold text-slate-900">{s.title}:</span> {s.detail}
              </li>
            ))}
          </ol>
          <h3 className="mt-4 font-semibold text-slate-900">Giới hạn thật — cần biết trước khi dùng</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {A11Y_LIMITS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="h-gioi-han" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-gioi-han" className="text-lg font-semibold text-slate-900">
            Giới hạn và nguồn
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {GUIDE_LIMITS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-600">
            Cập nhật ngày {GUIDE_UPDATED}. Nguồn:
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {GUIDE_SOURCES.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="text-teal-700 hover:underline">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-600">Mẫu trình bày tham khảo:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">
            {GUIDE_PATTERN_SOURCES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      </div>
    </Shell>
  );
}
