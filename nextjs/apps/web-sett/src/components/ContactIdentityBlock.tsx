'use client';

import {
  displayIdentityValue,
  formatAddress,
  formatBirthDate,
  hasContactPersonData,
  type ContactIdentity,
} from '@/lib/contact-identity';

/**
 * Khối "Thông tin liên hệ & nhân thân" dùng chung — tính năng #37 (bổ sung
 * cho #2 /tra-cuu-benh-nhan và #6 /lich-su-kham, nghiên cứu 2026-12-12).
 *
 * Nguồn: 1 dòng registration `OutPatientRegistrationQuery` (BFF đã wire,
 * không gọi thêm). Nhận sẵn `ContactIdentity` đã trích (lib/contact-identity
 * .ts) — #2 trích từ dòng registration đầu tiên, #6 trích từ lần khám mới
 * nhất có dữ liệu.
 *
 * Hiển thị thật: giá trị null -> "—"; giá trị còn tiếng Trung -> thô +
 * "(chưa dịch)"; `idCardNo` trùng `zjh` nên chỉ hiện `zjh` một lần;
 * `ContactNum` chỉ hiện dòng riêng khi proc trả giá trị khác null. Trên demo,
 * nhóm người liên hệ trống hoàn toàn (tên/SĐT/quan hệ đều null) — hiện ghi
 * chú trống thật cho nhóm này; địa chỉ và số sổ BHYT vẫn có giá trị thật nên
 * hiện đúng giá trị, không bịa, không giấu khối.
 *
 * Quyền riêng tư: khối chứa địa chỉ + số giấy tờ + SĐT người liên hệ — CHỈ
 * hiện ở bản nội bộ (cả 2 trang đều `requireOperator`), không đưa ra bản
 * công khai.
 */
export function ContactIdentityBlock({
  identity,
  mzh,
  sourceLabel,
}: {
  identity: ContactIdentity;
  /** Số khám bệnh của dòng registration nguồn (để đối chiếu). */
  mzh?: string | null;
  /** Ghi rõ khối lấy từ đâu (dòng registration đầu tiên / lần khám nào). */
  sourceLabel: string;
}) {
  const address = formatAddress(identity);
  const noContactPerson = !hasContactPersonData(identity);

  return (
    <section
      data-testid="contact-identity-block"
      data-mzh={mzh ?? ''}
      aria-label="Thông tin liên hệ và nhân thân"
      className="rounded-md border border-slate-200 bg-white p-4"
    >
      <h2 className="text-lg font-semibold text-slate-900">Thông tin liên hệ &amp; nhân thân</h2>
      <p className="mt-1 text-sm text-slate-600">{sourceLabel}</p>
      {noContactPerson ? (
        <p data-testid="contact-identity-empty-note" className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Chưa có thông tin người liên hệ trong dữ liệu trả về — tên, số điện thoại và quan hệ của người liên hệ đều
          trống trong dữ liệu Sett.API trả về; các mục để trống hiển thị “—”, không phải lỗi. Giá trị thật chỉ hiện
          khi bệnh viện có dữ liệu liên hệ đầy đủ.
        </p>
      ) : null}
      <dl className="mt-3 grid min-w-0 grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Giới tính:</dt>
          <dd data-testid="contact-identity-sex" className="min-w-0 break-words text-slate-600">
            {displayIdentityValue(identity.sexValue, identity.sex)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Ngày sinh:</dt>
          <dd data-testid="contact-identity-birth" className="min-w-0 break-words text-slate-600">
            {formatBirthDate(identity.birth)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Tuổi:</dt>
          <dd data-testid="contact-identity-age" className="min-w-0 break-words text-slate-600">
            {identity.nlshow ?? '—'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Số giấy tờ (zjh):</dt>
          <dd data-testid="contact-identity-zjh" className="min-w-0 break-words text-slate-600">
            {identity.zjh ?? '—'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Loại giấy tờ:</dt>
          <dd data-testid="contact-identity-zjlx" className="min-w-0 break-words text-slate-600">
            {displayIdentityValue(identity.zjlxValue, identity.zjlx)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Tình trạng hôn nhân:</dt>
          <dd data-testid="contact-identity-marital" className="min-w-0 break-words text-slate-600">
            {displayIdentityValue(identity.maritalStatusValue, identity.maritalStatus)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Trạng thái đăng ký:</dt>
          <dd data-testid="contact-identity-status" className="min-w-0 break-words text-slate-600">
            {displayIdentityValue(identity.statusValue, identity.status)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Địa chỉ:</dt>
          <dd data-testid="contact-identity-address" className="min-w-0 break-words text-slate-600">
            {address ?? '—'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Người liên hệ:</dt>
          <dd data-testid="contact-identity-contact-name" className="min-w-0 break-words text-slate-600">
            {identity.contPerName ?? '—'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">SĐT người liên hệ:</dt>
          <dd data-testid="contact-identity-contact-phone" className="min-w-0 break-words text-slate-600">
            {identity.contPerPhone ?? '—'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Quan hệ với bệnh nhân:</dt>
          <dd data-testid="contact-identity-contact-rel" className="min-w-0 break-words text-slate-600">
            {displayIdentityValue(identity.contPerRelValue, identity.contPerRel)}
          </dd>
        </div>
        {identity.contactNum ? (
          <div className="flex min-w-0 flex-wrap gap-1">
            <dt className="font-semibold text-slate-800">SĐT liên hệ (ContactNum):</dt>
            <dd data-testid="contact-identity-contact-num" className="min-w-0 break-words text-slate-600">
              {identity.contactNum}
            </dd>
          </div>
        ) : null}
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Số BHYT (ybjsh):</dt>
          <dd data-testid="contact-identity-ybjsh" className="min-w-0 break-words text-slate-600">
            {identity.ybjsh ?? '—'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          <dt className="font-semibold text-slate-800">Số sổ BHYT (sbbh):</dt>
          <dd data-testid="contact-identity-sbbh" className="min-w-0 break-words text-slate-600">
            {identity.sbbh ?? '—'}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-slate-500">
        Chỉ hiển thị cho nhân viên đã đăng nhập (bản nội bộ) — khối này chứa địa chỉ, số giấy tờ và số điện thoại
        người liên hệ. Giá trị thô từ Sett.API giữ nguyên, không tự dịch.
      </p>
    </section>
  );
}
