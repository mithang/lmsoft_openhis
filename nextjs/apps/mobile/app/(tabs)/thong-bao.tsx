/**
 * Thông báo bệnh viện — tab mobile (tính năng #57, nghiên cứu đợt 6 §3 #57;
 * bản mobile của #32 trên web /thong-bao).
 * Danh sách thông báo (tiêu đề + ngày + tóm tắt ngắn) đọc từ cùng nội dung
 * tĩnh của #32 — copy sang `src/lib/hospital-notices.ts`, KHÔNG gọi chéo
 * BFF web-sett, không endpoint mới, không mock data production.
 * Bấm một tin thì xem đầy đủ ngay trong tab (state nội bộ selectedId — KHÔNG
 * có nút "Quay lại" giả, nút "Đóng chi tiết" đóng thật bằng state).
 * Chỉ nhân viên đăng nhập mới tới được nhóm tab (gate `app/index.tsx` chuyển
 * chưa đăng nhập sang /(auth)/login) — như requireOperator của #32 trên web,
 * nên tab này không cần useAuth riêng.
 * GIỚI HẠN THẬT: hiện chỉ có 2 tin mẫu nên mục này hiện đúng 2 tin — không bịa
 * tin thứ ba; không có CMS/quản trị tin (tin mới = sửa file + deploy lại);
 * không gửi email/SMS/push khi có tin mới (không hạ tầng gửi tin).
 * `guideHref: '/huong-dan'` là route WEB, không tồn tại trên mobile — tab chỉ
 * hiện `guideLabel` dạng TEXT THƯỜNG, không render link/nút bấm nào.
 * GHI NHẬN: đây là tab thứ 11 của tab bar — tab bar 390px vốn đã cắt nhãn từ
 * trước (các tab trước đã ghi nhận), không che giấu, không sửa layout tab bar
 * trong vòng này.
 */
import { Box, FlatList, ScrollView, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';
import { AppButton } from '@his-next/ui-mobile';
import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ScreenStates';
import {
  HOSPITAL_NOTICES,
  NOTICES_LIMITS,
  NOTICES_PENDING_FIELDS,
  NOTICES_UPDATED,
  NOTICES_VERSION,
  SAMPLE_BADGE,
  loadNotices,
  shortSummary,
  type HospitalNotice,
  type NoticesLoadResult,
} from '../../src/lib/hospital-notices';

function NoticeCard({
  notice,
  selected,
  onSelect,
}: {
  notice: HospitalNotice;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={selected ? tokens.colors.brand[700] : tokens.colors.border.subtle}
      borderRadius="$md"
      padding="$3"
      marginBottom="$2"
      testID={`notice-card-${notice.id}`}
    >
      <Text fontWeight="$bold" color={tokens.colors.text.primary}>
        {notice.title}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        {notice.dateLabel} · {notice.category}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary} marginTop="$1">
        {shortSummary(notice)}
      </Text>
      <Text fontSize="$xs" color={tokens.colors.text.secondary} marginTop="$1">
        {SAMPLE_BADGE}
      </Text>
      <AppButton onPress={() => onSelect(notice.id)} testID={`notice-open-${notice.id}`}>
        {selected ? 'Đang xem chi tiết tin này' : 'Xem đầy đủ'}
      </AppButton>
    </Box>
  );
}

function NoticeDetail({ notice, onClose }: { notice: HospitalNotice; onClose: () => void }) {
  return (
    <Box
      backgroundColor={tokens.colors.surface.card}
      borderWidth={1}
      borderColor={tokens.colors.brand[700]}
      borderRadius="$md"
      padding="$3"
      marginBottom="$4"
      testID={`notice-detail-${notice.id}`}
    >
      <Text fontSize="$lg" fontWeight="$bold" color={tokens.colors.text.primary}>
        {notice.title}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.secondary}>
        {notice.dateLabel}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary} marginTop="$1">
        Phân loại: {notice.category}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        {notice.scope}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary}>
        Nguồn: {notice.source}
      </Text>
      <Text fontSize="$xs" color={tokens.colors.text.secondary} marginTop="$1">
        {SAMPLE_BADGE}
      </Text>
      <Text fontSize="$sm" color={tokens.colors.text.primary} marginTop="$2">
        {notice.summary}
      </Text>
      {notice.guideLabel ? (
        <Text fontSize="$sm" color={tokens.colors.text.secondary} marginTop="$2" testID={`notice-guide-${notice.id}`}>
          Xem thêm (chỉ tên mục, không phải liên kết — trang hướng dẫn ở cổng web, chưa có trên ứng dụng):{' '}
          {notice.guideLabel}
        </Text>
      ) : null}
      <AppButton onPress={onClose} testID="notice-close-detail">
        Đóng chi tiết
      </AppButton>
    </Box>
  );
}

export default function HospitalNoticesScreen() {
  const [phase, setPhase] = useState<'loading' | 'success' | 'empty' | 'error'>('loading');
  const [notices, setNotices] = useState<HospitalNotice[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const result: NoticesLoadResult = loadNotices();
    if (result.status === 'success') {
      setNotices(result.notices);
      setPhase('success');
    } else if (result.status === 'empty') {
      setNotices([]);
      setPhase('empty');
    } else {
      setErrorMessage(result.message);
      setPhase('error');
    }
  }, []);

  const selected = selectedId !== null ? notices.find((n) => n.id === selectedId) : undefined;

  return (
    <ScrollView testID="thong-bao-screen" padding="$4">
      <Text fontSize="$2xl" fontWeight="$bold" color={tokens.colors.text.primary}>
        Thông báo
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$4">
        Thông báo của bệnh viện cho bệnh nhân và người nhà — xem trước khi đến viện. Nội dung cập
        nhật ngày {NOTICES_UPDATED} — phiên bản {NOTICES_VERSION}. Các tin hiện tại đều là nội dung
        mẫu, chờ bệnh viện duyệt — chưa phải thông báo chính thức.
      </Text>

      <Box
        backgroundColor={tokens.colors.surface.card}
        borderWidth={1}
        borderColor={tokens.colors.border.subtle}
        borderRadius="$md"
        padding="$3"
        marginBottom="$4"
        testID="thong-bao-sample-badge"
      >
        <Text fontWeight="$bold" color={tokens.colors.text.primary}>
          {SAMPLE_BADGE}
        </Text>
        <Text fontSize="$sm" color={tokens.colors.text.secondary}>
          Mọi tin trên mục này đều là nội dung mẫu — chưa phải thông báo chính thức của bệnh viện.
        </Text>
      </Box>

      {phase === 'loading' ? (
        <LoadingState label="Đang tải thông báo..." />
      ) : phase === 'error' ? (
        <ErrorState
          title="Không tải được thông báo"
          description={errorMessage}
          onRetry={() => {
            const result: NoticesLoadResult = loadNotices();
            if (result.status === 'success') {
              setNotices(result.notices);
              setPhase('success');
            } else if (result.status === 'empty') {
              setNotices([]);
              setPhase('empty');
            } else {
              setErrorMessage(result.message);
              setPhase('error');
            }
          }}
        />
      ) : phase === 'empty' ? (
        <Box testID="thong-bao-empty">
          <EmptyState
            title="Chưa có thông báo"
            description="Bệnh viện chưa đăng thông báo nào — kiểm tra lại sau khi bệnh viện cập nhật nội dung."
          />
        </Box>
      ) : notices.length === 0 ? (
        <Box testID="thong-bao-empty">
          <EmptyState
            title="Chưa có thông báo"
            description="Bệnh viện chưa đăng thông báo nào — kiểm tra lại sau khi bệnh viện cập nhật nội dung."
          />
        </Box>
      ) : (
        <>
          {selected !== undefined ? (
            <NoticeDetail notice={selected} onClose={() => setSelectedId(null)} />
          ) : null}
          <FlatList
            testID="thong-bao-list"
            data={notices}
            keyExtractor={(item) => (item as HospitalNotice).id}
            renderItem={({ item }) => (
              <NoticeCard
                notice={item as HospitalNotice}
                selected={selectedId === (item as HospitalNotice).id}
                onSelect={(id) => setSelectedId(id)}
              />
            )}
            scrollEnabled={false}
          />
          <Text fontSize="$sm" color={tokens.colors.text.secondary} marginTop="$2" testID="thong-bao-count">
            Tổng số thông báo: {notices.length} tin mẫu.
          </Text>
        </>
      )}

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Thông tin liên hệ — chờ bệnh viện cung cấp
      </Text>
      <Text color={tokens.colors.text.secondary} marginBottom="$2">
        Giờ làm việc, số điện thoại, địa chỉ và người liên hệ của bệnh viện chưa có trên mục này —
        bệnh viện cung cấp sau, không tự bịa. Khi có thông báo chính thức, các mục dưới đây sẽ được
        điền bằng thông tin thật đã duyệt.
      </Text>
      {NOTICES_PENDING_FIELDS.map((field) => (
        <Box
          key={field.id}
          backgroundColor={tokens.colors.surface.card}
          borderWidth={1}
          borderColor={tokens.colors.border.subtle}
          borderRadius="$md"
          padding="$3"
          marginBottom="$2"
          testID={`thong-bao-pending-${field.id}`}
        >
          <Text fontWeight="$bold" color={tokens.colors.text.primary}>
            {field.label}
          </Text>
          <Text fontSize="$sm" color={tokens.colors.text.secondary}>
            Chưa có thông tin — chờ bệnh viện cung cấp.
          </Text>
          <Text fontSize="$sm" color={tokens.colors.text.secondary}>
            Cần điền: {field.needed}
          </Text>
        </Box>
      ))}

      <Text fontSize="$lg" fontWeight="$bold" marginTop="$4" marginBottom="$2">
        Giới hạn và nguồn
      </Text>
      <Box testID="thong-bao-limits">
        {NOTICES_LIMITS.map((limit) => (
          <Text key={limit} fontSize="$sm" color={tokens.colors.text.secondary} marginBottom="$1">
            • {limit}
          </Text>
        ))}
      </Box>
      <Text fontSize="$sm" color={tokens.colors.text.secondary} marginTop="$2">
        Cập nhật ngày {NOTICES_UPDATED} — phiên bản {NOTICES_VERSION}. Nội dung do bệnh viện cung
        cấp; đăng tin mới là sửa tập tin nội dung rồi triển khai lại (chưa có hệ thống quản trị tin,
        không gửi email/SMS/thông báo đẩy khi có tin mới).
      </Text>
      <Text color={tokens.colors.text.secondary} marginTop="$4">
        Giới hạn thật: hiện chỉ có {HOSPITAL_NOTICES.length} tin mẫu nên mục này hiện đúng{' '}
        {HOSPITAL_NOTICES.length} tin — không bịa tin thứ ba. Nội dung tĩnh có thể lỗi thời nếu
        bệnh viện đổi thông báo mà chưa cập nhật mục này.
      </Text>
    </ScrollView>
  );
}
