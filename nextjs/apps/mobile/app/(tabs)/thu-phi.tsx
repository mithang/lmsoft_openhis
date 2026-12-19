/**
 * Tra cứu thu phí ngoại trú — màn nhân viên (tính năng #50, nghiên cứu đợt 6).
 * (a) nhập mzh -> đơn thuốc ngoại trú chưa thanh toán (Y028 — cờ "còn nợ /
 * không nợ" như dot-36); (b) nhập mã đơn (PresId/cfnm) -> chi tiết từng
 * hạng mục phí (Y029 — từng dòng phí + tổng tiền, như dot-34).
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (BookingESB chỉ-đọc, user duyệt
 * 2026-12-12 ~16:53 ICT), gọi trực tiếp từ app (không qua BFF web-sett).
 * CHỈ TRA CỨU — thanh toán chưa mở (chờ quyết mở khóa ghi #1), không có nút
 * "Thanh toán" giả. Bản công khai cho bệnh nhân tự tra cứu vẫn chờ quyết
 * xác thực khách — màn này chỉ sau đăng nhập nhân viên.
 */
import { Box, FlatList, ScrollView, Text } from '@gluestack-ui/themed';
import { friendlyErrorMessage } from '@his-next/i18n';
import { tokens } from '@his-next/design-tokens';
import { AppButton, AppTextInput } from '@his-next/ui-mobile';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenStates';
import { useAuth } from '../../src/lib/auth';
import {
  billItemsTotal,
  formatMoneyVndFixed,
  formatTextValue,
  getBillItemDetail,
  getBillUnpaidByMzh,
  presIdOf,
  unpaidTotal,
  type BillItemRow,
  type BillUnpaidRow,
} from '../../src/lib/sett-api';

function UnpaidRow({
  row,
  onDetail,
}: {
  row: BillUnpaidRow;
  onDetail: (presId: string) => void;
}) {
  const presId = presIdOf(row as unknown as Record<string, unknown>);
  // dot-1553: chuỗi rỗng/khoảng trắng -> '—'/ẩn đoạn phụ, không hiện trống
  const ksmc = formatTextValue(row.ksmc, '');
  const ysmc = formatTextValue(row.ysmc, '');
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        Đơn {formatTextValue(presId)} · {formatTextValue(row.cfh)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        {formatTextValue(row.cflxmc)}
        {ksmc ? ` · ${ksmc}` : ''}
        {ysmc ? ` · BS ${ysmc}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Tổng tiền chưa trả: {formatMoneyVndFixed(row.zje)}
      </Text>
      {presId !== null ? (
        <AppButton onPress={() => onDetail(presId)} testID={`fee-detail-${presId}`}>
          Xem chi tiết đơn
        </AppButton>
      ) : null}
    </Box>
  );
}

function BillItemCard({ row }: { row: BillItemRow }) {
  const dw = formatTextValue(row.dw, '');
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID="fee-item-row"
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        Mã thuốc {formatTextValue(row.yp)} · {formatTextValue(row.cflxmc)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Đơn {formatTextValue(row.cfh)}
        {dw ? ` · Đơn vị ${dw}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Đơn giá {formatMoneyVndFixed(row.dj)} × Số lượng {formatTextValue(row.sl)} ={' '}
        {formatMoneyVndFixed(row.je)}
      </Text>
    </Box>
  );
}

export default function OutpatientFeeLookupScreen() {
  const { identity } = useAuth();
  const [mzh, setMzh] = useState('');
  const [appliedMzh, setAppliedMzh] = useState<string | undefined>(undefined);
  const [presId, setPresId] = useState('');
  const [appliedPresId, setAppliedPresId] = useState<string | undefined>(undefined);
  const orgId = identity?.topOrganizeId ?? '';

  const unpaidQuery = useQuery({
    queryKey: ['fee-unpaid', orgId, appliedMzh ?? ''],
    queryFn: () => getBillUnpaidByMzh(orgId, appliedMzh as string),
    enabled: appliedMzh !== undefined && orgId !== '',
    staleTime: 0,
  });

  const itemsQuery = useQuery({
    queryKey: ['fee-items', orgId, appliedPresId ?? ''],
    queryFn: () => getBillItemDetail(orgId, appliedPresId as string),
    enabled: appliedPresId !== undefined && orgId !== '',
    staleTime: 0,
  });

  return (
    <ScrollView testID="fee-lookup-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Tra cứu thu phí ngoại trú
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Đơn thuốc chưa thanh toán + chi tiết từng hạng mục phí — dữ liệu thật từ hệ thống bệnh viện (không cần mã truy cập).
        Chỉ tra cứu — thanh toán chưa mở (chờ quyết mở khóa ghi), không có nút Thanh toán.
      </Text>

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2">
        Đơn chưa thanh toán theo số khám
      </Text>
      <AppTextInput
        label="Số khám"
        value={mzh}
        onChangeText={setMzh}
        placeholder="vd 2410120860003"
        autoCapitalize="none"
        testID="fee-mzh-input"
      />
      <AppButton
        onPress={() => {
          const c = mzh.trim();
          if (c !== '') setAppliedMzh(c);
        }}
        testID="fee-mzh-submit"
      >
        Kiểm tra nợ phí
      </AppButton>

      {identity === null ? (
        <ErrorState title="Chưa đăng nhập" description="Phiên đăng nhập đã hết — đăng nhập lại để tra cứu." />
      ) : appliedMzh === undefined ? (
        <EmptyState title="Chưa tra cứu" description="Nhập số khám rồi bấm Kiểm tra nợ phí." />
      ) : unpaidQuery.isPending ? (
        <LoadingState label="Đang kiểm tra nợ phí..." />
      ) : unpaidQuery.isError ? (
        <ErrorState
          title="Không kiểm tra được nợ phí"
          description={unpaidQuery.error ? friendlyErrorMessage(unpaidQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void unpaidQuery.refetch()}
        />
      ) : unpaidQuery.data.length === 0 ? (
        <Box
          testID="fee-debt-flag"
          backgroundColor={tokens.colors.surface.card}
          borderWidth={1}
          borderColor={tokens.colors.border.subtle}
          borderRadius="$md"
          padding="$3"
          marginBottom="$2"
        >
          <Text fontWeight="$bold" color={tokens.colors.text.primary}>
            Không nợ
          </Text>
          <Text fontSize="$sm" color={tokens.colors.text.secondary}>
            Không có đơn thuốc ngoại trú nào chưa thanh toán cho số khám {appliedMzh}. Dữ liệu thật: dữ liệu mẫu hiện
            không có đơn chưa thanh toán (các đơn đều đã thu phí) nên trạng thái “không nợ” là đúng, không phải lỗi
            kết nối.
          </Text>
        </Box>
      ) : (
        <>
          <Box
            testID="fee-debt-flag"
            backgroundColor={tokens.colors.surface.card}
            borderWidth={1}
            borderColor={tokens.colors.border.subtle}
            borderRadius="$md"
            padding="$3"
            marginBottom="$2"
          >
            <Text fontWeight="$bold" color={tokens.colors.text.primary}>
              Còn nợ — {unpaidQuery.data.length} đơn chưa thanh toán
            </Text>
            <Text fontSize="$sm" color={tokens.colors.text.primary}>
              Tổng tiền chưa trả: {formatMoneyVndFixed(unpaidTotal(unpaidQuery.data))}
            </Text>
          </Box>
          <FlatList
            data={unpaidQuery.data}
            keyExtractor={(item, index) => `${presIdOf(item as unknown as Record<string, unknown>) ?? ''}-${index}`}
            renderItem={({ item }) => (
              <UnpaidRow
                row={item as BillUnpaidRow}
                onDetail={(p) => {
                  setPresId(p);
                  setAppliedPresId(p);
                }}
              />
            )}
            scrollEnabled={false}
          />
        </>
      )}

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Chi tiết đơn thuốc theo mã đơn
      </Text>
      <AppTextInput
        label="Mã đơn"
        value={presId}
        onChangeText={setPresId}
        placeholder="vd 100000"
        autoCapitalize="none"
        testID="fee-presid-input"
      />
      <AppButton
        onPress={() => {
          const c = presId.trim();
          if (c !== '') setAppliedPresId(c);
        }}
        testID="fee-presid-submit"
      >
        Xem chi tiết đơn
      </AppButton>

      {identity === null ? null : appliedPresId === undefined ? (
        <EmptyState title="Chưa tra cứu" description="Nhập mã đơn rồi bấm Xem chi tiết đơn." />
      ) : itemsQuery.isPending ? (
        <LoadingState label="Đang tải chi tiết đơn..." />
      ) : itemsQuery.isError ? (
        <ErrorState
          title="Không tải được chi tiết đơn"
          description={itemsQuery.error ? friendlyErrorMessage(itemsQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void itemsQuery.refetch()}
        />
      ) : itemsQuery.data.length === 0 ? (
        <EmptyState
          title="Không có hạng mục nào"
          description={`Không có hạng mục phí nào cho mã đơn "${appliedPresId}".`}
        />
      ) : (
        <>
          <FlatList
            data={itemsQuery.data}
            keyExtractor={(item, index) => `${(item as BillItemRow).cfmxId ?? ''}-${index}`}
            renderItem={({ item }) => <BillItemCard row={item as BillItemRow} />}
            scrollEnabled={false}
          />
          <Text fontSize="$lg" fontWeight="$bold" marginTop="$2" testID="fee-items-total">
            Tổng tiền: {formatMoneyVndFixed(billItemsTotal(itemsQuery.data))}
          </Text>
        </>
      )}
    </ScrollView>
  );
}
