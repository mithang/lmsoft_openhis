import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

/**
 * dot-113 #125 — route cũ /lien-he-cach-dung redirect về tab "Liên hệ cách dùng"
 * trong trang dạng bào chế (cùng dữ liệu liên hệ jxCode ↔ yfCode từ
 * GetDrugFormulationUsageList — không tách trang mới).
 * Giữ route để mục nav hiện có trong Shell.tsx (parent quyết nav lúc merge) không bị 404.
 */
export default function Page() {
  redirect('/du-lieu-co-ban/dang-bao-che?tab=lien-he-cach-dung');
}
