/**
 * Cầu nối trang con EMR (dot-140 #150, mẫu dot-136 #149).
 *
 * dot-145: cả 13 stub từng có cầu nối (/benh-an/{cau-truc,xem-truoc,phau-thuat,
 * lich-su,noi-tru}, /dieu-duong/{vao,ra,theo-doi,sau-mo},
 * /ghi-chep/{bac-si,gop,in,xem-truoc}) đã nối dữ liệu thật qua EMR.API 5335
 * (BFF /api/emr/*) nên gỡ khỏi EMR_BRIDGES — map rỗng, BridgePanel không
 * render gì. Giữ type + findEmrBridge để trang cũ không vỡ import; thêm
 * cầu nối mới chỉ khi có stub thuần mới thật sự.
 */

export interface BridgeTarget {
  href: string;
  label: string;
  source: string;
}

export interface EmrBridge {
  note: string;
  targets: BridgeTarget[];
}

export const EMR_BRIDGES: Record<string, EmrBridge> = {};

export function findEmrBridge(route: string): EmrBridge | undefined {
  return EMR_BRIDGES[route];
}
