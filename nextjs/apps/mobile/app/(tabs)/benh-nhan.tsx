/**
 * Tra cứu bệnh nhân — màn nhân viên (tính năng #40a, nghiên cứu đợt 5).
 * 1 ô nhập kh/mzh -> hồ sơ đăng ký (xm, mzh, blh, ngày đăng ký, đối tượng)
 * + phí khám đã trả (ghf/zlf tiền thật) + số thứ tự chờ hôm nay (nếu có).
 * Dữ liệu THẬT qua Sett.API 7002 tokenless (không cần JWT), gọi trực tiếp
 * từ app (không qua BFF web-sett). Bản công khai cho bệnh nhân tự tra cứu
 * vẫn chờ quyết xác thực khách — màn này chỉ sau đăng nhập nhân viên.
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
  formatDateVi,
  formatMoneyVnd,
  formatTextValue,
  lookupPatient,
  type PatientLookupRecord,
  type RegistrationRow,
} from '../../src/lib/sett-api';

function RecordCard({ record }: { record: PatientLookupRecord }) {
  // dot-1539: chuỗi rỗng/khoảng trắng -> '—'/ẩn đoạn phụ, không hiện trống
  const queueKsmc = record.queue !== undefined ? formatTextValue(record.queue.ksmc, '') : '';
  const queueYsxm = record.queue !== undefined ? formatTextValue(record.queue.ysxm, '') : '';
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
        {formatTextValue(record.xm)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Số khám {formatTextValue(record.mzh)} · Thẻ {formatTextValue(record.kh)} · Bệnh án{' '}
        {formatTextValue(record.blh)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        Ngày đăng ký {formatDateVi(record.ghrq)} · Đối tượng {formatTextValue(record.brxz)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Phí khám: {formatMoneyVnd(record.ghf)} · Phí điều trị: {formatMoneyVnd(record.zlf)}
      </Text>
      {record.queue !== undefined ? (
        <Text fontSize="$sm" fontWeight="$bold" color={tokens.colors.text.primary}>
          Đang chờ: số {formatTextValue(record.queue.queno)}
          {queueKsmc ? ` · ${queueKsmc}` : ''}
          {queueYsxm ? ` · BS ${queueYsxm}` : ' · Chưa phân bác sĩ'}
        </Text>
      ) : (
        <Text fontSize="$sm" color={tokens.colors.text.secondary}>
          Không có ca chờ hôm nay cho lần khám này.
        </Text>
      )}
    </Box>
  );
}

function WaitingRow({ row }: { row: RegistrationRow }) {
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
        Số chờ {formatTextValue(row.queno)} · {formatTextValue(row.brxm)}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        {formatTextValue(row.ksmc, 'Chưa rõ khoa')}
        {ysxm ? ` · BS ${ysxm}` : ' · Chưa phân bác sĩ'} · Số khám {formatTextValue(row.mzh)}
      </Text>
    </Box>
  );
}

export default function PatientLookupScreen() {
  const { identity } = useAuth();
  const [code, setCode] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | undefined>(undefined);
  const orgId = identity?.topOrganizeId ?? '';

  const lookupQuery = useQuery({
    queryKey: ['patient-lookup', orgId, appliedCode ?? ''],
    queryFn: () => lookupPatient(orgId, appliedCode as string),
    enabled: appliedCode !== undefined && orgId !== '',
    staleTime: 0,
  });

  return (
    <ScrollView testID="patient-lookup-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Tra cứu bệnh nhân
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Hồ sơ đăng ký + phí khám + số thứ tự chờ — dữ liệu thật từ hệ thống bệnh viện
        (không cần mã truy cập). Dữ liệu mẫu chỉ có 1 bệnh nhân (số thẻ 10000).
      </Text>

      <AppTextInput
        label="Số thẻ hoặc số khám"
        value={code}
        onChangeText={setCode}
        placeholder="vd 10000"
        autoCapitalize="none"
        testID="patient-lookup-code"
      />
      <AppButton
        onPress={() => {
          const c = code.trim();
          if (c !== '') setAppliedCode(c);
        }}
        testID="patient-lookup-submit"
      >
        Tra cứu
      </AppButton>

      {identity === null ? (
        <ErrorState
          title="Chưa đăng nhập"
          description="Phiên đăng nhập đã hết — đăng nhập lại để tra cứu."
        />
      ) : appliedCode === undefined ? (
        <EmptyState
          title="Chưa tra cứu"
          description="Nhập số thẻ hoặc số khám rồi bấm Tra cứu."
        />
      ) : lookupQuery.isPending ? (
        <LoadingState label="Đang tra cứu bệnh nhân..." />
      ) : lookupQuery.isError ? (
        <ErrorState
          title="Không tra cứu được bệnh nhân"
          description={lookupQuery.error ? friendlyErrorMessage(lookupQuery.error, 'Không tải được dữ liệu, vui lòng thử lại') : undefined}
          onRetry={() => void lookupQuery.refetch()}
        />
      ) : lookupQuery.data.allFailed ? (
        <ErrorState
          title="Không kết nối được hệ thống bệnh viện"
          description="Kiểm tra kết nối mạng tới hệ thống bệnh viện và thử lại."
          onRetry={() => void lookupQuery.refetch()}
        />
      ) : lookupQuery.data.records.length === 0 && lookupQuery.data.waiting.length === 0 ? (
        <EmptyState
          title="Không tìm thấy bệnh nhân"
          description={`Không có hồ sơ đăng ký hay ca chờ nào khớp mã "${appliedCode}".`}
        />
      ) : (
        <>
          {lookupQuery.data.partialFailed ? (
            <Text color={tokens.colors.status.warning.fg} marginTop="$4" accessibilityRole="alert">
              Một phần dữ liệu chưa tải được — kết quả dưới đây có thể chưa đầy đủ, vui lòng thử
              lại.
            </Text>
          ) : null}
          <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
            Hồ sơ đăng ký
          </Text>
          {lookupQuery.data.records.length === 0 ? (
            <EmptyState
              title="Không có hồ sơ đăng ký khớp mã này"
              description="Thử số thẻ hoặc số khám khác."
            />
          ) : (
            <FlatList
              data={lookupQuery.data.records}
              keyExtractor={(item, index) => `${(item as PatientLookupRecord).mzh ?? ''}-${index}`}
              renderItem={({ item }) => <RecordCard record={item as PatientLookupRecord} />}
              scrollEnabled={false}
            />
          )}

          <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
            Ca chờ hôm nay
          </Text>
          {lookupQuery.data.waiting.length === 0 ? (
            <EmptyState title="Không có ca chờ hôm nay khớp mã này" />
          ) : (
            <FlatList
              data={lookupQuery.data.waiting}
              keyExtractor={(item, index) => `${(item as RegistrationRow).mzh ?? ''}-${index}`}
              renderItem={({ item }) => <WaitingRow row={item as RegistrationRow} />}
              scrollEnabled={false}
            />
          )}
        </>
      )}
    </ScrollView>
  );
}
