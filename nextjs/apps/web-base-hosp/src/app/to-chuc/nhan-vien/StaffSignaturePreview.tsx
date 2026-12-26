'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  STAFF_PICTURE_ACCEPT,
  STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE,
  formatStaffPictureSize,
  validateStaffPictureFile,
} from '@/lib/staff-picture-upload';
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
 * giả khi chưa đọc được).
 * dot-2641 review114 slice3 (A211): base64 canonical nhưng byte
 * không phải jpg/png thật qua được regex — img onError rơi
 * trạng thái lỗi + tải lại tường minh thay ảnh vỡ lặng như gốc
 * (dot-2779 chặn sớm hơn bằng magic bytes ở staff-picture).
 * dot-2779 review141 slice4 (A211 + dzqmUpload/FileUpLoad
 * A208): thêm chọn file như dzqmUpload gốc — validate đuôi
 * .jpg/.png + MIME khớp + <=10kb + magic bytes (lib
 * staff-picture-upload, chặt hơn regex file.type gốc cho qua
 * .bmp/.jpeg rồi server reject lặng), preview local h-10 như
 * dzqmImage, lỗi inline aria-live/aria-invalid, bỏ chọn được.
 * Lưu lên máy chủ vẫn BLOCKED (API Staff_FileUpLoad chặn
 * multipart, BFF không allowlist, cần endpoint file riêng):
 * ảnh hợp lệ hiện cảnh báo CHƯA LƯU tường minh, tuyệt đối
 * không POST/không nút tải lên giả. Đổi nhân viên/cơ sở là
 * bỏ lựa chọn local để không gắn nhầm người.
 */

const browserFetch: StaffRelationsFetch = (input, init) => fetch(input, init);

type PictureState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; image: string | null };

type LocalSelection = { name: string; size: number; url: string };

export function StaffSignaturePreview({
  staffId,
  organizeId,
}: {
  staffId: string;
  organizeId: string;
}) {
  const [state, setState] = useState<PictureState>({ kind: 'loading' });
  const [selected, setSelected] = useState<LocalSelection | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const requestRef = useRef(0);
  const selectedUrlRef = useRef<string | null>(null);
  // dot-2786: token lựa chọn local — đổi nhân viên/cơ sở hoặc
  // chọn file mới làm kết quả đọc file cũ hết hiệu lực, tránh
  // preview của người trước gắn nhầm người sau khi đọc chậm.
  const selectionTokenRef = useRef(0);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const clearSelection = useCallback(() => {
    if (selectedUrlRef.current) {
      URL.revokeObjectURL(selectedUrlRef.current);
      selectedUrlRef.current = null;
    }
    setSelected(null);
  }, []);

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

  // Đổi nhân viên/cơ sở: lựa chọn local của người trước không
  // được ở lại gắn nhầm người sau.
  useEffect(() => {
    selectionTokenRef.current += 1;
    clearSelection();
    setUploadError(null);
    setChecking(false);
  }, [staffId, organizeId, clearSelection]);

  useEffect(
    () => () => {
      selectionTokenRef.current += 1;
      if (selectedUrlRef.current) URL.revokeObjectURL(selectedUrlRef.current);
    },
    [],
  );

  async function onFileChange(input: HTMLInputElement) {
    const file = input.files?.[0];
    // Xóa giá trị input để chọn lại cùng tệp sau lỗi vẫn kích
    // hoạt change; tên/kích thước hiển thị do state giữ.
    input.value = '';
    if (!file) return;
    const token = ++selectionTokenRef.current;
    setChecking(true);
    setUploadError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (selectionTokenRef.current !== token) return;
      const result = validateStaffPictureFile({
        name: file.name,
        type: file.type,
        size: file.size,
        bytes,
      });
      if (!result.ok) {
        clearSelection();
        setUploadError(result.error);
        return;
      }
      clearSelection();
      const url = URL.createObjectURL(file);
      selectedUrlRef.current = url;
      setSelected({ name: file.name, size: file.size, url });
    } catch {
      if (selectionTokenRef.current !== token) return;
      clearSelection();
      setUploadError('Không đọc được tệp ảnh đã chọn, vui lòng chọn lại');
    } finally {
      if (selectionTokenRef.current === token) setChecking(false);
    }
  }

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

      <div className="w-full border-t border-slate-200 pt-2">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-slate-700"
        >
          Chữ ký điện tử (jpg/png):
        </label>
        <input
          id={inputId}
          data-testid="staff-picture-upload"
          type="file"
          accept={STAFF_PICTURE_ACCEPT}
          aria-invalid={uploadError ? true : undefined}
          aria-describedby={uploadError ? `${hintId} ${errorId}` : hintId}
          disabled={checking}
          onChange={(e) => void onFileChange(e.currentTarget)}
          className="mt-1 block w-full max-w-md text-sm text-slate-700 file:mr-3 file:rounded-md file:border file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-100"
        />
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          Chỉ .jpg/.png, tối đa 10kb như hệ thống gốc. Chọn ảnh để kiểm tra
          (loại, kích thước, nội dung ảnh thật) và xem trước tại chỗ; lưu
          lên máy chủ chưa mở.
        </p>
        {checking ? (
          <p role="status" className="mt-1 text-sm text-slate-600">
            Đang kiểm tra ảnh đã chọn…
          </p>
        ) : null}
        {uploadError ? (
          <p
            id={errorId}
            data-testid="staff-picture-upload-error"
            aria-live="polite"
            className="mt-1 text-sm text-red-700"
          >
            {uploadError}
          </p>
        ) : null}
        {selected ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {/* Preview local object URL của file vừa validate magic
                bytes; cao 40px như dzqmImage gốc. */}
            <img
              data-testid="staff-picture-local-preview"
              src={selected.url}
              alt="Ảnh chữ ký điện tử đã chọn (chưa lưu)"
              onError={() => {
                clearSelection();
                setUploadError(
                  'Ảnh đã chọn không hiển thị được (dữ liệu ảnh hỏng), vui lòng chọn lại',
                );
              }}
              className="h-10 w-auto max-w-full rounded border border-amber-300 bg-white object-contain"
            />
            <span className="text-sm text-slate-700">
              {selected.name} ({formatStaffPictureSize(selected.size)})
            </span>
            <button
              type="button"
              data-testid="staff-picture-upload-clear"
              onClick={() => {
                clearSelection();
                setUploadError(null);
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Bỏ ảnh đã chọn
            </button>
            <p
              data-testid="staff-picture-upload-blocked"
              aria-live="polite"
              className="w-full rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            >
              {STAFF_PICTURE_UPLOAD_BLOCKED_MESSAGE}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
