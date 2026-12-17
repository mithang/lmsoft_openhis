'use client';

import { AppButton } from '@his-next/ui-web';

/** dot-288: nút in trang hiện tại; CSS in (globals.css) ẩn menu/nút/form. */
export function PrintButton({ label = 'In trang này' }: { label?: string }) {
  return (
    <div className="no-print mt-3">
      <AppButton type="button" onClick={() => window.print()}>
        {label}
      </AppButton>
    </div>
  );
}
