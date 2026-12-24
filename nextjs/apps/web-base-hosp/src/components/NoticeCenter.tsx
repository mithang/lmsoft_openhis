'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cellText } from '@/lib/sys-dictionary';
import { noticeCenterState, type NoticeCenterState } from '@/lib/notice-center';
import { forbiddenRedirectPath } from '@/lib/notice-client';

interface NoticeGroupRow {
  GroupTag?: string | null;
  GroupName?: string | null;
  GroupDesc?: string | null;
  DefaultTitle?: string | null;
  AppId?: string | null;
}

interface NoticeItemRow {
  Id?: string | null;
  GroupName?: string | null;
  Title?: string | null;
  Content?: string | null;
  SendFromName?: string | null;
  SendFrom?: string | null;
  CreateTime?: string | null;
}

interface NoticeResponse {
  ok: boolean;
  error?: string;
  groups?: NoticeGroupRow[];
  inbox?: NoticeItemRow[];
  groupCount?: number;
  inboxCount?: number;
  groupAppIds?: string[];
  source?: { endpoint: string };
}

/**
 * Thông báo hệ thống chỉ-đọc (dot-130 #143) — dữ liệu thật qua BFF
 * /api/thong-bao (WebAPI.Manage MsgQueue, probe: 3 nhóm AppId MRQC,
 * hộp tin rỗng 40004). Tên nhóm nguyên văn API, không tự dịch.
 * Bảng cuộn ngang trong khung để không tràn trang ở mobile. Không nút ghi.
 */
export function NoticeCenter() {
  const [res, setRes] = useState<NoticeCenterState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    try {
      const r = await fetch('/api/thong-bao');
      const json: unknown = await r.json().catch(() => null);
      if (seq !== seqRef.current) return;
      // dot-2473: validator fail-closed thay cast tran — lech
      // spec (mang/count/field) hien loi, khong so gia/vo render.
      const state = r.ok ? noticeCenterState(json) : null;
      if (!state) {
        const err =
          json && typeof json === 'object' && !Array.isArray(json)
            ? (json as Record<string, unknown>).error
            : undefined;
        setError(typeof err === 'string' && err.trim() ? err.trim() : 'Không tải được thông báo hệ thống');
      // dot-2474 (A067): 403 NO_ORGANIZE là terminal — chuyển trang
      // /forbidden (dot-2459) thay lỗi inline + nút thử lại vô vọng.
      const forbidden = forbiddenRedirectPath(r.status);
      if (forbidden) {
        window.location.assign(forbidden);
        return;
      }
      const json = (await r.json().catch(() => null)) as NoticeResponse | null;
      if (seq !== seqRef.current) return;
      if (!json) {
        setError('Không tải được thông báo hệ thống');
        setRes(null);
        return;
      }
      if (json.ok !== true) {
        setError(typeof json.error === 'string' && json.error.trim() ? json.error.trim() : 'Không tải được thông báo hệ thống');
        setRes(null);
      } else {
        setRes(state);
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRes(null);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const groups = res?.groups ?? [];
  const inbox = res?.inbox ?? [];

  return (
    <div className="mt-4">
      <p className="text-xs text-slate-500">
        Nguồn: thông báo từ hệ thống gốc · chỉ đọc
        {res ? ` · ${groups.length} nhóm · hộp tin ${inbox.length}` : ''}
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-slate-600" data-testid="thong-bao-loading">
          Đang tải thông báo…
        </p>
      ) : error ? (
        <div className="mt-4 rounded-md bg-red-50 p-4 text-sm text-red-800" data-testid="thong-bao-error">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-2 min-h-[44px] rounded-md bg-white px-3 py-2 font-medium text-red-800 ring-1 ring-red-300 hover:bg-red-100"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Nhóm thông báo</h2>
          {groups.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600" data-testid="thong-bao-groups-empty">
              Chưa có nhóm thông báo nào được cấu hình cho cơ sở này.
            </p>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200">
              <table className="min-w-full text-left text-sm" data-testid="thong-bao-groups">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-medium">Mã nhóm</th>
                    <th className="px-3 py-2 font-medium">Tên nhóm (nguyên văn hệ thống)</th>
                    <th className="px-3 py-2 font-medium">Mô tả</th>
                    <th className="px-3 py-2 font-medium">Tiêu đề mặc định</th>
                    <th className="px-3 py-2 font-medium">Ứng dụng</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g, i) => (
                    <tr key={`${g.GroupTag}-${i}`} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-mono text-slate-900">{cellText(g.GroupTag)}</td>
                      <td className="px-3 py-2 text-slate-900">{cellText(g.GroupName)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(g.GroupDesc)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(g.DefaultTitle)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(g.AppId)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="mt-6 text-lg font-semibold text-slate-900">Hộp tin</h2>
          {inbox.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600" data-testid="thong-bao-inbox-empty">
              Hộp tin đang trống — hệ thống chưa có thông báo nào cho ứng dụng này
              {res?.groupAppIds?.length
                ? ` (các nhóm hiện thuộc ứng dụng ${res.groupAppIds.join(', ')})`
                : ''}
              .
            </p>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200">
              <table className="min-w-full text-left text-sm" data-testid="thong-bao-inbox">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-medium">Tiêu đề</th>
                    <th className="px-3 py-2 font-medium">Nội dung</th>
                    <th className="px-3 py-2 font-medium">Nhóm</th>
                    <th className="px-3 py-2 font-medium">Người gửi</th>
                    <th className="px-3 py-2 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {inbox.map((n, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-3 py-2 text-slate-900">{cellText(n.Title)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.Content)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.GroupName)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.SendFromName ?? n.SendFrom)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.CreateTime, 'CreateTime')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
