import Link from 'next/link';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import {
  INTRO_LIMITS,
  INTRO_SAMPLE_BADGE,
  INTRO_UPDATED,
  INTRO_VERSION,
  introPendingField,
} from '@/lib/hospital-intro';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu bệnh viện (trang tĩnh, tính năng #48).
 * Trang NỘI BỘ (requireOperator, theo mẫu #16 /huong-dan và #32
 * /thong-bao) — chỉ nhân viên đăng nhập mới xem.
 * Khung + nội dung chung làm được ngay; field chờ bệnh viện điền
 * (tên các khoa, giờ làm việc, địa chỉ, SĐT, sơ đồ đến viện) hiển thị
 * rõ "Chưa có thông tin — chờ bệnh viện cung cấp". KHÔNG bịa giờ,
 * địa chỉ, SĐT hay tên khoa; KHÔNG copy nội dung từ #16/#32 sang làm
 * như nội dung mới (chỉ link sang 2 trang đó). Không BFF mới, không
 * endpoint mới, không nút ghi.
 */
function PendingBox({ id }: { id: string }) {
  const field = introPendingField(id);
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

export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu bệnh viện</h1>
      <p className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
        {INTRO_SAMPLE_BADGE}
      </p>
      <p className="mt-2 text-sm text-slate-600">
        Trang này giới thiệu chung về bệnh viện cho bệnh nhân và người nhà lần đầu đến
        viện: bệnh viện làm gì, có những khoa nào, làm việc giờ nào, ở đâu và liên hệ
        ra sao. Nội dung riêng của bệnh viện chưa được cung cấp nên các mục dưới đây
        để trống có ghi rõ — khi bệnh viện cung cấp nội dung thật, trang này sẽ được
        điền đầy đủ.
      </p>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Giới thiệu chung</h2>
        <p className="mt-2 text-sm text-slate-700">
          Bệnh viện khám chữa bệnh ngoại trú và nội trú. Portal này là cổng kế toán
          viện phí của bệnh viện — đăng ký khám, thu ngân ngoại trú, ghi sổ nội trú,
          quyết toán ra viện, xác nhận phí, bảo hiểm, tải lên DRG và báo cáo viện phí.
        </p>
        <h3 className="mt-4 font-semibold text-slate-900">Portal kế toán viện phí làm gì</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Đăng ký khám ngoại trú / đặt lịch hẹn (danh sách chờ khám thật qua Sett.API).</li>
          <li>Thu ngân ngoại trú: thu phí khám (ghf), phí điều trị (zlf); hoàn tiền; quyết toán ngày.</li>
          <li>Nội trú: nhập viện, ghi sổ phí điều trị, hoàn tiền, quyết toán ra viện.</li>
          <li>Xác nhận phí, phiếu điều trị, danh sách điều trị hoàn thành.</li>
          <li>Bảo hiểm thương mại / bảo hiểm y tế, tải lên DRG/JG.</li>
          <li>Thanh toán ví (MicroPay), tra cứu đơn hàng, báo cáo viện phí / báo cáo tháng.</li>
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          Tiền tệ hiển thị theo vi-VN (dấu &apos;,&apos; thập phân, dấu &apos;.&apos; phân cách hàng nghìn).
          Dữ liệu nghiệp vụ đã nối thật qua Sett.API parity (đăng ký, thu ngân, nhập viện, tạm ứng,
          quyết toán, báo cáo, danh mục); mục còn chặn (engine thanh toán, BHYT/DRG/JG, mẫu in)
          ghi rõ ở từng trang. Trang này chỉ mô tả chung, không chứa số liệu.
        </p>
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Các khoa</h2>
        <div className="mt-2">
          <PendingBox id="danh-sach-khoa" />
        </div>
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Giờ làm việc</h2>
        <div className="mt-2">
          <PendingBox id="gio-lam-viec" />
        </div>
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Địa chỉ và liên hệ</h2>
        <div className="mt-2 space-y-2">
          <PendingBox id="dia-chi" />
          <PendingBox id="sdt-lien-he" />
        </div>
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Sơ đồ đến viện</h2>
        <div className="mt-2">
          <PendingBox id="so-do-den-vien" />
        </div>
      </div>

      <div className="mt-4 rounded-md border border-teal-300 bg-teal-50 p-4">
        <h2 className="text-lg font-semibold text-teal-900">Xem thêm</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-teal-800">
          <li>
            <Link prefetch={false} href="/huong-dan" className="font-semibold underline">
              Hướng dẫn bệnh nhân
            </Link>{' '}
            — giấy tờ mang theo, quy trình khám, nằm viện, bảo hiểm y tế.
          </li>
          <li>
            <Link prefetch={false} href="/thong-bao" className="font-semibold underline">
              Bảng tin bệnh viện
            </Link>{' '}
            — thông báo mới nhất của bệnh viện.
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Giới hạn và nguồn</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {INTRO_LIMITS.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Phiên bản {INTRO_VERSION} — cập nhật {INTRO_UPDATED}.
        </p>
      </div>
    </Shell>
  );
}
