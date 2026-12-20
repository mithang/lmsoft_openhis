/**
 * Tra cứu thuốc — màn DONE duy nhất về dữ liệu (không cần token).
 * - Cách dùng thuốc: `GetMediUsageList` (AllowAnonymous), lọc theo mã `code`.
 * - Dạng bào chế ↔ cách dùng: `GetDrugFormulationUsageList` (AllowAnonymous).
 * Đủ trạng thái loading/empty/error; kết quả là dữ liệu thật từ hệ thống bệnh viện.
 */
import { Box, FlatList, ScrollView, Text } from '@gluestack-ui/themed';
import { friendlyErrorMessage } from '@his-next/i18n';
import { tokens } from '@his-next/design-tokens';
import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';
import { AppButton, AppTextInput } from '@his-next/ui-mobile';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenStates';
import { getDrugFormulationUsageList, getMediUsageList } from '../../src/lib/base-api';
import { formatTextValue } from '../../src/lib/sett-api';

function yplxLabel(yplx: string | null | undefined): string {
  // dot-1609: mã khoảng trắng quanh (" 1 ") vẫn là mã thật như mọi mã
  // hiển thị qua formatTextValue; chỉ trim, "01" vẫn chưa phân loại.
  const code = typeof yplx === 'string' ? yplx.trim() : '';
  if (code === '1') return 'Thuốc tây';
  if (code === '2') return 'Thuốc đông y';
  return 'Chưa phân loại';
}

function UsageRow({ item }: { item: DrugUsage }) {
  // dot-1565: chuỗi rỗng/khoảng trắng -> '—'/ẩn đoạn mã vần, không hiện trống
  const py = formatTextValue(item.py, '');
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
        {formatTextValue(item.yfmc)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Mã {formatTextValue(item.yfCode)} · {yplxLabel(item.yplx)}
        {py ? ` · Mã vần ${py}` : ''}
      </Text>
    </Box>
  );
}

function FormulationRow({ item }: { item: DrugFormulationUsage }) {
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
    >
      <Text color={tokens.colors.text.primary}>
        Dạng bào chế {formatTextValue(item.jxCode)} ↔ cách dùng {formatTextValue(item.yfCode)}
      </Text>
    </Box>
  );
}

export default function DrugLookupScreen() {
  const [code, setCode] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | undefined>(undefined);

  const usageQuery = useQuery({
    queryKey: ['medi-usage', appliedCode ?? ''],
    queryFn: () => getMediUsageList(appliedCode),
  });
  const formulationQuery = useQuery({
    queryKey: ['drug-formulations'],
    queryFn: () => getDrugFormulationUsageList(),
  });

  return (
    <ScrollView testID="drug-lookup-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Tra cứu thuốc
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Cách dùng thuốc và dạng bào chế — dữ liệu thật từ hệ thống bệnh viện (không cần mã truy cập).
      </Text>

      <AppTextInput
        label="Mã cách dùng (để trống = tất cả)"
        value={code}
        onChangeText={setCode}
        placeholder="vd 00001"
        testID="drug-usage-code"
      />
      <AppButton onPress={() => setAppliedCode(code.trim() === '' ? undefined : code.trim())}>
        Tìm kiếm
      </AppButton>

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Cách dùng thuốc
      </Text>
      {usageQuery.isPending ? (
        <LoadingState label="Đang tải cách dùng thuốc..." />
      ) : usageQuery.isError ? (
        <ErrorState
          title="Không tải được cách dùng thuốc"
          description={usageQuery.error ? friendlyErrorMessage(usageQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void usageQuery.refetch()}
        />
      ) : usageQuery.data.length === 0 ? (
        <EmptyState
          title="Không tìm thấy cách dùng thuốc"
          description={
            appliedCode !== undefined
              ? `Không có cách dùng thuốc nào khớp mã "${appliedCode}".`
              : 'Hệ thống không trả về dòng nào.'
          }
        />
      ) : (
        <FlatList
          data={usageQuery.data}
          keyExtractor={(item) => (item as DrugUsage).yfId}
          renderItem={({ item }) => <UsageRow item={item as DrugUsage} />}
          scrollEnabled={false}
        />
      )}

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Dạng bào chế ↔ cách dùng
      </Text>
      {formulationQuery.isPending ? (
        <LoadingState label="Đang tải dạng bào chế..." />
      ) : formulationQuery.isError ? (
        <ErrorState
          title="Không tải được dạng bào chế"
          description={
            formulationQuery.error ? friendlyErrorMessage(formulationQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined
          }
          onRetry={() => void formulationQuery.refetch()}
        />
      ) : formulationQuery.data.length === 0 ? (
        <EmptyState title="Không có dữ liệu dạng bào chế" />
      ) : (
        <FlatList
          data={formulationQuery.data}
          keyExtractor={(item, index) => `${(item as DrugFormulationUsage).jxCode ?? ''}-${(item as DrugFormulationUsage).yfCode ?? ''}-${index}`}
          renderItem={({ item }) => <FormulationRow item={item as DrugFormulationUsage} />}
          scrollEnabled={false}
        />
      )}
    </ScrollView>
  );
}
