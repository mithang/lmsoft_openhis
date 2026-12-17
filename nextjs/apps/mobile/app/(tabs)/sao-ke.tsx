/**
 * Sao kê viện phí — màn nhân viên (tính năng #53, nghiên cứu đợt 6 §3 #53;
 * bản mobile của #9 trên web /don-hang, dot-13). Nhập mã đơn (OrderNo) /
 * mã thẻ (CardNo) / mã lần khám (VisitNo) → sao kê từng đơn hàng (bấm 1 đơn
 * → chi tiết từng dòng phí qua OrderDetailQuery).
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (OrderCenter, đã wire ở web),
 * gọi trực tiếp từ app (không qua BFF web-sett). Không endpoint mới, không
 * endpoint ghi. CHỈ TRA CỨU — nút "Thanh toán" vẫn CHẶN (chờ quyết mở khóa
 * ghi #1), không có nút thanh toán hay nút giả nào.
 * GIỚI HẠN THẬT: demo 0 đơn hàng (probe các đợt trước: VisitNo/CardNo đều
 * 40004) → trang hiện empty thật + ghi rõ; schema passthrough nên render
 * key/value ĐỘNG theo columnsOf, KHÔNG hardcode tên cột tiền/trạng thái.
 * Bản công khai cho bệnh nhân tự tra cứu vẫn chờ quyết xác thực khách —
 * màn này chỉ sau đăng nhập nhân viên.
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
  columnsOf,
  formatStatementValue,
  getOrderDetailQuery,
  getOrderQuery,
  orderNoOf,
  statementRowKey,
  type OrderQueryParams,
  type OrderRow,
} from '../../src/lib/sett-api';

function KeyValueRows({ row }: { row: OrderRow }) {
  const cols = columnsOf([row as unknown as Record<string, unknown>]);
  return (
    <>
      {cols.map((key) => (
        <Text key={key} fontSize="$sm" color={tokens.colors.text.primary}>
          {key}: {formatStatementValue((row as unknown as Record<string, unknown>)[key])}
        </Text>
      ))}
    </>
  );
}

function OrderCard({
  row,
  index,
  selected,
  onSelect,
}: {
  row: OrderRow;
  index: number;
  selected: boolean;
  onSelect: (orderNo: string) => void;
}) {
  const orderNo = orderNoOf(row as unknown as Record<string, unknown>);
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={selected ? tokens.colors.brand[700] : tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID={`order-card-${statementRowKey(row as unknown as Record<string, unknown>, index)}`}
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        Đơn {orderNo ?? '—'}
      </Text>
      <KeyValueRows row={row} />
      {orderNo !== null ? (
        <AppButton onPress={() => onSelect(orderNo)} testID={`order-detail-${orderNo}`}>
          {selected ? 'Đang xem chi tiết đơn này' : 'Xem chi tiết đơn'}
        </AppButton>
      ) : (
        <Text fontSize="$sm" color={tokens.colors.text.secondary}>
          Đơn này không có mã đơn (OrderNo) nên không tra được chi tiết.
        </Text>
      )}
    </Box>
  );
}

export default function ItemizedStatementScreen() {
  const { identity } = useAuth();
  const orgId = identity?.topOrganizeId ?? '';

  const [orderNo, setOrderNo] = useState('');
  const [cardNo, setCardNo] = useState('');
  const [visitNo, setVisitNo] = useState('');
  const [applied, setApplied] = useState<OrderQueryParams | undefined>(undefined);
  const [selectedOrderNo, setSelectedOrderNo] = useState<string | undefined>(undefined);

  const hasAnyCode = orderNo.trim() !== '' || cardNo.trim() !== '' || visitNo.trim() !== '';

  const ordersQuery = useQuery({
    queryKey: ['order-query', orgId, applied ?? {}],
    queryFn: () => getOrderQuery(orgId, applied as OrderQueryParams),
    enabled: applied !== undefined && orgId !== '',
    staleTime: 0,
  });
  const orders = ordersQuery.data ?? [];

  const detailQuery = useQuery({
    queryKey: ['order-detail-query', orgId, selectedOrderNo ?? ''],
    queryFn: () => getOrderDetailQuery(orgId, selectedOrderNo as string),
    enabled: selectedOrderNo !== undefined && orgId !== '',
    staleTime: 0,
  });
  const detailRows = detailQuery.data ?? [];

  return (
    <ScrollView testID="sao-ke-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Sao kê viện phí
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Sao kê từng đơn hàng theo mã đơn / mã thẻ / mã lần khám — dữ liệu thật từ Sett.API (không cần
        token). Chỉ tra cứu — thanh toán chưa mở (chờ quyết mở khóa ghi), không có nút Thanh toán.
      </Text>

      <Box
        backgroundColor={tokens.colors.surface.card}
        borderWidth={1}
        borderColor={tokens.colors.border.subtle}
        borderRadius="$md"
        padding="$3"
        marginBottom="$4"
        testID="sao-ke-blocked-note"
      >
        <Text fontWeight="$bold" color={tokens.colors.text.primary}>
          Thanh toán chưa mở
        </Text>
        <Text fontSize="$sm" color={tokens.colors.text.secondary}>
          Màn này chỉ tra cứu sao kê. Ghi đơn / thanh toán (OrderCreate, PayOrder, PayOutpOrder,
          PayInHosOrder) qua Sett.API 7002 cần quyết mở khóa ghi riêng (#1) — vòng này không gọi.
        </Text>
      </Box>

      <AppTextInput
        label="Mã đơn (OrderNo)"
        value={orderNo}
        onChangeText={setOrderNo}
        placeholder="vd mã đơn hàng"
        autoCapitalize="none"
        testID="sao-ke-orderno-input"
      />
      <AppTextInput
        label="Mã thẻ (CardNo)"
        value={cardNo}
        onChangeText={setCardNo}
        placeholder="vd mã thẻ bệnh nhân"
        autoCapitalize="none"
        testID="sao-ke-cardno-input"
      />
      <AppTextInput
        label="Mã lần khám (VisitNo)"
        value={visitNo}
        onChangeText={setVisitNo}
        placeholder="vd mã lần khám"
        autoCapitalize="none"
        testID="sao-ke-visitno-input"
      />
      <AppButton
        disabled={!hasAnyCode}
        onPress={() => {
          setSelectedOrderNo(undefined);
          setApplied({
            OrderNo: orderNo.trim() || undefined,
            CardNo: cardNo.trim() || undefined,
            VisitNo: visitNo.trim() || undefined,
          });
        }}
        testID="sao-ke-submit"
      >
        Tra cứu sao kê
      </AppButton>
      {!hasAnyCode ? (
        <Text fontSize="$sm" color={tokens.colors.text.secondary} marginTop="$2">
          Nhập ít nhất một mã (mã đơn, mã thẻ hoặc mã lần khám) rồi bấm Tra cứu sao kê.
        </Text>
      ) : null}

      {identity === null ? (
        <ErrorState title="Chưa đăng nhập" description="Phiên đăng nhập đã hết — đăng nhập lại để tra cứu." />
      ) : applied === undefined ? (
        <EmptyState title="Chưa tra cứu" description="Nhập ít nhất một mã rồi bấm Tra cứu sao kê." />
      ) : ordersQuery.isPending ? (
        <LoadingState label="Đang tra cứu sao kê..." />
      ) : ordersQuery.isError ? (
        <ErrorState
          title="Không tra cứu được sao kê"
          description={ordersQuery.error ? friendlyErrorMessage(ordersQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : orders.length === 0 ? (
        <Box testID="sao-ke-empty">
          <EmptyState
            title="Không có đơn hàng nào"
            description="Demo chưa có đơn hàng nào — không có đơn khớp là kết quả đúng, không phải lỗi. Thử mã khác hoặc kiểm tra lại mã đã nhập."
          />
        </Box>
      ) : (
        <FlatList
          testID="sao-ke-list"
          data={orders}
          keyExtractor={(item, index) => statementRowKey(item as unknown as Record<string, unknown>, index)}
          renderItem={({ item, index }) => (
            <OrderCard
              row={item as OrderRow}
              index={index}
              selected={selectedOrderNo === orderNoOf(item as unknown as Record<string, unknown>)}
              onSelect={(no) => setSelectedOrderNo(no)}
            />
          )}
          scrollEnabled={false}
        />
      )}

      {selectedOrderNo !== undefined ? (
        <>
          <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
            Chi tiết đơn {selectedOrderNo}
          </Text>
          {detailQuery.isPending ? (
            <LoadingState label="Đang tải chi tiết đơn..." />
          ) : detailQuery.isError ? (
            <ErrorState
              title="Không tải được chi tiết đơn"
              description={detailQuery.error ? friendlyErrorMessage(detailQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
              onRetry={() => void detailQuery.refetch()}
            />
          ) : detailRows.length === 0 ? (
            <Box testID="detail-empty">
              <EmptyState
                title="Không có dòng phí nào"
                description={`Không có dòng phí nào cho đơn "${selectedOrderNo}".`}
              />
            </Box>
          ) : (
            <>
              <FlatList
                testID="detail-list"
                data={detailRows}
                keyExtractor={(item, index) => statementRowKey(item as unknown as Record<string, unknown>, index)}
                renderItem={({ item, index }) => (
                  <Box
                    backgroundColor={tokens.colors.surface.card}
                    borderWidth={1}
                    borderColor={tokens.colors.border.subtle}
                    borderRadius="$md"
                    padding="$3"
                    marginBottom="$2"
                    testID={`detail-row-${statementRowKey(item as unknown as Record<string, unknown>, index)}`}
                  >
                    <KeyValueRows row={item as OrderRow} />
                  </Box>
                )}
                scrollEnabled={false}
              />
              <Text fontSize="$sm" color={tokens.colors.text.secondary} marginTop="$2" testID="detail-count">
                Tổng số dòng phí: {detailRows.length} dòng. Tổng tiền chỉ hiện khi dữ liệu thật có cột
                tiền — schema passthrough nên màn hình không đoán tên cột tiền.
              </Text>
            </>
          )}
        </>
      ) : null}

      <Text color={tokens.colors.text.secondary} marginTop="$4">
        Giới hạn thật: demo 0 đơn hàng nên danh sách demo rỗng thật — không bịa đơn. Bảng hiển thị
        đúng key/value Sett.API trả về; số hiển thị theo vi-VN, không gán đơn vị tiền cho field chưa
        biết là tiền.
      </Text>
    </ScrollView>
  );
}
