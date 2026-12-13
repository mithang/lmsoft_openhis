import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import {
  DEMO_EXAMPLE,
  HANDBOOK_LIMITS,
  HANDBOOK_PENDING_FIELDS,
  HANDBOOK_UPDATED,
  HANDBOOK_VERSION,
  PAGE_GUIDES,
  REGISTRATION_CHECKLIST,
  REGISTRATION_STEPS,
  STATUS_CODES,
  STATUS_CODES_UNSEEN,
  TWO_IDENTIFIER_RULES,
  handbookPendingField,
} from '@/lib/staff-handbook';

export const dynamic = 'force-dynamic';

/**
 * /so-tay-nhan-vien — Sổ tay nhân viên (trang tĩnh, tính năng #29).
 * Một route hub duy nhất, 5 mục là anchor section trong trang:
 * quy trình đăng ký khám / bảng mã trạng thái / 2 định danh + khóa màn hình /
 * cách dùng các trang portal / đường dây leo thang.
 * Chỉ nhân viên đăng nhập mới xem (requireOperator). Không BFF mới,
 * không endpoint mới, không nút ghi.
 * Nội dung riêng của bệnh viện (số leo thang, giờ làm việc, quy trình riêng)
 * KHÔNG bịa — hiển thị rõ "Chưa có thông tin — chờ bệnh viện cung cấp".
 * Bảng mã chỉ giải thích mã ĐÃ THẤY trong dữ liệu thật; mã chưa gặp ghi
 * "chưa có ví dụ".
 */
function PendingBox({ id }: { id: string }) {
  const field = handbookPendingField(id);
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
  { href: '#dang-ky-kham', label: '1. Quy trình đăng ký khám (7 bước)' },
  { href: '#ma-trang-thai', label: '2. Bảng mã trạng thái hay gặp' },
  { href: '#hai-dinh-danh', label: '3. Hai định danh + khóa màn hình' },
  { href: '#cach-dung-trang', label: '4. Cách dùng các trang portal' },
  { href: '#leo-thang', label: '5. Đường dây leo thang' },
];

export default async function StaffHandbookPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <div data-testid="staff-handbook">
        <h1 className="text-2xl font-bold text-slate-900">Sổ tay nhân viên</h1>
        <p className="mt-1 text-sm text-slate-600">
          Quy trình và cheat-sheet nghiệp vụ cho nhân viên lễ tân / thu ngân
          dùng portal mới. Chỉ nhân viên đăng nhập mới xem được trang này.
          Cập nhật ngày {HANDBOOK_UPDATED} — phiên bản {HANDBOOK_VERSION}.
          Các mục ghi rõ &ldquo;chưa có thông tin&rdquo; là nội dung riêng của
          bệnh viện, đang chờ bệnh viện cung cấp và xác nhận — không phải
          thông tin chính thức.
        </p>

        <nav aria-label="Mục lục sổ tay" className="mt-4 rounded-md border border-slate-200 bg-white p-4">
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

        <section id="dang-ky-kham" aria-labelledby="h-dang-ky-kham" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-dang-ky-kham" className="text-lg font-semibold text-slate-900">
            1. Quy trình đăng ký khám — 7 bước (khung chung ở quầy)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Khung vận hành chung ở quầy lễ tân — <strong>chờ bệnh viện duyệt
            quy trình riêng</strong>. Quy trình khám BHYT 7 bước của bệnh nhân
            (theo Bệnh viện Bạc Hà) xem tại{' '}
            <a href="/huong-dan#truoc-khi-kham" className="font-medium text-teal-700 hover:underline">
              Hướng dẫn bệnh nhân — Trước khi khám
            </a>
            .
          </p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {REGISTRATION_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="font-semibold text-slate-900">
                  Bước {i + 1}: {s.title}.
                </span>{' '}
                {s.detail}
              </li>
            ))}
          </ol>
          <h3 className="mt-4 font-semibold text-slate-900">
            Checklist trước khi bệnh nhân rời quầy
          </h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {REGISTRATION_CHECKLIST.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <div className="mt-4">
            <PendingBox id="quy-trinh-rieng" />
          </div>
        </section>

        <section id="ma-trang-thai" aria-labelledby="h-ma-trang-thai" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-ma-trang-thai" className="text-lg font-semibold text-slate-900">
            2. Bảng mã trạng thái hay gặp
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Chỉ giải thích các mã <strong>đã thấy trong dữ liệu thật</strong> đã
            probe qua Sett.API. Giá trị thô giữ nguyên — các giá trị còn tiếng
            Trung được ghi rõ &ldquo;chưa dịch&rdquo;, không tự dịch. Mã chưa gặp
            ghi &ldquo;chưa có ví dụ&rdquo;.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Bảng giải thích các mã trạng thái đã thấy trong dữ liệu thật
              </caption>
              <thead>
                <tr className="bg-slate-100 text-left">
                  <th scope="col" className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">Trường</th>
                  <th scope="col" className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">Giá trị thô đã thấy</th>
                  <th scope="col" className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">Ý nghĩa</th>
                  <th scope="col" className="border border-slate-300 px-3 py-2 font-semibold text-slate-900">Ví dụ thật</th>
                </tr>
              </thead>
              <tbody>
                {STATUS_CODES.map((row) => (
                  <tr key={row.field}>
                    <td className="border border-slate-300 px-3 py-2 font-medium text-slate-900">{row.field}</td>
                    <td className="border border-slate-300 px-3 py-2 break-words text-slate-800">
                      {row.rawValue}
                      {row.untranslated ? (
                        <span className="ml-1 whitespace-nowrap rounded bg-amber-100 px-1 text-xs font-semibold text-amber-800">
                          chưa dịch
                        </span>
                      ) : null}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-700">{row.meaning}</td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-700">{row.example ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="mt-4 font-semibold text-slate-900">Mã chưa gặp — chưa có ví dụ</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {STATUS_CODES_UNSEEN.map((u) => (
              <li key={u.field}>
                <span className="font-semibold text-slate-900">{u.field}:</span> {u.note}
              </li>
            ))}
          </ul>
          <h3 className="mt-4 font-semibold text-slate-900">Ví dụ thật — ca chờ khám demo</h3>
          <p className="mt-1 text-sm text-slate-700">
            Bệnh nhân &ldquo;{DEMO_EXAMPLE.patientName}&rdquo; — mã khám{' '}
            <code className="rounded bg-slate-100 px-1">{DEMO_EXAMPLE.mzh}</code>, mã thẻ{' '}
            <code className="rounded bg-slate-100 px-1">{DEMO_EXAMPLE.kh}</code>, mã pinyin{' '}
            <code className="rounded bg-slate-100 px-1">{DEMO_EXAMPLE.pinyinCode}</code>,{' '}
            {DEMO_EXAMPLE.department}, số thứ tự {DEMO_EXAMPLE.queueNo}, ngày đăng ký{' '}
            {DEMO_EXAMPLE.registrationDate}; phí khám ghf {DEMO_EXAMPLE.examFeeGhf} / zlf{' '}
            {DEMO_EXAMPLE.examFeeZlf}. Tìm nhanh ca này bằng mã pinyin &ldquo;AB&rdquo; trên
            bảng hàng đợi.
          </p>
        </section>

        <section id="hai-dinh-danh" aria-labelledby="h-hai-dinh-danh" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-hai-dinh-danh" className="text-lg font-semibold text-slate-900">
            3. Hai định danh trước khi mở hồ sơ + khóa màn hình khi rời máy
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            {TWO_IDENTIFIER_RULES.map((r) => (
              <li key={r.title}>
                <span className="font-semibold text-slate-900">{r.title}:</span> {r.detail}
              </li>
            ))}
          </ol>
        </section>

        <section id="cach-dung-trang" aria-labelledby="h-cach-dung-trang" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-cach-dung-trang" className="text-lg font-semibold text-slate-900">
            4. Cách dùng các trang portal
          </h2>
          <ul className="mt-2 space-y-3">
            {PAGE_GUIDES.map((g) => (
              <li key={g.href}>
                <a href={g.href} className="text-sm font-semibold text-teal-700 hover:underline">
                  {g.label}
                </a>
                <p className="mt-1 text-sm text-slate-700">{g.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="leo-thang" aria-labelledby="h-leo-thang" className="mt-6 scroll-mt-4 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-leo-thang" className="text-lg font-semibold text-slate-900">
            5. Đường dây leo thang
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Gặp tình huống chưa biết xử lý (bệnh nhân cấp cứu tại quầy, hệ thống
            lỗi, mất mạng, giấy tờ lạ, tranh chấp phí) thì liên hệ đầu mối theo
            quy định của bệnh viện — không tự quyết ngoài thẩm quyền.
          </p>
          <div className="mt-3 space-y-3">
            <PendingBox id="so-leo-thang" />
            <PendingBox id="sdt-tung-khoa" />
            <PendingBox id="xu-ly-su-co" />
          </div>
        </section>

        <section aria-labelledby="h-gioi-han" className="mt-6 rounded-md border border-slate-200 bg-white p-4">
          <h2 id="h-gioi-han" className="text-lg font-semibold text-slate-900">
            Giới hạn và nguồn
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {HANDBOOK_LIMITS.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-slate-600">
            Cập nhật ngày {HANDBOOK_UPDATED} — phiên bản {HANDBOOK_VERSION}.
            Tổng số mục đang chờ bệnh viện cung cấp trên trang này:{' '}
            {HANDBOOK_PENDING_FIELDS.length}.
          </p>
          <p className="mt-3 text-sm text-slate-600">
            Xem thêm:{' '}
            <a href="/huong-dan" className="font-medium text-teal-700 hover:underline">
              Hướng dẫn bệnh nhân
            </a>
            {' '}— quy trình khám BHYT 7 bước và giấy tờ mang theo.
          </p>
        </section>
      </div>
    </Shell>
  );
}
