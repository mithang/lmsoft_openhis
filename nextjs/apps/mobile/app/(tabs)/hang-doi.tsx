/**
 * Bảng hàng đợi — màn nhân viên (tính năng #40b, nghiên cứu đợt 5).
 * Danh sách chờ khám hôm nay theo khoa: số thứ tự + tên + bác sĩ + giờ
 * đăng ký; tự làm mới 60s như bảng web #3 + nút làm mới tay.
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (không cần JWT), gọi trực tiếp
 * từ app (không qua BFF web-sett). Demo chỉ có 1 ca chờ.
 */
import { Box, FlatList, Pressable, ScrollView, Text } from '@gluestack-ui/themed';
import { friendlyErrorMessage } from '@his-next/i18n';
import { tokens } from '@his-next/design-tokens';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenStates';
import {
  formatQueueTime,
  formatTextValue,
  getOutPatientRegistration,
  groupQueueByDepartment,
  type RegistrationRow,
} from '../../src/lib/sett-api';

function QueueRow({ row }: { row: RegistrationRow }) {
  // dot-1536: chuỗi rỗng/khoảng trắng -> '—'/nhãn fallback, không hiện trống
  const ysxm = formatTextValue(row.ysxm, '');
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
        Số {formatTextValue(row.queno)} · {formatTextValue(row.brxm)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        {formatTextValue(row.ksmc, 'Chưa rõ khoa')}
        {ysxm ? ` · BS ${ysxm}` : ' · Chưa phân bác sĩ'}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Đăng ký {formatQueueTime(row.ghsj)} · Số khám {formatTextValue(row.mzh)}
      </Text>
    </Box>
  );
}

export default function QueueBoardScreen() {
  const [dept, setDept] = useState<string | null>(null);

  const queueQuery = useQuery({
    queryKey: ['queue-board'],
    queryFn: () => getOutPatientRegistration('', 1, 50),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const groups = useMemo(
    () => groupQueueByDepartment(queueQuery.data?.list ?? []),
    [queueQuery.data],
  );
  const total = queueQuery.data?.list.length ?? 0;
  const visibleRows =
    dept === null
      ? (queueQuery.data?.list ?? [])
      : (groups.find((g) => g.ksmc === dept)?.rows ?? []);
  const lastUpdated =
    queueQuery.dataUpdatedAt > 0
      ? new Date(queueQuery.dataUpdatedAt).toLocaleTimeString('vi-VN', { hour12: false })
      : '—';

  return (
    <ScrollView testID="queue-board-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Hàng đợi khám
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$2">
        Ca chờ khám hôm nay — dữ liệu thật từ hệ thống bệnh viện (không cần mã truy cập). Tự làm
        mới mỗi 60 giây.
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary} marginBottom="$4">
        Cập nhật lần cuối {lastUpdated}
        {queueQuery.isFetching ? ' · Đang làm mới...' : ''}
      </Text>

      <Pressable
        testID="queue-refresh"
        onPress={() => void queueQuery.refetch()}
        accessibilityRole="button"
        accessibilityLabel="Làm mới hàng đợi"
      >
        <Box
          backgroundColor={tokens.colors.surface.card}
          borderWidth={1}
          borderColor={tokens.colors.border.subtle}
          borderRadius="$md"
          padding="$3"
          marginBottom="$4"
          alignItems="center"
        >
          <Text fontWeight="$bold" color={tokens.colors.text.primary}>
            Làm mới
          </Text>
        </Box>
      </Pressable>

      {queueQuery.isPending ? (
        <LoadingState label="Đang tải hàng đợi..." />
      ) : queueQuery.isError ? (
        <ErrorState
          title="Không tải được hàng đợi"
          description={queueQuery.error ? friendlyErrorMessage(queueQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void queueQuery.refetch()}
        />
      ) : total === 0 ? (
        <EmptyState
          title="Không có ca chờ khám hôm nay"
          description="Chưa có bệnh nhân nào đang chờ khám."
        />
      ) : (
        <>
          <Box flexDirection="row" flexWrap="wrap" marginBottom="$3">
            <Pressable
              testID="queue-dept-all"
              onPress={() => setDept(null)}
              accessibilityRole="button"
              accessibilityLabel={`Tất cả các khoa, ${total} ca`}
            >
              <Box
                backgroundColor={
                  dept === null ? tokens.colors.brand[700] : tokens.colors.surface.card
                }
                borderWidth={1}
                borderColor={tokens.colors.border.subtle}
                borderRadius="$full"
                paddingHorizontal="$3"
                paddingVertical="$2"
                marginRight="$2"
                marginBottom="$2"
              >
                <Text color={dept === null ? '#ffffff' : tokens.colors.text.primary}>
                  Tất cả ({total})
                </Text>
              </Box>
            </Pressable>
            {groups.map((g) => (
              <Pressable
                key={g.ksmc}
                testID={`queue-dept-${g.ksmc}`}
                onPress={() => setDept(g.ksmc)}
                accessibilityRole="button"
                accessibilityLabel={`${g.ksmc}, ${g.count} ca`}
              >
                <Box
                  backgroundColor={
                    dept === g.ksmc ? tokens.colors.brand[700] : tokens.colors.surface.card
                  }
                  borderWidth={1}
                  borderColor={tokens.colors.border.subtle}
                  borderRadius="$full"
                  paddingHorizontal="$3"
                  paddingVertical="$2"
                  marginRight="$2"
                  marginBottom="$2"
                >
                  <Text color={dept === g.ksmc ? '#ffffff' : tokens.colors.text.primary}>
                    {g.ksmc} ({g.count})
                  </Text>
                </Box>
              </Pressable>
            ))}
          </Box>

          <FlatList
            data={visibleRows}
            keyExtractor={(item, index) => `${(item as RegistrationRow).mzh ?? ''}-${(item as RegistrationRow).queno ?? ''}-${index}`}
            renderItem={({ item }) => <QueueRow row={item as RegistrationRow} />}
            scrollEnabled={false}
            ListEmptyComponent={
              <EmptyState title="Không có ca chờ ở khoa này" />
            }
          />
        </>
      )}
    </ScrollView>
  );
}
