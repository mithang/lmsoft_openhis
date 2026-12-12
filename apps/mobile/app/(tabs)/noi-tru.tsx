/**
 * Tóm tắt đợt nằm viện + danh sách ra viện — màn nhân viên (tính năng #51,
 * nghiên cứu đợt 6). (a) nhập số nội trú (zyh) -> tóm tắt đợt nằm viện
 * (ngày vào/ra, số ngày nằm, khu/giường, đối tượng — như web #7); (b) danh
 * sách ra viện (lọc `zybz=3` client-side — như web #45), bấm một dòng thì
 * sang tóm tắt của BN đó (điền số nội trú lên mục a để xem tóm tắt).
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (InHosPatientQuery, đã wire ở
 * web dot-7/dot-41/dot-44, đã probe live dot-46), gọi trực tiếp từ app
 * (không qua BFF web-sett). Không endpoint mới, không endpoint ghi.
 * Bản công khai cho bệnh nhân tự tra cứu vẫn chờ quyết xác thực khách —
 * màn này chỉ sau đăng nhập nhân viên.
 */
import { Box, FlatList, ScrollView, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import { AppButton, AppTextInput } from '@his-next/ui-mobile';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenStates';
import { useAuth } from '../../src/lib/auth';
import {
  filterDischargedInHos,
  formatInHosDate,
  getInHosPatients,
  inHosStatusText,
  type InHosPatientRow,
} from '../../src/lib/sett-api';

function InHosSummaryCard({ row }: { row: InHosPatientRow }) {
  return (
    <Box
      testID="in-hos-summary"
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {row.xm ?? '—'} · {inHosStatusText(row)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số nội trú {row.zyh ?? '—'} · Thẻ {row.kh ?? '—'}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Nhập viện: {formatInHosDate(row.ryrq)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Ra viện: {formatInHosDate(row.cyrq)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Số ngày nằm: {row.zyts ?? '—'} ngày · {row.bqmc ?? '—'}
        {row.cw ? ` · Giường ${row.cw}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Đối tượng: {row.brxzmc ?? '—'}
      </Text>
    </Box>
  );
}

function DischargeRow({
  row,
  onSelect,
}: {
  row: InHosPatientRow;
  onSelect: (zyh: string) => void;
}) {
  const zyh = row.zyh ?? '';
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID={`in-hos-discharge-row-${zyh || 'unknown'}`}
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {row.xm ?? '—'} · {inHosStatusText(row)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số nội trú {zyh || '—'} · {row.bqmc ?? '—'}
        {row.cw ? ` · Giường ${row.cw}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        {formatInHosDate(row.ryrq)} → {formatInHosDate(row.cyrq)} · {row.zyts ?? '—'} ngày ·{' '}
        {row.brxzmc ?? '—'}
      </Text>
      {zyh !== '' ? (
        <AppButton onPress={() => onSelect(zyh)} testID={`in-hos-view-${zyh}`}>
          Xem tóm tắt đợt nằm viện
        </AppButton>
      ) : null}
    </Box>
  );
}

export default function InHosSummaryScreen() {
  const { identity } = useAuth();
  const [zyh, setZyh] = useState('');
  const [appliedZyh, setAppliedZyh] = useState<string | undefined>(undefined);
  const orgId = identity?.topOrganizeId ?? '';

  const summaryQuery = useQuery({
    queryKey: ['in-hos-summary', orgId, appliedZyh ?? ''],
    queryFn: () => getInHosPatients(orgId, appliedZyh as string),
    enabled: appliedZyh !== undefined && orgId !== '',
    staleTime: 0,
  });

  const dischargedQuery = useQuery({
    queryKey: ['in-hos-discharged', orgId],
    queryFn: () => getInHosPatients(orgId),
    enabled: orgId !== '',
    staleTime: 0,
  });
  const discharged = dischargedQuery.data ? filterDischargedInHos(dischargedQuery.data) : [];

  const selectRow = (selectedZyh: string) => {
    setZyh(selectedZyh);
    setAppliedZyh(selectedZyh);
  };

  return (
    <ScrollView testID="in-hos-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Tóm tắt đợt nằm viện
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Nhập số nội trú để xem tóm tắt đợt nằm viện, hoặc chọn một bệnh nhân trong danh sách ra viện bên
        dưới — dữ liệu thật từ Sett.API (không cần JWT). Tên bệnh nhân demo còn tiếng Trung (阿炳) — hiển
        thị thô, chưa dịch.
      </Text>

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2">
        Tóm tắt theo số nội trú
      </Text>
      <AppTextInput
        label="Số nội trú (zyh)"
        value={zyh}
        onChangeText={setZyh}
        placeholder="vd 01000"
        autoCapitalize="none"
        testID="in-hos-zyh-input"
      />
      <AppButton
        onPress={() => {
          const c = zyh.trim();
          if (c !== '') setAppliedZyh(c);
        }}
        testID="in-hos-zyh-submit"
      >
        Xem tóm tắt
      </AppButton>

      {identity === null ? (
        <ErrorState title="Chưa đăng nhập" description="Phiên đăng nhập đã hết — đăng nhập lại để tra cứu." />
      ) : appliedZyh === undefined ? (
        <EmptyState title="Chưa tra cứu" description="Nhập số nội trú rồi bấm Xem tóm tắt." />
      ) : summaryQuery.isPending ? (
        <LoadingState label="Đang tải tóm tắt đợt nằm viện..." />
      ) : summaryQuery.isError ? (
        <ErrorState
          title="Không tải được tóm tắt đợt nằm viện"
          description={summaryQuery.error instanceof Error ? summaryQuery.error.message : undefined}
          onRetry={() => void summaryQuery.refetch()}
        />
      ) : summaryQuery.data.length === 0 ? (
        <EmptyState
          title="Không tìm thấy đợt nằm viện"
          description={`Không có bệnh nhân nội trú nào với số "${appliedZyh}" trong dữ liệu.`}
        />
      ) : (
        <FlatList
          data={summaryQuery.data}
          keyExtractor={(item, index) => `${(item as InHosPatientRow).zyh ?? ''}-${index}`}
          renderItem={({ item }) => <InHosSummaryCard row={item as InHosPatientRow} />}
          scrollEnabled={false}
        />
      )}

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Danh sách ra viện
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$2">
        Bệnh nhân đã xuất viện trong dữ liệu — bấm một dòng để xem tóm tắt đợt nằm viện của bệnh nhân đó.
      </Text>

      {identity === null ? null : dischargedQuery.isPending ? (
        <LoadingState label="Đang tải danh sách ra viện..." />
      ) : dischargedQuery.isError ? (
        <ErrorState
          title="Không tải được danh sách ra viện"
          description={dischargedQuery.error instanceof Error ? dischargedQuery.error.message : undefined}
          onRetry={() => void dischargedQuery.refetch()}
        />
      ) : discharged.length === 0 ? (
        <Box testID="in-hos-discharge-list">
          <EmptyState
            title="Chưa có bệnh nhân ra viện"
            description="Không có bệnh nhân nào đã xuất viện trong dữ liệu."
          />
        </Box>
      ) : (
        <FlatList
          testID="in-hos-discharge-list"
          data={discharged}
          keyExtractor={(item, index) => `${(item as InHosPatientRow).zyh ?? ''}-${index}`}
          renderItem={({ item }) => (
            <DischargeRow row={item as InHosPatientRow} onSelect={selectRow} />
          )}
          scrollEnabled={false}
        />
      )}

      <Text color={tokens.colors.text.secondary} marginTop="$4">
        Giới hạn thật: demo chỉ có 1 bệnh nhân nội trú nên cả 2 mục trên đều chỉ có 1 dòng; không có lọc
        ngày — đây là snapshot “trong dữ liệu”, không phải “đang nằm hôm nay”; khối công nợ ra viện vẫn
        chờ dòng tiền thật (như tính năng #4).
      </Text>
    </ScrollView>
  );
}
