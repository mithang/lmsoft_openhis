'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchStaffPicture } from './staff-picture';
import type { StaffRelationsFetch } from './staff-relations';

/**
 * dot-2521 (review74 A211 Staff/GetFormPicture): xem trước chữ
 * ký hiện có của nhân viên đã chọn, chỉ-đọc, đúng gốc
 * dot-2629 review110 A211: dùng cả trong form sửa nhân viên
 * (BaseCrudClient staffSignaturePreview, orgId = OrganizeId
 * của GetFormJson như data.OrganizeId gốc) lẫn panel quan hệ.
 * Views/Staff/Form.cshtml — nhãn "Xem trước chữ ký:", img
 * dzqmImage alt "Ảnh chữ ký điện tử" cao 40px (h-10) rộng tự
 * nhiên, nạp tự động khi mở bản ghi sửa (ở đây: khi chọn nhân
 * viên ở panel quan hệ, orgId = cơ sở đã chọn ở DDL như
 * data.OrganizeId của dòng lưới). Khác gốc ở chỗ trung thực
 * hơn: chưa có chữ ký hiện chữ rõ thay vì img trống, lỗi nạp
 * hiện tường minh kèm tải lại thay vì lặng (không hiện rỗng
 * giả khi chưa đọc được). Tải ảnh/chữ ký lên (dzqmUpload gốc,
 * FileUpLoad A208) không mở — API Staff_FileUpLoad chặn
 * multipart, cần endpoint file riêng; không input/nút upload
 * giả tại đây.
 * dot-2641 review114 slice3 (A211): base64 canonical nhưng byte
 * không phải jpg/png thật qua được regex — img onError rơi
 * trạng thái lỗi + tải lại tường minh thay ảnh vỡ lặng như gốc.
 */

const browserFetch: StaffRelationsFetch = (input, init) => fetch(input, init);

type PictureState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; image: string | null };

export function StaffSignaturePreview({
  staffId,
  organizeId,
}: {
  staffId: string;
  organizeId: string;
}) {
  const [state, setState] = useState<PictureState>({ kind: 'loading' });
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const token = ++requestRef.current;
    setState({ kind: 'loading' });
    try {
      const image = await fetchStaffPicture(browserFetch, staffId, organizeId);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', image });
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({
        kind: 'error',
        message: e instanceof Error && e.message ? e.message : 'Không gọi được API gốc',
      });
    }
  }, [staffId, organizeId]);

  useEffect(() => {
    // dot-2629 A211: tạo mới chưa có keyValue như form gốc
    // không gọi GetFormPicture; hiện trạng thái 0 dòng trung
    // thực thay vì lỗi/tải lại giả.
    if (!staffId.trim()) return;
    void load();
  }, [load, staffId]);

  return (
    <div
      data-testid="staff-picture"
      className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2"
    >
      <span className="text-sm font-medium text-slate-700">Xem trước chữ ký:</span>
      {!staffId.trim() ? (
        <span data-testid="staff-picture-empty" className="text-sm text-slate-600">
          Chưa có bản ghi nhân viên nên chưa có ảnh chữ ký điện tử.
        </span>
      ) : state.kind === 'loading' ? (
        <span role="status" className="text-sm text-slate-600">Đang tải ảnh chữ ký…</span>
      ) : state.kind === 'error' ? (
        <>
          <span aria-live="polite" className="text-sm text-red-700">
            Không tải được ảnh chữ ký: {state.message}
          </span>
          <button
            type="button"
            data-testid="staff-picture-retry"
            onClick={() => void load()}
            className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Tải lại
          </button>
        </>
      ) : state.image ? (
        // Ảnh data URI jpg/png đã typed fail-closed ở BFF + staff-picture;
        // img thường như dzqmImage gốc (next/image không cho data URI động).
        <img
          data-testid="staff-picture-image"
          src={state.image}
          alt="Ảnh chữ ký điện tử"
          onError={() =>
            setState((prev) =>
              prev.kind === 'loaded' && prev.image === state.image
                ? {
                    kind: 'error',
                    message:
                      'Ảnh chữ ký trả về không hiển thị được (dữ liệu ảnh hỏng), vui lòng kiểm tra lại',
                  }
                : prev,
            )
          }
          className="h-10 w-auto max-w-full rounded border border-slate-200 bg-white object-contain"
        />
      ) : (
        <span data-testid="staff-picture-empty" className="text-sm text-slate-600">
          Nhân viên chưa có ảnh chữ ký điện tử.
        </span>
      )}
      <span className="w-full text-xs text-slate-500">
        Chữ ký điện tử (jpg/png): ảnh hiện có chỉ để xem; tải ảnh/chữ ký lên
        (dzqmUpload) không mở — máy chủ chặn upload, cần endpoint file riêng.
      </span>
    </div>
  );
}
