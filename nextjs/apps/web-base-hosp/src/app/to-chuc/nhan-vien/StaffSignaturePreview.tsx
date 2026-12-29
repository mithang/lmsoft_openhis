'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  STAFF_PICTURE_ACCEPT,
  formatStaffPictureSize,
  validateStaffPictureFile,
} from '@/lib/staff-picture-upload';
import { fetchStaffPicture, uploadStaffPicture } from './staff-picture';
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
 * dot-2794 review143: lưu thật — nút "Lưu ảnh chữ ký" POST
 * Staff_FileUpLoad base64 qua BFF (validator strict + backend
 * validate lại + SubmitFor), thành công nạp lại
 * GetFormPicture chứng minh ảnh máy chủ, lỗi giữ lựa chọn +
 * hiện lỗi tường minh. Chưa có bản ghi nhân viên thì chưa
 * lưu được (gốc FileUpLoad cần staffId sau SubmitForm). Đổi
 * nhân viên/cơ sở là bỏ lựa chọn local để không gắn nhầm
 * người; đang lưu thì khóa chọn/bỏ/lưu để không đua trạng
 * thái.
 */

const browserFetch: StaffRelationsFetch = (input, init) => fetch(input, init);

type PictureState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; image: string | null };

type LocalSelection = {
  name: string;
  size: number;
  url: string;
  contentType: string;
  contentBase64: string;
};

/** Byte ảnh đã validate -> base64 gửi BFF (chunk tránh tràn stack). */
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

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
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const requestRef = useRef(0);
  const selectedUrlRef = useRef<string | null>(null);
  // dot-2786: token lựa chọn local — đổi nhân viên/cơ sở hoặc
  // chọn file mới làm kết quả đọc file cũ hết hiệu lực, tránh
  // preview của người trước gắn nhầm người sau khi đọc chậm.
  const selectionTokenRef = useRef(0);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  // dot-2849: id panel/nút cho pending focus + aria-controls
  // (useId vì component dùng ở cả form sửa lẫn panel quan hệ).
  const panelId = useId();
  const saveBtnId = useId();
  const retryBtnId = useId();
  const clearBtnId = useId();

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
    // dot-2849: pending focus của nhân viên/cơ sở trước không
    // được trả sang người sau.
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    clearSelection();
    setUploadError(null);
    setChecking(false);
    setSaving(false);
    setSaved(false);
  }, [staffId, organizeId, clearSelection]);
  // dot-2849 (review152 X-21): nút Lưu disabled={saving} và
  // unmount khi thành công, nút Tải lại unmount khi sang
  // loading, ô file disabled={checking} — focus rơi BODY suốt
  // chu kỳ bất đồng bộ, xong không ai trả. Pending {gốc, kề,
  // panel} + armed gate theo chu kỳ thật, chỉ trả khi focus đã
  // rơi BODY (mẫu dot-2752/2811/2823/2828/2840). Effect đặt
  // sau effect đổi nhân viên/cơ sở để pending của người trước
  // bị xóa trước khi có thể trả focus.
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (saving || checking || state.kind === 'loading') {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [saving, checking, state.kind]);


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
    // dot-2849: ô file disabled={checking} làm focus rơi BODY
    // trong lúc đọc/kiểm tra tệp (ngoài mẫu số 18 của họ).
    pendingFocusRef.current = { id: inputId, fallbackId: panelId, panelId };
    setChecking(true);
    setUploadError(null);
    setSaved(false);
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
      setSelected({
        name: file.name,
        size: file.size,
        url,
        contentType: result.mime,
        contentBase64: bytesToBase64(bytes),
      });
    } catch {
      if (selectionTokenRef.current !== token) return;
      clearSelection();
      setUploadError('Không đọc được tệp ảnh đã chọn, vui lòng chọn lại');
    } finally {
      if (selectionTokenRef.current === token) setChecking(false);
    }
  }

  async function onSave() {
    if (!selected || saving || !staffId.trim()) return;
    const token = selectionTokenRef.current;
    const targetStaffId = staffId;
    const targetOrganizeId = organizeId;
    const file = {
      fileName: selected.name,
      contentType: selected.contentType,
      contentBase64: selected.contentBase64,
    };
    // dot-2849: pending trước chu kỳ lưu — thành công nút Lưu
    // unmount cùng lựa chọn local nên kề là ô file.
    pendingFocusRef.current = { id: saveBtnId, fallbackId: inputId, panelId };
    setSaving(true);
    setUploadError(null);
    setSaved(false);
    try {
      await uploadStaffPicture(browserFetch, targetStaffId, targetOrganizeId, file);
      // Đổi nhân viên/cơ sở trong lúc lưu: ảnh đã lưu cho đúng
      // người đích đã chụp, không gắn trạng thái sang người sau.
      if (selectionTokenRef.current !== token) return;
      clearSelection();
      setSaved(true);
      await load();
    } catch (e) {
      if (selectionTokenRef.current !== token) return;
      setUploadError(
        e instanceof Error && e.message
          ? e.message
          : 'Không lưu được ảnh chữ ký, vui lòng thử lại',
      );
    } finally {
      if (selectionTokenRef.current === token) setSaving(false);
    }
  }

  return (
    <div
      id={panelId}
      tabIndex={-1}
      aria-busy={saving || checking || state.kind === 'loading'}
      data-testid="staff-picture"
      className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2"
    >
      <span className="text-sm font-medium text-slate-700">Xem trước chữ ký:</span>
      {!staffId.trim() ? (
        <span data-testid="staff-picture-empty" className="text-sm text-slate-600">
          Chưa có bản ghi nhân viên nên chưa có ảnh chữ ký điện tử.
        </span>
      ) : state.kind === 'loading' ? (
        <span role="status" className="his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải ảnh chữ ký…</span>
      ) : state.kind === 'error' ? (
        <>
          <span aria-live="polite" className="text-sm text-red-700">
            Không tải được ảnh chữ ký: {state.message}
          </span>
          <button
            id={retryBtnId}
            type="button"
            aria-controls={panelId}
            data-testid="staff-picture-retry"
            onClick={() => {
              // dot-2849: pending trước load() — nút Tải lại
              // unmount khi sang loading, kề là ô file.
              pendingFocusRef.current = { id: retryBtnId, fallbackId: inputId, panelId };
              void load();
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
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
          disabled={checking || saving}
          onChange={(e) => void onFileChange(e.currentTarget)}
          className="mt-1 block min-h-[44px] w-full max-w-md text-sm text-slate-700 file:mr-3 file:min-h-[44px] file:rounded-md file:border file:border-slate-300 file:bg-white file:px-3 file:py-2.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-100"
        />
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          Chỉ .jpg/.png, tối đa 10kb như hệ thống gốc. Chọn ảnh để kiểm tra
          (loại, kích thước, nội dung ảnh thật), xem trước rồi bấm Lưu ảnh
          chữ ký để lưu lên máy chủ.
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
              id={saveBtnId}
              type="button"
              aria-controls={panelId}
              data-testid="staff-picture-upload-save"
              disabled={saving || !staffId.trim()}
              onClick={() => void onSave()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#0A4D73] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#073B5C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Đang lưu…' : 'Lưu ảnh chữ ký'}
            </button>
            <button
              id={clearBtnId}
              type="button"
              aria-controls={panelId}
              data-testid="staff-picture-upload-clear"
              disabled={saving}
              onClick={() => {
                clearSelection();
                setUploadError(null);
                // dot-2849: nút Bỏ ảnh unmount đồng bộ cùng lựa
                // chọn — trả focus ô file nếu đã rơi BODY (ngoài
                // mẫu số 18 của họ).
                requestAnimationFrame(() => {
                  if (document.activeElement === document.body) {
                    document.getElementById(inputId)?.focus();
                  }
                });
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Bỏ ảnh đã chọn
            </button>
            {!staffId.trim() ? (
              <p
                data-testid="staff-picture-upload-need-staff"
                aria-live="polite"
                className="w-full rounded-md border border-amber-300 bg-amber-50 px-3 py-2 rounded-2xl border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900"
              >
                Ảnh hợp lệ và đang xem trước tại chỗ, nhưng chưa lưu được:
                hãy lưu bản ghi nhân viên trước rồi chọn lại ảnh để lưu chữ
                ký cho nhân viên đó.
              </p>
            ) : null}
          </div>
        ) : null}
        {saved ? (
          <p
            data-testid="staff-picture-upload-saved"
            aria-live="polite"
            className="mt-2 rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900"
          >
            Đã lưu ảnh chữ ký lên máy chủ.
          </p>
        ) : null}
      </div>
    </div>
  );
}
