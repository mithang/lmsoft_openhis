/**
 * Lịch trực bác sĩ + lịch hẹn đã đặt — màn nhân viên (tính năng #52,
 * nghiên cứu đợt 6). (a) lịch trực bác sĩ theo ngày (Y009 — khoa + bác sĩ
 * + khung giờ trực, mặc định hôm nay -> hôm nay + 30 ngày, như web dot-34);
 * (b) lịch hẹn đã đặt của bệnh nhân (Y021 — tra theo mã BN/kh, như web
 * dot-34 bổ sung ở /lich-kham-sap-toi).
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (BookingESB chỉ-đọc, user duyệt
 * 2026-12-12 ~16:53 ICT (Y009) và ~17:01 ICT (Y021), dot-34), gọi trực
 * tiếp từ app (không qua BFF web-sett). Không endpoint mới, không endpoint
 * ghi. Đặt lịch mới là ghi — VẪN CHẶN, không làm ở đây.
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
  addDaysStr,
  formatCountValue,
  formatDateVi,
  formatMoneyVndValue,
  formatTextValue,
  getBookRecords,
  getDoctorSchedule,
  scheduleTimeRange,
  todayStr,
  type BookRecordRow,
  type ScheduleRow,
} from '../../src/lib/sett-api';

function ScheduleCard({ row }: { row: ScheduleRow }) {
  // dot-1559: chuỗi rỗng/khoảng trắng -> '—'/ẩn đoạn phụ, không hiện trống
  const ghxmmc = formatTextValue(row.ghxmmc, '');
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID={`schedule-row-${row.ScheduId ?? 'unknown'}`}
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {formatDateVi(row.OutDate)} · {formatTextValue(row.ysxm)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        {formatTextValue(row.czksmc)}
        {ghxmmc ? ` · ${ghxmmc}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Khung giờ trực: {scheduleTimeRange(row as unknown as Record<string, unknown>)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Phí khám: {formatMoneyVndValue(row.RegFee)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Số khám tối đa: {formatCountValue(row.TotalNum)} · Đã đặt hẹn: {formatCountValue(row.YYNum)}
      </Text>
    </Box>
  );
}

function BookRecordCard({ row }: { row: BookRecordRow }) {
  // dot-1559: đoạn phụ rỗng/khoảng trắng/object -> ẩn; QueueNo/PayFee
  // giữ 0 thật, tiền vẫn qua formatMoneyVndValue
  const ys = formatTextValue(row.ys, '');
  const queueNo = formatTextValue(row.QueueNo, '');
  const payFee = formatTextValue(row.PayFee, '');
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID={`book-row-${row.BookId ?? 'unknown'}`}
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {formatTextValue(row.xm)} · {formatTextValue(row.yyzt)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số thẻ {formatTextValue(row.kh)} · Ngày hẹn {formatDateVi(row.OutDate)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        {formatTextValue(row.ks)}
        {ys ? ` · BS ${ys}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Khung giờ: {scheduleTimeRange(row as unknown as Record<string, unknown>)}
        {queueNo ? ` · Số thứ tự ${queueNo}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Phí đăng ký: {formatMoneyVndValue(row.RegFee)}
        {payFee ? ` · Đã trả: ${formatMoneyVndValue(row.PayFee)}` : ''}
      </Text>
    </Box>
  );
}

export default function DutyScheduleScreen() {
  const { identity } = useAuth();
  const orgId = identity?.topOrganizeId ?? '';
  const fromDate = todayStr();
  const toDate = addDaysStr(fromDate, 30) ?? fromDate;

  const [kh, setKh] = useState('');
  const [appliedKh, setAppliedKh] = useState<string | undefined>(undefined);

  const scheduleQuery = useQuery({
    queryKey: ['doctor-schedule', orgId, fromDate, toDate],
    queryFn: () => getDoctorSchedule(orgId, { fromDate, toDate, page: 1, rows: 20 }),
    enabled: orgId !== '',
    staleTime: 0,
  });
  const scheduleRows = scheduleQuery.data?.rows ?? [];

  const bookQuery = useQuery({
    queryKey: ['book-records', orgId, appliedKh ?? ''],
    queryFn: () => getBookRecords(orgId, { kh: appliedKh as string }),
    enabled: appliedKh !== undefined && orgId !== '',
    staleTime: 0,
  });

  return (
    <ScrollView testID="lich-truc-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Lịch trực + Lịch hẹn
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Lịch trực bác sĩ theo ngày và lịch hẹn đã đặt của bệnh nhân — dữ liệu thật từ hệ thống bệnh viện (không
        cần mã truy cập). Lễ tân xem lịch trực ngay trên điện thoại.
      </Text>

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2">
        Lịch trực bác sĩ
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$2">
        Từ {formatDateVi(fromDate)} đến {formatDateVi(toDate)} (mặc định hôm nay + 30 ngày, như cổng web).
      </Text>

      {identity === null ? (
        <ErrorState title="Chưa đăng nhập" description="Phiên đăng nhập đã hết — đăng nhập lại để tra cứu." />
      ) : scheduleQuery.isPending ? (
        <LoadingState label="Đang tải lịch trực bác sĩ..." />
      ) : scheduleQuery.isError ? (
        <ErrorState
          title="Không tải được lịch trực bác sĩ"
          description={scheduleQuery.error ? friendlyErrorMessage(scheduleQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void scheduleQuery.refetch()}
        />
      ) : scheduleRows.length === 0 ? (
        <Box testID="schedule-empty">
          <EmptyState
            title="Chưa có lịch trực"
            description="Dữ liệu mẫu từ 2024 — lịch trực chỉ hiện từ hôm nay trở đi; 206 dòng lịch trực mẫu toàn ngày 12/10/2024 → 21/11/2024, đã qua nên không có dòng nào."
          />
        </Box>
      ) : (
        <FlatList
          testID="schedule-list"
          data={scheduleRows}
          keyExtractor={(item, index) => `${(item as ScheduleRow).ScheduId ?? ''}-${index}`}
          renderItem={({ item }) => <ScheduleCard row={item as ScheduleRow} />}
          scrollEnabled={false}
        />
      )}

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Lịch hẹn đã đặt
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$2">
        Tra lịch hẹn đã đặt của bệnh nhân theo số thẻ — chỉ tra theo số thẻ hoặc mã đặt lịch.
      </Text>
      <AppTextInput
        label="Số thẻ"
        value={kh}
        onChangeText={setKh}
        placeholder="vd 10000"
        autoCapitalize="none"
        testID="book-kh-input"
      />
      <AppButton
        onPress={() => {
          const c = kh.trim();
          if (c !== '') setAppliedKh(c);
        }}
        testID="book-kh-submit"
      >
        Tra cứu lịch hẹn
      </AppButton>

      {identity === null ? null : appliedKh === undefined ? (
        <EmptyState title="Chưa tra cứu" description="Nhập số thẻ rồi bấm Tra cứu lịch hẹn." />
      ) : bookQuery.isPending ? (
        <LoadingState label="Đang tải lịch hẹn đã đặt..." />
      ) : bookQuery.isError ? (
        <ErrorState
          title="Không tải được lịch hẹn đã đặt"
          description={bookQuery.error ? friendlyErrorMessage(bookQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void bookQuery.refetch()}
        />
      ) : (bookQuery.data ?? []).length === 0 ? (
        <Box testID="book-empty">
          <EmptyState
            title="Chưa có lịch hẹn"
            description={`Không có lịch hẹn nào với số thẻ "${appliedKh}" — bảng đặt lịch mẫu đang trống toàn bộ (0 dòng).`}
          />
        </Box>
      ) : (
        <FlatList
          testID="book-list"
          data={bookQuery.data ?? []}
          keyExtractor={(item, index) => `${(item as BookRecordRow).BookId ?? ''}-${index}`}
          renderItem={({ item }) => <BookRecordCard row={item as BookRecordRow} />}
          scrollEnabled={false}
        />
      )}

      <Text color={tokens.colors.text.secondary} marginTop="$4">
        Giới hạn thật: cả 2 mục đều rỗng thật trên dữ liệu mẫu (lịch trực toàn 2024 đã qua; bảng đặt lịch
        0 dòng) — không bịa lịch. Đặt lịch mới là ghi — vẫn chặn, không làm ở đây. Giá trị
        chỉ chứng minh được ở bệnh viện thật có lịch trực/lịch hẹn.
      </Text>
    </ScrollView>
  );
}
