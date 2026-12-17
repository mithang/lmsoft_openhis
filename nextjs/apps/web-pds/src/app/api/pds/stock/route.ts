import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  DEMO_ORGANIZE_ID,
  filterStockRows,
  getMedicineList,
  joinStockWithMedicines,
  LOW_STOCK_DEFAULT_THRESHOLD,
  paginateRows,
  PHARMACIES,
  queryStock,
} from '@/lib/pds-api';

/**
 * GET /api/pds/stock?yfbm=00000018&keyword=&lowOnly=1&lowThreshold=10&page=1&pageSize=15
 * — tồn kho thuốc thật (dot-73 #82).
 * BFF gọi PDS.API 5337 `Stock/query` bằng app-token AuthCenter (xem lib/pds-api.ts)
 * + danh mục thuốc 8016 `GetMedicineList` để join đơn vị/quy cách/nhà sản xuất/ypId.
 * Chỉ đọc, yêu cầu đã login. API gốc không có phân trang/lọc: BFF lọc + phân trang.
 *
 * Giới hạn thật (ghi rõ trong response):
 * - Không có lô/hạn dùng: Stock/query chỉ trả kscl/djsl/kysl — không lọc được "sắp hết hạn",
 *   không có lịch sử nhập/xuất của lô (xem `notes`).
 * - Thuốc chưa từng có bản ghi tồn ở kho này thì không có dòng (300 mã hỏi → 216 dòng ở kho 18).
 */
const QuerySchema = z.object({
  yfbm: z
    .string()
    .regex(/^\d{8}$/, 'Mã kho (yfbm) phải là 8 chữ số')
    .optional()
    .default('00000018'),
  keyword: z.string().optional().default(''),
  lowOnly: z
    .string()
    .optional()
    .transform((v) => v === '1' || v === 'true'),
  lowThreshold: z.coerce.number().int().min(0).max(10000).optional().default(LOW_STOCK_DEFAULT_THRESHOLD),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(15),
});

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({
    yfbm: sp.get('yfbm') ?? undefined,
    keyword: sp.get('keyword') ?? undefined,
    lowOnly: sp.get('lowOnly') ?? undefined,
    lowThreshold: sp.get('lowThreshold') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  const { yfbm, keyword, lowOnly, lowThreshold, page, pageSize } = parsed.data;
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  try {
    const medicines = await getMedicineList(organizeId);
    const stockRows = await queryStock(
      organizeId,
      yfbm,
      medicines.map((m) => m.ypCode ?? '').filter((c) => c !== ''),
    );
    const joined = joinStockWithMedicines(stockRows, medicines);
    const filtered = filterStockRows(joined, keyword, lowOnly, lowThreshold);
    const paged = paginateRows(filtered, page, pageSize);
    const kho = PHARMACIES.find((p) => p.code === yfbm);
    return NextResponse.json({
      ok: true,
      pagedByBff: true,
      kho: { code: yfbm, name: kho?.name ?? joined[0]?.lyyfmc ?? '' },
      pharmacies: PHARMACIES,
      counts: {
        medicinesTotal: medicines.length,
        stockRows: stockRows.length,
        low: joined.filter((r) => r.kysl <= lowThreshold).length,
        zero: joined.filter((r) => r.kysl === 0).length,
        frozen: joined.filter((r) => r.djsl > 0).length,
      },
      lowThreshold,
      notes: [
        'Tồn kho hiển thị theo đơn vị nhỏ (kscl = tồn kho, djsl = đóng băng, kysl = khả dụng).',
        'API tồn kho không trả lô/hạn dùng/nhà cung cấp nên trang này không lọc được "sắp hết hạn" và không có lịch sử nhập/xuất của lô.',
        'Thuốc chưa từng có bản ghi tồn ở kho này thì không có dòng trong bảng (không phải tồn 0).',
      ],
      ...paged,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được tồn kho') },
      { status: 502 },
    );
  }
}
