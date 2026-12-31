import { LoadingState } from '@his-next/ui-web';

/**
 * Trạng thái đang tải khi chuyển trang (mẫu 3): nền trắng, nội dung
 * full màn hình không gom giữa, một xanh #003087 trong LoadingState
 * dùng chung, chữ ≥14px. Trước vòng 4 S2 cổng không có loading.tsx
 * nên chuyển trang không có phản hồi đang tải.
 */
export default function Loading() {
  return (
    <main className="min-h-svh w-full max-w-none bg-white px-4 py-8 sm:px-6 lg:px-8">
      <LoadingState label="Đang tải trang…" />
    </main>
  );
}
