import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getItemDetailsList } from '@/lib/baseapi';
import { clientsDataEnums, toClientsDataItemDetails } from '@/lib/clients-data';
import { requireApiOperator } from '@/lib/require-operator';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/qc/clients-data — payload ClientsData của trang QC
 * (ClientsDataController.GetAsyncClientsDataJson gốc, mục 38):
 * {itemDetails, enums:[ApplyTypeEnum, ApplyStatusEnum]}.
 * enums typed từ lib/clients-data (vòng 2); itemDetails thật qua
 * BaseAPI POST api/system/GetItemDetailsList (SysItemExtendVO,
 * vòng 18 — gốc MRQC stub return null, logic thật ở
 * SysConfigDmnService.GetItemDetailsList theo cơ sở của phiên).
 * 401 khi chưa đăng nhập, query/body lạ 400, upstream lỗi/lệch
 * spec 502 tường minh — không trả itemDetails rỗng giả khi lỗi.
 */
export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  try {
    const rows = await getItemDetailsList(operator);
    return withRefresh(
      NextResponse.json({
        ok: true,
        data: {
          itemDetails: toClientsDataItemDetails(rows),
          enums: clientsDataEnums(),
        },
      }),
    );
  } catch (e) {
    return withRefresh(
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không tải được chi tiết hạng mục kiểm soát') },
        { status: 502 },
      ),
    );
  }
}
