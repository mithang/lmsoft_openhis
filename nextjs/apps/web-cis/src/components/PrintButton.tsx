'use client';

import { AppButton } from '@his-next/ui-web';

/** dot-164: in bảng dữ liệu thật trên trang bằng hộp thoại in của trình duyệt. */
export function PrintButton() {
  return (
    <AppButton type="button" onClick={() => window.print()}>
      In trang này
    </AppButton>
  );
}
