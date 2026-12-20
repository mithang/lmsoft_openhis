'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  A11Y_CLASSES,
  A11Y_STORAGE_KEY,
  DEFAULT_A11Y_SETTINGS,
  FONT_SIZE_OPTIONS,
  accessibilityClasses,
  parseAccessibilitySettings,
  sameAccessibilitySettings,
  serializeAccessibilitySettings,
  type AccessibilitySettings,
} from '@/lib/accessibility';

/**
 * Thanh công tắc trợ năng chung (#24) — đặt ở đầu nội dung chính trong
 * Shell (mọi trang đã login) + trên trang /login (LoginForm).
 *
 * - Trượt cỡ chữ 100% → 125% → 150%: đổi font-size gốc của <html> nên mọi
 *   đơn vị rem (toàn bộ Tailwind) to theo — không chỉ zoom một khối.
 * - Tương phản cao + chế độ tối: class lên <html>, CSS ở globals.css.
 * - Lưu lựa chọn vào localStorage (key `sett-a11y-settings`), không cần tài
 *   khoản, không API. Đọc lại lúc mount + script pre-paint ở layout.tsx để
 *   khỏi nháy giao diện; lần đầu chưa có lựa chọn thì dùng mặc định.
 * - Mọi nút bấm đều có nhãn đọc được + aria-pressed (không nút icon trơ).
 */
function applyToDocument(settings: AccessibilitySettings) {
  const root = document.documentElement;
  for (const c of A11Y_CLASSES) root.classList.remove(c);
  for (const c of accessibilityClasses(settings)) root.classList.add(c);
}

export function AccessibilityToolbar() {
  const [settings, setSettings] = useState<AccessibilitySettings>(DEFAULT_A11Y_SETTINGS);
  // Hydration: render mặc định ở server, đồng bộ lựa chọn đã lưu sau mount.
  // dot-1739: nút disabled tới khi hydrated — bấm trước mount-effect thì
  // update() tính từ mặc định và ghi đè mất cỡ chữ/chế độ đã lưu.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let saved: AccessibilitySettings = DEFAULT_A11Y_SETTINGS;
    try {
      saved = parseAccessibilitySettings(window.localStorage.getItem(A11Y_STORAGE_KEY));
    } catch {
      saved = DEFAULT_A11Y_SETTINGS;
    }
    setSettings(saved);
    applyToDocument(saved);
    setHydrated(true);
    // dot-1739: tab khác đổi trợ năng (cùng máy, nhiều tab ca trực) thì tab
    // này đồng bộ theo qua sự kiện storage — không thì state cũ ở tab này
    // bấm một nút là ghi đè mất lựa chọn mới của tab kia. Chỉ đọc, không ghi
    // ngược lại localStorage (tránh vòng lặp sự kiện). key null = clear()
    // toàn bộ storage, newValue null = key bị xóa → về mặc định.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== A11Y_STORAGE_KEY) return;
      const next = parseAccessibilitySettings(e.newValue);
      setSettings(next);
      applyToDocument(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((next: AccessibilitySettings) => {
    const parsed = parseAccessibilitySettings(next);
    setSettings(parsed);
    applyToDocument(parsed);
    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, serializeAccessibilitySettings(parsed));
    } catch {
      // localStorage đầy/bị chặn: chế độ vẫn áp cho phiên này, không crash.
    }
  }, []);

  const setFontSize = (fontSize: AccessibilitySettings['fontSize']) => update({ ...settings, fontSize });
  const toggleContrast = () =>
    update({ ...settings, contrast: settings.contrast === 'high' ? 'normal' : 'high' });
  const toggleTheme = () => update({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' });
  const reset = () => update(DEFAULT_A11Y_SETTINGS);
  const isDefault = sameAccessibilitySettings(settings, DEFAULT_A11Y_SETTINGS);

  return (
    <section
      aria-label="Trợ năng"
      data-testid="a11y-toolbar"
      className="no-print mb-4 rounded-md border border-slate-200 bg-white p-3"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-sm font-semibold text-slate-900">Trợ năng</h2>
        <div role="group" aria-label="Cỡ chữ" className="flex flex-wrap items-center gap-1">
          <span id="a11y-font-label" className="text-sm text-slate-700">
            Cỡ chữ:
          </span>
          {FONT_SIZE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={!hydrated}
              aria-pressed={hydrated && settings.fontSize === opt.value}
              aria-label={`Cỡ chữ ${opt.label}`}
              onClick={() => setFontSize(opt.value)}
              className={`min-h-[44px] rounded-md border px-3 text-sm font-medium ${
                settings.fontSize === opt.value
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {opt.value}%
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={!hydrated}
          aria-pressed={hydrated && settings.contrast === 'high'}
          onClick={toggleContrast}
          className={`min-h-[44px] rounded-md border px-3 text-sm font-medium ${
            settings.contrast === 'high'
              ? 'border-teal-700 bg-teal-700 text-white'
              : 'border-slate-300 text-slate-800 hover:bg-slate-100'
          }`}
        >
          Tương phản cao
        </button>
        <button
          type="button"
          disabled={!hydrated}
          aria-pressed={hydrated && settings.theme === 'dark'}
          onClick={toggleTheme}
          className={`min-h-[44px] rounded-md border px-3 text-sm font-medium ${
            settings.theme === 'dark'
              ? 'border-teal-700 bg-teal-700 text-white'
              : 'border-slate-300 text-slate-800 hover:bg-slate-100'
          }`}
        >
          Chế độ tối
        </button>
        {!isDefault ? (
          <button
            type="button"
            disabled={!hydrated}
            onClick={reset}
            className="min-h-[44px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Đặt lại mặc định
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Lựa chọn được lưu trên máy này (không cần tài khoản). Xem hướng dẫn đầy đủ tại{' '}
        <a href="/huong-dan#tro-nang" className="font-medium text-teal-700 underline hover:text-teal-800">
          Hướng dẫn bệnh nhân — mục Trợ năng
        </a>
        .
      </p>
    </section>
  );
}
