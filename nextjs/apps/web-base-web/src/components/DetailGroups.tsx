/**
 * Nhóm chi tiết chỉ-đọc (Server Component, dot-62) — render các nhóm
 * field dạng definition list. Giá trị đã format thành chuỗi ở page;
 * field null/rỗng hiện "—", không bịa giá trị.
 */

import React, { useId } from 'react';
import { formatCellValue } from '@his-next/i18n';
import { isNonFiniteText } from '@/lib/identity-text';

export interface DetailGroup {
  title: string;
  rows: { label: string; value: string }[];
}

export function fmtDetail(v: unknown, key?: string): string {
  // dot-2054: chi tiết hết JSON object/'true' thô/Infinity/trắng
  // (dot-2057 formatCellValue dùng chung cũng '—' object/trắng/
  // Infinity); bool giữ Có/Không, scalar thật qua format gốc.
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (typeof v === 'number')
    return Number.isFinite(v) ? formatCellValue(v, key) : '—';
  if (typeof v === 'string') {
    const t = v.trim();
    if (t === '' || isNonFiniteText(t)) return '—';
    return formatCellValue(t, key);
  }
  return '—';
}

export function DetailGroups({ groups }: { groups: DetailGroup[] }) {
  // Vòng 71 S3 a11y: tiền tố id duy nhất theo instance — id chỉ
  // theo chỉ số nhóm trùng nhau khi hai khối DetailGroups cùng
  // trang, aria-labelledby khối sau trỏ về tiêu đề khối đầu.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  // dot-3412: trạng thái rỗng có hướng dẫn thay khoảng trắng lặng
  // (mẫu HIS/EMR), senior tự approve; chỉ trình bày, không đổi dữ liệu.
  // Vòng 61 S2 mẫu 3 (residual vòng 58): hộp rỗng về nền trắng
  // full ngang, viền xám mảnh vuông góc, vạch trái một xanh
  // #003087, chữ căn trái nghiêm túc, không bóng; màu chữ hộp
  // ngoài xanh để vạch currentColor của globals.css đúng một
  // xanh, chữ thật tối trong span. Giữ nguyên câu chữ, role và
  // data-testid.
  if (groups.length === 0) {
    return (
      <p role="status" data-testid="detail-groups-empty" className="mt-4 flex min-h-[88px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-6 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
        <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Chưa có thông tin chi tiết để hiển thị.</span>
      </p>
    );
  }
  // Vòng 13 S6 (senior tự duyệt, mẫu thẻ chi tiết HIS/EMR): đầu
  // nhóm có vạch xanh biển + số mục, nhãn không ép chữ hoa (dấu
  // tiếng Việt dễ đọc hơn), nhóm không dòng và giá trị trắng hiện
  // tường minh thay khoảng trống; khóa React kèm chỉ số để hai
  // nhóm/nhãn trùng tên không va nhau. Chỉ trình bày, không đổi
  // dữ liệu gốc.
  // Vòng 35 S4 mẫu 3 (trắng/xám, một xanh #003087): bỏ vạch màu
  // trên đỉnh thẻ, huy hiệu đếm mục và điểm nhấn trang trí; số mục
  // là chữ thường, các dòng thông tin là khung trắng viền xám.
  // Vòng 61 S2: khung nhóm và lưới dòng full ngang, hộp nhóm
  // rỗng trắng vạch trái một xanh như hộp rỗng toàn cục.
  // Vòng 67 S2 mẫu 3: dải đầu nhóm trắng trải hết chiều ngang
  // căn trái; hộp nhóm rỗng giữ nguyên trắng hết ngang, vạch
  // trái một xanh #003087 đã khóa vòng 61.
  // Vòng 71 S3 a11y: giá trị trống/"—" (fmtDetail đổi null
  // thành "—") hiện gạch aria-hidden kèm sr-only "Chưa có dữ
  // liệu" để trình đọc màn hình không bỏ qua; vạch trái một
  // xanh ép Highlight ở forced-colors.
  // Vòng 78 S2 mẫu 3: hai hộp rỗng về rounded-sm + max-w-none
  // như khung nhóm/toàn cổng (trước rounded-none thiếu
  // max-w-none); số mục thôi bị justify-between đẩy sang phải
  // như chip co cụm, về hàng chữ căn trái dưới tiêu đề.
  // Không đổi dữ liệu gốc, nhãn truy cập hay data-testid.
  return (
    <div className="mt-4 flex w-full min-w-0 flex-col gap-6" data-testid="detail-groups">
      {groups.map((g, gi) => (
        <section
          key={`${g.title}-${gi}`}
          aria-labelledby={`detail-group-title-${uid}-${gi}`}
          className="w-full min-w-0 rounded-sm border border-[#d8dde0] bg-white p-4 shadow-none sm:p-5"
        >
          <div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 border-b border-[#d8dde0] bg-white pb-3 text-left">
            <div className="min-w-0 border-l-4 border-l-[#003087] pl-3 forced-colors:border-l-[Highlight]">
              <p className="text-sm font-bold uppercase tracking-[0.08em] text-[#003087]">
                Chi tiết · Chỉ đọc
              </p>
              <h2 id={`detail-group-title-${uid}-${gi}`} className="mt-1 min-w-0 break-words text-xl font-extrabold tracking-tight text-[#212b32] [overflow-wrap:anywhere]">{g.title}</h2>
            </div>
            <span className="inline-flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left text-sm font-semibold tabular-nums text-[#4c6272] [overflow-wrap:anywhere]">
              {g.rows.length.toLocaleString('vi-VN')} mục thông tin
            </span>
          </div>
          {g.rows.length === 0 ? (
            <p role="status" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-3 py-4 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
              <span className="min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]">Nhóm này chưa có thông tin chi tiết.</span>
            </p>
          ) : (
            <dl className="mt-3 grid w-full min-w-0 gap-2 md:grid-cols-2">
              {g.rows.map((r, ri) => (
                <div key={`${r.label}-${ri}`} className="flex min-h-[44px] min-w-0 flex-col justify-start gap-0.5 rounded-sm border border-[#d8dde0] bg-white px-3 py-2 text-left shadow-none">
                  <dt className="flex min-w-0 items-center gap-2 break-words text-sm font-bold text-[#4c6272] [overflow-wrap:anywhere]">
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">{r.label}</span>
                  </dt>
                  <dd className="break-words text-sm font-semibold leading-6 tabular-nums text-[#212b32] [overflow-wrap:anywhere]">{r.value.trim() === '' || r.value.trim() === '—' ? (<><span aria-hidden="true">—</span><span className="sr-only">Chưa có dữ liệu</span></>) : r.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}
    </div>
  );
}
