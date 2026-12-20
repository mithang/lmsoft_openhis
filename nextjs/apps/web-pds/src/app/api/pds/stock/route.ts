import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from '@/lib/int-param';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import {
  DEMO_ORGANIZE_ID,
  filterStockRows,
  getMedicineList,
  joinStockWithMedicines,
  LOW_STOCK_DEFAULT_THRESHOLD,
  paginateRows,
  queryStock,
} from '@/lib/pds-api';
import { callParity, USER_YFBM_LIST_ENDPOINT } from '@/lib/pds-parity';
import { toSelectOptions } from '@/lib/yfbm-options';
import { SSO_COOKIE } from '@/lib/cookies';

/**
 * GET /api/pds/stock?yfbm=<mã kho>&keyword=&lowOnly=1&lowThreshold=10&page=1&pageSize=15
 * dot-1487: thiếu yfbm thì BFF lấy kho ĐẦU danh sách kho user được gán
 * (gốc CurrentYfbm = FirstOrDefault), không còn mặc định kho demo; response
 * `pharmacies` là danh sách động đó. User chưa được gán kho -> 422 rõ ràng.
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
// dot-2088: z.coerce.number nhan hex/exponent/rong (0x10->16, 1e2->100, ''->0)
// thanh phan trang gia (mau sett dot-1683/cis dot-1756) — chi nguyen thap
// phan thuan qua intParamOf, dang hong -> NaN -> 400 nhu gia tri am/0 cu.
const QuerySchema = z.object({
  // Mã kho giữ nguyên định dạng backend trả (không ép 8 chữ số demo);
  // chỉ chặn ký tự lạ/ quá dài. Thiếu = kho đầu danh sách của user.
  yfbm: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,20}$/, 'Mã kho không hợp lệ')
    .optional(),
  keyword: z.string().optional().default(''),
  lowOnly: z
    .string()
    .optional()
    .transform((v) => v === '1' || v === 'true'),
  lowThreshold: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(0).max(10000)).default(LOW_STOCK_DEFAULT_THRESHOLD),
  page: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1)).default(1),
  pageSize: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).default(15),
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
  const { keyword, lowOnly, lowThreshold, page, pageSize } = parsed.data;
  const organizeId = operator.topOrganizeId ?? DEMO_ORGANIZE_ID;
  try {
    const pharmacies = toSelectOptions(
      await callParity(
        {
          // Danh sách kho lọc theo OrganizeId phiên (Sys_UserYfbm.OrganizeId);
          // tồn/danh mục giữ nguyên organizeId cũ ở dưới.
          organizeId: operator.organizeId ?? organizeId,
          topOrganizeId: operator.topOrganizeId,
          userCode: operator.userCode,
          userId: operator.userId,
        },
        USER_YFBM_LIST_ENDPOINT,
        {},
        req.cookies.get(SSO_COOKIE)?.value,
      ),
      'yfbmCode',
      'yfbmmc',
    ).map((o) => ({ code: o.value, name: o.label }));
    const yfbm = parsed.data.yfbm ?? pharmacies[0]?.code;
    if (!yfbm) {
      return NextResponse.json(
        { ok: false, error: 'Tài khoản chưa được gán kho/nhà thuốc nào' },
        { status: 422 },
      );
    }
    const medicines = await getMedicineList(organizeId);
    const stockRows = await queryStock(
      organizeId,
      yfbm,
      medicines.map((m) => m.ypCode ?? '').filter((c) => c !== ''),
    );
    const joined = joinStockWithMedicines(stockRows, medicines);
    const filtered = filterStockRows(joined, keyword, lowOnly, lowThreshold);
    const paged = paginateRows(filtered, page, pageSize);
    const kho = pharmacies.find((p) => p.code === yfbm);
    return NextResponse.json({
      ok: true,
      pagedByBff: true,
      kho: { code: yfbm, name: kho?.name ?? joined[0]?.lyyfmc ?? '' },
      pharmacies,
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
