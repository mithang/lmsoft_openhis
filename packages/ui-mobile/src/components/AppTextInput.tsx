/**
 * Ô nhập chuẩn mobile — label tiếng Việt, trạng thái lỗi inline, min-height 44px.
 * Dùng Gluestack Input + InputField (không dùng React Native Paper).
 */
import { Box, Input, InputField, Text } from '@gluestack-ui/themed';
import { tokens } from '@his-next/design-tokens';

export interface AppTextInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'numeric' | 'email-address';
  error?: string;
  testID?: string;
}

export function AppTextInput({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  autoCapitalize = 'none',
  keyboardType = 'default',
  error,
  testID,
}: AppTextInputProps) {
  return (
    <Box marginBottom="$4">
      <Text fontWeight="$medium" color={tokens.colors.text.primary} marginBottom="$1">
        {label}
      </Text>
      <Input
        testID={testID}
        variant="outline"
        size="lg"
        minHeight={44}
        borderColor={error !== undefined ? tokens.colors.status.danger.border : tokens.colors.border.subtle}
      >
        <InputField
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          accessibilityLabel={label}
        />
      </Input>
      {error !== undefined ? (
        <Text fontSize="$xs" color={tokens.colors.status.danger.fg} marginTop="$1">
          {error}
        </Text>
      ) : null}
    </Box>
  );
}
