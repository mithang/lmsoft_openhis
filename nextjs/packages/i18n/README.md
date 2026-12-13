# @his-next/i18n

Dictionary tiếng Việt (vi-VN) + format ngày/tiền/số.

- `formatNumber/formatCurrencyVND/formatDate/formatDateTime` — luôn dùng
  `Intl.*('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })`.
- `parseViNumber` — parse input người dùng nhập theo vi-VN.
- `vi` — dictionary dùng chung. Chuỗi chưa dịch nằm ở `vi.untranslated`,
  không tự dịch bừa.
