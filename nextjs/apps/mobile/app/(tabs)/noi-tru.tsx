/**
 * Tóm tắt đợt nằm viện + danh sách BN nội trú của khu mình — màn nhân viên
 * (tính năng #51 dot-46 + mở rộng #79 dot-80, nghiên cứu đợt 6/đợt 8).
 * (a) nhập số nội trú (zyh) -> tóm tắt đợt nằm viện (ngày vào/ra, số ngày
 * nằm, khu/giường, đối tượng — như web #7); (b) lọc theo khu (chips: Tất cả
 * + từng khu bqmc DISTINCT có trong danh sách đã tải — demo chỉ có
 * "Khu 1 Khoa Noi") + danh sách BN ĐANG NẰM của khu đã chọn (lọc zybz != 3
 * client-side); (c) danh sách ra viện (lọc `zybz=3` client-side — như web
 * #45); bấm 1 BN (đang nằm hay đã ra) -> tóm tắt đợt nằm viện của BN đó.
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (InHosPatientQuery, đã wire ở
 * web dot-7/dot-41/dot-44, đã probe live dot-46/dot-80), gọi trực tiếp từ
 * app (không qua BFF web-sett). Không endpoint mới, không endpoint ghi.
 * KHÔNG quét mã vòng tay (DỪNG — xem panel giới hạn): grep toàn bộ
 * openhis-core không có chuỗi 腕带 nào trong code (.cs/.cshtml), bảng
 * mzzy_barcode chỉ lưu barcode theo yzh (số y lệnh), InHosPatientQuery
 * chỉ nhận kh/zjh/xm/zyh — format mã vòng tay demo không xác minh được.
 * Ô nhập số nội trú là lối vào thay thế. KHÔNG lọc theo khoa nhân viên
 * (phiên đăng nhập không trả mã khoa) — lọc theo khu có trong danh sách.
 * KHÔNG trạng thái giường trống/đang dọn (chờ HOSP.API như #71), KHÔNG
 * nút chuyển giường. Bản công khai cho bệnh nhân tự tra cứu vẫn chờ quyết
 * xác thực khách — màn này chỉ sau đăng nhập nhân viên.
 */
import { Box, FlatList, Pressable, ScrollView, Text } from '@gluestack-ui/themed';
import { friendlyErrorMessage } from '@his-next/i18n';
import { tokens } from '@his-next/design-tokens';
import { AppButton, AppTextInput } from '@his-next/ui-mobile';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenStates';
import { useAuth } from '../../src/lib/auth';
import {
  ALL_WARDS,
  distinctWards,
  filterDischargedInHos,
  filterInHosByWard,
  filterInpatientInHos,
  formatInHosDate,
  formatTextValue,
  getInHosPatients,
  inHosStatusText,
  type InHosPatientRow,
} from '../../src/lib/sett-api';

function InHosSummaryCard({ row }: { row: InHosPatientRow }) {
  // dot-1544: chuỗi rỗng/khoảng trắng -> '—'/ẩn đoạn giường, không hiện trống
  const cw = formatTextValue(row.cw, '');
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
        {formatTextValue(row.xm)} · {inHosStatusText(row)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số nội trú {formatTextValue(row.zyh)} · Thẻ {formatTextValue(row.kh)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Nhập viện: {formatInHosDate(row.ryrq)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Ra viện: {formatInHosDate(row.cyrq)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Số ngày nằm: {formatTextValue(row.zyts)} ngày · {formatTextValue(row.bqmc)}
        {cw ? ` · Giường ${cw}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Đối tượng: {formatTextValue(row.brxzmc)}
      </Text>
    </Box>
  );
}

function WardChip({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: (ward: string) => void;
}) {
  return (
    <Pressable
      testID={`in-hos-ward-${label === ALL_WARDS ? 'all' : label}`}
      onPress={() => onSelect(label)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Box
        backgroundColor={selected ? tokens.colors.surface.card : tokens.colors.surface.muted}
        borderWidth={1}
        borderColor={selected ? tokens.colors.border.strong : tokens.colors.border.subtle}
        borderRadius="$full"
        paddingHorizontal="$3"
        paddingVertical="$2"
        marginRight="$2"
        marginBottom="$2"
      >
        <Text
          fontSize="$sm"
          fontWeight={selected ? '$bold' : '$normal'}
          color={tokens.colors.text.primary}
        >
          {label}
        </Text>
      </Box>
    </Pressable>
  );
}

function InpatientRow({
  row,
  onSelect,
}: {
  row: InHosPatientRow;
  onSelect: (zyh: string) => void;
}) {
  // dot-1600: zyh toàn khoảng trắng không hiện nút (bấm vào tra paradata
  // rỗng = toàn bộ danh sách); zyh thật trim như ô nhập tay ở dưới.
  const zyh = (row.zyh ?? '').trim();
  const cw = formatTextValue(row.cw, '');
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID={`in-hos-inpatient-row-${zyh || 'unknown'}`}
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {formatTextValue(row.xm)} · {inHosStatusText(row)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số nội trú {formatTextValue(zyh)} · {formatTextValue(row.bqmc)}
        {cw ? ` · Giường ${cw}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Nhập viện: {formatInHosDate(row.ryrq)} · {formatTextValue(row.zyts)} ngày nằm ·{' '}
        {formatTextValue(row.brxzmc)}
      </Text>
      {zyh !== '' ? (
        <AppButton onPress={() => onSelect(zyh)} testID={`in-hos-view-in-${zyh}`}>
          Xem tóm tắt đợt nằm viện
        </AppButton>
      ) : null}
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
  // dot-1600: zyh toàn khoảng trắng không hiện nút (bấm vào tra paradata
  // rỗng = toàn bộ danh sách); zyh thật trim như ô nhập tay ở dưới.
  const zyh = (row.zyh ?? '').trim();
  const cw = formatTextValue(row.cw, '');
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
        {formatTextValue(row.xm)} · {inHosStatusText(row)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số nội trú {formatTextValue(zyh)} · {formatTextValue(row.bqmc)}
        {cw ? ` · Giường ${cw}` : ''}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        {formatInHosDate(row.ryrq)} → {formatInHosDate(row.cyrq)} · {formatTextValue(row.zyts)} ngày ·{' '}
        {formatTextValue(row.brxzmc)}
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
  const allRows = dischargedQuery.data ?? [];
  const wards = useMemo(() => distinctWards(allRows), [allRows]);
  const [selectedWard, setSelectedWard] = useState<string>(ALL_WARDS);
  const discharged = useMemo(
    () => filterDischargedInHos(filterInHosByWard(allRows, selectedWard)),
    [allRows, selectedWard],
  );
  const inpatients = useMemo(
    () => filterInHosByWard(filterInpatientInHos(allRows), selectedWard),
    [allRows, selectedWard],
  );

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
        Nhập số nội trú để xem tóm tắt đợt nằm viện, hoặc chọn một bệnh nhân trong danh sách đang nằm
        hay danh sách ra viện bên dưới — dữ liệu thật từ hệ thống bệnh viện (không cần mã truy cập).
      </Text>

      <Text fontSize="$lg" fontWeight="$bold" marginBottom="$2">
        Tóm tắt theo số nội trú
      </Text>
      <AppTextInput
        label="Số nội trú"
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
          description={summaryQuery.error ? friendlyErrorMessage(summaryQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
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
        Bệnh nhân đang nằm
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$2">
        Lọc theo khu có trong danh sách đã tải — chưa xác định được khoa của tài khoản đăng nhập (phiên
        đăng nhập không trả mã khoa), nên không lọc theo khoa nhân viên; khu dưới đây là khu từ
        dữ liệu hệ thống trả về, không phải danh sách khoa của bệnh viện.
      </Text>
      <Box testID="in-hos-ward-filter" flexDirection="row" flexWrap="wrap" marginBottom="$2">
        <WardChip label={ALL_WARDS} selected={selectedWard === ALL_WARDS} onSelect={setSelectedWard} />
        {wards.map((w) => (
          <WardChip key={w} label={w} selected={selectedWard === w} onSelect={setSelectedWard} />
        ))}
      </Box>

      {identity === null ? null : dischargedQuery.isPending ? (
        <LoadingState label="Đang tải danh sách bệnh nhân đang nằm..." />
      ) : dischargedQuery.isError ? (
        <ErrorState
          title="Không tải được danh sách bệnh nhân đang nằm"
          description={dischargedQuery.error ? friendlyErrorMessage(dischargedQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void dischargedQuery.refetch()}
        />
      ) : inpatients.length === 0 ? (
        <Box testID="in-hos-inpatient-list">
          <EmptyState
            title="Không có bệnh nhân đang nằm"
            description={
              selectedWard === ALL_WARDS
                ? 'Không có bệnh nhân nào đang nằm trong dữ liệu đã tải (dữ liệu mẫu: bệnh nhân duy nhất đã ra viện).'
                : `Không có bệnh nhân nào đang nằm ở khu "${selectedWard}" trong dữ liệu đã tải.`
            }
          />
        </Box>
      ) : (
        <FlatList
          testID="in-hos-inpatient-list"
          data={inpatients}
          keyExtractor={(item, index) => `${(item as InHosPatientRow).zyh ?? ''}-${index}`}
          renderItem={({ item }) => (
            <InpatientRow row={item as InHosPatientRow} onSelect={selectRow} />
          )}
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
          description={dischargedQuery.error ? friendlyErrorMessage(dischargedQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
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

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Giới hạn thật
      </Text>
      <Box testID="in-hos-limits" marginBottom="$2">
        <Text color={tokens.colors.text.secondary} marginBottom="$1">
          · Dữ liệu mẫu chỉ có 1 bệnh nhân nội trú (số 01000) và bệnh nhân này đã ra viện — danh sách đang nằm
          là 0 dòng thật, danh sách ra viện là 1 dòng thật; không bịa bệnh nhân đang nằm.
        </Text>
        <Text color={tokens.colors.text.secondary} marginBottom="$1">
          · Chưa xác định được khoa của tài khoản đăng nhập (phiên đăng nhập không trả mã khoa) — lọc
          theo khu có trong danh sách, không cố định danh sách khoa.
        </Text>
        <Text color={tokens.colors.text.secondary} marginBottom="$1">
          · Quét mã vòng tay chưa làm được: không có chuỗi mã vòng tay nào trong mã gốc, bảng
          mã vạch chỉ lưu mã theo số y lệnh (không phải vòng tay bệnh nhân), và tra cứu nội trú không
          nhận mã vòng tay — dùng ô nhập số nội trú ở trên để mở tóm tắt thay thế.
        </Text>
        <Text color={tokens.colors.text.secondary} marginBottom="$1">
          · Trạng thái giường (trống / đang dọn / khóa) chưa có dữ liệu — chờ hệ thống gốc bổ sung; không
          có nút chuyển giường.
        </Text>
        <Text color={tokens.colors.text.secondary} marginBottom="$1">
          · Tóm tắt chỉ hiện thông tin hành chính (ngày vào/ra, khu/giường, đối tượng) — phần lâm sàng
          (ghi chú, y lệnh, kết quả) vẫn chặn; không lọc ngày — đây là bản chụp “trong dữ liệu”, không phải
          “đang nằm hôm nay”; khối công nợ ra viện vẫn chờ dòng tiền thật (như tính năng #4).
        </Text>
      </Box>
    </ScrollView>
  );
}
