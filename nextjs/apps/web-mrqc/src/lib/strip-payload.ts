/**
 * dot-1361 — strip payload BFF MRQC trước khi trả browser.
 *
 * Bối cảnh: schema zod `.passthrough()` trong manage-api/mrqc-api/baseapi
 * giữ mọi field thừa backend trả về (kể cả field kỹ thuật/credential nếu
 * vendor một ngày trả thêm) và route trả nguyên cho browser. Helper này
 * loại đệ quy các field kỹ thuật/credential chắc chắn, KHÔNG phân biệt
 * hoa/thường và bỏ qua dấu `_`/`-` khi so khớp (vd `access_token`,
 * `UserPassword`, `userSecretkey` đều bị loại). mrqc r7 s4: credential
 * đồng bộ secret-guard vòng 5-6 (chứa mảnh bí mật sau chuẩn hóa Unicode
 * NFKD — apiKey/authorization/cookie/sessionId/privateKey/bearer/jwt/
 * passphrase/hmac/*Key... đều bị loại, kể cả key toàn-width/có dấu).
 *
 * Ranh giới:
 * - CHỈ áp cho response ĐỌC (và data của response ghi, vd SysConfigSubmit)
 *   ở tầng lib/route BFF. KHÔNG áp cho request gửi upstream: envelope
 *   `{AppId, OrganizeId, Token...}` và form ghi (CreatorCode khi gửi tin,
 *   item hạng mục, entity chấm điểm) giữ nguyên hợp đồng gốc.
 * - KHÔNG áp cho luồng auth nội bộ server-side (CheckPwd/
 *   BuildLoginStatusOpr/session) — các hàm đó cần TopOrganizeId để dựng
 *   phiên và không trả nguyên payload ra browser (route auth tự thu hẹp).
 * - Cột nghiệp vụ tường minh mà UI đang hiển thị được GIỮ qua `preserve`
 *   theo từng endpoint (vd OrganizeId ở loại/mẫu bệnh án nhãn "Tổ chức",
 *   AppId/CreatorCode ở thông báo, LastModifierCode ở cài đặt,
 *   organizeId/topOrganizeId ở người dùng). `Sfzh`/`HealthCardNo` không
 *   nằm trong denylist nên luôn được giữ (chính sách hiển thị riêng).
 * - Field credential/`__proto__` KHÔNG bao giờ được preserve, kể cả khi
 *   caller lỡ truyền vào `preserve`.
 * - dot-1375: chuỗi JSON lồng (`ContentData`/`DefaultContentData`) được
 *   strip ngay trong chuỗi qua `stripJsonString` — bản parsed đã strip
 *   (dot-1361) không đủ vì chuỗi gốc vẫn trả browser.
 * - dot-1387 (ghi chú verify dot-1375): key có khoảng trắng (`" Token "`)
 *   vẫn khớp denylist/credential khi so khớp (key nghiệp vụ/preserve được
 *   giữ nguyên văn khi trả về), và chuỗi JSON lồng hai lớp trở lên
 *   (double-encoded, cả trong ContentData/DefaultContentData lẫn mọi field
 *   chuỗi của payload đọc) được strip đệ quy vào lớp trong, giới hạn
 *   {@link MAX_JSON_STRING_DEPTH} lớp mã hóa — vượt giới hạn thì null hóa
 *   chuỗi đó (fail-closed, không trả nguyên văn chưa kiểm chứng được).
 */

/** Field kỹ thuật: strip mặc định, chỉ giữ khi caller preserve tường minh. */
const TECHNICAL_FIELDS = new Set([
  'organizeid',
  'toporganizeid',
  'appid',
  'creatorcode',
  'lastmodifiercode',
]);

/**
 * mrqc r7 s4: nguồn duy nhất cho mảnh key bí mật + chuẩn hóa key +
 * quét bí mật non-null (thuần, không zod — client validator
 * code-match/sso-admin-grid dùng được; secret-guard.ts re-export
 * cho họ schema). Trước đây strip giữ tập credential khớp tuyệt
 * đối hẹp (token/pwd/password/secret...) không đồng bộ vòng 5-6
 * nên apiKey/authorization/cookie/sessionId/client_secret/
 * privateKey/credential/bearer/jwt/passphrase/hmac/signingKey/
 * encryptionKey/masterKey/authKey/accessKey qua strip nguyên vẹn;
 * nay credential = key chuẩn hóa CHỨA một mảnh dưới đây, strip
 * tuyệt đối không preserve được (publicKey/author/footprint/
 * shipping/monkey không chứa các mảnh này nên không strip oan).
 * `__proto__` không nằm ở đây vì normalize bỏ `_` (thành `proto`,
 * trùng field nghiệp vụ `Proto`); nó được kiểm riêng theo key đã
 * trim/chuẩn hóa Unicode.
 */
export const SECRET_KEY_PARTS = [
  'password', 'passwd', 'pwd', 'passphrase', 'secret', 'token', 'apikey', 'accesskey',
  'privatekey', 'authorization', 'cookie', 'credential', 'session',
  'bearer', 'jwt', 'hmac', 'signingkey', 'encryptionkey', 'masterkey', 'authkey',
] as const;

/**
 * mrqc r23 s4: tên credential ngắn/tiếng Việt không đưa vào
 * substring SECRET_KEY_PARTS được (pin trong shipping/opinion,
 * otp trong hotpot) — vòng 21 chỉ nhận diện chúng ở container văn
 * bản cấu trúc và probe container vòng 17, nên khóa object/JSON
 * thường {otp,pin,csrf,matKhau...} qua guard/strip/schema nguyên
 * vẹn. Nay nhận diện theo segment camel/snake + tiền/hậu tố
 * credential đã biết ở isExactCredentialName; hậu tố metadata
 * lành tính (pinLength/mfaEnabled/otpCount) giữ nguyên như hợp
 * đồng structured vòng 21.
 */
const EXACT_CREDENTIAL_NAMES = [
  'csrf', 'xsrf', 'otp', 'totp', 'mfa', 'pin', 'salt', 'nonce',
  'matkhau',
  // mrqc r30 s4: pass là tên mật khẩu ngắn (userPass/passValue),
  // segment exact nên passenger/passport không khớp.
  'pass',
  // mrqc r50 s4: psk là pre-shared key (WireGuard/IPsec),
  // segment exact nên metadata pskEnabled vẫn lành tính.
  'psk',
] as const;
const BENIGN_NAME_SUFFIXES = [
  'count', 'total', 'consent', 'strength', 'label', 'name', 'type',
  'placeholder', 'hint', 'policy', 'length', 'required', 'visible',
  'icon', 'status', 'state', 'expired', 'expiry', 'expires',
  'valid', 'invalid', 'enabled', 'disabled', 'mode', 'format',
  'algorithm', 'alg', 'typ', 'field', 'input', 'box', 'form',
  // mrqc r30 s4: passRate/authMethod/authProvider là metadata.
  'rate', 'method', 'provider',
] as const;

/**
 * Chuẩn hóa key CHỈ để so khớp bí mật/denylist/preserve: Unicode
 * NFKD + bỏ dấu tổ hợp (key toàn-width/có dấu ａｐｉＫｅｙ/pässword
 * không lách), thường hóa, bỏ mọi ký tự không phải chữ-số (vd
 * `" Token "`, `access_token`, `client-secret` đều khớp). Key được
 * giữ (nghiệp vụ/preserve) trả về nguyên văn, không đổi tên theo
 * bản chuẩn hóa này.
 */
export function normalizeSecretKey(key: string): string {
  return key
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

const normalizeKey = normalizeSecretKey;

/**
 * mrqc r8 s4: fold biến thể khóa bí mật trước khi so mảnh — leet
 * (p4ssw0rd/p@ssword/pa$$word/t0ken/s3cr3t/ap1key/c00kie/
 * s3ssion/b34rer/hm4c/jw7), small-caps (ᴘᴀssword/ᴛᴏᴋᴇɴ — NFKD
 * không phân rã) và homoglyph Cyrillic/Greek nhìn giống Latin
 * (pаssword/tοken/сookie/ѕession) từng không khớp mảnh nào nên
 * qua mọi schema passthrough/strip/validator nguyên vẹn. Chỉ áp
 * cho nhận diện credential; normalizeSecretKey (kỹ thuật/
 * preserve) giữ nguyên để không đổi hợp đồng preserve. Khóa lành
 * tính publicKey/author/footprint/shipping/monkey/auth không
 * chứa mảnh sau fold nên không chặn oan.
 */
const SECRET_KEY_FOLD: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b',
  '@': 'a', $: 's', '!': 'i',
  // Small-caps + modifier letters.
  'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ɢ': 'g',
  'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n',
  'ᴏ': 'o', 'ᴘ': 'p', 'ꞯ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u',
  'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z', 'ˣ': 'x',
  'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵈ': 'd', 'ᵉ': 'e', 'ᶠ': 'f', 'ᵍ': 'g',
  'ʰ': 'h', 'ⁱ': 'i', 'ʲ': 'j', 'ᵏ': 'k', 'ˡ': 'l', 'ᵐ': 'm', 'ⁿ': 'n',
  'ᵒ': 'o', 'ᵖ': 'p', 'ʳ': 'r', 'ˢ': 's', 'ᵗ': 't', 'ᵘ': 'u', 'ᵛ': 'v',
  'ʷ': 'w', 'ʸ': 'y', 'ᶻ': 'z',
  // Homoglyph Cyrillic (theo hình Latin).
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x',
  'ѕ': 's', 'і': 'i', 'ј': 'j', 'һ': 'h', 'ԁ': 'd', 'к': 'k', 'т': 't',
  'в': 'b', 'н': 'h', 'м': 'm',
  // Homoglyph Greek (theo hình Latin).
  'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p',
  'τ': 't', 'υ': 'u', 'χ': 'x', 'ω': 'w',
  // mrqc r10 s4: IPA/Greek/Armenian/Cherokee còn sót (pɑssword/
  // tɔken/sǝcret/ʇoken/paσσword/ϲookie/cօօkie/Ꮲassword/Ꮤoken).
  'ɑ': 'a', 'ɔ': 'o', 'ǝ': 'e', 'ə': 'e', 'ɛ': 'e', 'ʇ': 't', 'ɡ': 'g',
  'ʃ': 's', 'ʒ': 'z', 'ɖ': 'd', 'ʈ': 't', 'ɲ': 'n', 'ŋ': 'n', 'ɱ': 'm',
  'ʋ': 'v', 'ɥ': 'y', 'ʉ': 'u', 'ɯ': 'u', 'ɵ': 'o', 'ɸ': 'p',
  'σ': 's', 'ς': 's', 'ϲ': 'c', 'Ϲ': 'c', 'ϰ': 'k', 'β': 'b', 'η': 'n', 'μ': 'u',
  'π': 'n', 'ϱ': 'r',
  'օ': 'o', 'տ': 't', 'ո': 'n', 'ե': 'e', 'կ': 'k', 'պ': 'p', 'ր': 'r',
  'հ': 'h', 'մ': 'm', 'ն': 'n',
  'Ꮲ': 'p', 'Ꮤ': 't',
  // mrqc r13 s4: Armenian/Coptic/Cherokee thường/Cyrillic/IPA/
  // Latin-stroke còn sót (pաssword/ⲧoken/ꭺpiKey/sєcret/apıkey/
  // paßword từng không khớp mảnh nào). Chữ hoa qua toLowerCase
  // rồi fold lượt hai nên chỉ cần dạng thường.
  'ա': 'a', 'բ': 'b', 'գ': 'g', 'դ': 'd', 'զ': 'z', 'է': 'e',
  'թ': 't', 'ի': 'i', 'լ': 'l', 'խ': 'x', 'յ': 'y', 'ջ': 'j',
  'ռ': 'r', 'ս': 's', 'վ': 'v', 'ւ': 'w', 'փ': 'p', 'ֆ': 'f', 'ք': 'q',
  'ⲁ': 'a', 'ⲃ': 'b', 'ⲅ': 'g', 'ⲇ': 'd', 'ⲉ': 'e', 'ⲍ': 'z',
  'ⲏ': 'h', 'ⲓ': 'i', 'ⲕ': 'k', 'ⲗ': 'l', 'ⲙ': 'm', 'ⲛ': 'n',
  'ⲟ': 'o', 'ⲡ': 'p', 'ⲣ': 'p', 'ⲥ': 'c', 'ⲧ': 't', 'ⲩ': 'u',
  'ⲭ': 'x', 'ⲱ': 'w',
  'ꭰ': 'd', 'ꭱ': 'r', 'ꭲ': 'i', 'ꭳ': 'o', 'ꭴ': 'u', 'ꭵ': 'i',
  'ꭶ': 'g', 'ꭺ': 'a', 'ꭻ': 'j', 'ꭼ': 'e', 'ꮋ': 'h', 'ꮁ': 'p',
  'ꮇ': 'm', 'ꮎ': 'o', 'ꮑ': 'n', 'ꮓ': 'z', 'ꮐ': 'g', 'ꮜ': 'u',
  'ꮝ': 's', 'ꮟ': 'b', 'ꮦ': 't', 'ꮩ': 'v', 'ꮮ': 'l', 'ꮯ': 'c',
  'ꮲ': 'p', 'ꮤ': 't', 'ꮶ': 'k', 'ꮹ': 'w', 'ꮿ': 'y',
  'є': 'e', 'г': 'r', 'л': 'n', 'п': 'n', 'я': 'r', 'э': 'e',
  'д': 'd', 'з': 'z', 'ш': 'w', 'ц': 'u', 'ф': 'p', 'ь': 'b',
  'ѵ': 'v', 'ѡ': 'w', 'ґ': 'r', 'ӏ': 'i', 'ԥ': 'p', 'ю': 'io',
  'ı': 'i', 'ĸ': 'k', 'ƒ': 'f', 'ʛ': 'g', 'ʞ': 'k',
  'ʗ': 'c', 'ʊ': 'u', 'ʌ': 'v', 'ʍ': 'w', 'ʎ': 'y', 'ɐ': 'a',
  'ɘ': 'e', 'ʚ': 'e', 'ƀ': 'b', 'ƈ': 'c', 'ɗ': 'd', 'ɓ': 'b',
  'ɇ': 'e', 'æ': 'ae', 'œ': 'oe', 'ß': 'ss', 'ø': 'o', 'ð': 'd',
  'þ': 'p', 'ł': 'l', 'đ': 'd', 'ħ': 'h', 'ŧ': 't', 'ɣ': 'r',
  'ɟ': 'j', 'ʄ': 'j', 'ƙ': 'k', 'ƚ': 'l', 'ɬ': 'l', 'ɳ': 'n',
  'ƞ': 'n', 'ɼ': 'r', 'ɽ': 'r', 'ɹ': 'r', 'ʂ': 's', 'ƨ': 's',
  'ƭ': 't', 'Ʊ': 'u', 'Ʋ': 'v', 'ƴ': 'y', 'ɨ': 'i', 'ɩ': 'i',
  'ʅ': 'l', 'ʩ': 'f', 'ɒ': 'a', 'ɷ': 'w', 'ʘ': 'o',
};

function foldSecretKey(key: string): string {
  // mrqc r10 s4: fold trên khóa gốc trước NFKD rồi fold lại sau
  // thường hóa — NFKD đổi ϲ thành ς (fold s) nên fold sau NFKD
  // một lượt sẽ sót ϲookie.
  const fold = (s: string) => [...s].map((ch) => SECRET_KEY_FOLD[ch] ?? ch).join('');
  return fold(
    fold(key).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
  ).replace(/[^a-z0-9]+/g, '');
}

/**
 * mrqc r27 s4: tên credential không phải tiếng Anh — fold ở trên
 * xóa mọi ký tự ngoài a-z0-9 nên khóa 密码/令牌/密钥 (vendor gốc
 * Trung Quốc), パスワード/トークン, 비밀번호/토큰, пароль/токен,
 * รหัสผ่าน, كلمة المرور chuẩn hóa thành chuỗi rỗng, và cụm tiếng
 * Việt maXacThuc/khoaBiMat (mã xác thực/khóa bí mật) không khớp
 * mảnh SECRET_KEY_PARTS/exact nào, nên qua guard/strip/schema
 * nguyên vẹn ở mọi dạng bọc. Nhận diện theo cụm credential phi-
 * Anh đã biết trên dạng compact (NFKC, bỏ khoảng trắng/dấu nối/
 * ký tự vô hình: 密 码/密-码/密\u200b码) và dạng fold Latin (cụm
 * tiếng Việt có dấu/không dấu/camel đều về một dạng). Hậu tố
 * metadata lành tính (密码长度/令牌类型/会话状态/비밀번호길이/
 * maXacThucTrangThai) và khóa nghiệp vụ phi-Latin (姓名/科室/
 * 病案号) giữ nguyên như pinLength/shipping vòng 23.
 */
const NON_ENGLISH_CREDENTIAL_TERMS = [
  // Trung giản/phồn: mật khẩu/mã khẩu lệnh/token/khóa bí mật/
  // khóa riêng/chứng chỉ credential/phiên/mã xác thực/mã ủy quyền.
  '密码', '密碼', '口令', '令牌', '密钥', '秘钥', '密鑰', '私钥',
  '私鑰', '凭证', '憑證', '会话', '會話', '验证码', '驗證碼',
  '认证码', '認證碼', '授权码', '授權碼', '秘密',
  // Nhật/Hàn.
  'パスワード', 'トークン', '秘密鍵', '暗号鍵', '認証コード',
  'セッション', 'クッキー', '資格情報',
  '비밀번호', '토큰', '비밀키', '개인키', '인증코드', '세션',
  '쿠키', '자격증명',
  // Nga/Ukraina.
  'пароль', 'токен', 'сессия', 'сесія', 'секретныйключ',
  'секретнийключ', 'секрет', 'куки',
  // Thái/Ả Rập/Do Thái/Hindi/Hy Lạp.
  'รหัสผ่าน', 'รหัสลับ', 'โทเค็น', 'เซสชัน', 'คุกกี้',
  'كلمةالمرور', 'كلمةالسر', 'رمزالتحقق', 'مفتاحسري',
  'סיסמה', 'אסימון', 'מפתחפרטי',
  'पासवर्ड', 'टोकन', 'गुप्तकुंजी',
  'συνθηματικό', 'κωδικόςπρόσβασης',
  // Cụm tiếng Việt dạng fold (mã xác thực/khóa bí mật/chuỗi bí
  // mật/mã bảo mật); matKhau đã có ở exact vòng 23.
  'maxacthuc', 'khoabimat', 'chuoibimat', 'mabaomat',
  // mrqc r38 s4: mã khôi phục/dự phòng/xác minh/kích hoạt.
  'makhoiphuc', 'maduphong', 'maxacminh', 'makichhoat',
] as const;

/** Hậu tố metadata lành tính sau cụm credential phi-Anh. */
const NON_ENGLISH_BENIGN_SUFFIXES = [
  '有效期限', '输入框', '輸入框', '复杂度', '複雜度', '사용여부',
  'length', 'placeholder', 'algorithm', 'required', 'visible',
  'enabled', 'disabled', 'expired', 'expires', 'expiry', 'policy',
  'status', 'state', 'count', 'total', 'label', 'format', 'hint',
  'strength', 'history', 'management', 'type', 'name', 'mode',
  'trangthai', 'chinhsach', 'thoigian', 'soluong', 'batbuoc',
  'hienthi', 'dinhdang', 'thuattoan', 'quanly', 'thaydoi',
  'lichsu', 'ketqua', 'thoihan', 'dodai', 'solan', 'quytac',
  'domanh', 'loai', 'ngay', 'ten',
  '长度', '長度', '策略', '政策', '状态', '狀態', '类型', '類型',
  '名称', '名稱', '提示', '格式', '算法', '过期', '過期', '到期',
  '失效', '有效期', '期限', '必填', '可见', '可見', '启用', '啟用',
  '禁用', '数量', '數量', '次数', '次數', '时间', '時間', '日期',
  '修改', '管理', '页面', '頁面', '字段', '标签', '標籤', '是否',
  '要求', '规则', '規則', '强度', '強度', '历史', '歷史', '记录',
  '記錄', '日志', '日誌', '错误', '錯誤', '失败', '失敗', '成功',
  '验证', '驗證', '结果', '結果', '方式', '模式', '框',
  '長さ', 'ポリシー', '種別', 'タイプ', '状態', '形式',
  'アルゴリズム', '回数', '個数', '日時', '変更', '画面', '項目',
  '表示', '必須', '強度', '履歴',
  '길이', '정책', '상태', '유형', '이름', '만료', '형식',
  '알고리즘', '횟수', '개수', '시간', '날짜', '관리', '변경',
  '화면', '항목', '표시', '필수', '강도', '기록', '여부',
  'длина', 'тип', 'статус', 'политика', 'срок', 'формат',
  'алгоритм', 'история', 'управление', 'изменение',
  'ความยาว', 'ประเภท', 'สถานะ', 'นโยบาย', 'รูปแบบ', 'จำนวน',
  'เวลา', 'วันที่', 'การจัดการ',
  'طول', 'نوع', 'حالة', 'سياسة', 'مدة', 'تاريخ', 'إدارة', 'تغيير',
  'אורך', 'סוג', 'מצב', 'מדיניות',
  'लंबाई', 'प्रकार', 'स्थिति', 'नीति',
] as const;

/** Tiền tố metadata đứng trước cụm (длинапароля = độ dài mật khẩu). */
const NON_ENGLISH_BENIGN_PREFIXES = [
  'длина', 'тип', 'статус', 'политика',
  'طول', 'نوع', 'حالة', 'سياسة',
  'אורך', 'סוג', 'מצב',
] as const;

function isBenignSuffixChain(suffix: string): boolean {
  let rest = suffix;
  while (rest !== '') {
    const hit = NON_ENGLISH_BENIGN_SUFFIXES.find((s) => rest.startsWith(s));
    if (!hit) return false;
    rest = rest.slice(hit.length);
  }
  return suffix !== '';
}

function hasNonEnglishCredentialTerm(key: string): boolean {
  const compact = key
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_\-./\\:;,+\u00ad\u0640\u200b-\u200f\u202a-\u202e\u2060\ufeff]+/g, '');
  const forms = compact === '' ? [] : [compact, foldSecretKey(key)];
  for (const form of forms) {
    if (form === '') continue;
    for (const term of NON_ENGLISH_CREDENTIAL_TERMS) {
      let from = 0;
      for (;;) {
        const idx = form.indexOf(term, from);
        if (idx === -1) break;
        const prefix = form.slice(0, idx);
        const suffix = form.slice(idx + term.length);
        const benignMeta =
          // Tiền tố metadata + biến cách ngắn (длинапароля).
          (suffix.length <= 2 &&
            (NON_ENGLISH_BENIGN_PREFIXES as readonly string[]).includes(prefix)) ||
          isBenignSuffixChain(suffix);
        if (!benignMeta) return true;
        from = idx + term.length;
      }
    }
  }
  return false;
}

/** mrqc r13 s4: HTML entity named/numeric, kể cả thiếu dấu ; cuối. */
const HTML_ENTITY_NAMED: Record<string, string> = {
  quot: '"', amp: '&', lt: '<', gt: '>', apos: "'",
  tab: '\t', newline: '\n', colon: ':', sol: '/', bsol: '\\',
  comma: ',', period: '.', semi: ';', equals: '=', lpar: '(',
  rpar: ')', lsqb: '[', rsqb: ']', lcub: '{', rcub: '}',
  excl: '!', num: '#', dollar: '$', percnt: '%', ast: '*',
  plus: '+', hyphen: '-', lowbar: '_', grave: '`', vert: '|',
  tilde: '~', circ: '^', quest: '?', commat: '@',
};

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(#\d+|#x[0-9A-Fa-f]+|[A-Za-z]+);?/g,
    (whole, body: string) => {
      if (body.startsWith('#')) {
        const code = body[1] === 'x' || body[1] === 'X'
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10);
        return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      }
      return HTML_ENTITY_NAMED[body.toLowerCase()] ?? whole;
    },
  );
}

function rot13Text(value: string): string {
  return value.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

/**
 * mrqc r13 s4: khóa mã hóa — &#116;oken/tok%65n/tok\u0065n literal/
 * base64-hex của token/rot13 gbxra/đảo ngược nekot từng không khớp
 * mảnh bí mật nào sau fold nên qua guard/strip nguyên vẹn. Giải mã
 * ứng viên của chính khóa rồi fold so mảnh; khóa lành tính mã hóa
 * (&#97;uthor/YXV0aG9y/nhgube/rohtua) giải ra author nên không
 * chặn oan. Base64/hex chỉ xét khi giải ra UTF-8 dạng tên field.
 */
function decodedKeyVariants(key: string): string[] {
  const out: string[] = [rot13Text(key), [...key].reverse().join('')];
  if (key.includes('&')) out.push(decodeHtmlEntities(key));
  if (/%[0-9A-Fa-f]{2}/.test(key)) {
    try {
      out.push(decodeURIComponent(key));
    } catch {
      // % không hợp lệ: không phải lớp mã hóa.
    }
  }
  if (/%u[0-9A-Fa-f]{4}/i.test(key)) {
    out.push(key.replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16))));
  }
  if (/\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2})/.test(key)) {
    out.push(decodeEscapes(key));
  }
  const compact = key.trim();
  // mrqc r27 s4: tên field giải mã được còn có thể phi-Latin
  // (base64 của 密码) nên nhận mọi chữ Unicode, không chỉ Latin.
  const fieldName = /^[\p{L}][\p{L}\p{N} _-]*$/u;
  // mrqc r17 s4: byte của khóa mã hóa còn có thể là gzip/zlib/
  // deflate hoặc XOR 1 byte của tên field (base64(gzip(token)),
  // base85(token), XOR(token)...) — giải mọi cách đọc rồi mới so
  // mảnh bí mật; khóa lành tính mã hóa giải ra author nên giữ.
  const pushKeyBytes = (bytes: Uint8Array) => {
    const texts: (string | null)[] = [bytesToUtf8(bytes)];
    const compressed = decompressBytes(bytes);
    if (compressed !== null && compressed !== 'undecodable') {
      texts.push(bytesToUtf8(compressed.data));
    }
    for (const text of texts) {
      if (text !== null && fieldName.test(text)) out.push(text);
    }
    if (bytes.length >= 3 && bytes.length <= 64) {
      for (let xorKey = 1; xorKey < 256; xorKey += 1) {
        let fieldLike = true;
        for (let i = 0; i < bytes.length; i += 1) {
          const code = bytes[i] ^ xorKey;
          const alpha =
            (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
          const rest =
            alpha || (code >= 48 && code <= 57) ||
            code === 32 || code === 95 || code === 45;
          if (i === 0 ? !alpha : !rest) {
            fieldLike = false;
            break;
          }
        }
        if (fieldLike) {
          out.push(
            [...bytes].map((byte) => String.fromCharCode(byte ^ xorKey)).join(''),
          );
        }
      }
    }
  };
  if (
    compact.length >= 4 &&
    compact.length % 4 !== 1 &&
    /^[A-Za-z0-9+/=_-]+$/.test(compact)
  ) {
    try {
      const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
      pushKeyBytes(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
    } catch {
      // Không phải base64 hợp lệ.
    }
  }
  if (compact.length >= 6 && compact.length % 2 === 0 && /^[0-9A-Fa-f]+$/.test(compact)) {
    const bytes = new Uint8Array(compact.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Number.parseInt(compact.slice(i * 2, i * 2 + 2), 16);
    }
    pushKeyBytes(bytes);
  }
  if (compact.length >= 5 && compact.length <= 128) {
    for (const alphabet of [ASCII85_ALPHABET, B85_ALPHABET, Z85_ALPHABET]) {
      if (
        [...compact].every(
          (ch) =>
            alphabet.includes(ch) ||
            (alphabet === ASCII85_ALPHABET && (ch === 'z' || ch === 'y')),
        )
      ) {
        const bytes = decodeBase85(compact, alphabet);
        if (bytes !== null) pushKeyBytes(bytes);
      }
    }
  }
  // XOR 1 byte trên chính tên khóa (ký tự ngoài dạng field).
  if (
    compact.length >= 4 &&
    compact.length <= 64 &&
    !fieldName.test(compact)
  ) {
    for (let xorKey = 1; xorKey < 256; xorKey += 1) {
      const decoded = [...compact]
        .map((ch) => String.fromCharCode(ch.charCodeAt(0) ^ xorKey))
        .join('');
      if (fieldName.test(decoded)) out.push(decoded);
    }
  }
  return out;
}

/**
 * mrqc r23 s4: segment của khóa (camel/snake/leet/homoglyph đã
 * fold qua structuredNameSegments) trùng tên credential exact,
 * hoặc tên exact dính tiền/hậu tố credential đã biết ở dạng
 * lowercase liền (otpcode/userpin/saltvalue) — shipping/opinion/
 * hotpot/pinyin/saltwater không khớp vì phần dính không thuộc
 * danh sách; hậu tố metadata lành tính (pinLength/mfaEnabled,
 * cả dạng liền pinlength) không phải credential. matkhau là cụm
 * tiếng Việt không trùng từ lành tính nên xét substring như
 * structured vòng 21 (matKhauMoi/myMatKhau).
 */
const EXACT_CREDENTIAL_SUFFIXES = new Set([
  'code', 'value', 'string', 'text', 'hash', 'data', 'field',
  'param', 'header', 'raw', 'plain', 'encrypted', 'key', 's',
]);
const EXACT_CREDENTIAL_PREFIXES = new Set([
  'my', 'user', 'app', 'client', 'current', 'the', 'new', 'old',
  'admin', 'system', 'server', 'master', 'main', 'primary',
  'real', 'actual', 'raw', 'inner', 'account', 'login', 'auth',
  'access', 'private', 'x', 'api',
]);

function isExactCredentialName(key: string): boolean {
  const segments = structuredNameSegments(key);
  if (segments.length === 0) return false;
  const joined = segments.join('');
  if (joined.includes('matkhau')) return true;
  const benignSuffix = BENIGN_NAME_SUFFIXES as readonly string[];
  if (
    segments.length > 1 &&
    benignSuffix.includes(segments[segments.length - 1])
  ) {
    return false;
  }
  // mrqc r38 s4: tên credential nhiều từ dạng code ngoài danh
  // sách (recoveryCode/backupCode/verificationCode/securityCode/
  // resetCode/activationCode/pairingCode/oneTimeCode/
  // confirmationCode/authenticationCode/accessCode/passcode/
  // seedPhrase/recoveryPhrase/mnemonic) từng qua mọi cửa nguyên
  // vẹn vì không chứa mảnh SECRET_KEY_PARTS/exact nào; hậu tố
  // metadata (recoveryCodeLength/verificationCodeType/
  // passcodePolicy) đã trả false ở kiểm hậu tố trên, số nhiều/
  // tiền tố/hậu tố giá trị (recoveryCodes/myRecoveryCode/
  // recoveryCodeValue) vẫn là credential.
  const codeStems = [
    'recoverycode', 'backupcode', 'verificationcode',
    'securitycode', 'resetcode', 'activationcode', 'pairingcode',
    'onetimecode', 'confirmationcode', 'authenticationcode',
    'accesscode', 'passcode', 'seedphrase', 'recoveryphrase',
    'backupphrase', 'mnemonicphrase',
  ];
  if (codeStems.some((stem) => joined.includes(stem))) return true;
  if (segments.includes('mnemonic')) return true;
  // mrqc r76 s4: passphrase BIP39 còn gọi là "từ thứ 25"
  // (twentyFifthWord/25thWord) — không chứa mảnh passphrase
  // nào nên từng qua nguyên vẹn; metadata
  // twentyFifthWordLength đã trả false ở hậu tố trên.
  if (
    joined.includes('twentyfifthword') ||
    // fold leet biến 5 thành s nên xét thêm dạng chuẩn hóa.
    normalizeSecretKey(key).includes('25thword')
  ) {
    return true;
  }
  // mrqc r30 s4: derivedKey (khóa dẫn xuất) là credential dù
  // segment key trần lành tính (publicKey); derivedKeyLength đã
  // trả false ở hậu tố metadata trên. auth trần là nhãn lành
  // tính đã chốt vòng 8/9 nên chỉ compound authCode/authValue/
  // myAuth/userAuth mới là credential.
  if (joined.includes('derivedkey')) return true;
  // mrqc r50 s4: PresharedKey (WireGuard) là credential dù
  // segment key trần lành tính (publicKey); presharedKeyLength
  // đã trả false ở hậu tố metadata trên.
  if (joined.includes('presharedkey')) return true;
  // mrqc r51 s4: storedKey/serverKey là thành phần verifier
  // SCRAM (MongoDB system.users) dù segment key trần lành tính;
  // storedKeyLength/serverKeyLength đã trả false ở trên.
  if (joined.includes('storedkey') || joined.includes('serverkey')) {
    return true;
  }
  // mrqc r53 s4: tên khóa tài nguyên Azure (AccountKey trong
  // connection string Storage/Cosmos, primaryKey/secondaryKey
  // của Cosmos/Search, subscriptionKey của API Management,
  // SharedAccessSignature của Service Bus) là credential dù
  // segment key trần lành tính (publicKey) và không chứa mảnh
  // SECRET_KEY_PARTS nào (accesskey/masterkey không khớp
  // accountkey/primarykey); metadata accountKeyLength/
  // primaryKeyName/subscriptionKeyEnabled đã trả false ở hậu
  // tố metadata trên, AccountName/EndpointSuffix không kèm
  // khóa giữ nguyên.
  if (
    joined.includes('accountkey') ||
    joined.includes('primarykey') ||
    joined.includes('secondarykey') ||
    joined.includes('subscriptionkey') ||
    joined.includes('sharedaccesssignature')
  ) {
    return true;
  }
  if (segments.length > 1 && segments.includes('auth')) {
    const others = segments.filter((segment) => segment !== 'auth');
    if (
      others.some(
        (segment) =>
          EXACT_CREDENTIAL_SUFFIXES.has(segment) ||
          EXACT_CREDENTIAL_PREFIXES.has(segment),
      )
    ) {
      return true;
    }
  }
  for (const suffix of EXACT_CREDENTIAL_SUFFIXES) {
    if (joined === `auth${suffix}`) return true;
  }
  for (const prefix of EXACT_CREDENTIAL_PREFIXES) {
    if (joined === `${prefix}auth`) return true;
  }
  if (segments.some((segment) =>
    (EXACT_CREDENTIAL_NAMES as readonly string[]).includes(segment))) {
    return true;
  }
  for (const name of EXACT_CREDENTIAL_NAMES) {
    if (joined.startsWith(name)) {
      const rest = joined.slice(name.length);
      if (
        EXACT_CREDENTIAL_SUFFIXES.has(rest) ||
        /^[0-9]+$/.test(rest)
      ) {
        return true;
      }
    }
    if (joined.endsWith(name)) {
      const head = joined.slice(0, joined.length - name.length);
      if (EXACT_CREDENTIAL_PREFIXES.has(head)) return true;
    }
  }
  return false;
}

/**
 * mrqc r26 s4: cặp tên–giá trị gián tiếp — tên credential nằm ở
 * giá trị của field tên (name/key/field/header/code/path kiểu
 * cấu hình/header/env/JSON Patch) và bí mật ở field giá trị kề
 * (value/content/defaultValue), hoặc tuple ['token', bí mật].
 * Scanner khóa trực tiếp không thấy khóa credential nào nên cả
 * guard/schema/strip từng cho qua nguyên vẹn. Tên phía tên xét
 * như khóa credential (kể cả đoạn cuối JSON pointer /a/token,
 * X-Api-Key, otp/matKhau); giá trị null/thiếu là lành tính,
 * metadata pinLength/shipping và tên nghiệp vụ giữ nguyên.
 * Khóa name/value biến thể rot13/đảo ngược (anzr/inyhr) cũng
 * nhận diện để cách đọc thay thế của JSON không lách.
 */
const INDIRECT_NAME_KEYS = new Set([
  'name', 'key', 'field', 'fieldname', 'header', 'headername',
  'param', 'parameter', 'parametername', 'property', 'prop',
  'propertyname', 'code', 'path', 'pointer', 'id', 'env',
  'variable', 'varname', 'setting', 'configkey', 'attribute',
  'attr',
]);
const INDIRECT_VALUE_KEYS = new Set([
  'value', 'values', 'content', 'val', 'data', 'text',
  'default', 'defaultvalue', 'settingvalue',
  // mrqc r29 s4: plist typed object {key:'token', string:bí mật}
  // — phía giá trị mang tên kiểu plist thay vì value/content.
  'string', 'integer', 'real', 'bool', 'boolean', 'array', 'dict',
]);

const indirectKeyKindCache = new Map<string, 'name' | 'value' | null>();

function indirectKeyKind(key: string): 'name' | 'value' | null {
  const cached = indirectKeyKindCache.get(key);
  if (cached !== undefined) return cached;
  const norm = normalizeSecretKey(key);
  let result: 'name' | 'value' | null = null;
  for (const candidate of [norm, rot13Text(norm), [...norm].reverse().join('')]) {
    if (INDIRECT_NAME_KEYS.has(candidate)) {
      result = 'name';
      break;
    }
    if (INDIRECT_VALUE_KEYS.has(candidate)) {
      result = 'value';
      break;
    }
  }
  if (indirectKeyKindCache.size >= 10_000) indirectKeyKindCache.clear();
  indirectKeyKindCache.set(key, result);
  return result;
}

function isCredentialNameValue(name: unknown): boolean {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim().replace(/^["']|["']$/g, '');
  const segment = trimmed.split(/[/.\[\]]+/).filter(Boolean).pop() ?? '';
  return segment !== '' && isCredentialKey(segment);
}

function indirectPairSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  let nameCredential = false;
  let valuePresent = false;
  // mrqc r77 s4: cặp gián tiếp name=extraWord chỉ là bí mật
  // khi phía giá trị đúng hình vật liệu passphrase.
  let nameExtraWord = false;
  let valueMaterial = false;
  // Cách đọc rot13/đảo ngược của JSON lành tính {"name":"token",
  // "value":null} có khóa anzr/inyhr và giá trị ahyy/llun — đó
  // là null biến đổi, không phải bí mật; chỉ xét khi khóa phía
  // tên/giá trị thật sự ở dạng biến đổi, giá trị ahyy dưới khóa
  // name/value thường vẫn tính là giá trị thật.
  let altForm = false;
  const altLiterals = new Set([
    'ahyy', 'llun', 'snyfr', 'eslaf', 'gehr', 'eurt',
    'Abar', 'enoN', 'Snyfr', 'eslaF', 'Gehr', 'eurT',
    'haqrsvarq', 'denifedu', 'avy', 'lin',
  ]);
  for (const [key, val] of entries) {
    const kind = indirectKeyKind(key);
    if (kind === null) continue;
    const norm = normalizeSecretKey(key);
    if (!INDIRECT_NAME_KEYS.has(norm) && !INDIRECT_VALUE_KEYS.has(norm)) {
      altForm = true;
    }
    if (kind === 'name' && isCredentialNameValue(val)) nameCredential = true;
    if (kind === 'name' && typeof val === 'string' && extraWordKey(val)) {
      nameExtraWord = true;
    }
    if (kind === 'value' && passphraseMaterialValue(val)) {
      valueMaterial = true;
    }
    if (
      kind === 'value' &&
      val !== null &&
      val !== undefined &&
      !isAltNullish(val) &&
      !(typeof val === 'string' && altLiterals.has(val))
    ) {
      valuePresent = true;
    }
  }
  if (nameExtraWord && valueMaterial) return true;
  if (!valuePresent && altForm) return false;
  if (valuePresent) return nameCredential;
  // Giá trị duy nhất là literal biến đổi mà khóa thường: vẫn là
  // giá trị thật (vd {name:'token', value:'ahyy'}).
  const altValuePresent = entries.some(
    ([key, val]) =>
      indirectKeyKind(key) === 'value' &&
      typeof val === 'string' &&
      altLiterals.has(val) &&
      !isAltNullish(val),
  );
  return nameCredential && altValuePresent && !altForm;
}

/** Null phía giá trị của bản đã strip khi cặp gián tiếp có bí mật. */
function applyIndirectStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (isPlainObject(out) && indirectPairSecret(entries)) {
    for (const key of Object.keys(out)) {
      if (indirectKeyKind(key) === 'value') out[key] = null;
    }
  }
  return out;
}

/**
 * mrqc r32 s4: descriptor tự khai báo nhạy cảm — giá trị bí mật
 * nằm ở khóa generic (value/content/data/key/defaultValue) còn
 * dấu nhạy cảm ở field anh em cùng object: cờ boolean
 * sensitive/masked/secret/confidential=true (kể cả 'true'/1),
 * hoặc type/kind/fieldType/inputType/classification/sensitivity
 * = password/secret/CONCEALED/sensitive/masked/confidential/
 * credential. Scanner theo tên khóa không thấy credential nào
 * (trừ secret:true bị gỡ mà value generic vẫn còn) nên cả
 * guard/strip/schema từng cho qua nguyên vẹn. Marker + giá trị
 * generic non-null (kể cả 0/false/[] như khóa credential) cùng
 * object fail-closed; sensitive:false/masked:false, type lành
 * tính, giá trị null, marker không kèm giá trị generic (định
 * nghĩa form type=password + label/required) và marker/giá trị
 * ở hai object anh em khác nhau giữ nguyên.
 */
const DESCRIPTOR_BOOL_MARKER_KEYS = new Set([
  'sensitive', 'issensitive', 'masked', 'ismasked',
  'secret', 'issecret', 'confidential', 'isconfidential',
]);
const DESCRIPTOR_TYPE_KEYS = new Set([
  'type', 'kind', 'format', 'inputtype', 'fieldtype', 'datatype',
  'valuetype', 'classification', 'sensitivity', 'visibility',
]);
const DESCRIPTOR_TYPE_VALUES = new Set([
  'password', 'passwd', 'passphrase', 'secret', 'concealed',
  'sensitive', 'masked', 'confidential', 'credential',
  'credentials',
]);
const DESCRIPTOR_VALUE_KEYS = new Set([
  'value', 'values', 'content', 'val', 'data', 'text', 'key',
  'default', 'defaultvalue', 'settingvalue', 'currentvalue',
  'rawvalue', 'actualvalue',
  // mrqc r76 s4: vật liệu passphrase/KDF nằm ở input/material/
  // ikm generic như value; descriptor nhạy cảm kèm các khóa
  // này cũng là bí mật như kèm value.
  'input', 'material', 'keymaterial', 'inputmaterial', 'ikm',
]);

/**
 * mrqc r76 s4: passphrase ngữ cảnh khóa chặt (residual vòng
 * 75) — field generic chứa passphrase nhưng anh em cùng object
 * khai ngữ cảnh: nhãn label/purpose/title/caption/fieldLabel/
 * displayName (description chỉ khi ngắn kiểu tên gọi) =
 * passphrase/pass phrase (không kèm từ chính sách policy/
 * length/required...), hoặc thuật toán KDF
 * (algorithm/kdf/derivation/name = PBKDF2/scrypt/argon2/
 * bcrypt/hkdf/yescrypt/balloon) kèm tham số dẫn xuất
 * (salt/iterations/rounds/memoryCost/timeCost/parallelism/
 * dkLen/keyLength/cost/hash/digest/prf, N/r/p/m/t khi đã có
 * thuật toán), hoặc cặp salt + tham số khác không tên thuật
 * toán, hoặc field tên passphrase* dạng cờ
 * (passphraseRequired) kèm anh em KDF/tham số. Trước đây
 * guard báo true nhờ salt/passphraseRequired còn strip để
 * value generic nguyên vẹn (lệch guard/strip), label/purpose
 * và KDF+iterations thì qua cả hai. Chỉ giá trị chuỗi/mảng
 * chuỗi generic mới khóa theo ngữ cảnh này (0/false/[]/null
 * giữ nguyên); thuật toán KDF đơn độc không tham số/nhãn,
 * label chính sách, mô tả dài nhắc passphrase giữ nguyên —
 * passphrase trần không ngữ cảnh trong văn xuôi vẫn residual.
 */
const PASSPHRASE_LABEL_KEYS = new Set([
  'label', 'purpose', 'title', 'caption', 'fieldlabel',
  'displayname',
]);
const KDF_ALGO_KEYS = new Set([
  'algorithm', 'alg', 'kdf', 'kdfalgorithm', 'derivation',
  'derivationfunction', 'keyderivation',
  'keyderivationfunction', 'name',
]);
const KDF_PARAM_KEYS = new Set([
  'salt', 'iterations', 'iterationcount', 'rounds',
  'memorycost', 'timecost', 'parallelism', 'dklen',
  'keylength', 'derivedkeylength', 'cost', 'hash', 'digest',
  'prf',
]);
const KDF_ALGO_NAMES = [
  'pbkdf2', 'scrypt', 'argon2', 'bcrypt', 'hkdf', 'yescrypt',
  'balloon',
];

function passphraseLabelMarker(keyNorm: string, val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const isDescription = keyNorm === 'description';
  if (!PASSPHRASE_LABEL_KEYS.has(keyNorm) && !isDescription) {
    return false;
  }
  const words = val
    .toLowerCase()
    .split(/[^a-zà-ỹ]+/u)
    .filter(Boolean);
  // Description dài là văn mô tả nhắc passphrase, không phải
  // tên gọi của giá trị generic đi kèm.
  if (isDescription && words.length > 4) return false;
  if (
    words.some((word) =>
      [
        'policy', 'length', 'required', 'enabled', 'hint',
        'placeholder', 'example', 'format', 'strength',
        'status', 'management',
      ].includes(word),
    )
  ) {
    return false;
  }
  const norm = normalizeSecretKey(val);
  return norm.includes('passphrase');
}

/**
 * mrqc r77 s4: hình vật liệu passphrase (residual vòng 76) —
 * ngữ cảnh yếu (extraWord trần, thuật toán KDF đơn độc không
 * tham số, cờ passphrase* không KDF, mô tả dài nhắc
 * passphrase, văn xuôi không dấu phân cách) chỉ fail-closed
 * khi giá trị đúng hình passphrase: cụm >=4 từ thường không
 * từ chức năng/mô tả/chính sách, nhóm >=3 đoạn nối
 * gạch/underscore/chấm có >=2 đoạn chữ, hoặc token trộn
 * hoa-thường-số dài. Mô tả tiếng Việt/tiếng Anh có từ chức
 * năng, slug thuật toán, GUID/CCCD, extraWord một từ ngắn
 * giữ nguyên; passphrase chứa từ chức năng/viết hoa đầu từ/
 * có dấu vẫn residual.
 */
const PASSPHRASE_MATERIAL_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'should',
  'must', 'will', 'would', 'can', 'not', 'are', 'was', 'were',
  'has', 'have', 'been', 'into', 'your', 'you', 'our', 'their',
  'policy', 'length', 'required', 'minimum', 'maximum',
  'characters', 'character', 'algorithm', 'derivation',
  'function', 'output', 'value', 'password', 'passphrase',
  'secret', 'user', 'users', 'example', 'sample', 'placeholder',
  'redacted', 'null', 'undefined', 'status', 'enabled',
  'disabled', 'count', 'shown', 'form', 'field', 'label',
  'pbkdf2', 'scrypt', 'argon2', 'bcrypt', 'hkdf', 'sha256',
  'sha512', 'sau', 'vao', 'trong', 'khong', 'duoc', 'truoc',
]);

function passphraseMaterialValue(val: unknown): boolean {
  let text: string;
  if (Array.isArray(val)) {
    if (!val.every((item) => typeof item === 'string')) return false;
    text = val.join(' ');
  } else if (typeof val === 'string') {
    text = val;
  } else {
    return false;
  }
  text = text.trim().replace(/^["']|["']$/g, '');
  if (text.length < 12 || text.length > 1024) return false;
  // GUID là định danh lành tính dù hình đoạn nối giống vật liệu.
  if (
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
      text,
    )
  ) {
    return false;
  }
  if (/\s/.test(text)) {
    const words = text.split(/\s+/);
    const alpha = words.filter((word) => /^[a-z]{3,12}$/.test(word));
    if (
      words.length < 4 ||
      words.length > 13 ||
      alpha.length < 4 ||
      text.length < 19
    ) {
      return false;
    }
    const last = words[words.length - 1];
    return (
      (alpha.length === words.length || /^[0-9]{2,6}$/.test(last)) &&
      !alpha.some((word) => PASSPHRASE_MATERIAL_STOPWORDS.has(word)) &&
      new Set(alpha).size >= 3
    );
  }
  if (/^[A-Za-z0-9]+(?:[-_.][A-Za-z0-9]+){2,}$/.test(text)) {
    if (text.length < 16) return false;
    const segments = text.split(/[-_.]/);
    const alphaSegments = segments.filter((segment) =>
      /^[A-Za-z]{3,}$/.test(segment),
    );
    return (
      alphaSegments.length >= 2 &&
      !segments.some((segment) =>
        PASSPHRASE_MATERIAL_STOPWORDS.has(segment.toLowerCase()),
      ) &&
      new Set(segments.map((segment) => segment.toLowerCase())).size >= 3
    );
  }
  return (
    text.length >= 12 &&
    /[0-9]/.test(text) &&
    /[a-z]/.test(text) &&
    (/[A-Z]/.test(text) || /[^A-Za-z0-9]/.test(text)) &&
    !PASSPHRASE_MATERIAL_STOPWORDS.has(text.toLowerCase())
  );
}

/** Alias BIP39 extraWord (metadata extraWordLength... loại trừ). */
function extraWordKey(key: string): boolean {
  const norm = normalizeSecretKey(key);
  return (
    norm.includes('extraword') &&
    !/extraword(?:length|count|policy|enabled|required|type|format|hint|status|name|label|placeholder)$/.test(
      norm,
    )
  );
}

function descriptorMarkerTruthy(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value !== 'string') return false;
  const norm = normalizeSecretKey(value);
  return (
    norm === 'true' || norm === 'yes' || norm === 'y' ||
    norm === '1' || DESCRIPTOR_TYPE_VALUES.has(norm)
  );
}

function descriptorTypeMarker(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(descriptorTypeMarker);
  if (typeof value !== 'string') return false;
  return DESCRIPTOR_TYPE_VALUES.has(normalizeSecretKey(value));
}

/** Họ marker đã chứng minh: cờ boolean/type nhạy cảm/nhãn/KDF. */
function descriptorKinds(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): Set<'bool' | 'type' | 'label' | 'kdf'> {
  const kinds = new Set<'bool' | 'type' | 'label' | 'kdf'>();
  const markers: Array<{ keyNorm: string; valueNorm: string }> = [];
  const presentValues: Array<{ keyNorm: string; value: unknown }> = [];
  // mrqc r76 s4: ngữ cảnh passphrase khóa chặt (xem
  // PASSPHRASE_LABEL_KEYS) — chỉ giá trị chuỗi/mảng chuỗi
  // generic mới bị khóa, 0/false/[] giữ nguyên.
  let stringValue = false;
  let labelMarker = false;
  let kdfAlgo = false;
  let passphraseNamed = false;
  // mrqc r77 s4: ngữ cảnh yếu + hình vật liệu passphrase
  // (extraWord trần, KDF đơn độc, cờ passphrase* không KDF,
  // nhãn/mô tả dài nhắc passphrase kèm giá trị vật liệu).
  let materialValue = false;
  let extraWordMaterial = false;
  let contextMention = false;
  const kdfParams = new Set<string>();
  const shortParams = new Set<string>();
  for (const [key, val] of entries) {
    const norm = normalizeSecretKey(key);
    if (DESCRIPTOR_BOOL_MARKER_KEYS.has(norm) && descriptorMarkerTruthy(val)) {
      kinds.add('bool');
      markers.push({ keyNorm: norm, valueNorm: '' });
    } else if (DESCRIPTOR_TYPE_KEYS.has(norm) && descriptorTypeMarker(val)) {
      kinds.add('type');
      markers.push({
        keyNorm: norm,
        valueNorm: typeof val === 'string' ? normalizeSecretKey(val) : '',
      });
    }
    if (
      DESCRIPTOR_VALUE_KEYS.has(norm) &&
      val !== null &&
      val !== undefined &&
      !isAltNullish(val)
    ) {
      presentValues.push({ keyNorm: norm, value: val });
      if (
        (typeof val === 'string' && val.trim() !== '') ||
        (Array.isArray(val) &&
          val.some((item) => typeof item === 'string' && item.trim() !== ''))
      ) {
        stringValue = true;
      }
      if (passphraseMaterialValue(val)) materialValue = true;
    }
    if (extraWordKey(key) && passphraseMaterialValue(val)) {
      extraWordMaterial = true;
      presentValues.push({ keyNorm: norm, value: val });
      stringValue = true;
    }
    if (
      (PASSPHRASE_LABEL_KEYS.has(norm) || norm === 'description') &&
      typeof val === 'string' &&
      (normalizeSecretKey(val).includes('passphrase') ||
        normalizeSecretKey(val).includes('cumtubimat'))
    ) {
      contextMention = true;
    }
    if (passphraseLabelMarker(norm, val)) labelMarker = true;
    if (
      KDF_ALGO_KEYS.has(norm) &&
      typeof val === 'string' &&
      KDF_ALGO_NAMES.some((name) =>
        normalizeSecretKey(val).includes(name),
      )
    ) {
      kdfAlgo = true;
    }
    if (
      KDF_PARAM_KEYS.has(norm) &&
      val !== null &&
      val !== undefined &&
      !isAltNullish(val)
    ) {
      kdfParams.add(norm);
    }
    if (
      ['n', 'r', 'p', 'm', 't'].includes(norm) &&
      val !== null &&
      val !== undefined &&
      !isAltNullish(val)
    ) {
      shortParams.add(norm);
    }
    if (norm.includes('passphrase')) passphraseNamed = true;
  }
  if (presentValues.length === 0) return new Set();
  if (stringValue) {
    if (labelMarker) kinds.add('label');
    if (
      (kdfAlgo && (kdfParams.size > 0 || shortParams.size > 0)) ||
      (kdfParams.has('salt') && kdfParams.size > 1) ||
      (passphraseNamed && (kdfAlgo || kdfParams.size > 0))
    ) {
      kinds.add('kdf');
    }
    // mrqc r77 s4: ngữ cảnh yếu chỉ khóa khi giá trị đúng
    // hình vật liệu passphrase (mô tả/chính sách giữ nguyên).
    if (extraWordMaterial) kinds.add('label');
    if (materialValue && (contextMention || kdfAlgo || passphraseNamed)) {
      kinds.add(contextMention ? 'label' : 'kdf');
    }
  }
  // Kubernetes Secret {kind:'Secret', data:{...}} là họ vòng 30:
  // descriptor không nuốt nguyên khối data, k8s strip từng khóa.
  if (
    markers.length > 0 &&
    markers.every(
      (marker) => marker.keyNorm === 'kind' && marker.valueNorm === 'secret',
    ) &&
    presentValues.every(
      (present) =>
        present.keyNorm === 'data' &&
        present.value !== null &&
        typeof present.value === 'object',
    )
  ) {
    return new Set();
  }
  return kinds;
}

function descriptorSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  return descriptorKinds(entries, isAltNullish).size > 0;
}

function descriptorGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const group of groups) {
    if (descriptorSecret(group, isAltNullish)) return true;
  }
  return false;
}

function descriptorValueKey(key: string): boolean {
  return DESCRIPTOR_VALUE_KEYS.has(normalizeSecretKey(key));
}

/** Null đúng giá trị generic của bản đã strip khi descriptor có bí mật. */
function applyDescriptorStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (isPlainObject(out) && descriptorSecret(entries)) {
    for (const key of Object.keys(out)) {
      // mrqc r77 s4: extraWord vật liệu cũng null như value.
      if (descriptorValueKey(key) || extraWordKey(key)) out[key] = null;
    }
  }
  return out;
}

/**
 * Khóa trùng che marker trên văn bản gốc (sensitive:true bị
 * sensitive:false che, type password bị type text che): bản parse
 * không còn marker nên null giá trị generic ở mọi object có hình
 * dạng descriptor cùng họ đã chứng minh (khóa cờ boolean / khóa
 * type kèm khóa giá trị generic); object anh em họ khác giữ nguyên.
 */
function applyDescriptorStripDeep(
  out: unknown,
  pairs: readonly { key: string; value: unknown; oid?: number }[],
): unknown {
  const kinds = new Set<'bool' | 'type' | 'label' | 'kdf'>();
  for (const group of jwkPairGroups(pairs)) {
    descriptorKinds(group).forEach((kind) => kinds.add(kind));
  }
  if (kinds.size === 0) return out;
  const seen = new Set<object>();
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!isPlainObject(value)) return;
    const norms = Object.keys(value).map((key) => normalizeSecretKey(key));
    const shaped =
      (kinds.has('bool') &&
        norms.some((norm) => DESCRIPTOR_BOOL_MARKER_KEYS.has(norm))) ||
      (kinds.has('type') &&
        norms.some((norm) => DESCRIPTOR_TYPE_KEYS.has(norm))) ||
      // mrqc r76 s4: khóa trùng che nhãn/thuật toán KDF trên
      // văn bản gốc — bản parse còn hình label/algorithm+
      // tham số kèm giá trị generic thì null giá trị như cũ.
      (kinds.has('label') &&
        norms.some(
          (norm) =>
            PASSPHRASE_LABEL_KEYS.has(norm) ||
            norm === 'description' ||
            // mrqc r77 s4: khóa trùng che extraWord vật liệu.
            norm.includes('extraword'),
        )) ||
      (kinds.has('kdf') &&
        norms.some(
          (norm) =>
            KDF_ALGO_KEYS.has(norm) ||
            KDF_PARAM_KEYS.has(norm) ||
            norm.includes('passphrase'),
        ));
    if (shaped) {
      for (const key of Object.keys(value)) {
        if (descriptorValueKey(key) || extraWordKey(key)) value[key] = null;
      }
    }
    Object.values(value).forEach(visit);
  };
  visit(out);
  return out;
}

/**
 * mrqc r61 s4: secret tách field/mảng mảnh (residual vòng
 * 57/60) — từng mảnh dưới khóa lành tính đánh số (note1/note2,
 * word1..word12, parts:[...], [{part,value}]) không khớp
 * scanner nào, chỉ ghép theo chỉ số mới thành bí mật nguyên
 * vẹn; mảnh share/shard/fragment/piece (Shamir/secret-sharing)
 * là vật liệu bí mật dù bản ghép không thuộc định dạng hãng
 * nào. Hai chứng minh chặt, tránh khóa nhầm dữ liệu lành
 * tính: (1) bản ghép mảnh anh em/mảng (kể cả rot13/đảo ngược
 * mảnh) khớp detector bí mật trần nghiêm ngặt sẵn có
 * (checksum/định dạng từng hãng), (2) >=2 mảnh share/shard/
 * fragment/piece — hoặc part/chunk/segment kèm scheme
 * shamir/secret-sharing khai tường minh — đều là vật liệu mã
 * hóa đủ dài, không placeholder. Địa chỉ/bodyPart part1/
 * part2, chunk dữ liệu tệp, hash1/hash2 ghép hex 64 (mơ hồ
 * hash/khóa hex, residual vòng 60), share đơn/null/
 * placeholder/ngắn, CCCD/GUID tách field giữ nguyên.
 */
const SPLIT_SHARE_BASES = ['share', 'shard', 'fragment', 'piece'] as const;
const SPLIT_PART_BASES = ['part', 'chunk', 'segment', 'phan', 'manh'] as const;
const SPLIT_ARRAY_SHARE_KEYS = new Set([
  'share', 'shares', 'shard', 'shards', 'fragment', 'fragments',
  'piece', 'pieces',
]);
const SPLIT_ARRAY_PART_KEYS = new Set([
  'part', 'parts', 'chunk', 'chunks', 'segment', 'segments',
]);
/** Tên mảnh probe trực tiếp khi ownKeys giấu một mảnh (r61). */
const SPLIT_PROBE_KEYS: readonly string[] = [
  ...['share', 'shard', 'fragment', 'piece', 'part', 'chunk', 'segment',
    'note', 'data', 'field', 'value', 'item'].flatMap((base) =>
    [1, 2, 3, 4].map((index) => `${base}${index}`),
  ),
  ...Array.from({ length: 33 }, (_, index) => `word${index + 1}`),
  'shares', 'shards', 'fragments', 'pieces', 'parts', 'chunks',
  'segments', 'scheme', 'algorithm',
];

interface SplitCandidate {
  group: string;
  index: number;
  value: string;
  share: boolean;
  part: boolean;
  key?: string;
  arrayIndex?: number;
  span?: { start: number; end: number };
}

interface SplitKeyInfo {
  group: string;
  index: number;
  share: boolean;
  part: boolean;
}

/** Khóa mảnh: tiền tố chung + chỉ số số/chữ cái (note1, pieceA, 0/1, a/b). */
function splitKeyInfo(key: string): SplitKeyInfo | null {
  const norm = normalizeSecretKey(key);
  const baseFlags = (prefix: string): { share: boolean; part: boolean } => ({
    share: SPLIT_SHARE_BASES.some((base) => prefix.endsWith(base)),
    part: SPLIT_PART_BASES.some((base) => prefix.endsWith(base)),
  });
  const numeric = /^([a-z]*)(\d{1,3})$/.exec(norm);
  if (numeric) {
    const index = Number(numeric[2]);
    if (index > 64) return null;
    return { group: numeric[1], index, ...baseFlags(numeric[1]) };
  }
  const letter = /^([a-z]+)([a-p])$/.exec(norm);
  if (letter && letter[1].length >= 2) {
    const flags = baseFlags(letter[1]);
    // Hậu tố chữ cái chỉ xét khi tiền tố là gốc mảnh hoặc đủ dài
    // để là tên field đánh chữ (noteA/noteB), tránh nhóm khóa
    // nghiệp vụ ngắn trùng tiền tố tình cờ.
    if (flags.share || flags.part || letter[1].length >= 3) {
      return {
        group: letter[1],
        index: letter[2].charCodeAt(0) - 97,
        ...flags,
      };
    }
  }
  if (/^[a-p]$/.test(norm)) {
    return {
      group: '',
      index: norm.charCodeAt(0) - 97,
      share: false,
      part: false,
    };
  }
  return null;
}

/**
 * Khóa hiện đủ dấu hiệu mảnh để probe mảnh giấu: gốc share/
 * part, hậu tố số, hoặc khóa mảng mảnh. Hậu tố chữ cái generic
 * (meta/data/value) không probe để không đọc thừa trap đếm lần
 * đọc và không tốn chi phí trên mọi object nghiệp vụ.
 */
function splitProbeVisibleKey(key: string): boolean {
  const norm = normalizeSecretKey(key);
  if (SPLIT_ARRAY_SHARE_KEYS.has(norm) || SPLIT_ARRAY_PART_KEYS.has(norm)) {
    return true;
  }
  const info = splitKeyInfo(key);
  return info !== null && (info.share || info.part || /\d$/.test(norm));
}

/** Vật liệu mã hóa của một mảnh chia sẻ: đủ dài, không placeholder/lặp. */
function splitMaterial(value: string): boolean {
  const text = value.trim();
  if (text.length < 8 || text.length > 1024) return false;
  if (!/^[A-Za-z0-9+/=_-]+$/.test(text)) return false;
  // Cần chữ kèm số/hoa/ký hiệu: số trần (CCCD/điện thoại) và
  // từ thường một lớp ký tự không phải vật liệu chia sẻ.
  if (!/[A-Za-z]/.test(text)) return false;
  if (!/[0-9A-Z+/=_-]/.test(text)) return false;
  const lower = text.toLowerCase();
  if (
    lower.includes('example') ||
    lower.includes('placeholder') ||
    lower.includes('changeme')
  ) {
    return false;
  }
  if (/^(.{1,8})\1+$/.test(text)) return false;
  return new Set(text).size >= 6;
}

/** Bản ghép mảnh có là bí mật trần định dạng chặt đã biết không. */
function splitJoinedSecret(joined: string): boolean {
  if (joined.length < 12) return false;
  if (joined.length > 4096) {
    // mrqc r73 s4: mdsk/mdesk Tezos dài 5298/5332 ký tự vượt
    // trần ghép chung — chỉ xét đúng họ Tezos ở độ dài này.
    return joined.length <= 5332 && tezosSecretSpans(joined).length > 0;
  }
  const candidates = new Set([
    joined,
    rot13Text(joined),
    [...joined].reverse().join(''),
  ]);
  for (const candidate of candidates) {
    if (
      vendorTokenSpans(candidate).length > 0 ||
      stellarSecretSpans(candidate).length > 0 ||
      bech32SecretSpans(candidate).length > 0 ||
      aptosPrivateKeySpans(candidate).length > 0 ||
      nearSecretSpans(candidate).length > 0 ||
      tailscaleSecretSpans(candidate).length > 0 ||
      airtableSecretSpans(candidate).length > 0 ||
      onePasswordServiceTokenSpans(candidate).length > 0 ||
      dopplerSecretSpans(candidate).length > 0 ||
      pulumiSecretSpans(candidate).length > 0 ||
      supabaseSecretSpans(candidate).length > 0 ||
      fernetKeySecretSpans(candidate).length > 0 ||
      pasetoSecretSpans(candidate).length > 0 ||
      bip39MnemonicSecretSpans(candidate).length > 0 ||
      slip39ShareSecretSpans(candidate).length > 0 ||
      electrumMnemonicSecretSpans(candidate).length > 0 ||
      polyseedMnemonicSecretSpans(candidate).length > 0 ||
      moneroLegacyMnemonicSecretSpans(candidate).length > 0 ||
      algorandMnemonicSecretSpans(candidate).length > 0 ||
      tonMnemonicSecretSpans(candidate).length > 0 ||
      numberedMnemonicSecretSpans(candidate).length > 0 ||
      ibanSecretSpans(candidate).length > 0 ||
      paymentCardSecretSpans(candidate).length > 0 ||
      recoveryKeySecretSpans(candidate).length > 0 ||
      cryptoWalletSecretSpans(candidate).length > 0 ||
      xrplSeedSecretSpans(candidate).length > 0 ||
      tezosSecretSpans(candidate).length > 0 ||
      passwordHashSecretSpans(candidate).length > 0 ||
      wifiQrSecretSpans(candidate).length > 0 ||
      otpAuthSecretSpans(candidate).length > 0 ||
      jwtAndPemSpans(candidate).length > 0
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Mảnh đã chứng minh thuộc secret tách: xét từng nhóm theo
 * chỉ số, mỗi chỉ số có thể có nhiều ứng viên (khóa trùng che
 * mảnh thật bằng giá trị lành tính phía sau).
 */
function analyzeSplitCandidates(
  candidates: readonly SplitCandidate[],
  scheme: boolean,
): Set<SplitCandidate> {
  const proven = new Set<SplitCandidate>();
  const byGroup = new Map<string, SplitCandidate[]>();
  for (const candidate of candidates) {
    const group = byGroup.get(candidate.group);
    if (group) group.push(candidate);
    else byGroup.set(candidate.group, [candidate]);
  }
  for (const group of byGroup.values()) {
    const byIndex = new Map<number, SplitCandidate[]>();
    for (const candidate of group) {
      const list = byIndex.get(candidate.index);
      if (list) {
        if (!list.some((item) => item.value === candidate.value)) {
          list.push(candidate);
        }
      } else {
        byIndex.set(candidate.index, [candidate]);
      }
    }
    const indices = [...byIndex.keys()].sort((a, b) => a - b);
    if (indices.length < 2) continue;
    // Chứng minh generic: mảnh chia sẻ vật liệu mã hóa.
    const materialByIndex = indices
      .map((index) =>
        (byIndex.get(index) ?? []).filter(
          (candidate) =>
            (candidate.share || (candidate.part && scheme)) &&
            splitMaterial(candidate.value),
        ),
      )
      .filter((list) => list.length > 0);
    if (
      materialByIndex.length >= 2 &&
      materialByIndex.reduce(
        (sum, list) =>
          sum + Math.max(...list.map((candidate) => candidate.value.trim().length)),
        0,
      ) >= 32
    ) {
      materialByIndex.flat().forEach((candidate) => proven.add(candidate));
      continue;
    }
    // Chứng minh ghép: mọi khoảng chỉ số liên tiếp, chọn một
    // ứng viên mỗi chỉ số (trần tổ hợp tránh bùng nổ khóa trùng).
    // mrqc r63 s4: trần 40 chỉ số để share SLIP-0039 33 từ
    // tách field còn ghép chứng minh được.
    if (indices.length > 40) continue;
    let attempts = 0;
    for (let from = 0; from < indices.length && attempts <= 512; from += 1) {
      for (let to = from + 1; to < indices.length && attempts <= 512; to += 1) {
        const range = indices.slice(from, to + 1);
        const choices = range.map((index) => byIndex.get(index) ?? []);
        const combo: SplitCandidate[] = [];
        const visit = (position: number): boolean => {
          if (attempts > 512) return false;
          if (position === choices.length) {
            attempts += 1;
            const values = combo.map((candidate) => candidate.value.trim());
            return (
              splitJoinedSecret(values.join('')) ||
              splitJoinedSecret(values.join(' '))
            );
          }
          for (const candidate of choices[position]) {
            combo.push(candidate);
            if (visit(position + 1)) return true;
            combo.pop();
          }
          return false;
        };
        if (visit(0)) {
          combo.forEach((candidate) => proven.add(candidate));
        }
      }
    }
  }
  return proven;
}

function splitSchemeDeclared(
  entries: readonly (readonly [string, unknown])[],
): boolean {
  return entries.some(([key, val]) => {
    const norm = normalizeSecretKey(key);
    if (
      !['scheme', 'algorithm', 'alg', 'type', 'kind', 'method', 'mode'].includes(
        norm,
      ) ||
      typeof val !== 'string'
    ) {
      return false;
    }
    const value = normalizeSecretKey(val);
    return (
      value.includes('shamir') ||
      value.includes('secretshar') ||
      value.includes('slip39') ||
      value === 'sss'
    );
  });
}

/**
 * Khóa mảnh đã chứng minh trong một object (strip gỡ đúng các
 * khóa này). `includeArrayParents`: khóa mảng tên generic
 * (items/entries) cũng tính — chỉ dùng cho cặp lỏng/trùng
 * khóa, nơi mảng mảnh thật bị mảng lành tính phía sau che;
 * object thường để strip mảng null đúng phần tử.
 */
function splitSecretKeys(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
  includeArrayParents = false,
): Set<string> {
  const candidates: SplitCandidate[] = [];
  for (const [key, val] of entries) {
    if (typeof val === 'string') {
      if (isAltNullish(val) || val.trim().length < 3) continue;
      const info = splitKeyInfo(key);
      if (info) candidates.push({ ...info, value: val, key });
      continue;
    }
    let isArray = false;
    try {
      isArray = Array.isArray(val);
    } catch {
      // Proxy revoked: nhánh đó fail-closed ở walk/guard riêng,
      // không ném lỗi làm null cả object cha khi strip.
      continue;
    }
    if (!isArray) continue;
    const norm = normalizeSecretKey(key);
    const share = SPLIT_ARRAY_SHARE_KEYS.has(norm);
    const part = SPLIT_ARRAY_PART_KEYS.has(norm);
    if (!share && !part && !includeArrayParents) continue;
    if (
      splitSecretArrayIndices(
        val as readonly unknown[],
        share,
        part,
        splitSchemeDeclared(entries),
      )
        .size > 0
    ) {
      candidates.push({
        group: `array:${norm}`,
        index: 0,
        value: '',
        share,
        part,
        key,
      });
      candidates.push({
        group: `array:${norm}`,
        index: 1,
        value: '',
        share,
        part,
        key,
      });
    }
  }
  const proven = analyzeSplitCandidates(
    candidates.filter((candidate) => candidate.value !== ''),
    splitSchemeDeclared(entries),
  );
  const keys = new Set<string>();
  proven.forEach((candidate) => {
    if (candidate.key) keys.add(candidate.key);
  });
  // Khóa mảng đã chứng minh ở bước trên (ứng viên rỗng đánh dấu).
  for (const candidate of candidates) {
    if (candidate.value === '' && candidate.key) keys.add(candidate.key);
  }
  return keys;
}

function splitSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  return splitSecretKeys(entries, isAltNullish).size > 0;
}

function splitGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const group of groups) {
    if (splitSecretKeys(group, isAltNullish, true).size > 0) return true;
  }
  return false;
}

/** Gỡ khóa mảnh cấp trên cùng của bản đã strip (mảnh thêm muộn). */
function applySplitStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (isPlainObject(out)) {
    for (const key of splitSecretKeys(entries)) delete out[key];
  }
  return out;
}

/**
 * Khóa trùng che mảnh trên văn bản gốc: bản parse không còn
 * thấy đủ mảnh nên gỡ sâu mọi khóa đã chứng minh trong bản đã
 * strip — chỉ khi văn bản gốc chứng minh có secret tách.
 */
function applySplitStripDeep(
  out: unknown,
  pairs: readonly { key: string; value: unknown; oid?: number }[],
): unknown {
  const keys = new Set<string>();
  for (const group of jwkPairGroups(pairs)) {
    splitSecretKeys(group, () => false, true).forEach((key) => keys.add(key));
  }
  if (keys.size === 0) return out;
  const seen = new Set<object>();
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!isPlainObject(value)) return;
    for (const key of Object.keys(value)) {
      if (keys.has(key)) delete value[key];
      else visit(value[key]);
    }
  };
  visit(out);
  return out;
}

/**
 * Chỉ số phần tử mảng là mảnh secret tách: mảng chuỗi ghép
 * thành bí mật chặt, mảng object {part/share/index, value},
 * hoặc mảng share/shard/fragment/piece vật liệu generic khi
 * khóa cha khai đúng tên chia sẻ.
 */
function splitSecretArrayIndices(
  value: readonly unknown[],
  parentShare = false,
  parentPart = false,
  scheme = false,
): Set<number> {
  const candidates: SplitCandidate[] = [];
  value.forEach((item, arrayIndex) => {
    if (typeof item === 'string') {
      if (item.trim().length >= 3) {
        candidates.push({
          group: 'array',
          index: arrayIndex,
          value: item,
          share: parentShare,
          part: parentPart,
          arrayIndex,
        });
      }
      return;
    }
    let itemEntries: Array<[string, unknown]>;
    try {
      if (!isPlainObject(item)) return;
      itemEntries = Object.entries(item);
    } catch {
      // Proxy revoked/trap ném lỗi: walk null đúng phần tử đó.
      return;
    }
    let order: number | null = null;
    let share = parentShare;
    let part = parentPart;
    let text: string | null = null;
    for (const [key, val] of itemEntries) {
      const norm = normalizeSecretKey(key);
      const isShareKey = (SPLIT_SHARE_BASES as readonly string[]).includes(norm);
      const isPartKey = (SPLIT_PART_BASES as readonly string[]).includes(norm);
      if (
        isShareKey ||
        isPartKey ||
        ['index', 'idx', 'order', 'seq', 'sequence'].includes(norm)
      ) {
        const parsed =
          typeof val === 'number'
            ? val
            : typeof val === 'string' && /^\d{1,3}$/.test(val.trim())
              ? Number(val.trim())
              : null;
        if (parsed !== null && Number.isInteger(parsed) && parsed >= 0 && parsed <= 64) {
          order = parsed;
          share = share || isShareKey;
          part = part || isPartKey;
        }
      }
      if (
        ['value', 'content', 'data', 'text', 'val'].includes(norm) &&
        typeof val === 'string' &&
        val.trim().length >= 3
      ) {
        text = val;
      }
    }
    if (order !== null && text !== null) {
      candidates.push({
        group: 'array-object',
        index: order,
        value: text,
        share,
        part,
        arrayIndex,
      });
    }
  });
  if (candidates.length < 2 || candidates.length > 48) return new Set();
  const proven = analyzeSplitCandidates(candidates, scheme);
  const indices = new Set<number>();
  proven.forEach((candidate) => {
    if (candidate.arrayIndex !== undefined) indices.add(candidate.arrayIndex);
  });
  return indices;
}

/**
 * Mảnh tách trong container văn bản (YAML/query/form/XML/JSON
 * văn bản): cặp khóa đánh số = giá trị và phần tử XML đánh số,
 * xét cùng hai chứng minh như object; span đúng giá trị mảnh.
 */
function splitFieldTextSpans(text: string): StructuredSecretSpan[] {
  if (
    !/[A-Za-z][A-Za-z0-9_-]{1,47}["']?\s*(?:=|:|=>)/.test(text) &&
    !/<[A-Za-z][\w-]*\d{1,3}>/.test(text)
  ) {
    return [];
  }
  const candidates: SplitCandidate[] = [];
  const pairPattern =
    /(?:^|[^A-Za-z0-9_-])([A-Za-z][A-Za-z0-9_-]{0,47})["']?\s*(?:=>|=|:)\s*(["']?)([A-Za-z0-9+/=_-]{3,1024}(?: [A-Za-z]{3,8}(?![0-9:])){0,23})\2/g;
  let match: RegExpExecArray | null;
  while ((match = pairPattern.exec(text)) !== null) {
    if (candidates.length >= 256) break;
    const info = splitKeyInfo(match[1]);
    if (!info) continue;
    const start = match.index + match[0].indexOf(match[3]);
    candidates.push({
      ...info,
      value: match[3],
      span: { start, end: start + match[3].length },
    });
  }
  const xmlPattern =
    /<([A-Za-z][A-Za-z0-9_-]{0,47}?\d{1,3})>([^<]{3,1024})<\/\1>/g;
  while ((match = xmlPattern.exec(text)) !== null) {
    if (candidates.length >= 256) break;
    const info = splitKeyInfo(match[1]);
    if (!info) continue;
    const raw = match[2];
    const value = raw.trim();
    if (value.length < 3) continue;
    const start =
      match.index + match[0].indexOf(raw) + (raw.length - raw.trimStart().length);
    candidates.push({
      ...info,
      value,
      span: { start, end: start + value.length },
    });
  }
  if (candidates.length < 2) return [];
  const scheme = /(?:shamir|secret[-_ ]?sharing|slip[-_ ]?39)/i.test(text);
  const proven = analyzeSplitCandidates(candidates, scheme);
  const spans: StructuredSecretSpan[] = [];
  proven.forEach((candidate) => {
    if (candidate.span) {
      spans.push({ ...candidate.span, replacement: 'null' });
    }
  });
  return spans;
}

/**
 * mrqc r62 s4: seed/khóa riêng hex trần có ngữ cảnh khóa
 * (residual vòng 60/61) — hex 64 trần mơ hồ SHA-256 hash nên
 * giữ nguyên, nhưng khi ngữ cảnh khai rõ là seed/khóa riêng
 * thì là vật liệu bí mật nguyên vẹn (32 byte seed ed25519/
 * secp256k1, 64 byte seed BIP39, 16 byte entropy): tên field
 * seed/walletSeed/masterSeed/signingSeed/seedHex/entropy/
 * privkey/xpriv/priv/hạt giống chứa hex 32/64/128 (kể cả 0x,
 * nhóm khoảng trắng/gạch, mảng byte), hoặc field anh em khai
 * curve/algorithm/type/format khóa riêng (secp256k1/ed25519/
 * x25519/private-key...) kèm hex 64/128 dưới khóa generic
 * từng qua guard/strip/schema nguyên vẹn. Hex trần không ngữ
 * cảnh, hash/sha256/checksum/txHash, khóa công khai/địa chỉ/
 * chữ ký kèm curve, thuật toán sha256, seed null/rỗng/văn
 * bản/ngắn/placeholder/toàn 0/lặp, metadata seedLength/
 * seedType và []/0/null/false giữ nguyên.
 */
const HEX_SEED_NAMES = new Set([
  'seed', 'seedhex', 'hexseed', 'seedvalue', 'seeddata',
  'seedbytes', 'seedraw', 'seedmaterial', 'seedkey',
  'walletseed', 'masterseed', 'signingseed', 'rootseed',
  'accountseed', 'chainseed', 'mnemonicseed', 'keyseed',
  'entropy', 'entropyhex', 'hexentropy', 'privkey', 'xpriv',
  'priv', 'privhex', 'hatgiong',
]);
const HEX_SEED_CONTEXT_KEYS = new Set([
  'curve', 'algorithm', 'alg', 'type', 'kind', 'format',
  'keytype', 'scheme',
]);
const HEX_SEED_CONTEXT_VALUES = new Set([
  'ed25519', 'eddsa', 'secp256k1', 'secp256r1', 'p256',
  'p384', 'p521', 'x25519', 'x448', 'ecdsa', 'ecdh',
  'sr25519', 'schnorr', 'privatekey', 'rawprivatekey',
  'privkey', 'seed', 'walletseed', 'rawseed', 'hexseed',
  'bip39', 'slip10',
]);
const HEX_SEED_EXCLUDED_KEYS = new Set([
  'hash', 'sha256', 'sha512', 'checksum', 'fingerprint',
  'publickey', 'pubkey', 'pub', 'x', 'y', 'address',
  'txhash', 'transactionhash', 'blockhash', 'digest',
  'signature', 'sig', 'id', 'guid', 'uuid', 'name', 'title',
  'label',
]);
/** Tên seed/ngữ cảnh/vật liệu probe khi ownKeys giấu một phía (r62). */
const HEX_SEED_PROBE_KEYS: readonly string[] = [
  'seed', 'walletSeed', 'masterSeed', 'signingSeed', 'seedHex',
  'hexSeed', 'entropy', 'privkey', 'xpriv', 'priv', 'hatGiong',
  'Seed', 'WalletSeed', 'Entropy',
];
const HEX_SEED_CONTEXT_PROBE_KEYS: readonly string[] = [
  'curve', 'algorithm', 'alg', 'type', 'kind', 'format',
  'keyType', 'scheme', 'Curve', 'Algorithm', 'Type', 'Format',
];
const HEX_SEED_MATERIAL_PROBE_KEYS: readonly string[] = [
  'data', 'note', 'value', 'material', 'raw', 'bytes', 'key',
  'Data', 'Note', 'Value', 'Material', 'Raw', 'Bytes', 'Key',
];

function hexSeedName(key: string): boolean {
  const norm = foldSecretKey(key);
  if (norm === '') return false;
  // Metadata seedLength/seedType/seedEnabled... không phải vật liệu.
  if (
    (BENIGN_NAME_SUFFIXES as readonly string[]).some(
      (suffix) => norm.length > suffix.length && norm.endsWith(suffix),
    ) &&
    !HEX_SEED_NAMES.has(norm)
  ) {
    return false;
  }
  if (HEX_SEED_NAMES.has(norm)) return true;
  if (norm.endsWith('seed')) return true;
  if (norm.startsWith('seed')) {
    return ['value', 'hex', 'data', 'bytes', 'raw', 'material', 'key']
      .includes(norm.slice(4));
  }
  return norm.endsWith('entropy');
}

/** Vật liệu hex seed: 64/128 ký tự (32 khi tên seed/entropy). */
function hexSeedMaterial(value: unknown, allowShort = false): boolean {
  const lengths = allowShort ? [32, 64, 128] : [64, 128];
  let isArray = false;
  try {
    isArray = Array.isArray(value);
  } catch {
    // Proxy revoked: nhánh đó fail-closed ở walk/guard riêng,
    // không ném lỗi làm null cả object cha khi strip.
    return false;
  }
  if (isArray) {
    const arr = value as unknown[];
    const byteLengths = allowShort ? [16, 32, 64] : [32, 64];
    if (!byteLengths.includes(arr.length)) return false;
    if (
      !arr.every(
        (item) =>
          typeof item === 'number' &&
          Number.isInteger(item) &&
          item >= 0 &&
          item <= 255,
      )
    ) {
      return false;
    }
    if (new Set(arr).size < 8) return false;
    const joined = (arr as number[]).join(',');
    return !/^(.{1,12})(,\1)+$/.test(joined);
  }
  if (typeof value !== 'string') return false;
  const text = value
    .normalize('NFKD')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .trim()
    .replace(/^["']|["']$/g, '');
  let compact: string;
  if (/^(?:0[xX])?[0-9A-Fa-f]+$/.test(text)) {
    compact = text.replace(/^0[xX]/, '');
  } else if (
    /^(?:[0-9A-Fa-f]{2,8}[ \t:_-])+[0-9A-Fa-f]{2,8}$/.test(text)
  ) {
    compact = text.replace(/[ \t:_-]/g, '');
  } else {
    return false;
  }
  if (!lengths.includes(compact.length)) return false;
  // Placeholder toàn 0/lặp ít ký tự phân biệt không phải vật liệu.
  if (new Set(compact.toLowerCase()).size < 6) return false;
  return !/^(.{1,8})\1+$/i.test(compact);
}

function hexSeedContextDeclared(
  entries: readonly (readonly [string, unknown])[],
): boolean {
  return entries.some(([key, val]) => {
    const norm = normalizeSecretKey(key);
    if (typeof val === 'string' && val.trim() !== '') {
      if (
        HEX_SEED_CONTEXT_KEYS.has(norm) &&
        HEX_SEED_CONTEXT_VALUES.has(normalizeSecretKey(val))
      ) {
        return true;
      }
      // Khóa mang tên thuật toán (ed25519: <hex>) tự khai ngữ cảnh.
      if (HEX_SEED_CONTEXT_VALUES.has(norm)) return true;
    }
    // Field định dạng khóa riêng/seed anh em khai ngữ cảnh dù
    // chính nó là metadata (privateKeyFormat/seedFormat).
    return (
      val !== null &&
      val !== undefined &&
      (norm.includes('privatekey') ||
        /^seed(?:format|type|encoding|algorithm)$/.test(norm))
    );
  });
}

/** Khóa chứa vật liệu seed hex đã chứng minh trong một object. */
function hexSeedKeys(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): Set<string> {
  const keys = new Set<string>();
  const context = hexSeedContextDeclared(entries);
  // Cặp gián tiếp {name:'seed', value:<hex>}.
  const indirectSeed = entries.some(
    ([key, val]) =>
      indirectKeyKind(key) === 'name' &&
      typeof val === 'string' &&
      hexSeedName(val.trim().split(/[/.[\]]+/).filter(Boolean).pop() ?? ''),
  );
  for (const [key, val] of entries) {
    if (val === null || val === undefined || isAltNullish(val)) continue;
    if (hexSeedName(key) && hexSeedMaterial(val, true)) {
      keys.add(key);
      continue;
    }
    if (
      indirectSeed &&
      indirectKeyKind(key) === 'value' &&
      hexSeedMaterial(val, true)
    ) {
      keys.add(key);
      continue;
    }
    if (
      context &&
      !HEX_SEED_EXCLUDED_KEYS.has(normalizeSecretKey(key)) &&
      !HEX_SEED_CONTEXT_KEYS.has(normalizeSecretKey(key)) &&
      hexSeedMaterial(val)
    ) {
      keys.add(key);
    }
  }
  return keys;
}

function hexSeedSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  return hexSeedKeys(entries, isAltNullish).size > 0;
}

function hexSeedGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const group of groups) {
    if (hexSeedKeys(group, isAltNullish).size > 0) return true;
  }
  return false;
}

/** Gỡ khóa vật liệu seed cấp trên cùng của bản đã strip. */
function applyHexSeedStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (isPlainObject(out)) {
    for (const key of hexSeedKeys(entries)) delete out[key];
  }
  return out;
}

/** Khóa trùng che seed trên văn bản gốc: gỡ sâu khóa đã chứng minh. */
function applyHexSeedStripDeep(
  out: unknown,
  pairs: readonly { key: string; value: unknown; oid?: number }[],
): unknown {
  const keys = new Set<string>();
  for (const group of jwkPairGroups(pairs)) {
    hexSeedKeys(group).forEach((key) => keys.add(key));
  }
  if (keys.size === 0) return out;
  const seen = new Set<object>();
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!isPlainObject(value)) return;
    for (const key of Object.keys(value)) {
      if (keys.has(key)) delete value[key];
      else visit(value[key]);
    }
  };
  visit(out);
  return out;
}

/**
 * Seed hex trong văn bản: nhãn seed/entropy/privkey ngay trước
 * token hex 32/64/128, hoặc khai curve/algorithm/type khóa
 * riêng trong cửa sổ quanh token hex 64/128 dưới nhãn không
 * phải hash/khóa công khai. Hex trần/hash: giữ nguyên.
 */
function hexSeedTextSpans(text: string): StructuredSecretSpan[] {
  if (!/[0-9A-Fa-f]{32}/.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const tokenPattern =
    /(?<![0-9A-Za-z])(?:0[xX])?(?:[0-9A-Fa-f]{128}|[0-9A-Fa-f]{64}|[0-9A-Fa-f]{32})(?![0-9A-Za-z])|(?<![0-9A-Za-z])(?:[0-9A-Fa-f]{8}[ -]){7}[0-9A-Fa-f]{8}(?![0-9A-Za-z])/g;
  const seedLabel =
    /(?:^|[^A-Za-z0-9_-])(?:wallet[ _-]?seed|master[ _-]?seed|signing[ _-]?seed|seed(?:[ _-]?(?:hex|value|data|bytes))?|entropy|privkey|xpriv|hạt[ _-]?giống|hat[ _-]?giong)["']?\s*(?:[:=]|=>|là|is)?\s*["']?\s*$/i;
  const xmlLabel =
    /<(?:seed|walletSeed|masterSeed|signingSeed|seedHex|entropy|privkey|xpriv)>\s*$/i;
  const contextDecl =
    /(?:curve|algorithm|alg|type|kind|format|key[ _-]?type|scheme)["']?\s*[:=]\s*["']?(?:ed25519|eddsa|secp256k1|secp256r1|p-?256|p-?384|p-?521|x25519|x448|ecdsa|ecdh|sr25519|private[ _-]?key|raw[ _-]?private[ _-]?key)\b/i;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(text)) !== null) {
    if (spans.length >= 256) break;
    const raw = match[0];
    const compact = raw.replace(/^0[xX]/, '').replace(/[ -]/g, '');
    if (!hexSeedMaterial(raw, true)) continue;
    const start = match.index;
    const before = text.slice(Math.max(0, start - 192), start);
    const after = text.slice(start + raw.length, start + raw.length + 96);
    const bySeedLabel = seedLabel.test(before) || xmlLabel.test(before);
    let byContext = false;
    if (!bySeedLabel && compact.length >= 64) {
      const label = /([A-Za-z][A-Za-z0-9_-]*)["']?\s*[:=]\s*["']?\s*$/.exec(
        before,
      );
      const labelExcluded =
        label !== null &&
        HEX_SEED_EXCLUDED_KEYS.has(normalizeSecretKey(label[1]));
      byContext =
        !labelExcluded &&
        (contextDecl.test(before) || contextDecl.test(after));
    }
    if (bySeedLabel || byContext) {
      spans.push({ start, end: start + raw.length, replacement: 'null' });
    }
  }
  return spans;
}

/**
 * mrqc r28 s4: họ JWK/JWKS/COSE_Key — thành viên khóa riêng
 * RFC 7518 là tên một ký tự (d/p/q/dp/dq/qi/k, oth, priv của
 * AKP) nên không khớp mảnh credential nào và {kty:'oct',k},
 * {kty:'RSA',n,e,d...}, JWKS {keys:[...]} qua guard/strip/
 * schema nguyên vẹn. Nhận diện theo ngữ cảnh: kty tường minh
 * (mọi giá trị chuỗi không rỗng, fail-closed cả kty lạ) hoặc
 * nhãn COSE 1=1..4 (riêng -4 EC2/OKP, -3..-9 RSA, -1
 * symmetric), hoặc hình dạng JWK mạnh khi thiếu kty (n+e+d,
 * crv+x+d, x+y+d, k+kid/alg/use, priv+pub, p+q+dp/dq/qi/n)
 * với giá trị dạng base64url đủ dài. JWK công khai (n/e/x/y/
 * kid/alg/use/key_ops/x5c) và d/p/q/k nghiệp vụ ngoài ngữ cảnh
 * (ngày/khoa/tên/email, n/e/d số liệu) giữ nguyên; thành viên
 * riêng null không chặn, 0/false/[] trong ngữ cảnh kty vẫn
 * fail-closed như khóa credential. Tên thành viên mã hóa
 * percent/entity/escape (%6b/&#100;) giải trước khi so; rot13/
 * base64 của tên một ký tự mơ hồ (x->k) không xét để không
 * chặn oan thành viên công khai.
 */
const JWK_PRIVATE_MEMBERS = new Set([
  'd', 'p', 'q', 'dp', 'dq', 'qi', 'k', 'oth', 'priv',
]);
const JWK_PUBLIC_MEMBERS = new Set([
  'n', 'e', 'x', 'y', 'pub', 'crv', 'kid', 'alg', 'use',
  'keyops', 'x5c', 'x5t', 'x5ts256', 'x5u',
]);
const JWK_ALG_VALUES = new Set([
  'hs256', 'hs384', 'hs512', 'rs256', 'rs384', 'rs512',
  'es256', 'es384', 'es512', 'es256k', 'ps256', 'ps384', 'ps512',
  'eddsa', 'ml-dsa-44', 'ml-dsa-65', 'ml-dsa-87',
]);
const COSE_PRIVATE_LABELS: Record<number, readonly string[]> = {
  1: ['-4'],
  2: ['-4'],
  3: ['-3', '-4', '-5', '-6', '-7', '-8', '-9'],
  4: ['-1'],
};

function jwkMemberName(key: string): string {
  let decoded = decodeHtmlEntities(key.trim());
  if (/%[0-9A-Fa-f]{2}/.test(decoded)) {
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // Percent không hợp lệ: xét nguyên văn.
    }
  }
  if (/\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2})/.test(decoded)) {
    decoded = decodeEscapes(decoded);
  }
  const trimmed = decoded.trim();
  // Nhãn COSE giữ dấu trừ (normalizeSecretKey bỏ '-' thành số trần).
  if (/^-?\d+$/.test(trimmed)) return trimmed;
  return normalizeSecretKey(decoded);
}

function jwkStringValue(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let decoded = decodeHtmlEntities(value.trim().replace(/^["']|["']$/g, ''));
  if (/%[0-9A-Fa-f]{2}/.test(decoded)) {
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // Percent không hợp lệ: xét nguyên văn.
    }
  }
  return decoded.trim();
}

/** Tập tên thành viên riêng trong ngữ cảnh của entries, null nếu không phải JWK. */
function jwkContextPrivateNames(
  entries: readonly (readonly [string, unknown])[],
): Set<string> | null {
  const byName = new Map<string, unknown[]>();
  for (const [key, value] of entries) {
    const name = jwkMemberName(key);
    const list = byName.get(name);
    if (list) list.push(value);
    else byName.set(name, [value]);
  }
  const privateNames = new Set<string>();
  let context = false;
  // Ngữ cảnh tường minh JWK: kty chuỗi không rỗng bất kỳ.
  for (const value of byName.get('kty') ?? []) {
    const kty = jwkStringValue(value);
    if (kty !== null && kty !== '') {
      context = true;
      JWK_PRIVATE_MEMBERS.forEach((name) => privateNames.add(name));
      for (let label = -9; label <= -1; label += 1) {
        privateNames.add(String(label));
      }
    }
  }
  // Ngữ cảnh COSE_Key: nhãn 1 (kty) = 1..4, riêng theo loại khóa.
  for (const value of byName.get('1') ?? []) {
    const kty =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^\d+$/.test(value.trim())
          ? Number(value.trim())
          : null;
    const labels = kty === null ? undefined : COSE_PRIVATE_LABELS[kty];
    if (labels) {
      context = true;
      labels.forEach((label) => privateNames.add(label));
    }
  }
  if (context) return privateNames;
  // Hình dạng mạnh khi thiếu kty: giá trị khóa dạng base64url.
  const keyLike = (name: string, minLength: number): boolean =>
    (byName.get(name) ?? []).some((value) => {
      const text = jwkStringValue(value);
      return (
        text !== null &&
        text.length >= minLength &&
        /^[A-Za-z0-9_-]+={0,2}$/.test(text)
      );
    });
  const present = (name: string): boolean =>
    (byName.get(name) ?? []).some(
      (value) => value !== null && value !== undefined,
    );
  const algKnown = (byName.get('alg') ?? []).some((value) => {
    const alg = jwkStringValue(value);
    return alg !== null && JWK_ALG_VALUES.has(alg.toLowerCase());
  });
  const add = (names: readonly string[]) => {
    context = true;
    names.forEach((name) => privateNames.add(name));
  };
  if (keyLike('n', 8) && keyLike('e', 2) && keyLike('d', 8)) {
    add(['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth']);
  }
  if (
    present('crv') &&
    keyLike('x', 8) &&
    keyLike('d', 8)
  ) {
    add(['d']);
  }
  if (keyLike('x', 8) && keyLike('y', 8) && keyLike('d', 8)) {
    add(['d']);
  }
  if (
    keyLike('k', 8) &&
    (present('kid') || algKnown || present('use') || present('keyops'))
  ) {
    add(['k']);
  }
  if (keyLike('priv', 8) && keyLike('pub', 8)) {
    add(['priv']);
  }
  if (
    keyLike('p', 8) &&
    keyLike('q', 8) &&
    (keyLike('dp', 8) || keyLike('dq', 8) || keyLike('qi', 8) ||
      keyLike('n', 8))
  ) {
    add(['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth']);
  }
  if (
    (byName.get('oth') ?? []).some(
      (value) => value !== null && typeof value === 'object',
    ) &&
    (keyLike('n', 8) || keyLike('e', 2))
  ) {
    add(['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth']);
  }
  if (keyLike('d', 8) && present('kid') && algKnown) {
    add(['d']);
  }
  return context ? privateNames : null;
}

function jwkPrivateSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  const privateNames = jwkContextPrivateNames(entries);
  if (privateNames === null) return false;
  return entries.some(
    ([key, value]) =>
      privateNames.has(jwkMemberName(key)) &&
      value !== null &&
      value !== undefined &&
      !isAltNullish(value),
  );
}

/** Cặp key/value có nhóm object (JSON trùng khóa): xét từng object riêng. */
function jwkGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const group of groups) {
    if (jwkPrivateSecret(group, isAltNullish)) return true;
  }
  return false;
}

function jwkPairGroups(
  pairs: readonly { key: string; value: unknown; oid?: number }[],
): Array<Array<[string, unknown]>> {
  const groups = new Map<number, Array<[string, unknown]>>();
  for (const pair of pairs) {
    const oid = pair.oid ?? 0;
    const group = groups.get(oid);
    if (group) group.push([pair.key, pair.value]);
    else groups.set(oid, [[pair.key, pair.value]]);
  }
  return [...groups.values()];
}

/** Khóa gốc là thành viên riêng trong ngữ cảnh (strip gỡ kể cả null). */
function jwkPrivateKeys(
  entries: readonly (readonly [string, unknown])[],
): Set<string> {
  const privateNames = jwkContextPrivateNames(entries);
  const keys = new Set<string>();
  if (privateNames === null) return keys;
  for (const [key] of entries) {
    if (privateNames.has(jwkMemberName(key))) keys.add(key);
  }
  return keys;
}

/** Gỡ thành viên riêng cấp trên cùng của bản đã strip (kty thêm muộn). */
function applyJwkStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (isPlainObject(out)) {
    for (const key of jwkPrivateKeys(entries)) delete out[key];
  }
  return out;
}

/**
 * Khóa trùng che ngữ cảnh trên văn bản gốc (kty bị null sau che,
 * d bí mật bị null sau che): bản parse/strip theo object không
 * còn thấy ngữ cảnh nên gỡ sâu mọi tên thành viên riêng trong
 * bản đã strip — chỉ khi văn bản gốc chứng minh có JWK riêng,
 * payload lành tính không bị đụng.
 */
function applyJwkStripDeep(
  out: unknown,
  pairs: readonly { key: string; value: unknown; oid?: number }[],
): unknown {
  if (!jwkGroupedSecret(jwkPairGroups(pairs))) return out;
  const seen = new Set<object>();
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!isPlainObject(value)) return;
    for (const key of Object.keys(value)) {
      const name = jwkMemberName(key);
      if (
        JWK_PRIVATE_MEMBERS.has(name) ||
        /^-[1-9]$/.test(name)
      ) {
        delete value[key];
      } else {
        visit(value[key]);
      }
    }
  };
  visit(out);
  return out;
}

const credentialKeyCache = new Map<string, boolean>();

function isCredentialKey(key: string): boolean {
  const cached = credentialKeyCache.get(key);
  if (cached !== undefined) return cached;
  const norm = foldSecretKey(key);
  const result =
    SECRET_KEY_PARTS.some((p) => norm.includes(p)) ||
    isExactCredentialName(key) ||
    // mrqc r27 s4: cụm credential phi-Anh (密码/令牌/maXacThuc...),
    // kể cả khi chính tên khóa bị mã hóa (base64 của 密码).
    hasNonEnglishCredentialTerm(key) ||
    decodedKeyVariants(key).some((variant) => {
      const folded = foldSecretKey(variant);
      return (
        SECRET_KEY_PARTS.some((p) => folded.includes(p)) ||
        isExactCredentialName(variant) ||
        hasNonEnglishCredentialTerm(variant)
      );
    });
  if (credentialKeyCache.size >= 10_000) credentialKeyCache.clear();
  credentialKeyCache.set(key, result);
  return result;
}

/**
 * mrqc r29 s4: bảng cột–hàng dạng object (residual vòng 28) —
 * tên credential nằm ở mảng tiêu đề (headers/columns/fields/
 * schema.fields/DataTable Columns) và bí mật ở ô hàng theo chỉ
 * số (rows/data/values/records), hoặc hàng tiêu đề đầu tiên của
 * Sheets values/data, hoặc cặp song song keys/values, nên không
 * khóa object nào mang tên credential và cả guard/strip/schema
 * từng cho qua nguyên vẹn. Nhận diện theo bố cục: chỉ số cột
 * credential ánh xạ sang ô hàng, ô non-null (kể cả 0/false/[]
 * như khóa credential) fail-closed, ô null giữ nguyên. Cột
 * metadata pinLength/tokenLength (hậu tố lành tính như bảng văn
 * bản vòng 25), bảng xm/px, GUID/số liệu và object anh em
 * headers/rows tách rời giữ nguyên, không ghép bố cục oan.
 */
const COLUMNAR_HEADER_KEYS = new Set([
  'headers', 'header', 'columns', 'columnnames', 'fields',
  'fieldnames', 'columndefs', 'columndefinitions',
]);
const COLUMNAR_ROW_KEYS = new Set([
  'rows', 'data', 'values', 'records',
  // mrqc r29 s4: plist typed song song {key:[...], string:[...]}.
  'string', 'strings', 'integer', 'real', 'bool', 'boolean',
  'array', 'dict',
]);
const COLUMNAR_PARALLEL_NAME_KEYS = new Set([
  'keys', 'names', 'key', 'name',
]);

type ColumnarKeyKind = 'header' | 'row' | 'parallel' | 'schema' | null;
const columnarKeyKindCache = new Map<string, ColumnarKeyKind>();

function columnarKeyKind(key: string): ColumnarKeyKind {
  const cached = columnarKeyKindCache.get(key);
  if (cached !== undefined) return cached;
  const norm = normalizeSecretKey(key);
  const result: ColumnarKeyKind = COLUMNAR_HEADER_KEYS.has(norm)
    ? 'header'
    : COLUMNAR_ROW_KEYS.has(norm)
      ? 'row'
      : COLUMNAR_PARALLEL_NAME_KEYS.has(norm)
        ? 'parallel'
        : norm === 'schema'
          ? 'schema'
          : null;
  if (columnarKeyKindCache.size >= 10_000) columnarKeyKindCache.clear();
  columnarKeyKindCache.set(key, result);
  return result;
}

/** Tên cột credential, trừ metadata hậu tố lành tính (tokenLength). */
function columnarNameCredential(name: unknown): boolean {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim().replace(/^["']|["']$/g, '');
  const segment = trimmed.split(/[/.\[\]]+/).filter(Boolean).pop() ?? '';
  if (segment === '') return false;
  const segments = structuredNameSegments(segment);
  if (
    segments.length > 1 &&
    (BENIGN_NAME_SUFFIXES as readonly string[]).includes(
      segments[segments.length - 1],
    )
  ) {
    return false;
  }
  return isCredentialNameValue(name) || isStructuredCredentialName(segment);
}

/** Danh sách tên cột từ mảng chuỗi hoặc mảng object định nghĩa cột. */
function columnarHeaderNames(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const nameProps = [
    'name', 'field', 'header', 'key', 'title', 'label', 'caption',
    'columnName', 'dataIndex', 'id', 'code', 'path', 'fieldName',
    'column',
  ];
  const names: string[] = [];
  for (const entry of value) {
    if (typeof entry === 'string') {
      names.push(entry);
      continue;
    }
    let found: string | null = null;
    if (entry !== null && typeof entry === 'object') {
      // Prop định nghĩa cột không phân biệt hoa/thường (DataTable
      // .NET dùng ColumnName, Frictionless dùng name).
      const wanted = new Set(nameProps.map(normalizeSecretKey));
      const entryPairs: Array<[string, unknown]> =
        entry instanceof Map
          ? [...entry.entries()].filter(
              (pair): pair is [string, unknown] =>
                typeof pair[0] === 'string',
            )
          : Object.entries(entry as Record<string, unknown>);
      for (const [prop, propValue] of entryPairs) {
        if (
          wanted.has(normalizeSecretKey(prop)) &&
          typeof propValue === 'string' &&
          propValue !== ''
        ) {
          found = propValue;
          break;
        }
      }
    }
    if (found === null) return null;
    names.push(found);
  }
  return names;
}

interface ColumnarLayout {
  rowsKey: string;
  rowsValue: unknown;
  credIndexes: number[];
  kind: 'rows' | 'parallel' | 'headerFirst';
}

function columnarLayouts(
  entries: readonly (readonly [string, unknown])[],
): ColumnarLayout[] {
  const headerSets: string[][] = [];
  const rowEntries: Array<[string, unknown]> = [];
  let relevant = false;
  for (const [key, value] of entries) {
    const kind = columnarKeyKind(key);
    if (kind === null) continue;
    relevant = true;
    if (kind === 'header' || kind === 'parallel') {
      const names = columnarHeaderNames(value);
      if (names !== null) headerSets.push(names);
    } else if (kind === 'schema') {
      const schemaNames = Array.isArray(value)
        ? columnarHeaderNames(value)
        : value !== null && typeof value === 'object'
          ? columnarHeaderNames(
              (value as Record<string, unknown>).fields ??
                (value as Record<string, unknown>).columns,
            )
          : null;
      if (schemaNames !== null) headerSets.push(schemaNames);
    } else {
      rowEntries.push([key, value]);
    }
  }
  if (!relevant || rowEntries.length === 0) return [];
  const layouts: ColumnarLayout[] = [];
  const credIndexesOf = (names: readonly string[]): number[] =>
    names
      .map((name, index) => (columnarNameCredential(name) ? index : -1))
      .filter((index) => index !== -1);
  for (const [rowsKey, rowsValue] of rowEntries) {
    if (!Array.isArray(rowsValue)) continue;
    for (const names of headerSets) {
      const credIndexes = credIndexesOf(names);
      if (credIndexes.length === 0) continue;
      const rowsLike =
        rowsValue.length > 0 &&
        rowsValue.every(
          (row) =>
            Array.isArray(row) ||
            row instanceof Map ||
            isPlainObject(row),
        );
      if (rowsLike) {
        layouts.push({ rowsKey, rowsValue, credIndexes, kind: 'rows' });
      } else if (rowsValue.length === names.length) {
        // Hàng phẳng song song với tiêu đề (keys/values, columns/data).
        layouts.push({ rowsKey, rowsValue, credIndexes, kind: 'parallel' });
      }
    }
    // Hàng tiêu đề đầu tiên chỉ ở Sheets values: hàng đầu toàn
    // chuỗi tên field, các hàng sau là dữ liệu theo chỉ số cột.
    // Không áp cho data/rows/records vì danh sách tuple
    // [['token', bí mật], ['xm','A']] vòng 26 cùng hình dạng mà
    // hàng đầu là cặp tên–giá trị, không phải tiêu đề cột.
    if (
      normalizeSecretKey(rowsKey) === 'values' &&
      rowsValue.length >= 2 &&
      Array.isArray(rowsValue[0])
    ) {
      const headerRow = rowsValue[0] as unknown[];
      if (
        headerRow.length >= 2 &&
        headerRow.every(
          (cell) =>
            typeof cell === 'string' &&
            /^[\p{L}][\p{L}\p{N} _.\-/]*$/u.test(cell.trim()),
        )
      ) {
        const credIndexes = credIndexesOf(headerRow as string[]);
        if (credIndexes.length > 0) {
          layouts.push({
            rowsKey, rowsValue, credIndexes, kind: 'headerFirst',
          });
        }
      }
    }
  }
  return layouts;
}

function columnarCellPresent(
  row: unknown,
  index: number,
): { present: boolean; value: unknown } {
  if (Array.isArray(row)) {
    return index < row.length
      ? { present: true, value: row[index] }
      : { present: false, value: undefined };
  }
  if (row instanceof Map) {
    if (row.has(index)) return { present: true, value: row.get(index) };
    if (row.has(String(index))) {
      return { present: true, value: row.get(String(index)) };
    }
    return { present: false, value: undefined };
  }
  if (isPlainObject(row) && String(index) in row) {
    return { present: true, value: row[String(index)] };
  }
  return { present: false, value: undefined };
}

function columnarSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const layout of columnarLayouts(entries)) {
    const rows = layout.rowsValue as unknown[];
    if (rows.length > MAX_ARRAY_LENGTH) return true;
    const start = layout.kind === 'headerFirst' ? 1 : 0;
    if (layout.kind === 'parallel') {
      for (const index of layout.credIndexes) {
        const value = rows[index];
        if (
          value !== null &&
          value !== undefined &&
          !isAltNullish(value)
        ) {
          return true;
        }
      }
      continue;
    }
    for (let r = start; r < rows.length; r += 1) {
      for (const index of layout.credIndexes) {
        const cell = columnarCellPresent(rows[r], index);
        if (
          cell.present &&
          cell.value !== null &&
          cell.value !== undefined &&
          !isAltNullish(cell.value)
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Cặp key/value có nhóm object (JSON trùng khóa): xét từng object riêng. */
function columnarGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const group of groups) {
    if (columnarSecret(group, isAltNullish)) return true;
  }
  return false;
}

/**
 * Null ô cột credential trong bản đã strip (kể cả tiêu đề/hàng
 * xuất hiện ở đợt khóa thêm muộn hoặc bị khóa trùng che trên văn
 * bản gốc — entries là mọi cặp đã thấy, bố cục bí mật đã chứng
 * minh nên null hồi tố đúng ô, phần lành tính giữ nguyên).
 */
function applyColumnarStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (!isPlainObject(out)) return out;
  for (const layout of columnarLayouts(entries)) {
    const target = out[layout.rowsKey];
    if (!Array.isArray(target)) continue;
    if (layout.kind === 'parallel') {
      for (const index of layout.credIndexes) {
        if (index < target.length) target[index] = null;
      }
      continue;
    }
    const start = layout.kind === 'headerFirst' ? 1 : 0;
    for (let r = start; r < target.length; r += 1) {
      const row = target[r];
      for (const index of layout.credIndexes) {
        if (Array.isArray(row)) {
          if (index < row.length) row[index] = null;
        } else if (isPlainObject(row)) {
          if (String(index) in row) row[String(index)] = null;
        } else if (row instanceof Map) {
          // Map lành tính được strip giữ nguyên tham chiếu — sao
          // chép trước khi null ô để không sửa input gốc.
          const clone = new Map(row);
          if (clone.has(index)) clone.set(index, null);
          if (clone.has(String(index))) clone.set(String(index), null);
          target[r] = clone;
        }
      }
    }
  }
  return out;
}

/**
 * mrqc r30 s4: Kubernetes Secret theo ngữ cảnh (residual vòng
 * 29) — kind: Secret (hoặc type kubernetes.io/tls,
 * dockerconfigjson, service-account-token, bootstrap-token,
 * basic-auth, ssh-auth) đi kèm data/stringData/binaryData với
 * khóa tùy ý (username/tls.crt/config.json/.dockerconfigjson)
 * mà mọi giá trị non-null đều là bí mật bất kể tên khóa, nên
 * scanner theo tên khóa cho qua nguyên vẹn. Nhận diện theo ngữ
 * cảnh cùng object: giá trị dưới data/stringData/binaryData
 * non-null (kể cả 0/false/[] như khóa credential) fail-closed,
 * ô null và container rỗng lành tính. ConfigMap data (cấu hình
 * thường), Secret không data, kind khác + data nghiệp vụ và
 * metadata name/namespace giữ nguyên, không chặn oan.
 */
const K8S_SECRET_DATA_KEYS = new Set(['data', 'stringdata', 'binarydata']);
const K8S_SECRET_TYPES = new Set([
  'kubernetes.io/tls', 'kubernetes.io/dockerconfigjson',
  'kubernetes.io/service-account-token',
  'kubernetes.io/bootstrap-token', 'kubernetes.io/basic-auth',
  'kubernetes.io/ssh-auth', 'kubernetes.io/dockercfg',
]);

function k8sSecretContext(
  entries: readonly (readonly [string, unknown])[],
): boolean {
  for (const [key, value] of entries) {
    const name = normalizeSecretKey(key);
    if (name !== 'kind' && name !== 'type') continue;
    const text = jwkStringValue(value);
    if (text === null) continue;
    const lower = text.toLowerCase();
    if (name === 'kind' && lower === 'secret') return true;
    if (name === 'type' && K8S_SECRET_TYPES.has(lower)) return true;
  }
  return false;
}

function k8sDataValuePresent(
  value: unknown,
  isAltNullish: (val: unknown) => boolean,
): boolean {
  if (value === null || value === undefined || isAltNullish(value)) {
    return false;
  }
  if (value instanceof Map) {
    return [...value.values()].some(
      (item) => item !== null && item !== undefined && !isAltNullish(item),
    );
  }
  if (Array.isArray(value)) {
    return value.some(
      (item) => item !== null && item !== undefined && !isAltNullish(item),
    );
  }
  if (isPlainObject(value)) {
    return Object.values(value).some(
      (item) => item !== null && item !== undefined && !isAltNullish(item),
    );
  }
  return true;
}

function k8sSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  if (!k8sSecretContext(entries)) return false;
  return entries.some(
    ([key, value]) =>
      K8S_SECRET_DATA_KEYS.has(normalizeSecretKey(key)) &&
      k8sDataValuePresent(value, isAltNullish),
  );
}

/** Cặp key/value có nhóm object (JSON trùng khóa): xét từng object riêng. */
function k8sGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  for (const group of groups) {
    if (k8sSecret(group, isAltNullish)) return true;
  }
  return false;
}

/**
 * Null mọi giá trị dưới data/stringData/binaryData của bản đã
 * strip khi ngữ cảnh Secret đã chứng minh (kể cả kind xuất hiện
 * ở đợt khóa thêm muộn hoặc bị khóa trùng che trên văn bản gốc —
 * entries là mọi cặp đã thấy); kind/metadata/khóa giữ nguyên,
 * preserve không cứu được giá trị bí mật.
 */
function applyK8sStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (!isPlainObject(out) || !k8sSecretContext(entries)) return out;
  for (const key of Object.keys(out)) {
    if (!K8S_SECRET_DATA_KEYS.has(normalizeSecretKey(key))) continue;
    const value = out[key];
    if (isPlainObject(value)) {
      for (const inner of Object.keys(value)) value[inner] = null;
    } else if (value instanceof Map) {
      const clone = new Map(value);
      for (const inner of clone.keys()) clone.set(inner, null);
      out[key] = clone;
    } else if (Array.isArray(value)) {
      out[key] = value.map(() => null);
    } else if (value !== null && value !== undefined) {
      out[key] = null;
    }
  }
  return out;
}

/**
 * mrqc r31 s4: container secret-manager theo ngữ cảnh (residual
 * vòng 30) — giá trị bí mật nằm ở khóa tùy ý/generic nên scanner
 * theo tên khóa cho qua: Vault KV (data.data/data khóa tùy ý kèm
 * dấu lease/request, hoặc metadata destroyed/deletion_time của
 * KV v2), AWS SSM Type=SecureString + Value, GCP Secret Manager
 * payload.data kèm dataCrc32c hoặc name .../secrets/.../versions/,
 * Azure Key Vault value + id ...vault.azure.net/secrets/... và
 * SealedSecret encryptedData khóa tùy ý. Nhận diện theo ngữ cảnh
 * mạnh cùng object: giá trị non-null (kể cả 0/false/[] như khóa
 * credential) fail-closed, null/container rỗng lành tính.
 * Parameter String/StringList, payload topic, id keys/, data.data
 * nghiệp vụ thiếu dấu Vault, request_id đơn lẻ và metadata giữ
 * nguyên, không chặn oan. Docker secret/config inspect cùng hình
 * dạng không phân biệt được nên vẫn là residual.
 */
type SecretManagerKind = 'vault' | 'ssm' | 'gcp' | 'azure' | 'sealed';

const VAULT_MARKER_KEYS = [
  'requestid', 'leaseid', 'leaseduration', 'renewable', 'wrapinfo',
] as const;

function secretManagerEntriesOf(
  value: unknown,
): Array<[string, unknown]> | null {
  if (value instanceof Map) {
    return [...Map.prototype.entries.call(value)]
      .filter(
        (pair): pair is [string, unknown] => typeof pair[0] === 'string',
      )
      .map(([key, val]) => [key, val] as [string, unknown]);
  }
  if (isPlainObject(value)) return Object.entries(value);
  return null;
}

function secretManagerByNorm(
  entries: readonly (readonly [string, unknown])[],
): Map<string, unknown[]> {
  const byNorm = new Map<string, unknown[]>();
  for (const [key, value] of entries) {
    const norm = normalizeSecretKey(key);
    const list = byNorm.get(norm);
    if (list) list.push(value);
    else byNorm.set(norm, [value]);
  }
  return byNorm;
}

function secretManagerPresent(
  value: unknown,
  isAltNullish: (val: unknown) => boolean,
): boolean {
  return value !== null && value !== undefined && !isAltNullish(value);
}

/** Dict khóa tùy ý có ít nhất một giá trị non-null (kể cả 0/false/[]). */
function secretManagerDictPresent(
  value: unknown,
  isAltNullish: (val: unknown) => boolean,
): boolean {
  const entries = secretManagerEntriesOf(value);
  if (entries !== null) {
    return entries.some(([, item]) =>
      secretManagerPresent(item, isAltNullish),
    );
  }
  if (Array.isArray(value)) {
    return value.some((item) => secretManagerPresent(item, isAltNullish));
  }
  return secretManagerPresent(value, isAltNullish);
}

function vaultMetadataContext(
  byNorm: Map<string, unknown[]>,
): boolean {
  const metadata = (byNorm.get('metadata') ?? [])
    .map(secretManagerEntriesOf)
    .find((entries) => entries !== null);
  if (!metadata) return false;
  const keys = new Set(metadata.map(([key]) => normalizeSecretKey(key)));
  return (
    (keys.has('destroyed') || keys.has('deletiontime')) &&
    (keys.has('createdtime') || keys.has('version'))
  );
}

/** Các họ secret-manager có bí mật non-null trong entries này. */
function secretManagerKinds(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): Set<SecretManagerKind> {
  const kinds = new Set<SecretManagerKind>();
  const byNorm = secretManagerByNorm(entries);
  const present = (name: string): boolean =>
    (byNorm.get(name) ?? []).some((value) =>
      secretManagerPresent(value, isAltNullish),
    );
  const textOf = (name: string): string[] =>
    (byNorm.get(name) ?? [])
      .map((value) => jwkStringValue(value))
      .filter((value): value is string => value !== null);

  // AWS SSM SecureString: Type tường minh + Value generic.
  if (
    textOf('type').some((value) => value.toLowerCase() === 'securestring') &&
    present('value')
  ) {
    kinds.add('ssm');
  }
  // Azure Key Vault: id ...vault.azure.net/secrets/... + value.
  if (
    textOf('id').some((value) =>
      /(?:vault\.azure\.(?:net|cn)|managedhsm\.azure\.net)\/secrets\//i.test(
        value,
      ),
    ) &&
    present('value')
  ) {
    kinds.add('azure');
  }
  // GCP Secret Manager: payload.data + dataCrc32c, hoặc name
  // projects/.../secrets/.../versions/... + payload; cả cấp
  // payload trần {data, dataCrc32c}.
  const gcpName = textOf('name').some(
    (value) =>
      value.includes('projects/') &&
      /(?:^|\/)secrets\/[^/]+\/versions\/[^/]+/.test(value),
  );
  if (byNorm.has('datacrc32c') && present('data')) kinds.add('gcp');
  for (const payload of byNorm.get('payload') ?? []) {
    const payloadEntries = secretManagerEntriesOf(payload);
    if (payloadEntries === null) {
      if (gcpName && secretManagerPresent(payload, isAltNullish)) {
        kinds.add('gcp');
      }
      continue;
    }
    const payloadByNorm = secretManagerByNorm(payloadEntries);
    const dataPresent = (payloadByNorm.get('data') ?? []).some((value) =>
      secretManagerPresent(value, isAltNullish),
    );
    if (dataPresent && (gcpName || payloadByNorm.has('datacrc32c'))) {
      kinds.add('gcp');
    }
  }
  // SealedSecret: encryptedData khóa tùy ý (trực tiếp hoặc spec).
  if (
    (byNorm.get('encrypteddata') ?? []).some((value) =>
      secretManagerDictPresent(value, isAltNullish),
    )
  ) {
    kinds.add('sealed');
  }
  for (const spec of byNorm.get('spec') ?? []) {
    const specEntries = secretManagerEntriesOf(spec);
    if (specEntries === null) continue;
    const specByNorm = secretManagerByNorm(specEntries);
    if (
      (specByNorm.get('encrypteddata') ?? []).some((value) =>
        secretManagerDictPresent(value, isAltNullish),
      )
    ) {
      kinds.add('sealed');
    }
  }
  // Vault KV: dấu lease/request (>=2) + data khóa tùy ý; KV v2
  // data.data còn nhận diện qua metadata destroyed/deletion_time
  // ngay cả khi dấu lease bị khóa trùng che ở cấp ngoài.
  const markers = VAULT_MARKER_KEYS.filter((name) => byNorm.has(name)).length;
  for (const data of byNorm.get('data') ?? []) {
    const dataEntries = secretManagerEntriesOf(data);
    if (dataEntries !== null) {
      const dataByNorm = secretManagerByNorm(dataEntries);
      const inner = dataByNorm.get('data');
      if (inner !== undefined) {
        if (
          (markers >= 2 || vaultMetadataContext(dataByNorm)) &&
          inner.some((value) =>
            secretManagerDictPresent(value, isAltNullish),
          )
        ) {
          kinds.add('vault');
        }
        continue;
      }
    }
    if (
      (markers >= 2 || vaultMetadataContext(byNorm)) &&
      secretManagerDictPresent(data, isAltNullish)
    ) {
      // KV v1 (dấu lease) hoặc chính trường data của KV v2
      // {data: {...}, metadata: {destroyed/deletion_time...}}.
      kinds.add('vault');
    }
  }
  return kinds;
}

function secretManagerSecret(
  entries: readonly (readonly [string, unknown])[],
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  return secretManagerKinds(entries, isAltNullish).size > 0;
}

/** Cặp key/value có nhóm object (JSON trùng khóa): xét từng object riêng. */
function secretManagerGroupedKinds(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): Set<SecretManagerKind> {
  const kinds = new Set<SecretManagerKind>();
  for (const group of groups) {
    secretManagerKinds(group, isAltNullish).forEach((kind) =>
      kinds.add(kind),
    );
  }
  return kinds;
}

function secretManagerGroupedSecret(
  groups: Iterable<readonly (readonly [string, unknown])[]>,
  isAltNullish: (val: unknown) => boolean = () => false,
): boolean {
  return secretManagerGroupedKinds(groups, isAltNullish).size > 0;
}

/** Null mọi giá trị trong dict khóa tùy ý của bản đã strip. */
function nullSecretManagerDict(holder: Record<string, unknown>, key: string): void {
  const value = holder[key];
  if (isPlainObject(value)) {
    for (const inner of Object.keys(value)) value[inner] = null;
  } else if (value instanceof Map) {
    const clone = new Map(value);
    for (const inner of clone.keys()) clone.set(inner, null);
    holder[key] = clone;
  } else if (Array.isArray(value)) {
    holder[key] = value.map(() => null);
  } else if (value !== null && value !== undefined) {
    holder[key] = null;
  }
}

/**
 * Null đúng giá trị bí mật của container secret-manager trong bản
 * đã strip khi ngữ cảnh đã chứng minh từ entries cùng object (kể
 * cả phía ngữ cảnh xuất hiện ở đợt khóa thêm muộn); metadata/khóa
 * và []/0/null/false ngoài container giữ nguyên, preserve không
 * cứu được giá trị bí mật.
 */
function applySecretManagerStrip(
  out: unknown,
  entries: readonly (readonly [string, unknown])[],
): unknown {
  if (!isPlainObject(out)) return out;
  const kinds = secretManagerKinds(entries);
  if (kinds.size === 0) return out;
  for (const key of Object.keys(out)) {
    const norm = normalizeSecretKey(key);
    if ((kinds.has('ssm') || kinds.has('azure')) && norm === 'value') {
      out[key] = null;
    } else if (kinds.has('gcp') && norm === 'payload') {
      const payload = out[key];
      if (isPlainObject(payload)) {
        for (const inner of Object.keys(payload)) {
          if (normalizeSecretKey(inner) === 'data') payload[inner] = null;
        }
      } else if (payload !== null && payload !== undefined) {
        out[key] = null;
      }
    } else if (kinds.has('gcp') && norm === 'data') {
      // Cấp payload trần {data, dataCrc32c} đã chứng minh ở entries.
      const byNorm = secretManagerByNorm(entries);
      if (byNorm.has('datacrc32c')) out[key] = null;
    } else if (kinds.has('sealed') && norm === 'encrypteddata') {
      nullSecretManagerDict(out, key);
    } else if (kinds.has('sealed') && norm === 'spec') {
      const spec = out[key];
      if (isPlainObject(spec)) {
        for (const inner of Object.keys(spec)) {
          if (normalizeSecretKey(inner) === 'encrypteddata') {
            nullSecretManagerDict(spec, inner);
          }
        }
      }
    } else if (kinds.has('vault') && norm === 'data') {
      const data = out[key];
      if (isPlainObject(data)) {
        const innerKey = Object.keys(data).find(
          (inner) => normalizeSecretKey(inner) === 'data',
        );
        if (innerKey !== undefined) {
          // KV v2: chỉ null data.data, metadata giữ nguyên.
          nullSecretManagerDict(data, innerKey);
        } else {
          for (const inner of Object.keys(data)) data[inner] = null;
        }
      } else {
        nullSecretManagerDict(out, key);
      }
    }
  }
  return out;
}

/**
 * Khóa trùng che ngữ cảnh trên văn bản gốc (Type SecureString bị
 * String che, id secrets bị id lành tính che...): bản parse không
 * còn ngữ cảnh nên null đúng đường giá trị ở mọi object có hình
 * dạng container của họ đã chứng minh — object anh em thiếu phía
 * ngữ cảnh (value trần, payload topic không name, data.data
 * nghiệp vụ không dấu Vault) giữ nguyên.
 */
function applySecretManagerStripDeep(
  out: unknown,
  pairs: readonly { key: string; value: unknown; oid?: number }[],
): unknown {
  const kinds = secretManagerGroupedKinds(jwkPairGroups(pairs));
  if (kinds.size === 0) return out;
  const seen = new Set<object>();
  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!isPlainObject(value)) return;
    const byNorm = secretManagerByNorm(Object.entries(value));
    for (const key of Object.keys(value)) {
      const norm = normalizeSecretKey(key);
      if (
        ((kinds.has('ssm') && byNorm.has('type')) ||
          (kinds.has('azure') && byNorm.has('id'))) &&
        norm === 'value'
      ) {
        value[key] = null;
      } else if (
        kinds.has('gcp') &&
        norm === 'payload' &&
        byNorm.has('name')
      ) {
        const payload = value[key];
        if (isPlainObject(payload)) {
          for (const inner of Object.keys(payload)) {
            if (normalizeSecretKey(inner) === 'data') payload[inner] = null;
          }
        } else if (payload !== null && payload !== undefined) {
          value[key] = null;
        }
      } else if (
        kinds.has('gcp') &&
        norm === 'data' &&
        byNorm.has('datacrc32c')
      ) {
        value[key] = null;
      } else if (kinds.has('sealed') && norm === 'encrypteddata') {
        nullSecretManagerDict(value, key);
      } else if (kinds.has('sealed') && norm === 'spec') {
        const spec = value[key];
        if (isPlainObject(spec)) {
          for (const inner of Object.keys(spec)) {
            if (normalizeSecretKey(inner) === 'encrypteddata') {
              nullSecretManagerDict(spec, inner);
            }
          }
        }
      } else if (
        kinds.has('vault') &&
        norm === 'data' &&
        (VAULT_MARKER_KEYS.some((name) => byNorm.has(name)) ||
          vaultMetadataContext(byNorm) ||
          (() => {
            const data = value[key];
            return (
              isPlainObject(data) &&
              vaultMetadataContext(
                secretManagerByNorm(Object.entries(data)),
              )
            );
          })())
      ) {
        const data = value[key];
        if (isPlainObject(data)) {
          const innerKey = Object.keys(data).find(
            (inner) => normalizeSecretKey(inner) === 'data',
          );
          if (innerKey !== undefined) nullSecretManagerDict(data, innerKey);
          else for (const inner of Object.keys(data)) data[inner] = null;
        } else {
          nullSecretManagerDict(value, key);
        }
      }
    }
    for (const key of Object.keys(value)) visit(value[key]);
  };
  visit(out);
  return out;
}

/**
 * Số lớp chuỗi JSON lồng tối đa được parse/strip đệ quy (ContentData là
 * lớp 1, double-encoded là lớp 2...). 5 lớp thừa xa hợp đồng thật
 * (MsgSendVo là field scalar); chuỗi JSON hợp lệ lồng sâu hơn bị null hóa
 * thay vì giữ nguyên văn, để credential ở lớp sâu không lọt qua giới hạn.
 */
const MAX_JSON_STRING_DEPTH = 5;

/**
 * mrqc r10 s4: độ sâu lồng object/mảng/container tối đa được quét/
 * strip đệ quy. Payload thật sâu dưới 10 cấp; vượt giới hạn fail-
 * closed (guard báo bí mật, strip null hóa nhánh) thay vì đệ quy
 * tràn stack RangeError không kiểm soát.
 */
const MAX_OBJECT_DEPTH = 64;

/** mrqc r12 s4: trần phần tử mảng khi quét/snapshot (Proxy length giả). */
const MAX_ARRAY_LENGTH = 5_000_000;

/**
 * mrqc r10 s4: quét khóa bí mật ngay trên VĂN BẢN JSON (đã parse
 * hợp lệ) để bắt khóa trùng {"token":"x","token":null} — bản parse
 * chỉ còn null nên quét object sẽ sót trong khi chuỗi gốc vẫn mang
 * bí mật. Tokenizer bỏ qua trọn token chuỗi nên mẫu "token": "x"
 * nằm trong giá trị chuỗi lành tính không bị báo oan. Khóa bí mật
 * có giá trị khác null (kể cả ""/0/false/[]) -> true.
 */
function jsonTextHasSecretKey(text: string): boolean {
  // mrqc r26 s4: ghi mọi cặp key/value trên văn bản để bắt cả
  // cặp gián tiếp bị khóa trùng che phía tên/giá trị
  // ({"name":"token","name":"xm","value":...}).
  // mrqc r28 s4: ghi kèm id object chứa cặp để JWK trùng khóa
  // ({"kty":"RSA","d":bí mật,"d":null}) bị bắt theo từng object,
  // object anh em {kty}/{d:ngày} không ghép ngữ cảnh oan.
  const entries: Array<[string, unknown]> = [];
  const grouped = new Map<number, Array<[string, unknown]>>();
  const objectStack: number[] = [];
  let nextObjectId = 1;
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '"') {
      if (text[i] === '{') {
        objectStack.push(nextObjectId);
        nextObjectId += 1;
      } else if (text[i] === '}') {
        objectStack.pop();
      }
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < text.length && text[j] !== '"') {
      if (text[j] === '\\') j += 1;
      j += 1;
    }
    const token = text.slice(i, j + 1);
    let k = j + 1;
    while (k < text.length && /\s/.test(text[k])) k += 1;
    if (text[k] === ':') {
      let key: unknown;
      try {
        key = JSON.parse(token);
      } catch {
        key = null;
      }
      let v = k + 1;
      while (v < text.length && /\s/.test(text[v])) v += 1;
      const isNull =
        text.startsWith('null', v) && !/[A-Za-z0-9_$]/.test(text[v + 4] ?? '');
      if (typeof key === 'string' && !isNull && isCredentialKey(key)) return true;
      if (typeof key === 'string') {
        let value: unknown = { nonNull: true };
        if (isNull) {
          value = null;
        } else if (text[v] === '"') {
          let e = v + 1;
          while (e < text.length && text[e] !== '"') {
            if (text[e] === '\\') e += 1;
            e += 1;
          }
          try {
            value = JSON.parse(text.slice(v, e + 1)) as unknown;
          } catch {
            value = text.slice(v + 1, e);
          }
        } else {
          const literal = /^[^\s,\]}]+/.exec(text.slice(v))?.[0] ?? '';
          value =
            literal === 'true' ? true
            : literal === 'false' ? false
            : literal !== '' && !Number.isNaN(Number(literal))
              ? Number(literal)
              : value;
        }
        entries.push([key, value]);
        const oid = objectStack[objectStack.length - 1] ?? 0;
        const group = grouped.get(oid);
        if (group) group.push([key, value]);
        else grouped.set(oid, [[key, value]]);
      }
    }
    i = j + 1;
  }
  return (
    indirectPairSecret(entries) ||
    jwkGroupedSecret(grouped.values()) ||
    // mrqc r29 s4: columnar bị khóa trùng che tiêu đề/hàng — cặp
    // văn bản ở đây chỉ có placeholder cho mảng nên parse lỏng lấy
    // giá trị thật rồi xét theo từng object; chỉ khi có dấu hiệu
    // bố cục cột để JSON thường không tốn thêm lượt parse.
    (/"(?:headers?|columns?|columnNames|fields?|fieldNames|schema|keys|names|rows|data|values|records)"/i.test(
      text,
    ) &&
      columnarGroupedSecret(
        jwkPairGroups(parseLooseJsonWhole(text)?.pairs ?? []),
      )) ||
    // mrqc r30 s4: Secret trùng khóa che kind (Secret trước,
    // ConfigMap sau) — cặp lỏng giữ cả hai kind cùng object.
    (/"(?:kind|stringData|binaryData)"/i.test(text) &&
      k8sGroupedSecret(
        jwkPairGroups(parseLooseJsonWhole(text)?.pairs ?? []),
      )) ||
    // mrqc r31 s4: secret-manager trùng khóa che ngữ cảnh
    // (Type SecureString/id secrets/data Vault bị che phía sau).
    (/request_?id|lease|securestring|datacrc32c|encrypteddata|vault\.azure|secrets\//i.test(
      text,
    ) &&
      secretManagerGroupedSecret(
        jwkPairGroups(parseLooseJsonWhole(text)?.pairs ?? []),
      )) ||
    // mrqc r32 s4: descriptor trùng khóa che marker, xét theo
    // từng object để anh em khác object không ghép oan.
    descriptorGroupedSecret(grouped.values())
  );
}

/**
 * mrqc r12 s4: JSON một-nháy/malformed — {'token':'x'}, {token:'x'},
 * {"token":'x',}, thiếu ngoặc đóng, comment, giá trị trần, Python
 * True/False/None, smart-quote/backtick — strict JSON.parse lỗi nên
 * guard từng coi như text thường, strip giữ nguyên văn chứa bí mật.
 * Parser lỏng dưới đây chỉ nhận container có ít nhất một cặp
 * key:value hoàn chỉnh (hoặc container rỗng đóng đúng), ghi lại mọi
 * cặp key/value mọi cấp để bắt khóa trùng bí mật-trước-null như
 * jsonTextHasSecretKey; text lành tính có dấu nháy/{0} không thành
 * container nên giữ nguyên văn. Lồng quá sâu -> overflow fail-closed
 * như MAX_OBJECT_DEPTH thay vì tràn stack.
 */
interface LooseJsonParse {
  value: unknown;
  end: number;
  entries: number;
  // mrqc r28 s4: oid = object chứa cặp, để JWK trùng khóa xét
  // theo từng object thay vì ghép mọi cấp.
  pairs: Array<{ key: string; value: unknown; oid?: number }>;
  overflow: boolean;
}

const LOOSE_QUOTE_CLOSE: Record<string, string> = {
  '"': '"', "'": "'", '`': '`', '“': '”', '‘': '’',
};

function parseLooseJson(text: string, start = 0): LooseJsonParse | null {
  let i = start;
  const pairs: Array<{ key: string; value: unknown; oid?: number }> = [];
  let nextObjectId = 1;
  let overflow = false;

  const skipWs = () => {
    for (;;) {
      while (i < text.length && /[\s\ufeff]/.test(text[i])) i += 1;
      if (text.startsWith('//', i)) {
        const nl = text.indexOf('\n', i);
        i = nl === -1 ? text.length : nl + 1;
      } else if (text.startsWith('/*', i)) {
        const close = text.indexOf('*/', i + 2);
        i = close === -1 ? text.length : close + 2;
      } else {
        return;
      }
    }
  };

  const parseString = (): string | null => {
    const quote = text[i];
    const close = LOOSE_QUOTE_CLOSE[quote];
    if (!close) return null;
    i += 1;
    let out = '';
    while (i < text.length) {
      const ch = text[i];
      if (ch === '\\' && i + 1 < text.length) {
        const next = text[i + 1];
        const simple: Record<string, string> = {
          n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0',
        };
        if (next === 'u' && /^[0-9A-Fa-f]{4}$/.test(text.slice(i + 2, i + 6))) {
          out += String.fromCharCode(Number.parseInt(text.slice(i + 2, i + 6), 16));
          i += 6;
        } else if (next === 'x' && /^[0-9A-Fa-f]{2}$/.test(text.slice(i + 2, i + 4))) {
          out += String.fromCharCode(Number.parseInt(text.slice(i + 2, i + 4), 16));
          i += 4;
        } else if (next === '\n') {
          i += 2;
        } else {
          out += simple[next] ?? next;
          i += 2;
        }
        continue;
      }
      if (ch === close) {
        // Nháy đơn nhân đôi kiểu SQL ('it''s') là nháy thoát khi
        // ký tự sau cặp nháy còn tiếp tục từ; còn lại là đóng chuỗi.
        if (
          quote === "'" &&
          text[i + 1] === "'" &&
          /[A-Za-z0-9_]/.test(text[i + 2] ?? '')
        ) {
          out += "'";
          i += 2;
          continue;
        }
        i += 1;
        return out;
      }
      out += ch;
      i += 1;
    }
    // Chuỗi thiếu nháy đóng ở cuối: lấy phần đã đọc (bí mật bị cắt
    // cụt vẫn phải lộ diện để fail-closed).
    return out;
  };

  const resync = () => {
    // Bỏ tới dấu phân cách cùng cấp để cặp lành tính/bí mật phía
    // sau một cặp malformed vẫn được xét. mrqc r17 s4: ngoặc đóng
    // lệch cấp (] trong object, } trong array) phải tiêu thụ luôn,
    // không thì vòng parse không tiến và treo (XOR rác bắt đầu {
    // chứa ] từng treo guard).
    while (i < text.length && !',;}]'.includes(text[i])) {
      if (LOOSE_QUOTE_CLOSE[text[i]]) parseString();
      else i += 1;
    }
    if (text[i] === '}' || text[i] === ']') i += 1;
  };

  const parseValue = (depth: number): { ok: boolean; value: unknown } => {
    skipWs();
    if (i >= text.length) return { ok: false, value: null };
    if (depth > MAX_OBJECT_DEPTH) {
      overflow = true;
      return { ok: false, value: null };
    }
    const ch = text[i];
    if (ch === '{') return parseObject(depth);
    if (ch === '[') return parseArray(depth);
    if (LOOSE_QUOTE_CLOSE[ch]) {
      const s = parseString();
      return s === null ? { ok: false, value: null } : { ok: true, value: s };
    }
    const rest = text.slice(i);
    const num = /^[+-]?(?:0[xX][0-9A-Fa-f]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(rest);
    if (num && /[0-9]/.test(num[0])) {
      i += num[0].length;
      return { ok: true, value: Number(num[0]) };
    }
    // Giá trị trần (bare): True/False/None/undefined hoặc từ tự do
    // tới dấu phân cách, vd {token: SECRETVAL}, {xm: Nguyễn Văn A}.
    let j = i;
    while (j < text.length && !',;}]'.includes(text[j])) j += 1;
    const bare = text.slice(i, j).trim();
    if (bare === '') return { ok: false, value: null };
    i = j;
    const literals: Record<string, unknown> = {
      true: true, True: true, false: false, False: false,
      null: null, None: null, undefined: null, nil: null,
      NaN: null, Infinity: null,
    };
    return { ok: true, value: bare in literals ? literals[bare] : bare };
  };

  const parseObject = (depth: number): { ok: boolean; value: unknown } => {
    const oid = nextObjectId;
    nextObjectId += 1;
    i += 1; // {
    const obj: Record<string, unknown> = {};
    let entries = 0;
    let sawContent = false;
    for (;;) {
      skipWs();
      if (i >= text.length) break;
      if (text[i] === '}') {
        i += 1;
        return entries > 0 || !sawContent
          ? { ok: true, value: obj }
          : { ok: false, value: null };
      }
      if (text[i] === ',' || text[i] === ';') {
        i += 1;
        continue;
      }
      sawContent = true;
      let key: string | null;
      if (LOOSE_QUOTE_CLOSE[text[i]]) {
        key = parseString();
      } else {
        const m = /^[^\s:,}\]{[;=\/]+/.exec(text.slice(i));
        key = m ? m[0] : null;
        if (m) i += m[0].length;
      }
      skipWs();
      if (key === null || (text[i] !== ':' && text[i] !== '=')) {
        resync();
        continue;
      }
      i += 1; // : hoặc =
      const val = parseValue(depth + 1);
      if (!val.ok) {
        if (overflow) return { ok: false, value: null };
        resync();
        continue;
      }
      // defineProperty: khóa __proto__ là dữ liệu, không đổi proto.
      Object.defineProperty(obj, key, {
        value: val.value,
        writable: true,
        enumerable: true,
        configurable: true,
      });
      pairs.push({ key, value: val.value, oid });
      entries += 1;
      skipWs();
      if (text[i] === ',' || text[i] === ';') i += 1;
      // Thiếu dấu phẩy giữa hai cặp: vòng lặp tự xét cặp tiếp theo.
    }
    // Thiếu ngoặc đóng ở cuối: chỉ tính khi đã có cặp hoàn chỉnh.
    return entries > 0 ? { ok: true, value: obj } : { ok: false, value: null };
  };

  const parseArray = (depth: number): { ok: boolean; value: unknown } => {
    i += 1; // [
    const arr: unknown[] = [];
    let sawContent = false;
    for (;;) {
      skipWs();
      if (i >= text.length) break;
      if (text[i] === ']') {
        i += 1;
        return arr.length > 0 || !sawContent
          ? { ok: true, value: arr }
          : { ok: false, value: null };
      }
      if (text[i] === ',' || text[i] === ';') {
        i += 1;
        continue;
      }
      sawContent = true;
      const val = parseValue(depth + 1);
      if (!val.ok) {
        if (overflow) return { ok: false, value: null };
        resync();
        continue;
      }
      arr.push(val.value);
      skipWs();
      if (text[i] === ',' || text[i] === ';') i += 1;
    }
    return arr.length > 0 ? { ok: true, value: arr } : { ok: false, value: null };
  };

  skipWs();
  const result = parseValue(0);
  if (overflow) return { value: null, end: i, entries: 0, pairs, overflow: true };
  if (!result.ok) return null;
  const isContainer = result.value !== null && typeof result.value === 'object';
  return {
    value: result.value,
    end: i,
    entries: isContainer
      ? Array.isArray(result.value)
        ? result.value.length
        : Object.keys(result.value as object).length
      : 0,
    pairs,
    overflow: false,
  };
}

/** Parse lỏng toàn chuỗi: phần còn lại chỉ được là trắng/comment/; */
function parseLooseJsonWhole(text: string): LooseJsonParse | null {
  const trimmed = text.trimStart();
  const parsed = parseLooseJson(trimmed);
  if (!parsed) return null;
  if (parsed.overflow) return parsed;
  const rest = trimmed.slice(parsed.end).trim();
  if (rest !== '' && rest !== ';') return null;
  return parsed;
}

function loosePairsHaveSecret(pairs: LooseJsonParse['pairs']): boolean {
  return (
    pairs.some(
      (p) => p.value !== null && p.value !== undefined && isCredentialKey(p.key),
    ) ||
    // mrqc r26 s4: cặp gián tiếp trong JSON lỏng/trùng khóa.
    indirectPairSecret(pairs.map((p) => [p.key, p.value] as [string, unknown])) ||
    // mrqc r28 s4: JWK trong JSON lỏng/trùng khóa theo từng object.
    jwkGroupedSecret(jwkPairGroups(pairs)) ||
    // mrqc r29 s4: columnar trong JSON lỏng/trùng khóa theo object.
    columnarGroupedSecret(jwkPairGroups(pairs)) ||
    // mrqc r30 s4: Kubernetes Secret trong JSON lỏng/trùng khóa.
    k8sGroupedSecret(jwkPairGroups(pairs)) ||
    // mrqc r31 s4: secret-manager trong JSON lỏng/trùng khóa.
    secretManagerGroupedSecret(jwkPairGroups(pairs)) ||
    // mrqc r32 s4: descriptor trong JSON lỏng/trùng khóa.
    descriptorGroupedSecret(jwkPairGroups(pairs)) ||
    // mrqc r61 s4: secret tách field trong JSON lỏng/trùng khóa.
    splitGroupedSecret(jwkPairGroups(pairs))
  );
}

/**
 * mrqc r21 s4: container cấu trúc phi-JSON — XML/HTML (phần tử/
 * thuộc tính credential, cặp name-value/content của input/meta,
 * query trong href, comment/CDATA), khối YAML/TOML/INI/env/header
 * nhiều dòng, query/form/cookie nhiều cặp, PHP serialize, JWT và
 * PEM khóa riêng từng qua guard/strip nguyên văn vì chỉ JSON được
 * quét theo khóa. Scanner dưới đây chỉ nhận cấu trúc rõ ràng:
 * một dòng văn xuôi/nhật ký dạng khóa=giá trị đơn lẻ vẫn theo hợp
 * đồng redact nhật ký vòng 6, chữ credential trong văn xuôi HTML
 * (token=null, nhãn for=password, type=password rỗng, thuộc tính
 * data-token-count/cookie-consent/password-strength) không chặn
 * oan HTML toàn văn thật. Giá trị null/rỗng/[]/{} /đã redact là
 * lành tính; []/0/null/false của field nghiệp vụ giữ nguyên.
 * Strip thay đúng span giá trị bí mật bằng null, phần còn lại của
 * tài liệu giữ nguyên văn.
 *
 * mrqc r24 s4: họ dòng/cặp/URL còn sót của scanner trên — mapping
 * chỉ tách LF nên YAML/INI/env/HTTP header CRLF (chuẩn HTTP, config
 * Windows/.NET) và CR/LS/PS/NEL lọt nguyên vẹn; danh sách cặp chỉ
 * nhận ;/& không rỗng nên connection string .NET thật (khóa có
 * khoảng trắng Data Source/User Id, ; cuối, giá trị quote/brace),
 * cặp phẩy và logfmt/conninfo cách nhau khoảng trắng lách được;
 * mật khẩu URL userinfo (scheme://user:pass@host) chưa được xét.
 * Nay tách mọi ngắt dòng YAML, xét hợp của ba cách đọc cặp
 * (; /& , thêm phẩy, khoảng trắng — mỗi cách phải parse trọn chuỗi
 * nên văn xuôi/HTML không thành cặp), và quét userinfo theo
 * authority; credential null/rỗng và URL không mật khẩu giữ nguyên.
 */
type AltTextState = 'rot13' | 'reversed' | 'both' | null;

interface StructuredSecretSpan {
  start: number;
  end: number;
  replacement: string;
}

// mrqc r23 s4: dùng chung danh sách exact/metadata với khóa
// object thường (EXACT_CREDENTIAL_NAMES/BENIGN_NAME_SUFFIXES).
const STRUCTURED_BENIGN_SUFFIXES = new Set<string>(BENIGN_NAME_SUFFIXES);
const STRUCTURED_EXACT_CREDENTIALS = new Set<string>(EXACT_CREDENTIAL_NAMES);

function structuredNameSegments(name: string): string[] {
  // mrqc r53 s4: tên credential fullwidth (ＡｃｃｏｕｎｔＫｅｙ)
  // bị tách segment rỗng vì [^A-Za-z0-9] xóa chữ fullwidth,
  // dù khóa object cùng tên đã fold NFKD từ vòng 7; chỉ gấp
  // dải ASCII fullwidth về ASCII, giữ nguyên dấu tiếng Việt.
  return decodeHtmlEntities(name)
    .replace(/[\uFF01-\uFF5E]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
    )
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .map((segment) => foldSecretKey(segment))
    .filter((segment) => segment !== '');
}

function isStructuredCredentialName(name: string): boolean {
  const trimmed = name.trim();
  if (/^aria-/i.test(trimmed)) return false;
  // Chỉ nhận diện credential ở dạng plain (fold leet/homoglyph,
  // entity/percent/escape trong tên): biến thể rot13/đảo ngược của
  // khóa là cách đọc thay thế của cả chuỗi, xét ở lớp mã hóa —
  // nhận cả ở đây sẽ biến dạng TOML/YAML lành tính khi strip xét
  // ứng viên rot13 rồi mã hóa ngược giá trị null thành ahyy.
  let decoded = decodeHtmlEntities(trimmed);
  if (/%[0-9A-Fa-f]{2}/.test(decoded)) {
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // Percent không hợp lệ: xét nguyên văn.
    }
  }
  if (/\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2})/.test(decoded)) {
    decoded = decodeEscapes(decoded);
  }
  // mrqc r27 s4: cụm credential phi-Anh không có segment Latin
  // nào (密码/令牌) nên phải xét trước khi segments rỗng trả
  // false; metadata 密码长度/令牌类型 vẫn lành tính qua helper.
  if (
    hasNonEnglishCredentialTerm(trimmed) ||
    hasNonEnglishCredentialTerm(decoded)
  ) {
    return true;
  }
  const segments = structuredNameSegments(trimmed);
  if (segments.length === 0) return false;
  const joined = segments.join('');
  if (STRUCTURED_EXACT_CREDENTIALS.has(joined)) return true;
  // mrqc r23 s4: compound exact (otpCode/userPin/matKhauMoi) ở
  // container cấu trúc cũng là credential như khóa object thường.
  if (isExactCredentialName(trimmed)) return true;
  if (
    segments.length > 1 &&
    STRUCTURED_BENIGN_SUFFIXES.has(segments[segments.length - 1])
  ) {
    return false;
  }
  const folded = foldSecretKey(decoded);
  return SECRET_KEY_PARTS.some((part) => folded.includes(part));
}

function structuredValueNullish(raw: string, altState: AltTextState): boolean {
  let value = decodeHtmlEntities(raw).trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  const lower = value.toLowerCase();
  if (
    ['', 'null', 'undefined', 'none', 'nil', '~', '[]', '{}', '***',
      '[redacted]', '<redacted>',
      // mrqc r25 s4: cụm "không có" tiếng Việt/dấu gạch trong văn
      // xuôi cấu trúc (session: không có) là vắng mặt, không phải
      // giá trị bí mật.
      'không có', 'khong co', 'không ghi', 'chưa có', '—', '–', '-',
      'n/a'].includes(lower) ||
    // mrqc r53 s4: giá trị che sao/chấm tròn mọi độ dài
    // (AccountKey=********) là placeholder vắng mặt như ***
    // và P che sao của QR Wi-Fi vòng 52, không phải vật liệu.
    /^[*•·]{3,}$/.test(value)
  ) {
    return true;
  }
  if (altState === null) return false;
  const altLiteral = (word: string): string =>
    altState === 'rot13'
      ? rot13Text(word)
      : altState === 'reversed'
        ? [...word].reverse().join('')
        : [...rot13Text(word)].reverse().join('');
  return ['null', 'undefined', 'none', 'nil'].some(
    (word) => lower === altLiteral(word),
  );
}

/**
 * mrqc r24 s4: tách dòng theo mọi ngắt dòng YAML/HTTP — CRLF, CR,
 * LF, LS/PS (U+2028/U+2029), NEL (U+0085) — giữ offset gốc để
 * strip thay đúng span và giữ nguyên ngắt dòng lành tính. Trước
 * đây split('\n') để lại \r cuối dòng làm regex mapping không khớp
 * (`.` không ăn ký tự ngắt dòng) nên cả khối CRLF lọt nguyên vẹn.
 */
function splitStructuredLines(
  text: string,
): Array<{ line: string; start: number }> {
  const lines: Array<{ line: string; start: number }> = [];
  const breaks = /\r\n|\r|\n|\u2028|\u2029|\u0085/g;
  let start = 0;
  let match: RegExpExecArray | null;
  while ((match = breaks.exec(text)) !== null) {
    lines.push({ line: text.slice(start, match.index), start });
    start = match.index + match[0].length;
  }
  lines.push({ line: text.slice(start), start });
  return lines;
}

/**
 * Khối mapping nhiều dòng YAML/TOML/INI/env/header.
 *
 * mrqc r25 s4: giá trị tiếp nối còn sót — YAML khóa credential
 * rỗng rồi giá trị ở dòng thụt lề sau/block scalar |/>/danh sách
 * không thụt lề (strip vòng 24 chỉ thay dấu |, thân bí mật còn
 * nguyên), HTTP header gấp dòng (Authorization: Bearer rồi dòng
 * thụt lề chứa bí mật), dòng tiền tố diff (+/-)/quote (>)/bullet
 * (*) từng làm cả khối không khớp mapping. Nay tiền tố được nhận
 * diện và dòng tiếp nối thuộc về khóa trước: span credential bao
 * trọn giá trị + phần tiếp nối, strip thay bằng null giữ nguyên
 * tiền tố/ngắt dòng; khóa lành tính lồng nhau vẫn xét riêng từng
 * dòng nên token lồng dưới khóa lành tính không sót.
 */
function mappingBlockSpans(
  text: string,
  baseOffset: number,
  allowSingle: boolean,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const lines = splitStructuredLines(text);
  const nonEmpty = lines.filter(({ line }) => line.trim() !== '');
  if (nonEmpty.length < (allowSingle ? 1 : 2)) return [];
  const spans: StructuredSecretSpan[] = [];
  let mappingLines = 0;
  const linePattern =
    /^(\s*(?:[+>]\s?|[-*]\s+)?)(["']?)([\p{L}\p{N}_.\-/ ]+?)\2\s*([:=])\s*(.*)$/u;
  for (let idx = 0; idx < lines.length; idx += 1) {
    const { line, start } = lines[idx];
    const lineStart = baseOffset + start;
    const trimmed = line.trim();
    if (trimmed === '') continue;
    if (
      trimmed.startsWith('#') ||
      trimmed.startsWith(';') ||
      trimmed === '---' ||
      trimmed === '...' ||
      /^\[[^\]]+\]$/.test(trimmed)
    ) {
      continue;
    }
    const match = linePattern.exec(line);
    if (!match) {
      // Dòng tiếp nối thụt lề của YAML hoặc mục danh sách scalar.
      if (/^\s+\S/.test(line) || /^-\s+\S/.test(trimmed)) continue;
      return [];
    }
    mappingLines += 1;
    const key = match[3].trim();
    const rawValue = match[5];
    const credential = isStructuredCredentialName(key);
    const blockScalar = /^[|>][+-]?\d?\s*(?:#.*)?$/.test(rawValue.trim());
    // Dòng tiếp nối: thụt lề (giá trị dòng sau/block scalar/gấp
    // dòng) hoặc mục danh sách không thụt lề của khóa rỗng. Dòng
    // mapping lồng dưới khóa lành tính không bị nuốt — nó được xét
    // riêng ở vòng lặp chính.
    const contLines: Array<{ line: string; start: number }> = [];
    let contEnd = idx;
    for (let j = idx + 1; j < lines.length; j += 1) {
      const next = lines[j];
      const nextTrimmed = next.line.trim();
      if (nextTrimmed === '') {
        // Dòng trống trong block scalar/khóa rỗng: chỉ tiếp tục
        // khi dòng không trống kế tiếp vẫn thụt lề.
        if (!blockScalar && rawValue.trim() !== '') break;
        let k = j + 1;
        while (k < lines.length && lines[k].line.trim() === '') k += 1;
        if (k < lines.length && /^\s+\S/.test(lines[k].line)) {
          contEnd = j;
          continue;
        }
        break;
      }
      if (/^\s+\S/.test(next.line)) {
        if (nextTrimmed.startsWith('#') && !blockScalar) break;
        const nestedMapping = linePattern.test(next.line);
        if (
          nestedMapping &&
          !blockScalar &&
          (rawValue.trim() !== '' || !credential)
        ) {
          break;
        }
        contLines.push(next);
        contEnd = j;
        continue;
      }
      if (
        rawValue.trim() === '' &&
        /^-\s+\S/.test(nextTrimmed) &&
        !linePattern.test(nextTrimmed.slice(2))
      ) {
        contLines.push(next);
        contEnd = j;
        continue;
      }
      break;
    }
    idx = contEnd;
    if (!credential) continue;
    const contText = contLines.map(({ line: l }) => l.trim()).join(' ');
    const contSpanEnd =
      contLines.length > 0
        ? baseOffset +
          contLines[contLines.length - 1].start +
          contLines[contLines.length - 1].line.trimEnd().length
        : -1;
    const valueStartInLine = line.length - rawValue.length;
    if (blockScalar || rawValue.trim() === '') {
      if (contLines.length === 0) continue;
      if (structuredValueNullish(contText, altState)) continue;
      const first = contLines[0];
      const firstTrimmedStart =
        first.line.length - first.line.trimStart().length;
      spans.push({
        start: blockScalar
          ? lineStart + valueStartInLine +
            (rawValue.length - rawValue.trimStart().length)
          : baseOffset + first.start + firstTrimmedStart,
        end: contSpanEnd,
        replacement: 'null',
      });
      continue;
    }
    const quoted = /^(\s*)(["'])([\s\S]*?)\2\s*(?:#.*)?$/.exec(rawValue);
    let value = rawValue;
    let spanStart = lineStart + valueStartInLine;
    let spanEnd = lineStart + line.length;
    if (quoted) {
      value = quoted[3];
      spanStart += quoted[1].length + 1;
      spanEnd = spanStart + value.length;
    } else {
      const commentAt = rawValue.search(/\s+#/);
      const core = (commentAt === -1 ? rawValue : rawValue.slice(0, commentAt));
      value = core.trim();
      spanStart += core.length - core.trimStart().length;
      spanEnd = spanStart + value.length;
    }
    if (contLines.length > 0) {
      value = `${value} ${contText}`;
      if (quoted) spanStart -= 1; // bao cả dấu nháy mở
      spanEnd = contSpanEnd;
    }
    if (!structuredValueNullish(value, altState)) {
      spans.push({ start: spanStart, end: spanEnd, replacement: 'null' });
    }
  }
  return mappingLines > 0 ? spans : [];
}

interface PairSegment {
  part: string;
  start: number;
}

/**
 * mrqc r24 s4: tách đoạn cặp theo dấu phân cách, tôn trọng giá trị
 * quote/brace ngay sau `=` (connection string Password="a;b"/
 * Password={a;b} của ADO.NET) — dấu phân cách trong quote/brace
 * không tách đoạn. Đoạn rỗng (phân cách đầu/cuối/liên tiếp, dạng
 * thật của connection string/query) được caller bỏ qua.
 */
function splitPairSegments(
  text: string,
  separators: ReadonlySet<string>,
): PairSegment[] {
  const parts: PairSegment[] = [];
  let start = 0;
  let quote: string | null = null;
  let braceDepth = 0;
  let afterEquals = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote !== null) {
      if (ch === quote) quote = null;
      continue;
    }
    if (braceDepth > 0) {
      if (ch === '{') braceDepth += 1;
      else if (ch === '}') braceDepth -= 1;
      continue;
    }
    if (separators.has(ch)) {
      parts.push({ part: text.slice(start, i), start });
      start = i + 1;
      afterEquals = false;
      continue;
    }
    if (ch === '=') {
      afterEquals = true;
      continue;
    }
    if (afterEquals && (ch === ' ' || ch === '\t')) continue;
    if (afterEquals && (ch === '"' || ch === "'")) {
      quote = ch;
      afterEquals = false;
      continue;
    }
    if (afterEquals && ch === '{') {
      braceDepth = 1;
      afterEquals = false;
      continue;
    }
    afterEquals = false;
  }
  parts.push({ part: text.slice(start), start });
  return parts;
}

/**
 * Một đoạn `khóa=giá trị` của danh sách cặp; null nếu không đúng
 * dạng cặp. Khóa được có khoảng trắng đơn giữa các từ (Data
 * Source/User Id của connection string .NET, Access Token);
 * giá trị quote/brace lấy span bên trong, giá trị trần trim hai
 * đầu (được chứa khoảng trắng trong cách đọc phân cách ;/&/,).
 */
function pairSegmentSpan(
  { part, start }: PairSegment,
  baseOffset: number,
  altState: AltTextState,
): { span: StructuredSecretSpan | null } | null {
  const eq = part.indexOf('=');
  if (eq <= 0) return null;
  const rawKey = part.slice(0, eq).trim();
  if (
    !/^[\p{L}\p{N}_.\-/%+]+(?: [\p{L}\p{N}_.\-/%+]+)*$/u.test(rawKey)
  ) {
    return null;
  }
  let key = rawKey;
  try {
    key = decodeURIComponent(key.replace(/\+/g, ' '));
  } catch {
    // Khóa không phải percent-encoding hợp lệ: xét nguyên văn.
  }
  const rawValue = part.slice(eq + 1);
  const lead = rawValue.length - rawValue.trimStart().length;
  const core = rawValue.trim();
  let value = core;
  let valueStart = start + eq + 1 + lead;
  let valueEnd = valueStart + core.length;
  if (
    core.length >= 2 &&
    ((core.startsWith('"') && core.endsWith('"')) ||
      (core.startsWith("'") && core.endsWith("'")) ||
      (core.startsWith('{') && core.endsWith('}')))
  ) {
    value = core.slice(1, -1);
    valueStart += 1;
    valueEnd -= 1;
  }
  let decoded = value;
  try {
    decoded = decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    // Giá trị nguyên văn.
  }
  if (
    isStructuredCredentialName(key) &&
    !structuredValueNullish(decoded, altState)
  ) {
    return {
      span: {
        start: baseOffset + valueStart,
        end: baseOffset + valueEnd,
        replacement: 'null',
      },
    };
  }
  return { span: null };
}

/** Cách đọc phân cách ;/& (query/form/cookie/connection string). */
function delimitedPairSpans(
  text: string,
  baseOffset: number,
  allowSingle: boolean,
  altState: AltTextState,
  separators: ReadonlySet<string>,
): StructuredSecretSpan[] {
  const segments = splitPairSegments(text, separators).filter(
    ({ part }) => part.trim() !== '',
  );
  if (segments.length < (allowSingle ? 1 : 2)) return [];
  const spans: StructuredSecretSpan[] = [];
  for (const segment of segments) {
    const parsed = pairSegmentSpan(segment, baseOffset, altState);
    if (parsed === null) return [];
    if (parsed.span !== null) spans.push(parsed.span);
  }
  return spans;
}

/**
 * mrqc r24 s4: cách đọc khoảng trắng — logfmt (level=info
 * token=... px=0, msg="hello world") và conninfo PostgreSQL
 * (host=... password=...). Mọi token phải là cặp khóa=giá trị
 * (khóa không khoảng trắng, giá trị quote/brace hoặc không khoảng
 * trắng) và chuỗi một dòng, nên văn xuôi/dòng log có tiền tố
 * thời gian không thành danh sách cặp.
 */
function whitespacePairSpans(
  text: string,
  baseOffset: number,
  allowSingle: boolean,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (/[\r\n\u2028\u2029\u0085]/.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  let pairs = 0;
  let i = 0;
  while (i < text.length) {
    while (i < text.length && (text[i] === ' ' || text[i] === '\t')) i += 1;
    if (i >= text.length) break;
    const tokenStart = i;
    const keyMatch = /^[\p{L}\p{N}_.\-/%+]+=/u.exec(text.slice(i));
    if (!keyMatch) return [];
    i += keyMatch[0].length;
    const opener = text[i];
    if (opener === '"' || opener === "'" || opener === '{') {
      const closer = opener === '{' ? '}' : opener;
      const close = text.indexOf(closer, i + 1);
      if (close === -1) return [];
      i = close + 1;
      if (i < text.length && text[i] !== ' ' && text[i] !== '\t') return [];
    } else {
      // Giá trị trần dừng ở ;/& để cách đọc khoảng trắng không
      // nuốt dấu phân cách của cách đọc ;/& (session=X; xm=A).
      while (
        i < text.length &&
        text[i] !== ' ' && text[i] !== '\t' &&
        text[i] !== ';' && text[i] !== '&'
      ) {
        i += 1;
      }
    }
    const parsed = pairSegmentSpan(
      { part: text.slice(tokenStart, i), start: tokenStart },
      baseOffset,
      altState,
    );
    if (parsed === null) return [];
    pairs += 1;
    if (parsed.span !== null) spans.push(parsed.span);
  }
  return pairs >= (allowSingle ? 1 : 2) ? spans : [];
}

/**
 * mrqc r25 s4: danh sách cặp khóa:giá trị — phân cách ;/, hoặc
 * khoảng trắng (xm: A, token: ..., px: 0). Khóa bắt buộc dạng
 * tên field ASCII không khoảng trắng ở mọi đoạn nên văn xuôi
 * tiếng Việt có dấu hai chấm/phẩy không thành danh sách cặp;
 * giá trị credential null/không có giữ nguyên.
 */
function colonPairSpans(
  text: string,
  baseOffset: number,
  allowSingle: boolean,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (/[\r\n\u2028\u2029\u0085]/.test(text)) return [];
  const minPairs = allowSingle ? 1 : 2;
  const parseSegment = (
    part: string,
    start: number,
  ): { span: StructuredSecretSpan | null } | null => {
    const match = /^(\s*)([A-Za-z][A-Za-z0-9_.\-]*)\s*:\s*(\S[\s\S]*?)\s*$/.exec(part);
    if (!match) return null;
    const key = match[2];
    let value = match[3];
    let valueStart = start + part.trimEnd().length - value.length;
    let valueEnd = valueStart + value.length;
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
      valueStart += 1;
      valueEnd -= 1;
    }
    if (
      isStructuredCredentialName(key) &&
      !structuredValueNullish(value, altState)
    ) {
      return {
        span: {
          start: baseOffset + valueStart,
          end: baseOffset + valueEnd,
          replacement: 'null',
        },
      };
    }
    return { span: null };
  };
  const spans: StructuredSecretSpan[] = [];
  for (const separators of [new Set([';']), new Set([','])]) {
    const segments = splitPairSegments(text, separators).filter(
      ({ part }) => part.trim() !== '',
    );
    if (segments.length < minPairs) continue;
    const reading: StructuredSecretSpan[] = [];
    let ok = true;
    for (const segment of segments) {
      const parsed = parseSegment(segment.part, segment.start);
      if (parsed === null) {
        ok = false;
        break;
      }
      if (parsed.span !== null) reading.push(parsed.span);
    }
    if (ok) spans.push(...reading);
  }
  // Cách đọc khoảng trắng: khóa: giá-trị-một-token lặp lại, phải
  // tiêu thụ trọn chuỗi (xm: A token: ... px: 0).
  const trimmed = text.trim();
  const trimOffset = text.length - text.trimStart().length;
  const spacePattern = /([A-Za-z][A-Za-z0-9_.\-]*):\s+(\S+)(?:\s+|$)/g;
  const spaceSpans: StructuredSecretSpan[] = [];
  let pairs = 0;
  let consumed = 0;
  let match: RegExpExecArray | null;
  while ((match = spacePattern.exec(trimmed)) !== null) {
    if (match.index !== consumed) break;
    consumed = match.index + match[0].length;
    pairs += 1;
    // Giá trị dính dấu phân cách của cách đọc ;/, (token: X,) —
    // dấu cuối không thuộc giá trị, span/nullish xét phần lõi.
    const value = match[2].replace(/[,;]+$/, '');
    if (
      isStructuredCredentialName(match[1]) &&
      !structuredValueNullish(value, altState)
    ) {
      const valueStart = trimOffset + match.index + match[0].indexOf(value);
      spaceSpans.push({
        start: baseOffset + valueStart,
        end: baseOffset + valueStart + value.length,
        replacement: 'null',
      });
    }
  }
  if (pairs >= minPairs && consumed >= trimmed.length) {
    spans.push(...spaceSpans);
  }
  return spans;
}

/**
 * Danh sách cặp query/form/cookie/connection-string/logfmt toàn
 * chuỗi (hoặc đoạn query). mrqc r24 s4: hợp của ba cách đọc phân
 * cách — ;/& như cũ, thêm phẩy, khoảng trắng — mỗi cách phải parse
 * trọn chuỗi mới tính, nên giá trị lành tính chứa phẩy trong query
 * (q=a,b&token=...) vẫn theo cách đọc ;/& và văn xuôi không lọt
 * thành cặp; trùng span giữa các cách được dedupe ở caller.
 * mrqc r25 s4: thêm phân cách pipe (a=b|token=...|px=0) và cặp
 * khóa:giá trị (colonPairSpans).
 */
function pairListSpans(
  text: string,
  baseOffset: number,
  allowSingle: boolean,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (text.trim() === '' || /[<>]/.test(text)) return [];
  return [
    ...delimitedPairSpans(
      text, baseOffset, allowSingle, altState, new Set([';', '&']),
    ),
    ...delimitedPairSpans(
      text, baseOffset, allowSingle, altState, new Set([';', '&', ',']),
    ),
    ...delimitedPairSpans(
      text, baseOffset, allowSingle, altState, new Set(['|']),
    ),
    ...delimitedPairSpans(
      text, baseOffset, allowSingle, altState, new Set([';', '&', '|']),
    ),
    ...whitespacePairSpans(text, baseOffset, allowSingle, altState),
    ...colonPairSpans(text, baseOffset, allowSingle, altState),
  ];
}

/**
 * mrqc r24 s4: mật khẩu trong URL userinfo — authority
 * `user:pass@host` của scheme:// hoặc // (protocol-relative ở
 * href/toàn chuỗi). Chỉ xét phần authority (trước /?# đầu tiên)
 * nên port (example.com:8080), @ trong path và mailto: không
 * chặn oan; userinfo không mật khẩu hoặc mật khẩu null/rỗng/
 * đã redact giữ nguyên.
 */
function authorityUserinfoSpan(
  authority: string,
  authorityOffset: number,
  altState: AltTextState,
): StructuredSecretSpan | null {
  const at = authority.lastIndexOf('@');
  if (at <= 0) return null;
  const userinfo = authority.slice(0, at);
  const colon = userinfo.indexOf(':');
  if (colon === -1) return null;
  const password = userinfo.slice(colon + 1);
  let decoded = password;
  try {
    decoded = decodeURIComponent(password);
  } catch {
    // Mật khẩu nguyên văn.
  }
  if (structuredValueNullish(decoded, altState)) return null;
  return {
    start: authorityOffset + colon + 1,
    end: authorityOffset + at,
    replacement: 'null',
  };
}

/** Mọi URL scheme://user:pass@host trong văn bản (kể cả href). */
function urlUserinfoSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  const pattern = /[a-z][a-z0-9+.-]*:\/\/[^\s<>"'/?#]+/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const authorityAt = match[0].indexOf('://') + 3;
    const span = authorityUserinfoSpan(
      match[0].slice(authorityAt),
      match.index + authorityAt,
      altState,
    );
    if (span !== null) spans.push(span);
  }
  return spans;
}

/** Query/fragment của URL toàn chuỗi hoặc giá trị thuộc tính href. */
function urlQuerySpans(
  text: string,
  baseOffset: number,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const trimmed = text.trim();
  if (trimmed === '' || /\s/.test(trimmed)) return [];
  const trimOffset = text.length - text.trimStart().length;
  // mrqc r24 s4: userinfo của URL toàn chuỗi/href, kể cả
  // protocol-relative //user:pass@host không có scheme.
  const userinfoSpans: StructuredSecretSpan[] = [];
  const schemeMatch = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.exec(trimmed);
  if (schemeMatch) {
    const authority = trimmed
      .slice(schemeMatch[0].length)
      .split(/[/?#]/, 1)[0];
    const span = authorityUserinfoSpan(
      authority,
      baseOffset + trimOffset + schemeMatch[0].length,
      altState,
    );
    if (span !== null) userinfoSpans.push(span);
  }
  if (!/[?#]/.test(trimmed) || !trimmed.includes('=')) return userinfoSpans;
  if (
    !trimmed.includes('://') &&
    !trimmed.startsWith('/') &&
    !trimmed.startsWith('?') &&
    !trimmed.startsWith('#') &&
    !/^[a-z][a-z0-9+.-]*:/i.test(trimmed)
  ) {
    return userinfoSpans;
  }
  const spans: StructuredSecretSpan[] = [...userinfoSpans];
  for (const marker of ['?', '#']) {
    let at = trimmed.indexOf(marker);
    while (at !== -1) {
      const rest = trimmed.slice(at + 1);
      const end = rest.search(/[?#]/);
      const query = end === -1 ? rest : rest.slice(0, end);
      spans.push(
        ...pairListSpans(query, baseOffset + trimOffset + at + 1, true, altState),
      );
      at = trimmed.indexOf(marker, at + 1);
    }
  }
  return spans;
}

function phpSerializeSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  const pattern =
    /s:\d+:"([^"]*)";(s:\d+:"([^"]*)";|[ibd]:[^;{}]*;|N;)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (!isStructuredCredentialName(match[1])) continue;
    const value = match[2] === 'N;' ? 'null' : (match[3] ?? match[2]);
    if (structuredValueNullish(value, altState)) continue;
    const valueStart = match.index + match[0].length - match[2].length;
    spans.push({
      start: valueStart,
      end: match.index + match[0].length,
      replacement: 's:4:"null";',
    });
  }
  return spans;
}

/**
 * mrqc r34 s4: khóa riêng PGP/PEM thiếu END — PEM đầy đủ
 * BEGIN...END PRIVATE KEY đã đóng vòng 21 nhưng bản cắt cụt
 * (log cắt dòng, copy thiếu đuôi, END lệch nhãn/thiếu gạch/chữ
 * thường, PGP PRIVATE KEY BLOCK, OPENSSH/ENCRYPTED, header armor
 * Version/Comment/Proc-Type/DEK-Info + thân base64, checksum
 * =xxxx) từng lọt nguyên vẹn vì regex cũ đòi cặp BEGIN/END khớp.
 * Nay marker BEGIN ... PRIVATE KEY (3+ gạch, nhãn tiền tố tùy ý,
 * BLOCK tùy chọn, thiếu gạch đuôi vẫn xét) kèm vật liệu thân
 * armor là span bí mật: token thân base64 (chữ+số/hỗn hợp hoa
 * thường/hoa dài/+/=/checksum, dòng tiếp nối dài), header
 * Proc-Type/DEK-Info (IV) tự thân là vật liệu, Comment chứa
 * token vật liệu cũng vậy; END biến thể ngay sau thân được nuốt
 * vào span, cặp BEGIN/END khớp cũ giữ nguyên kể cả thân rỗng/
 * placeholder. Marker trần, thân null/[]/0/false/placeholder/
 * văn xuôi thường, PUBLIC KEY/CERTIFICATE/PGP PUBLIC KEY BLOCK
 * giữ nguyên; span đúng phần armor để strip giữ văn xuôi quanh.
 */
const PEM_NON_MATERIAL_TOKENS = new Set([
  'null', 'undefined', 'none', 'nil', 'redacted', 'masked',
  'hidden', 'placeholder', 'example', 'sample', 'changeme',
  'yourprivatekeyhere', 'yourkeyhere', 'privatekeyhere',
  'insertkeyhere', 'privatekey', 'publickey', 'header',
  'footer', 'marker',
]);

function pemBodyTokenMaterial(token: string): boolean {
  const normalized = token.replace(/[_-]+/g, '').toLowerCase();
  if (PEM_NON_MATERIAL_TOKENS.has(normalized)) return false;
  if (/^x{4,}$/i.test(token)) return false;
  if (token.length >= 20) return true;
  if (token.length >= 4 && /[A-Za-z]/.test(token) && /\d/.test(token)) {
    return true;
  }
  if (token.length >= 6 && /[+/=]/.test(token)) return true;
  if (
    token.length >= 6 &&
    /[a-z]/.test(token) &&
    /[A-Z]/.test(token)
  ) {
    return true;
  }
  return /^[A-Z]{8,}$/.test(token);
}

/**
 * mrqc r35 s4: PGP MESSAGE — residual vòng 34, armor thư mã hóa
 * BEGIN PGP MESSAGE (đầy đủ/cắt cụt thiếu END/header Version-
 * Comment + thân base64/checksum, END lệch nhãn) dùng chung
 * logic vật liệu thân với khóa riêng vòng 34; marker trần, thân
 * null/[]/0/false/placeholder/văn xuôi, PGP PUBLIC KEY BLOCK và
 * PGP SIGNED MESSAGE/SIGNATURE công khai giữ nguyên.
 */
function armorSpans(
  text: string,
  kind: 'private-key' | 'pgp-message',
): StructuredSecretSpan[] {
  if (kind === 'private-key' ? !/private/i.test(text) : !/pgp/i.test(text)) {
    return [];
  }
  const spans: StructuredSecretSpan[] = [];
  const beginPattern =
    kind === 'private-key'
      ? /-{3,}BEGIN[ \t_-]+(?:[A-Za-z0-9]+[ \t_-]+){0,3}?PRIVATE[ \t_-]+KEY(?:[ \t_-]+BLOCK)?[ \t]*-*/gi
      : /-{3,}BEGIN[ \t_-]+PGP[ \t_-]+MESSAGE[ \t]*-*/gi;
  const endPattern =
    kind === 'private-key'
      ? /^-{3,}END[ \t_-]+(?:[A-Za-z0-9]+[ \t_-]+){0,3}?(?:KEY|BLOCK|CERTIFICATE)(?:[ \t_-]+BLOCK)?[ \t]*-*/i
      : /^-{3,}END[ \t_-]+(?:[A-Za-z0-9]+[ \t_-]+){0,3}?(?:MESSAGE|KEY|BLOCK)(?:[ \t_-]+BLOCK)?[ \t]*-*/i;
  const headerPattern =
    /^(Proc-Type|DEK-Info|Version|Comment|Charset|Hash)[ \t]*:[^\r\n]*?(?=\\r\\n|\\n|\\r|\r|\n|$)/i;
  let match: RegExpExecArray | null;
  let coveredUntil = -1;
  while ((match = beginPattern.exec(text)) !== null) {
    if (match.index < coveredUntil) continue;
    let at = match.index + match[0].length;
    let spanEnd = at;
    let material = false;
    for (;;) {
      const separator =
        /^(?:[ \t\r\n\u2028\u2029\u0085]|\\r\\n|\\n|\\r)+/.exec(
          text.slice(at),
        );
      const probeAt = at + (separator?.[0].length ?? 0);
      const rest = text.slice(probeAt);
      const endMarker = endPattern.exec(rest);
      if (endMarker !== null) {
        // Cặp BEGIN/END (kể cả END lệch nhãn/thiếu gạch) tự thân
        // là armor khóa riêng như regex vòng 21, thân rỗng cũng vậy.
        material = true;
        spanEnd = probeAt + endMarker[0].length;
        break;
      }
      const header = headerPattern.exec(rest);
      if (header !== null) {
        const name = header[1].toLowerCase();
        if (name === 'proc-type' || name === 'dek-info') {
          material = true;
        } else if (
          name === 'comment' &&
          header[0]
            .slice(header[0].indexOf(':') + 1)
            .split(/[^A-Za-z0-9+/=_-]+/)
            .some((token) => pemBodyTokenMaterial(token))
        ) {
          material = true;
        }
        spanEnd = probeAt + header[0].length;
        at = spanEnd;
        continue;
      }
      const token = /^=?[A-Za-z0-9+/][A-Za-z0-9+/=_-]*/.exec(rest);
      if (token === null) break;
      // Token đầu phải là vật liệu thật (marker trần/thân vắng
      // mặt/placeholder/văn xuôi giữ nguyên); dòng thân tiếp nối
      // dài được nuốt kể cả khi tự thân chưa đủ dấu hiệu base64.
      const continuation =
        material &&
        token[0].length >= 8 &&
        !PEM_NON_MATERIAL_TOKENS.has(
          token[0].replace(/[_-]+/g, '').toLowerCase(),
        );
      if (!pemBodyTokenMaterial(token[0]) && !continuation) break;
      material = true;
      spanEnd = probeAt + token[0].length;
      at = spanEnd;
    }
    if (!material) {
      // Thân placeholder/không parse được nhưng có END khớp phía
      // sau: giữ hành vi vòng 21, span trọn cặp BEGIN...END.
      const pair = (
        kind === 'private-key'
          ? /-----END [A-Z0-9 ]*PRIVATE KEY-----/
          : /-----END PGP MESSAGE-----/
      ).exec(text.slice(at));
      if (pair === null) continue;
      spanEnd = at + pair.index + pair[0].length;
    }
    spans.push({
      start: match.index,
      end: spanEnd,
      replacement: 'null',
    });
    coveredUntil = spanEnd;
  }
  return spans;
}

function privateKeyArmorSpans(text: string): StructuredSecretSpan[] {
  return armorSpans(text, 'private-key');
}

function pgpMessageArmorSpans(text: string): StructuredSecretSpan[] {
  return armorSpans(text, 'pgp-message');
}

function jwtAndPemSpans(text: string): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [
    ...privateKeyArmorSpans(text),
    // mrqc r35 s4: armor PGP MESSAGE như khóa riêng vòng 34.
    ...pgpMessageArmorSpans(text),
  ];
  let match: RegExpExecArray | null;
  const jwt = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
  while ((match = jwt.exec(text)) !== null) {
    const [header, payload] = match[0].split('.');
    const decodeJson = (segment: string): unknown => {
      try {
        const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
        const binary = atob(
          normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='),
        );
        return JSON.parse(
          bytesToUtf8(Uint8Array.from(binary, (ch) => ch.charCodeAt(0))) ?? '',
        ) as unknown;
      } catch {
        return null;
      }
    };
    const headerJson = decodeJson(header) as { alg?: unknown } | null;
    const payloadJson = decodeJson(payload);
    if (
      headerJson !== null &&
      typeof headerJson === 'object' &&
      typeof headerJson.alg === 'string' &&
      payloadJson !== null &&
      typeof payloadJson === 'object'
    ) {
      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r37 s4: token vendor tiền tố cố định trần — residual
 * vòng 36. Token thật của hãng (GitHub ghp_/github_pat_,
 * GitLab glpat-, AWS AKIA/ASIA, Stripe sk_live/rk_live/whsec_,
 * OpenAI/Anthropic sk-proj-/sk-ant-, Slack xoxb-/xapp-,
 * Google AIza/ya29., SendGrid SG., npm_/pypi-/dop_v1_/hf_/
 * shpat_/sq0atp-/AGE-SECRET-KEY-1/hvs./lin_api_/secret_/
 * glsa_/sbp_/SK hex/key- hex/dp.st./sntrys_) nằm dưới khóa
 * lành tính/giữa văn xuôi không kèm tên credential nào nên
 * scanner tên khóa/cặp cho qua nguyên vẹn. Nhận diện theo
 * tiền tố + độ dài/charset tối thiểu của từng hãng, biên trái
 * không phải ký tự từ/gạch để từ ghép (task-force/risk-...)
 * không khớp; khóa công khai pk_live/pk_test, tiền tố trần/
 * thân ngắn, placeholder thân lặp một ký tự hoặc chứa
 * EXAMPLE/PLACEHOLDER/REDACTED giữ nguyên. Thân hex thuần
 * phải trộn chữ số + a-f, thân sk- phải trộn số + chữ hoa để
 * slug/mã định danh lành tính không bị chặn oan.
 */
const VENDOR_TOKEN_HINT =
  /gh[pousr]_|github_pat_|glpat-|AKIA|ASIA|ABIA|ACCA|(?:sk|rk)_(?:live|test)_|whsec_|sk-|xox[baprs]-|xapp-|AIza|ya29\.|SG\.|npm_|pypi-|do[oprt]_v1_|hf_|shp(?:at|ca|pa|ss)_|sq0(?:atp|csp)-|AGE-SECRET-KEY-1|hv[sb]\.|lin_api_|secret_|glsa_|sbp_|SK[0-9a-f]|key-|dp\.(?:st|sa|ct|scim|audit)\.|sntrys_/;
const VENDOR_TOKEN_PATTERN =
  /(?<![A-Za-z0-9_-])(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,}|glpat-[A-Za-z0-9_-]{20,}|(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}(?![0-9A-Z])|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}|whsec_[A-Za-z0-9]{16,}|sk-(?:proj-|ant-api03-)?[A-Za-z0-9_-]{32,}|xox[baprs]-[A-Za-z0-9-]{10,}|xapp-[0-9]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|ya29\.[0-9A-Za-z_-]{20,}|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}|npm_[A-Za-z0-9]{36,}|pypi-[A-Za-z0-9_-]{32,}|do[oprt]_v1_[0-9a-f]{64}|hf_[A-Za-z0-9]{34,}|shp(?:at|ca|pa|ss)_[0-9a-fA-F]{32,}|sq0(?:atp|csp)-[A-Za-z0-9_-]{22,}|AGE-SECRET-KEY-1[0-9A-Z]{58,}|hv[sb]\.[A-Za-z0-9_-]{24,}|lin_api_[A-Za-z0-9]{32,}|secret_[A-Za-z0-9]{43,}|glsa_[A-Za-z0-9_-]{32,}|sbp_[0-9a-f]{40,}|SK[0-9a-f]{32}(?![0-9a-f])|key-[0-9a-f]{32}(?![0-9a-f])|dp\.(?:st|sa|ct|scim|audit)\.[A-Za-z0-9_-]{20,}|sntrys_[A-Za-z0-9_=-]{20,})/g;

function vendorTokenMaterial(token: string): boolean {
  if (/EXAMPLE|PLACEHOLDER|REDACTED/i.test(token)) return false;
  const body = token.replace(/^[^A-Za-z0-9]+/, '');
  // Placeholder thân lặp một ký tự (ghp_xxxx..., sk_live_xxxx).
  if (/(.)\1{15,}/.test(token)) return false;
  if (/^(?:do[oprt]_v1_|shp(?:at|ca|pa|ss)_|sbp_|SK|key-)/.test(token)) {
    return /[0-9]/.test(body) && /[a-fA-F]/.test(body);
  }
  if (token.startsWith('sk-')) {
    return /[0-9]/.test(token) && /[A-Z]/.test(token);
  }
  if (/^(?:AKIA|ASIA|ABIA|ACCA)/.test(token)) {
    return /[0-9]/.test(token.slice(4));
  }
  return true;
}

function vendorTokenSpans(text: string): StructuredSecretSpan[] {
  if (!VENDOR_TOKEN_HINT.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  VENDOR_TOKEN_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = VENDOR_TOKEN_PATTERN.exec(text)) !== null) {
    if (!vendorTokenMaterial(match[0])) continue;
    spans.push({
      start: match.index,
      end: match.index + match[0].length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r46 s4: khóa riêng bech32 trần — residual vòng 45
 * ("WireGuard/nsec trần"). Nostr nsec (32 byte) + ncryptsec
 * NIP-49 (91 byte: version 0x02 + log_n 1..22 + salt 16 +
 * nonce 24 + security byte 0..2 + ciphertext 48), age hậu
 * lượng tử AGE-SECRET-KEY-PQ-1 (seed 32 byte; bản X25519 vòng
 * 37 không khớp vì "-PQ-" chen giữa) và khóa ký Cardano CIP-5
 * hrp *_sk (32/64 byte)/*_xsk (64/96/128 byte) nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn. Nhận diện theo
 * hrp bí mật + checksum bech32 polymod BIP-173 + đúng độ dài/
 * cấu trúc payload từng họ, kể cả hoa/thường/lẫn hoa thường
 * (hạ thường để kiểm checksum), xuống dòng thụt lề và nhóm
 * khoảng trắng kiểu hiển thị (thử ứng viên dài nhất xuống ngắn
 * nhất nên từ văn xuôi sau khóa không nuốt mất span đúng).
 * Khóa công khai cùng hệ (npub/note/addr/stake/*_vk/*_xvk/
 * age1), nhắc tên hrp, checksum sai, sai độ dài, payload toàn
 * 0/một byte lặp và ncryptsec sai version/log_n/security
 * giữ nguyên. Residual: mnemonic BIP39, khóa hex trần mơ hồ,
 * WireGuard trần (mơ hồ khóa công khai), KDB 1.x, BKS/UBER,
 * Bitwarden type 0/3/4, Salted stream-cipher, os_crypt
 * plaintext dưới 8 byte, bech32 checksum sai/cắt cụt.
 */
const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';

function bech32SecretPayload(hrp: string, data: string): boolean {
  // data đã hạ thường, chỉ gồm charset bech32, gồm 6 ký tự
  // checksum cuối.
  if (data.length < 58 || data.length > 220) return false;
  const values: number[] = [];
  for (const ch of data) {
    const value = BECH32_CHARSET.indexOf(ch);
    if (value < 0) return false;
    values.push(value);
  }
  let chk = 1;
  const polymodStep = (value: number) => {
    const gen = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ value;
    for (let i = 0; i < 5; i += 1) {
      if ((top >> i) & 1) chk ^= gen[i];
    }
  };
  for (const ch of hrp) polymodStep(ch.charCodeAt(0) >> 5);
  polymodStep(0);
  for (const ch of hrp) polymodStep(ch.charCodeAt(0) & 31);
  for (const value of values) polymodStep(value);
  if (chk !== 1) return false;
  // Giải 5-bit -> 8-bit chặt: bit đệm cuối phải < 5 và toàn 0.
  const bytes: number[] = [];
  let acc = 0;
  let bits = 0;
  for (const value of values.slice(0, -6)) {
    acc = (acc << 5) | value;
    bits += 5;
    while (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 0xff);
    }
  }
  if (bits >= 5 || ((acc << (8 - bits)) & 0xff) !== 0) return false;
  const material = (from: number) =>
    !bytes.slice(from).every((byte) => byte === bytes[from]);
  if (hrp === 'nsec' || hrp === 'age-secret-key-pq-') {
    return bytes.length === 32 && material(0);
  }
  if (hrp === 'ncryptsec') {
    return (
      bytes.length === 91 &&
      bytes[0] === 0x02 &&
      bytes[1] >= 1 &&
      bytes[1] <= 22 &&
      bytes[42] <= 2 &&
      material(2)
    );
  }
  // mrqc r78 s4: Sui suiprivkey — byte cờ scheme (0x00
  // Ed25519/0x01 secp256k1/0x02 secp256r1) + 32 byte khóa.
  if (hrp === 'suiprivkey') {
    return bytes.length === 33 && bytes[0] <= 2 && material(1);
  }
  if (hrp.endsWith('_xsk')) {
    return [64, 96, 128].includes(bytes.length) && material(0);
  }
  if (hrp.endsWith('_sk')) {
    return [32, 64].includes(bytes.length) && material(0);
  }
  return false;
}

function bech32SecretSpans(text: string): StructuredSecretSpan[] {
  if (
    !/nsec1|ncryptsec1|age-secret-key-pq-1|suiprivkey1|_(?:xsk|sk)1/i.test(text)
  ) {
    return [];
  }
  const spans: StructuredSecretSpan[] = [];
  const hrpPattern =
    /(?<![A-Za-z0-9_-])(ncryptsec|nsec|age-secret-key-pq-|suiprivkey|[A-Za-z][A-Za-z0-9_]*_(?:xsk|sk))1/gi;
  let match: RegExpExecArray | null;
  while ((match = hrpPattern.exec(text)) !== null) {
    const start = match.index;
    const hrp = match[1].toLowerCase();
    let pos = start + match[0].length;
    // Thu các đoạn charset liên tục cách nhau xuống dòng thụt
    // lề hoặc một khoảng trắng/tab (nhóm hiển thị); ứng viên
    // được thử từ dài nhất xuống để văn xuôi kề sau không che
    // span khóa đúng.
    const chunkEnds: number[] = [];
    let dataLength = 0;
    while (chunkEnds.length < 64 && dataLength <= 220) {
      const chunkStart = pos;
      while (
        pos < text.length &&
        BECH32_CHARSET.includes(text[pos].toLowerCase())
      ) {
        pos += 1;
      }
      if (pos === chunkStart) break;
      dataLength += pos - chunkStart;
      chunkEnds.push(pos);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)[ \t]*|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      const next = pos + separator[0].length;
      if (
        next >= text.length ||
        !BECH32_CHARSET.includes(text[next].toLowerCase())
      ) {
        break;
      }
      pos = next;
    }
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      const end = chunkEnds[i];
      const data = text
        .slice(start + match[0].length, end)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '')
        .toLowerCase();
      if (bech32SecretPayload(hrp, data)) {
        spans.push({ start, end, replacement: 'null' });
        hrpPattern.lastIndex = Math.max(hrpPattern.lastIndex, end);
        break;
      }
    }
  }
  return spans;
}

/**
 * mrqc r78 s4: khóa riêng Aptos AIP-80 trần
 * (ed25519-priv-/secp256k1-priv-/secp256r1-priv- + 0x tùy
 * chọn + đúng 64 hex) cùng họ Move-chain với Sui suiprivkey
 * ở bech32SecretPayload trên — nằm dưới khóa lành tính/giữa
 * văn xuôi từng lọt nguyên vẹn. Địa chỉ công khai 0x<64 hex>,
 * khóa công khai -pub-, nhắc tên định dạng, sai độ dài hex và
 * placeholder một byte lặp/toàn 0 giữ nguyên. Residual: Sui
 * legacy base64 44 ký tự không đệm và Aptos multi-key/hex
 * trần không tiền tố (mơ hồ hash cùng hình).
 */
function aptosPrivateKeySpans(text: string): StructuredSecretSpan[] {
  if (!/-priv-/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const pattern =
    /(?<![A-Za-z0-9_-])(?:ed25519|secp256k1|secp256r1)-priv-(?:0x)?([0-9a-fA-F]{64})(?![0-9a-fA-F])/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const hex = match[1].toLowerCase();
    const firstByte = hex.slice(0, 2);
    // Placeholder một byte lặp (kể cả toàn 0) không phải vật liệu.
    let repeated = true;
    for (let i = 2; i < hex.length; i += 2) {
      if (hex.slice(i, i + 2) !== firstByte) {
        repeated = false;
        break;
      }
    }
    if (repeated) continue;
    spans.push({
      start: match.index,
      end: match.index + match[0].length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r79 s4: khóa bí mật NEAR trần — định dạng keypair NEAR
 * dùng chung tiền tố đường cong cho khóa công khai lẫn bí mật,
 * phân biệt bằng độ dài payload base58: ed25519: + 64 byte
 * (32 byte seed + 32 byte khóa công khai) là bí mật, 32 byte
 * là công khai; secp256k1: + 32 byte là bí mật, 64 byte là
 * công khai. Dạng bí mật dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn. Nhận diện theo tiền tố (kể cả viết hoa)
 * + giải base58 đúng độ dài bí mật từng họ + vật liệu thật
 * (không toàn 0/một byte lặp), kể cả xuống dòng thụt lề/nhóm
 * khoảng trắng (thử ứng viên dài nhất xuống ngắn nhất như
 * bech32 vòng 46 nên từ văn xuôi sau khóa không nuốt span
 * đúng). Khóa công khai cùng tiền tố, nhắc tên định dạng, sai
 * độ dài payload, ký tự ngoài bảng base58 và placeholder giữ
 * nguyên. Residual: base58 trần không tiền tố đường cong (mơ
 * hồ chữ ký 64 byte cùng hình), khóa NEAR hex/JSON keystore
 * có mật khẩu, passphrase tự do.
 */
function nearSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/(?:ed25519|secp256k1):/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern = /(?<![A-Za-z0-9_-])(ed25519|secp256k1):/gi;
  const isBase58 = (ch: string) =>
    /[1-9A-HJ-NP-Za-km-z]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    const secretLength =
      match[1].toLowerCase() === 'ed25519' ? 64 : 32;
    let pos = start + match[0].length;
    // Thu các đoạn base58 liên tục cách nhau xuống dòng thụt
    // lề hoặc một khoảng trắng/tab (nhóm hiển thị).
    const chunkEnds: number[] = [];
    let bodyLength = 0;
    while (chunkEnds.length < 64 && bodyLength <= 96) {
      const chunkStart = pos;
      while (pos < text.length && isBase58(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)[ \t]*|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBase58(text[next])) break;
      pos = next;
    }
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      const end = chunkEnds[i];
      const body = text
        .slice(start + match[0].length, end)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      const decoded = base58Decode(body);
      if (
        decoded !== null &&
        decoded.length === secretLength &&
        !decoded.every((byte) => byte === decoded[0])
      ) {
        spans.push({ start, end, replacement: 'null' });
        prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, end);
        break;
      }
    }
  }
  return spans;
}

/**
 * mrqc r80 s4: khóa Tailscale trần — auth key/API access
 * token/OAuth client secret mang tiền tố cố định theo loại
 * (auth/api/client) + đoạn định danh + đoạn bí mật, cùng dạng
 * legacy một đoạn dài, nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì tiền tố này chưa có trong bảng token
 * vendor vòng 37. Nhận diện theo tiền tố loại (kể cả viết hoa)
 * + đúng cấu trúc đoạn + vật liệu thật: đoạn bí mật trộn
 * chữ/số, đủ ký tự phân biệt, không placeholder EXAMPLE/
 * PLACEHOLDER/REDACTED/lặp một ký tự; kể cả xuống dòng thụt
 * lề/nhóm khoảng trắng (thử ứng viên dài nhất xuống ngắn nhất
 * như NEAR vòng 79) và hậu tố gạch nối dính sau khóa (cắt tại
 * biên đoạn hợp lệ dài nhất). Nhắc tên tiền tố, thân ngắn/
 * thiếu đoạn bí mật, placeholder và slug toàn chữ thường
 * không số giữ nguyên. Residual: loại khóa Tailscale mới
 * ngoài auth/api/client, thân legacy ngắn hơn 24 ký tự,
 * passphrase tự do.
 */
function tailscaleKeyMaterial(compact: string): boolean {
  if (/EXAMPLE|PLACEHOLDER|REDACTED/i.test(compact)) return false;
  const canonical =
    /^tskey-(?:auth|api|client)-([A-Za-z0-9_]{8,24})-([A-Za-z0-9_]{16,64})$/i.exec(
      compact,
    );
  const legacy =
    canonical === null
      ? /^tskey-(?:auth|api|client)-([A-Za-z0-9_]{24,64})$/i.exec(compact)
      : null;
  const secret = canonical?.[2] ?? legacy?.[1];
  if (secret === undefined) return false;
  // Vật liệu thật trộn chữ + số, đủ phân biệt, không lặp một
  // ký tự thành dãy placeholder (xxxx.../AAAA...).
  return (
    /[A-Za-z]/.test(secret) &&
    /[0-9]/.test(secret) &&
    new Set(secret).size >= 8 &&
    !/(.)\1{7,}/.test(compact)
  );
}

function tailscaleSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/tskey-(?:auth|api|client)-/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern = /(?<![A-Za-z0-9_-])tskey-(?:auth|api|client)-/gi;
  const isBodyChar = (ch: string) => /[A-Za-z0-9_-]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    let pos = start + match[0].length;
    // Thu các đoạn thân liên tục cách nhau xuống dòng thụt lề
    // hoặc một khoảng trắng/tab (nhóm hiển thị).
    const chunkEnds: number[] = [];
    const chunkLengths: number[] = [];
    // spaceBefore[j]: đoạn j cách đoạn trước bằng khoảng trắng
    // (nhóm hiển thị) thay vì xuống dòng thụt lề (gấp dòng).
    const spaceBefore: boolean[] = [];
    let bodyLength = 0;
    let pendingSpace = false;
    while (chunkEnds.length < 64 && bodyLength <= 128) {
      const chunkStart = pos;
      while (pos < text.length && isBodyChar(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      chunkLengths.push(pos - chunkStart);
      spaceBefore.push(pendingSpace);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)([ \t]*)|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      // Xuống dòng không thụt lề là dòng văn xuôi mới, không
      // phải gấp dòng của khóa — dừng mở rộng tại đây.
      if (separator[1] !== undefined && separator[1].length === 0) break;
      pendingSpace = separator[1] === undefined;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBodyChar(text[next])) break;
      pos = next;
    }
    // Ứng viên dài nhất xuống ngắn nhất; trong mỗi ứng viên thử
    // toàn văn rồi cắt dần tại biên gạch nối để hậu tố dính sau
    // khóa (-extra) không che được đoạn bí mật.
    let found = false;
    for (let i = chunkEnds.length - 1; i >= 0 && !found; i -= 1) {
      // Ứng viên nhóm khoảng trắng chỉ hợp lệ khi các nhóm đều
      // nhau (nhóm cuối được ngắn hơn) và nhóm đầu ngắn kiểu
      // hiển thị; nếu không, đó là văn xuôi sau khóa liền mạch
      // và đoạn bí mật dài biến thiên sẽ nuốt mất chữ theo sau.
      if (
        spaceBefore.slice(1, i + 1).some(Boolean) &&
        !(
          chunkLengths[0] <= 16 &&
          chunkLengths.slice(0, i).every((len) => len === chunkLengths[0]) &&
          chunkLengths[i] <= chunkLengths[0]
        )
      ) {
        continue;
      }
      const candidateEnd = chunkEnds[i];
      const compact = text
        .slice(start, candidateEnd)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      let cut = compact.length;
      while (cut > 0) {
        if (tailscaleKeyMaterial(compact.slice(0, cut))) {
          // Ánh xạ độ dài compact về vị trí gốc (bỏ khoảng trắng).
          let seen = 0;
          let end = start;
          while (end < candidateEnd && seen < cut) {
            if (!/[ \t\r\n\u2028\u2029\u0085]/.test(text[end])) seen += 1;
            end += 1;
          }
          spans.push({ start, end, replacement: 'null' });
          prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, end);
          found = true;
          break;
        }
        const dash = compact.lastIndexOf('-', cut - 1);
        if (dash <= 0) break;
        cut = dash;
      }
    }
  }
  return spans;
}

/**
 * mrqc r81 s4: khóa Airtable trần — personal access token
 * (tiền tố pat + đoạn định danh 14 ký tự + dấu chấm + đoạn bí
 * mật 64 ký tự) và API key legacy (tiền tố key + đúng 14 ký
 * tự) nằm dưới khóa lành tính/giữa văn xuôi từng lọt nguyên
 * vẹn vì tiền tố này chưa có trong bảng token vendor vòng 37
 * (bảng đó chỉ có dạng key- hex của hãng khác). Nhận diện
 * theo tiền tố (kể cả viết hoa) + đúng cấu trúc đoạn + vật
 * liệu thật: đoạn bí mật PAT trộn chữ/số, đủ ký tự phân biệt;
 * đoạn legacy trộn hoa/thường/số; không placeholder EXAMPLE/
 * PLACEHOLDER/REDACTED/lặp một ký tự; kể cả xuống dòng thụt
 * lề/nhóm khoảng trắng (thử ứng viên dài nhất xuống ngắn nhất
 * như Tailscale vòng 80) và hậu tố gạch nối/dấu chấm dính sau
 * khóa. Mã định danh công khai cùng hình dạng khác tiền tố
 * (app/tbl/viw + 14 ký tự), nhắc tên tiền tố, thân ngắn/thiếu
 * đoạn bí mật, placeholder, slug legacy toàn chữ thường và từ
 * thường bắt đầu bằng pat/key (patient/keyboard) giữ nguyên:
 * mở rộng qua khoảng trắng chỉ khi đoạn đầu ngắn kiểu nhóm
 * hiển thị và đoạn sau không dài hơn đoạn đầu nên văn xuôi
 * sau khóa liền mạch không bị nuốt. Residual: token Airtable
 * đổi định dạng ngoài hai dạng trên, đoạn bí mật ngắn hơn 64
 * ký tự, passphrase tự do.
 */
function airtableKeyMaterial(compact: string): number {
  // Trả độ dài token trong compact, 0 nếu không phải vật liệu.
  const pat = /^pat([A-Za-z0-9]{14})\.([A-Za-z0-9]{64})/i.exec(compact);
  if (pat !== null) {
    const secret = pat[2];
    if (
      /EXAMPLE|PLACEHOLDER|REDACTED/i.test(compact.slice(0, 82)) ||
      !/[A-Za-z]/.test(secret) ||
      !/[0-9]/.test(secret) ||
      new Set(secret).size < 10 ||
      /(.)\1{7,}/.test(compact.slice(0, 82))
    ) {
      return 0;
    }
    // Đoạn bí mật dài hơn 64 ký tự liền mạch vẫn là vật liệu;
    // hậu tố ngăn bằng gạch nối/dấu chấm không thuộc token.
    const rest = /^[A-Za-z0-9]+/.exec(compact.slice(82));
    return 82 + (rest === null ? 0 : rest[0].length);
  }
  const legacy = /^key([A-Za-z0-9]{14})/i.exec(compact);
  if (legacy !== null) {
    const body = legacy[1];
    // Dài hơn 14 ký tự liền mạch là định danh khác, không phải
    // API key legacy đúng định dạng.
    if (/^[A-Za-z0-9]/.test(compact.slice(17))) return 0;
    if (
      /EXAMPLE|PLACEHOLDER|REDACTED/i.test(compact.slice(0, 17)) ||
      !/[A-Z]/.test(body) ||
      !/[a-z]/.test(body) ||
      !/[0-9]/.test(body) ||
      new Set(body).size < 9 ||
      /(.)\1{5,}/.test(compact.slice(0, 17))
    ) {
      return 0;
    }
    return 17;
  }
  return 0;
}

function airtableSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/(?:pat|key)[A-Za-z0-9]/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern = /(?<![A-Za-z0-9_-])(?:pat|key)(?=[A-Za-z0-9])/gi;
  const isBodyChar = (ch: string) => /[A-Za-z0-9.-]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    let pos = start;
    // Thu các đoạn thân liên tục cách nhau xuống dòng thụt lề
    // (gấp dòng) hoặc một khoảng trắng/tab (nhóm hiển thị, chỉ
    // khi đoạn đầu ngắn và đoạn sau không dài hơn đoạn đầu).
    const chunkEnds: number[] = [];
    const chunkLengths: number[] = [];
    const spaceBefore: boolean[] = [];
    let bodyLength = 0;
    let pendingSpace = false;
    while (chunkEnds.length < 32 && bodyLength <= 128) {
      const chunkStart = pos;
      while (pos < text.length && isBodyChar(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      if (
        pendingSpace &&
        (chunkLengths[0] > 16 || pos - chunkStart > chunkLengths[0])
      ) {
        break;
      }
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      chunkLengths.push(pos - chunkStart);
      spaceBefore.push(pendingSpace);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)([ \t]*)|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      // Xuống dòng không thụt lề là dòng văn xuôi mới, không
      // phải gấp dòng của khóa — dừng mở rộng tại đây.
      if (separator[1] !== undefined && separator[1].length === 0) break;
      pendingSpace = separator[1] === undefined;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBodyChar(text[next])) break;
      pos = next;
    }
    // Ứng viên dài nhất xuống ngắn nhất; ứng viên nhóm khoảng
    // trắng chỉ hợp lệ khi các nhóm đều nhau (nhóm cuối được
    // ngắn hơn) như Tailscale vòng 80.
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      if (
        spaceBefore.slice(1, i + 1).some(Boolean) &&
        !(
          chunkLengths[0] <= 16 &&
          chunkLengths.slice(0, i).every((len) => len === chunkLengths[0]) &&
          chunkLengths[i] <= chunkLengths[0]
        )
      ) {
        continue;
      }
      const candidateEnd = chunkEnds[i];
      const compact = text
        .slice(start, candidateEnd)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      const tokenLength = airtableKeyMaterial(compact);
      if (tokenLength === 0) continue;
      // Ánh xạ độ dài compact về vị trí gốc (bỏ khoảng trắng).
      let seen = 0;
      let end = start;
      while (end < candidateEnd && seen < tokenLength) {
        if (!/[ \t\r\n\u2028\u2029\u0085]/.test(text[end])) seen += 1;
        end += 1;
      }
      spans.push({ start, end, replacement: 'null' });
      prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, end);
      break;
    }
  }
  return spans;
}

/**
 * mrqc r82 s4: token dịch vụ 1Password trần — service
 * account token mang tiền tố cố định ops_ + thân
 * base64/base64url của JSON SRPx (thân bắt đầu eyJ, dài
 * hàng trăm ký tự; ngưỡng thân sau eyJ từ 250 ký tự theo
 * chuẩn scanner công khai) nằm dưới khóa lành tính/giữa văn
 * xuôi từng lọt nguyên vẹn vì tiền tố này chưa có trong
 * bảng token vendor vòng 37 (Doppler dp.st./dp.sa./dp.ct./
 * dp.scim./dp.audit. đã có ở bảng đó; Secret Key A3- đã
 * đóng vòng 47). Nhận diện theo tiền tố (kể cả viết hoa) +
 * thân eyJ đúng charset base64/base64url, đệm = cuối thân
 * và vật liệu thật: trộn hoa/thường/số, đủ ký tự phân biệt,
 * không placeholder EXAMPLE/PLACEHOLDER/REDACTED/lặp một ký
 * tự; kể cả xuống dòng thụt lề/nhóm khoảng trắng (thử ứng
 * viên dài nhất xuống ngắn nhất như Airtable vòng 81) và
 * hậu tố dính sau token. Nhắc tên tiền tố, thân ngắn/cắt
 * cụt dưới ngưỡng, thân không bắt đầu eyJ, placeholder,
 * tham chiếu op:// công khai giữ nguyên: mở rộng qua
 * khoảng trắng chỉ khi đoạn đầu ngắn kiểu nhóm hiển thị và
 * đoạn sau không dài hơn đoạn đầu nên văn xuôi sau token
 * liền mạch không bị nuốt. Residual: token đổi định dạng
 * (thân ngắn hơn ngưỡng/không bắt đầu eyJ), Connect token
 * và Events API token không tiền tố cố định, passphrase tự
 * do.
 */
function onePasswordServiceTokenMaterial(compact: string): boolean {
  if (!/^[oO][pP][sS]_eyJ[A-Za-z0-9+/_-]{250,}={0,3}$/.test(compact)) {
    return false;
  }
  if (/EXAMPLE|PLACEHOLDER|REDACTED/i.test(compact)) return false;
  const body = compact.slice(7);
  return (
    /[A-Z]/.test(body) &&
    /[a-z]/.test(body) &&
    /[0-9]/.test(body) &&
    new Set(body).size >= 20 &&
    !/(.)\1{15,}/.test(compact)
  );
}

function onePasswordServiceTokenSpans(
  text: string,
): StructuredSecretSpan[] {
  if (!/[oO][pP][sS]_eyJ/.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern = /(?<![A-Za-z0-9_-])[oO][pP][sS]_eyJ/g;
  const isBodyChar = (ch: string) => /[A-Za-z0-9+/_=-]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    let pos = start;
    // Thu các đoạn thân liên tục cách nhau xuống dòng thụt lề
    // (gấp dòng) hoặc một khoảng trắng/tab (nhóm hiển thị, chỉ
    // khi đoạn đầu ngắn và đoạn sau không dài hơn đoạn đầu).
    const chunkEnds: number[] = [];
    const chunkLengths: number[] = [];
    const spaceBefore: boolean[] = [];
    let bodyLength = 0;
    let pendingSpace = false;
    while (chunkEnds.length < 128 && bodyLength <= 2048) {
      const chunkStart = pos;
      while (pos < text.length && isBodyChar(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      if (
        pendingSpace &&
        (chunkLengths[0] > 16 || pos - chunkStart > chunkLengths[0])
      ) {
        break;
      }
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      chunkLengths.push(pos - chunkStart);
      spaceBefore.push(pendingSpace);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)([ \t]*)|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      // Xuống dòng không thụt lề là dòng văn xuôi mới, không
      // phải gấp dòng của token — dừng mở rộng tại đây.
      if (separator[1] !== undefined && separator[1].length === 0) break;
      pendingSpace = separator[1] === undefined;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBodyChar(text[next])) break;
      pos = next;
    }
    // Ứng viên dài nhất xuống ngắn nhất; ứng viên nhóm khoảng
    // trắng chỉ hợp lệ khi các nhóm đều nhau (nhóm cuối được
    // ngắn hơn) như Airtable vòng 81.
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      if (
        spaceBefore.slice(1, i + 1).some(Boolean) &&
        !(
          chunkLengths[0] <= 16 &&
          chunkLengths.slice(0, i).every((len) => len === chunkLengths[0]) &&
          chunkLengths[i] <= chunkLengths[0]
        )
      ) {
        continue;
      }
      const candidateEnd = chunkEnds[i];
      const compact = text
        .slice(start, candidateEnd)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      if (!onePasswordServiceTokenMaterial(compact)) continue;
      spans.push({ start, end: candidateEnd, replacement: 'null' });
      prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, candidateEnd);
      break;
    }
  }
  return spans;
}

/**
 * mrqc r83 s4: token Doppler trần đủ họ loại đã xác minh —
 * bảng vendor vòng 37 chỉ có một phần loại token (thiếu token
 * cá nhân và token định danh tài khoản dịch vụ qua OIDC) và
 * không nhận biến thể token dịch vụ kèm đoạn môi trường, nên
 * các dạng đó dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn. Nhận diện theo tiền tố loại (kể cả viết hoa) +
 * đoạn môi trường tùy chọn của token dịch vụ + thân ngẫu
 * nhiên từ 40 ký tự chữ-số (định dạng hãng công bố 40–44) +
 * vật liệu thật: trộn hoa với thường/số, đủ ký tự phân biệt,
 * không placeholder EXAMPLE/PLACEHOLDER/REDACTED/lặp một ký
 * tự; kể cả xuống dòng thụt lề/nhóm khoảng trắng (thử ứng
 * viên dài nhất xuống ngắn nhất như Airtable vòng 81) và hậu
 * tố dính sau token. Nhắc tên tiền tố, thân ngắn dưới ngưỡng,
 * placeholder, slug toàn chữ thường, loại ngoài họ đã xác
 * minh giữ nguyên: mở rộng qua khoảng trắng chỉ khi đoạn đầu
 * ngắn kiểu nhóm hiển thị và đoạn sau không dài hơn đoạn đầu
 * nên văn xuôi sau token liền mạch không bị nuốt. Residual:
 * token đổi định dạng (thân ngắn hơn ngưỡng/charset khác),
 * loại token mới ngoài họ đã xác minh, passphrase tự do.
 */
function dopplerTokenMaterial(compact: string): number {
  // Trả độ dài token trong compact, 0 nếu không phải vật liệu.
  const match =
    /^dp\.(?:(?:pt|sa|said|ct|scim|audit)\.|st\.(?:[a-z0-9][a-z0-9_-]{1,34}\.)?)([A-Za-z0-9]{40,})/i.exec(
      compact,
    );
  if (match === null) return 0;
  const body = match[1];
  if (
    /EXAMPLE|PLACEHOLDER|REDACTED/i.test(match[0]) ||
    !/[A-Z]/.test(body) ||
    (!/[a-z]/.test(body) && !/[0-9]/.test(body)) ||
    new Set(body).size < 10 ||
    /(.)\1{7,}/.test(match[0])
  ) {
    return 0;
  }
  return match[0].length;
}

function dopplerSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/dp\.(?:pt|sa|said|ct|scim|audit|st)\./i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern =
    /(?<![A-Za-z0-9_-])dp\.(?:pt|sa|said|ct|scim|audit|st)\./gi;
  const isBodyChar = (ch: string) => /[A-Za-z0-9._-]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    let pos = start;
    // Thu các đoạn thân liên tục cách nhau xuống dòng thụt lề
    // (gấp dòng) hoặc một khoảng trắng/tab (nhóm hiển thị, chỉ
    // khi đoạn đầu ngắn và đoạn sau không dài hơn đoạn đầu).
    const chunkEnds: number[] = [];
    const chunkLengths: number[] = [];
    const spaceBefore: boolean[] = [];
    let bodyLength = 0;
    let pendingSpace = false;
    while (chunkEnds.length < 32 && bodyLength <= 128) {
      const chunkStart = pos;
      while (pos < text.length && isBodyChar(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      if (
        pendingSpace &&
        (chunkLengths[0] > 16 || pos - chunkStart > chunkLengths[0])
      ) {
        break;
      }
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      chunkLengths.push(pos - chunkStart);
      spaceBefore.push(pendingSpace);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)([ \t]*)|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      // Xuống dòng không thụt lề là dòng văn xuôi mới, không
      // phải gấp dòng của token — dừng mở rộng tại đây.
      if (separator[1] !== undefined && separator[1].length === 0) break;
      pendingSpace = separator[1] === undefined;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBodyChar(text[next])) break;
      pos = next;
    }
    // Ứng viên dài nhất xuống ngắn nhất; ứng viên nhóm khoảng
    // trắng chỉ hợp lệ khi các nhóm đều nhau (nhóm cuối được
    // ngắn hơn) như Airtable vòng 81.
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      if (
        spaceBefore.slice(1, i + 1).some(Boolean) &&
        !(
          chunkLengths[0] <= 16 &&
          chunkLengths.slice(0, i).every((len) => len === chunkLengths[0]) &&
          chunkLengths[i] <= chunkLengths[0]
        )
      ) {
        continue;
      }
      const candidateEnd = chunkEnds[i];
      const compact = text
        .slice(start, candidateEnd)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      const tokenLength = dopplerTokenMaterial(compact);
      if (tokenLength === 0) continue;
      // Ánh xạ độ dài compact về vị trí gốc (bỏ khoảng trắng).
      let seen = 0;
      let end = start;
      while (end < candidateEnd && seen < tokenLength) {
        if (!/[ \t\r\n\u2028\u2029\u0085]/.test(text[end])) seen += 1;
        end += 1;
      }
      spans.push({ start, end, replacement: 'null' });
      prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, end);
      break;
    }
  }
  return spans;
}

/**
 * mrqc r84 s4: token Pulumi trần — access token Pulumi Cloud
 * (cá nhân/tổ chức/nhóm cùng một định dạng: tiền tố pul- +
 * đúng 40 ký tự hex thường theo tài liệu hãng và chuẩn
 * scanner công khai) chưa có trong bảng token vendor vòng 37
 * (HashiCorp Vault hvs./hvb. đã có ở bảng đó) nên nằm dưới
 * khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn. Nhận
 * diện theo tiền tố (kể cả viết hoa) + thân hex từ 40 ký tự
 * (hex dính thêm sau thân vẫn khóa toàn đoạn) + vật liệu
 * thật: trộn số với chữ a-f, đủ ký tự phân biệt, không
 * placeholder lặp một ký tự/chu kỳ ngắn; kể cả xuống dòng
 * thụt lề/nhóm khoảng trắng (thử ứng viên dài nhất xuống
 * ngắn nhất như Doppler vòng 83) và hậu tố dính sau token.
 * Nhắc tên tiền tố, thân ngắn dưới 40, thân chứa ký tự
 * ngoài hex (slug/mã định danh khác), placeholder, mã công
 * khai giữ nguyên: mở rộng qua khoảng trắng chỉ khi đoạn
 * đầu ngắn kiểu nhóm hiển thị và đoạn sau không dài hơn
 * đoạn đầu nên văn xuôi sau token liền mạch không bị nuốt.
 * Residual: token đổi định dạng (thân ngắn hơn ngưỡng/
 * charset khác), passphrase tự do.
 */
function pulumiTokenMaterial(compact: string): number {
  // Trả độ dài token trong compact, 0 nếu không phải vật liệu.
  const match = /^pul-([0-9a-f]{40,})/i.exec(compact);
  if (match === null) return 0;
  const body = match[1].toLowerCase();
  if (
    !/[0-9]/.test(body) ||
    !/[a-f]/.test(body) ||
    new Set(body).size < 8 ||
    /(.)\1{7,}/.test(match[0])
  ) {
    return 0;
  }
  // Placeholder chu kỳ ngắn (dãy hex mẫu lặp lại) không phải
  // vật liệu ngẫu nhiên.
  for (let period = 1; period <= 16; period += 1) {
    let periodic = true;
    for (let i = period; i < body.length; i += 1) {
      if (body[i] !== body[i % period]) {
        periodic = false;
        break;
      }
    }
    if (periodic) return 0;
  }
  return match[0].length;
}

function pulumiSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/pul-[0-9a-f]/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern = /(?<![A-Za-z0-9_-])pul-/gi;
  const isBodyChar = (ch: string) => /[A-Za-z0-9-]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    let pos = start;
    // Thu các đoạn thân liên tục cách nhau xuống dòng thụt lề
    // (gấp dòng) hoặc một khoảng trắng/tab (nhóm hiển thị, chỉ
    // khi đoạn đầu ngắn và đoạn sau không dài hơn đoạn đầu).
    const chunkEnds: number[] = [];
    const chunkLengths: number[] = [];
    const spaceBefore: boolean[] = [];
    let bodyLength = 0;
    let pendingSpace = false;
    while (chunkEnds.length < 32 && bodyLength <= 128) {
      const chunkStart = pos;
      while (pos < text.length && isBodyChar(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      if (
        pendingSpace &&
        (chunkLengths[0] > 16 || pos - chunkStart > chunkLengths[0])
      ) {
        break;
      }
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      chunkLengths.push(pos - chunkStart);
      spaceBefore.push(pendingSpace);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)([ \t]*)|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      // Xuống dòng không thụt lề là dòng văn xuôi mới, không
      // phải gấp dòng của token — dừng mở rộng tại đây.
      if (separator[1] !== undefined && separator[1].length === 0) break;
      pendingSpace = separator[1] === undefined;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBodyChar(text[next])) break;
      pos = next;
    }
    // Ứng viên dài nhất xuống ngắn nhất; ứng viên nhóm khoảng
    // trắng chỉ hợp lệ khi các nhóm đều nhau (nhóm cuối được
    // ngắn hơn) như Doppler vòng 83.
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      if (
        spaceBefore.slice(1, i + 1).some(Boolean) &&
        !(
          chunkLengths[0] <= 16 &&
          chunkLengths.slice(0, i).every((len) => len === chunkLengths[0]) &&
          chunkLengths[i] <= chunkLengths[0]
        )
      ) {
        continue;
      }
      const candidateEnd = chunkEnds[i];
      const compact = text
        .slice(start, candidateEnd)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      const tokenLength = pulumiTokenMaterial(compact);
      if (tokenLength === 0) continue;
      // Ánh xạ độ dài compact về vị trí gốc (bỏ khoảng trắng).
      let seen = 0;
      let end = start;
      while (end < candidateEnd && seen < tokenLength) {
        if (!/[ \t\r\n\u2028\u2029\u0085]/.test(text[end])) seen += 1;
        end += 1;
      }
      spans.push({ start, end, replacement: 'null' });
      prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, end);
      break;
    }
  }
  return spans;
}

/**
 * mrqc r85 s4: token truy cập cá nhân Supabase trần — định
 * dạng xác minh từ nguồn công khai (mã nguồn CLI hãng kiểm
 * ^sbp_(oauth_)?[a-f0-9]{40}$; tài liệu hãng: token scoped
 * bắt đầu sbp_fc, tức hai ký tự hex đầu cố định trong thân
 * 40). Bảng token vendor vòng 37 mới phủ dạng thường liền
 * mạch chữ thường nên biến thể oauth_, viết hoa tiền tố/
 * thân, xuống dòng thụt lề và nhóm khoảng trắng từng lọt
 * nguyên vẹn dưới khóa lành tính/giữa văn xuôi. Nhận diện
 * theo tiền tố sbp_ (kể cả viết hoa; fc_ là giả định chặt
 * cho dạng scoped có gạch dưới, ngưỡng thân như thường) +
 * thân hex từ 40 ký tự (hex dính thêm vẫn khóa toàn đoạn)
 * + vật liệu thật: trộn số với chữ a-f, đủ ký tự phân biệt,
 * không placeholder lặp một ký tự; kể cả xuống dòng thụt
 * lề/nhóm khoảng trắng và hậu tố dính sau token. Nhắc tên
 * tiền tố, thân ngắn dưới 40, thân chứa ký tự ngoài hex
 * (slug/mã định danh khác), placeholder, mã công khai
 * sb_publishable_ giữ nguyên: mở rộng qua khoảng trắng chỉ
 * khi đoạn đầu ngắn kiểu nhóm hiển thị và đoạn sau không
 * dài hơn đoạn đầu nên văn xuôi sau token liền mạch không
 * bị nuốt. Residual: token đổi định dạng (thân ngắn hơn
 * ngưỡng/charset khác), khóa sb_secret_ chưa công bố độ
 * dài, passphrase tự do.
 */
function supabaseTokenMaterial(compact: string): number {
  // Trả độ dài token trong compact, 0 nếu không phải vật liệu.
  const match = /^sbp_(?:oauth_|fc_)?([0-9a-f]{40,})/i.exec(compact);
  if (match === null) return 0;
  const body = match[1].toLowerCase();
  if (
    !/[0-9]/.test(body) ||
    !/[a-f]/.test(body) ||
    new Set(body).size < 8 ||
    /(.)\1{7,}/.test(match[0])
  ) {
    return 0;
  }
  return match[0].length;
}

function supabaseSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/sbp_(?:oauth_|fc_)?[0-9a-f]/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const prefixPattern = /(?<![A-Za-z0-9_-])sbp_/gi;
  const isBodyChar = (ch: string) => /[A-Za-z0-9_-]/.test(ch);
  let match: RegExpExecArray | null;
  while ((match = prefixPattern.exec(text)) !== null) {
    const start = match.index;
    let pos = start;
    // Thu các đoạn thân liên tục cách nhau xuống dòng thụt lề
    // (gấp dòng) hoặc một khoảng trắng/tab (nhóm hiển thị, chỉ
    // khi đoạn đầu ngắn và đoạn sau không dài hơn đoạn đầu).
    const chunkEnds: number[] = [];
    const chunkLengths: number[] = [];
    const spaceBefore: boolean[] = [];
    let bodyLength = 0;
    let pendingSpace = false;
    while (chunkEnds.length < 32 && bodyLength <= 128) {
      const chunkStart = pos;
      while (pos < text.length && isBodyChar(text[pos])) pos += 1;
      if (pos === chunkStart) break;
      if (
        pendingSpace &&
        (chunkLengths[0] > 16 || pos - chunkStart > chunkLengths[0])
      ) {
        break;
      }
      bodyLength += pos - chunkStart;
      chunkEnds.push(pos);
      chunkLengths.push(pos - chunkStart);
      spaceBefore.push(pendingSpace);
      const separator =
        /^(?:\r\n|\r|\n|\u2028|\u2029|\u0085)([ \t]*)|^[ \t]/.exec(
          text.slice(pos, pos + 64),
        );
      if (separator === null) break;
      // Xuống dòng không thụt lề là dòng văn xuôi mới, không
      // phải gấp dòng của token — dừng mở rộng tại đây.
      if (separator[1] !== undefined && separator[1].length === 0) break;
      pendingSpace = separator[1] === undefined;
      const next = pos + separator[0].length;
      if (next >= text.length || !isBodyChar(text[next])) break;
      pos = next;
    }
    // Ứng viên dài nhất xuống ngắn nhất; ứng viên nhóm khoảng
    // trắng chỉ hợp lệ khi các nhóm đều nhau (nhóm cuối được
    // ngắn hơn) như Pulumi vòng 84.
    for (let i = chunkEnds.length - 1; i >= 0; i -= 1) {
      if (
        spaceBefore.slice(1, i + 1).some(Boolean) &&
        !(
          chunkLengths[0] <= 16 &&
          chunkLengths.slice(0, i).every((len) => len === chunkLengths[0]) &&
          chunkLengths[i] <= chunkLengths[0]
        )
      ) {
        continue;
      }
      const candidateEnd = chunkEnds[i];
      const compact = text
        .slice(start, candidateEnd)
        .replace(/[ \t\r\n\u2028\u2029\u0085]/g, '');
      const tokenLength = supabaseTokenMaterial(compact);
      if (tokenLength === 0) continue;
      // Ánh xạ độ dài compact về vị trí gốc (bỏ khoảng trắng).
      let seen = 0;
      let end = start;
      while (end < candidateEnd && seen < tokenLength) {
        if (!/[ \t\r\n\u2028\u2029\u0085]/.test(text[end])) seen += 1;
        end += 1;
      }
      spans.push({ start, end, replacement: 'null' });
      prefixPattern.lastIndex = Math.max(prefixPattern.lastIndex, end);
      break;
    }
  }
  return spans;
}

/**
 * mrqc r47 s4: khóa khôi phục in giấy dạng nhóm ký tự có cấu
 * trúc kiểm chứng được trần — BitLocker numerical password
 * (48 số, 8 nhóm 6 số; mỗi nhóm là giá trị 16-bit × 11 nên
 * chia hết cho 11 và ≤ 720885, ngăn cách gạch ngang/khoảng
 * trắng/xuống dòng thụt lề hoặc liền 48 số, kể cả dãy nhóm dài
 * hơn 8/hai khóa liền nhau) và 1Password Secret Key (A3 + mã
 * tài khoản 6 ký tự + phần bí mật 26 ký tự thuộc bảng 31 ký tự
 * loại 0/1/I/O/U, nhóm 6-5-5-5-5 hoặc 11-5-5-5 ngăn gạch
 * ngang/khoảng trắng, liền 34 ký tự, hoa/thường) nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn. Recovery Key ID
 * dạng GUID, nhóm sai checksum/vượt bound, 7 nhóm, phần bí mật
 * chứa ký tự ngoài bảng, placeholder toàn X/EXAMPLE/toàn 0/một
 * nhóm lặp và nhắc tên định dạng giữ nguyên. Residual:
 * FileVault 6×4/Apple Account 7×4 (mơ hồ serial/license cùng
 * hình), mnemonic BIP39, khóa hex trần mơ hồ, WireGuard trần,
 * KDB 1.x, BKS/UBER, Bitwarden type 0/3/4, Salted
 * stream-cipher, os_crypt plaintext dưới 8 byte, bech32
 * checksum sai/cắt cụt, số Unicode toàn chiều rộng.
 */
function bitlockerWindowValid(groups: readonly string[]): boolean {
  return (
    groups.length === 8 &&
    groups.every((group) => {
      const value = Number(group);
      return value <= 720885 && value % 11 === 0;
    }) &&
    // Toàn 0/một nhóm lặp là placeholder, không phải vật liệu.
    !groups.every((group) => group === groups[0])
  );
}

function recoveryKeySecretSpans(text: string): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  // BitLocker dạng nhóm: các token đúng 6 số nối bằng một ngăn
  // cách (gạch ngang/en-dash/em-dash/khoảng trắng/tab hoặc
  // xuống dòng thụt lề) thành dãy; cửa sổ 8 nhóm liên tiếp hợp
  // lệ là khóa kể cả khi dãy dài hơn 8 nhóm.
  if (/\d{6}/.test(text)) {
    const tokens: Array<{ start: number; end: number; value: string }> = [];
    const tokenPattern = /(?<!\d)\d{6}(?!\d)/g;
    let tokenMatch: RegExpExecArray | null;
    while ((tokenMatch = tokenPattern.exec(text)) !== null) {
      tokens.push({
        start: tokenMatch.index,
        end: tokenMatch.index + 6,
        value: tokenMatch[0],
      });
    }
    const separator =
      /^[-–— \t]$|^(?:\r\n|[\r\n\u2028\u2029\u0085])[ \t]*$/;
    let runStart = 0;
    for (let i = 1; i <= tokens.length; i += 1) {
      const continues =
        i < tokens.length &&
        separator.test(text.slice(tokens[i - 1].end, tokens[i].start));
      if (continues) continue;
      for (let j = runStart; j + 8 <= i; j += 1) {
        if (
          bitlockerWindowValid(
            tokens.slice(j, j + 8).map((token) => token.value),
          )
        ) {
          spans.push({
            start: tokens[j].start,
            end: tokens[j + 7].end,
            replacement: 'null',
          });
          j += 7;
        }
      }
      runStart = i;
    }
    // BitLocker liền 48 số (kể cả hai khóa liền nhau: strip lặp
    // lại quét phần còn lại sau span đầu).
    const runPattern = /\d{48,}/g;
    let runMatch: RegExpExecArray | null;
    while ((runMatch = runPattern.exec(text)) !== null) {
      const run = runMatch[0];
      for (let offset = 0; offset + 48 <= run.length; offset += 1) {
        const groups = Array.from({ length: 8 }, (_, k) =>
          run.slice(offset + k * 6, offset + k * 6 + 6),
        );
        if (bitlockerWindowValid(groups)) {
          spans.push({
            start: runMatch.index + offset,
            end: runMatch.index + offset + 48,
            replacement: 'null',
          });
          break;
        }
      }
    }
  }
  // 1Password Secret Key: phần bí mật chỉ thuộc bảng 31 ký tự
  // (loại 0/1/I/O/U), mã tài khoản 6 ký tự chữ/số bất kỳ.
  if (/A3/i.test(text)) {
    const secret = '[2-9A-HJ-NP-TV-Z]';
    const patterns = [
      new RegExp(
        `(?<![A-Za-z0-9])A3[- ][A-Z0-9]{6}[- ]` +
          `(?:${secret}{11}|${secret}{6}[- ]${secret}{5})` +
          `(?:[- ]${secret}{5}){3}(?![A-Za-z0-9])`,
        'gi',
      ),
      new RegExp(
        `(?<![A-Za-z0-9])A3[A-Z0-9]{6}${secret}{26}(?![A-Za-z0-9])`,
        'gi',
      ),
    ];
    for (const pattern of patterns) {
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(text)) !== null) {
        const material = match[0]
          .replace(/[- ]/g, '')
          .slice(8)
          .toUpperCase();
        if (
          material.length !== 26 ||
          new Set(material).size < 8 ||
          material.includes('XXXX') ||
          material.includes('EXAMPLE')
        ) {
          continue;
        }
        spans.push({
          start: match.index,
          end: match.index + match[0].length,
          replacement: 'null',
        });
      }
    }
  }
  return spans;
}

/**
 * mrqc r48 s4: số thẻ thanh toán trần (PAN) có cấu trúc kiểm
 * chứng được — 13–19 số, dải IIN theo đúng độ dài từng hãng
 * (Visa 4; Mastercard 51–55/2221–2720; Amex 34/37; Diners
 * 300–305/36/38/39; JCB 2131/1800/3528–3589; Discover 6011/
 * 622126–622925/644–649/65; UnionPay 62; Mir 2200–2204;
 * Maestro 5018/5020/5038/5893/6304/6759/6761–6763; Troy 9792;
 * Napas 9704 trong nước) + checksum Luhn, dạng liền, nhóm
 * 4-4-4-4/4-6-5/4-6-4/4-4-4-1/4-4-4-2/4-4-4-3/4-4-4-4-1..3
 * ngăn khoảng trắng (kể cả NBSP)/tab/gạch ngang/en-dash/
 * em-dash/xuống dòng thụt lề, cửa sổ trong dãy nhóm dài hơn
 * và dãy liền phân hoạch trọn thành nhiều thẻ — nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn. Sai Luhn, IIN
 * lạ, độ dài 12/20, placeholder ít chữ số phân biệt (thẻ test
 * công khai), số che một phần, GUID/CCCD/điện thoại/ngày và
 * nhắc tên hãng giữ nguyên. Residual: PAN nhóm dấu chấm/phẩy,
 * số Unicode toàn chiều rộng, PAN cắt cụt/che một phần,
 * mnemonic BIP39, khóa hex trần mơ hồ, WireGuard trần, KDB
 * 1.x, BKS/UBER, Bitwarden type 0/3/4, Salted stream-cipher,
 * os_crypt plaintext dưới 8 byte, bech32 checksum sai/cắt cụt.
 */
function paymentCardDigitsValid(digits: string): boolean {
  const length = digits.length;
  if (length < 13 || length > 19) return false;
  // Placeholder thẻ test công khai: rất ít chữ số phân biệt.
  if (new Set(digits).size < 4) return false;
  const prefix = (count: number) => Number(digits.slice(0, count));
  const inRange = (count: number, low: number, high: number) => {
    const value = prefix(count);
    return value >= low && value <= high;
  };
  const iin =
    (digits[0] === '4' && [13, 16, 19].includes(length)) ||
    (length === 16 &&
      (inRange(2, 51, 55) || inRange(4, 2221, 2720))) ||
    (length === 15 && (prefix(2) === 34 || prefix(2) === 37)) ||
    ([14, 16].includes(length) &&
      (inRange(3, 300, 305) || [36, 38, 39].includes(prefix(2)))) ||
    (length === 15 && (prefix(4) === 2131 || prefix(4) === 1800)) ||
    ([16, 19].includes(length) &&
      (prefix(4) === 6011 ||
        inRange(6, 622126, 622925) ||
        inRange(3, 644, 649) ||
        prefix(2) === 65)) ||
    (length >= 16 && inRange(4, 3528, 3589)) ||
    (length >= 16 && prefix(2) === 62) ||
    (length >= 16 && inRange(4, 2200, 2204)) ||
    ([16, 19].includes(length) && prefix(4) === 9704) ||
    (length === 16 && prefix(4) === 9792) ||
    ([5018, 5020, 5038, 5893, 6304, 6759, 6761, 6762, 6763].includes(
      prefix(4),
    ) &&
      length >= 13);
  if (!iin) return false;
  let sum = 0;
  for (let i = 0; i < length; i += 1) {
    let digit = digits.charCodeAt(length - 1 - i) - 48;
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function paymentCardSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/\d{4}/.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  // Dãy số liền: 13–19 số là một thẻ; dài hơn chỉ chặn khi
  // phân hoạch trọn dãy thành các thẻ hợp lệ (hai thẻ liền
  // nhau), không quét cửa sổ trong dãy dài lành tính.
  const runPattern = /\d{13,}/g;
  let runMatch: RegExpExecArray | null;
  while ((runMatch = runPattern.exec(text)) !== null) {
    const run = runMatch[0];
    if (run.length <= 19) {
      if (paymentCardDigitsValid(run)) {
        spans.push({
          start: runMatch.index,
          end: runMatch.index + run.length,
          replacement: 'null',
        });
      }
      continue;
    }
    const partitionable = (offset: number): boolean => {
      if (offset === run.length) return true;
      for (let size = 13; size <= 19 && offset + size <= run.length; size += 1) {
        if (
          paymentCardDigitsValid(run.slice(offset, offset + size)) &&
          partitionable(offset + size)
        ) {
          return true;
        }
      }
      return false;
    };
    if (run.length <= 57 && partitionable(0)) {
      spans.push({
        start: runMatch.index,
        end: runMatch.index + run.length,
        replacement: 'null',
      });
    }
  }
  // Dạng nhóm: các token số nối bằng một ngăn cách thành dãy;
  // cửa sổ khớp hình nhóm chuẩn + IIN/Luhn là thẻ kể cả khi dãy
  // dài hơn (nhóm thừa kiểu hạn dùng đứng sau).
  const shapes: ReadonlyArray<readonly number[]> = [
    [4, 4, 4, 4, 3],
    [4, 4, 4, 4, 2],
    [4, 4, 4, 4, 1],
    [4, 4, 4, 4],
    [4, 6, 5],
    [4, 6, 4],
    [4, 4, 4, 3],
    [4, 4, 4, 2],
    [4, 4, 4, 1],
  ];
  const tokens: Array<{ start: number; end: number; value: string }> = [];
  const tokenPattern = /(?<!\d)\d{1,6}(?!\d)/g;
  let tokenMatch: RegExpExecArray | null;
  while ((tokenMatch = tokenPattern.exec(text)) !== null) {
    tokens.push({
      start: tokenMatch.index,
      end: tokenMatch.index + tokenMatch[0].length,
      value: tokenMatch[0],
    });
  }
  const separator =
    /^[-–— \t\u00A0\u202F]$|^(?:\r\n|[\r\n\u2028\u2029\u0085])[ \t]*$/;
  let runStart = 0;
  for (let i = 1; i <= tokens.length; i += 1) {
    const continues =
      i < tokens.length &&
      separator.test(text.slice(tokens[i - 1].end, tokens[i].start));
    if (continues) continue;
    for (let j = runStart; j < i; j += 1) {
      for (const shape of shapes) {
        if (j + shape.length > i) continue;
        const window = tokens.slice(j, j + shape.length);
        if (!window.every((token, k) => token.value.length === shape[k])) {
          continue;
        }
        if (paymentCardDigitsValid(window.map((token) => token.value).join(''))) {
          spans.push({
            start: window[0].start,
            end: window[window.length - 1].end,
            replacement: 'null',
          });
          j += shape.length - 1;
          break;
        }
      }
    }
    runStart = i;
  }
  return spans;
}

/**
 * mrqc r49 s4: IBAN trần (ISO 13616) — mã quốc gia trong sổ
 * đăng ký IBAN + đúng độ dài tổng theo quốc gia + số kiểm
 * 02–98 + checksum mod-97 = 1, dạng điện tử liền (hoa/thường)
 * và dạng in nhóm 4 ngăn khoảng trắng (kể cả NBSP)/tab/gạch
 * ngang/en-dash/em-dash/xuống dòng thụt lề, nhóm thừa đứng
 * sau — nằm dưới khóa lành tính/giữa văn xuôi từng lọt nguyên
 * vẹn vì không kèm tên credential và không phải dãy số thuần
 * như PAN vòng 48. Sai mod-97, quốc gia ngoài sổ đăng ký (VN
 * không dùng IBAN nên mã VN... dài tùy ý không bị chặn oan),
 * sai độ dài theo quốc gia, placeholder ít ký tự phân biệt/
 * XXXX/EXAMPLE, IBAN che một phần và BIC/SWIFT trần (mã định
 * danh ngân hàng công khai) giữ nguyên. Residual: IBAN nhóm
 * không đều (không phải nhóm 4 dạng in), IBAN dính liền ký tự
 * chữ-số thừa thành token dài hơn, cấu trúc BBAN chi tiết
 * từng quốc gia, otpauth-migration data=.
 */
const IBAN_COUNTRY_LENGTHS: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AO: 25, AT: 20, AZ: 28, BA: 20,
  BE: 16, BF: 28, BG: 22, BH: 22, BI: 27, BJ: 28, BR: 29,
  BY: 28, CF: 27, CG: 27, CH: 21, CI: 28, CM: 27, CR: 22,
  CV: 25, CY: 28, CZ: 24, DE: 22, DJ: 27, DK: 18, DO: 28,
  DZ: 24, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27,
  GA: 27, GB: 22, GE: 22, GI: 23, GL: 18, GQ: 27, GR: 27,
  GT: 28, GW: 25, HN: 28, HR: 21, HU: 28, IE: 22, IL: 23,
  IQ: 23, IR: 26, IS: 26, IT: 27, JO: 30, KM: 27, KW: 30,
  KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21,
  LY: 25, MA: 28, MC: 27, MD: 24, ME: 22, MG: 27, MK: 19,
  ML: 28, MN: 20, MR: 27, MT: 31, MU: 30, MZ: 25, NE: 28,
  NI: 28, NL: 18, NO: 15, OM: 23, PK: 24, PL: 28, PS: 29,
  PT: 25, QA: 29, RO: 24, RS: 22, RU: 33, SA: 24, SC: 31,
  SD: 18, SE: 24, SI: 19, SK: 24, SM: 27, SN: 28, SO: 23,
  ST: 25, SV: 28, TD: 27, TG: 28, TL: 23, TN: 24, TR: 26,
  UA: 29, VA: 22, VG: 24, XK: 20,
};

function ibanMod97Valid(compact: string): boolean {
  // Placeholder tài liệu: BBAN rất ít ký tự phân biệt, XXXX/EXAMPLE.
  if (
    new Set(compact.slice(4)).size < 3 ||
    compact.includes('XXXX') ||
    compact.includes('EXAMPLE')
  ) {
    return false;
  }
  const rearranged = compact.slice(4) + compact.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const digits =
      ch >= '0' && ch <= '9' ? ch : String(ch.charCodeAt(0) - 55);
    for (const digit of digits) {
      remainder = (remainder * 10 + (digit.charCodeAt(0) - 48)) % 97;
    }
  }
  return remainder === 1;
}

function ibanSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/[A-Za-z]{2}\d{2}/.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const startPattern = /(?<![A-Za-z0-9])[A-Za-z]{2}\d{2}/g;
  const separator =
    /^(?:[-–— \t\u00A0\u202F]|(?:\r\n|[\r\n\u2028\u2029\u0085])[ \t]*)/;
  let startMatch: RegExpExecArray | null;
  while ((startMatch = startPattern.exec(text)) !== null) {
    const start = startMatch.index;
    const country = text.slice(start, start + 2).toUpperCase();
    const length = IBAN_COUNTRY_LENGTHS[country];
    if (length === undefined) continue;
    const checkDigits = Number(text.slice(start + 2, start + 4));
    if (checkDigits < 2 || checkDigits > 98) continue;
    // Đi theo token chữ-số nối bằng đúng một ngăn cách: hoặc một
    // token liền đủ độ dài, hoặc mọi nhóm trừ nhóm cuối đúng 4
    // ký tự (dạng in). Token dài hơn phần còn thiếu là token
    // khác dài hơn, không cắt cửa sổ trong đó.
    let pos = start;
    let compact = '';
    let validShape = true;
    while (compact.length < length) {
      const tokenMatch = /^[A-Za-z0-9]+/.exec(text.slice(pos));
      if (tokenMatch === null) {
        validShape = false;
        break;
      }
      const token = tokenMatch[0];
      const remaining = length - compact.length;
      if (token.length > remaining) {
        validShape = false;
        break;
      }
      if (token.length < remaining && token.length !== 4) {
        validShape = false;
        break;
      }
      compact += token.toUpperCase();
      pos += token.length;
      if (compact.length === length) break;
      // Ngăn cách một ký tự, hoặc xuống dòng + thụt lề.
      const separatorMatch = separator.exec(text.slice(pos));
      if (separatorMatch === null) {
        validShape = false;
        break;
      }
      pos += separatorMatch[0].length;
    }
    if (!validShape || compact.length !== length) continue;
    if (!ibanMod97Valid(compact)) continue;
    spans.push({ start, end: pos, replacement: 'null' });
    // Không quét lại bên trong IBAN đã nhận diện.
    startPattern.lastIndex = pos;
  }
  return spans;
}

/**
 * mrqc r50 s4: URI xuất tài khoản xác thực hai lớp
 * otpauth-migration://offline?data=<base64 protobuf
 * MigrationPayload> (residual vòng 49) — tham số mang tên
 * generic data nên scanner query theo tên credential không
 * thấy, và cả URI nằm dưới khóa lành tính/giữa văn xuôi từng
 * lọt nguyên vẹn dù payload chứa secret OTP mọi tài khoản
 * (otpauth://totp secret= đã chặn từ vòng trước). Nhận diện
 * theo ngữ cảnh scheme (hoa/thường, dấu phân cách percent/
 * entity/fullwidth/escaped-slash, data không đứng đầu,
 * fragment, ngăn ;/&amp;, giá trị quote/xuống dòng thụt lề)
 * + data là vật liệu: protobuf MigrationPayload hợp lệ (field
 * 1 otp_parameters chứa secret field 1 non-empty, field 2–5
 * varint) ở mọi độ dài, hoặc base64/base64url dài >= 40 đủ
 * phân biệt (bản cắt cụt/hỏng vẫn chứa secret phần đầu,
 * fail-closed). Nhắc tên định dạng, data rỗng/null/ngắn,
 * placeholder EXAMPLE/x lặp/một ký tự lặp và data= trên URL
 * khác scheme giữ nguyên. Residual: payload migration trần
 * không kèm scheme (base64 protobuf đứng một mình mơ hồ với
 * dữ liệu nhị phân lành tính), mnemonic BIP39, khóa WireGuard
 * trần không nhãn (mơ hồ với PublicKey).
 */
function readProtoVarint(
  bytes: Uint8Array,
  pos: number,
): { value: number; next: number } | null {
  let value = 0;
  let multiplier = 1;
  for (let i = 0; i < 10; i += 1) {
    if (pos + i >= bytes.length) return null;
    const byte = bytes[pos + i];
    value += (byte & 0x7f) * multiplier;
    if ((byte & 0x80) === 0) return { value, next: pos + i + 1 };
    multiplier *= 128;
  }
  return null;
}

interface ProtoField {
  num: number;
  wire: number;
  start: number;
  end: number;
}

function parseProtoFields(bytes: Uint8Array): ProtoField[] | null {
  const fields: ProtoField[] = [];
  let pos = 0;
  while (pos < bytes.length) {
    const tag = readProtoVarint(bytes, pos);
    if (tag === null) return null;
    const num = Math.floor(tag.value / 8);
    const wire = tag.value % 8;
    if (num === 0) return null;
    pos = tag.next;
    if (wire === 0) {
      const body = readProtoVarint(bytes, pos);
      if (body === null) return null;
      fields.push({ num, wire, start: pos, end: body.next });
      pos = body.next;
    } else if (wire === 2) {
      const length = readProtoVarint(bytes, pos);
      if (length === null) return null;
      const start = length.next;
      const end = start + length.value;
      if (end > bytes.length) return null;
      fields.push({ num, wire, start, end });
      pos = end;
    } else if (wire === 1 || wire === 5) {
      const end = pos + (wire === 1 ? 8 : 4);
      if (end > bytes.length) return null;
      fields.push({ num, wire, start: pos, end });
      pos = end;
    } else {
      return null;
    }
  }
  return fields;
}

function isMigrationProtobuf(bytes: Uint8Array): boolean {
  const fields = parseProtoFields(bytes);
  if (fields === null || fields.length === 0) return false;
  let accounts = 0;
  for (const field of fields) {
    if (field.num === 1 && field.wire === 2) {
      const sub = parseProtoFields(bytes.slice(field.start, field.end));
      const hasSecret = sub?.some(
        (entry) =>
          entry.num === 1 && entry.wire === 2 && entry.end > entry.start,
      );
      if (!hasSecret) return false;
      accounts += 1;
    } else if (field.num >= 2 && field.num <= 5 && field.wire === 0) {
      // version/batch_size/batch_index/batch_id.
    } else {
      return false;
    }
  }
  return accounts > 0;
}

function otpMigrationDataMaterial(rawValue: string): boolean {
  let value = rawValue.replace(/[.:!-]+$/, '');
  // Giải percent tối đa ba lớp (mã hóa hai lớp vẫn là payload).
  for (let layer = 0; layer < 3; layer += 1) {
    if (!/%[0-9A-Fa-f]{2}/.test(value)) break;
    try {
      const decoded = decodeURIComponent(value);
      if (decoded === value) break;
      value = decoded;
    } catch {
      break;
    }
  }
  value = value.replace(/\s+/g, '');
  const lower = value.toLowerCase();
  if (
    value === '' ||
    lower === 'null' ||
    lower === 'undefined' ||
    lower === 'none' ||
    /^(.)\1+$/.test(value) ||
    /example|placeholder|redacted|your[-_]/i.test(value) ||
    !/^[A-Za-z0-9+/=_-]+$/.test(value) ||
    new Set(value).size < 6
  ) {
    return false;
  }
  const bytes = decodeBase64Token(value);
  if (bytes !== null && isMigrationProtobuf(bytes)) return true;
  // Bản cắt cụt/hỏng không parse được protobuf nhưng base64 dài
  // đủ phân biệt trong ngữ cảnh scheme vẫn là vật liệu secret.
  return (
    value.length >= 40 &&
    new Set(value).size >= 10 &&
    /[0-9]/.test(value) &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value)
  );
}

function otpMigrationSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/otpauth/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const pattern = new RegExp(
    'otpauth(?:[-_]|%2d|&#45;|&#x2d;|‐|‑|–|—)?migration' +
      '(?::|：|%3a|&#58;|&#x3a;)' +
      '(?:/|／|%2f|&#47;|&#x2f;|\\\\/){0,3}' +
      '[^\\s"\'<>]*?' +
      '(?:[?#&;]|？|＃|；|%3f|%23|%26|&amp;|&#38;|&#x26;)' +
      'data(?:=|＝|%3d|&#61;|&#x3d;)["\']?' +
      '([A-Za-z0-9%+/=_-]+' +
      '(?:(?:\\r\\n|[\\r\\n])[ \\t]*[A-Za-z0-9%+/=_-]+)*)',
    'gi',
  );
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const rawValue = match[1];
    const valueStart = match.index + match[0].length - rawValue.length;
    // Đoạn tiếp nối xuống dòng chỉ giữ khi giống thân base64
    // (dài + có số/ký tự base64); nhãn dòng sau (px:) không bị
    // nuốt vào span.
    let kept = rawValue;
    const segments = rawValue.split(/(\r\n|[\r\n])/);
    if (segments.length > 1) {
      let offset = segments[0].length;
      for (let i = 1; i < segments.length; i += 2) {
        const segment = segments[i + 1] ?? '';
        const trimmed = segment.trim();
        if (
          trimmed.length < 8 ||
          !/[0-9%+/=]/.test(trimmed)
        ) {
          kept = rawValue.slice(0, offset);
          break;
        }
        offset += segments[i].length + segment.length;
      }
    }
    const value = kept.replace(/[.:!-]+$/, '');
    if (!otpMigrationDataMaterial(value)) continue;
    spans.push({
      start: valueStart,
      end: valueStart + value.length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r59 s4: URI TOTP/HOTP otpauth://totp|hotp (secret=
 * BASE32, cả tham số key=/seed= một số ứng dụng xác thực dùng
 * và secret nằm ở nhãn BASE32 trần) — dạng plain secret= đã bị
 * scanner cặp generic chặn nhưng strip nuốt cả tham số lành
 * tính đứng sau secret khi secret đứng đầu query (cách đọc
 * phân cách pipe/; coi null&issuer=... là một giá trị), nhãn
 * email Issuer:bac.si@benhvien.vn bị authority vòng 58 chặn
 * oan, secret nhóm khoảng trắng/xuống dòng/tab để lại phần
 * sau trong bản strip, và dấu phân cách fullwidth (？/＆/＝),
 * khóa chứa zero-width/homoglyph, key=/seed= lọt nguyên vẹn.
 * Nhận diện theo ngữ pháp URI tại chỗ trong văn xuôi: scheme
 * (zero-width/homoglyph giữa chữ), dấu hai chấm/gạch chéo/
 * ?#&;/= dạng plain/percent/entity/fullwidth, nhãn, tham số
 * thứ tự tùy ý; span là đúng giá trị secret/key/seed (kể cả
 * nhóm khoảng trắng/tab/xuống dòng/%20/+/gạch) để strip giữ
 * issuer/label/digits/period/algorithm/counter. Vùng giá trị
 * secret (kể cả null/rỗng/placeholder) và nhãn email được
 * trả kèm để caller loại span generic đọc mơ hồ vượt quá giá
 * trị/authority trong nhãn email; URI không secret, secret
 * null/rỗng/placeholder/$VAR, nhãn email/username giữ nguyên.
 * Residual: secret nhóm khoảng trắng mà nhóm sau ngắn/dạng
 * văn xuôi, nhãn BASE32 trộn hoa-thường ngắn, scheme/khóa mã
 * hóa lồng nhiều lớp ngoài các lớp hiện có.
 */
const OTP_AUTH_SECRET_PARAMS = new Set([
  'secret', 'key', 'seed', 'sharedsecret', 'otpsecret',
  'secretkey', 'totpsecret', 'hotpsecret', 'otpkey', 'totpkey',
  'sharedkey', 'password', 'passwd', 'pwd', 'token', 'apikey',
  'accesskey', 'authkey', 'privatekey',
]);
const OTP_AUTH_COLON = /^(?::|：|%3a|&#58;|&#x3a;|&colon;)/i;
const OTP_AUTH_SLASH = /^(?:\/|／|%2f|&#47;|&#x2f;|\\\/)/i;
const OTP_AUTH_QUERY_SEP =
  /^(?:[?#&;]|？|＃|＆|；|%3f|%23|%26|%3b|&amp;|&#38;|&#x26;|&#63;|&#x3f;|&#35;|&#x23;|&#59;|&#x3b;)/i;
const OTP_AUTH_EQ = /^(?:=|＝|%3d|&#61;|&#x3d;|&equals;)/i;
const OTP_AUTH_ENTITY = /^&(?:#\d+|#x[0-9a-f]+|[a-z]+);/i;
const OTP_AUTH_SCHEME =
  /(?<![A-Za-z0-9])[oоο][\u200b\u200c\u200d\ufeff]*[tтτ][\u200b\u200c\u200d\ufeff]*[pрρ][\u200b\u200c\u200d\ufeff]*[aаα][\u200b\u200c\u200d\ufeff]*[uυ][\u200b\u200c\u200d\ufeff]*[tтτ][\u200b\u200c\u200d\ufeff]*[hһ]/gi;

interface OtpAuthScan {
  spans: StructuredSecretSpan[];
  valueRanges: Array<{ start: number; end: number }>;
  benignValueRanges: Array<{ start: number; end: number }>;
  labelEmailRanges: Array<{ start: number; end: number }>;
}

function otpAuthDecode(raw: string): string {
  let decoded = decodeHtmlEntities(raw);
  try {
    decoded = decodeURIComponent(decoded.replace(/\+/g, ' '));
  } catch {
    // Giá trị nguyên văn.
  }
  return decoded;
}

function otpAuthScan(
  text: string,
  altState: AltTextState,
): OtpAuthScan {
  const scan: OtpAuthScan = {
    spans: [], valueRanges: [], benignValueRanges: [], labelEmailRanges: [],
  };
  if (!/[oоο]tp/i.test(text)) return scan;
  const scheme = new RegExp(OTP_AUTH_SCHEME.source, 'gi');
  let match: RegExpExecArray | null;
  while ((match = scheme.exec(text)) !== null) {
    let pos = match.index + match[0].length;
    const colon = OTP_AUTH_COLON.exec(text.slice(pos));
    if (!colon) continue;
    pos += colon[0].length;
    for (let i = 0; i < 3; i += 1) {
      const slash = OTP_AUTH_SLASH.exec(text.slice(pos));
      if (!slash) break;
      pos += slash[0].length;
    }
    // Loại URI (totp/hotp/mọi token chữ) tới gạch chéo/phân cách.
    const typeStart = pos;
    while (
      pos < text.length &&
      !/[\s"'<>)\]}|`?#&;？＃＆；]/.test(text[pos]) &&
      !OTP_AUTH_SLASH.test(text.slice(pos)) &&
      !OTP_AUTH_QUERY_SEP.test(text.slice(pos))
    ) {
      pos += 1;
    }
    if (foldSecretKey(otpAuthDecode(text.slice(typeStart, pos))) === 'migration') {
      continue;
    }
    // Nhãn (label) sau gạch chéo: Issuer:account, account có
    // thể là email hoặc BASE32 trần.
    const labelSlash = OTP_AUTH_SLASH.exec(text.slice(pos));
    if (labelSlash) {
      pos += labelSlash[0].length;
      const labelStart = pos;
      while (
        pos < text.length &&
        !/[\s"'<>)\]}|`]/.test(text[pos]) &&
        !OTP_AUTH_QUERY_SEP.test(text.slice(pos))
      ) {
        pos += 1;
      }
      const labelEnd = pos;
      const rawLabel = text.slice(labelStart, labelEnd);
      const decodedLabel = otpAuthDecode(rawLabel).trim();
      if (
        /(?:^|:)[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(decodedLabel)
      ) {
        scan.labelEmailRanges.push({ start: labelStart, end: labelEnd });
      }
      // Đoạn sau dấu hai chấm cuối của nhãn là account; BASE32
      // dài có chữ số đứng đó là secret trần không tham số.
      let segmentStart = labelStart;
      for (let i = labelStart; i < labelEnd; i += 1) {
        const sep = OTP_AUTH_COLON.exec(text.slice(i, labelEnd));
        if (sep && i + sep[0].length <= labelEnd) {
          segmentStart = i + sep[0].length;
          i = segmentStart - 1;
        }
      }
      const rawSegment = text.slice(segmentStart, labelEnd);
      const segmentCore = rawSegment.replace(/[.:!]+$/, '');
      const compact = otpAuthDecode(segmentCore).replace(/[\s\-_.]+/g, '');
      if (
        compact.length >= 16 &&
        /[0-9]/.test(compact) &&
        (/^[A-Z2-7]+$/.test(compact) || /^[a-z2-7]+$/.test(compact))
      ) {
        scan.spans.push({
          start: segmentStart,
          end: segmentStart + segmentCore.length,
          replacement: 'null',
        });
        scan.valueRanges.push({
          start: segmentStart,
          end: segmentStart + segmentCore.length,
        });
      }
    }
    // Tham số query/fragment thứ tự tùy ý.
    for (let param = 0; param < 32; param += 1) {
      let probe = pos;
      while (probe < text.length && /[ \t\r\n]/.test(text[probe])) probe += 1;
      const sep = OTP_AUTH_QUERY_SEP.exec(text.slice(probe));
      if (!sep) break;
      pos = probe + sep[0].length;
      while (pos < text.length && /[ \t]/.test(text[pos])) pos += 1;
      const nameStart = pos;
      while (pos < text.length) {
        if (OTP_AUTH_EQ.test(text.slice(pos))) break;
        const entity = OTP_AUTH_ENTITY.exec(text.slice(pos));
        if (entity) {
          pos += entity[0].length;
          continue;
        }
        if (/[\s"'<>)\]}|`?#&;？＃＆；,]/.test(text[pos])) break;
        pos += 1;
      }
      const rawName = text.slice(nameStart, pos);
      while (pos < text.length && /[ \t]/.test(text[pos])) pos += 1;
      const eq = OTP_AUTH_EQ.exec(text.slice(pos));
      if (!eq) continue;
      pos += eq[0].length;
      while (pos < text.length && /[ \t]/.test(text[pos])) pos += 1;
      const foldedName = foldSecretKey(
        otpAuthDecode(rawName).replace(/[\u200b\u200c\u200d\ufeff]/g, ''),
      );
      const isSecretParam = OTP_AUTH_SECRET_PARAMS.has(foldedName);
      // Giá trị: quote lấy phần trong, trần dừng ở phân cách;
      // secret nhóm khoảng trắng/tab/xuống dòng lấy cả nhóm sau.
      let valueStart = pos;
      let valueEnd = pos;
      const quote = text[pos] === '"' || text[pos] === "'" ? text[pos] : null;
      if (quote) {
        valueStart = pos + 1;
        const close = text.indexOf(quote, valueStart);
        const lineEnd = text.search(/[\r\n]/);
        valueEnd =
          close === -1 || (lineEnd !== -1 && lineEnd < close && lineEnd >= valueStart)
            ? (lineEnd !== -1 && lineEnd >= valueStart ? lineEnd : text.length)
            : close;
        pos = valueEnd < text.length && text[valueEnd] === quote
          ? valueEnd + 1
          : valueEnd;
      } else {
        while (pos < text.length) {
          if (
            /[\s"'<>)\]}|`?#&;？＃＆；,]/.test(text[pos]) ||
            /^%(?:26|3b|23|3f)/i.test(text.slice(pos))
          ) {
            break;
          }
          pos += 1;
        }
        valueEnd = pos;
        // Dấu câu cuối câu không thuộc giá trị.
        const core = text.slice(valueStart, valueEnd).replace(/[.:!]+$/, '');
        valueEnd = valueStart + core.length;
        pos = valueEnd;
        if (isSecretParam) {
          const firstCompact = otpAuthDecode(core).replace(/[\s\-_.+]+/g, '');
          let continued = false;
          for (;;) {
            const gap = /^[ \t]+|^(?:\r\n|[\r\n])[ \t]*/.exec(text.slice(pos));
            if (!gap) break;
            const group = /^[A-Za-z2-7]{4,}={0,6}/.exec(
              text.slice(pos + gap[0].length),
            );
            if (!group) break;
            const afterGroup = text[pos + gap[0].length + group[0].length];
            const newlineGap = /[\r\n]/.test(gap[0]);
            if (
              !/^[A-Za-z2-7]+={0,6}$/.test(firstCompact) ||
              afterGroup === '=' ||
              (newlineGap && group[0].length < 8) ||
              (!continued && firstCompact.length > 8 && group[0].length < 8) ||
              (/^[a-z]+$/.test(group[0]) && group[0].length < 8 &&
                firstCompact.length >= 16)
            ) {
              break;
            }
            pos += gap[0].length + group[0].length;
            valueEnd = pos;
            continued = true;
          }
        }
      }
      if (!isSecretParam) continue;
      scan.valueRanges.push({ start: valueStart, end: valueEnd });
      const rawValue = text.slice(valueStart, valueEnd);
      const decodedValue = otpAuthDecode(rawValue).trim();
      const compactValue = decodedValue.replace(/[\s\-_.+]+/g, '');
      if (
        decodedValue === '' ||
        embeddedPairValueBenign(decodedValue, altState) ||
        embeddedPairValueBenign(compactValue, altState) ||
        /^(.)\1+$/.test(compactValue) ||
        /^[*•·]+$/.test(decodedValue)
      ) {
        scan.benignValueRanges.push({ start: valueStart, end: valueEnd });
        continue;
      }
      scan.spans.push({ start: valueStart, end: valueEnd, replacement: 'null' });
    }
  }
  return scan;
}

function otpAuthSecretSpans(text: string): StructuredSecretSpan[] {
  return otpAuthScan(text, null).spans;
}

/**
 * mrqc r52 s4: mã QR Wi-Fi trần (chuẩn ZXing
 * WIFI:T:WPA;S:<ssid>;P:<mật khẩu>;;) — trường mật khẩu mang
 * tên một ký tự P nên scanner tên credential/cặp cho qua, dù
 * QR Wi-Fi phòng khám/khu chờ lọt vào ghi chú/nhật ký là lộ
 * mật khẩu mạng thật. Nhận diện theo ngữ pháp trường QR tại
 * chỗ trong văn xuôi: thứ tự trường tùy ý, T/S/P/H/E/I/A/PH2
 * (WPA2-EAP) + trường mở rộng, escape \; \, \: \\ trong giá
 * trị, SSID quote, passphrase có khoảng trắng, dấu phân cách
 * percent/entity/fullwidth, thiếu ;; cuối; P chỉ tính khi có
 * trường ngữ cảnh (S/T/E/I/A/PH2/H) hoặc ;; kết thúc, và giá
 * trị là vật liệu (dài >= 4, không placeholder/che sao/lặp
 * một ký tự). T:nopass mà vẫn kèm P vẫn fail-closed. Span là
 * đúng giá trị P để strip giữ SSID/loại mạng/văn còn lại;
 * mạng mở không P, chỉ SSID, P rỗng/null/placeholder, nhắc
 * định dạng và khóa công khai DPP giữ nguyên. Residual:
 * WIFI:P: trần không ngữ cảnh và không ;;, mật khẩu Wi-Fi
 * đứng một mình không kèm QR, WPS PIN.
 */
const WIFI_QR_COLON = /^(?::|：|%3a|&#58;|&#x3a;|&colon;)/i;
const WIFI_QR_SEMI = /^(?:;|；|%3b|&#59;|&#x3b;|&semi;)/i;
const WIFI_QR_CONTEXT_KEYS = new Set(['S', 'T', 'E', 'I', 'A', 'PH2', 'H']);
const WIFI_QR_PLACEHOLDER_VALUES = new Set([
  'password', 'passwd', 'matkhau', 'mật khẩu', 'secret', 'null',
  'undefined', 'none', 'n/a', 'không có', 'chưa có', '-', '—',
]);

function wifiQrPasswordMaterial(
  rawValue: string,
  terminated: boolean,
): boolean {
  const value = rawValue.replace(/\\(.)/g, '$1').trim();
  if (value.length < 4) return false;
  // Giá trị không có dấu kết thúc trường mà mở đầu bằng từ
  // placeholder là văn mô tả định dạng, không phải passphrase
  // chứa khoảng trắng.
  if (!terminated) {
    const first = value.split(/\s+/)[0].toLowerCase();
    if (WIFI_QR_PLACEHOLDER_VALUES.has(first)) return false;
  }
  if (
    /^(.)\1+$/.test(value) ||
    /^[*•·.]+$/.test(value) ||
    /^<.*>$/.test(value) ||
    /^\$\{.*\}$/.test(value) ||
    /^\$[A-Za-z_][A-Za-z0-9_]*$/.test(value) ||
    /example|placeholder|redacted|your[-_ ]|change[-_ ]?me/i.test(value) ||
    WIFI_QR_PLACEHOLDER_VALUES.has(value.toLowerCase())
  ) {
    return false;
  }
  return new Set(value).size >= 2;
}

function wifiQrSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/wi-?fi/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const marker = /(?<![A-Za-z0-9])wi-?fi[ \t]*/gi;
  let match: RegExpExecArray | null;
  while ((match = marker.exec(text)) !== null) {
    let pos = match.index + match[0].length;
    const colon = WIFI_QR_COLON.exec(text.slice(pos, pos + 8));
    if (!colon) continue;
    pos += colon[0].length;
    const fields: Array<{
      key: string;
      start: number;
      end: number;
      raw: string;
      terminated: boolean;
    }> = [];
    let doubleSemi = false;
    for (let guard = 0; guard < 32; guard += 1) {
      while (text[pos] === ' ' || text[pos] === '\t') pos += 1;
      const semi = WIFI_QR_SEMI.exec(text.slice(pos, pos + 8));
      if (semi) {
        pos += semi[0].length;
        if (fields.length > 0) {
          doubleSemi = true;
          break;
        }
        continue;
      }
      const keyMatch = /^[A-Za-z][A-Za-z0-9_-]{0,15}/.exec(
        text.slice(pos, pos + 16),
      );
      if (!keyMatch) break;
      const key = keyMatch[0].toUpperCase();
      let cursor = pos + keyMatch[0].length;
      while (text[cursor] === ' ' || text[cursor] === '\t') cursor += 1;
      const fieldColon = WIFI_QR_COLON.exec(text.slice(cursor, cursor + 8));
      if (!fieldColon) break;
      cursor += fieldColon[0].length;
      while (text[cursor] === ' ' || text[cursor] === '\t') cursor += 1;
      let valueStart = cursor;
      let valueEnd = cursor;
      if (text[cursor] === '"') {
        let i = cursor + 1;
        while (
          i < text.length &&
          text[i] !== '"' &&
          text[i] !== '\n' &&
          text[i] !== '\r'
        ) {
          if (text[i] === '\\') i += 1;
          i += 1;
        }
        if (text[i] !== '"') break;
        valueStart = cursor + 1;
        valueEnd = i;
        cursor = i + 1;
      } else {
        let i = cursor;
        while (i < text.length) {
          const ch = text[i];
          if (ch === '\\') {
            i += 2;
            continue;
          }
          if (
            ch === '\n' || ch === '\r' || ch === '"' || ch === "'" ||
            ch === '<' || ch === '>' || ch === '`'
          ) {
            break;
          }
          if (WIFI_QR_SEMI.test(text.slice(i, i + 8))) break;
          i += 1;
        }
        valueEnd = Math.min(i, text.length);
        // Passphrase chứa ký tự dừng (<>'`) mà vẫn có dấu kết
        // thúc trường phía sau: span kéo tới dấu đó để strip
        // không để lại đuôi mật khẩu.
        if (
          key === 'P' &&
          valueEnd < text.length &&
          '<>\'`'.includes(text[valueEnd])
        ) {
          const tail = text.slice(valueEnd, valueEnd + 80);
          const tailSemi = /;|；|%3b|&#59;|&#x3b;|&semi;/i.exec(
            tail.split(/[\r\n"]/)[0],
          );
          if (tailSemi) valueEnd += tailSemi.index;
        }
        cursor = valueEnd;
      }
      const sep = WIFI_QR_SEMI.exec(text.slice(cursor, cursor + 8));
      fields.push({
        key,
        start: valueStart,
        end: valueEnd,
        raw: text.slice(valueStart, valueEnd),
        terminated: sep !== null,
      });
      if (!sep) break;
      pos = cursor + sep[0].length;
      if (pos >= text.length) break;
    }
    const hasContext = fields.some((field) =>
      WIFI_QR_CONTEXT_KEYS.has(field.key),
    );
    if (!hasContext && !doubleSemi) continue;
    for (const field of fields) {
      if (field.key !== 'P') continue;
      if (!wifiQrPasswordMaterial(field.raw, field.terminated)) continue;
      spans.push({
        start: field.start,
        end: field.end,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r55 s4: token PASETO trần (residual vòng 54) —
 * v1–v4.local (mã hóa) / .public (ký) + payload base64url +
 * footer tùy chọn, không kèm tên credential và header
 * v4.local không khớp scanner JWT/vendor/Fernet nên nằm dưới
 * khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn; token
 * phiên dán vào ghi chú/nhật ký là bearer credential dùng lại
 * được. Chặn theo header phiên bản/mục đích đúng đặc tả +
 * payload giải mã đủ kích thước tối thiểu từng họ (local:
 * nonce + ciphertext + tag — v1/v3 81, v2 41, v4 65 byte;
 * public: message + chữ ký — v1 RSA 257, v3 ECDSA P-384 97,
 * v2/v4 Ed25519 65 byte) + vật liệu nhị phân thật như vòng
 * 45/54; dấu chấm percent/entity/fullwidth, payload xuống
 * dòng thụt lề (YAML block) và footer đều thuộc span để strip
 * thay toàn token. Nhắc tên PASETO/header trần, v5/private,
 * payload ngắn/dưới ngưỡng từng họ, placeholder x lặp/
 * EXAMPLE/toàn 0/chu kỳ và tên file v4.local.txt giữ nguyên.
 * Residual: mnemonic BIP39, authority user:pass@host thiếu
 * scheme, khóa Fernet 32 byte trần, PASETO payload nhóm
 * khoảng trắng/cắt cụt dưới ngưỡng.
 */
const PASETO_MIN_PAYLOAD_BYTES: Record<string, number> = {
  '1local': 81,
  '1public': 257,
  '2local': 41,
  '2public': 65,
  '3local': 81,
  '3public': 97,
  '4local': 65,
  '4public': 65,
};

const PASETO_DOT = String.raw`(?:\.|%2e|&#46;|&#x2e;|&period;|．)`;
const PASETO_GATE = new RegExp(
  `v[1-4]${PASETO_DOT}(?:local|public)`,
  'i',
);
const PASETO_PATTERN = new RegExp(
  String.raw`(?<![A-Za-z0-9])v([1-4])${PASETO_DOT}(local|public)${PASETO_DOT}` +
    String.raw`([A-Za-z0-9_-]{16,}={0,2}` +
    String.raw`(?:(?:\r\n|[\r\n])[ \t]{2,}[A-Za-z0-9_-]{4,}={0,2})*)` +
    String.raw`(?:${PASETO_DOT}[A-Za-z0-9_-]{4,}={0,2})?` +
    String.raw`(?![A-Za-z0-9_-])`,
  'gi',
);

function pasetoSecretSpans(text: string): StructuredSecretSpan[] {
  if (!PASETO_GATE.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const pattern = PASETO_PATTERN;
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const payload = match[3].replace(/\s+/g, '');
    if (
      containerBodyPlaceholder(payload) ||
      new Set(payload).size < 10
    ) {
      continue;
    }
    const bytes = decodeBase64Token(payload);
    const minBytes =
      PASETO_MIN_PAYLOAD_BYTES[
        `${match[1]}${match[2].toLowerCase()}`
      ];
    if (
      bytes === null ||
      bytes.length < minBytes ||
      !encryptedBlobTailMaterial(bytes)
    ) {
      continue;
    }
    spans.push({
      start: match.index,
      end: match.index + match[0].length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r56 s4: khóa Fernet trần (residual vòng 54/55) — khóa
 * đối xứng 32 byte của Python cryptography mã hóa
 * urlsafe-base64 thành đúng 43 ký tự bảng urlsafe + '='
 * (44 ký tự), không magic/tiền tố nên nằm dưới khóa lành
 * tính/giữa văn xuôi từng lọt nguyên vẹn trong khi token
 * Fernet vòng 54 (gAAAAA...) đã bị chặn — lộ khóa là giải
 * mã được mọi token. Chặn theo đúng hình đứng độc lập (không
 * phải mảnh của token base64 dài hơn; '=' có thể ở dạng
 * percent/entity/fullwidth khi dán qua query/HTML) + vật
 * liệu nhị phân thật: placeholder x lặp/EXAMPLE/chu kỳ,
 * toàn 0/một byte lặp/byte thưa kiểu định danh và base64
 * của văn bản in được/UTF-8 chữ-số giữ nguyên. Base64 chuẩn
 * chứa '+'/'/' nằm ngoài bảng urlsafe, 43 ký tự không đệm
 * (PKCE) và hex 64 không thuộc hình này. Khóa chỉ gồm
 * chữ-số vẫn chặn fail-closed vì không phân biệt được với
 * base64 thường cùng hình. Residual: mnemonic BIP39,
 * authority user:pass@host thiếu scheme, khóa nhóm khoảng
 * trắng/xuống dòng giữa chừng.
 */
const FERNET_KEY_PATTERN =
  /(?<![A-Za-z0-9+/_-])([A-Za-z0-9_-]{43})(?:=|%3[dD]|&#61;|&#x3[dD];|&equals;|＝)(?![A-Za-z0-9_=-])/g;

function fernetKeySecretSpans(
  text: string,
  altState: AltTextState = null,
): StructuredSecretSpan[] {
  // Rot13 giữ nguyên hình 43 ký tự + '=' nên bản thường đã
  // chặn khóa mã hóa rot13; quét thêm ở cách đọc rot13 chỉ
  // làm mất exemption placeholder/văn bản (EXAMPLE/văn bản
  // base64 sau rot13 trông như vật liệu ngẫu nhiên). Cách
  // đọc đảo ngược vẫn cần vì '=' chuyển lên đầu ở bản thường.
  if (altState === 'rot13') return [];
  if (text.length < 44) return [];
  const spans: StructuredSecretSpan[] = [];
  const pattern = FERNET_KEY_PATTERN;
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const token = match[1];
    if (
      containerBodyPlaceholder(token) ||
      new Set(token).size < 16
    ) {
      continue;
    }
    const bytes = decodeBase64Token(`${token}=`);
    if (bytes === null || bytes.length !== 32) continue;
    // Toàn 0/một byte lặp/byte thưa kiểu định danh (đa số 0)
    // không phải vật liệu khóa ngẫu nhiên 32 byte.
    if (new Set(bytes).size < 16) continue;
    if (bytes.filter((byte) => byte === 0).length > 8) continue;
    // Base64 của văn bản in được/UTF-8 chữ-số là dữ liệu văn
    // bản mã hóa, không phải khóa nhị phân.
    if (bytes.every((byte) => byte >= 32 && byte <= 126)) continue;
    try {
      const decoded = new TextDecoder('utf-8', { fatal: true })
        .decode(bytes);
      if (/^[\p{L}\p{N} .,_/-]+$/u.test(decoded)) continue;
    } catch {
      // Không phải UTF-8 hợp lệ: vật liệu nhị phân thật.
    }
    spans.push({
      start: match.index,
      end: match.index + match[0].length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r57 s4: mnemonic BIP39 trần (residual vòng 42-56) —
 * cụm khôi phục 12/15/18/21/24 từ tiếng Anh không kèm tên
 * credential (tên khóa mnemonic/seedPhrase đã đóng vòng 38)
 * nằm dưới khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn;
 * lộ cụm là dẫn xuất được toàn bộ khóa ví. Chặn theo đúng
 * đặc tả BIP39: mọi từ thuộc wordlist tiếng Anh 2048 từ
 * (thứ tự là chỉ số 11 bit) và checksum SHA-256 của entropy
 * khớp số bit cuối, ngăn cách khoảng trắng/tab/xuống dòng/
 * dấu phẩy/chấm phẩy/gạch nối/quote mảng JSON, không phân
 * biệt hoa thường, kể cả cụm nằm trong dãy từ BIP39 dài hơn
 * và dạng mảng từ (bip39MnemonicArrayWindows). Sai checksum
 * (abandon ×12, zoo ×12, dãy từ đầu wordlist), 11 từ, văn
 * xuôi tiếng Anh/tiếng Việt (từ chức năng the/with/from
 * không thuộc wordlist nên dãy đứt) và nhắc tên BIP39 giữ
 * nguyên như Luhn/mod-97/base58check các vòng trước.
 * Residual: mnemonic sai checksum/thiếu từ cuối, wordlist
 * phi-Anh, Electrum/SLIP39, dạng đánh số và tách field
 * word1..word12.
 */
const BIP39_WORD_INDEX = new Map<string, number>(
  (
    'abandon ability able about above absent absorb abstract absurd ' +
    'abuse access accident account accuse achieve acid acoustic ' +
    'acquire across act action actor actress actual adapt add addict ' +
    'address adjust admit adult advance advice aerobic affair afford ' +
    'afraid again age agent agree ahead aim air airport aisle alarm ' +
    'album alcohol alert alien all alley allow almost alone alpha ' +
    'already also alter always amateur amazing among amount amused ' +
    'analyst anchor ancient anger angle angry animal ankle announce ' +
    'annual another answer antenna antique anxiety any apart apology ' +
    'appear apple approve april arch arctic area arena argue arm ' +
    'armed armor army around arrange arrest arrive arrow art ' +
    'artefact artist artwork ask aspect assault asset assist assume ' +
    'asthma athlete atom attack attend attitude attract auction ' +
    'audit august aunt author auto autumn average avocado avoid ' +
    'awake aware away awesome awful awkward axis baby bachelor bacon ' +
    'badge bag balance balcony ball bamboo banana banner bar barely ' +
    'bargain barrel base basic basket battle beach bean beauty ' +
    'because become beef before begin behave behind believe below ' +
    'belt bench benefit best betray better between beyond bicycle ' +
    'bid bike bind biology bird birth bitter black blade blame ' +
    'blanket blast bleak bless blind blood blossom blouse blue blur ' +
    'blush board boat body boil bomb bone bonus book boost border ' +
    'boring borrow boss bottom bounce box boy bracket brain brand ' +
    'brass brave bread breeze brick bridge brief bright bring brisk ' +
    'broccoli broken bronze broom brother brown brush bubble buddy ' +
    'budget buffalo build bulb bulk bullet bundle bunker burden ' +
    'burger burst bus business busy butter buyer buzz cabbage cabin ' +
    'cable cactus cage cake call calm camera camp can canal cancel ' +
    'candy cannon canoe canvas canyon capable capital captain car ' +
    'carbon card cargo carpet carry cart case cash casino castle ' +
    'casual cat catalog catch category cattle caught cause caution ' +
    'cave ceiling celery cement census century cereal certain chair ' +
    'chalk champion change chaos chapter charge chase chat cheap ' +
    'check cheese chef cherry chest chicken chief child chimney ' +
    'choice choose chronic chuckle chunk churn cigar cinnamon circle ' +
    'citizen city civil claim clap clarify claw clay clean clerk ' +
    'clever click client cliff climb clinic clip clock clog close ' +
    'cloth cloud clown club clump cluster clutch coach coast coconut ' +
    'code coffee coil coin collect color column combine come comfort ' +
    'comic common company concert conduct confirm congress connect ' +
    'consider control convince cook cool copper copy coral core corn ' +
    'correct cost cotton couch country couple course cousin cover ' +
    'coyote crack cradle craft cram crane crash crater crawl crazy ' +
    'cream credit creek crew cricket crime crisp critic crop cross ' +
    'crouch crowd crucial cruel cruise crumble crunch crush cry ' +
    'crystal cube culture cup cupboard curious current curtain curve ' +
    'cushion custom cute cycle dad damage damp dance danger daring ' +
    'dash daughter dawn day deal debate debris decade december ' +
    'decide decline decorate decrease deer defense define defy ' +
    'degree delay deliver demand demise denial dentist deny depart ' +
    'depend deposit depth deputy derive describe desert design desk ' +
    'despair destroy detail detect develop device devote diagram ' +
    'dial diamond diary dice diesel diet differ digital dignity ' +
    'dilemma dinner dinosaur direct dirt disagree discover disease ' +
    'dish dismiss disorder display distance divert divide divorce ' +
    'dizzy doctor document dog doll dolphin domain donate donkey ' +
    'donor door dose double dove draft dragon drama drastic draw ' +
    'dream dress drift drill drink drip drive drop drum dry duck ' +
    'dumb dune during dust dutch duty dwarf dynamic eager eagle ' +
    'early earn earth easily east easy echo ecology economy edge ' +
    'edit educate effort egg eight either elbow elder electric ' +
    'elegant element elephant elevator elite else embark embody ' +
    'embrace emerge emotion employ empower empty enable enact end ' +
    'endless endorse enemy energy enforce engage engine enhance ' +
    'enjoy enlist enough enrich enroll ensure enter entire entry ' +
    'envelope episode equal equip era erase erode erosion error ' +
    'erupt escape essay essence estate eternal ethics evidence evil ' +
    'evoke evolve exact example excess exchange excite exclude ' +
    'excuse execute exercise exhaust exhibit exile exist exit exotic ' +
    'expand expect expire explain expose express extend extra eye ' +
    'eyebrow fabric face faculty fade faint faith fall false fame ' +
    'family famous fan fancy fantasy farm fashion fat fatal father ' +
    'fatigue fault favorite feature february federal fee feed feel ' +
    'female fence festival fetch fever few fiber fiction field ' +
    'figure file film filter final find fine finger finish fire firm ' +
    'first fiscal fish fit fitness fix flag flame flash flat flavor ' +
    'flee flight flip float flock floor flower fluid flush fly foam ' +
    'focus fog foil fold follow food foot force forest forget fork ' +
    'fortune forum forward fossil foster found fox fragile frame ' +
    'frequent fresh friend fringe frog front frost frown frozen ' +
    'fruit fuel fun funny furnace fury future gadget gain galaxy ' +
    'gallery game gap garage garbage garden garlic garment gas gasp ' +
    'gate gather gauge gaze general genius genre gentle genuine ' +
    'gesture ghost giant gift giggle ginger giraffe girl give glad ' +
    'glance glare glass glide glimpse globe gloom glory glove glow ' +
    'glue goat goddess gold good goose gorilla gospel gossip govern ' +
    'gown grab grace grain grant grape grass gravity great green ' +
    'grid grief grit grocery group grow grunt guard guess guide ' +
    'guilt guitar gun gym habit hair half hammer hamster hand happy ' +
    'harbor hard harsh harvest hat have hawk hazard head health ' +
    'heart heavy hedgehog height hello helmet help hen hero hidden ' +
    'high hill hint hip hire history hobby hockey hold hole holiday ' +
    'hollow home honey hood hope horn horror horse hospital host ' +
    'hotel hour hover hub huge human humble humor hundred hungry ' +
    'hunt hurdle hurry hurt husband hybrid ice icon idea identify ' +
    'idle ignore ill illegal illness image imitate immense immune ' +
    'impact impose improve impulse inch include income increase ' +
    'index indicate indoor industry infant inflict inform inhale ' +
    'inherit initial inject injury inmate inner innocent input ' +
    'inquiry insane insect inside inspire install intact interest ' +
    'into invest invite involve iron island isolate issue item ivory ' +
    'jacket jaguar jar jazz jealous jeans jelly jewel job join joke ' +
    'journey joy judge juice jump jungle junior junk just kangaroo ' +
    'keen keep ketchup key kick kid kidney kind kingdom kiss kit ' +
    'kitchen kite kitten kiwi knee knife knock know lab label labor ' +
    'ladder lady lake lamp language laptop large later latin laugh ' +
    'laundry lava law lawn lawsuit layer lazy leader leaf learn ' +
    'leave lecture left leg legal legend leisure lemon lend length ' +
    'lens leopard lesson letter level liar liberty library license ' +
    'life lift light like limb limit link lion liquid list little ' +
    'live lizard load loan lobster local lock logic lonely long loop ' +
    'lottery loud lounge love loyal lucky luggage lumber lunar lunch ' +
    'luxury lyrics machine mad magic magnet maid mail main major ' +
    'make mammal man manage mandate mango mansion manual maple ' +
    'marble march margin marine market marriage mask mass master ' +
    'match material math matrix matter maximum maze meadow mean ' +
    'measure meat mechanic medal media melody melt member memory ' +
    'mention menu mercy merge merit merry mesh message metal method ' +
    'middle midnight milk million mimic mind minimum minor minute ' +
    'miracle mirror misery miss mistake mix mixed mixture mobile ' +
    'model modify mom moment monitor monkey monster month moon moral ' +
    'more morning mosquito mother motion motor mountain mouse move ' +
    'movie much muffin mule multiply muscle museum mushroom music ' +
    'must mutual myself mystery myth naive name napkin narrow nasty ' +
    'nation nature near neck need negative neglect neither nephew ' +
    'nerve nest net network neutral never news next nice night noble ' +
    'noise nominee noodle normal north nose notable note nothing ' +
    'notice novel now nuclear number nurse nut oak obey object ' +
    'oblige obscure observe obtain obvious occur ocean october odor ' +
    'off offer office often oil okay old olive olympic omit once one ' +
    'onion online only open opera opinion oppose option orange orbit ' +
    'orchard order ordinary organ orient original orphan ostrich ' +
    'other outdoor outer output outside oval oven over own owner ' +
    'oxygen oyster ozone pact paddle page pair palace palm panda ' +
    'panel panic panther paper parade parent park parrot party pass ' +
    'patch path patient patrol pattern pause pave payment peace ' +
    'peanut pear peasant pelican pen penalty pencil people pepper ' +
    'perfect permit person pet phone photo phrase physical piano ' +
    'picnic picture piece pig pigeon pill pilot pink pioneer pipe ' +
    'pistol pitch pizza place planet plastic plate play please ' +
    'pledge pluck plug plunge poem poet point polar pole police pond ' +
    'pony pool popular portion position possible post potato pottery ' +
    'poverty powder power practice praise predict prefer prepare ' +
    'present pretty prevent price pride primary print priority ' +
    'prison private prize problem process produce profit program ' +
    'project promote proof property prosper protect proud provide ' +
    'public pudding pull pulp pulse pumpkin punch pupil puppy ' +
    'purchase purity purpose purse push put puzzle pyramid quality ' +
    'quantum quarter question quick quit quiz quote rabbit raccoon ' +
    'race rack radar radio rail rain raise rally ramp ranch random ' +
    'range rapid rare rate rather raven raw razor ready real reason ' +
    'rebel rebuild recall receive recipe record recycle reduce ' +
    'reflect reform refuse region regret regular reject relax ' +
    'release relief rely remain remember remind remove render renew ' +
    'rent reopen repair repeat replace report require rescue ' +
    'resemble resist resource response result retire retreat return ' +
    'reunion reveal review reward rhythm rib ribbon rice rich ride ' +
    'ridge rifle right rigid ring riot ripple risk ritual rival ' +
    'river road roast robot robust rocket romance roof rookie room ' +
    'rose rotate rough round route royal rubber rude rug rule run ' +
    'runway rural sad saddle sadness safe sail salad salmon salon ' +
    'salt salute same sample sand satisfy satoshi sauce sausage save ' +
    'say scale scan scare scatter scene scheme school science ' +
    'scissors scorpion scout scrap screen script scrub sea search ' +
    'season seat second secret section security seed seek segment ' +
    'select sell seminar senior sense sentence series service ' +
    'session settle setup seven shadow shaft shallow share shed ' +
    'shell sheriff shield shift shine ship shiver shock shoe shoot ' +
    'shop short shoulder shove shrimp shrug shuffle shy sibling sick ' +
    'side siege sight sign silent silk silly silver similar simple ' +
    'since sing siren sister situate six size skate sketch ski skill ' +
    'skin skirt skull slab slam sleep slender slice slide slight ' +
    'slim slogan slot slow slush small smart smile smoke smooth ' +
    'snack snake snap sniff snow soap soccer social sock soda soft ' +
    'solar soldier solid solution solve someone song soon sorry sort ' +
    'soul sound soup source south space spare spatial spawn speak ' +
    'special speed spell spend sphere spice spider spike spin spirit ' +
    'split spoil sponsor spoon sport spot spray spread spring spy ' +
    'square squeeze squirrel stable stadium staff stage stairs stamp ' +
    'stand start state stay steak steel stem step stereo stick still ' +
    'sting stock stomach stone stool story stove strategy street ' +
    'strike strong struggle student stuff stumble style subject ' +
    'submit subway success such sudden suffer sugar suggest suit ' +
    'summer sun sunny sunset super supply supreme sure surface surge ' +
    'surprise surround survey suspect sustain swallow swamp swap ' +
    'swarm swear sweet swift swim swing switch sword symbol symptom ' +
    'syrup system table tackle tag tail talent talk tank tape target ' +
    'task taste tattoo taxi teach team tell ten tenant tennis tent ' +
    'term test text thank that theme then theory there they thing ' +
    'this thought three thrive throw thumb thunder ticket tide tiger ' +
    'tilt timber time tiny tip tired tissue title toast tobacco ' +
    'today toddler toe together toilet token tomato tomorrow tone ' +
    'tongue tonight tool tooth top topic topple torch tornado ' +
    'tortoise toss total tourist toward tower town toy track trade ' +
    'traffic tragic train transfer trap trash travel tray treat tree ' +
    'trend trial tribe trick trigger trim trip trophy trouble truck ' +
    'true truly trumpet trust truth try tube tuition tumble tuna ' +
    'tunnel turkey turn turtle twelve twenty twice twin twist two ' +
    'type typical ugly umbrella unable unaware uncle uncover under ' +
    'undo unfair unfold unhappy uniform unique unit universe unknown ' +
    'unlock until unusual unveil update upgrade uphold upon upper ' +
    'upset urban urge usage use used useful useless usual utility ' +
    'vacant vacuum vague valid valley valve van vanish vapor various ' +
    'vast vault vehicle velvet vendor venture venue verb verify ' +
    'version very vessel veteran viable vibrant vicious victory ' +
    'video view village vintage violin virtual virus visa visit ' +
    'visual vital vivid vocal voice void volcano volume vote voyage ' +
    'wage wagon wait walk wall walnut want warfare warm warrior wash ' +
    'wasp waste water wave way wealth weapon wear weasel weather web ' +
    'wedding weekend weird welcome west wet whale what wheat wheel ' +
    'when where whip whisper wide width wife wild will win window ' +
    'wine wing wink winner winter wire wisdom wise wish witness wolf ' +
    'woman wonder wood wool word work world worry worth wrap wreck ' +
    'wrestle wrist write wrong yard year yellow you young youth ' +
    'zebra zero zone zoo'
  )
    .split(' ')
    .map((word, index) => [word, index] as const),
);
const BIP39_WORD_COUNTS = [24, 21, 18, 15, 12] as const;

function bip39ChecksumValid(indices: readonly number[]): boolean {
  const totalBits = indices.length * 11;
  const entropyBits = (totalBits * 32) / 33;
  const entropy = new Uint8Array(entropyBits / 8);
  let bitPos = 0;
  for (const index of indices) {
    for (let bit = 10; bit >= 0; bit -= 1) {
      if (bitPos < entropyBits && ((index >> bit) & 1) === 1) {
        entropy[bitPos >> 3] |= 1 << (7 - (bitPos & 7));
      }
      bitPos += 1;
    }
  }
  const checksumBits = totalBits - entropyBits;
  const expected = sha256Bytes(entropy)[0] >> (8 - checksumBits);
  const actual =
    indices[indices.length - 1] & ((1 << checksumBits) - 1);
  return actual === expected;
}

/**
 * Cửa sổ mnemonic hợp lệ trong dãy chỉ số từ (null = từ ngoài
 * wordlist/dấu ngắt dãy). Ưu tiên cửa sổ dài nhất mà phần còn
 * lại của dãy không bị lẻ 1-11 từ (hai cụm 12 nối nhau không
 * bị cửa sổ 21 khớp checksum ngẫu nhiên nuốt mất).
 */
function bip39MnemonicWindows(
  indices: readonly (number | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let start = 0;
  while (start < indices.length) {
    if (indices[start] === null) {
      start += 1;
      continue;
    }
    let runEnd = start;
    while (runEnd < indices.length && indices[runEnd] !== null) {
      runEnd += 1;
    }
    let at = start;
    while (at < runEnd) {
      const remaining = runEnd - at;
      const candidates = BIP39_WORD_COUNTS.filter(
        (count) => count <= remaining,
      ).sort((a, b) => {
        const orphanA = remaining - a > 0 && remaining - a < 12 ? 1 : 0;
        const orphanB = remaining - b > 0 && remaining - b < 12 ? 1 : 0;
        return orphanA - orphanB || b - a;
      });
      let matched = 0;
      for (const count of candidates) {
        if (
          bip39ChecksumValid(
            indices.slice(at, at + count) as number[],
          )
        ) {
          matched = count;
          break;
        }
      }
      if (matched > 0) {
        windows.push([at, at + matched]);
        at += matched;
      } else {
        at += 1;
      }
    }
    start = runEnd;
  }
  return windows;
}

function bip39MnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm ngắn nhất 12 từ 3 chữ + 11 dấu ngăn cách.
  if (text.length < 47 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    index: number | null;
  }> = [];
  const pattern = /[A-Za-z]{3,8}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    tokens.push({
      start,
      end,
      index: standalone
        ? (BIP39_WORD_INDEX.get(match[0].toLowerCase()) ?? null)
        : null,
    });
  }
  if (tokens.filter((token) => token.index !== null).length < 12) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const indices: Array<number | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) indices.push(null);
    }
    indices.push(token.index);
  });
  // Chỉ số trong indices lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of bip39MnemonicWindows(indices)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ khôi phục (["abandon", ...]) dưới khóa lành tính. */
function bip39MnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 12) return [];
  const indices = value.map((item) =>
    typeof item === 'string'
      ? (BIP39_WORD_INDEX.get(item.trim().toLowerCase()) ?? null)
      : null,
  );
  return bip39MnemonicWindows(indices);
}

/**
 * mrqc r63 s4: share mnemonic SLIP-0039 (Shamir) trần
 * (residual vòng 57/61/62) — share 20 từ (bí mật 128 bit)
 * hoặc 33 từ (256 bit), kể cả độ dài trung gian bí mật bội
 * 16 bit 128-256, thuộc wordlist 1024 từ, nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn vì scanner
 * mnemonic vòng 57 chỉ nhận wordlist/checksum BIP39. Đủ
 * ngưỡng share là khôi phục được bí mật gốc. Chặn theo đúng
 * đặc tả SLIP-0039: mọi từ thuộc wordlist (thứ tự là chỉ số
 * 10 bit), metadata id/ext/e/GI/Gt/g/I/t hợp lệ (Gt <= g,
 * GI <= g), bit đệm đầu share value bằng 0, checksum RS1024
 * 30 bit với chuỗi tùy biến "shamir"/"shamir_extendable"
 * theo bit ext, ngăn cách khoảng trắng/tab/xuống dòng/dấu
 * phẩy/chấm phẩy/gạch nối/quote mảng JSON, không phân biệt
 * hoa thường, kể cả share trong dãy từ dài hơn và dạng mảng
 * từ (slip39ShareArrayWindows). Sai checksum, 19 từ,
 * metadata lệch ngưỡng/bit đệm khác 0 dù checksum khớp, văn
 * xuôi Anh/Việt và nhắc tên SLIP39/Shamir giữ nguyên như
 * checksum BIP39 vòng 57. Residual: Electrum/Monero
 * mnemonic, share đánh số, cột share mỗi từ một ô.
 */
const SLIP39_WORD_INDEX = new Map<string, number>(
  (
    'academic acid acne acquire acrobat activity actress adapt ' +
    'adequate adjust admit adorn adult advance advocate afraid again ' +
    'agency agree aide aircraft airline airport ajar alarm album ' +
    'alcohol alien alive alpha already alto aluminum always amazing ' +
    'ambition amount amuse analysis anatomy ancestor ancient angel ' +
    'angry animal answer antenna anxiety apart aquatic arcade arena ' +
    'argue armed artist artwork aspect auction august aunt average ' +
    'aviation avoid award away axis axle beam beard beaver become ' +
    'bedroom behavior being believe belong benefit best beyond bike ' +
    'biology birthday bishop black blanket blessing blimp blind blue ' +
    'body bolt boring born both boundary bracelet branch brave breathe ' +
    'briefing broken brother browser bucket budget building bulb bulge ' +
    'bumpy bundle burden burning busy buyer cage calcium camera campus ' +
    'canyon capacity capital capture carbon cards careful cargo carpet ' +
    'carve category cause ceiling center ceramic champion change ' +
    'charity check chemical chest chew chubby cinema civil class clay ' +
    'cleanup client climate clinic clock clogs closet clothes club ' +
    'cluster coal coastal coding column company corner costume counter ' +
    'course cover cowboy cradle craft crazy credit cricket criminal ' +
    'crisis critical crowd crucial crunch crush crystal cubic cultural ' +
    'curious curly custody cylinder daisy damage dance darkness ' +
    'database daughter deadline deal debris debut decent decision ' +
    'declare decorate decrease deliver demand density deny depart ' +
    'depend depict deploy describe desert desire desktop destroy ' +
    'detailed detect device devote diagnose dictate diet dilemma ' +
    'diminish dining diploma disaster discuss disease dish dismiss ' +
    'display distance dive divorce document domain domestic dominant ' +
    'dough downtown dragon dramatic dream dress drift drink drove drug ' +
    'dryer duckling duke duration dwarf dynamic early earth easel easy ' +
    'echo eclipse ecology edge editor educate either elbow elder ' +
    'election elegant element elephant elevator elite else email ' +
    'emerald emission emperor emphasis employer empty ending endless ' +
    'endorse enemy energy enforce engage enjoy enlarge entrance ' +
    'envelope envy epidemic episode equation equip eraser erode escape ' +
    'estate estimate evaluate evening evidence evil evoke exact ' +
    'example exceed exchange exclude excuse execute exercise exhaust ' +
    'exotic expand expect explain express extend extra eyebrow ' +
    'facility fact failure faint fake false family famous fancy fangs ' +
    'fantasy fatal fatigue favorite fawn fiber fiction filter finance ' +
    'findings finger firefly firm fiscal fishing fitness flame flash ' +
    'flavor flea flexible flip float floral fluff focus forbid force ' +
    'forecast forget formal fortune forward founder fraction fragment ' +
    'frequent freshman friar fridge friendly frost froth frozen fumes ' +
    'funding furl fused galaxy game garbage garden garlic gasoline ' +
    'gather general genius genre genuine geology gesture glad glance ' +
    'glasses glen glimpse goat golden graduate grant grasp gravity ' +
    'gray greatest grief grill grin grocery gross group grownup grumpy ' +
    'guard guest guilt guitar gums hairy hamster hand hanger harvest ' +
    'have havoc hawk hazard headset health hearing heat helpful herald ' +
    'herd hesitate hobo holiday holy home hormone hospital hour huge ' +
    'human humidity hunting husband hush husky hybrid idea identify ' +
    'idle image impact imply improve impulse include income increase ' +
    'index indicate industry infant inform inherit injury inmate ' +
    'insect inside install intend intimate invasion involve iris ' +
    'island isolate item ivory jacket jerky jewelry join judicial ' +
    'juice jump junction junior junk jury justice kernel keyboard ' +
    'kidney kind kitchen knife knit laden ladle ladybug lair lamp ' +
    'language large laser laundry lawsuit leader leaf learn leaves ' +
    'lecture legal legend legs lend length level liberty library ' +
    'license lift likely lilac lily lips liquid listen literary living ' +
    'lizard loan lobe location losing loud loyalty luck lunar lunch ' +
    'lungs luxury lying lyrics machine magazine maiden mailman main ' +
    'makeup making mama manager mandate mansion manual marathon march ' +
    'market marvel mason material math maximum mayor meaning medal ' +
    'medical member memory mental merchant merit method metric midst ' +
    'mild military mineral minister miracle mixed mixture mobile ' +
    'modern modify moisture moment morning mortgage mother mountain ' +
    'mouse move much mule multiple muscle museum music mustang nail ' +
    'national necklace negative nervous network news nuclear numb ' +
    'numerous nylon oasis obesity object observe obtain ocean often ' +
    'olympic omit oral orange orbit order ordinary organize ounce oven ' +
    'overall owner paces pacific package paid painting pajamas pancake ' +
    'pants papa paper parcel parking party patent patrol payment ' +
    'payroll peaceful peanut peasant pecan penalty pencil percent ' +
    'perfect permit petition phantom pharmacy photo phrase physics ' +
    'pickup picture piece pile pink pipeline pistol pitch plains plan ' +
    'plastic platform playoff pleasure plot plunge practice prayer ' +
    'preach predator pregnant premium prepare presence prevent priest ' +
    'primary priority prisoner privacy prize problem process profile ' +
    'program promise prospect provide prune public pulse pumps punish ' +
    'puny pupal purchase purple python quantity quarter quick quiet ' +
    'race racism radar railroad rainbow raisin random ranked rapids ' +
    'raspy reaction realize rebound rebuild recall receiver recover ' +
    'regret regular reject relate remember remind remove render repair ' +
    'repeat replace require rescue research resident response result ' +
    'retailer retreat reunion revenue review reward rhyme rhythm rich ' +
    'rival river robin rocky romantic romp roster round royal ruin ' +
    'ruler rumor sack safari salary salon salt satisfy satoshi saver ' +
    'says scandal scared scatter scene scholar science scout scramble ' +
    'screw script scroll seafood season secret security segment senior ' +
    'shadow shaft shame shaped sharp shelter sheriff short should ' +
    'shrimp sidewalk silent silver similar simple single sister skin ' +
    'skunk slap slavery sled slice slim slow slush smart smear smell ' +
    'smirk smith smoking smug snake snapshot sniff society software ' +
    'soldier solution soul source space spark speak species spelling ' +
    'spend spew spider spill spine spirit spit spray sprinkle square ' +
    'squeeze stadium staff standard starting station stay steady step ' +
    'stick stilt story strategy strike style subject submit sugar ' +
    'suitable sunlight superior surface surprise survive sweater ' +
    'swimming swing switch symbolic sympathy syndrome system tackle ' +
    'tactics tadpole talent task taste taught taxi teacher teammate ' +
    'teaspoon temple tenant tendency tension terminal testify texture ' +
    'thank that theater theory therapy thorn threaten thumb thunder ' +
    'ticket tidy timber timely ting tofu together tolerate total toxic ' +
    'tracks traffic training transfer trash traveler treat trend trial ' +
    'tricycle trip triumph trouble true trust twice twin type typical ' +
    'ugly ultimate umbrella uncover undergo unfair unfold unhappy ' +
    'union universe unkind unknown unusual unwrap upgrade upstairs ' +
    'username usher usual valid valuable vampire vanish various vegan ' +
    'velvet venture verdict verify very veteran vexed victim video ' +
    'view vintage violence viral visitor visual vitamins vocal voice ' +
    'volume voter voting walnut warmth warn watch wavy wealthy weapon ' +
    'webcam welcome welfare western width wildlife window wine ' +
    'wireless wisdom withdraw wits wolf woman work worthy wrap wrist ' +
    'writing wrote year yelp yield yoga zero'
  )
    .split(' ')
    .map((word, index) => [word, index] as const),
);
// Bí mật 128-256 bit bội 16 bit: 20/22/23/25/27/28/30/31/33 từ.
const SLIP39_WORD_COUNTS = [33, 31, 30, 28, 27, 25, 23, 22, 20] as const;
const SLIP39_RS1024_GEN = [
  0xe0e040, 0x1c1c080, 0x3838100, 0x7070200, 0xe0e0009, 0x1c0c2412,
  0x38086c24, 0x3090fc48, 0x21b1f890, 0x3f3f120,
] as const;

function slip39ShareValid(indices: readonly number[]): boolean {
  // Metadata 40 bit đầu: id 15 | ext 1 | e 4 | GI 4 | Gt 4 |
  // g 4 | I 4 | t 4; Gt/g lưu ngưỡng/số nhóm trừ 1.
  const groupIndex = indices[2] >> 6;
  const groupThreshold = (indices[2] >> 2) & 15;
  const groupCount = ((indices[2] & 3) << 2) | (indices[3] >> 8);
  if (groupThreshold > groupCount || groupIndex > groupCount) {
    return false;
  }
  // Share value đệm bit 0 ở đầu cho tròn bội 10 bit.
  const paddedBits = indices.length * 10 - 70;
  const paddingBits = paddedBits - Math.floor(paddedBits / 16) * 16;
  if (paddingBits > 0 && indices[4] >> (10 - paddingBits) !== 0) {
    return false;
  }
  // Checksum RS1024: chuỗi tùy biến theo bit ext (bit 4 từ 2).
  const customization =
    ((indices[1] >> 4) & 1) === 1 ? 'shamir_extendable' : 'shamir';
  let chk = 1;
  const feed = (value: number) => {
    const top = chk >> 20;
    chk = ((chk & 0xfffff) << 10) ^ value;
    for (let i = 0; i < 10; i += 1) {
      if (((top >> i) & 1) === 1) chk ^= SLIP39_RS1024_GEN[i];
    }
  };
  for (const ch of customization) feed(ch.charCodeAt(0));
  for (const index of indices) feed(index);
  return chk === 1;
}

/**
 * Cửa sổ share hợp lệ trong dãy chỉ số từ (null = từ ngoài
 * wordlist/dấu ngắt dãy), cùng nguyên tắc cửa sổ BIP39 vòng
 * 57: ưu tiên cửa sổ dài nhất mà phần còn lại không lẻ dưới
 * 20 từ (hai share 20 nối nhau không bị cửa sổ 33 nuốt mất).
 */
function slip39ShareWindows(
  indices: readonly (number | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let start = 0;
  while (start < indices.length) {
    if (indices[start] === null) {
      start += 1;
      continue;
    }
    let runEnd = start;
    while (runEnd < indices.length && indices[runEnd] !== null) {
      runEnd += 1;
    }
    let at = start;
    while (at < runEnd) {
      const remaining = runEnd - at;
      const candidates = SLIP39_WORD_COUNTS.filter(
        (count) => count <= remaining,
      ).sort((a, b) => {
        const orphanA = remaining - a > 0 && remaining - a < 20 ? 1 : 0;
        const orphanB = remaining - b > 0 && remaining - b < 20 ? 1 : 0;
        return orphanA - orphanB || b - a;
      });
      let matched = 0;
      for (const count of candidates) {
        if (slip39ShareValid(indices.slice(at, at + count) as number[])) {
          matched = count;
          break;
        }
      }
      if (matched > 0) {
        windows.push([at, at + matched]);
        at += matched;
      } else {
        at += 1;
      }
    }
    start = runEnd;
  }
  return windows;
}

function slip39ShareSecretSpans(text: string): StructuredSecretSpan[] {
  // Share ngắn nhất 20 từ 4 chữ + 19 dấu ngăn cách.
  if (text.length < 99 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    index: number | null;
  }> = [];
  const pattern = /[A-Za-z]{4,8}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    tokens.push({
      start,
      end,
      index: standalone
        ? (SLIP39_WORD_INDEX.get(match[0].toLowerCase()) ?? null)
        : null,
    });
  }
  if (tokens.filter((token) => token.index !== null).length < 20) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy như BIP39.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const indices: Array<number | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) indices.push(null);
    }
    indices.push(token.index);
  });
  // Chỉ số trong indices lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of slip39ShareWindows(indices)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ share (["academic", ...]) dưới khóa lành tính. */
function slip39ShareArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 20) return [];
  const indices = value.map((item) =>
    typeof item === 'string'
      ? (SLIP39_WORD_INDEX.get(item.trim().toLowerCase()) ?? null)
      : null,
  );
  return slip39ShareWindows(indices);
}

/**
 * mrqc r64 s4: mnemonic Electrum trần (residual vòng 57/63)
 * — cụm 12 từ (hoặc 24 từ) thuộc wordlist tiếng Anh 2048 từ
 * dùng chung BIP39 nhưng không có checksum BIP39: tính hợp
 * lệ nằm ở tiền tố phiên bản của HMAC-SHA512(key=
 * "Seed version", cụm đã chuẩn hóa chữ thường, một khoảng
 * trắng giữa các từ) — 01 standard, 100 segwit, 101 2FA,
 * 102 2FA segwit. Cụm Electrum thật gần như luôn sai
 * checksum BIP39 nên scanner vòng 57 bỏ qua, nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn; lộ cụm là
 * dẫn xuất được toàn bộ khóa ví. Chặn theo đúng đặc tả
 * Electrum (mọi từ thuộc wordlist, tiền tố HMAC khớp),
 * ngăn cách khoảng trắng/tab/xuống dòng/dấu phẩy/chấm phẩy/
 * gạch nối/quote mảng JSON, không phân biệt hoa thường, kể
 * cả cụm trong dãy từ dài hơn và dạng mảng từ
 * (electrumMnemonicArrayWindows). Sai tiền tố phiên bản
 * đồng thời sai checksum BIP39, 11 từ, văn xuôi Anh/Việt
 * và nhắc tên Electrum/Monero giữ nguyên như checksum
 * BIP39 vòng 57. Residual: mnemonic Monero 25/13 từ
 * (wordlist 1626 từ riêng), Electrum cũ pre-2.0 cùng
 * wordlist 1626 không checksum, wordlist phi-Anh, dạng
 * đánh số và cột mnemonic mỗi từ một ô.
 */
const SHA512_MASK = (1n << 64n) - 1n;
let sha512ConstantsCache: { h: bigint[]; k: bigint[] } | null = null;

/**
 * Hằng số SHA-512 theo FIPS 180-4: H là phần thập phân căn
 * bậc hai của 8 số nguyên tố đầu, K là phần thập phân căn
 * bậc ba của 80 số nguyên tố đầu, nhân 2^64 — suy bằng căn
 * nguyên BigInt lúc chạy thay vì chép tay 88 hằng 64 bit.
 */
function sha512Constants(): { h: bigint[]; k: bigint[] } {
  if (sha512ConstantsCache !== null) return sha512ConstantsCache;
  const primes: number[] = [];
  for (let candidate = 2; primes.length < 80; candidate += 1) {
    if (primes.every((prime) => candidate % prime !== 0)) {
      primes.push(candidate);
    }
  }
  const integerRoot = (value: bigint, degree: number): bigint => {
    const power = BigInt(degree - 1);
    let root =
      1n << BigInt(Math.ceil(value.toString(2).length / degree));
    for (;;) {
      const next = (power * root + value / root ** power) / BigInt(degree);
      if (next >= root) return root;
      root = next;
    }
  };
  sha512ConstantsCache = {
    h: primes
      .slice(0, 8)
      .map((prime) => integerRoot(BigInt(prime) << 128n, 2) & SHA512_MASK),
    k: primes.map(
      (prime) => integerRoot(BigInt(prime) << 192n, 3) & SHA512_MASK,
    ),
  };
  return sha512ConstantsCache;
}

/** SHA-512 thuần (strip chạy cả phía client, không node:crypto). */
function sha512Bytes(
  data: Uint8Array,
  initialState?: readonly bigint[],
): Uint8Array {
  const { h: initial, k } = sha512Constants();
  const state = [...(initialState ?? initial)];
  const padded = new Uint8Array(
    Math.ceil((data.length + 17) / 128) * 128,
  );
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setBigUint64(padded.length - 8, BigInt(data.length * 8));
  const rotr = (value: bigint, bits: number): bigint =>
    ((value >> BigInt(bits)) | (value << BigInt(64 - bits))) &
    SHA512_MASK;
  const w = new Array<bigint>(80).fill(0n);
  for (let block = 0; block < padded.length; block += 128) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getBigUint64(block + i * 8);
    }
    for (let i = 16; i < 80; i += 1) {
      const s0 =
        rotr(w[i - 15], 1) ^ rotr(w[i - 15], 8) ^ (w[i - 15] >> 7n);
      const s1 =
        rotr(w[i - 2], 19) ^ rotr(w[i - 2], 61) ^ (w[i - 2] >> 6n);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & SHA512_MASK;
    }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 80; i += 1) {
      const sum1 = rotr(e, 14) ^ rotr(e, 18) ^ rotr(e, 41);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + ch + k[i] + w[i]) & SHA512_MASK;
      const sum0 = rotr(a, 28) ^ rotr(a, 34) ^ rotr(a, 39);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + maj) & SHA512_MASK;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) & SHA512_MASK;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) & SHA512_MASK;
    }
    const round = [a, b, c, d, e, f, g, h];
    for (let i = 0; i < 8; i += 1) {
      state[i] = (state[i] + round[i]) & SHA512_MASK;
    }
  }
  const out = new Uint8Array(64);
  const outView = new DataView(out.buffer);
  state.forEach((word, i) => outView.setBigUint64(i * 8, word));
  return out;
}

/**
 * mrqc r67 s4: SHA-512/256 (FIPS 180-4) — lõi SHA-512 với
 * IV riêng, cắt 32 byte đầu; checksum mnemonic Algorand
 * dùng bản này chứ không phải SHA-512 thường.
 */
const SHA512_256_IV = [
  0x22312194fc2bf72cn, 0x9f555fa3c84c64c2n, 0x2393b86b6f53b151n,
  0x963877195940eabdn, 0x96283ee2a88effe3n, 0xbe5e1e2553863992n,
  0x2b0199fc2c85b8aan, 0x0eb72ddc81c52ca2n,
] as const;

function sha512_256Bytes(data: Uint8Array): Uint8Array {
  return sha512Bytes(data, SHA512_256_IV).slice(0, 32);
}

const electrumValidCache = new Map<string, boolean>();

/** Tiền tố phiên bản Electrum của cụm đã chuẩn hóa có hợp lệ. */
function electrumMnemonicValid(words: readonly string[]): boolean {
  const phrase = words.join(' ');
  const cached = electrumValidCache.get(phrase);
  if (cached !== undefined) return cached;
  const key = 'Seed version';
  const inner = new Uint8Array(128 + phrase.length);
  const outer = new Uint8Array(128 + 64);
  for (let i = 0; i < 128; i += 1) {
    const keyByte = i < key.length ? key.charCodeAt(i) : 0;
    inner[i] = keyByte ^ 0x36;
    outer[i] = keyByte ^ 0x5c;
  }
  for (let i = 0; i < phrase.length; i += 1) {
    inner[128 + i] = phrase.charCodeAt(i);
  }
  outer.set(sha512Bytes(inner), 128);
  const digest = sha512Bytes(outer);
  // 01 standard (byte đầu 0x01); 100/101/102 segwit/2FA/
  // 2FA segwit (byte đầu 0x10, nibble cao byte hai 0/1/2).
  const valid =
    digest[0] === 0x01 ||
    (digest[0] === 0x10 && digest[1] >> 4 <= 2);
  if (electrumValidCache.size >= 1024) electrumValidCache.clear();
  electrumValidCache.set(phrase, valid);
  return valid;
}

/**
 * Cửa sổ cụm Electrum hợp lệ trong dãy từ (null = từ ngoài
 * wordlist/dấu ngắt dãy), cùng nguyên tắc cửa sổ BIP39 vòng
 * 57: ưu tiên cửa sổ dài nhất mà phần còn lại không lẻ dưới
 * 12 từ (hai cụm 12 nối nhau không bị cửa sổ 24 nuốt mất).
 */
function electrumMnemonicWindows(
  words: readonly (string | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let start = 0;
  while (start < words.length) {
    if (words[start] === null) {
      start += 1;
      continue;
    }
    let runEnd = start;
    while (runEnd < words.length && words[runEnd] !== null) {
      runEnd += 1;
    }
    let at = start;
    while (at < runEnd) {
      const remaining = runEnd - at;
      const candidates = [24, 12]
        .filter((count) => count <= remaining)
        .sort((a, b) => {
          const orphanA = remaining - a > 0 && remaining - a < 12 ? 1 : 0;
          const orphanB = remaining - b > 0 && remaining - b < 12 ? 1 : 0;
          return orphanA - orphanB || b - a;
        });
      let matched = 0;
      for (const count of candidates) {
        if (
          electrumMnemonicValid(words.slice(at, at + count) as string[])
        ) {
          matched = count;
          break;
        }
      }
      if (matched > 0) {
        windows.push([at, at + matched]);
        at += matched;
      } else {
        at += 1;
      }
    }
    start = runEnd;
  }
  return windows;
}

function electrumMnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm ngắn nhất 12 từ 3 chữ + 11 dấu ngăn cách.
  if (text.length < 47 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    word: string | null;
  }> = [];
  const pattern = /[A-Za-z]{3,8}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    const lower = match[0].toLowerCase();
    tokens.push({
      start,
      end,
      word: standalone && BIP39_WORD_INDEX.has(lower) ? lower : null,
    });
  }
  if (tokens.filter((token) => token.word !== null).length < 12) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy như BIP39.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const words: Array<string | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) words.push(null);
    }
    words.push(token.word);
  });
  // Chỉ số trong words lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of electrumMnemonicWindows(words)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ Electrum (["abandon", ...]) dưới khóa lành tính. */
function electrumMnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 12) return [];
  const words = value.map((item) => {
    if (typeof item !== 'string') return null;
    const lower = item.trim().toLowerCase();
    return BIP39_WORD_INDEX.has(lower) ? lower : null;
  });
  return electrumMnemonicWindows(words);
}

/**
 * mrqc r65 s4: mnemonic Polyseed trần (residual vòng
 * 57/63/64) — cụm 16 từ thuộc wordlist tiếng Anh 2048 từ
 * dùng chung BIP39, từ đầu là checksum đa thức trên
 * GF(2048) (đa thức nguyên thủy x^11+x^2+1): syndrome
 * sum coeff[i]*2^i bằng 0 sau khi XOR coin flag vào từ thứ
 * hai (coin đã đăng ký 0 Monero, 1 Aeon, 2 Wownero, 3
 * Beldex, nên syndrome cụm trần thuộc {0, 2, 4, 6} vì coin
 * đóng góp coin*2), 15 từ còn lại mang 150 bit bí mật + 5
 * bit feature + 10 bit ngày sinh ví. 16 không phải độ dài
 * BIP39/Electrum/SLIP-0039 nên scanner vòng 57/63/64 bỏ
 * qua, nằm dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn; lộ cụm là dẫn xuất được khóa chi tiêu
 * Monero. Chặn theo đúng đặc tả Polyseed (mọi từ thuộc
 * wordlist, syndrome khớp coin đã đăng ký), kể cả dạng
 * viết tắt đúng 4 ký tự đầu mỗi từ mà ví chấp nhận khi
 * khôi phục (4 ký tự đầu duy nhất trong wordlist), ngăn
 * cách khoảng trắng/tab/xuống dòng/dấu phẩy/chấm phẩy/gạch
 * nối/quote mảng JSON, không phân biệt hoa thường, kể cả
 * cụm trong dãy từ dài hơn và dạng mảng từ
 * (polyseedMnemonicArrayWindows). Sai checksum, 15 từ,
 * abandon lặp 16 (syndrome 0 nhưng bí mật 0 placeholder),
 * dãy đầu wordlist, văn xuôi Anh/Việt và nhắc tên
 * Polyseed/Monero giữ nguyên như checksum BIP39 vòng 57.
 * Residual: mnemonic Monero legacy 25/13 từ (wordlist
 * 1626 từ riêng), Electrum cũ pre-2.0 cùng wordlist 1626
 * không checksum, Polyseed coin flag >3, wordlist phi-Anh,
 * dạng đánh số và cột mnemonic mỗi từ một ô.
 */
const BIP39_PREFIX4_INDEX = new Map<string, number>(
  [...BIP39_WORD_INDEX].map(
    ([word, index]) => [word.slice(0, 4), index] as const,
  ),
);

/** Chỉ số từ Polyseed: từ đầy đủ hoặc viết tắt đúng 4 ký tự. */
function polyseedWordIndex(lower: string): number | null {
  const exact = BIP39_WORD_INDEX.get(lower);
  if (exact !== undefined) return exact;
  if (lower.length === 4) {
    return BIP39_PREFIX4_INDEX.get(lower) ?? null;
  }
  return null;
}

function polyseedMnemonicValid(indices: readonly number[]): boolean {
  // abandon lặp 16: syndrome 0 nhưng bí mật 0 placeholder.
  if (indices.every((index) => index === 0)) return false;
  let syndrome = 0;
  for (let i = indices.length - 1; i >= 0; i -= 1) {
    // Nhân 2 trên GF(2048): dịch trái, rút gọn mod x^11+x^2+1.
    syndrome <<= 1;
    if ((syndrome & 0x800) !== 0) syndrome ^= 0x805;
    syndrome ^= indices[i];
  }
  // Coin flag 0..3 XOR vào từ thứ hai đóng góp coin*2.
  return syndrome === 0 || syndrome === 2 || syndrome === 4 || syndrome === 6;
}

/**
 * Cửa sổ cụm Polyseed hợp lệ trong dãy chỉ số từ (null = từ
 * ngoài wordlist/dấu ngắt dãy), cùng nguyên tắc cửa sổ
 * BIP39 vòng 57: khớp thì nhảy trọn 16 từ (hai cụm nối nhau
 * không nuốt lẫn), không khớp thì trượt một từ (cụm nằm sau
 * từ wordlist lạ vẫn bắt được).
 */
function polyseedMnemonicWindows(
  indices: readonly (number | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let at = 0;
  while (at + 16 <= indices.length) {
    const window = indices.slice(at, at + 16);
    if (
      window.every((index) => index !== null) &&
      polyseedMnemonicValid(window as number[])
    ) {
      windows.push([at, at + 16]);
      at += 16;
    } else {
      at += 1;
    }
  }
  return windows;
}

function polyseedMnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm ngắn nhất 16 từ 3 chữ + 15 dấu ngăn cách.
  if (text.length < 63 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    index: number | null;
  }> = [];
  const pattern = /[A-Za-z]{3,8}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    tokens.push({
      start,
      end,
      index: standalone
        ? polyseedWordIndex(match[0].toLowerCase())
        : null,
    });
  }
  if (tokens.filter((token) => token.index !== null).length < 16) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy như BIP39.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const indices: Array<number | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) indices.push(null);
    }
    indices.push(token.index);
  });
  // Chỉ số trong indices lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of polyseedMnemonicWindows(indices)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ Polyseed (["abandon", ...]) dưới khóa lành tính. */
function polyseedMnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 16) return [];
  const indices = value.map((item) =>
    typeof item === 'string'
      ? polyseedWordIndex(item.trim().toLowerCase())
      : null,
  );
  return polyseedMnemonicWindows(indices);
}

/**
 * mrqc r66 s4: mnemonic Monero legacy trần (residual vòng
 * 57/63/64/65) — cụm 25 từ (24 từ dữ liệu mã hóa khóa chi
 * tiêu 32 byte: mỗi nhóm 3 từ giải ra một số 32 bit
 * little-endian trên wordlist tiếng Anh 1626 từ riêng của
 * Monero, thứ tự là chỉ số; từ thứ 25 là checksum CRC32
 * của chuỗi tiền tố 3 ký tự của 24 từ dữ liệu modulo 24
 * chọn lại một từ trong cụm) và cụm 13 từ MyMonero (12 từ
 * dữ liệu + checksum modulo 12). Wordlist khác BIP39 nên
 * scanner vòng 57/63/64/65 bỏ qua, nằm dưới khóa lành
 * tính/giữa văn xuôi từng lọt nguyên vẹn; lộ cụm là khôi
 * phục được khóa chi tiêu. Chặn theo đúng đặc tả legacy
 * (mọi từ thuộc wordlist, mỗi nhóm 3 từ giải ra số <
 * 2^32, checksum CRC32 khớp), kể cả dạng tiền tố đúng 3
 * ký tự mỗi từ mà ví chấp nhận khi khôi phục (3 ký tự đầu
 * duy nhất trong wordlist), ngăn cách khoảng trắng/tab/
 * xuống dòng/dấu phẩy/chấm phẩy/gạch nối/quote mảng JSON,
 * không phân biệt hoa thường, kể cả cụm trong dãy từ dài
 * hơn và dạng mảng từ (moneroLegacyMnemonicArrayWindows).
 * Sai checksum, 24 từ thiếu checksum, abbey lặp 25 (khóa
 * 0 placeholder, checksum luôn khớp vì mọi từ giống nhau),
 * dãy đầu wordlist, văn xuôi Anh/Việt và nhắc tên
 * Monero/Polyseed giữ nguyên như checksum BIP39 vòng 57.
 * Residual: Electrum cũ pre-2.0 12 từ cùng wordlist 1626
 * không checksum, từ gõ sai phần sau tiền tố 3 ký tự,
 * wordlist phi-Anh, dạng đánh số và cột mnemonic mỗi từ
 * một ô.
 */
const MONERO_LEGACY_WORDS = (
  'abbey abducts ability ablaze abnormal abort abrasive absorb ' +
  'abyss academy aces aching acidic acoustic acquire across actress ' +
  'acumen adapt addicted adept adhesive adjust adopt adrenalin adult ' +
  'adventure aerial afar affair afield afloat afoot afraid after ' +
  'against agenda aggravate agile aglow agnostic agony agreed ahead ' +
  'aided ailments aimless airport aisle ajar akin alarms album ' +
  'alchemy alerts algebra alkaline alley almost aloof alpine already ' +
  'also altitude alumni always amaze ambush amended amidst ammo ' +
  'amnesty among amply amused anchor android anecdote angled ankle ' +
  'annoyed answers antics anvil anxiety anybody apart apex aphid ' +
  'aplomb apology apply apricot aptitude aquarium arbitrary archer ' +
  'ardent arena argue arises army around arrow arsenic artistic ' +
  'ascend ashtray aside asked asleep aspire assorted asylum athlete ' +
  'atlas atom atrium attire auburn auctions audio august aunt ' +
  'austere autumn avatar avidly avoid awakened awesome awful awkward ' +
  'awning awoken axes axis axle aztec azure baby bacon badge ' +
  'baffles bagpipe bailed bakery balding bamboo banjo baptism basin ' +
  'batch bawled bays because beer befit begun behind being below ' +
  'bemused benches berries bested betting bevel beware beyond bias ' +
  'bicycle bids bifocals biggest bikini bimonthly binocular biology ' +
  'biplane birth biscuit bite biweekly blender blip bluntly boat ' +
  'bobsled bodies bogeys boil boldly bomb border boss both bounced ' +
  'bovine bowling boxes boyfriend broken brunt bubble buckets budget ' +
  'buffet bugs building bulb bumper bunch business butter buying ' +
  'buzzer bygones byline bypass cabin cactus cadets cafe cage cajun ' +
  'cake calamity camp candy casket catch cause cavernous cease cedar ' +
  'ceiling cell cement cent certain chlorine chrome cider cigar ' +
  'cinema circle cistern citadel civilian claim click clue coal ' +
  'cobra cocoa code coexist coffee cogs cohesive coils colony comb ' +
  'cool copy corrode costume cottage cousin cowl criminal cube ' +
  'cucumber cuddled cuffs cuisine cunning cupcake custom cycling ' +
  'cylinder cynical dabbing dads daft dagger daily damp dangerous ' +
  'dapper darted dash dating dauntless dawn daytime dazed debut decay ' +
  'dedicated deepest deftly degrees dehydrate deity dejected delayed ' +
  'demonstrate dented deodorant depth desk devoid dewdrop dexterity ' +
  'dialect dice diet different digit dilute dime dinner diode ' +
  'diplomat directed distance ditch divers dizzy doctor dodge does ' +
  'dogs doing dolphin domestic donuts doorway dormant dosage dotted ' +
  'double dove down dozen dreams drinks drowning drunk drying dual ' +
  'dubbed duckling dude duets duke dullness dummy dunes duplex ' +
  'duration dusted duties dwarf dwelt dwindling dying dynamite ' +
  'dyslexic each eagle earth easy eating eavesdrop eccentric echo ' +
  'eclipse economics ecstatic eden edgy edited educated eels ' +
  'efficient eggs egotistic eight either eject elapse elbow eldest ' +
  'eleven elite elope else eluded emails ember emerge emit emotion ' +
  'empty emulate energy enforce enhanced enigma enjoy enlist enmity ' +
  'enough enraged ensign entrance envy epoxy equip erase erected ' +
  'erosion error eskimos espionage essential estate etched eternal ' +
  'ethics etiquette evaluate evenings evicted evolved examine excess ' +
  'exhale exit exotic exquisite extra exult fabrics factual fading ' +
  'fainted faked fall family fancy farming fatal faulty fawns faxed ' +
  'fazed feast february federal feel feline females fences ferry ' +
  'festival fetches fever fewest fiat fibula fictional fidget fierce ' +
  'fifteen fight films firm fishing fitting five fixate fizzle fleet ' +
  'flippant flying foamy focus foes foggy foiled folding fonts ' +
  'foolish fossil fountain fowls foxes foyer framed friendly frown ' +
  'fruit frying fudge fuel fugitive fully fuming fungal furnished ' +
  'fuselage future ' +
  'fuzzy gables gadget gags gained galaxy gambit gang gasp gather ' +
  'gauze gave gawk gaze gearbox gecko geek gels gemstone general ' +
  'geometry germs gesture getting geyser ghetto ghost giant giddy ' +
  'gifts gigantic gills gimmick ginger girth giving glass gleeful ' +
  'glide gnaw gnome goat goblet godfather goes goggles going goldfish ' +
  'gone goodbye gopher gorilla gossip gotten gourmet governing gown ' +
  'greater grunt guarded guest guide gulp gumball guru gusts gutter ' +
  'guys gymnast gypsy gyrate habitat hacksaw haggled hairy hamburger ' +
  'happens hashing hatchet haunted having hawk haystack hazard ' +
  'hectare hedgehog heels hefty height hemlock hence heron hesitate ' +
  'hexagon hickory hiding highway hijack hiker hills himself hinder ' +
  'hippo hire history hitched hive hoax hobby hockey hoisting hold ' +
  'honked hookup hope hornet hospital hotel hounded hover howls ' +
  'hubcaps huddle huge hull humid hunter hurried husband huts hybrid ' +
  'hydrogen hyper iceberg icing icon identity idiom idled idols igloo ' +
  'ignore iguana illness imagine imbalance imitate impel inactive ' +
  'inbound incur industrial inexact inflamed ingested initiate ' +
  'injury inkling inline inmate innocent inorganic input inquest ' +
  'inroads insult intended inundate invoke inwardly ionic irate iris ' +
  'irony irritate island isolated issued italics itches items ' +
  'itinerary itself ivory jabbed jackets jaded jagged jailed jamming ' +
  'january jargon jaunt javelin jaws jazz jeans jeers jellyfish ' +
  'jeopardy jerseys jester jetting jewels jigsaw jingle jittery jive ' +
  'jobs jockey jogger joining joking jolted jostle journal joyous ' +
  'jubilee judge juggled juicy jukebox july jump junk jury justice ' +
  'juvenile kangaroo karate keep kennel kept kernels kettle keyboard ' +
  'kickoff kidneys king kiosk kisses kitchens kiwi knapsack knee ' +
  'knife knowledge knuckle koala laboratory ladder lagoon lair lakes ' +
  'lamb language laptop large last later launching lava lawsuit ' +
  'layout lazy lectures ledge leech left legion leisure lemon ' +
  'lending leopard lesson lettuce lexicon liar library licks lids ' +
  'lied lifestyle light likewise lilac limits linen lion lipstick ' +
  'liquid listen lively loaded lobster locker lodge lofty logic ' +
  'loincloth long looking lopped lordship losing lottery loudly love ' +
  'lower loyal lucky luggage lukewarm lullaby lumber lunar lurk lush ' +
  'luxury lymph lynx lyrics macro madness magically mailed major ' +
  'makeup malady mammal maps masterful match maul maverick maximum ' +
  'mayor maze meant mechanic medicate meeting megabyte melting ' +
  'memoir menu merger mesh metro mews mice midst mighty mime mirror ' +
  'misery mittens mixture moat mobile mocked mohawk moisture molten ' +
  'moment money moon mops morsel mostly motherly mouth movement ' +
  'mowing much muddy muffin mugged mullet mumble mundane muppet mural ' +
  'musical muzzle myriad mystery myth nabbing nagged nail names ' +
  'nanny napkin narrate nasty natural nautical navy nearby necklace ' +
  'needed negative neither neon nephew nerves nestle network neutral ' +
  'never newt nexus nibs niche niece nifty nightly nimbly nineteen ' +
  'nirvana nitrogen nobody nocturnal nodes noises nomad noodles ' +
  'northern nostril noted nouns novelty nowhere nozzle nuance nucleus ' +
  'nudged nugget nuisance null number nuns nurse nutshell nylon oaks ' +
  'oars oasis oatmeal obedient object obliged obnoxious observant ' +
  'obtains obvious occur ocean october odds odometer offend often ' +
  'oilfield ointment okay older olive olympics omega omission ' +
  'omnibus onboard oncoming oneself ongoing onion online onslaught ' +
  'onto onward oozed opacity opened opposite optical opus orange ' +
  'orbit orchid orders organs origin ornament orphans oscar ostrich ' +
  'otherwise otter ouch ought ounce ourselves oust outbreak oval oven ' +
  'owed owls owner oxidant oxygen oyster ozone pact paddles pager ' +
  'pairing palace pamphlet pancakes paper paradise pastry patio pause ' +
  'pavements pawnshop payment peaches pebbles peculiar pedantic ' +
  'peeled pegs pelican pencil people pepper perfect pests petals ' +
  'phase pheasants phone phrases physics piano picked pierce pigment ' +
  'piloted pimple pinched pioneer pipeline pirate pistons pitched ' +
  'pivot pixels pizza playful pledge pliers plotting plus plywood ' +
  'poaching pockets podcast poetry point poker polar ponies pool ' +
  'popular portents possible potato pouch poverty powder pram present ' +
  'pride problems pruned prying psychic public puck puddle puffin ' +
  'pulp pumpkins punch puppy purged push putty puzzled pylons pyramid ' +
  'python queen quick quote rabbits racetrack radar rafts rage ' +
  'railway raking rally ramped randomly rapid rarest rash rated ' +
  'ravine rays razor react rebel recipe reduce reef refer regular ' +
  'reheat reinvest rejoices rekindle relic remedy renting reorder ' +
  'repent request reruns rest return reunion revamp rewind rhino ' +
  'rhythm ribbon richly ridges rift rigid rims ringing riots ripped ' +
  'rising ritual river roared robot rockets rodent rogue roles ' +
  'romance roomy roped roster rotate rounded rover rowboat royal ruby ' +
  'rudely ruffled rugged ruined ruling rumble runway rural rustled ' +
  'ruthless sabotage sack sadness safety saga sailor sake salads ' +
  'sample sanity sapling sarcasm sash satin saucepan saved sawmill ' +
  'saxophone sayings scamper scenic school science scoop scrub scuba ' +
  'seasons second sedan seeded segments seismic selfish semifinal ' +
  'sensible september sequence serving session setup seventh sewage ' +
  'shackles shelter shipped shocking shrugged shuffled shyness ' +
  'siblings sickness sidekick sieve sifting sighting silk simplest ' +
  'sincerely sipped siren situated sixteen sizes skater skew skirting ' +
  'skulls skydive slackens sleepless slid slower slug smash smelting ' +
  'smidgen smog smuggled snake sneeze sniff snout snug soapy sober ' +
  'soccer soda software soggy soil solved somewhere sonic soothe ' +
  'soprano sorry southern sovereign sowed soya space speedy sphere ' +
  'spiders splendid spout sprig spud spying square stacking stellar ' +
  'stick stockpile strained stunning stylishly subtly succeed ' +
  'suddenly suede suffice sugar suitcase sulking summon sunken ' +
  'superior surfer sushi suture swagger swept swiftly sword swung ' +
  'syllabus symptoms syndrome syringe system taboo tacit tadpoles ' +
  'tagged tail taken talent tamper tanks tapestry tarnished tasked ' +
  'tattoo taunts tavern tawny taxi teardrop technical tedious teeming ' +
  'tell template tender tepid tequila terminal testing tether ' +
  'textbook thaw theatrics thirsty thorn threaten thumbs thwart ' +
  'ticket tidy tiers tiger tilt timber tinted tipsy tirade tissue ' +
  'titans toaster tobacco today toenail toffee together toilet token ' +
  'tolerant tomorrow tonic toolbox topic torch tossed total touchy ' +
  'towel toxic toyed trash trendy tribal trolling truth trying ' +
  'tsunami tubes tucks tudor tuesday tufts tugs tuition tulips ' +
  'tumbling tunnel turnip tusks tutor tuxedo twang tweezers twice ' +
  'twofold tycoon typist tyrant ugly ulcers ultimate umbrella umpire ' +
  'unafraid unbending uncle under uneven unfit ungainly unhappy union ' +
  'unjustly unknown unlikely unmask unnoticed unopened unplugs ' +
  'unquoted unrest unsafe until unusual unveil unwind unzip upbeat ' +
  'upcoming update upgrade uphill upkeep upload upon upper upright ' +
  'upstairs uptight upwards urban urchins urgent usage useful usher ' +
  'using usual utensils utility utmost utopia uttered vacation vague ' +
  'vain value vampire vane vapidly vary vastness vats vaults vector ' +
  'veered vegan vehicle vein velvet venomous verification vessel ' +
  'veteran vexed vials vibrate victim video viewpoint vigilant ' +
  'viking village vinegar violin vipers virtual visited vitals vivid ' +
  'vixen vocal vogue voice volcano vortex voted voucher vowels voyage ' +
  'vulture wade waffle wagtail waist waking wallets wanted warped ' +
  'washing water waveform waxing wayside weavers website wedge ' +
  'weekday weird welders went wept were western wetsuit whale when ' +
  'whipped whole wickets width wield wife wiggle wildly winter ' +
  'wipeout wiring wise withdrawn wives wizard wobbly woes woken wolf ' +
  'womanly wonders woozy worry wounded woven wrap wrist wrong yacht ' +
  'yahoo yanks yard yawning yearbook yellow yesterday yeti yields ' +
  'yodel yoga younger yoyo zapped zeal zebra zero zesty zigzags ' +
  'zinger zippers zodiac zombie zones zoom'
).split(' ');
const MONERO_LEGACY_WORD_INDEX = new Map<string, number>(
  MONERO_LEGACY_WORDS.map((word, index) => [word, index] as const),
);
const MONERO_LEGACY_PREFIX3_INDEX = new Map<string, number>(
  MONERO_LEGACY_WORDS.map(
    (word, index) => [word.slice(0, 3), index] as const,
  ),
);

/** Chỉ số từ Monero legacy: từ đầy đủ hoặc tiền tố đúng 3 ký tự. */
function moneroLegacyWordIndex(lower: string): number | null {
  const exact = MONERO_LEGACY_WORD_INDEX.get(lower);
  if (exact !== undefined) return exact;
  if (lower.length === 3) {
    return MONERO_LEGACY_PREFIX3_INDEX.get(lower) ?? null;
  }
  return null;
}

/** CRC32 IEEE của chuỗi tiền tố từ (ASCII thuần). */
function moneroLegacyCrc32(text: string): number {
  let crc = 0xffffffff;
  for (let i = 0; i < text.length; i += 1) {
    crc ^= text.charCodeAt(i);
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function moneroLegacyMnemonicValid(indices: readonly number[]): boolean {
  const dataCount = indices.length - 1;
  const data = indices.slice(0, dataCount);
  // Mọi từ dữ liệu giống nhau: checksum luôn khớp nhưng là
  // khóa lặp placeholder (abbey lặp 25 là khóa 0).
  if (data.every((index) => index === data[0])) return false;
  const size = MONERO_LEGACY_WORDS.length;
  for (let at = 0; at < dataCount; at += 3) {
    const [w1, w2, w3] = data.slice(at, at + 3);
    const x =
      w1 +
      size * ((w2 - w1 + size) % size) +
      size ** 2 * ((w3 - w2 + size) % size);
    // Nhóm 3 từ phải giải ra đúng một số 32 bit.
    if (x >= 2 ** 32) return false;
  }
  const position =
    moneroLegacyCrc32(
      data.map((index) => MONERO_LEGACY_WORDS[index].slice(0, 3)).join(''),
    ) % dataCount;
  return indices[dataCount] === data[position];
}

/**
 * Cửa sổ cụm Monero legacy hợp lệ trong dãy chỉ số từ
 * (null = từ ngoài wordlist/dấu ngắt dãy), cùng nguyên tắc
 * cửa sổ SLIP-0039 vòng 63: ưu tiên cửa sổ 25 từ mà phần
 * còn lại không lẻ dưới 13 từ (hai cụm 13 nối nhau không
 * bị cửa sổ 25 nuốt mất, cụm 25 không bị cửa sổ 13 cắt
 * đầu để lại đuôi).
 */
function moneroLegacyMnemonicWindows(
  indices: readonly (number | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let start = 0;
  while (start < indices.length) {
    if (indices[start] === null) {
      start += 1;
      continue;
    }
    let runEnd = start;
    while (runEnd < indices.length && indices[runEnd] !== null) {
      runEnd += 1;
    }
    let at = start;
    while (at < runEnd) {
      const remaining = runEnd - at;
      const candidates = [25, 13]
        .filter((count) => count <= remaining)
        .sort((a, b) => {
          const orphanA = remaining - a > 0 && remaining - a < 13 ? 1 : 0;
          const orphanB = remaining - b > 0 && remaining - b < 13 ? 1 : 0;
          return orphanA - orphanB || b - a;
        });
      let matched = 0;
      for (const count of candidates) {
        if (
          moneroLegacyMnemonicValid(
            indices.slice(at, at + count) as number[],
          )
        ) {
          matched = count;
          break;
        }
      }
      if (matched > 0) {
        windows.push([at, at + matched]);
        at += matched;
      } else {
        at += 1;
      }
    }
    start = runEnd;
  }
  return windows;
}

function moneroLegacyMnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm ngắn nhất 13 từ 3 chữ + 12 dấu ngăn cách.
  if (text.length < 51 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    index: number | null;
  }> = [];
  const pattern = /[A-Za-z]{3,12}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    tokens.push({
      start,
      end,
      index: standalone
        ? moneroLegacyWordIndex(match[0].toLowerCase())
        : null,
    });
  }
  if (tokens.filter((token) => token.index !== null).length < 13) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy như BIP39.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const indices: Array<number | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) indices.push(null);
    }
    indices.push(token.index);
  });
  // Chỉ số trong indices lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of moneroLegacyMnemonicWindows(indices)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ Monero legacy (["abbey", ...]) dưới khóa lành tính. */
function moneroLegacyMnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 13) return [];
  const indices = value.map((item) =>
    typeof item === 'string'
      ? moneroLegacyWordIndex(item.trim().toLowerCase())
      : null,
  );
  return moneroLegacyMnemonicWindows(indices);
}

/**
 * mrqc r67 s4: mnemonic Algorand (Algo25) trần (residual
 * vòng 57/63/64/65/66) — cụm 25 từ trên wordlist BIP39
 * tiếng Anh nhưng không phải BIP39: 24 từ đầu mã hóa seed
 * Ed25519 32 byte theo chunk 11 bit little-endian (từ thứ
 * 24 chỉ chứa 3 bit cuối của seed nên chỉ số luôn 0-7),
 * từ thứ 25 là checksum 11 bit đầu của SHA-512/256(seed).
 * Scanner BIP39 vòng 57 chỉ nhận 12/15/18/21/24 từ checksum
 * SHA-256, Electrum/Polyseed/SLIP-0039/Monero khác độ dài/
 * checksum/wordlist nên cụm nằm dưới khóa lành tính/giữa
 * văn xuôi từng lọt nguyên vẹn; lộ cụm là khôi phục được
 * khóa riêng tài khoản. Chặn theo đúng đặc tả Algo25 (mọi
 * từ thuộc wordlist BIP39, chỉ số từ 24 <= 7, checksum
 * khớp — nhận cả ba cách trích 11 bit đầu của hash: LE
 * theo bytesToWords của SDK, BE và byte đầu, để không sót
 * biến thể trích bit giữa các SDK), ngăn cách khoảng
 * trắng/tab/xuống dòng/dấu phẩy/chấm phẩy/gạch nối/quote
 * mảng JSON, không phân biệt hoa thường, kể cả cụm trong
 * dãy từ dài hơn và dạng mảng từ
 * (algorandMnemonicArrayWindows). Sai checksum, 24 từ
 * thiếu checksum, seed một byte lặp (abandon lặp 25 là
 * seed 0 placeholder), dãy đầu wordlist, văn xuôi Anh/
 * Việt và nhắc tên Algorand giữ nguyên như checksum BIP39
 * vòng 57. Residual: wordlist phi-Anh, dạng đánh số, cột
 * mnemonic mỗi từ một ô, cụm gõ nhầm một từ sai checksum.
 */
const algorandValidCache = new Map<string, boolean>();

function algorandMnemonicValid(indices: readonly number[]): boolean {
  if (indices.length !== 25 || indices[23] > 7) return false;
  const cacheKey = indices.join(',');
  const cached = algorandValidCache.get(cacheKey);
  if (cached !== undefined) return cached;
  // Seed từ 24 chỉ số dữ liệu: chunk 11 bit little-endian.
  const seed = new Uint8Array(32);
  for (let i = 0; i < 24; i += 1) {
    for (let bit = 0; bit < 11; bit += 1) {
      const pos = i * 11 + bit;
      if (pos < 256 && ((indices[i] >> bit) & 1) === 1) {
        seed[pos >> 3] |= 1 << (pos & 7);
      }
    }
  }
  // Seed một byte lặp là placeholder (abandon lặp 25 = seed
  // 0), checksum của nó không biến nó thành khóa thật.
  let valid = false;
  if (!seed.every((byte) => byte === seed[0])) {
    const hash = sha512_256Bytes(seed);
    valid =
      indices[24] === (hash[0] | ((hash[1] & 0x07) << 8)) ||
      indices[24] === ((hash[0] << 3) | (hash[1] >> 5)) ||
      indices[24] === hash[0];
  }
  if (algorandValidCache.size >= 1024) algorandValidCache.clear();
  algorandValidCache.set(cacheKey, valid);
  return valid;
}

/**
 * Cửa sổ cụm Algorand hợp lệ trong dãy chỉ số từ (null =
 * từ ngoài wordlist/dấu ngắt dãy), cùng nguyên tắc cửa sổ
 * Monero vòng 66: chỉ một độ dài 25 từ, trượt từng từ để
 * cụm sau từ wordlist lạ/hai cụm nối nhau đều bắt được.
 */
function algorandMnemonicWindows(
  indices: readonly (number | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let at = 0;
  while (at + 25 <= indices.length) {
    const window = indices.slice(at, at + 25);
    if (
      window.every((index) => index !== null) &&
      algorandMnemonicValid(window as number[])
    ) {
      windows.push([at, at + 25]);
      at += 25;
    } else {
      at += 1;
    }
  }
  return windows;
}

function algorandMnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm 25 từ 3 chữ + 24 dấu ngăn cách.
  if (text.length < 99 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    index: number | null;
  }> = [];
  const pattern = /[A-Za-z]{3,8}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    tokens.push({
      start,
      end,
      index: standalone
        ? (BIP39_WORD_INDEX.get(match[0].toLowerCase()) ?? null)
        : null,
    });
  }
  if (tokens.filter((token) => token.index !== null).length < 25) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy như BIP39.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const indices: Array<number | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) indices.push(null);
    }
    indices.push(token.index);
  });
  // Chỉ số trong indices lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of algorandMnemonicWindows(indices)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ Algorand (["abandon", ...]) dưới khóa lành tính. */
function algorandMnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 25) return [];
  const indices = value.map((item) =>
    typeof item === 'string'
      ? (BIP39_WORD_INDEX.get(item.trim().toLowerCase()) ?? null)
      : null,
  );
  return algorandMnemonicWindows(indices);
}

/**
 * mrqc r68 s4: mnemonic TON trần (residual vòng
 * 57/63/64/65/66/67) — cụm 24 từ trên wordlist BIP39 tiếng
 * Anh nhưng không checksum BIP39: entropy là
 * HMAC-SHA512(key=cụm chuẩn hóa, msg=mật khẩu TON hoặc
 * rỗng), tính hợp lệ nằm ở byte đầu của
 * PBKDF2-HMAC-SHA512(entropy, "TON seed version", 390
 * vòng) bằng 0 với cụm không mật khẩu, hoặc byte đầu của
 * PBKDF2(entropy, "TON fast seed version", 1 vòng) bằng 1
 * là dấu cụm có mật khẩu. Scanner BIP39 vòng 57 chỉ nhận
 * checksum SHA-256 và Electrum vòng 64 chỉ nhận tiền tố
 * HMAC riêng nên cụm TON thật gần như luôn lọt cả hai, nằm
 * dưới khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn;
 * lộ cụm là khôi phục được khóa Ed25519 của ví TON. Chặn
 * theo đúng đặc tả TON (mọi từ thuộc wordlist, một trong
 * hai byte kiểm chứng khớp), ngăn cách khoảng trắng/tab/
 * xuống dòng/dấu phẩy/chấm phẩy/gạch nối/quote mảng JSON,
 * không phân biệt hoa thường, kể cả cụm trong dãy từ dài
 * hơn và dạng mảng từ (tonMnemonicArrayWindows). Sai cả
 * hai byte kiểm chứng, 23 từ thiếu một từ, abandon lặp 24
 * (cụm một từ lặp là placeholder), dãy đầu wordlist, văn
 * xuôi Anh/Việt và nhắc tên TON giữ nguyên như checksum
 * BIP39 vòng 57. Residual: Electrum cũ pre-2.0 12/24 từ
 * wordlist 1626 riêng không checksum (mọi dãy 12 từ thuộc
 * list đều hợp lệ nên chặn trần sẽ chặn oan văn xuôi tiếng
 * Anh phổ thông), TON khác 24 từ, wordlist phi-Anh, dạng
 * đánh số và cột mnemonic mỗi từ một ô.
 */
const tonValidCache = new Map<string, boolean>();

/** HMAC-SHA512 thuần trên byte (strip chạy cả phía client). */
function hmacSha512Bytes(
  key: Uint8Array,
  msg: Uint8Array,
): Uint8Array {
  const block = new Uint8Array(128);
  block.set(key.length > 128 ? sha512Bytes(key) : key);
  const inner = new Uint8Array(128 + msg.length);
  const outer = new Uint8Array(128 + 64);
  for (let i = 0; i < 128; i += 1) {
    inner[i] = block[i] ^ 0x36;
    outer[i] = block[i] ^ 0x5c;
  }
  inner.set(msg, 128);
  outer.set(sha512Bytes(inner), 128);
  return sha512Bytes(outer);
}

/** Byte ASCII của chuỗi (cụm/salt TON thuần ASCII). */
function tonAsciiBytes(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) {
    bytes[i] = text.charCodeAt(i) & 0x7f;
  }
  return bytes;
}

/**
 * Byte đầu PBKDF2-HMAC-SHA512(password=entropy, salt, số
 * vòng) — chỉ cần byte đầu nên không dựng đủ 64 byte ra.
 */
function tonPbkdf2FirstByte(
  entropy: Uint8Array,
  salt: string,
  iterations: number,
): number {
  const saltBlock = new Uint8Array(salt.length + 4);
  saltBlock.set(tonAsciiBytes(salt));
  saltBlock[salt.length + 3] = 1;
  let u = hmacSha512Bytes(entropy, saltBlock);
  let first = u[0];
  for (let i = 1; i < iterations; i += 1) {
    u = hmacSha512Bytes(entropy, u);
    first ^= u[0];
  }
  return first;
}

function tonMnemonicValid(words: readonly string[]): boolean {
  if (words.length !== 24) return false;
  // Cụm một từ lặp là placeholder, không phải vật liệu.
  if (words.every((word) => word === words[0])) return false;
  const phrase = words.join(' ');
  const cached = tonValidCache.get(phrase);
  if (cached !== undefined) return cached;
  const entropy = hmacSha512Bytes(
    tonAsciiBytes(phrase),
    new Uint8Array(0),
  );
  // Dấu cụm có mật khẩu rẻ (1 vòng) xét trước; cụm thường
  // phải khớp byte kiểm chứng 390 vòng.
  const valid =
    tonPbkdf2FirstByte(entropy, 'TON fast seed version', 1) === 1 ||
    tonPbkdf2FirstByte(entropy, 'TON seed version', 390) === 0;
  if (tonValidCache.size >= 1024) tonValidCache.clear();
  tonValidCache.set(phrase, valid);
  return valid;
}

/**
 * Cửa sổ cụm TON hợp lệ trong dãy từ (null = từ ngoài
 * wordlist/dấu ngắt dãy), cùng nguyên tắc cửa sổ Algorand
 * vòng 67: chỉ một độ dài 24 từ, trượt từng từ để cụm sau
 * từ wordlist lạ/hai cụm nối nhau đều bắt được.
 */
function tonMnemonicWindows(
  words: readonly (string | null)[],
): Array<[number, number]> {
  const windows: Array<[number, number]> = [];
  let at = 0;
  while (at + 24 <= words.length) {
    const window = words.slice(at, at + 24);
    if (
      window.every((word) => word !== null) &&
      tonMnemonicValid(window as string[])
    ) {
      windows.push([at, at + 24]);
      at += 24;
    } else {
      at += 1;
    }
  }
  return windows;
}

function tonMnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm 24 từ 3 chữ + 23 dấu ngăn cách.
  if (text.length < 95 || !/[\s,]/.test(text)) return [];
  const tokens: Array<{
    start: number;
    end: number;
    word: string | null;
  }> = [];
  const pattern = /[A-Za-z]{3,8}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    // Mảnh của từ dài hơn/số dính liền không phải từ đứng riêng.
    const standalone =
      !/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after);
    const lower = match[0].toLowerCase();
    tokens.push({
      start,
      end,
      word:
        standalone && BIP39_WORD_INDEX.has(lower) ? lower : null,
    });
  }
  if (tokens.filter((token) => token.word !== null).length < 24) {
    return [];
  }
  // Dấu ngăn cách giữa hai từ kề nhau phải thuần khoảng trắng
  // (kể cả NBSP/ideographic space), phẩy/chấm phẩy/gạch nối/
  // pipe/quote mảng JSON hoặc dạng mã hóa của khoảng trắng;
  // văn xuôi/chữ số/thẻ HTML ở giữa làm đứt dãy như BIP39.
  const separator =
    /^(?:[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000,;|'"-]|%20|%09|%0a|%0d|\+|&#32;|&nbsp;)+$/i;
  const words: Array<string | null> = [];
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) words.push(null);
    }
    words.push(token.word);
  });
  // Chỉ số trong words lệch token do null ngắt dãy chèn vào;
  // ánh xạ cửa sổ về token thật qua danh sách vị trí token.
  const spans: StructuredSecretSpan[] = [];
  let tokenCursor = 0;
  const indexToToken = new Map<number, number>();
  tokens.forEach((token, position) => {
    if (position > 0) {
      const gap = text.slice(tokens[position - 1].end, token.start);
      if (gap.length > 16 || !separator.test(gap)) tokenCursor += 1;
    }
    indexToToken.set(tokenCursor, position);
    tokenCursor += 1;
  });
  for (const [from, to] of tonMnemonicWindows(words)) {
    const first = tokens[indexToToken.get(from)!];
    const last = tokens[indexToToken.get(to - 1)!];
    spans.push({
      start: first.start,
      end: last.end,
      replacement: 'null',
    });
  }
  return spans;
}

/** Mảng từ TON (["abandon", ...]) dưới khóa lành tính. */
function tonMnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 24) return [];
  const words = value.map((item) => {
    if (typeof item !== 'string') return null;
    const lower = item.trim().toLowerCase();
    return BIP39_WORD_INDEX.has(lower) ? lower : null;
  });
  return tonMnemonicWindows(words);
}

/**
 * mrqc r69 s4: mnemonic đánh số trần (residual lặp lại từ
 * vòng 57-68) — thẻ sao lưu giấy/ảnh chụp/OCR ghi cụm khôi
 * phục kèm số thứ tự từng từ (1. word 2. word…, 1) word,
 * #1 word, [1] word, 01: word, 1 - word, ô bảng
 * | 1 | word |, bố cục hai cột thứ tự văn bản 1,7,2,8…),
 * nhưng chữ số + dấu chấm giữa hai từ làm đứt dãy của mọi
 * scanner mnemonic vòng 57-68 nên cụm hợp lệ nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn. Trích các
 * mục đánh số kề nhau chỉ ngăn cách bằng khoảng trắng/dấu
 * phẩy/pipe/gạch đầu dòng/thẻ danh sách HTML, sắp theo số
 * thứ tự rồi kiểm bằng đúng validator checksum/tiền tố của
 * mọi họ mnemonic đã đóng (BIP39/SLIP-0039/Electrum/
 * Polyseed/Monero legacy/Algorand/TON, kể cả dạng mảng
 * chuỗi đánh số/cặp [số, từ] qua
 * numberedMnemonicArrayWindows). Số thứ tự chỉ là gợi ý
 * thứ tự, checksum mới là bằng chứng: đánh số lệch/thiếu
 * số mà từ vẫn khớp checksum vẫn fail-closed, còn danh
 * sách bước nghiệp vụ đánh số nhiều từ (văn xuôi giữa hai
 * mục làm đứt cụm), sai checksum, 11 mục và abandon lặp
 * giữ nguyên. Residual: cột mnemonic bảng cột–hàng mỗi từ
 * một ô không kèm số, object khóa số {"1": word}, danh
 * sách HTML <ol> không số trong văn bản, wordlist phi-Anh.
 */
function numberedMnemonicWordsValid(words: readonly string[]): boolean {
  if (words.length < 12) return false;
  const bip39 = words.map((word) => BIP39_WORD_INDEX.get(word) ?? null);
  const bip39Words = words.map((word) =>
    BIP39_WORD_INDEX.has(word) ? word : null,
  );
  // Rẻ trước, đắt sau (Electrum HMAC/TON PBKDF2 xét cuối).
  return (
    bip39MnemonicWindows(bip39).length > 0 ||
    slip39ShareWindows(
      words.map((word) => SLIP39_WORD_INDEX.get(word) ?? null),
    ).length > 0 ||
    polyseedMnemonicWindows(
      words.map((word) => polyseedWordIndex(word)),
    ).length > 0 ||
    moneroLegacyMnemonicWindows(
      words.map((word) => moneroLegacyWordIndex(word)),
    ).length > 0 ||
    algorandMnemonicWindows(bip39).length > 0 ||
    electrumMnemonicWindows(bip39Words).length > 0 ||
    tonMnemonicWindows(bip39Words).length > 0
  );
}

interface NumberedMnemonicItem {
  n: number;
  word: string;
  start: number;
  end: number;
}

function numberedMnemonicSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  // Cụm ngắn nhất 12 mục "1. abc" + dấu ngăn cách.
  if (text.length < 71 || !/\d/.test(text)) return [];
  const items: NumberedMnemonicItem[] = [];
  const pattern =
    /(?<![\p{L}\p{N}])(#|\[|\()?([0-9０-９]{1,2})(?:\]|\)|[.:：．])?[ \t\u00a0\u3000]*(?:[-–—－|][ \t\u00a0\u3000]*)?([A-Za-z]{3,12})(?![A-Za-z0-9])/gu;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const digits = match[2].replace(/[０-９]/g, (ch) =>
      String(ch.charCodeAt(0) - 0xff10),
    );
    items.push({
      n: Number(digits),
      word: match[3].toLowerCase(),
      start: match.index,
      end: match.index + match[0].length,
    });
  }
  if (items.length < 12) return [];
  // Hai mục kề nhau chỉ được ngăn cách bằng khoảng trắng/
  // dấu phẩy/pipe/gạch đầu dòng/quote/thẻ danh sách; văn
  // xuôi ở giữa (bước nghiệp vụ nhiều từ) làm đứt cụm.
  const gapPattern =
    /^(?:[\s,;|'"-]|&nbsp;|&#32;|<\/?(?:li|br|td|tr|th|p|div|span)\b[^>]*>)*$/i;
  const spans: StructuredSecretSpan[] = [];
  let cluster: NumberedMnemonicItem[] = [];
  const flush = () => {
    if (cluster.length >= 12) {
      const words = [...cluster]
        .sort((a, b) => a.n - b.n)
        .map((item) => item.word);
      if (numberedMnemonicWordsValid(words)) {
        spans.push({
          start: cluster[0].start,
          end: cluster[cluster.length - 1].end,
          replacement: 'null',
        });
      }
    }
    cluster = [];
  };
  for (const item of items) {
    if (cluster.length > 0) {
      const gap = text.slice(cluster[cluster.length - 1].end, item.start);
      if (gap.length > 64 || !gapPattern.test(gap)) flush();
    }
    cluster.push(item);
  }
  flush();
  return spans;
}

/**
 * Mảng đánh số (["1. abandon", ...] hoặc cặp [1, "abandon"])
 * dưới khóa lành tính; phần tử lành tính ngoài khoảng cụm
 * giữ nguyên như mảng từ vòng 57.
 */
function numberedMnemonicArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 12) return [];
  const items: Array<{ n: number; word: string; pos: number }> = [];
  const itemPattern =
    /^\s*(?:#|\[|\()?([0-9]{1,2})(?:\]|\)|[.:])?\s*(?:[-–—|]\s*)?([A-Za-z]{3,12})\s*$/;
  value.forEach((item, pos) => {
    if (typeof item === 'string') {
      const match = itemPattern.exec(item);
      if (match) {
        items.push({
          n: Number(match[1]),
          word: match[2].toLowerCase(),
          pos,
        });
      }
    } else if (Array.isArray(item) && item.length === 2) {
      const [rawN, rawWord] = item as [unknown, unknown];
      const n =
        typeof rawN === 'number' && Number.isInteger(rawN)
          ? rawN
          : typeof rawN === 'string' && /^[0-9]{1,2}$/.test(rawN.trim())
            ? Number(rawN.trim())
            : null;
      if (
        n !== null &&
        typeof rawWord === 'string' &&
        /^[A-Za-z]{3,12}$/.test(rawWord.trim())
      ) {
        items.push({ n, word: rawWord.trim().toLowerCase(), pos });
      }
    }
  });
  if (items.length < 12) return [];
  const words = [...items].sort((a, b) => a.n - b.n).map((item) => item.word);
  if (!numberedMnemonicWordsValid(words)) return [];
  return [[items[0].pos, items[items.length - 1].pos + 1]];
}

/**
 * mrqc r60 s4: khóa bí mật Stellar StrKey trần (secret seed)
 * — 56 ký tự base32 RFC 4648 của byte phiên bản 0x90 +
 * payload 32 byte + CRC16-XModem little-endian, nên luôn bắt
 * đầu S + ký tự thứ hai A–D. Khóa công khai G... cùng hình
 * base32 56 ký tự và họ bech32 vòng 46 chỉ nhận hrp riêng
 * nên seed nằm dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn; lộ seed là ký được mọi giao dịch của tài
 * khoản. Chặn theo đúng đặc tả StrKey (byte phiên bản 0x90
 * suy từ S+A–D, CRC16 khớp, payload không phải vật liệu
 * placeholder một byte lặp), kể cả hoa/thường/lẫn hoa
 * thường, nhóm khoảng trắng/tab/xuống dòng thụt lề/gạch
 * ngang/gạch dưới, zero-width và chữ fullwidth; ranh giới
 * token chặt hai đầu (dính thêm ký tự base32 thành token
 * 57+ ký tự không còn là StrKey). Khóa công khai G... hợp
 * lệ, byte phiên bản khác 0x90 dù CRC khớp, sai CRC, sai độ
 * dài, payload toàn 0, placeholder và nhắc tên định dạng
 * giữ nguyên. Residual: seed hex 64 ký tự trần (mơ hồ hash/
 * khóa hex họ khác), secret tách field/mảng mảnh, StrKey
 * signed-payload P.../pre-auth T... không phải bí mật.
 */
function stellarBase32Value(ch: string): number {
  const code = ch.charCodeAt(0);
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  if (code >= 50 && code <= 55) return code - 50 + 26;
  // Chữ/số fullwidth dán qua IME/bảng tính.
  if (code >= 0xff21 && code <= 0xff3a) return code - 0xff21;
  if (code >= 0xff41 && code <= 0xff5a) return code - 0xff41;
  if (code >= 0xff12 && code <= 0xff17) return code - 0xff12 + 26;
  return -1;
}

function stellarSecretSpans(text: string): StructuredSecretSpan[] {
  if (text.length < 56 || !/[SsＳｓ]/.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const startPattern = /[SsＳｓ]/g;
  let match: RegExpExecArray | null;
  while ((match = startPattern.exec(text)) !== null) {
    const start = match.index;
    // Dính ký tự base32 ngay trước: mảnh của token dài hơn.
    if (start > 0 && stellarBase32Value(text[start - 1]) >= 0) continue;
    const values: number[] = [];
    let pos = start;
    let end = start;
    let separatorRun = 0;
    while (values.length < 56 && pos < text.length) {
      const value = stellarBase32Value(text[pos]);
      if (value >= 0) {
        values.push(value);
        // Ký tự thứ hai ngoài A–D: byte phiên bản khác 0x90.
        if (values.length === 2 && value > 3) break;
        pos += 1;
        end = pos;
        separatorRun = 0;
        continue;
      }
      // Nhóm hiển thị: khoảng trắng/tab/xuống dòng/gạch/zero-width.
      if (/[ \t\r\n\-_ \u200b\u200c\u200d\ufeff\u3000]/.test(text[pos])) {
        separatorRun += 1;
        if (separatorRun > 64) break;
        pos += 1;
        continue;
      }
      break;
    }
    if (values.length < 56 || values[1] > 3) continue;
    // Dính ký tự base32 ngay sau: token 57+ ký tự, không phải StrKey.
    if (end < text.length && stellarBase32Value(text[end]) >= 0) continue;
    // Giải 56 ký tự 5-bit thành đúng 35 byte.
    const bytes: number[] = [];
    let acc = 0;
    let bits = 0;
    for (const value of values) {
      acc = (acc << 5) | value;
      bits += 5;
      while (bits >= 8) {
        bits -= 8;
        bytes.push((acc >> bits) & 0xff);
      }
    }
    if (bytes.length !== 35 || bytes[0] !== 0x90) continue;
    // Payload một byte lặp (toàn 0...) là placeholder.
    if (bytes.slice(1, 33).every((byte) => byte === bytes[1])) continue;
    let crc = 0;
    for (const byte of bytes.slice(0, 33)) {
      crc ^= byte << 8;
      for (let bit = 0; bit < 8; bit += 1) {
        crc =
          crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    if (crc !== (bytes[33] | (bytes[34] << 8))) continue;
    spans.push({ start, end, replacement: 'null' });
    startPattern.lastIndex = Math.max(startPattern.lastIndex, end);
  }
  return spans;
}

/**
 * mrqc r33 s4: header Authorization/Cookie nhúng trong chuỗi tự
 * do — khối header nhiều dòng đã đóng vòng 21/24/25 nhưng cùng
 * header nằm giữa văn xuôi/log/curl/backtick ("gọi API với
 * Authorization: Bearer <giá trị> là được", curl -H "...",
 * Cookie: session=...; Path=/) từng lọt nguyên vẹn vì scanner
 * cấu trúc đòi parse trọn chuỗi/khối. Nay nhận diện tại chỗ:
 * (Proxy-)Authorization[:=] scheme+giá trị / giá trị trần /
 * không dấu hai chấm, Bearer trần trong log, tham số Digest/
 * AWS4 (response/nonce/Signature/Credential...), và cặp cookie
 * liên tục sau Cookie:/Set-Cookie: (thuộc tính Path/HttpOnly/
 * Max-Age/Expires... không phải giá trị). Mô tả scheme (Bearer
 * token/authentication), vắng mặt (null/—/không có), placeholder
 * (<token>/$TOKEN — ký tự mở đầu ngoài charset giá trị) và cookie
 * null/rỗng giữ nguyên; giá trị 0/false trình diện vẫn
 * fail-closed như các vòng trước. Span là đúng giá trị credential
 * để strip giữ nguyên văn xuôi còn lại.
 */
const EMBEDDED_AUTH_PROSE_WORDS = new Set([
  'a', 'an', 'the', 'is', 'was', 'are', 'be', 'to', 'of', 'in',
  'on', 'for', 'with', 'without', 'not', 'no', 'yes', 'token',
  'tokens', 'jwt', 'scheme', 'header', 'headers', 'authentication',
  'auth', 'required', 'missing', 'invalid', 'expired', 'revoked',
  'empty', 'none', 'null', 'undefined', 'nil', 'redacted',
  'masked', 'hidden', 'example', 'sample', 'placeholder',
  'bearer', 'basic', 'digest', 'cookie', 'session', 'khong',
  'chua', 'co',
  // mrqc r36 s4: mô tả gói/phiên bản sau scheme trần
  // (Basic plan, NTLM v2) không phải giá trị credential.
  'plan', 'tier', 'package', 'edition', 'level', 'v1', 'v2',
]);

function embeddedAuthValueSpan(
  text: string,
  valueStart: number,
  rawValue: string,
  altState: AltTextState,
): StructuredSecretSpan | null {
  // Dấu câu cuối câu (. : | -) không thuộc giá trị; cắt cả khi
  // nhận diện để bản đã strip (Bearer null.) không bị báo lại.
  const value = rawValue.replace(/[.:|-]+$/, '');
  if (value === '') return null;
  // Mảnh từ tiếng Việt có dấu (không -> "kh" + ô) không phải giá
  // trị ASCII: ký tự ngay sau mảnh là chữ phi-ASCII thì bỏ qua.
  const next = text[valueStart + rawValue.length];
  if (next !== undefined && next.charCodeAt(0) > 127 && /\p{L}/u.test(next)) {
    return null;
  }
  if (EMBEDDED_AUTH_PROSE_WORDS.has(value.toLowerCase())) return null;
  if (structuredValueNullish(value, altState)) return null;
  return {
    start: valueStart,
    end: valueStart + value.length,
    replacement: 'null',
  };
}

function embeddedAuthHeaderSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (
    !/authorization|bearer|cookie|basic|digest|ntlm|negotiate|sshpass/i.test(
      text,
    ) &&
    !/(?:^|\s)(?:-u|--user)(?:[\s=]|$)/.test(text)
  ) {
    return [];
  }
  const spans: StructuredSecretSpan[] = [];
  const valuePattern = '[A-Za-z0-9][A-Za-z0-9._~+/=:%|-]*';
  const schemePattern =
    'Bearer|Basic|Digest|Token|ApiKey|API-Key|Negotiate|NTLM|' +
    'AWS4-HMAC-SHA256|HOBA|Mutual|Vapid|SCRAM-SHA-1|SCRAM-SHA-256';

  // Tham số Digest/AWS4: giá trị nằm ở response/nonce/
  // Signature/Credential... trong đoạn header, không phải
  // token đầu tiên (username=...). Chỉ xét danh sách tham số
  // liên tục name=value cách nhau dấu phẩy ngay sau scheme —
  // quote là dấu bọc giá trị tham số chứ không phải dấu kết
  // thúc header, và văn xuôi phía sau (response=200) không bị
  // nuốt vào. mrqc r36 s4: dùng chung cho Digest trần không
  // kèm tên Authorization.
  const digestParamSpans = (
    from: number,
  ): { found: boolean; spans: StructuredSecretSpan[] } => {
    const sensitiveParams = new Set([
      'response', 'nonce', 'cnonce', 'opaque', 'signature',
      'credential',
    ]);
    const found: StructuredSecretSpan[] = [];
    let at = from;
    let foundParam = false;
    for (;;) {
      const param =
        /^([A-Za-z][A-Za-z0-9-]*)\s*=\s*("[^"]*"|[^,\s)"'`<\]]+)\s*(,)?\s*/.exec(
          text.slice(at, at + 400),
        );
      if (param === null) break;
      foundParam = true;
      if (sensitiveParams.has(param[1].toLowerCase())) {
        const quoted = param[2].startsWith('"');
        const inner = quoted ? param[2].slice(1, -1) : param[2];
        const paramValueStart =
          at + param[0].indexOf(param[2]) + (quoted ? 1 : 0);
        const span = embeddedAuthValueSpan(
          text,
          paramValueStart,
          inner,
          altState,
        );
        if (span !== null) found.push(span);
      }
      at += param[0].length;
      if (param[3] !== ',') break;
    }
    return { found: foundParam, spans: found };
  };

  // (Proxy-)Authorization với/không scheme, dấu :/= hoặc khoảng
  // trắng; Bearer trần (log) xét cùng một lượt quét giá trị.
  // Dạng không dấu hai chấm bắt buộc có scheme để văn xuôi
  // "authorization ok/header missing" không thành header.
  // mrqc r36 s4: scheme trần còn lại (Basic/NTLM/Negotiate)
  // như Bearer vòng 33 — Basic trần chỉ chặn khi giá trị trông
  // như credential (bắt đầu bằng chữ và có số hoặc dài >= 8)
  // để "Basic plan/authentication" mô tả giữ nguyên.
  const authPattern = new RegExp(
    `\\b(?:Proxy-)?Authorization(?:\\s*[:=]\\s*` +
      `(?:(${schemePattern})[ \\t]+)?(${valuePattern})` +
      `|\\s+(${schemePattern})[ \\t]+(${valuePattern}))` +
      `|\\bBearer[ \\t]+(${valuePattern})` +
      `|\\b(Basic|NTLM|Negotiate)[ \\t]+(${valuePattern})`,
    'gi',
  );
  let match: RegExpExecArray | null;
  while ((match = authPattern.exec(text)) !== null) {
    const scheme = (match[1] ?? match[3] ?? match[6])?.toLowerCase();
    const rawValue = match[2] ?? match[4] ?? match[5] ?? match[7];
    const valueStart = match.index + match[0].length - rawValue.length;
    if (scheme === 'digest' || scheme === 'aws4-hmac-sha256') {
      const params = digestParamSpans(valueStart);
      if (params.found) {
        spans.push(...params.spans);
        continue;
      }
    }
    if (
      match[6] !== undefined &&
      scheme === 'basic' &&
      !(/^[A-Za-z]/.test(rawValue) &&
        (/\d/.test(rawValue) || rawValue.length >= 8))
    ) {
      continue;
    }
    const span = embeddedAuthValueSpan(text, valueStart, rawValue, altState);
    if (span !== null) spans.push(span);
  }

  // mrqc r36 s4: Digest trần (không kèm Authorization:) với
  // danh sách tham số ngay sau scheme; mô tả "Digest
  // authentication" không có tham số nên giữ nguyên.
  const bareDigestPattern =
    /\bDigest[ \t]+(?=[A-Za-z][A-Za-z0-9-]*[ \t]*=)/gi;
  while ((match = bareDigestPattern.exec(text)) !== null) {
    if (
      /authorization\s*[:=]\s*$/i.test(
        text.slice(Math.max(0, match.index - 32), match.index),
      )
    ) {
      continue;
    }
    spans.push(
      ...digestParamSpans(match.index + match[0].length).spans,
    );
  }

  // mrqc r36 s4: credential CLI dạng user:pass (curl -u/
  // --user, kể cả dính -uadmin:...) và sshpass -p — tên cờ
  // không chứa mảnh credential nên scanner cặp không thấy;
  // -u chỉ có user (không dấu hai chấm) và placeholder
  // $PASSWORD giữ nguyên, span là đúng phần mật khẩu.
  const cliCredentialPattern =
    /(^|[\s;|&("'`])((?:-u|--user)(?:[ \t]+|=)|-u(?=[^\s-])|sshpass[ \t]+-p(?:[ \t]+|(?=[^\s])))/g;
  while ((match = cliCredentialPattern.exec(text)) !== null) {
    const tokenStart = match.index + match[0].length;
    const tokenMatch =
      /^("[^"\r\n]*"|'[^'\r\n]*'|[^\s"';,)\]}>|&<]+)/.exec(
        text.slice(tokenStart),
      );
    if (tokenMatch === null) continue;
    let token = tokenMatch[1];
    let innerStart = tokenStart;
    if (
      token.length >= 2 &&
      ((token.startsWith('"') && token.endsWith('"')) ||
        (token.startsWith("'") && token.endsWith("'")))
    ) {
      token = token.slice(1, -1);
      innerStart += 1;
    }
    let value = token;
    let valueStart = innerStart;
    if (!match[2].startsWith('sshpass')) {
      const colon = token.indexOf(':');
      if (colon === -1) continue;
      value = token.slice(colon + 1);
      valueStart = innerStart + colon + 1;
    }
    const core = value.replace(/[.:!-]+$/, '');
    if (core === '' || embeddedPairValueBenign(core, altState)) continue;
    spans.push({
      start: valueStart,
      end: valueStart + core.length,
      replacement: 'null',
    });
  }

  // Cookie/Set-Cookie nhúng: cặp tên=giá trị liên tục phân cách
  // ; (hoặc , giữa hai cookie), thuộc tính không phải giá trị.
  const cookieAttributes = new Set([
    'path', 'domain', 'expires', 'max-age', 'secure', 'httponly',
    'samesite', 'partitioned', 'priority',
  ]);
  const cookiePattern = /\b(?:Set-Cookie|Cookie)\s*[:=]\s*/gi;
  while ((match = cookiePattern.exec(text)) !== null) {
    let at = match.index + match[0].length;
    for (;;) {
      const pair = /^([A-Za-z0-9!#$%&'*+.^_`|~-]+)=("[^"]*"|'[^']*'|[^;\s,)"'`<\]]*)/.exec(
        text.slice(at),
      );
      if (pair === null) break;
      const name = pair[1].toLowerCase();
      const rawValue = pair[2];
      const quoted =
        rawValue.length >= 2 &&
        ((rawValue.startsWith('"') && rawValue.endsWith('"')) ||
          (rawValue.startsWith("'") && rawValue.endsWith("'")));
      const inner = quoted ? rawValue.slice(1, -1) : rawValue;
      if (!cookieAttributes.has(name) && inner !== '') {
        const valueStart = at + pair[1].length + 1 + (quoted ? 1 : 0);
        if (!structuredValueNullish(inner, altState)) {
          spans.push({
            start: valueStart,
            end: valueStart + inner.length,
            replacement: 'null',
          });
        }
      }
      at += pair[0].length;
      if (name === 'expires') {
        // Expires chứa dấu phẩy + ngày: bỏ tới dấu ; kế tiếp.
        const semi = text.indexOf(';', at);
        if (semi === -1) break;
        at = semi;
      }
      const separator = /^\s*([;,])\s*/.exec(text.slice(at));
      if (separator === null) break;
      const after = at + separator[0].length;
      // Sau dấu phân cách phải là cặp kế tiếp mới đi tiếp, tránh
      // nuốt cặp px=0 của văn xuôi phía sau vào cookie.
      if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+=/.test(text.slice(after))) break;
      at = after;
    }
  }
  return spans;
}

/**
 * mrqc r35 s4: cặp tên=giá trị trần + URL query/fragment
 * credential giữa văn xuôi — residual vòng 33/34: scanner cặp
 * vòng 21/24/25 đòi parse trọn chuỗi/khối nên "ghi chú
 * token=... xong", dòng log có tiền tố thời gian, URL/markdown
 * link chứa ?token=.../#access_token=... giữa câu từng lọt
 * nguyên vẹn. Nay nhận diện tại chỗ: tên credential (kể cả
 * exact otp/pin/csrf/matKhau, phi-Anh 密码/令牌, leet, percent-
 * encoded %74oken, signature/sig của URL ký sẵn) + dấu = (có
 * khoảng trắng quanh) + giá trị quote/brace/trần dừng ở dấu
 * phân cách văn xuôi/URL (& ; , | # ? khoảng trắng, đóng
 * ngoặc/quote/backtick, literal \n). Giá trị null/rỗng/
 * placeholder (<token>/$TOKEN/${TOKEN}/{{token}}/dấu sao/REDACTED/
 * your-token-here), từ trạng thái/mô tả (token=expired/missing
 * như header vòng 33), metadata tokenLength/pinLength/
 * tokenType/passwordPolicy, shipping/opinion, limit=100/code/
 * key/auth trần giữ nguyên; giá trị 0/false/[]/{} trình diện
 * vẫn fail-closed. Span là đúng giá trị để strip giữ văn xuôi
 * + tham số lành tính quanh.
 *
 * mrqc r36 s4: residual vòng 35 — cùng cặp trần nhưng dấu
 * phân cách khác dấu bằng (token: ..., X-Api-Key: ...,
 * "token": "...", api key:/mật khẩu: ..., token =>/->/| ...,
 * cờ CLI --token/--api-key khoảng trắng hoặc =, -Token,
 * -Dtoken=, ENV TOKEN khoảng trắng kiểu Dockerfile, setx)
 * từng lọt vì scanner chỉ nhận dấu =. Nay nhận diện mọi dấu
 * phân cách trên tại chỗ; dấu yếu hơn (= vẫn chặt nhất) thì
 * giá trị mô tả trần (token: string/policy/Bearer, session:
 * không có/hết hạn, giờ/ngày, URL tài liệu, --token Token
 * trong CLI help) giữ nguyên, giá trị quote/0/false/[] vẫn
 * fail-closed như dấu bằng.
 */
const EMBEDDED_PAIR_PLACEHOLDER_VALUES = new Set([
  'redacted', 'masked', 'hidden', 'placeholder', 'example',
  'sample', 'todo', 'tbd', 'yourtoken', 'yourapikey',
  'yourpassword', 'yoursecret', 'tokenhere', 'secrethere',
  'passwordhere', 'apikeyhere', 'inserttokenhere',
]);
const EMBEDDED_PAIR_STATUS_VALUES = new Set([
  'ok', 'success', 'failed', 'valid', 'present', 'absent',
  'enabled', 'disabled', 'active', 'inactive', 'accepted',
  'rejected', 'denied', 'granted', 'verified', 'unknown',
]);

/**
 * mrqc r36 s4: giá trị mô tả trần sau dấu phân cách yếu hơn
 * dấu bằng (hai chấm/mũi tên/pipe/cờ CLI khoảng trắng) —
 * "token: string", "password: policy", "session: không có",
 * "--token Token" trong CLI help là mô tả, không phải giá
 * trị. Chỉ áp cho giá trị không quote; dấu bằng và ENV/setx
 * (gán tường minh) vẫn chặn mọi giá trị non-placeholder.
 */
const EMBEDDED_PAIR_DESCRIPTOR_VALUES = new Set([
  'string', 'number', 'boolean', 'integer', 'object', 'array',
  'text', 'uuid', 'guid', 'date', 'datetime', 'timestamp',
  'policy', 'field', 'name', 'value', 'type', 'length',
  'format', 'scheme', 'header', 'headers', 'label', 'title',
  'status', 'state', 'mode', 'method', 'algorithm', 'encoding',
  'charset', 'version', 'scope', 'issuer', 'audience',
  'subject', 'expiry', 'expiration', 'lifetime', 'ttl',
  'description', 'example', 'username', 'user', 'account',
  'email', 'url', 'link', 'path', 'file', 'api', 'token',
  'password', 'secret', 'key', 'credential', 'credentials',
  'authentication', 'authorization', 'bearer', 'basic',
  'digest', 'refreshed', 'rotated', 'created', 'deleted',
  'updated', 'changed', 'reset', 'issued', 'validated',
  'generated', 'renewed',
  // Từ mô tả/vắng mặt tiếng Việt sau dấu hai chấm.
  'không', 'chưa', 'có', 'hết', 'đã', 'đang', 'cần', 'phải',
  'được', 'là', 'của', 'cho', 'trong', 'với', 'và', 'hoặc',
  'nếu', 'khi', 'bị', 'sai', 'đúng', 'mới', 'cũ', 'trống',
  'rỗng', 'thiếu', 'yêu', 'cầu', 'hạn', 'cấp', 'dùng', 'gửi',
  'qua', 'từ', 'đến', 'này', 'đó', 'nào', 'gì', 'rồi', 'vẫn',
  'còn', 'chỉ', 'cũng', 'nhé',
]);

/** Scheme trần làm tên cặp sau dấu phân cách khác dấu bằng. */
const EMBEDDED_PAIR_SCHEME_NAMES = new Set([
  'bearer', 'basic', 'digest', 'ntlm', 'negotiate',
]);

function embeddedPairDescriptorBenign(core: string): boolean {
  if (EMBEDDED_PAIR_DESCRIPTOR_VALUES.has(core.toLowerCase())) {
    return true;
  }
  // Giờ/ngày/URL tài liệu sau dấu hai chấm là mô tả; credential
  // trong query của URL vẫn bị scanner cặp dấu bằng bắt riêng.
  return (
    /^\d{1,2}:\d{2}(?::\d{2})?$/.test(core) ||
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?/.test(core) ||
    /^(?:https?|ftp):\/\//i.test(core) ||
    core.startsWith('//')
  );
}

function embeddedPairValueBenign(
  rawValue: string,
  altState: AltTextState,
): boolean {
  // Dấu câu cuối câu không thuộc giá trị; cắt cả khi nhận diện
  // để bản đã strip (token=null.) không bị báo lại. Dấu = đệm
  // base64 cuối giá trị được giữ.
  const value = rawValue.replace(/[.:!-]+$/, '');
  if (value === '') return true;
  // Đệm base64 trần (chuỗi mã hóa kết thúc ==) không phải giá trị.
  if (/^=+$/.test(value)) return true;
  if (value.startsWith('$') || value.startsWith('<')) return true;
  // {{...}} sau khi bóc lớp brace ngoài còn {inner} là template.
  if (
    (value.startsWith('{{') && value.endsWith('}}')) ||
    (value.startsWith('{') && value.endsWith('}'))
  ) {
    return true;
  }
  let decoded = decodeHtmlEntities(value);
  try {
    decoded = decodeURIComponent(decoded.replace(/\+/g, ' '));
  } catch {
    // Giá trị nguyên văn.
  }
  // []/{} trình diện là giá trị non-null như khóa credential,
  // không phải vắng mặt dù structuredValueNullish coi là rỗng.
  if (decoded.trim() === '[]' || decoded.trim() === '{}') return false;
  if (structuredValueNullish(decoded, altState)) return true;
  const normalized = decoded
    .replace(/[\s_\-.\[\]{}()<>$*]+/g, '')
    .toLowerCase();
  if (
    EMBEDDED_PAIR_PLACEHOLDER_VALUES.has(normalized) ||
    /^x{3,}$/.test(normalized) ||
    /^your.*here$/.test(normalized)
  ) {
    return true;
  }
  const lower = decoded.trim().toLowerCase();
  return (
    EMBEDDED_AUTH_PROSE_WORDS.has(lower) ||
    EMBEDDED_PAIR_STATUS_VALUES.has(lower)
  );
}

const embeddedPairNameCache = new Map<string, boolean>();

function embeddedPairNameCredential(name: string): boolean {
  const cached = embeddedPairNameCache.get(name);
  if (cached !== undefined) return cached;
  const result = embeddedPairNameCredentialUncached(name);
  if (embeddedPairNameCache.size >= 10_000) embeddedPairNameCache.clear();
  embeddedPairNameCache.set(name, result);
  return result;
}

function embeddedPairNameCredentialUncached(name: string): boolean {
  if (isStructuredCredentialName(name)) return true;
  // Chữ ký URL ký sẵn (X-Amz-Signature/sig) không chứa mảnh
  // credential nào; auth/code/key trần vẫn lành tính như cũ.
  let decoded = name;
  try {
    decoded = decodeURIComponent(name.replace(/\+/g, ' '));
  } catch {
    // Tên nguyên văn.
  }
  const lower = decoded.toLowerCase();
  const normalized = normalizeSecretKey(decoded);
  return (
    lower === 'sig' ||
    /(?:^|[-_])sig$/.test(lower) ||
    normalized.endsWith('signature') ||
    // mrqc r36 s4: tên credential nhiều từ trong văn xuôi
    // (api key/mật khẩu/khóa bí mật) — từ cuối trần (key/khẩu/
    // mật) không phải credential nên phải xét cả cụm.
    [
      'apikey', 'accesskey', 'secretkey', 'privatekey',
      'encryptionkey', 'signingkey', 'masterkey', 'sessionkey',
      'matkhau', 'khoabimat',
      // mrqc r38 s4: tên code nhiều từ trong văn xuôi (recovery
      // code/mã khôi phục...) — từ cuối trần (code/phục) không
      // phải credential nên xét cả cụm như api key vòng 36.
      'recoverycode', 'backupcode', 'verificationcode',
      'securitycode', 'resetcode', 'activationcode',
      'pairingcode', 'onetimecode', 'confirmationcode',
      'authenticationcode', 'accesscode', 'passcode',
      'seedphrase', 'recoveryphrase', 'backupphrase',
      'makhoiphuc', 'maduphong', 'maxacminh', 'makichhoat',
      'maxacthuc',
      // mrqc r76 s4: cụm từ bí mật (passphrase tiếng Việt).
      'cumtubimat',
    ].includes(normalized)
  );
}

/**
 * Dấu hiệu tên credential trong văn bản (kể cả leet/homoglyph
 * còn hậu tố plain, phi-Anh, percent-encoded) để bỏ qua quét
 * cặp trên ứng viên Caesar/Atbash của HTML dài không chứa tên
 * credential nào; hint chỉ là lọc hiệu năng, nhận diện thật
 * vẫn ở embeddedPairNameCredential.
 */
const EMBEDDED_PAIR_HINT =
  /token|pass|secret|session|cookie|bearer|basic|digest|ntlm|negotiate|credential|authorization|private|api|access|signing|encryption|master|auth|csrf|xsrf|otp|totp|mfa|pin|salt|nonce|khau|mật|khẩu|khóa|signature|sig|jwt|hmac|derived|pwd|key|ken|ssw|oken|ecret|ession|ookie|okie|earer|cret|ssion|p[4@]ss|t[o0]k[e3]n|s[e3]cr[e3]t|c[o0]{2}k|s[e3]ss|b[e3][a4]r|hm[a4]c|[o0]tp|p[i1]n|s[a4]lt|n[o0]nc[e3]|%[0-9a-f]{2}|[\u0250-\u02af\u0370-\u058f\u13a0-\u13ff\u1d00-\u1d7f\u2070-\u209c\u2c80-\u2cff\uff01-\uff5e]|密码|密碼|口令|令牌|密钥|秘钥|密鑰|私钥|私鑰|凭证|憑證|会话|會話|验证码|驗證碼|认证码|認證碼|授权码|授權碼|秘密|パスワード|トークン|秘密鍵|暗号鍵|認証コード|セッション|クッキー|資格情報|비밀번호|토큰|비밀키|개인키|인증코드|세션|쿠키|자격증명|รหัสผ่าน|รหัสลับ|โทเค็น|เซสชัน|คุกกี้|كلمة|رمزالتحقق|مفتاح|סיסמה|אסימון|מפתח|पासवर्ड|टोकन|गुप्त|συνθηματικό|κωδικός|maxacthuc|khoabimat|chuoibimat|mabaomat|recovery|backup|verification|security|reset|activation|pairing|confirmation|passcode|mnemonic|seed|khôi|dự phòng|xác minh|kích hoạt|makhoiphuc|maduphong|maxacminh|makichhoat|mysql|mariadb|docker|psk|preshared|extra/i;

function embeddedPairSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (!EMBEDDED_PAIR_HINT.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  // Tên credential thật ngắn (<=48): chuỗi base64 dài kết thúc
  // đệm == không thành cặp tên=giá trị, kể cả dưới biến đổi
  // Caesar/rot13 của lớp mã hóa (hồi quy r20).
  const valuePattern =
    '(\\\\?"[^"\\r\\n]*\\\\?"|\\\\?\'[^\'\\r\\n]*\\\\?\'|\\{\\{[^}\\r\\n]*\\}\\}|\\{[^}\\r\\n]*\\}|\\[\\]|\\{\\}|\\\\?"[^\\r\\n]*|\\\\?\'[^\\r\\n]*|[^\\s;&,)\\]}>"\'`|#<?\\\\]+)';
  const namePattern =
    '(?:[A-Za-z%][A-Za-z0-9_.\\-%+]{0,47}|[\\p{L}][\\p{L}\\p{N}_.\\-%+]{0,47})';
  const boundaryPattern = '(^|[^A-Za-z0-9_.\\-%+\\u0080-\\uffff])';

  // Tên credential nhiều từ dùng chung mọi dấu phân cách.
  const multiWordName =
    '(?:api|access|secret|private|encryption|signing|master|session)[ \\t]+key' +
    '|mật[ \\t]+khẩu|khóa[ \\t]+bí[ \\t]+mật' +
    // mrqc r38 s4: recovery code/mã khôi phục... trong văn xuôi.
    '|(?:recovery|backup|verification|security|reset|activation|pairing|confirmation|authentication|access|pass)[ \\t]+code' +
    '|one[ \\t-]+time[ \\t]+code' +
    '|(?:seed|recovery|backup)[ \\t]+phrase' +
    // mrqc r76 s4: pass phrase hai từ + cụm từ bí mật từng
    // lọt vì tên nhiều từ chưa có (chỉ bắt được "phrase").
    '|pass[ \\t]+phrase' +
    '|cụm[ \\t]+từ[ \\t]+bí[ \\t]+mật' +
    '|mã[ \\t]+(?:xác[ \\t]+thực|khôi[ \\t]+phục|dự[ \\t]+phòng|xác[ \\t]+minh|kích[ \\t]+hoạt)';

  /**
   * mrqc r38 s4: giá trị trần sau tên credential trong văn xuôi
   * tự do chỉ là bí mật khi trông như vật liệu credential (mã số
   * >=6, chữ+số, hoa-thường trộn dài, ký hiệu trộn, chuỗi dài
   * >=24) — từ mô tả/status (expired/policy/management/không/
   * đã...) và số ngắn (token length 36, session timeout 30)
   * giữ nguyên. Tên file/ngày/giờ/URL không phải vật liệu.
   */
  const credentialMaterial = (core: string): boolean => {
    let decoded = core;
    try {
      decoded = decodeURIComponent(core);
    } catch {
      // Giá trị nguyên văn.
    }
    if (/^[0-9]{6,}$/.test(decoded)) return true;
    if (decoded.length < 8) return false;
    if (
      /\.(?:pdf|png|jpe?g|gif|docx?|xlsx?|pptx?|txt|log|json|xml|html?|csv|zip)$/i.test(
        decoded,
      ) ||
      /^\d{4}-\d{2}-\d{2}/.test(decoded) ||
      /^(?:https?|ftp):\/\//i.test(decoded)
    ) {
      return false;
    }
    const hasDigit = /[0-9]/.test(decoded);
    const hasLower = /[a-z]/.test(decoded);
    const hasUpper = /[A-Z]/.test(decoded);
    if (hasDigit && (hasLower || hasUpper)) return true;
    if (hasLower && hasUpper && decoded.length >= 10) return true;
    if (
      /[_\-./+~]/.test(decoded) &&
      hasLower &&
      hasUpper &&
      decoded.length >= 10
    ) {
      return true;
    }
    return /^[A-Za-z0-9]+$/.test(decoded) && decoded.length >= 24;
  };

  type PairKind =
    | 'equals' | 'colon' | 'arrow' | 'pipe' | 'cli' | 'env' | 'free';
  // Xử lý một cặp đã tách tên/giá trị; trả span, 'rescan' khi
  // giá trị chứa cặp lồng cần quét lại từ đầu giá trị, hoặc
  // null khi lành tính. Dấu phân cách yếu (colon/arrow/pipe/
  // cờ CLI khoảng trắng) cho qua giá trị mô tả trần, dấu bằng
  // và ENV/setx thì không.
  const processPair = (
    name: string,
    kind: PairKind,
    rawValue: string,
    rawValueStart: number,
  ): StructuredSecretSpan | 'rescan' | null => {
    const credential =
      embeddedPairNameCredential(name) ||
      // mrqc r77 s4: extraWord=... chỉ là bí mật khi giá trị
      // đúng hình vật liệu passphrase (extraWord=hello giữ).
      (extraWordKey(name) && passphraseMaterialValue(rawValue)) ||
      (kind !== 'equals' &&
        EMBEDDED_PAIR_SCHEME_NAMES.has(name.toLowerCase()));
    // Cặp credential lồng trong giá trị (note="token=...",
    // note="token: ...", href="https://...?token=...") không bị
    // match ngoài nuốt mất: quét lại phần giá trị khi giá trị
    // còn dấu phân cách cặp nào.
    const mayContainPair = /[=|：:]|=>|->|→/.test(rawValue);
    // Tên container header (Cookie: session=...; Path=/,
    // Set-Cookie: Path=/; HttpOnly) giá trị là danh sách cặp,
    // không phải một giá trị: quét lại vào trong để span đúng
    // giá trị credential và thuộc tính lành tính giữ nguyên.
    if (
      kind !== 'equals' &&
      rawValue.includes('=') &&
      ['cookie', 'set-cookie', 'authorization', 'proxy-authorization'].includes(
        name.toLowerCase(),
      )
    ) {
      return 'rescan';
    }
    if (!credential) {
      return mayContainPair ? 'rescan' : null;
    }
    let value = rawValue;
    let valueStart = rawValueStart;
    // Quote có thể escape trong JSON raw (token=\"...\" bị khóa
    // trùng che): span là phần trong, giữ nguyên dấu escape.
    const prefixLength =
      rawValue.startsWith('\\"') || rawValue.startsWith("\\'")
        ? 2
        : 1;
    const opener = rawValue[prefixLength - 1];
    const quoted =
      opener === '"' || opener === "'" || opener === '{';
    if (quoted) {
      const closer = opener === '{' ? '}' : opener;
      const suffixLength = rawValue.endsWith(`\\${closer}`)
        ? 2
        : rawValue.endsWith(closer)
          ? 1
          : 0;
      const closed = rawValue.length > prefixLength && suffixLength > 0;
      value = closed
        ? rawValue.slice(prefixLength, rawValue.length - suffixLength)
        : rawValue.slice(prefixLength);
      valueStart += prefixLength;
    }
    // Cắt dấu câu cuối câu khỏi span (token=<giá trị>. giữ dấu
    // chấm); giá trị quote/brace giữ nguyên bên trong.
    const core = quoted ? value : value.replace(/[.:!-]+$/, '');
    // Mảnh ví dụ "token": "x" trong văn xuôi là placeholder;
    // JSON thật chứa token:"x" vẫn bị scanner JSON chặn riêng.
    if (quoted && core.toLowerCase() === 'x') {
      return mayContainPair ? 'rescan' : null;
    }
    if (embeddedPairValueBenign(core, altState)) {
      return mayContainPair ? 'rescan' : null;
    }
    if (
      !quoted &&
      kind !== 'equals' &&
      kind !== 'env' &&
      embeddedPairDescriptorBenign(core)
    ) {
      return mayContainPair ? 'rescan' : null;
    }
    // mrqc r38 s4: cặp khoảng trắng tự do (token <giá trị>,
    // mật khẩu là ...) — giá trị trần phải là vật liệu
    // credential mới chặn, mô tả/status giữ nguyên; giá trị
    // quote vẫn fail-closed như dấu bằng. Giá trị là cặp kế
    // tiếp (token limit=100/password=...) quét lại vào trong
    // để cặp lành tính không bị nuốt oan.
    if (kind === 'free' && !quoted) {
      if (/^[\p{L}][\p{L}\p{N}_.\-%+]*=/u.test(core)) return 'rescan';
      if (!credentialMaterial(core)) {
        return mayContainPair ? 'rescan' : null;
      }
    }
    return {
      start: valueStart,
      end: valueStart + core.length,
      replacement: 'null',
    };
  };

  // mrqc r36 s4: dấu phân cách mọi họ — =/＝, :/：/::, =>/->/→,
  // pipe; tên có thể quote ("token": ...), nhiều từ (api key:/
  // mật khẩu:) hoặc mang tiền tố cờ CLI (--token=, -Dtoken=).
  const pattern = new RegExp(
    boundaryPattern +
      '(-D|--?)?' +
      '(["\'`])?' +
      '(' +
      multiWordName +
      '|' +
      namePattern +
      ')' +
      '\\3?' +
      '([ \\t]*)' +
      '(=>|->|→|⇒|::|[:：]|=|＝|\\|)' +
      '([ \\t]*)' +
      valuePattern,
    'giu',
  );
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const [, , , , name, spaceBefore, separator, spaceAfter, rawValue] =
      match;
    const valueStart = match.index + match[0].length - rawValue.length;
    // Giá trị rỗng logfmt (session= password=*** px=0): token
    // sau khoảng trắng là cặp kế tiếp, không phải giá trị của
    // cặp trước — quét lại từ cặp kế. Dạng gán có khoảng trắng
    // hai phía (token = abc=def) vẫn là giá trị thật.
    if (
      (separator === '=' || separator === '＝') &&
      spaceBefore === '' &&
      spaceAfter !== '' &&
      /^[\p{L}][\p{L}\p{N}_.\-%+]*=/u.test(rawValue)
    ) {
      pattern.lastIndex = Math.max(0, valueStart - 1);
      continue;
    }
    const kind: PairKind =
      separator === '=' || separator === '＝'
        ? 'equals'
        : separator === '|'
          ? 'pipe'
          : separator === ':' || separator === '：' || separator === '::'
            ? 'colon'
            : 'arrow';
    if (kind === 'pipe') {
      // Hàng tiêu đề bảng markdown (| token | px | kèm hàng
      // phân cách --- ngay sau) không phải cặp khóa–giá trị;
      // ô dữ liệu credential do tabularSpans xét riêng.
      const lineEnd = text.indexOf('\n', match.index);
      const nextLine =
        lineEnd === -1
          ? ''
          : text.slice(
              lineEnd + 1,
              text.indexOf('\n', lineEnd + 1) === -1
                ? undefined
                : text.indexOf('\n', lineEnd + 1),
            );
      if (/^\s*\|[\s:|-]*-[\s:|-]*$/.test(nextLine)) continue;
    }
    const result = processPair(name, kind, rawValue, valueStart);
    if (result === 'rescan') {
      pattern.lastIndex = Math.max(0, valueStart - 1);
    } else if (result !== null) {
      spans.push(result);
    } else if (
      // mrqc r76 s4: cặp lành tính nuốt mất từ đầu của tên
      // credential nhiều từ làm giá trị ("thẻ: pass phrase:
      // ..." — match thẻ/pass che mất pass phrase) nên tua
      // lại từ giá trị để tên nhiều từ thành match kế.
      /^(?:pass|api|access|secret|private|encryption|signing|master|session|recovery|backup|verification|security|reset|activation|pairing|confirmation|authentication|one|seed|mật|khóa|cụm|mã)$/iu.test(
        rawValue,
      )
    ) {
      pattern.lastIndex = Math.max(0, valueStart - 1);
    }
  }

  // mrqc r36 s4: cặp khoảng trắng chỉ khi có dấu hiệu gán
  // tường minh — cờ CLI (--token <giá trị>, -Token <giá trị>)
  // hoặc ENV/setx (Dockerfile ENV TOKEN <giá trị>); cặp khoảng
  // trắng tự do trong văn xuôi vẫn là residual. Giá trị là cờ
  // kế tiếp (--token --limit 100) là thiếu giá trị: quét lại
  // từ cờ đó để cặp sau không bị nuốt.
  const cliPattern = new RegExp(
    boundaryPattern +
      '(-D|--?|ENV[ \\t]+|setx[ \\t]+)' +
      '(' +
      namePattern +
      ')' +
      '([ \\t]+)' +
      valuePattern,
    'giu',
  );
  while ((match = cliPattern.exec(text)) !== null) {
    const [, , prefix, name, , rawValue] = match;
    const valueStart = match.index + match[0].length - rawValue.length;
    // ENV chỉ nhận dạng hoa Dockerfile; "env token ..." văn
    // xuôi thường không phải gán biến môi trường.
    if (/^env/i.test(prefix) && !prefix.startsWith('ENV')) continue;
    if (/^-[A-Za-z-]/.test(rawValue)) {
      cliPattern.lastIndex = Math.max(0, valueStart - 1);
      continue;
    }
    const kind: PairKind = /^(?:ENV|setx)/i.test(prefix) ? 'env' : 'cli';
    const result = processPair(name, kind, rawValue, valueStart);
    if (result !== null && result !== 'rescan') spans.push(result);
  }

  // mrqc r38 s4: cặp khoảng trắng tự do trong văn xuôi/log
  // (token <giá trị>, password is ..., mật khẩu là ..., api
  // key <giá trị>, token - <giá trị>) — residual vòng 36/37.
  // Chỉ chặn khi giá trị quote hoặc là vật liệu credential
  // (processPair kind 'free'); mô tả/status/số ngắn giữ nguyên.
  const freePattern = new RegExp(
    boundaryPattern +
      '(["\'`])?' +
      '(' +
      multiWordName +
      '|' +
      namePattern +
      ')' +
      '\\2?' +
      '[ \\t]+' +
      '(?:(?:is|was|equals|là)[ \\t]+|[-–—][ \\t]+)?' +
      valuePattern,
    'giu',
  );
  while ((match = freePattern.exec(text)) !== null) {
    const [, , , name, rawValue] = match;
    const valueStart = match.index + match[0].length - rawValue.length;
    if (/^-[A-Za-z-]/.test(rawValue)) {
      freePattern.lastIndex = Math.max(0, valueStart - 1);
      continue;
    }
    // Cặp lành tính không được nuốt tên credential làm giá trị
    // ("the password is ...": match the/password phải tua lại
    // để password thành tên của match kế).
    if (
      !embeddedPairNameCredential(name) &&
      !EMBEDDED_PAIR_SCHEME_NAMES.has(name.toLowerCase())
    ) {
      freePattern.lastIndex = Math.max(0, valueStart - 1);
      continue;
    }
    const result = processPair(name, 'free', rawValue, valueStart);
    if (result === 'rescan' || result === null) {
      freePattern.lastIndex = Math.max(0, valueStart - 1);
    } else {
      spans.push(result);
    }
  }

  // mrqc r77 s4: văn xuôi passphrase/pass phrase/cụm từ bí
  // mật/extra word + cụm >=4 từ thường không dấu phân cách
  // (residual vòng 76) — cặp tự do ở trên chỉ thấy từ đầu
  // tiên, không phải vật liệu nên cả cụm từng lọt. Cụm dừng
  // trước từ chức năng/mô tả đầu tiên (was/sau/should...);
  // lời khuyên chứa từ chức năng ngay đầu cụm giữ nguyên.
  const prosePattern =
    /(?:^|[^A-Za-z0-9_.\-%+\u0080-\uffff])(?:passphrase|pass[ \t]+phrase|cụm[ \t]+từ[ \t]+bí[ \t]+mật|extra[ \t]+word|extraWord)(?:[ \t]+(?:is|là|[-–—]))?[ \t]+/giu;
  while ((match = prosePattern.exec(text)) !== null) {
    let cursor = match.index + match[0].length;
    const words: string[] = [];
    let end = cursor;
    for (;;) {
      const wordMatch = /^[a-z]{3,12}(?![A-Za-z0-9])/.exec(
        text.slice(cursor),
      );
      if (!wordMatch) break;
      const word = wordMatch[0];
      if (PASSPHRASE_MATERIAL_STOPWORDS.has(word)) break;
      words.push(word);
      end = cursor + word.length;
      const gap = /^[ \t]+/.exec(text.slice(end));
      if (!gap) break;
      cursor = end + gap[0].length;
      if (words.length >= 12) break;
    }
    if (words.length >= 4 && new Set(words).size >= 3) {
      // Số đuôi 2-6 chữ số thuộc passphrase (staple 42).
      const tail = /^[ \t]+[0-9]{2,6}(?![0-9])/.exec(text.slice(end));
      const spanEnd = tail ? end + tail[0].length : end;
      if (spanEnd - (match.index + match[0].length) >= 19) {
        spans.push({
          start: match.index + match[0].length,
          end: spanEnd,
          replacement: 'null',
        });
        prosePattern.lastIndex = spanEnd;
      }
    }
  }

  // mrqc r38 s4: cờ ngắn -p chỉ là mật khẩu trong ngữ cảnh
  // lệnh đã biết (mysql/mariadb/mysqldump -p<giá trị> dính
  // hoặc -p <vật liệu>, docker login -p <giá trị>); ssh/psql
  // -p cổng, mysql -P cổng, mysql -p nhắc nhập kèm tên DB và
  // placeholder $VAR giữ nguyên.
  const commandPattern =
    /(?:^|[\s;|&])(mysql|mysqldump|mysqladmin|mariadb|mariadb-dump|docker[ \t]+login)\b([^\r\n;|&]*)/gi;
  while ((match = commandPattern.exec(text)) !== null) {
    const command = match[1].toLowerCase();
    const segment = match[2];
    const segmentStart = match.index + match[0].length - segment.length;
    const flagPattern = /(?:^|[ \t])-p(?=$|[ \t]|[^ \t])/g;
    let flag: RegExpExecArray | null;
    while ((flag = flagPattern.exec(segment)) !== null) {
      const afterFlag = flag.index + flag[0].length;
      const rest = segment.slice(afterFlag);
      const attached = /^[^ \t]/.test(rest);
      const valueMatch = attached
        ? /^("[^"\r\n]*"|'[^'\r\n]*'|[^\s;&|]+)/.exec(rest)
        : /^[ \t]+("[^"\r\n]*"|'[^'\r\n]*'|[^\s;&|]+)/.exec(rest);
      if (!valueMatch) continue;
      const rawValue = valueMatch[1];
      const valueStart =
        segmentStart + afterFlag + valueMatch[0].length - rawValue.length;
      if (/^-[A-Za-z-]/.test(rawValue)) continue;
      const core = rawValue.replace(/^["']|["']$/g, '');
      if (embeddedPairValueBenign(core, altState)) continue;
      // mysql -p <tên DB> là nhắc nhập mật khẩu: dạng khoảng
      // trắng chỉ chặn khi giá trị là vật liệu credential;
      // docker login -p nhận mọi giá trị non-placeholder.
      if (
        !command.startsWith('docker') &&
        !attached &&
        !credentialMaterial(core.replace(/[.:!-]+$/, ''))
      ) {
        continue;
      }
      const quoteLength = rawValue.startsWith('"') || rawValue.startsWith("'")
        ? 1
        : 0;
      const spanCore = core.replace(/[.:!-]+$/, '');
      spans.push({
        start: valueStart + quoteLength,
        end: valueStart + quoteLength + spanCore.length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r38 s4: token không tiền tố trong path URL sau đoạn khóa
 * credential (/reset/<giá trị>, /verify/<mã số>, /auth/token/
 * <giá trị>, /activation/<giá trị>) — residual vòng 37, scanner
 * query/userinfo không thấy cặp tên=giá trị nào. Chỉ chặn đoạn
 * là vật liệu credential (mã số >=6, chữ+số dài >=10, hoa-thường
 * trộn, chuỗi dài); path mô tả (/auth/login, /reset/password,
 * /verify/email, /token/refresh) và GUID sau đoạn nghiệp vụ
 * (/patients/<GUID>) giữ nguyên.
 */
function urlPathSecretSpans(text: string): StructuredSecretSpan[] {
  if (
    !/\/(?:reset|verify|verification|confirm|confirmation|activation|activate|recovery|magic|signature|token|password)\//i.test(
      text,
    )
  ) {
    return [];
  }
  const spans: StructuredSecretSpan[] = [];
  const pattern =
    /\/(reset|verify|verification|confirm|confirmation|activation|activate|recovery|magic|signature|token|password)\/([A-Za-z0-9][A-Za-z0-9._~%+-]*)/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const segment = match[2].replace(/[.:!-]+$/, '');
    const segmentStart = match.index + match[0].length - match[2].length;
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      // Đoạn nguyên văn.
    }
    const material =
      /^[0-9]{6,}$/.test(decoded) ||
      (decoded.length >= 10 &&
        /[0-9]/.test(decoded) &&
        /[A-Za-z]/.test(decoded)) ||
      (decoded.length >= 12 &&
        /[a-z]/.test(decoded) &&
        /[A-Z]/.test(decoded)) ||
      /^[A-Za-z0-9]+$/.test(decoded) && decoded.length >= 24;
    if (!material) {
      // /auth/token/<giá trị>: đoạn token chưa phải vật liệu,
      // quét tiếp từ trong để cặp đoạn khóa kế tiếp được xét.
      pattern.lastIndex = match.index + 1;
      continue;
    }
    spans.push({
      start: segmentStart,
      end: segmentStart + segment.length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r39 s4: URL webhook/bot là capability URL — bí mật nằm
 * trong đoạn path/query đặc thù từng hãng (Slack
 * hooks.slack.com/services/T…/B…/<bí mật>, Telegram
 * api.telegram.org/bot<id>:<bí mật>, Teams IncomingWebhook/<hex>,
 * WeChat Work /cgi-bin/webhook/send?key=<uuid> với key trần lành
 * tính ở query thường) và dạng generic /webhook|/webhooks|
 * /hooks|/hook/<vật liệu> (Discord/Feishu/Lark/Mattermost thuộc
 * dạng generic này) từng lọt nguyên vẹn vì scanner path vòng 38
 * chỉ nhận đoạn khóa credential và query vòng 35 chỉ nhận tên
 * credential. Chỉ chặn đoạn là vật liệu credential (dài >=16,
 * chữ+số hoặc hoa-thường trộn hoặc chuỗi dài, UUID trong ngữ
 * cảnh webhook là bí mật); path mô tả (/webhook/status,
 * /webhooks/github, /hooks/pre-commit, /api/webhook/health),
 * placeholder (<token>/$VAR/xxxx lặp/example) và tên file giữ
 * nguyên.
 */
function webhookUrlSecretSpans(text: string): StructuredSecretSpan[] {
  if (
    !/webhook|hooks?\/|slack\.com|telegram\.org|incomingwebhook/i.test(text)
  ) {
    return [];
  }
  const material = (rawSegment: string): string | null => {
    const segment = rawSegment.replace(/[.:!-]+$/, '');
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      // Đoạn nguyên văn.
    }
    if (decoded.length < 16) return null;
    const lower = decoded.toLowerCase();
    if (
      /^(.)\1+$/.test(decoded) ||
      /^(?:x+|example|sample|placeholder|redacted|your[-_].*|null|undefined)$/.test(
        lower,
      ) ||
      /\.(?:pdf|png|jpe?g|gif|docx?|xlsx?|pptx?|txt|log|json|xml|html?|csv|zip)$/i.test(
        decoded,
      )
    ) {
      return null;
    }
    const hasDigit = /[0-9]/.test(decoded);
    const hasLower = /[a-z]/.test(decoded);
    const hasUpper = /[A-Z]/.test(decoded);
    if (
      (hasDigit && (hasLower || hasUpper)) ||
      (hasLower && hasUpper) ||
      /^[A-Za-z0-9]+$/.test(decoded) && decoded.length >= 32
    ) {
      return segment;
    }
    return null;
  };
  const spans: StructuredSecretSpan[] = [];
  const push = (match: RegExpExecArray, rawSegment: string) => {
    const segment = material(rawSegment);
    if (segment === null) return;
    const start =
      match.index + match[0].length - rawSegment.length;
    spans.push({ start, end: start + segment.length, replacement: 'null' });
  };
  const vendorPatterns = [
    // Slack: /services/T<workspace>/B<bot>/<bí mật>.
    /hooks\.slack(?:-gov)?\.com\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/([A-Za-z0-9][A-Za-z0-9._~%+-]*)/gi,
    // Telegram: /bot<id>:<bí mật> (bí mật sau dấu hai chấm).
    /api\.telegram\.org\/bot[0-9]+:([A-Za-z0-9][A-Za-z0-9._~%+-]*)/gi,
    // Teams: /IncomingWebhook/<hex>/<guid>.
    /\/incomingwebhook\/([A-Za-z0-9][A-Za-z0-9._~%+-]*)/gi,
    // WeChat Work: /cgi-bin/webhook/send?key=<uuid>.
    /\/cgi-bin\/webhook\/send\?[^ \t\r\n"'<>]*?\bkey=([A-Za-z0-9][A-Za-z0-9._~%+-]*)/gi,
  ];
  for (const pattern of vendorPatterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) push(match, match[1]);
  }
  // Generic: /webhook|/webhooks|/hooks|/hook/<vật liệu> hoặc
  // /webhooks/<id số/ngắn>/<vật liệu> (Discord).
  const generic =
    /\/(?:webhooks?|hooks?)\/([A-Za-z0-9][A-Za-z0-9._~%+-]*)(?:\/([A-Za-z0-9][A-Za-z0-9._~%+-]*))?/gi;
  let match: RegExpExecArray | null;
  while ((match = generic.exec(text)) !== null) {
    const [, first, second] = match;
    if (second !== undefined && material(second) !== null) {
      // Đoạn đầu là id/phiên bản ngắn, đoạn sau mới là bí mật;
      // đoạn đầu tự nó là vật liệu thì xét ở nhánh dưới.
      if (material(first) === null) {
        const segment = material(second) as string;
        const start = match.index + match[0].length - second.length;
        spans.push({
          start,
          end: start + segment.length,
          replacement: 'null',
        });
        continue;
      }
    }
    if (material(first) !== null) {
      const segment = material(first) as string;
      const start =
        match.index +
        match[0].length -
        first.length -
        (second === undefined ? 0 : second.length + 1);
      spans.push({
        start,
        end: start + segment.length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r58 s4: authority thiếu scheme user:password@host trần
 * (residual ghi từ vòng 56) — scanner userinfo vòng 24 chỉ xét
 * authority sau scheme:// hoặc // toàn chuỗi/href nên chuỗi kết
 * nối dán thiếu scheme vào ghi chú/nhật ký/khóa lành tính lọt
 * nguyên vẹn. Nay xét hình authority ở mọi vị trí văn bản:
 * user thường/DOMAIN\user/email làm user (hai @)/user rỗng khi
 * host mạnh, dấu phân cách percent/entity/fullwidth, mật khẩu
 * chứa @/hai chấm, host tên miền/host nội bộ một nhãn/IPv4/
 * IPv6/localhost kèm cổng/đường dẫn tùy chọn; strip thay đúng
 * mật khẩu, giữ user/host/phần văn còn lại. Ngữ cảnh mạnh
 * (host có dấu chấm/IP/cổng/đường dẫn///) chặn mật khẩu ngắn,
 * host một nhãn trơ đòi mật khẩu vật liệu >=4 ký tự để email/
 * mailto/nhãn email, giờ (08:30@phòng), tỉ lệ (1:10, 3:2@K01),
 * mã hồ sơ (BN:2026@K01), CCCD/GUID, SCP git@host:path,
 * host:cổng, ảnh container localhost:5000/app@sha256:... và
 * mật khẩu null/placeholder/$VAR giữ nguyên. Rot13 giữ nguyên
 * hình authority nên bản thường đã chặn, quét thêm ở cách đọc
 * rot13 chỉ mất exemption nhãn/placeholder (như Fernet vòng
 * 56); cách đọc đảo ngược xét chặt (user đảo ngược là host có
 * dấu chấm hoặc còn đoạn :user/@ sau host) vì SCP/host:cổng
 * lành tính đảo ngược cũng thành hình authority gương, và span
 * đảo ngược phủ toàn authority để bản strip mã hóa ngược không
 * còn mật khẩu. Residual: mật khẩu chứa ;/&/,/ngoặc/nháy/gạch
 * chéo ngược (đụng phân cách cặp/đường dẫn), user Unicode,
 * authority đảo ngược host một nhãn không cổng/đường dẫn.
 */
const BARE_AUTHORITY_COLON =
  '(?::|%3[aA]|&#0*58;|&#[xX]0*3[aA];|&colon;|：)';
const BARE_AUTHORITY_AT = '(?:@|%40|&#0*64;|&#[xX]0*40;|&commat;|＠)';
const BARE_AUTHORITY_LABEL =
  '[\\p{L}\\p{N}](?:[\\p{L}\\p{N}_-]{0,61}[\\p{L}\\p{N}])?';
const BARE_AUTHORITY_PATTERN = new RegExp(
  '(?<![\\p{L}\\p{N}._%+\\-\\\\@])' +
    '([A-Za-z0-9][A-Za-z0-9._%+\\-]{0,63}' +
    BARE_AUTHORITY_AT +
    '[A-Za-z0-9][A-Za-z0-9.\\-]{0,127}' +
    '|[A-Za-z0-9][A-Za-z0-9.\\-]{0,63}\\\\{1,2}' +
    '[A-Za-z0-9][A-Za-z0-9._%+\\-]{0,63}' +
    '|[A-Za-z0-9_][A-Za-z0-9._%+\\-]{0,63})?' +
    `(${BARE_AUTHORITY_COLON})` +
    '([^\\s<>"\'`|/;,&()\\[\\]{}\\\\]{1,256})' +
    `(${BARE_AUTHORITY_AT})` +
    `(\\[[0-9A-Fa-f:.%]{2,45}\\]|${BARE_AUTHORITY_LABEL}` +
    `(?:\\.${BARE_AUTHORITY_LABEL})*\\.?)`,
  'gu',
);
const BARE_AUTHORITY_LABEL_USERS = new Set([
  'mailto', 'email', 'e-mail', 'mail', 'contact',
  'username', 'user-name', 'account', 'login', 'lienhe',
]);

function bareAuthorityDecodeSeparators(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/%3a/gi, ':')
    .replace(/%40/gi, '@')
    .replace(/：/g, ':')
    .replace(/＠/g, '@');
}

function bareAuthorityPasswordBenign(
  decoded: string,
  altState: AltTextState,
): boolean {
  if (structuredValueNullish(decoded, altState)) return true;
  if (/^\$[A-Za-z_][A-Za-z0-9_]*$/.test(decoded)) return true;
  const normalized = decoded
    .replace(/[\s_\-.\[\]{}()<>$*]+/g, '')
    .toLowerCase();
  return (
    EMBEDDED_PAIR_PLACEHOLDER_VALUES.has(normalized) ||
    /^x{3,}$/.test(normalized) ||
    /^your.*here$/.test(normalized)
  );
}

/** Host hợp lệ + mạnh (dấu chấm/IP) hay yếu (một nhãn nội bộ). */
function bareAuthorityHostKind(
  host: string,
  passwordLength: number,
): 'strong' | 'weak' | null {
  if (host.startsWith('[')) {
    const inner = host.slice(1, -1);
    return inner.includes(':') && /[0-9A-Fa-f]/.test(inner)
      ? 'strong'
      : null;
  }
  const labels = host.replace(/\.$/, '').split('.');
  if (labels.some((label) => label.length === 0 || label.length > 63)) {
    return null;
  }
  if (labels.length > 1) {
    if (labels.every((label) => /^\d+$/.test(label))) {
      // Dạng số thuần chỉ là IPv4 đúng 4 octet, còn lại là
      // phiên bản/tỉ lệ/mã số, không phải host.
      return labels.length === 4 &&
        labels.every((label) => Number(label) <= 255)
        ? 'strong'
        : null;
    }
    const tld = labels[labels.length - 1];
    return /^xn--/i.test(tld) ||
      (/^[\p{L}]+$/u.test(tld) && tld.length >= 2)
      ? 'strong'
      : null;
  }
  const label = labels[0];
  if (/^\d+$/.test(label)) return null;
  if (label.length < 2 && passwordLength < 8) return null;
  return 'weak';
}

function bareAuthoritySecretSpans(
  text: string,
  altState: AltTextState = null,
): StructuredSecretSpan[] {
  // Rot13 bất biến hình authority: bản thường đã chặn, quét ở
  // cách đọc rot13 chỉ làm mất exemption nhãn/placeholder.
  if (altState === 'rot13') return [];
  if (!/@|%40|&#0*64;|&#[xX]0*40;|&commat;|＠/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const pattern = BARE_AUTHORITY_PATTERN;
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const [whole, rawUser, colonSep, rawPassword, , rawHost] = match;
    const matchEnd = match.index + whole.length;
    const reject = () => {
      // Quét tiếp từ ký tự sau đầu ứng viên để authority lồng
      // sau nhãn/giờ lành tính vẫn được xét; boundary lookbehind
      // ngăn ứng viên hậu tố trong cùng token lành tính.
      pattern.lastIndex = match!.index + 1;
    };
    const user = bareAuthorityDecodeSeparators(rawUser ?? '');
    let password = bareAuthorityDecodeSeparators(rawPassword);
    try {
      password = decodeURIComponent(password);
    } catch {
      // Mật khẩu nguyên văn.
    }
    const hostKind = bareAuthorityHostKind(rawHost, password.length);
    if (hostKind === null) {
      reject();
      continue;
    }
    // Ngữ cảnh sau host: cổng hợp lệ/đường dẫn/query/fragment
    // làm authority mạnh kể cả host một nhãn.
    const after = text.slice(matchEnd, matchEnd + 16);
    const portMatch = /^:(\d{1,5})(?!\d)/.exec(after);
    const hasPort =
      portMatch !== null &&
      Number(portMatch[1]) >= 1 &&
      Number(portMatch[1]) <= 65535;
    const afterPort = hasPort ? after.slice(portMatch[0].length) : after;
    const hasPath = /^[/?#]/.test(afterPort);
    const strong =
      hostKind === 'strong' ||
      hasPort ||
      hasPath ||
      text.slice(Math.max(0, match.index - 2), match.index) === '//';
    // Phần còn lại của token sau host + đoạn đuôi :user (không
    // chứa / — đoạn sau / là đường dẫn gương lành tính).
    const remainder = /^[^\s<>"'`|;,&()[\]{}]*/.exec(
      text.slice(matchEnd),
    )![0];
    const trailingSegment =
      /^[^/\s<>"'`|;,&()[\]{}]*:[A-Za-z0-9._%+\-]{1,64}$/.test(
        remainder,
      ) || remainder.startsWith('@');
    const passwordDottedHost =
      /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\.?$/.test(password);

    if (altState === 'reversed' || altState === 'both') {
      // Cách đọc đảo ngược: user/mật khẩu/host là bản đảo của
      // host/mật khẩu/user gốc. Placeholder gốc hiện thành bản
      // đảo của nó (example -> elpmaxe) nên xét cả hai chiều.
      const unreversed = [...password].reverse().join('');
      const originalPassword =
        altState === 'both' ? rot13Text(unreversed) : unreversed;
      if (
        bareAuthorityPasswordBenign(password, altState) ||
        bareAuthorityPasswordBenign(originalPassword, null) ||
        password.length < 4 ||
        (/^\d+$/.test(password) && password.length <= 5)
      ) {
        reject();
        continue;
      }
      // Authority gốc có cổng/đường dẫn: mật khẩu gốc là bản đảo
      // của host gương + phần đuôi trước đoạn :user (null ->
      // llun, example -> elpmaxe, $VAR -> RAV$); placeholder ở
      // đó là vắng mặt, kể cả bản đã strip admin:null@host.
      const remainderHead = remainder.startsWith('@')
        ? ''
        : remainder.replace(/:[A-Za-z0-9._%+\-]{1,64}$/, '');
      const hostOriginalPassword = [...(rawHost + remainderHead)]
        .reverse()
        .join('');
      if (
        bareAuthorityPasswordBenign(
          altState === 'both'
            ? rot13Text(hostOriginalPassword)
            : hostOriginalPassword,
          null,
        )
      ) {
        reject();
        continue;
      }
      // SCP/host:cổng lành tính đảo ngược cho mật khẩu gương là
      // host có dấu chấm và không còn đoạn :user sau host; chỉ
      // chặn khi user đảo ngược là host có dấu chấm (authority
      // gốc host mạnh không cổng/đường dẫn) hoặc còn đoạn đuôi
      // (authority gốc có cổng/đường dẫn/user email).
      if (
        (passwordDottedHost && !trailingSegment) ||
        (!user.includes('.') && !trailingSegment)
      ) {
        reject();
        continue;
      }
      spans.push({
        start: match.index,
        end: matchEnd + remainder.length,
        replacement: 'null',
      });
      pattern.lastIndex = matchEnd + remainder.length;
      continue;
    }

    // Nhãn email/mailto + giá trị dạng email là liên hệ lành
    // tính; nhãn khác mailto đòi host có dấu chấm như email
    // thật, host một nhãn vẫn fail-closed.
    if (
      BARE_AUTHORITY_LABEL_USERS.has(user.toLowerCase()) &&
      /^[A-Za-z0-9._%+\-]+$/.test(password) &&
      (user.toLowerCase() === 'mailto' || hostKind === 'strong')
    ) {
      reject();
      continue;
    }
    if (bareAuthorityPasswordBenign(password, altState)) {
      reject();
      continue;
    }
    const userDigits = /^\d+$/.test(user);
    const passwordDigits = /^\d+$/.test(password);
    if (
      // Giờ 08:30(:45)@nơi và tỉ lệ số nhỏ không phải authority.
      (userDigits && /^\d{1,2}(?::\d{2}){0,2}$/.test(password)) ||
      (userDigits &&
        passwordDigits &&
        user.length <= 3 &&
        password.length <= 5) ||
      // Số thập phân/phiên bản (Hb:12.5@K01, app:v1.2.3@registry),
      // giờ/ngày (K01:08:30@phòng, ngay:2027-01-01@K01) và mã
      // số ngắn (BN:2026@K01) không kèm cổng/đường dẫn là chỉ
      // số/mã hồ sơ lành tính.
      (/^v?\d+(?:\.\d+)+$/i.test(password) && !hasPort && !hasPath) ||
      (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(password) &&
        !hasPort &&
        !hasPath) ||
      (/^\d{4}-\d{2}-\d{2}$/.test(password) && !hasPort && !hasPath) ||
      (passwordDigits && password.length <= 5 && !strong) ||
      (passwordDigits && password.length <= 3 && !hasPort && !hasPath) ||
      (password.length === 1 && !hasPort && !hasPath)
    ) {
      reject();
      continue;
    }
    // User rỗng/host một nhãn trơ đòi ngữ cảnh mạnh/mật khẩu
    // vật liệu >=4; host mạnh chặn cả mật khẩu ngắn.
    if (
      (user === '' && !strong) ||
      (!strong && password.length < 4)
    ) {
      reject();
      continue;
    }
    // Authority đảo ngược có cổng/đường dẫn tự nó cũng khớp hình
    // thường (cổng đảo ngược : host đảo ngược @ mảnh mật khẩu
    // đảo ngược : user đảo ngược) — thay toàn token như nhánh
    // đảo ngược, thay một phần sẽ để lại mảnh mật khẩu; mật khẩu
    // gốc placeholder (host gương llun/elpmaxe) thì lành tính.
    if (
      userDigits &&
      passwordDottedHost &&
      /^[^/\s<>"'`|;,&()[\]{}]*:[A-Za-z0-9._%+\-]{1,64}$/.test(remainder)
    ) {
      const remainderHead = remainder.replace(
        /:[A-Za-z0-9._%+\-]{1,64}$/,
        '',
      );
      const originalPassword = [...(rawHost + remainderHead)]
        .reverse()
        .join('');
      if (bareAuthorityPasswordBenign(originalPassword, null)) {
        reject();
        continue;
      }
      spans.push({
        start: match.index,
        end: matchEnd + remainder.length,
        replacement: 'null',
      });
      pattern.lastIndex = matchEnd + remainder.length;
      continue;
    }
    const passwordStart =
      match.index + (rawUser?.length ?? 0) + colonSep.length;
    spans.push({
      start: passwordStart,
      end: passwordStart + rawPassword.length,
      replacement: 'null',
    });
    pattern.lastIndex = matchEnd;
  }
  return spans;
}

/**
 * mrqc r40 s4: hash mật khẩu định dạng cố định trần — bcrypt
 * $2b$12$<53>, argon2/scrypt PHC, Unix crypt $1$/$5$/$6$/
 * $apr1$/$y$ (yescrypt), phpass $P$/$H$, Drupal $S$, Django
 * pbkdf2_sha256$<iter>$<salt>$<hash> (+ bcrypt_sha256$$2b$…,
 * legacy sha1/md5$salt$hex), Werkzeug scrypt:/pbkdf2:sha256:,
 * LDAP {SSHA}/{SMD5}/{SHA}/{MD5}<base64>, MySQL native
 * *<40 hex hoa>, PostgreSQL md5<32 hex> nằm dưới khóa lành
 * tính/giữa văn xuôi/log từng lọt nguyên vẹn vì scanner theo
 * tên khóa không thấy tên credential và token vendor vòng 37
 * không nhận các tiền tố hash này. Hash là vật liệu credential
 * (offline cracking) nên chặn theo định dạng chặt từng họ;
 * nhắc tên thuật toán, tiền tố trần/thân cắt cụt, placeholder
 * thân x lặp/EXAMPLE và metadata thuật toán giữ nguyên.
 * Residual: hash trần không tiền tố (sha256/NTLM hex trần,
 * ASP.NET Identity base64) mơ hồ với checksum/mã định danh.
 */
function passwordHashSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/[$*{]|pbkdf2|scrypt:|md5[0-9a-f]/.test(text)) return [];
  const crypt = '[./A-Za-z0-9]';
  const bcrypt = `\\$2[abxy]\\$(?:0[4-9]|[12][0-9]|3[01])\\$${crypt}{53}`;
  const patterns = [
    // Django bọc bcrypt: bcrypt_sha256$$2b$12$…
    new RegExp(`(?<![A-Za-z0-9_])bcrypt_sha256\\$${bcrypt}`, 'g'),
    new RegExp(bcrypt, 'g'),
    // PHC argon2/scrypt.
    /\$argon2(?:id|i|d)\$(?:v=\d+\$)?m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]{8,}={0,2}\$[A-Za-z0-9+/]{16,}={0,2}/g,
    /\$scrypt\$ln=\d+,r=\d+,p=\d+\$[A-Za-z0-9+/]{8,}={0,2}\$[A-Za-z0-9+/]{16,}={0,2}/g,
    // Unix crypt: md5crypt/apr1 (22), sha256crypt (43),
    // sha512crypt (86), yescrypt (tham số$salt$hash).
    new RegExp(`\\$(?:1|apr1)\\$${crypt}{1,8}\\$${crypt}{22}`, 'g'),
    new RegExp(`\\$5\\$(?:rounds=\\d+\\$)?${crypt}{1,16}\\$${crypt}{43}`, 'g'),
    new RegExp(`\\$6\\$(?:rounds=\\d+\\$)?${crypt}{1,16}\\$${crypt}{86}`, 'g'),
    new RegExp(`\\$y\\$${crypt}+\\$${crypt}{8,}\\$${crypt}{20,}`, 'g'),
    // phpass WordPress/phpBB $P$/$H$ (tổng 34), Drupal $S$ (55).
    new RegExp(`\\$[PH]\\$${crypt}{31}`, 'g'),
    new RegExp(`\\$S\\$${crypt}{52}`, 'g'),
    // Django pbkdf2 + legacy sha1/md5$salt$hex.
    /(?<![A-Za-z0-9_])pbkdf2_sha(?:1|256|384|512)\$\d+\$[A-Za-z0-9._-]{1,64}\$[A-Za-z0-9+/]{20,}={0,2}/g,
    /(?<![A-Za-z0-9_])(?:sha1\$[A-Za-z0-9._-]{1,64}\$[0-9a-f]{40}|md5\$[A-Za-z0-9._-]{1,64}\$[0-9a-f]{32})(?![0-9a-fA-F])/g,
    // Werkzeug scrypt:/pbkdf2:<algo>:<iter>$salt$hex.
    /(?<![A-Za-z0-9_])(?:scrypt:\d+:\d+:\d+|pbkdf2:(?:sha1|sha256|sha512):\d+)\$[A-Za-z0-9._-]{1,64}\$[0-9a-f]{32,}/g,
    // LDAP scheme + base64.
    /\{(?:SSHA|SMD5|SHA|MD5)\}[A-Za-z0-9+/]{16,}={0,2}/g,
    // MySQL native *<40 hex hoa>, PostgreSQL md5<32 hex>.
    /(?<![0-9A-Fa-f*])\*[0-9A-F]{40}(?![0-9A-Fa-f])/g,
    /(?<![A-Za-z0-9])md5[0-9a-f]{32}(?![0-9a-fA-F])/g,
  ];
  const spans: StructuredSecretSpan[] = [];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const value = match[0];
      // Placeholder tài liệu: thân x lặp, ký tự lặp toàn thân,
      // EXAMPLE/placeholder/redacted — không phải vật liệu thật.
      const tail = value.split('$').pop() ?? value;
      if (
        /example|placeholder|redacted/i.test(value) ||
        /x{8,}/i.test(value) ||
        /^(.)\1+$/.test(tail)
      ) {
        continue;
      }
      spans.push({
        start: match.index,
        end: match.index + value.length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r51 s4: verifier mật khẩu còn sót sau vòng 40 — SCRAM
 * PostgreSQL/MongoDB (SCRAM-SHA-256$<iter>:<salt>$<StoredKey>:
 * <ServerKey>, cả SHA-1/384/512 và -PLUS), hash SQL Server
 * sys.sql_logins (header 0x0100 + salt 4 + SHA-1 20 byte,
 * 0x0200 + salt 4 + SHA-512 64 byte; dạng hex có/không 0x và
 * base64 varbinary) và ASP.NET Identity (v2 0x00 + salt 16 +
 * subkey 32, v3 0x01 + prf/iter/saltlen BE + salt + subkey,
 * base64/base64url) nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential và vòng 40
 * ghi ASP.NET Identity base64 là residual. Đây là vật liệu
 * offline cracking nên chặn theo cấu trúc chặt từng họ: đúng
 * độ dài StoredKey/ServerKey theo thuật toán, đúng tổng độ
 * dài/header phiên bản, header v3 parse được (prf 0–2, iter
 * 1–10^7, salt 8–64, subkey 16–64) và byte đủ phân biệt.
 * Nhắc tên thuật toán, bản cắt cụt/sai độ dài khóa, phiên bản
 * lạ, placeholder EXAMPLE/x lặp/toàn 0/một byte lặp và
 * metadata thuật toán giữ nguyên. Residual: hash hex trần
 * không tiền tố (NTLM/SHA-256) mơ hồ với checksum, thành phần
 * SCRAM dưới tên generic, verifier dạng mảng byte.
 */
function passwordVerifierSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/scram|0[xX]|[A-Za-z0-9+/_-]{34}/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const placeholder = (value: string) =>
    /example|placeholder|redacted/i.test(value) ||
    /x{8,}/i.test(value) ||
    /^(.)\1+$/.test(value);
  // Vật liệu thật phân biệt nhiều byte; toàn 0/một byte lặp là
  // placeholder tài liệu.
  const material = (bytes: Uint8Array) => new Set(bytes).size >= 8;
  const push = (start: number, length: number) =>
    spans.push({ start, end: start + length, replacement: 'null' });

  // SCRAM: StoredKey/ServerKey đúng độ dài đầu ra thuật toán.
  const scramKeyLengths: Record<string, number> = {
    '1': 20, '256': 32, '384': 48, '512': 64,
  };
  // ServerKey có thể bị cắt cụt khi dump/log: salt + StoredKey
  // đúng độ dài đã là vật liệu verifier, vẫn fail-closed.
  const scramPattern =
    /(?<![A-Za-z0-9_-])SCRAM-SHA-(1|256|384|512)(?:-PLUS)?\$(\d{1,7}):([A-Za-z0-9+/_-]{11,}={0,2})\$([A-Za-z0-9+/_-]{20,}={0,2})(?::([A-Za-z0-9+/_-]{20,}={0,2}))?(?![A-Za-z0-9+/=_-])/gi;
  let match: RegExpExecArray | null;
  while ((match = scramPattern.exec(text)) !== null) {
    const [, algo, iterations, salt, stored, server] = match;
    if (placeholder(match[0])) continue;
    const iter = Number(iterations);
    if (iter < 1 || iter > 10_000_000) continue;
    const saltBytes = decodeBase64Token(salt);
    const storedBytes = decodeBase64Token(stored);
    const serverBytes =
      server === undefined ? new Uint8Array() : decodeBase64Token(server);
    const keyLength = scramKeyLengths[algo];
    if (
      saltBytes === null || storedBytes === null || serverBytes === null ||
      saltBytes.length < 8 || saltBytes.length > 64 ||
      storedBytes.length !== keyLength ||
      (server !== undefined && serverBytes.length !== keyLength) ||
      !material(Uint8Array.from([...saltBytes, ...storedBytes, ...serverBytes]))
    ) {
      continue;
    }
    push(match.index, match[0].length);
  }

  // SQL Server dạng hex: 0100 + 48 hex / 0200 + 136 hex, có
  // hoặc không tiền tố 0x/0X; token hex dài hơn không cắt cửa sổ.
  for (const pattern of [
    /(?<![A-Za-z0-9_-])(?:0[xX])?0100[0-9A-Fa-f]{48}(?![0-9A-Fa-f])/g,
    /(?<![A-Za-z0-9_-])(?:0[xX])?0200[0-9A-Fa-f]{136}(?![0-9A-Fa-f])/g,
  ]) {
    while ((match = pattern.exec(text)) !== null) {
      const hex = match[0].replace(/^0[xX]/, '');
      const bytes = decodeHexToken(hex);
      if (bytes !== null && material(bytes.slice(2))) {
        push(match.index, match[0].length);
      }
    }
  }

  // Dạng base64/base64url của SQL Server varbinary và ASP.NET
  // Identity: token đứng độc lập, giải mã rồi parse header.
  const tokenPattern =
    /(?<![A-Za-z0-9+/=_-])[A-Za-z0-9+/_-]{34,512}={0,2}(?![A-Za-z0-9+/=_-])/g;
  while ((match = tokenPattern.exec(text)) !== null) {
    const token = match[0];
    if (placeholder(token)) continue;
    const bytes = decodeBase64Token(token);
    if (bytes === null) continue;
    const u32be = (offset: number) =>
      bytes[offset] * 2 ** 24 + bytes[offset + 1] * 2 ** 16 +
      bytes[offset + 2] * 256 + bytes[offset + 3];
    const isMssql =
      ((bytes.length === 26 && bytes[0] === 1) ||
        (bytes.length === 70 && bytes[0] === 2)) &&
      bytes[1] === 0 &&
      material(bytes.slice(2));
    const isAspNetV2 =
      bytes.length === 49 && bytes[0] === 0 && material(bytes.slice(1));
    let isAspNetV3 = false;
    if (bytes[0] === 1 && bytes.length >= 13 + 8 + 16) {
      const prf = u32be(1);
      const iterations = u32be(5);
      const saltLength = u32be(9);
      const subkeyLength = bytes.length - 13 - saltLength;
      isAspNetV3 =
        prf <= 2 &&
        iterations >= 1 && iterations <= 10_000_000 &&
        saltLength >= 8 && saltLength <= 64 &&
        subkeyLength >= 16 && subkeyLength <= 64 &&
        material(bytes.slice(13));
    }
    if (isMssql || isAspNetV2 || isAspNetV3) {
      push(match.index, token.length);
    }
  }
  return spans;
}

/**
 * mrqc r41 s4: dump credential Windows/AD định dạng cố định
 * trần — residual trực tiếp vòng 40 (NTLM hex trần mơ hồ với
 * checksum nên không chặn, nhưng bố cục dump thì không mơ hồ):
 * SAM/pwdump/secretsdump user:RID:LM:NT::: (kể cả DOMAIN\user,
 * LM trống), NetNTLMv1/v2 dạng Responder/hashcat
 * user::domain:challenge:proof:blob, Kerberos hashcat
 * $krb5asrep$/$krb5tgs$/$krb5pa$ và cached domain credential
 * $DCC2$<iter>#user#hash nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential nào. Đây là
 * vật liệu credential (pass-the-hash/offline cracking) nên chặn
 * theo bố cục chặt từng họ; nhắc tên giao thức, dòng passwd
 * uid/gid, SAM rỗng cả LM+NT (hằng số mật khẩu trống),
 * placeholder thân lặp một ký tự, bản cắt cụt và MAC/IPv6/giờ
 * giữ nguyên.
 */
function windowsDumpSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/::|krb5|DCC2|:\d{3,}:/i.test(text)) return [];
  const hex = '[0-9a-fA-F]';
  const user = String.raw`[A-Za-z0-9._$-]+(?:\\[A-Za-z0-9._$-]+)?`;
  // Hằng số LM/NT của mật khẩu trống — cả hai cùng rỗng mới là
  // không có vật liệu; một phía thật vẫn là dump credential.
  const emptyLm = 'aad3b435b51404eeaad3b435b51404ee';
  const emptyNt = '31d6cfe0d16ae931b73c59d7e0c089c0';
  const placeholder = (value: string) =>
    /example|placeholder|redacted/i.test(value) ||
    /^(.)\1+$/.test(value);
  const patterns: Array<{
    pattern: RegExp;
    material: (match: RegExpExecArray) => boolean;
  }> = [
    {
      // SAM/pwdump: user:RID:LM(32hex|trống):NT(32hex) + ::: tùy chọn.
      pattern: new RegExp(
        String.raw`(?<![\w\\.-])${user}:\d{3,10}:(${hex}{32})?:(${hex}{32})(?:::{2,3})?(?![0-9a-fA-F:])`,
        'g',
      ),
      material: (match) => {
        const lm = (match[1] ?? '').toLowerCase();
        const nt = match[2].toLowerCase();
        if (placeholder(match[2])) return false;
        if (lm && placeholder(match[1])) return false;
        return !(lm === emptyLm && nt === emptyNt);
      },
    },
    {
      // NetNTLMv2: user::domain:challenge(16):proof(32):blob(hex dài).
      pattern: new RegExp(
        String.raw`(?<![\w\\.-])${user}::[A-Za-z0-9._-]+:${hex}{16}:(${hex}{32}):${hex}{32,}(?![0-9a-fA-F])`,
        'g',
      ),
      material: (match) => !placeholder(match[1]),
    },
    {
      // NetNTLMv1: user::domain:lmResponse(48):ntResponse(48):challenge(16).
      pattern: new RegExp(
        String.raw`(?<![\w\\.-])${user}::[A-Za-z0-9._-]+:(${hex}{48}):${hex}{48}:${hex}{16}(?![0-9a-fA-F:])`,
        'g',
      ),
      material: (match) => !placeholder(match[1]),
    },
    {
      // Kerberos AS-REP: $krb5asrep$<etype>$user@REALM:checksum$edata.
      pattern: new RegExp(
        String.raw`\$krb5asrep\$\d+\$[^\s:$@]+@[^\s:$]+:${hex}{16,64}\$(${hex}{32,})(?![0-9a-fA-F])`,
        'g',
      ),
      material: (match) => !placeholder(match[1]),
    },
    {
      // Kerberos TGS: $krb5tgs$<etype>$*user$REALM$service*$checksum$edata.
      pattern: new RegExp(
        String.raw`\$krb5tgs\$\d+\$\*?[^\s$]+\$[^\s$]+\$[^\s$]+\*?\$${hex}{16,64}\$(${hex}{32,})(?![0-9a-fA-F])`,
        'g',
      ),
      material: (match) => !placeholder(match[1]),
    },
    {
      // Kerberos pre-auth: $krb5pa$<etype>$user$REALM$salt$edata.
      pattern: new RegExp(
        String.raw`\$krb5pa\$\d+\$[^\s$]+\$[^\s$]+\$[^\s$]*\$(${hex}{32,})(?![0-9a-fA-F])`,
        'g',
      ),
      material: (match) => !placeholder(match[1]),
    },
    {
      // Cached domain credential: $DCC2$<iter>#user#hash(32hex).
      pattern: new RegExp(
        String.raw`\$DCC2\$\d+#[^#\s]+#(${hex}{32})(?![0-9a-fA-F])`,
        'gi',
      ),
      material: (match) => !placeholder(match[1]),
    },
  ];
  const spans: StructuredSecretSpan[] = [];
  for (const { pattern, material } of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      if (!material(match)) continue;
      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r42 s4: khóa riêng ví crypto định dạng cố định trần —
 * BIP32 extended private key (xprv/yprv/zprv/tprv đúng 111 ký
 * tự base58), WIF (51 ký tự bắt đầu 5/9, 52 ký tự nén bắt đầu
 * K/L/c) và BIP38 (58 ký tự bắt đầu 6P) nằm dưới khóa lành
 * tính/giữa văn xuôi từng lọt nguyên vẹn vì không kèm tên
 * credential nào. Đây là vật liệu chi tiêu trực tiếp nên chặn
 * theo định dạng chặt; riêng WIF/BIP38 bắt buộc giải
 * base58check đúng version + checksum SHA-256 kép mới chặn để
 * chuỗi base58 lành tính cùng hình dạng không bị chặn oan.
 * Extended public key xpub/ypub/zpub/tpub là vật liệu công
 * khai, placeholder/thân lặp/cắt cụt/checksum sai giữ nguyên.
 */
const BASE58_ALPHABET =
  '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function base58Decode(
  text: string,
  alphabet: string = BASE58_ALPHABET,
): Uint8Array | null {
  let zeros = 0;
  while (zeros < text.length && text[zeros] === alphabet[0]) zeros += 1;
  const bytes: number[] = [];
  for (let i = zeros; i < text.length; i += 1) {
    let carry = alphabet.indexOf(text[i]);
    if (carry < 0) return null;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  const out = new Uint8Array(zeros + bytes.length);
  for (let i = 0; i < bytes.length; i += 1) {
    out[zeros + i] = bytes[bytes.length - 1 - i];
  }
  return out;
}

/** SHA-256 thuần (strip chạy cả phía client, không dùng node:crypto). */
function sha256Bytes(data: Uint8Array): Uint8Array {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b,
    0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
    0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7,
    0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152,
    0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
    0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
    0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
    0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f,
    0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const bitLength = data.length * 8;
  const padded = new Uint8Array(
    Math.ceil((data.length + 9) / 64) * 64,
  );
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 4, bitLength >>> 0);
  view.setUint32(padded.length - 8, Math.floor(bitLength / 2 ** 32));
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);
  for (let block = 0; block < padded.length; block += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(block + i * 4);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const sum1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + ch + K[i] + w[i]) | 0;
      const sum0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  H.forEach((word, i) => outView.setUint32(i * 4, word >>> 0));
  return out;
}

/** Payload base58check khi checksum SHA-256 kép khớp, ngược lại null. */
function base58CheckPayload(
  text: string,
  alphabet: string = BASE58_ALPHABET,
): Uint8Array | null {
  const decoded = base58Decode(text, alphabet);
  if (decoded === null || decoded.length < 5) return null;
  const payload = decoded.subarray(0, decoded.length - 4);
  const checksum = sha256Bytes(sha256Bytes(payload)).subarray(0, 4);
  for (let i = 0; i < 4; i += 1) {
    if (decoded[decoded.length - 4 + i] !== checksum[i]) return null;
  }
  return payload;
}

function cryptoWalletSecretSpans(text: string): StructuredSecretSpan[] {
  if (!/[xyzt]prv|6P|[5KL9c][1-9A-HJ-NP-Za-km-z]{50}/.test(text)) {
    return [];
  }
  const pattern =
    /(?<![1-9A-HJ-NP-Za-km-z])(?:[xyzt]prv[1-9A-HJ-NP-Za-km-z]{107}|6P[1-9A-HJ-NP-Za-km-z]{56}|[59][1-9A-HJ-NP-Za-km-z]{50}|[KLc][1-9A-HJ-NP-Za-km-z]{51})(?![1-9A-HJ-NP-Za-km-z])/g;
  const spans: StructuredSecretSpan[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const token = match[0];
    let material = false;
    if (token.length === 111) {
      // BIP32 extended private key: placeholder/thân lặp giữ nguyên.
      const body = token.slice(4);
      let periodic = false;
      for (let period = 1; period <= 8 && !periodic; period += 1) {
        periodic = [...body].every(
          (ch, i) => ch === body[i % period],
        );
      }
      material =
        !/example|placeholder|redacted/i.test(token) &&
        !/(.)\1{15,}/.test(body) &&
        !periodic;
    } else if (token.length === 58) {
      // BIP38: 0x0142 (non-EC) / 0x0143 (EC-multiplied) + 37 byte.
      const payload = base58CheckPayload(token);
      material =
        payload !== null &&
        payload.length === 39 &&
        payload[0] === 0x01 &&
        (payload[1] === 0x42 || payload[1] === 0x43);
    } else {
      // WIF: version 0x80 (mainnet) / 0xef (testnet) + 32 byte,
      // bản nén thêm byte 0x01 cuối payload.
      const payload = base58CheckPayload(token);
      material =
        payload !== null &&
        (payload[0] === 0x80 || payload[0] === 0xef) &&
        (payload.length === 33 ||
          (payload.length === 34 && payload[33] === 0x01));
    }
    if (!material) continue;
    spans.push({
      start: match.index,
      end: match.index + token.length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r70 s4: seed XRPL trần (họ chưa đóng sau mnemonic
 * Electrum/Monero legacy vòng 64/66 và WIF/BIP32 vòng 42) —
 * family seed secp256k1 (tiền tố 0x21 + entropy 16 byte, 29
 * ký tự bắt đầu s), seed Ed25519 (tiền tố 01 e1 4b + entropy
 * 16 byte, 31 ký tự bắt đầu sEd) mã hóa base58check theo
 * bảng chữ XRP Ledger riêng (cùng tập ký tự base58 nhưng thứ
 * tự khác Bitcoin nên scanner vòng 42 không giải được), và
 * secret numbers XLS-12 (8 khối 6 số ngăn gạch/khoảng trắng/
 * xuống dòng hoặc liền 48 số, 5 số đầu là giá trị 16-bit, số
 * cuối checksum (X*(2i+1)) mod 9 theo vị trí khối i từ 0, kể
 * cả mảng khối chuỗi/số) nằm dưới khóa lành tính/giữa văn
 * xuôi từng lọt nguyên vẹn; lộ seed là ký được mọi giao dịch
 * của tài khoản. Chặn theo đúng đặc tả từng dạng (bảng chữ
 * XRP + checksum SHA-256 kép + tiền tố phiên bản, checksum
 * từng khối secret numbers) nên địa chỉ r.../khóa công khai
 * a.../node n... cùng bảng chữ, sai checksum, sai tiền tố dù
 * checksum khớp, cắt cụt/dính ký tự, entropy toàn 0/một byte
 * lặp, secret numbers sai checksum/thiếu khối/khối vượt
 * 65535/khối lặp toàn bộ và nhắc tên định dạng giữ nguyên.
 * Residual: secret numbers XLS-25 (khối thông tin + nhân 13,
 * còn là đề xuất), tách field từng khối secret numbers
 * (block1..block8), seed hex 16 byte trần (mơ hồ), passphrase
 * XRPL tự do.
 */
const XRP_BASE58_ALPHABET =
  'rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz';

/** 8 khối secret numbers XLS-12 có đúng checksum từng khối. */
function xrplSecretNumberBlocksValid(
  blocks: readonly string[],
): boolean {
  if (blocks.length !== 8) return false;
  const values: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    if (!/^[0-9]{6}$/.test(blocks[i])) return false;
    const block = Number(blocks[i]);
    const value = Math.floor(block / 10);
    if (value > 65535) return false;
    if (block % 10 !== (value * (2 * i + 1)) % 9) return false;
    values.push(value);
  }
  // Khối lặp toàn bộ (000000, 000090...) là placeholder.
  return !values.every((value) => value === values[0]);
}

function xrplSeedSecretSpans(text: string): StructuredSecretSpan[] {
  if (text.length < 29) return [];
  const spans: StructuredSecretSpan[] = [];
  // Dạng base58check: s + 28 ký tự (secp256k1) hoặc sEd + 28
  // ký tự (Ed25519), ranh giới token chặt hai đầu.
  if (text.includes('s')) {
    const pattern =
      /(?<![1-9A-HJ-NP-Za-km-z])(?:sEd[1-9A-HJ-NP-Za-km-z]{28}|s[1-9A-HJ-NP-Za-km-z]{28})(?![1-9A-HJ-NP-Za-km-z])/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const payload = base58CheckPayload(match[0], XRP_BASE58_ALPHABET);
      if (payload === null) continue;
      const entropy =
        payload.length === 17 && payload[0] === 0x21
          ? payload.subarray(1)
          : payload.length === 19 &&
              payload[0] === 0x01 &&
              payload[1] === 0xe1 &&
              payload[2] === 0x4b
            ? payload.subarray(3)
            : null;
      if (entropy === null || entropy.length !== 16) continue;
      // Entropy một byte lặp (toàn 0...) là placeholder.
      if (entropy.every((byte) => byte === entropy[0])) continue;
      spans.push({
        start: match.index,
        end: match.index + match[0].length,
        replacement: 'null',
      });
    }
  }
  // Secret numbers XLS-12 dạng khối ngăn cách: cụm token 6 số
  // kề nhau chỉ ngăn một dấu gạch/khoảng trắng/xuống dòng,
  // cửa sổ 8 khối đúng checksum mới chặn.
  if (/[0-9]{6}/.test(text)) {
    const tokenPattern = /(?<![0-9])[0-9]{6}(?![0-9])/g;
    const tokens: Array<{ start: number; end: number; value: string }> = [];
    let tokenMatch: RegExpExecArray | null;
    while ((tokenMatch = tokenPattern.exec(text)) !== null) {
      tokens.push({
        start: tokenMatch.index,
        end: tokenMatch.index + tokenMatch[0].length,
        value: tokenMatch[0],
      });
    }
    let cluster: typeof tokens = [];
    const flushCluster = () => {
      for (let at = 0; at + 8 <= cluster.length; at += 1) {
        const window = cluster.slice(at, at + 8);
        if (
          xrplSecretNumberBlocksValid(window.map((token) => token.value))
        ) {
          spans.push({
            start: window[0].start,
            end: window[7].end,
            replacement: 'null',
          });
          at += 7;
        }
      }
      cluster = [];
    };
    for (const token of tokens) {
      if (cluster.length > 0) {
        const gap = text.slice(cluster[cluster.length - 1].end, token.start);
        if (!/^(?:[- \t]|\r\n|\r|\n)$/.test(gap)) flushCluster();
      }
      cluster.push(token);
    }
    flushCluster();
    // Dạng liền: dãy số dài chứa cửa sổ 48 số đúng checksum
    // theo bước khối 6 số (hai cụm liền nhau vẫn bắt từng cụm).
    const runPattern = /[0-9]{48,}/g;
    let runMatch: RegExpExecArray | null;
    while ((runMatch = runPattern.exec(text)) !== null) {
      const run = runMatch[0];
      for (let at = 0; at + 48 <= run.length; at += 6) {
        const blocks = Array.from({ length: 8 }, (_, i) =>
          run.slice(at + i * 6, at + i * 6 + 6),
        );
        if (xrplSecretNumberBlocksValid(blocks)) {
          spans.push({
            start: runMatch.index + at,
            end: runMatch.index + at + 48,
            replacement: 'null',
          });
          at += 42;
        }
      }
    }
  }
  return spans;
}

/**
 * Mảng khối secret numbers XLS-12 (mảng chuỗi 6 số hoặc số
 * nguyên từng khối) dưới khóa lành tính; phần tử ngoài cửa sổ
 * 8 khối hợp lệ giữ nguyên như mảng từ mnemonic vòng 57.
 */
function xrplSecretNumberArrayWindows(
  value: readonly unknown[],
): Array<[number, number]> {
  if (value.length < 8) return [];
  const blocks = value.map((item) => {
    if (typeof item === 'string' && /^[0-9]{6}$/.test(item.trim())) {
      return item.trim();
    }
    if (
      typeof item === 'number' &&
      Number.isInteger(item) &&
      item >= 0 &&
      item <= 655359
    ) {
      return String(item).padStart(6, '0');
    }
    return null;
  });
  const windows: Array<[number, number]> = [];
  for (let at = 0; at + 8 <= blocks.length; at += 1) {
    const window = blocks.slice(at, at + 8);
    if (
      window.every((block) => block !== null) &&
      xrplSecretNumberBlocksValid(window as string[])
    ) {
      windows.push([at, at + 8]);
      at += 7;
    }
  }
  return windows;
}

/**
 * mrqc r71 s4: khóa bí mật Tezos trần (họ chưa đóng sau
 * WIF/BIP32 vòng 42 và seed XRPL vòng 70) — seed Ed25519
 * edsk 54 ký tự (tiền tố 13 15 58 7 + seed 32 byte), dạng mở
 * rộng edsk 98 ký tự (tiền tố 43 246 78 7 + seed‖khóa công
 * khai 64 byte), spsk/p2sk/BLsk 54 ký tự (secp256k1/P-256/
 * BLS12-381, tiền tố 4 byte + bí mật 32 byte) và dạng mã hóa
 * edesk/spesk/p2esk 88 ký tự (tiền tố 5 byte + payload mã
 * hóa 56 byte), tất cả base58check bảng chữ Bitcoin, kể cả
 * dạng xuất octez unencrypted:/encrypted:, nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn; lộ khóa là ký
 * được mọi giao dịch của tài khoản tương ứng. Chặn theo đúng
 * đặc tả từng dạng (tiền tố byte + đúng độ dài payload +
 * checksum SHA-256 kép) nên khóa công khai edpk/sppk/p2pk/
 * BLpk, địa chỉ tz1/tz2/tz3, chữ ký edsig cùng bảng chữ, sai
 * checksum, sai tiền tố byte dù checksum khớp và vẫn bắt đầu
 * edsk, cắt cụt/dính ký tự, vật liệu toàn 0/một byte lặp và
 * nhắc tên định dạng giữ nguyên.
 *
 * mrqc r72 s4: đóng residual vòng 71 — khóa BLS12-381 mã hóa
 * BLesk 88 ký tự (tiền tố 2 5 30 53 25 + payload mã hóa 56
 * byte) và khóa chi tiêu Sapling sask 241 ký tự (tiền tố
 * 11 237 20 92 + vật liệu 169 byte), cùng cổng tiền tố byte +
 * độ dài + checksum như trên nên địa chỉ zet1/tz4, BLpk,
 * BLsig, sai checksum/sai tiền tố byte dù checksum khớp và
 * vẫn bắt đầu BLesk/sask, cắt cụt/dính ký tự và placeholder
 * giữ nguyên.
 *
 * mrqc r73 s4: đóng residual vòng 71-72 — khóa chi tiêu
 * Sapling mã hóa _sask (cùng tiền tố byte 11 237 20 92 như
 * sask nhưng vật liệu mã hóa 193 byte nên token 274 ký tự
 * bắt đầu MMXj, không bắt đầu sask), khóa ML-DSA-44 mdsk
 * 5298 ký tự (tiền tố 9 57 116 57 + vật liệu 3872 byte) và
 * dạng mã hóa mdesk 5332 ký tự (tiền tố 5 49 133 39 172 +
 * vật liệu 3896 byte), scalar secp256k1 mã hóa seesk 93 ký
 * tự (tiền tố 1 131 36 86 248 + vật liệu 60 byte) cùng
 * scalar trần tương ứng SSp 53 ký tự (tiền tố 38 248 136 +
 * scalar 32 byte), cùng cổng tiền tố byte + độ dài +
 * checksum như trên nên khóa công khai mdpk, địa chỉ
 * tz5/zet1, chữ ký mdsig, phần tử GSp, sai checksum/sai tiền
 * tố byte dù checksum khớp và vẫn giữ hình chữ, cắt cụt/dính
 * ký tự và placeholder giữ nguyên. Residual: SLsk/SLesk
 * SLH-DSA (tz6), passphrase tự do.
 *
 * mrqc r74 s4: đóng residual vòng 73 — khóa bí mật
 * SLH-DSA-SHA2-128s (FIPS 205) SLsk 98 ký tự (vật liệu 64
 * byte) và dạng mã hóa SLesk 132 ký tự (vật liệu mã hóa 88
 * byte = 64 + 24 như mọi dạng esk Tezos). Tài liệu Octez
 * công bố tiền tố chữ SLpk/SLsk/SLesk/tz6 + kích thước khóa
 * 32/64 byte nhưng không công bố byte tiền tố, nên hai dạng
 * này cổng theo tiền tố chữ + đúng độ dài token/payload +
 * checksum SHA-256 kép + vật liệu không placeholder thay vì
 * byte tiền tố; khóa công khai SLpk, địa chỉ tz6, sai
 * checksum, cắt cụt/dính ký tự và placeholder giữ nguyên.
 *
 * mrqc r75 s4: đóng residual vòng 74 — khóa bí mật
 * BLS48-581 B8sk (scalar 518-bit, vật liệu 65 byte) và dạng
 * mã hóa B8esk (vật liệu mã hóa 89 byte = 65 + 24 như mọi
 * dạng esk Tezos). Tài liệu Octez công bố tiền tố chữ
 * B8pk/B8sk/B8esk/tz7 + kích thước khóa công khai 73/bí mật
 * 65 byte nhưng không công bố byte tiền tố, nên hai dạng
 * này cổng theo tiền tố chữ + độ dài payload (tiền tố 4/5
 * byte theo quy ước Tezos) + checksum SHA-256 kép + vật
 * liệu không placeholder thay vì byte tiền tố; vì byte tiền
 * tố chưa công bố, cả hai độ dài token khả thi theo payload
 * (B8sk 99/100, B8esk 133/134) đều fail-closed. Khóa công
 * khai B8pk, địa chỉ tz7, sai checksum, cắt cụt/dính ký tự
 * và placeholder giữ nguyên. Residual: passphrase tự do.
 */
const TEZOS_SECRET_FORMS: ReadonlyArray<{
  textPrefix: string;
  // null khi đặc tả công khai không công bố byte tiền tố
  // (SLsk/SLesk vòng 74, B8sk/B8esk vòng 75): cổng theo
  // tiền tố chữ + độ dài +
  // checksum, prefixLength là độ dài byte tiền tố theo quy
  // ước Tezos (4 cho tiền tố chữ 4 ký tự, 5 cho 5 ký tự).
  prefix: readonly number[] | null;
  prefixLength?: number;
  materialLength: number;
  tokenLength: number;
}> = [
  {
    textPrefix: 'edsk',
    prefix: [13, 15, 58, 7],
    materialLength: 32,
    tokenLength: 54,
  },
  {
    textPrefix: 'edsk',
    prefix: [43, 246, 78, 7],
    materialLength: 64,
    tokenLength: 98,
  },
  {
    textPrefix: 'spsk',
    prefix: [17, 162, 224, 201],
    materialLength: 32,
    tokenLength: 54,
  },
  {
    textPrefix: 'p2sk',
    prefix: [16, 81, 238, 189],
    materialLength: 32,
    tokenLength: 54,
  },
  {
    textPrefix: 'BLsk',
    prefix: [3, 150, 192, 40],
    materialLength: 32,
    tokenLength: 54,
  },
  {
    textPrefix: 'edesk',
    prefix: [7, 90, 60, 179, 41],
    materialLength: 56,
    tokenLength: 88,
  },
  {
    textPrefix: 'spesk',
    prefix: [9, 237, 241, 174, 150],
    materialLength: 56,
    tokenLength: 88,
  },
  {
    textPrefix: 'p2esk',
    prefix: [9, 48, 57, 115, 171],
    materialLength: 56,
    tokenLength: 88,
  },
  {
    textPrefix: 'BLesk',
    prefix: [2, 5, 30, 53, 25],
    materialLength: 56,
    tokenLength: 88,
  },
  {
    textPrefix: 'sask',
    prefix: [11, 237, 20, 92],
    materialLength: 169,
    tokenLength: 241,
  },
  {
    // _sask: token thật bắt đầu MMXj (xem chú thích trên).
    textPrefix: 'MMXj',
    prefix: [11, 237, 20, 92],
    materialLength: 193,
    tokenLength: 274,
  },
  {
    textPrefix: 'mdsk',
    prefix: [9, 57, 116, 57],
    materialLength: 3872,
    tokenLength: 5298,
  },
  {
    textPrefix: 'mdesk',
    prefix: [5, 49, 133, 39, 172],
    materialLength: 3896,
    tokenLength: 5332,
  },
  {
    textPrefix: 'seesk',
    prefix: [1, 131, 36, 86, 248],
    materialLength: 60,
    tokenLength: 93,
  },
  {
    textPrefix: 'SSp',
    prefix: [38, 248, 136],
    materialLength: 32,
    tokenLength: 53,
  },
  {
    textPrefix: 'SLsk',
    prefix: null,
    prefixLength: 4,
    materialLength: 64,
    tokenLength: 98,
  },
  {
    textPrefix: 'SLesk',
    prefix: null,
    prefixLength: 5,
    materialLength: 88,
    tokenLength: 132,
  },
  {
    // B8sk/B8esk: byte tiền tố chưa công bố nên cả hai độ
    // dài token khả thi theo payload đều fail-closed.
    textPrefix: 'B8sk',
    prefix: null,
    prefixLength: 4,
    materialLength: 65,
    tokenLength: 99,
  },
  {
    textPrefix: 'B8sk',
    prefix: null,
    prefixLength: 4,
    materialLength: 65,
    tokenLength: 100,
  },
  {
    textPrefix: 'B8esk',
    prefix: null,
    prefixLength: 5,
    materialLength: 89,
    tokenLength: 133,
  },
  {
    textPrefix: 'B8esk',
    prefix: null,
    prefixLength: 5,
    materialLength: 89,
    tokenLength: 134,
  },
];

function tezosSecretSpans(text: string): StructuredSecretSpan[] {
  if (text.length < 53) return [];
  if (
    !/edsk|spsk|p2sk|BLsk|edesk|spesk|p2esk|BLesk|sask|MMXj|mdsk|mdesk|seesk|SSp|SLsk|SLesk|B8sk|B8esk/.test(
      text,
    )
  ) {
    return [];
  }
  const spans: StructuredSecretSpan[] = [];
  // Dạng dài xét trước dạng ngắn cùng tiền tố chữ (edsk 98
  // trước edsk 54); ranh giới token chặt hai đầu nên cắt cụt/
  // dính thêm ký tự base58 không khớp cửa sổ con.
  const pattern =
    /(?<![1-9A-HJ-NP-Za-km-z])(?:mdesk[1-9A-HJ-NP-Za-km-z]{5327}|mdsk[1-9A-HJ-NP-Za-km-z]{5294}|MMXj[1-9A-HJ-NP-Za-km-z]{270}|sask[1-9A-HJ-NP-Za-km-z]{237}|B8esk[1-9A-HJ-NP-Za-km-z]{129}|B8esk[1-9A-HJ-NP-Za-km-z]{128}|SLesk[1-9A-HJ-NP-Za-km-z]{127}|B8sk[1-9A-HJ-NP-Za-km-z]{96}|B8sk[1-9A-HJ-NP-Za-km-z]{95}|SLsk[1-9A-HJ-NP-Za-km-z]{94}|(?:edesk|spesk|p2esk|BLesk)[1-9A-HJ-NP-Za-km-z]{83}|edsk[1-9A-HJ-NP-Za-km-z]{94}|seesk[1-9A-HJ-NP-Za-km-z]{88}|(?:edsk|spsk|p2sk|BLsk|SSp)[1-9A-HJ-NP-Za-km-z]{50})(?![1-9A-HJ-NP-Za-km-z])/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const token = match[0];
    const form = TEZOS_SECRET_FORMS.find(
      (candidate) =>
        candidate.tokenLength === token.length &&
        token.startsWith(candidate.textPrefix),
    );
    if (form === undefined) continue;
    const payload = base58CheckPayload(token);
    if (payload === null) continue;
    const prefixLength = form.prefix?.length ?? form.prefixLength ?? 0;
    if (payload.length !== prefixLength + form.materialLength) continue;
    if (
      form.prefix !== null &&
      !form.prefix.every((byte, i) => payload[i] === byte)
    ) {
      continue;
    }
    const material = payload.subarray(prefixLength);
    // Vật liệu một byte lặp (toàn 0...) là placeholder.
    if (material.every((byte) => byte === material[0])) continue;
    spans.push({
      start: match.index,
      end: match.index + token.length,
      replacement: 'null',
    });
  }
  return spans;
}

/**
 * mrqc r43 s4: container khóa riêng/bí mật mã hóa không armor
 * PEM trần — PuTTY PPK (PuTTY-User-Key-File-2/3 + Private-Lines,
 * kể cả mảnh Private-Lines đứng riêng), Ansible Vault
 * ($ANSIBLE_VAULT;1.x;AES256 + thân hex), age encrypted file
 * (BEGIN AGE ENCRYPTED FILE, kể cả cắt cụt thiếu END),
 * minisign/signify encrypted secret key, blob OpenSSH private
 * key base64/hex trần mất armor (magic openssh-key-v1) và DER
 * khóa riêng base64/hex trần mất armor (PKCS#8/Encrypted
 * PKCS#8/SEC1/PKCS#1) nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential và armor
 * PEM/PGP vòng 34/35 không khớp các định dạng không dùng armor
 * PEM này. Chặn theo header/magic + cấu trúc thân từng họ:
 * DER phải parse ASN.1 đúng hình khóa riêng và OID thuật toán
 * khóa riêng/mã hóa khóa, OpenSSH phải đúng magic + cipher/kdf
 * đã biết + bố cục string, nên DER chứng chỉ/SPKI/RSA public,
 * khóa công khai minisign/OpenSSH, nhắc tên định dạng, header
 * trần/thân placeholder x lặp/chu kỳ ngắn và PPK chỉ có
 * Public-Lines giữ nguyên. Residual: mnemonic BIP39 trần,
 * khóa hex trần mơ hồ (ETH/Monero), WireGuard/nsec trần
 * (keystore/vault blob đóng ở vòng 44 dưới đây).
 */
const CONTAINER_NL = String.raw`(?:\r\n|\r|\n|\\r\\n|\\n|\\r)`;

function containerBodyPlaceholder(body: string): boolean {
  if (/example|placeholder|redacted/i.test(body)) return true;
  if (/x{16,}/i.test(body)) return true;
  for (let period = 1; period <= 8; period += 1) {
    if ([...body].every((ch, i) => ch === body[i % period])) return true;
  }
  return false;
}

/**
 * Đọc tối đa maxLines dòng thân sau pos (mỗi dòng cách nhau một
 * ngắt dòng thật hoặc escape \n trong JSON thô, cho phép thụt
 * lề YAML block scalar). Trả vị trí cuối dòng thân cuối + các
 * dòng đã đọc; dừng ở dòng đầu không khớp hình thân.
 */
function containerBodyLines(
  text: string,
  pos: number,
  lineSource: string,
  maxLines: number,
): { end: number; lines: string[] } {
  const linePattern = new RegExp(
    `^${CONTAINER_NL}[ \\t]*(${lineSource})`,
  );
  const lines: string[] = [];
  let end = pos;
  while (lines.length < maxLines) {
    const match = linePattern.exec(text.slice(end, end + 512));
    if (match === null) break;
    lines.push(match[1]);
    end += match[0].length;
  }
  return { end, lines };
}

function decodeBase64Token(token: string): Uint8Array | null {
  if (token.length % 4 === 1) return null;
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(token)) return null;
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(
      normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='),
    );
    return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  } catch {
    return null;
  }
}

function decodeHexToken(token: string): Uint8Array | null {
  if (token.length % 2 !== 0) return null;
  const bytes = new Uint8Array(token.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(token.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/** Blob OpenSSH private key: magic + cipher/kdf + string bố cục. */
function isOpenSshPrivateBlob(bytes: Uint8Array): boolean {
  const magic = 'openssh-key-v1\0';
  if (bytes.length < 128) return false;
  for (let i = 0; i < magic.length; i += 1) {
    if (bytes[i] !== magic.charCodeAt(i)) return false;
  }
  let offset = magic.length;
  const readString = (): Uint8Array | null => {
    if (offset + 4 > bytes.length) return null;
    const length =
      bytes[offset] * 2 ** 24 + bytes[offset + 1] * 2 ** 16 +
      bytes[offset + 2] * 256 + bytes[offset + 3];
    offset += 4;
    if (length > bytes.length - offset) return null;
    const value = bytes.subarray(offset, offset + length);
    offset += length;
    return value;
  };
  const readText = (): string | null => {
    const value = readString();
    return value === null
      ? null
      : [...value].map((byte) => String.fromCharCode(byte)).join('');
  };
  const cipher = readText();
  const kdf = readText();
  if (cipher === null || kdf === null) return false;
  const ciphers = new Set([
    'none', '3des-cbc', 'aes128-cbc', 'aes192-cbc', 'aes256-cbc',
    'aes128-ctr', 'aes192-ctr', 'aes256-ctr',
    'aes128-gcm@openssh.com', 'aes256-gcm@openssh.com',
    'chacha20-poly1305@openssh.com',
  ]);
  if (!ciphers.has(cipher) || (kdf !== 'none' && kdf !== 'bcrypt')) {
    return false;
  }
  if (readString() === null) return false;
  if (offset + 4 > bytes.length) return false;
  const nkeys =
    bytes[offset] * 2 ** 24 + bytes[offset + 1] * 2 ** 16 +
    bytes[offset + 2] * 256 + bytes[offset + 3];
  offset += 4;
  if (nkeys < 1 || nkeys > 32) return false;
  for (let i = 0; i < nkeys; i += 1) {
    if (readString() === null) return false;
  }
  const privateSection = readString();
  return (
    privateSection !== null &&
    privateSection.length >= 32 &&
    offset === bytes.length
  );
}

interface DerNode {
  tag: number;
  contentStart: number;
  contentEnd: number;
  end: number;
}

function readDerNode(
  bytes: Uint8Array,
  offset: number,
  limit: number,
): DerNode | null {
  if (offset + 2 > limit) return null;
  const tag = bytes[offset];
  if ((tag & 0x1f) === 0x1f) return null;
  const lengthByte = bytes[offset + 1];
  let length: number;
  let contentStart: number;
  if (lengthByte < 0x80) {
    length = lengthByte;
    contentStart = offset + 2;
  } else {
    const lengthBytes = lengthByte & 0x7f;
    if (lengthBytes === 0 || lengthBytes > 4) return null;
    if (offset + 2 + lengthBytes > limit) return null;
    length = 0;
    for (let i = 0; i < lengthBytes; i += 1) {
      length = length * 256 + bytes[offset + 2 + i];
    }
    contentStart = offset + 2 + lengthBytes;
  }
  const end = contentStart + length;
  if (end > limit) return null;
  return { tag, contentStart, contentEnd: end, end };
}

function derChildren(bytes: Uint8Array, node: DerNode): DerNode[] | null {
  const children: DerNode[] = [];
  let offset = node.contentStart;
  while (offset < node.contentEnd) {
    const child = readDerNode(bytes, offset, node.contentEnd);
    if (child === null) return null;
    children.push(child);
    offset = child.end;
  }
  return children.length > 0 ? children : null;
}

function derOid(bytes: Uint8Array, node: DerNode): string | null {
  if (node.tag !== 0x06 || node.contentStart >= node.contentEnd) return null;
  const first = bytes[node.contentStart];
  const arcs = [Math.floor(first / 40), first % 40];
  let value = 0;
  let pending = false;
  for (let i = node.contentStart + 1; i < node.contentEnd; i += 1) {
    value = value * 128 + (bytes[i] & 0x7f);
    pending = (bytes[i] & 0x80) !== 0;
    if (!pending) {
      arcs.push(value);
      value = 0;
    }
  }
  return pending ? null : arcs.join('.');
}

const DER_PRIVATE_KEY_OIDS = new Set([
  '1.2.840.113549.1.1.1', // rsaEncryption
  '1.2.840.113549.1.1.10', // RSASSA-PSS
  '1.2.840.10045.2.1', // id-ecPublicKey
  '1.2.840.10040.4.1', // DSA
  '1.2.840.113549.1.3.1', // DH
  '1.3.101.110', '1.3.101.111', // X25519/X448
  '1.3.101.112', '1.3.101.113', // Ed25519/Ed448
]);
const DER_ENCRYPTED_KEY_OIDS = new Set([
  '1.2.840.113549.1.5.1', '1.2.840.113549.1.5.3',
  '1.2.840.113549.1.5.4', '1.2.840.113549.1.5.6',
  '1.2.840.113549.1.5.10', '1.2.840.113549.1.5.11',
  '1.2.840.113549.1.5.13', // PBES2
]);

/** DER khóa riêng: PKCS#8/Encrypted PKCS#8/SEC1/PKCS#1. */
function isDerPrivateKey(bytes: Uint8Array): boolean {
  if (bytes.length < 40) return false;
  const top = readDerNode(bytes, 0, bytes.length);
  if (top === null || top.tag !== 0x30 || top.end !== bytes.length) {
    return false;
  }
  const kids = derChildren(bytes, top);
  if (kids === null || kids.length < 2) return false;
  const contentLength = (node: DerNode) => node.contentEnd - node.contentStart;
  const isVersion = (node: DerNode, version: number) =>
    node.tag === 0x02 &&
    contentLength(node) === 1 &&
    bytes[node.contentStart] === version;
  const oidOf = (node: DerNode): string | null => {
    if (node.tag !== 0x30) return null;
    const algKids = derChildren(bytes, node);
    return algKids === null ? null : derOid(bytes, algKids[0]);
  };

  // Encrypted PKCS#8: SEQUENCE{ SEQUENCE{OID mã hóa khóa},
  // OCTET STRING } — SPKI công khai dùng BIT STRING nên không khớp.
  if (kids.length === 2 && kids[1].tag === 0x04) {
    const oid = oidOf(kids[0]);
    if (
      oid !== null &&
      DER_ENCRYPTED_KEY_OIDS.has(oid) &&
      contentLength(kids[1]) >= 32
    ) {
      return true;
    }
  }
  // PKCS#8: INTEGER 0 + SEQUENCE{OID thuật toán khóa riêng} +
  // OCTET STRING vật liệu, thuộc tính [0]/[1] tùy chọn.
  if (
    kids.length >= 3 &&
    isVersion(kids[0], 0) &&
    kids[2].tag === 0x04 &&
    contentLength(kids[2]) >= 16 &&
    kids.slice(3).every((kid) => kid.tag === 0xa0 || kid.tag === 0xa1)
  ) {
    const oid = oidOf(kids[1]);
    if (oid !== null && DER_PRIVATE_KEY_OIDS.has(oid)) return true;
  }
  // SEC1 ECPrivateKey: INTEGER 1 + OCTET STRING scalar 24-66
  // byte + [0] curve/[1] public key ít nhất một thẻ ngữ cảnh.
  if (
    kids.length >= 3 &&
    isVersion(kids[0], 1) &&
    kids[1].tag === 0x04 &&
    contentLength(kids[1]) >= 24 &&
    contentLength(kids[1]) <= 66 &&
    kids.slice(2).every((kid) => kid.tag === 0xa0 || kid.tag === 0xa1)
  ) {
    return true;
  }
  // PKCS#1 RSAPrivateKey: version + ít nhất 8 INTEGER thành
  // phần, modulus lớn — RSA public chỉ có 2 INTEGER nên không khớp.
  if (
    kids.length >= 9 &&
    (isVersion(kids[0], 0) || isVersion(kids[0], 1)) &&
    kids.slice(1, 9).every((kid) => kid.tag === 0x02) &&
    contentLength(kids[1]) >= 64
  ) {
    return true;
  }
  return false;
}

/**
 * mrqc r44 s4: keystore/vault blob trần (residual vòng 43) —
 * PKCS#12/PFX DER, Java KeyStore JKS/JCEKS, KeePass KDBX,
 * Kerberos keytab, DPAPI blob (base64/hex một token hoặc
 * xuống dòng kiểu thân PEM mất armor) và Bitwarden
 * CipherString dạng văn bản nằm dưới khóa lành tính/giữa văn
 * xuôi từng lọt nguyên vẹn vì không kèm tên credential và
 * không dùng armor PEM. Chặn theo magic + cấu trúc thân từng
 * họ: PKCS#12 phải đúng version 3 + ContentInfo data +
 * AuthenticatedSafe parse được thành các ContentInfo PKCS#7,
 * JKS/JCEKS phải có entry khóa riêng/bí mật mà vật liệu vừa
 * khung (truststore chỉ chứng chỉ công khai giữ nguyên),
 * KDBX đúng hai signature + version 2-4, keytab parse đúng
 * principal/enctype đã biết/khóa vừa khung entry, DPAPI đúng
 * version + provider GUID + mô tả UTF-16 vừa khung, Bitwarden
 * đúng type 1/2/5/6 + kích thước iv/ct/mac sau giải mã.
 * Nhắc tên định dạng, magic/version/enctype sai, thân cắt cụt
 * trước vật liệu và placeholder x lặp giữ nguyên. Residual:
 * mnemonic BIP39 trần, khóa hex trần mơ hồ (ETH/Monero),
 * WireGuard/nsec trần, KDB 1.x, BKS/UBER, OpenSSL Salted__/
 * Chrome v10 blob trần, Bitwarden type 0/3/4 một khối mơ hồ.
 */
const blobU16be = (bytes: Uint8Array, offset: number): number =>
  bytes[offset] * 256 + bytes[offset + 1];
const blobU32be = (bytes: Uint8Array, offset: number): number =>
  bytes[offset] * 2 ** 24 + bytes[offset + 1] * 2 ** 16 +
  bytes[offset + 2] * 256 + bytes[offset + 3];
const blobU32le = (bytes: Uint8Array, offset: number): number =>
  bytes[offset] + bytes[offset + 1] * 256 +
  bytes[offset + 2] * 2 ** 16 + bytes[offset + 3] * 2 ** 24;

/** PKCS#12 PFX: version 3 + authSafe ContentInfo data + MAC tùy chọn. */
function isPkcs12Blob(bytes: Uint8Array): boolean {
  if (bytes.length < 80) return false;
  const top = readDerNode(bytes, 0, bytes.length);
  if (top === null || top.tag !== 0x30 || top.end !== bytes.length) {
    return false;
  }
  const kids = derChildren(bytes, top);
  if (kids === null || kids.length < 2 || kids.length > 3) return false;
  if (
    kids[0].tag !== 0x02 ||
    kids[0].contentEnd - kids[0].contentStart !== 1 ||
    bytes[kids[0].contentStart] !== 3 ||
    kids[1].tag !== 0x30 ||
    (kids.length === 3 && kids[2].tag !== 0x30)
  ) {
    return false;
  }
  const authSafeKids = derChildren(bytes, kids[1]);
  if (
    authSafeKids === null ||
    authSafeKids.length !== 2 ||
    derOid(bytes, authSafeKids[0]) !== '1.2.840.113549.1.7.1' ||
    authSafeKids[1].tag !== 0xa0
  ) {
    return false;
  }
  // [0] EXPLICIT OCTET STRING chứa DER AuthenticatedSafe.
  const octetNode = readDerNode(
    bytes,
    authSafeKids[1].contentStart,
    authSafeKids[1].contentEnd,
  );
  if (
    octetNode === null ||
    octetNode.tag !== 0x04 ||
    octetNode.end !== authSafeKids[1].contentEnd ||
    octetNode.contentEnd - octetNode.contentStart < 32
  ) {
    return false;
  }
  const safeTop = readDerNode(
    bytes,
    octetNode.contentStart,
    octetNode.contentEnd,
  );
  if (
    safeTop === null ||
    safeTop.tag !== 0x30 ||
    safeTop.end !== octetNode.contentEnd
  ) {
    return false;
  }
  const safeKids = derChildren(bytes, safeTop);
  return (
    safeKids !== null &&
    safeKids.every((kid) => {
      if (kid.tag !== 0x30) return false;
      const contentInfo = derChildren(bytes, kid);
      const oid = contentInfo === null
        ? null
        : derOid(bytes, contentInfo[0]);
      return oid !== null && oid.startsWith('1.2.840.113549.1.7.');
    })
  );
}

/**
 * JKS/JCEKS: magic + version 2 + entry; chỉ chặn khi có entry
 * khóa riêng (tag 1) hoặc bí mật JCEKS (tag 3) mà vật liệu
 * vừa khung — truststore chỉ chứng chỉ (tag 2) là công khai.
 */
function isJavaKeyStoreBlob(bytes: Uint8Array): boolean {
  if (bytes.length < 64) return false;
  const isJks =
    bytes[0] === 0xfe && bytes[1] === 0xed &&
    bytes[2] === 0xfe && bytes[3] === 0xed;
  const isJceks =
    bytes[0] === 0xce && bytes[1] === 0xce &&
    bytes[2] === 0xce && bytes[3] === 0xce;
  if (!isJks && !isJceks) return false;
  if (blobU32be(bytes, 4) !== 2) return false;
  const count = blobU32be(bytes, 8);
  if (count < 1 || count > 1024) return false;
  let offset = 12;
  let found = false;
  const readUtf = (): boolean => {
    if (offset + 2 > bytes.length) return false;
    const length = blobU16be(bytes, offset);
    offset += 2;
    if (length > 512 || offset + length > bytes.length) return false;
    offset += length;
    return true;
  };
  const readBlob = (minLength: number): boolean => {
    if (offset + 4 > bytes.length) return false;
    const length = blobU32be(bytes, offset);
    offset += 4;
    if (length < minLength || offset + length > bytes.length) return false;
    offset += length;
    return true;
  };
  for (let i = 0; i < count; i += 1) {
    if (offset + 4 > bytes.length) return found;
    const tag = blobU32be(bytes, offset);
    offset += 4;
    if (tag !== 1 && tag !== 2 && !(isJceks && tag === 3)) return found;
    // alias + timestamp 8 byte.
    if (!readUtf() || offset + 8 > bytes.length) return found;
    offset += 8;
    if (tag === 2) {
      // Chứng chỉ công khai: loại + thân, không phải bí mật.
      if (!readUtf() || !readBlob(1)) return found;
      continue;
    }
    // Vật liệu khóa riêng/bí mật đã mã hóa vừa khung là đủ chặn,
    // kể cả chuỗi chứng chỉ/digest phía sau bị cắt cụt.
    if (!readBlob(16)) return found;
    found = true;
    if (tag === 3) continue;
    if (offset + 4 > bytes.length) return found;
    const chain = blobU32be(bytes, offset);
    offset += 4;
    if (chain > 64) return found;
    for (let j = 0; j < chain; j += 1) {
      if (!readUtf() || !readBlob(1)) return found;
    }
  }
  return found;
}

/** KeePass KDBX: hai signature + version 2-4 + thân header/dữ liệu. */
function isKeePassBlob(bytes: Uint8Array): boolean {
  if (bytes.length < 64) return false;
  if (blobU32le(bytes, 0) !== 0x9aa2d903) return false;
  const sig2 = blobU32le(bytes, 4);
  if (sig2 !== 0xb54bfb66 && sig2 !== 0xb54bfb67) return false;
  const version = blobU32le(bytes, 8);
  const major = Math.floor(version / 65536);
  const minor = version % 65536;
  return major >= 2 && major <= 4 && minor <= 16;
}

const KEYTAB_ENCTYPES = new Set([
  1, 2, 3, 4, 5, 16, 17, 18, 19, 20, 23, 24, 25, 26,
]);

/** Kerberos keytab v1/v2: entry parse đúng principal/enctype/khóa. */
function isKeytabBlob(bytes: Uint8Array): boolean {
  if (bytes.length < 40 || bytes[0] !== 0x05) return false;
  const version = bytes[1];
  if (version !== 1 && version !== 2) return false;
  let offset = 2;
  let found = false;
  for (let entry = 0; entry < 64 && offset + 4 <= bytes.length; entry += 1) {
    const size = blobU32be(bytes, offset);
    const signedSize = size >= 2 ** 31 ? size - 2 ** 32 : size;
    const entryLength = Math.abs(signedSize);
    if (entryLength < 16 || offset + 4 + entryLength > bytes.length) {
      return found;
    }
    const entryEnd = offset + 4 + entryLength;
    offset += 4;
    if (signedSize < 0) {
      // Entry đã xóa: bỏ qua, không xét vật liệu.
      offset = entryEnd;
      continue;
    }
    let cursor = offset;
    const readCounted = (): boolean => {
      if (cursor + 2 > entryEnd) return false;
      const length = blobU16be(bytes, cursor);
      cursor += 2;
      if (length < 1 || length > 255 || cursor + length > entryEnd) {
        return false;
      }
      for (let i = cursor; i < cursor + length; i += 1) {
        if (bytes[i] < 33 || bytes[i] > 126) return false;
      }
      cursor += length;
      return true;
    };
    let ok = cursor + 2 <= entryEnd;
    const components = ok ? blobU16be(bytes, cursor) : 0;
    cursor += 2;
    ok = ok && components >= 1 && components <= 8;
    // v2: realm riêng trước các thành phần + name_type; v1:
    // thành phần đầu là realm và không có name_type.
    if (ok && version === 2) ok = readCounted();
    for (let i = 0; ok && i < components; i += 1) ok = readCounted();
    if (ok && version === 2) {
      ok = cursor + 4 <= entryEnd && blobU32be(bytes, cursor) <= 32;
      cursor += 4;
    }
    // timestamp 4 + kvno 1 + enctype 2 + độ dài khóa 2.
    ok = ok && cursor + 9 <= entryEnd;
    if (ok) {
      const enctype = blobU16be(bytes, cursor + 5);
      const keyLength = blobU16be(bytes, cursor + 7);
      cursor += 9;
      ok =
        KEYTAB_ENCTYPES.has(enctype) &&
        keyLength >= 8 &&
        keyLength <= 512 &&
        cursor + keyLength <= entryEnd;
      if (ok) {
        cursor += keyLength;
        // Sau khóa chỉ còn kvno 4 byte tùy chọn.
        ok = entryEnd - cursor === 0 || entryEnd - cursor === 4;
      }
    }
    if (!ok) return found;
    found = true;
    offset = entryEnd;
  }
  return found;
}

const DPAPI_PROVIDER_GUID = [
  0xd0, 0x8c, 0x9d, 0xdf, 0x01, 0x15, 0xd1, 0x11,
  0x8c, 0x7a, 0x00, 0xc0, 0x4f, 0xc2, 0x97, 0xeb,
];

/** DPAPI blob: version 1 + provider GUID + mô tả UTF-16 vừa khung. */
function isDpapiBlob(bytes: Uint8Array): boolean {
  if (bytes.length < 96) return false;
  if (blobU32le(bytes, 0) !== 1) return false;
  for (let i = 0; i < DPAPI_PROVIDER_GUID.length; i += 1) {
    if (bytes[4 + i] !== DPAPI_PROVIDER_GUID[i]) return false;
  }
  const masterKeyVersion = blobU32le(bytes, 20);
  if (masterKeyVersion < 1 || masterKeyVersion > 4) return false;
  // GUID master key không toàn 0.
  if (bytes.subarray(24, 40).every((byte) => byte === 0)) return false;
  const descriptionLength = blobU32le(bytes, 44);
  if (
    descriptionLength % 2 !== 0 ||
    descriptionLength > 1024 ||
    48 + descriptionLength + 48 > bytes.length
  ) {
    return false;
  }
  // Mô tả UTF-16LE in được (hoặc rỗng).
  for (let i = 48; i < 48 + descriptionLength; i += 2) {
    const code = bytes[i] + bytes[i + 1] * 256;
    if ((code < 32 && code !== 9 && code !== 10 && code !== 13) ||
        code === 0xfffd) return false;
  }
  return true;
}

function isKeystoreVaultBlob(bytes: Uint8Array): boolean {
  return (
    isPkcs12Blob(bytes) ||
    isJavaKeyStoreBlob(bytes) ||
    isKeePassBlob(bytes) ||
    isKeytabBlob(bytes) ||
    isDpapiBlob(bytes)
  );
}

/**
 * mrqc r45 s4: blob mã hóa đối xứng trần có magic (residual
 * vòng 44) — OpenSSL/CryptoJS Salted__ (magic 8 byte + salt 8
 * byte + thân mã hóa khối bội 16) và Chromium os_crypt
 * v10/v11/v20 (tiền tố 3 byte + nonce 12 byte + thân AES-GCM
 * kèm tag 16 byte, plaintext ít nhất 8 byte) dạng
 * base64/base64url/hex (kể cả literal X'...' kiểu dump
 * SQLite) hoặc base64 xuống dòng, nằm dưới khóa lành tính/
 * giữa văn xuôi từng lọt nguyên vẹn vì không kèm tên
 * credential và không dùng armor PEM. Chặn theo magic + cấu
 * trúc thân: đuôi mã hóa không toàn 0, không toàn ký tự in
 * được (base64 của văn bản lành tính mở đầu v10/Salted__),
 * không chu kỳ ngắn kiểu placeholder x lặp; salt toàn 0,
 * magic/phiên bản sai, thân cắt cụt/lệch khối 16 giữ nguyên.
 * Residual: mnemonic BIP39 trần, khóa hex trần mơ hồ
 * (ETH/Monero), WireGuard/nsec trần, KDB 1.x, BKS/UBER,
 * Bitwarden type 0/3/4 một khối mơ hồ, Salted thân
 * stream-cipher không bội 16, os_crypt plaintext dưới 8 byte.
 */
function encryptedBlobTailMaterial(tail: Uint8Array): boolean {
  if (tail.length < 16) return false;
  if (tail.every((byte) => byte === 0)) return false;
  // Toàn ký tự in được là văn bản mã hóa base64/hex, không
  // phải thân mã hóa nhị phân.
  if (tail.every((byte) => byte >= 32 && byte <= 126)) return false;
  // Placeholder lặp (x lặp giải mã thành chu kỳ 3 byte) và
  // thân một byte lặp không phải vật liệu thật.
  for (let period = 1; period <= 4; period += 1) {
    if (tail.every((byte, i) => byte === tail[i % period])) return false;
  }
  return true;
}

function isSaltedOsCryptBlob(bytes: Uint8Array): boolean {
  // OpenSSL/CryptoJS: "Salted__" + salt 8 + thân bội khối 16.
  const saltedMagic = 'Salted__';
  if (
    bytes.length >= 32 &&
    (bytes.length - 16) % 16 === 0 &&
    [...saltedMagic].every(
      (ch, i) => bytes[i] === ch.charCodeAt(0),
    )
  ) {
    const salt = bytes.subarray(8, 16);
    return (
      !salt.every((byte) => byte === 0) &&
      encryptedBlobTailMaterial(bytes.subarray(16))
    );
  }
  // Chromium os_crypt: v10/v11/v20 + nonce 12 + thân + tag 16.
  if (
    bytes.length >= 39 &&
    bytes[0] === 0x76 && // 'v'
    ((bytes[1] === 0x31 && (bytes[2] === 0x30 || bytes[2] === 0x31)) ||
      (bytes[1] === 0x32 && bytes[2] === 0x30))
  ) {
    return encryptedBlobTailMaterial(bytes.subarray(3));
  }
  return false;
}

/**
 * mrqc r54 s4: token Fernet trần (residual vòng 45) — Python
 * cryptography mã hóa thành base64url của 0x80 + timestamp
 * 8 byte + IV 16 byte + ciphertext AES-CBC bội khối 16 +
 * HMAC-SHA256 32 byte, không magic chữ như Salted__/os_crypt
 * nên nằm dưới khóa lành tính/giữa văn xuôi từng lọt nguyên
 * vẹn. Chặn theo version 0x80 + timestamp từ năm 2000 (từ cao
 * bằng 0, đúng tiền tố base64 gAAAAA/hex 8000000000) + đúng
 * cấu trúc thân (tối thiểu 73 byte, phần ciphertext bội 16)
 * + đuôi IV/ciphertext/HMAC là vật liệu nhị phân thật như
 * vòng 45; sai version, timestamp trước 2000, thân cắt cụt/
 * lệch khối, placeholder x lặp/đuôi toàn 0 giữ nguyên.
 * Residual: khóa Fernet 32 byte trần (mơ hồ base64 thường),
 * token timestamp trước 2000/cắt cụt/nhóm khoảng trắng,
 * mnemonic BIP39, PASETO trần, authority user:pass@host
 * thiếu scheme.
 */
function isFernetBlob(bytes: Uint8Array): boolean {
  if (bytes.length < 73 || (bytes.length - 57) % 16 !== 0) {
    return false;
  }
  if (bytes[0] !== 0x80) return false;
  // Timestamp 64-bit big-endian: từ cao bằng 0 (trước 2106)
  // và từ thấp từ 2000-01-01 UTC trở đi.
  if (
    bytes[1] !== 0 || bytes[2] !== 0 ||
    bytes[3] !== 0 || bytes[4] !== 0
  ) {
    return false;
  }
  const timestamp =
    bytes[5] * 2 ** 24 + bytes[6] * 2 ** 16 +
    bytes[7] * 256 + bytes[8];
  if (timestamp < 946684800) return false;
  return encryptedBlobTailMaterial(bytes.subarray(9));
}

// Tiền tố base64/hex đặc trưng từng họ blob vòng 44 (JKS/JCEKS/
// KDBX/keytab v1-v2/DPAPI; PKCS#12 dùng tiền tố M/30 như DER),
// vòng 45 (Salted__/os_crypt v10-v11-v20) và vòng 54 (Fernet
// gAAAAA/8000000000).
const KEYSTORE_B64_PREFIXES = [
  '/u3+7Q', 'zs7Ozg', 'A9mim', 'BQI', 'BQE', 'BQL/', 'BQH/',
  'AQAAANCMnd8B', 'U2FsdGVkX1', 'djEw', 'djEx', 'djIw',
  'gAAAAA',
];
const KEYSTORE_HEX_PREFIXES = [
  'feedfeed', 'cececece', '03d9a29a', '0501', '0502',
  '01000000d08c9ddf', '53616c7465645f5f',
  '763130', '763131', '763230',
  '8000000000',
];

function privateKeyContainerSecretSpans(
  text: string,
): StructuredSecretSpan[] {
  const hasHeader =
    /PuTTY-User-Key-File|Private-Lines:|ANSIBLE_VAULT|AGE ENCRYPTED|encrypted secret key|signify secret key|b3BlbnNzaC1rZXktdjE|6f70656e737368/i
      .test(text);
  const hasDerCandidate =
    /(?:^|[^A-Za-z0-9+/_-])M[A-Za-z0-9+/_-]{55,}/.test(text) ||
    /(?:^|[^0-9A-Fa-f])30[0-9A-Fa-f]{94,}/.test(text);
  // mrqc r44 s4: ứng viên keystore/vault blob + Bitwarden;
  // mrqc r45 s4: thêm ứng viên Salted__/os_crypt (token ngắn
  // hơn họ vòng 44 nên ngưỡng đuôi ứng viên hạ tương ứng,
  // validator cấu trúc thân quyết định chặn hay giữ);
  // mrqc r54 s4: thêm ứng viên Fernet gAAAAA/8000000000.
  const hasKeystoreCandidate =
    /(?:^|[^A-Za-z0-9+/_-])(?:\/u3\+7Q|zs7Ozg|A9mim|BQ[IE]|BQ[LH]\/|AQAAANCMnd8B|U2FsdGVkX1|djE[wx]|djIw|gAAAAA)[A-Za-z0-9+/_-]{24,}/.test(text) ||
    /(?:^|[^0-9A-Fa-f])(?:feedfeed|cececece|03d9a29a|050[12]|01000000d08c9ddf|53616c7465645f5f|7631(?:30|31)|763230|8000000000)[0-9A-Fa-f]{48,}/i.test(text) ||
    /(?<![A-Za-z0-9+/.|])[1256]\.[A-Za-z0-9+/]{16,}={0,2}\|/.test(text);
  if (!hasHeader && !hasDerCandidate && !hasKeystoreCandidate) return [];

  const spans: StructuredSecretSpan[] = [];
  const push = (start: number, end: number) => {
    spans.push({ start, end, replacement: 'null' });
  };
  const b64Line = String.raw`[A-Za-z0-9+/=_-]{8,128}`;

  // PuTTY PPK: header + Private-Lines + thân base64 (+ MAC/Hash),
  // và mảnh Private-Lines đứng riêng khi header bị cắt mất.
  const ppkBodySpan = (
    labelStart: number,
    labelEnd: number,
    declaredLines: number,
  ): { start: number; end: number } | null => {
    const { end, lines } = containerBodyLines(
      text, labelEnd, b64Line, Math.min(declaredLines, 512),
    );
    const body = lines.join('');
    if (lines.length === 0 || body.length < 32) return null;
    if (containerBodyPlaceholder(body)) return null;
    let spanEnd = end;
    const mac = new RegExp(
      `^${CONTAINER_NL}[ \\t]*Private-(?:MAC|Hash):[ \\t]*[0-9A-Fa-f]{16,}`,
    ).exec(text.slice(spanEnd, spanEnd + 256));
    if (mac !== null) spanEnd += mac[0].length;
    return { start: labelStart, end: spanEnd };
  };
  const ppkHeader =
    /PuTTY-User-Key-File-[23]:[ \t]*[A-Za-z0-9@._-]+/g;
  let headerMatch: RegExpExecArray | null;
  while ((headerMatch = ppkHeader.exec(text)) !== null) {
    const searchFrom = headerMatch.index + headerMatch[0].length;
    const label = /Private-Lines:[ \t]*(\d{1,3})/
      .exec(text.slice(searchFrom, searchFrom + 8192));
    if (label === null) continue;
    const labelStart = searchFrom + label.index;
    const body = ppkBodySpan(
      headerMatch.index,
      labelStart + label[0].length,
      Number.parseInt(label[1], 10),
    );
    if (body !== null) push(body.start, body.end);
  }
  const ppkLabel = /Private-Lines:[ \t]*(\d{1,3})/g;
  let labelMatch: RegExpExecArray | null;
  while ((labelMatch = ppkLabel.exec(text)) !== null) {
    const body = ppkBodySpan(
      labelMatch.index,
      labelMatch.index + labelMatch[0].length,
      Number.parseInt(labelMatch[1], 10),
    );
    if (body !== null) push(body.start, body.end);
  }

  // Ansible Vault: header + thân hex (dòng 80 ký tự hoặc token
  // hex cùng dòng khi log gộp khoảng trắng).
  const ansibleHeader =
    /\$ANSIBLE_VAULT;1\.\d;AES256(?:;[A-Za-z0-9._-]+)?/g;
  let ansibleMatch: RegExpExecArray | null;
  while ((ansibleMatch = ansibleHeader.exec(text)) !== null) {
    const headerEnd = ansibleMatch.index + ansibleMatch[0].length;
    const sameLine = /^[ \t]+([0-9A-Fa-f]{64,})/
      .exec(text.slice(headerEnd, headerEnd + 8192));
    let end = headerEnd;
    let body = '';
    if (sameLine !== null) {
      end = headerEnd + sameLine[0].length;
      body = sameLine[1];
    } else {
      const lines = containerBodyLines(
        text, headerEnd, String.raw`[0-9A-Fa-f]{16,160}`, 512,
      );
      end = lines.end;
      body = lines.lines.join('');
    }
    if (body.length >= 64 && !containerBodyPlaceholder(body)) {
      push(ansibleMatch.index, end);
    }
  }

  // age encrypted file: BEGIN + thân base64, END tùy chọn
  // (cắt cụt thiếu END vẫn fail-closed như armor vòng 34).
  const ageHeader = /-----BEGIN AGE ENCRYPTED FILE-----/g;
  let ageMatch: RegExpExecArray | null;
  while ((ageMatch = ageHeader.exec(text)) !== null) {
    const headerEnd = ageMatch.index + ageMatch[0].length;
    const { end, lines } = containerBodyLines(
      text,
      headerEnd,
      String.raw`(?![-]{5}END)[A-Za-z0-9+/=_-]{8,128}`,
      512,
    );
    const body = lines.join('');
    if (body.length < 40 || containerBodyPlaceholder(body)) continue;
    let spanEnd = end;
    const endMarker = new RegExp(
      `^${CONTAINER_NL}[ \\t]*-----END AGE ENCRYPTED FILE-----`,
    ).exec(text.slice(spanEnd, spanEnd + 128));
    if (endMarker !== null) spanEnd += endMarker[0].length;
    push(ageMatch.index, spanEnd);
  }

  // minisign/signify encrypted secret key: comment + một dòng
  // base64 vật liệu; comment khóa công khai không khớp.
  const minisignHeader =
    /untrusted comment:[ \t]*(?:minisign encrypted secret key|signify secret key)/g;
  let minisignMatch: RegExpExecArray | null;
  while ((minisignMatch = minisignHeader.exec(text)) !== null) {
    const headerEnd = minisignMatch.index + minisignMatch[0].length;
    const { end, lines } = containerBodyLines(
      text, headerEnd, String.raw`[A-Za-z0-9+/=_-]{60,256}`, 1,
    );
    if (
      lines.length === 1 &&
      !containerBodyPlaceholder(lines[0])
    ) {
      push(minisignMatch.index, end);
    }
  }

  // Bitwarden CipherString: type.khối base64 ngăn bằng |, kích
  // thước iv/ct/mac sau giải mã phải đúng từng type (1/2:
  // iv 16 + ct bội 16 + mac 32; 5/6: ct RSA + mac 32).
  const bitwarden =
    /(?<![A-Za-z0-9+/.|])([1256])\.([A-Za-z0-9+/]{16,}={0,2}(?:\|[A-Za-z0-9+/]{16,}={0,2}){1,2})(?![A-Za-z0-9+/=|])/g;
  let bitwardenMatch: RegExpExecArray | null;
  while ((bitwardenMatch = bitwarden.exec(text)) !== null) {
    const type = bitwardenMatch[1];
    const parts = bitwardenMatch[2].split('|');
    if (parts.some((part) => containerBodyPlaceholder(part))) continue;
    const decoded = parts.map((part) => decodeBase64Token(part));
    if (decoded.some((part) => part === null)) continue;
    const lengths = decoded.map((part) => part?.length ?? 0);
    const matches = type === '1' || type === '2'
      ? lengths.length === 3 &&
        lengths[0] === 16 &&
        lengths[1] >= 16 &&
        lengths[1] % 16 === 0 &&
        lengths[2] === 32
      : lengths.length === 2 && lengths[0] >= 128 && lengths[1] === 32;
    if (matches) {
      push(
        bitwardenMatch.index,
        bitwardenMatch.index + bitwardenMatch[0].length,
      );
    }
  }

  // Blob OpenSSH/DER/keystore/Salted__/os_crypt/Fernet trần
  // một token base64 hoặc hex (Fernet vòng 54).
  const materialBytes = (bytes: Uint8Array | null): boolean =>
    bytes !== null &&
    (isOpenSshPrivateBlob(bytes) ||
      isDerPrivateKey(bytes) ||
      isKeystoreVaultBlob(bytes) ||
      isSaltedOsCryptBlob(bytes) ||
      isFernetBlob(bytes));
  const hasMaterialB64Prefix = (token: string): boolean => {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
    return (
      normalized.startsWith('M') ||
      normalized.startsWith('b3BlbnNzaC1rZXktdjE') ||
      KEYSTORE_B64_PREFIXES.some((prefix) => normalized.startsWith(prefix))
    );
  };
  const b64Token =
    // mrqc r45 s4: ngưỡng 40 (Salted tối thiểu 43 ký tự dữ
    // liệu + đệm, os_crypt tối thiểu 52); tiền tố đặc trưng +
    // validator cấu trúc thân giữ token lành tính ngắn lại.
    /(?<![A-Za-z0-9+/_-])[A-Za-z0-9+/_-]{40,}={0,2}(?![A-Za-z0-9+/_-])/g;
  let tokenMatch: RegExpExecArray | null;
  while ((tokenMatch = b64Token.exec(text)) !== null) {
    const token = tokenMatch[0];
    if (!hasMaterialB64Prefix(token)) continue;
    if (materialBytes(decodeBase64Token(token))) {
      push(tokenMatch.index, tokenMatch.index + token.length);
    }
  }
  // mrqc r45 s4: ngưỡng 64 (Salted hex tối thiểu 64 ký tự).
  const hexToken = /(?<![0-9A-Fa-f])[0-9A-Fa-f]{64,}(?![0-9A-Fa-f])/g;
  while ((tokenMatch = hexToken.exec(text)) !== null) {
    const token = tokenMatch[0];
    const lower = token.toLowerCase();
    if (
      !lower.startsWith('30') &&
      !lower.startsWith('6f70656e737368') &&
      !KEYSTORE_HEX_PREFIXES.some((prefix) => lower.startsWith(prefix))
    ) {
      continue;
    }
    if (materialBytes(decodeHexToken(token))) {
      push(tokenMatch.index, tokenMatch.index + token.length);
    }
  }

  // Blob OpenSSH/DER trần xuống dòng kiểu thân PEM mất armor:
  // các dòng base64 liên tiếp bắt đầu bằng M/magic, thử từng
  // tiền tố dòng tới khi cấu trúc khớp đúng toàn bộ byte.
  const segments: Array<{ start: number; end: number; value: string }> = [];
  const newlinePattern = new RegExp(CONTAINER_NL, 'g');
  let segmentStart = 0;
  let newlineMatch: RegExpExecArray | null;
  while ((newlineMatch = newlinePattern.exec(text)) !== null) {
    segments.push({
      start: segmentStart,
      end: newlineMatch.index,
      value: text.slice(segmentStart, newlineMatch.index),
    });
    segmentStart = newlineMatch.index + newlineMatch[0].length;
  }
  segments.push({
    start: segmentStart,
    end: text.length,
    value: text.slice(segmentStart),
  });
  // Token base64 trong một dòng: dòng thân thuần, hoặc dòng
  // đầu/cuối kèm văn xuôi trước/sau token.
  const segmentToken = (
    segment: { start: number; value: string },
  ): { token: string; start: number; end: number; pure: boolean } | null => {
    const match = /[A-Za-z0-9+/_-]{8,}={0,2}/.exec(segment.value);
    if (match === null) return null;
    const start = segment.start + match.index;
    return {
      token: match[0],
      start,
      end: start + match[0].length,
      pure: segment.value.trim() === match[0],
    };
  };
  for (let i = 0; i < segments.length; i += 1) {
    const first = segmentToken(segments[i]);
    if (
      first === null ||
      first.token.length < 40 ||
      first.token.length > 128 ||
      !hasMaterialB64Prefix(first.token)
    ) {
      continue;
    }
    let joined = first.token;
    for (let j = i + 1; j < segments.length && j - i <= 320; j += 1) {
      const line = segmentToken(segments[j]);
      if (
        line === null ||
        line.token.length < 8 ||
        line.token.length > 128 ||
        joined.length + line.token.length > 16384
      ) {
        break;
      }
      joined += line.token;
      if (materialBytes(decodeBase64Token(joined))) {
        push(first.start, line.end);
        break;
      }
      // Dòng giữa phải thuần thân và đủ dài kiểu wrap 64 mới
      // xét tiếp; dòng kèm văn xuôi chỉ có thể là dòng cuối.
      if (!line.pure || line.token.length < 40) break;
    }
  }

  // mrqc r45 s4: cùng điểm bắt đầu giữ span dài nhất trong họ
  // container — dòng đầu base64 xuống dòng của Salted tự nó đã
  // là blob ngắn hợp lệ (thân bội 16) nên span một dòng từng
  // che span nhiều dòng ở dedupe span ngắn nhất toàn cục, để
  // sót đuôi vật liệu sau strip.
  const byStart = new Map<number, StructuredSecretSpan>();
  for (const span of spans) {
    const existing = byStart.get(span.start);
    if (existing === undefined || span.end > existing.end) {
      byStart.set(span.start, span);
    }
  }
  return [...byStart.values()];
}

/**
 * mrqc r25 s4: container bảng cột-hàng còn sót — CSV/TSV/PSV
 * (kể cả CSV dấu ; kiểu Excel châu Âu, ô quote chứa dấu phân
 * cách), markdown table, bảng HTML th/td và SQL INSERT danh sách
 * cột + VALUES: cột credential nằm ở hàng tiêu đề, bí mật ở ô dữ
 * liệu nên scanner khóa:giá trị không thấy cặp nào. Hàng tiêu đề
 * phải toàn tên field và có ít nhất một cột credential, hàng dữ
 * liệu cùng số ô; ô credential null/rỗng và cột metadata
 * pinLength/shipping giữ nguyên. Strip thay đúng ô bí mật.
 */
interface TableCell {
  value: string;
  start: number;
  end: number;
}

function splitTableLine(
  line: string,
  lineStart: number,
  delimiter: string,
): TableCell[] {
  const cells: TableCell[] = [];
  let start = 0;
  let inQuotes = false;
  const push = (end: number) => {
    const raw = line.slice(start, end);
    const lead = raw.length - raw.trimStart().length;
    const core = raw.trim();
    let value = core;
    let cellStart = lineStart + start + lead;
    let cellEnd = cellStart + core.length;
    if (
      core.length >= 2 &&
      ((core.startsWith('"') && core.endsWith('"')) ||
        (core.startsWith("'") && core.endsWith("'")))
    ) {
      value = core.slice(1, -1).replace(/""/g, '"');
      cellStart += 1;
      cellEnd -= 1;
    }
    cells.push({ value, start: cellStart, end: cellEnd });
  };
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && (delimiter === ',' || delimiter === ';')) {
      if (inQuotes && line[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === delimiter && !inQuotes) {
      push(i);
      start = i + 1;
    }
  }
  push(line.length);
  // Markdown/PSV: bỏ ô rỗng do pipe ở hai đầu dòng.
  if (delimiter === '|') {
    if (cells.length > 0 && cells[0].value === '' && line.trimStart().startsWith('|')) {
      cells.shift();
    }
    if (
      cells.length > 0 &&
      cells[cells.length - 1].value === '' &&
      line.trimEnd().endsWith('|')
    ) {
      cells.pop();
    }
  }
  return cells;
}

function tabularSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const lines = splitStructuredLines(text);
  if (lines.length < 2) return [];
  const spans: StructuredSecretSpan[] = [];
  const fieldName = /^[\p{L}][\p{L}\p{N} _.\-/]*$/u;
  for (const delimiter of [',', ';', '\t', '|']) {
    for (let h = 0; h < lines.length - 1; h += 1) {
      const headerLine = lines[h];
      if (!headerLine.line.includes(delimiter)) continue;
      const header = splitTableLine(headerLine.line, headerLine.start, delimiter);
      if (header.length < 2) continue;
      if (!header.every((cell) => fieldName.test(cell.value))) continue;
      const credentialCols = header
        .map((cell, index) =>
          isStructuredCredentialName(cell.value) ? index : -1,
        )
        .filter((index) => index !== -1);
      if (credentialCols.length === 0) continue;
      let dataAt = h + 1;
      // Hàng phân cách markdown | --- | --- |.
      if (delimiter === '|' && dataAt < lines.length) {
        const sep = splitTableLine(lines[dataAt].line, lines[dataAt].start, '|');
        if (
          sep.length === header.length &&
          sep.every((cell) => /^:?-{3,}:?$/.test(cell.value))
        ) {
          dataAt += 1;
        }
      }
      let rows = 0;
      for (let r = dataAt; r < lines.length; r += 1) {
        if (lines[r].line.trim() === '') break;
        const row = splitTableLine(lines[r].line, lines[r].start, delimiter);
        if (row.length !== header.length) break;
        rows += 1;
        for (const col of credentialCols) {
          const cell = row[col];
          if (!structuredValueNullish(cell.value, altState)) {
            spans.push({ start: cell.start, end: cell.end, replacement: 'null' });
          }
        }
      }
      if (rows === 0) continue;
    }
  }
  return spans;
}

/** Bảng HTML: hàng th/td tiêu đề chứa cột credential, ô td dữ liệu. */
function htmlTableSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  const fieldName = /^[\p{L}][\p{L}\p{N} _.\-/]*$/u;
  interface HtmlCell {
    value: string; start: number; end: number; header: boolean;
  }
  const rows: HtmlCell[][] = [];
  const rowPattern = /<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowPattern.exec(text)) !== null) {
    const inner = rowMatch[1];
    const innerOffset = rowMatch.index + rowMatch[0].indexOf(inner);
    const cells: HtmlCell[] = [];
    const cellPattern = /<(t[hd])\b[^>]*>([\s\S]*?)<\/t[hd]\s*>/gi;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellPattern.exec(inner)) !== null) {
      const raw = cellMatch[2];
      const rawOffset = innerOffset + cellMatch.index + cellMatch[0].indexOf(raw);
      const lead = raw.length - raw.trimStart().length;
      const core = raw.trim();
      const value = decodeHtmlEntities(core.replace(/<[^>]*>/g, '')).trim();
      cells.push({
        value,
        start: rawOffset + lead,
        end: rawOffset + lead + core.length,
        header: cellMatch[1].toLowerCase() === 'th',
      });
    }
    if (cells.length > 0) rows.push(cells);
  }
  for (let h = 0; h < rows.length - 1; h += 1) {
    const header = rows[h];
    if (header.length < 2) continue;
    // mrqc r26 s4: hàng trộn th/td là hàng khóa–giá trị (th là
    // tên hàng), không phải hàng tiêu đề cột — indirectTextSpans
    // xét riêng, tránh null oan ô đầu hàng dữ liệu kế tiếp.
    if (header.some((cell) => cell.header) && header.some((cell) => !cell.header)) {
      continue;
    }
    if (!header.every((cell) => fieldName.test(cell.value))) continue;
    const credentialCols = header
      .map((cell, index) =>
        isStructuredCredentialName(cell.value) ? index : -1,
      )
      .filter((index) => index !== -1);
    if (credentialCols.length === 0) continue;
    for (let r = h + 1; r < rows.length; r += 1) {
      const row = rows[r];
      for (const col of credentialCols) {
        const cell = row[col];
        if (cell && !structuredValueNullish(cell.value, altState)) {
          spans.push({ start: cell.start, end: cell.end, replacement: 'null' });
        }
      }
    }
  }
  return spans;
}

/**
 * mrqc r25 s4: multipart form-data — part name credential, bí mật
 * ở thân part sau dòng trống; scanner thuộc tính thẻ không áp cho
 * header part dạng văn bản. Thân null/rỗng giữ nguyên.
 */
function multipartSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  const disposition =
    /content-disposition:[^\r\n]*?\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s;]+))[^\r\n]*/gi;
  let match: RegExpExecArray | null;
  while ((match = disposition.exec(text)) !== null) {
    const name = match[1] ?? match[2] ?? match[3] ?? '';
    const headersEnd = match.index + match[0].length;
    const blank = /\r\n\r\n|\n\n|\r\r|\r\n\n|\n\r\n/.exec(
      text.slice(headersEnd),
    );
    if (!blank) continue;
    const bodyStart = headersEnd + blank.index + blank[0].length;
    const boundary = /\r\n--|\n--|\r--/.exec(text.slice(bodyStart));
    const bodyEnd = boundary ? bodyStart + boundary.index : text.length;
    const body = text.slice(bodyStart, bodyEnd);
    const lead = body.length - body.trimStart().length;
    const core = body.trim();
    if (
      isStructuredCredentialName(name) &&
      !structuredValueNullish(core, altState)
    ) {
      spans.push({
        start: bodyStart + lead,
        end: bodyStart + lead + core.length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r25 s4: SQL — INSERT danh sách cột + VALUES nhiều tuple và
 * gán/so sánh literal cho cột credential trong UPDATE/WHERE/SET.
 * Literal NULL/rỗng và token IS NULL giữ nguyên; strip thay
 * literal bí mật bằng NULL.
 */
function sqlSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  const cleanIdent = (raw: string): string =>
    raw.trim().replace(/^\[|\]$|^"|"$|^`|`$/g, '').split('.').pop() ?? '';
  const insertPattern =
    /\binsert\s+into\s+[\w.\[\]"`]+\s*\(([^)]*)\)\s*values\s*/gi;
  let match: RegExpExecArray | null;
  while ((match = insertPattern.exec(text)) !== null) {
    const cols = match[1].split(',').map(cleanIdent);
    const credentialCols = new Set(
      cols
        .map((col, index) => (isStructuredCredentialName(col) ? index : -1))
        .filter((index) => index !== -1),
    );
    if (credentialCols.size === 0) continue;
    let i = match.index + match[0].length;
    for (;;) {
      while (i < text.length && /[\s,]/.test(text[i])) i += 1;
      if (text[i] !== '(') break;
      i += 1;
      let col = 0;
      for (;;) {
        while (i < text.length && /\s/.test(text[i])) i += 1;
        const valueStart = i;
        let value = '';
        if (/^N?'/i.test(text.slice(i, i + 2))) {
          i += text[i] === "'" ? 1 : 2;
          const contentStart = i;
          while (i < text.length) {
            if (text[i] === "'") {
              if (text[i + 1] === "'") {
                i += 2;
                continue;
              }
              break;
            }
            i += 1;
          }
          value = text.slice(contentStart, i).replace(/''/g, "'");
          if (i < text.length) i += 1;
        } else {
          const bare = /^[^\s,)]+/.exec(text.slice(i));
          if (!bare) break;
          value = bare[0];
          i += bare[0].length;
        }
        if (
          credentialCols.has(col) &&
          !structuredValueNullish(value, altState)
        ) {
          spans.push({ start: valueStart, end: i, replacement: 'NULL' });
        }
        col += 1;
        while (i < text.length && /\s/.test(text[i])) i += 1;
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        break;
      }
      while (i < text.length && /\s/.test(text[i])) i += 1;
      if (text[i] === ')') i += 1;
      while (i < text.length && /\s/.test(text[i])) i += 1;
      if (text[i] !== ',') break;
    }
  }
  if (/\b(?:select|update|delete)\b/i.test(text)) {
    const assignPattern =
      /(?:^|[\s(,.])(\[[^\]]+\]|"[^"]+"|`[^`]+`|[\p{L}_][\p{L}\p{N}_]*)\s*(?:=|<>|!=|\blike\b)\s*(N?'(?:[^']|'')*'|\d+(?:\.\d+)?)/giu;
    while ((match = assignPattern.exec(text)) !== null) {
      const ident = cleanIdent(match[1]);
      if (!isStructuredCredentialName(ident)) continue;
      const literal = match[2];
      const content = literal.startsWith("'") || /^N'/i.test(literal)
        ? literal.replace(/^N?'/i, '').replace(/'$/, '').replace(/''/g, "'")
        : literal;
      if (structuredValueNullish(content, altState)) continue;
      const literalStart = match.index + match[0].length - literal.length;
      spans.push({
        start: literalStart,
        end: literalStart + literal.length,
        replacement: 'NULL',
      });
    }
  }
  return spans;
}

interface TagAttribute {
  name: string;
  value: string;
  valueStart: number;
  valueEnd: number;
}

/** Quét thẻ XML/HTML: phần tử/thuộc tính/cặp name-value/query href. */
function tagSpans(
  text: string,
  baseOffset: number,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  let i = 0;
  while (i < text.length) {
    const lt = text.indexOf('<', i);
    if (lt === -1) break;
    if (text.startsWith('<!--', lt)) {
      const close = text.indexOf('-->', lt + 4);
      const innerEnd = close === -1 ? text.length : close;
      const inner = text.slice(lt + 4, innerEnd);
      spans.push(
        ...mappingBlockSpans(inner, baseOffset + lt + 4, true, altState),
        ...pairListSpans(inner, baseOffset + lt + 4, true, altState),
      );
      i = close === -1 ? text.length : close + 3;
      continue;
    }
    if (text.startsWith('<![CDATA[', lt)) {
      const close = text.indexOf(']]>', lt + 9);
      const innerEnd = close === -1 ? text.length : close;
      const inner = text.slice(lt + 9, innerEnd);
      spans.push(
        ...mappingBlockSpans(inner, baseOffset + lt + 9, true, altState),
        ...pairListSpans(inner, baseOffset + lt + 9, true, altState),
        ...tagSpans(inner, baseOffset + lt + 9, altState),
      );
      i = close === -1 ? text.length : close + 3;
      continue;
    }
    const nameMatch = /^<([A-Za-z][\w:.-]*)/.exec(text.slice(lt, lt + 128));
    if (!nameMatch) {
      i = lt + 1;
      continue;
    }
    const tagName = nameMatch[1];
    let pos = lt + 1 + tagName.length;
    const attributes: TagAttribute[] = [];
    let selfClosing = false;
    let tagEnd = -1;
    while (pos < text.length) {
      while (pos < text.length && /\s/.test(text[pos])) pos += 1;
      if (text[pos] === '>') {
        tagEnd = pos + 1;
        break;
      }
      if (text[pos] === '/' && text[pos + 1] === '>') {
        selfClosing = true;
        tagEnd = pos + 2;
        break;
      }
      const attrMatch = /^[^\s=/>]+/.exec(text.slice(pos, pos + 1024));
      if (!attrMatch) {
        pos += 1;
        continue;
      }
      const attrName = attrMatch[0];
      pos += attrName.length;
      while (pos < text.length && /\s/.test(text[pos])) pos += 1;
      let value = '';
      let valueStart = pos;
      let valueEnd = pos;
      if (text[pos] === '=') {
        pos += 1;
        while (pos < text.length && /\s/.test(text[pos])) pos += 1;
        const quote = text[pos];
        if (quote === '"' || quote === "'") {
          valueStart = pos + 1;
          const closeQuote = text.indexOf(quote, valueStart);
          valueEnd = closeQuote === -1 ? text.length : closeQuote;
          value = text.slice(valueStart, valueEnd);
          pos = closeQuote === -1 ? text.length : closeQuote + 1;
        } else {
          valueStart = pos;
          while (pos < text.length && !/[\s>]/.test(text[pos])) pos += 1;
          valueEnd = pos;
          value = text.slice(valueStart, valueEnd);
        }
      }
      attributes.push({
        name: attrName,
        value,
        valueStart: baseOffset + valueStart,
        valueEnd: baseOffset + valueEnd,
      });
    }
    if (tagEnd === -1) break;
    for (const attr of attributes) {
      if (
        isStructuredCredentialName(attr.name) &&
        !structuredValueNullish(attr.value, altState)
      ) {
        spans.push({
          start: attr.valueStart,
          end: attr.valueEnd,
          replacement: 'null',
        });
      }
      spans.push(...urlQuerySpans(attr.value, attr.valueStart, altState));
    }
    // mrqc r26 s4: thuộc tính phía tên mở rộng (key/field/header/
    // path/param/property/code như entry/property XML) và thuộc
    // tính value/content của chính thẻ credential (<token
    // value="..."/>) là cặp gián tiếp dạng thẻ.
    const nameAttr = attributes.find((attr) =>
      [
        'name', 'id', 'key', 'field', 'header', 'path', 'param',
        'property', 'code',
      ].includes(attr.name.toLowerCase()),
    );
    if (isStructuredCredentialName(tagName)) {
      for (const attr of attributes) {
        if (
          ['value', 'content'].includes(attr.name.toLowerCase()) &&
          !structuredValueNullish(attr.value, altState)
        ) {
          spans.push({
            start: attr.valueStart,
            end: attr.valueEnd,
            replacement: 'null',
          });
        }
      }
    }
    if (nameAttr && isStructuredCredentialName(nameAttr.value)) {
      for (const sibling of attributes) {
        if (
          ['value', 'content'].includes(sibling.name.toLowerCase()) &&
          !structuredValueNullish(sibling.value, altState)
        ) {
          spans.push({
            start: sibling.valueStart,
            end: sibling.valueEnd,
            replacement: 'null',
          });
        }
      }
    }
    // mrqc r26 s4: thân phần tử entry/property/... có thuộc tính
    // phía tên credential là phía giá trị (<entry key="token">
    // bí mật</entry>, <property name="token"><value>...</value>).
    if (
      !selfClosing &&
      nameAttr &&
      isStructuredCredentialName(nameAttr.value) &&
      [
        'entry', 'property', 'item', 'field', 'header', 'param',
        'setting', 'config',
      ].includes(tagName.toLowerCase())
    ) {
      const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const closePattern = new RegExp(`</${escapedTag}\\s*>`, 'i');
      const rest = text.slice(tagEnd);
      const closeMatch = closePattern.exec(rest);
      if (closeMatch) {
        const inner = rest.slice(0, closeMatch.index);
        const textContent = inner
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
          .replace(/<[^>]*>/g, '');
        if (!structuredValueNullish(textContent, altState)) {
          spans.push({
            start: baseOffset + tagEnd,
            end: baseOffset + tagEnd + inner.length,
            replacement: 'null',
          });
        }
      }
    }
    if (!selfClosing && isStructuredCredentialName(tagName)) {
      const escapedTag = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const closePattern = new RegExp(`</${escapedTag}\\s*>`, 'i');
      const rest = text.slice(tagEnd);
      const closeMatch = closePattern.exec(rest);
      if (closeMatch) {
        const inner = rest.slice(0, closeMatch.index);
        const textContent = inner
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
          .replace(/<[^>]*>/g, '');
        if (!structuredValueNullish(textContent, altState)) {
          spans.push({
            start: baseOffset + tagEnd,
            end: baseOffset + tagEnd + inner.length,
            replacement: 'null',
          });
        }
      }
    }
    i = tagEnd;
  }
  return spans;
}

/**
 * mrqc r26 s4: cặp tên–giá trị gián tiếp dạng văn bản — YAML
 * list name/value kiểu k8s env (name: TOKEN / value: bí mật,
 * cả thứ tự ngược), HTML dl dt/dd, hàng bảng khóa–giá trị
 * (<th>token</th><td>bí mật</td>) và phần tử name/value kề
 * nhau. Giá trị null/rỗng và tên metadata/nghiệp vụ giữ nguyên;
 * strip thay đúng phía giá trị bằng null.
 */
function indirectTextSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  const spans: StructuredSecretSpan[] = [];
  const stripTags = (raw: string): string =>
    decodeHtmlEntities(raw.replace(/<[^>]*>/g, '')).trim();
  const innerSpan = (
    raw: string,
    rawOffset: number,
  ): { start: number; end: number } => {
    const lead = raw.length - raw.trimStart().length;
    return {
      start: rawOffset + lead,
      end: rawOffset + lead + raw.trim().length,
    };
  };

  // YAML/mapping name/value trong cùng mục danh sách (cách nhau
  // tối đa 4 dòng, không sang mục danh sách khác).
  if (
    /[\r\n\u2028\u2029\u0085]/.test(text) &&
    /(?:^|[\r\n\u2028\u2029\u0085])\s*-?\s*(?:name|key|field|header|code|path|value|content)\s*[:=]/i.test(text)
  ) {
    interface LineEntry {
      kind: 'name' | 'value';
      value: string;
      lineIndex: number;
      listStart: boolean;
      start: number;
      end: number;
    }
    const entries: LineEntry[] = [];
    const lines = splitStructuredLines(text);
    const linePattern =
      /^(\s*)(-\s+)?(name|key|field|header|code|path|value|content|defaultValue|default)\s*[:=]\s*(.*?)\s*$/i;
    lines.forEach(({ line, start }, lineIndex) => {
      const match = linePattern.exec(line);
      if (!match) return;
      const kind = indirectKeyKind(match[3]);
      if (kind === null) return;
      let rawValue = match[4];
      let valueOffset = start + line.trimEnd().length - rawValue.length;
      if (
        rawValue.length >= 2 &&
        ((rawValue.startsWith('"') && rawValue.endsWith('"')) ||
          (rawValue.startsWith("'") && rawValue.endsWith("'")))
      ) {
        rawValue = rawValue.slice(1, -1);
        valueOffset += 1;
      }
      entries.push({
        kind,
        value: rawValue,
        lineIndex,
        listStart: match[2] !== undefined,
        start: valueOffset,
        end: valueOffset + rawValue.length,
      });
    });
    for (const nameEntry of entries) {
      if (nameEntry.kind !== 'name') continue;
      if (!isCredentialNameValue(nameEntry.value)) continue;
      for (const valueEntry of entries) {
        if (valueEntry.kind !== 'value') continue;
        if (Math.abs(valueEntry.lineIndex - nameEntry.lineIndex) > 4) continue;
        const [from, to] = [
          Math.min(nameEntry.lineIndex, valueEntry.lineIndex),
          Math.max(nameEntry.lineIndex, valueEntry.lineIndex),
        ];
        const crossesItem = entries.some(
          (entry) =>
            entry.listStart &&
            entry.lineIndex > from &&
            entry.lineIndex <= to &&
            entry !== nameEntry &&
            entry !== valueEntry,
        );
        // Mục danh sách mới bắt đầu ở dòng phía sau (value của mục
        // trước, name của mục sau) cũng là ranh giới.
        const laterListStart =
          valueEntry.lineIndex < nameEntry.lineIndex &&
          (nameEntry.listStart ||
            entries.some(
              (entry) =>
                entry.listStart &&
                entry.lineIndex > valueEntry.lineIndex &&
                entry.lineIndex < nameEntry.lineIndex,
            ));
        if (crossesItem || laterListStart) continue;
        if (!structuredValueNullish(valueEntry.value, altState)) {
          spans.push({
            start: valueEntry.start,
            end: valueEntry.end,
            replacement: 'null',
          });
        }
      }
    }
  }

  if (/<(?:dt|tr|name|value)\b/i.test(text)) {
    // HTML dl: <dt>token</dt><dd>bí mật</dd>.
    const dlPattern =
      /<dt\b[^>]*>([\s\S]*?)<\/dt\s*>\s*<dd\b[^>]*>([\s\S]*?)<\/dd\s*>/gi;
    let match: RegExpExecArray | null;
    while ((match = dlPattern.exec(text)) !== null) {
      if (!isCredentialNameValue(stripTags(match[1]))) continue;
      if (structuredValueNullish(stripTags(match[2]), altState)) continue;
      const rawOffset =
        match.index + match[0].lastIndexOf(match[2]);
      spans.push({ ...innerSpan(match[2], rawOffset), replacement: 'null' });
    }
    // Hàng bảng khóa–giá trị: ô đầu là tên credential, ô hai là
    // giá trị (bảng cột–hàng vòng 25 xét hàng tiêu đề riêng).
    const rowPattern = /<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi;
    while ((match = rowPattern.exec(text)) !== null) {
      const inner = match[1];
      const innerOffset = match.index + match[0].indexOf(inner);
      const cells: Array<{ value: string; start: number; end: number }> = [];
      const cellPattern = /<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]\s*>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellPattern.exec(inner)) !== null) {
        const raw = cellMatch[1];
        const rawOffset =
          innerOffset + cellMatch.index + cellMatch[0].indexOf(raw);
        cells.push({
          value: stripTags(raw),
          ...innerSpan(raw, rawOffset),
        });
      }
      if (
        cells.length >= 2 &&
        isCredentialNameValue(cells[0].value) &&
        !structuredValueNullish(cells[1].value, altState)
      ) {
        spans.push({
          start: cells[1].start,
          end: cells[1].end,
          replacement: 'null',
        });
      }
    }
    // Phần tử name/value kề nhau, cả hai thứ tự.
    for (const pattern of [
      /<name\b[^>]*>([\s\S]*?)<\/name\s*>\s*<value\b[^>]*>([\s\S]*?)<\/value\s*>/gi,
      /<value\b[^>]*>([\s\S]*?)<\/value\s*>\s*<name\b[^>]*>([\s\S]*?)<\/name\s*>/gi,
    ]) {
      const nameFirst = pattern.source.startsWith('<name');
      while ((match = pattern.exec(text)) !== null) {
        const nameRaw = nameFirst ? match[1] : match[2];
        const valueRaw = nameFirst ? match[2] : match[1];
        if (!isCredentialNameValue(stripTags(nameRaw))) continue;
        if (structuredValueNullish(stripTags(valueRaw), altState)) continue;
        const rawOffset = nameFirst
          ? match.index + match[0].lastIndexOf(valueRaw)
          : match.index + match[0].indexOf(valueRaw);
        spans.push({ ...innerSpan(valueRaw, rawOffset), replacement: 'null' });
      }
    }
  }
  return spans;
}

/**
 * mrqc r28 s4: JWK dạng văn bản cấu trúc — YAML/TOML/env nhiều
 * dòng (kty: oct / k: bí mật, cả d trước kty), query/form trọn
 * chuỗi (kty=oct&k=...), XML phần tử/thuộc tính và plist dict
 * (<key>kty</key><string>oct</string><key>k</key>...) từng qua
 * vì tên thành viên d/k không phải credential. Chỉ nhận cấu
 * trúc rõ ràng như scanner vòng 21: mapping phải từ 2 dòng,
 * cặp &/;/, phải parse trọn chuỗi, nên một dòng nhật ký
 * tiền tố thời gian nhắc kty/d ngày tháng không bị chặn oan.
 * Giá trị null/rỗng giữ nguyên, strip thay đúng span giá trị
 * thành viên riêng bằng null.
 */
function jwkTextSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (
    !/\b(?:kty|crv|priv|oth|kid|alg|pub|key_ops|keyops|dp|dq|qi|d|p|q|k|n|e|x|y)\b/i.test(text) &&
    !/<key\s*>/i.test(text)
  ) {
    return [];
  }
  interface TextEntry {
    key: string;
    value: string;
    start: number;
    end: number;
  }
  const relevant = (key: string): boolean => {
    const name = jwkMemberName(key);
    return (
      name === 'kty' ||
      JWK_PRIVATE_MEMBERS.has(name) ||
      JWK_PUBLIC_MEMBERS.has(name)
    );
  };
  const spansFor = (entries: TextEntry[]): StructuredSecretSpan[] => {
    const privateNames = jwkContextPrivateNames(
      entries.map((entry) => [entry.key, entry.value] as [string, unknown]),
    );
    if (privateNames === null) return [];
    return entries
      .filter(
        (entry) =>
          privateNames.has(jwkMemberName(entry.key)) &&
          !structuredValueNullish(entry.value, altState),
      )
      .map((entry) => ({
        start: entry.start,
        end: entry.end,
        replacement: 'null',
      }));
  };
  const spans: StructuredSecretSpan[] = [];

  // Mapping nhiều dòng YAML/TOML/INI/env.
  const mappingEntries: TextEntry[] = [];
  let mappingLines = 0;
  const linePattern =
    /^(\s*(?:[-*]\s+)?)(["']?)([\p{L}\p{N}_.\-%]+)\2\s*([:=])\s*(.*?)\s*$/u;
  for (const { line, start } of splitStructuredLines(text)) {
    const match = linePattern.exec(line);
    if (!match) continue;
    mappingLines += 1;
    if (!relevant(match[3])) continue;
    const rawValue = match[5];
    const valueStart =
      start + line.trimEnd().length - rawValue.length;
    mappingEntries.push({
      key: match[3],
      value: rawValue.replace(/^["']|["']$/g, ''),
      start: valueStart,
      end: valueStart + rawValue.length,
    });
  }
  if (mappingLines >= 2) spans.push(...spansFor(mappingEntries));

  // Query/form/flow trọn chuỗi: mọi đoạn đều là key=value.
  const trimmed = text.trim();
  if (trimmed !== '' && !/[\r\n\u2028\u2029\u0085]/.test(trimmed)) {
    for (const separator of ['&', ';', ',']) {
      if (!trimmed.includes(separator)) continue;
      const segments = trimmed.split(separator);
      if (segments.length < 2) continue;
      const entries: TextEntry[] = [];
      let offset = text.indexOf(trimmed);
      let whole = true;
      for (const segment of segments) {
        const match = /^\s*(["']?)([\p{L}\p{N}_.\-%]+)\1\s*=\s*(.*?)\s*$/u.exec(
          segment,
        );
        if (!match) {
          whole = false;
          break;
        }
        if (relevant(match[2])) {
          const rawValue = match[3];
          const valueStart =
            offset + segment.trimEnd().length - rawValue.length;
          entries.push({
            key: match[2],
            value: rawValue.replace(/^["']|["']$/g, ''),
            start: valueStart,
            end: valueStart + rawValue.length,
          });
        }
        offset += segment.length + separator.length;
      }
      if (whole) spans.push(...spansFor(entries));
    }
  }

  // XML phần tử/thuộc tính + plist dict key/string.
  if (text.includes('<')) {
    const xmlEntries: TextEntry[] = [];
    let match: RegExpExecArray | null;
    const elementPattern =
      /<([A-Za-z][\w.-]*)\b[^>]*>([^<]*)<\/\1\s*>/g;
    while ((match = elementPattern.exec(text)) !== null) {
      if (!relevant(match[1])) continue;
      const rawValue = match[2];
      const valueStart =
        match.index + match[0].indexOf(rawValue, match[1].length);
      xmlEntries.push({
        key: match[1],
        value: rawValue.trim(),
        start: valueStart,
        end: valueStart + rawValue.length,
      });
    }
    const attrPattern =
      /\b([A-Za-z][\w.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    while ((match = attrPattern.exec(text)) !== null) {
      if (!relevant(match[1])) continue;
      const rawValue = match[2] ?? match[3] ?? '';
      const valueStart = match.index + match[0].indexOf(rawValue);
      xmlEntries.push({
        key: match[1],
        value: rawValue,
        start: valueStart,
        end: valueStart + rawValue.length,
      });
    }
    const plistPattern =
      /<key\s*>([^<]+)<\/key\s*>\s*<(string|integer|real|date|data)\s*>([^<]*)<\/\2\s*>/g;
    while ((match = plistPattern.exec(text)) !== null) {
      const key = match[1].trim();
      if (!relevant(key)) continue;
      const rawValue = match[3];
      const valueStart = match.index + match[0].lastIndexOf(rawValue);
      xmlEntries.push({
        key,
        value: rawValue.trim(),
        start: valueStart,
        end: valueStart + rawValue.length,
      });
    }
    spans.push(...spansFor(xmlEntries));
  }
  return spans;
}

/**
 * mrqc r29 s4: plist tổng quát (residual vòng 28) — cặp
 * <key>token</key><string>bí mật</string> ngoài dict JWK từng qua
 * vì scanner XML chỉ xét phần tử/thuộc tính mang tên credential,
 * còn plist tách tên vào phần tử key và giá trị vào phần tử typed
 * kề sau (string/data/integer/date/array/dict/true/false). Tên
 * credential (kể cả entity/phi-Anh/exact ngắn, trừ metadata
 * pinLength/tokenLength) + giá trị non-null fail-closed như khóa
 * object; trùng khóa xét từng cặp trên văn bản gốc, giá trị
 * null/rỗng và plist lành tính xm/px/flag/d giữ nguyên. Strip
 * thay nội dung scalar bằng null, container/true/false bằng
 * <string>null</string> để bản đã strip vẫn lành tính.
 */
function plistTextSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (!/<key[\s>]/i.test(text)) return [];
  const spans: StructuredSecretSpan[] = [];
  const keyPattern = /<key\b[^>]*>([\s\S]*?)<\/key\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = keyPattern.exec(text)) !== null) {
    const name = decodeHtmlEntities(
      match[1].replace(/<[^>]*>/g, ''),
    ).trim();
    if (!columnarNameCredential(name)) continue;
    let i = match.index + match[0].length;
    while (i < text.length && /\s/.test(text[i])) i += 1;
    const elem = /^<([A-Za-z][\w.-]*)\b[^>]*?(\/?)>/.exec(text.slice(i));
    if (!elem) continue;
    const tag = elem[1].toLowerCase();
    if (tag === 'key') continue;
    const elemEnd = i + elem[0].length;
    if (elem[2] === '/') {
      // <string/>/<data/> rỗng là vắng mặt; <true/>/<false/>/
      // <array/>/<dict/> dưới khóa credential là giá trị non-null
      // như object {token:false}/{token:[]}.
      if (tag !== 'string' && tag !== 'data') {
        spans.push({
          start: i, end: elemEnd, replacement: '<string>null</string>',
        });
      }
      continue;
    }
    if (tag === 'array' || tag === 'dict') {
      // Quét khớp đóng theo độ sâu để bí mật sau container lồng
      // không còn sót sau strip; thiếu đóng thì fail-closed tới
      // cuối văn bản (chỉ dưới khóa credential).
      const tagPattern = /<\/?(array|dict)\b[^>]*?(\/?)>/gi;
      tagPattern.lastIndex = elemEnd;
      let depth = 1;
      let end = text.length;
      let tagMatch: RegExpExecArray | null;
      while ((tagMatch = tagPattern.exec(text)) !== null) {
        if (tagMatch[0].startsWith('</')) {
          depth -= 1;
          if (depth === 0) {
            end = tagMatch.index + tagMatch[0].length;
            break;
          }
        } else if (tagMatch[2] !== '/') {
          depth += 1;
        }
      }
      spans.push({
        start: i, end, replacement: '<string>null</string>',
      });
      continue;
    }
    const closePattern = new RegExp(`</${tag}\\s*>`, 'i');
    const close = closePattern.exec(text.slice(elemEnd));
    if (!close) continue;
    const content = text.slice(elemEnd, elemEnd + close.index);
    if (!structuredValueNullish(content, altState)) {
      spans.push({
        start: elemEnd,
        end: elemEnd + content.length,
        replacement: 'null',
      });
    }
  }
  return spans;
}

/**
 * mrqc r29 s4: bảng cột–hàng dạng YAML flow — headers: [xm,
 * token] + rows: - [A, bí mật] / data: [[bí mật, A]] từng qua vì
 * mapping scanner chỉ xét khóa headers/rows lành tính. Chỉ nhận
 * flow list rõ ràng của tiêu đề và hàng; ô credential null/rỗng
 * và bảng lành tính giữ nguyên, strip thay đúng ô bằng null.
 */
function yamlColumnarSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (!text.includes('[')) return [];
  interface FlowCell { value: string; start: number; end: number }
  const splitFlowCells = (inner: string, offset: number): FlowCell[] => {
    const cells: FlowCell[] = [];
    let depth = 0;
    let quote = '';
    let start = 0;
    const push = (end: number) => {
      const raw = inner.slice(start, end);
      const lead = raw.length - raw.trimStart().length;
      const core = raw.trim();
      cells.push({
        value: core.replace(/^["']|["']$/g, ''),
        start: offset + start + lead,
        end: offset + start + lead + core.length,
      });
    };
    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if (quote !== '') {
        if (ch === quote) quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '[' || ch === '{') {
        depth += 1;
      } else if (ch === ']' || ch === '}') {
        depth -= 1;
      } else if (ch === ',' && depth === 0) {
        push(i);
        start = i + 1;
      }
    }
    push(inner.length);
    return cells;
  };
  const spans: StructuredSecretSpan[] = [];
  // Tiêu đề flow (headers: [xm, token]) và block (headers: rồi
  // các dòng - xm / - token) đều là danh sách tên cột.
  const headerSets: string[][] = [];
  const headerPattern =
    /(?:^|[\r\n\u2028\u2029\u0085])[ \t]*(?:-[ \t]+)?(headers?|columns?|columnNames|fields?|fieldNames)[ \t]*[:=][ \t]*\[([^\]]*)\]/gi;
  let headerMatch: RegExpExecArray | null;
  while ((headerMatch = headerPattern.exec(text)) !== null) {
    headerSets.push(
      splitFlowCells(headerMatch[2], 0).map((cell) => cell.value),
    );
  }
  const blockHeaderPattern =
    /(?:^|[\r\n\u2028\u2029\u0085])[ \t]*(?:headers?|columns?|columnNames|fields?|fieldNames)[ \t]*:[ \t]*(?=[\r\n\u2028\u2029\u0085]|$)/gi;
  while ((headerMatch = blockHeaderPattern.exec(text)) !== null) {
    const names: string[] = [];
    const rest = text.slice(headerMatch.index + headerMatch[0].length);
    const itemPattern =
      /^[\r\n\u2028\u2029\u0085][ \t]*-[ \t]+([^\[\r\n\u2028\u2029\u0085]+?)[ \t]*(?=[\r\n\u2028\u2029\u0085]|$)/;
    let consumed = 0;
    for (;;) {
      const item = itemPattern.exec(rest.slice(consumed));
      if (!item) break;
      names.push(item[1].trim().replace(/^["']|["']$/g, ''));
      consumed += item[0].length;
    }
    if (names.length > 0) headerSets.push(names);
  }
  for (const names of headerSets) {
    const credIndexes = names
      .map((name, index) => (columnarNameCredential(name) ? index : -1))
      .filter((index) => index !== -1);
    if (credIndexes.length === 0) continue;
    const addRowCells = (cells: FlowCell[]) => {
      for (const index of credIndexes) {
        const cell = cells[index];
        if (cell && !structuredValueNullish(cell.value, altState)) {
          spans.push({
            start: cell.start, end: cell.end, replacement: 'null',
          });
        }
      }
    };
    const rowsPattern =
      /(?:^|[\r\n\u2028\u2029\u0085])[ \t]*(?:-[ \t]+)?(rows|data|values|records)[ \t]*[:=][ \t]*/gi;
    let rowsMatch: RegExpExecArray | null;
    while ((rowsMatch = rowsPattern.exec(text)) !== null) {
      const valueStart = rowsMatch.index + rowsMatch[0].length;
      if (text[valueStart] === '[') {
        // Flow một dòng: [[hàng],[hàng]] hoặc hàng phẳng song song.
        const lineEnd = text.indexOf('\n', valueStart);
        const line = text.slice(
          valueStart,
          lineEnd === -1 ? text.length : lineEnd,
        );
        const innerLists = [...line.matchAll(/\[([^\[\]]*)\]/g)];
        if (line.startsWith('[[') && innerLists.length > 0) {
          for (const innerList of innerLists) {
            addRowCells(
              splitFlowCells(
                innerList[1],
                valueStart + (innerList.index ?? 0) + 1,
              ),
            );
          }
        } else if (innerLists.length > 0) {
          const cells = splitFlowCells(
            innerLists[0][1],
            valueStart + (innerLists[0].index ?? 0) + 1,
          );
          if (cells.length === names.length) addRowCells(cells);
        }
      } else {
        // Block list: các dòng - [ô, ô] ngay sau khóa hàng.
        const rest = text.slice(valueStart);
        const itemPattern =
          /^[\r\n\u2028\u2029\u0085][ \t]*-[ \t]*\[([^\]]*)\][ \t]*/;
        let consumed = 0;
        for (;;) {
          const item = itemPattern.exec(rest.slice(consumed));
          if (!item) break;
          const itemInnerOffset =
            valueStart + consumed + item[0].lastIndexOf(item[1]);
          addRowCells(splitFlowCells(item[1], itemInnerOffset));
          consumed += item[0].length;
        }
      }
    }
  }
  return spans;
}

/**
 * mrqc r29 s4: bảng cột–hàng dạng XML — <headers><header>token
 * </header></headers><rows><row><cell>bí mật</cell></row></rows>
 * từng qua vì scanner thẻ chỉ xét phần tử mang tên credential.
 * Chỉ nhận khối tiêu đề/hàng rõ ràng; ô credential null/rỗng và
 * bảng lành tính giữ nguyên, strip thay đúng ô bằng null.
 */
function xmlColumnarSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (!/<(?:headers|columns|fields)\b/i.test(text)) return [];
  const stripTags = (raw: string): string =>
    decodeHtmlEntities(raw.replace(/<[^>]*>/g, '')).trim();
  const headerSets: string[][] = [];
  const blockPattern =
    /<(headers|columns|fields)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockPattern.exec(text)) !== null) {
    const names: string[] = [];
    const namePattern =
      /<(?:header|column|field|th|name)\b[^>]*>([\s\S]*?)<\/(?:header|column|field|th|name)\s*>/gi;
    let nameMatch: RegExpExecArray | null;
    while ((nameMatch = namePattern.exec(match[2])) !== null) {
      names.push(stripTags(nameMatch[1]));
    }
    if (names.length > 0) headerSets.push(names);
  }
  if (headerSets.length === 0) return [];
  const spans: StructuredSecretSpan[] = [];
  const rowsPattern = /<(rows|records)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
  while ((match = rowsPattern.exec(text)) !== null) {
    const rowsInner = match[2];
    const rowsOffset = match.index + match[0].indexOf(rowsInner);
    const rowPattern = /<(?:row|record|tr)\b[^>]*>([\s\S]*?)<\/(?:row|record|tr)\s*>/gi;
    let rowMatch: RegExpExecArray | null;
    while ((rowMatch = rowPattern.exec(rowsInner)) !== null) {
      const rowInner = rowMatch[1];
      const rowOffset =
        rowsOffset + rowMatch.index + rowMatch[0].indexOf(rowInner);
      const cells: Array<{ value: string; start: number; end: number }> = [];
      const cellPattern =
        /<(?:cell|td|value|field)\b[^>]*>([\s\S]*?)<\/(?:cell|td|value|field)\s*>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellPattern.exec(rowInner)) !== null) {
        const raw = cellMatch[1];
        const rawOffset =
          rowOffset + cellMatch.index + cellMatch[0].indexOf(raw);
        const lead = raw.length - raw.trimStart().length;
        cells.push({
          value: stripTags(raw),
          start: rawOffset + lead,
          end: rawOffset + lead + raw.trim().length,
        });
      }
      for (const names of headerSets) {
        names.forEach((name, index) => {
          const cell = cells[index];
          if (
            cell &&
            columnarNameCredential(name) &&
            !structuredValueNullish(cell.value, altState)
          ) {
            spans.push({
              start: cell.start, end: cell.end, replacement: 'null',
            });
          }
        });
      }
    }
  }
  return spans;
}

/**
 * mrqc r29 s4: binary plist (bplist00) — plist nhị phân qua
 * base64/hex/TypedArray từng không giải được thành text nên
 * guard/strip giữ nguyên dù dict chứa token. Parser tối thiểu có
 * trần (số object/độ sâu/offset) chuyển object graph thành dữ
 * liệu thường rồi quét như object; bplist lành tính/token null
 * giữ nguyên, bplist hỏng sau magic fail-closed. Chỉ xét khi
 * magic bplist ở đầu đoạn byte, mã/ảnh lành tính không bị đụng.
 */
function parseBinaryPlist(bytes: Uint8Array): unknown {
  const fail = (): never => {
    throw new Error('bplist không hợp lệ');
  };
  if (bytes.length < 40) fail();
  const trailer = bytes.length - 32;
  const offsetIntSize = bytes[trailer + 6];
  const refSize = bytes[trailer + 7];
  const readUint = (offset: number, size: number): number => {
    if (offset < 0 || size <= 0 || size > 8 || offset + size > bytes.length) {
      fail();
    }
    let value = 0;
    for (let i = 0; i < size; i += 1) {
      value = value * 256 + bytes[offset + i];
      if (!Number.isSafeInteger(value)) fail();
    }
    return value;
  };
  const numObjects = readUint(trailer + 8, 8);
  const topObject = readUint(trailer + 16, 8);
  const offsetTableOffset = readUint(trailer + 24, 8);
  if (
    offsetIntSize === 0 || offsetIntSize > 8 ||
    refSize === 0 || refSize > 8 ||
    numObjects === 0 || numObjects > 1_000_000 ||
    topObject >= numObjects ||
    offsetTableOffset >= trailer ||
    offsetTableOffset + numObjects * offsetIntSize > trailer
  ) {
    fail();
  }
  const offsets: number[] = [];
  for (let i = 0; i < numObjects; i += 1) {
    offsets.push(
      readUint(offsetTableOffset + i * offsetIntSize, offsetIntSize),
    );
  }
  let visited = 0;
  const parseObject = (ref: number, depth: number): unknown => {
    visited += 1;
    if (visited > 100_000 || depth > 64 || ref >= numObjects) fail();
    let pos = offsets[ref];
    if (pos < 8 || pos >= offsetTableOffset) fail();
    const marker = bytes[pos];
    pos += 1;
    const type = marker >> 4;
    let length = marker & 0x0f;
    if (length === 0x0f && type !== 0x0) {
      const lengthMarker = bytes[pos];
      if (lengthMarker >> 4 !== 0x1) fail();
      const lengthSize = 2 ** (lengthMarker & 0x0f);
      length = readUint(pos + 1, lengthSize);
      pos += 1 + lengthSize;
    }
    const need = (count: number) => {
      if (count < 0 || pos + count > offsetTableOffset) fail();
    };
    switch (type) {
      case 0x0:
        return marker === 0x09 ? true : marker === 0x08 ? false : null;
      case 0x1: {
        const size = 2 ** (marker & 0x0f);
        const value = readUint(pos, size);
        return value;
      }
      case 0x2: {
        const size = 2 ** (marker & 0x0f);
        need(size);
        const view = new DataView(
          bytes.buffer, bytes.byteOffset + pos, size,
        );
        return size === 4 ? view.getFloat32(0) : view.getFloat64(0);
      }
      case 0x3: {
        need(8);
        const view = new DataView(bytes.buffer, bytes.byteOffset + pos, 8);
        return view.getFloat64(0);
      }
      case 0x4:
        need(length);
        return bytes.slice(pos, pos + length);
      case 0x5: {
        need(length);
        return [...bytes.slice(pos, pos + length)]
          .map((byte) => String.fromCharCode(byte))
          .join('');
      }
      case 0x6: {
        need(length * 2);
        let out = '';
        for (let i = 0; i < length; i += 1) {
          out += String.fromCharCode(readUint(pos + i * 2, 2));
        }
        return out;
      }
      case 0x7: {
        need(length);
        const decoded = bytesToUtf8(bytes.slice(pos, pos + length));
        if (decoded === null) fail();
        return decoded;
      }
      case 0x8:
        return readUint(pos, (marker & 0x0f) + 1);
      case 0xa:
      case 0xc: {
        need(length * refSize);
        const items: unknown[] = [];
        for (let i = 0; i < length; i += 1) {
          items.push(
            parseObject(readUint(pos + i * refSize, refSize), depth + 1),
          );
        }
        return items;
      }
      case 0xd: {
        need(length * refSize * 2);
        const obj: Record<string, unknown> = {};
        for (let i = 0; i < length; i += 1) {
          const key = parseObject(
            readUint(pos + i * refSize, refSize), depth + 1,
          );
          const value = parseObject(
            readUint(pos + (length + i) * refSize, refSize), depth + 1,
          );
          if (typeof key !== 'string') fail();
          Object.defineProperty(obj, key as string, {
            value, writable: true, enumerable: true, configurable: true,
          });
        }
        return obj;
      }
      default:
        return fail();
    }
  };
  return parseObject(topObject, 0);
}

function binaryPlistSpans(text: string): StructuredSecretSpan[] {
  const match = /bplist\d\d/.exec(text);
  if (!match) return [];
  const start = match.index;
  const bytes = Uint8Array.from(
    [...text.slice(start)].map((ch) => ch.charCodeAt(0) & 0xff),
  );
  let parsed: unknown;
  try {
    parsed = parseBinaryPlist(bytes);
  } catch {
    // Magic bplist nhưng hỏng/cắt cụt: fail-closed như nén hỏng.
    return [{ start, end: text.length, replacement: 'null' }];
  }
  return hasNonNullSecretField(parsed)
    ? [{ start, end: text.length, replacement: 'null' }]
    : [];
}

/**
 * mrqc r30 s4: manifest Kubernetes Secret dạng YAML/TOML —
 * kind: Secret (hoặc type kubernetes.io/tls...) cùng tài liệu
 * với khối data/stringData/binaryData (block thụt lề, flow
 * {..} một dòng, section TOML [stringData]) mà khóa con tùy ý
 * nên mapping scanner theo tên khóa không thấy credential.
 * Span là mọi giá trị non-null dưới khối dữ liệu của tài liệu
 * Secret; ConfigMap data, Secret không data và nhật ký nhắc
 * kind=Secret không có khối dữ liệu giữ nguyên.
 */
function k8sTextSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (!/kind|stringData|binaryData/i.test(text)) return [];
  const lines = splitStructuredLines(text);
  // Chia tài liệu theo --- để kind Secret không ghép oan sang
  // ConfigMap ở tài liệu kề.
  const docs: Array<Array<{ line: string; start: number }>> = [[]];
  for (const entry of lines) {
    if (entry.line.trim() === '---') docs.push([]);
    else docs[docs.length - 1].push(entry);
  }
  const spans: StructuredSecretSpan[] = [];
  const valueSpan = (
    entry: { line: string; start: number },
    rawValue: string,
  ) => {
    const core = rawValue.replace(/\s+#.*$/, '');
    const value = core.trim();
    if (value === '' || structuredValueNullish(value, altState)) return;
    const at = entry.line.length - rawValue.length +
      (core.length - core.trimStart().length);
    spans.push({
      start: entry.start + at,
      end: entry.start + at + value.length,
      replacement: 'null',
    });
  };
  for (const doc of docs) {
    const context = doc.some(({ line }) => {
      const kind = /^\s*kind\s*[:=]\s*["']?secret["']?\s*(?:#.*)?$/i.test(line);
      const type = /^\s*type\s*[:=]\s*["']?(kubernetes\.io\/(?:tls|dockerconfigjson|dockercfg|service-account-token|bootstrap-token|basic-auth|ssh-auth))["']?\s*(?:#.*)?$/i.exec(line);
      return kind || type !== null;
    });
    if (!context) continue;
    for (let i = 0; i < doc.length; i += 1) {
      const entry = doc[i];
      const header =
        /^(\s*)(data|stringData|binaryData)\s*[:=]\s*(.*)$/.exec(entry.line) ??
        /^(\s*)\[(data|stringData|binaryData)\]\s*$/.exec(entry.line);
      if (!header) continue;
      const indent = header[1].length;
      const inline = header[3] ?? '';
      if (inline.trim() !== '' && inline.trim() !== '{}') {
        valueSpan(entry, inline);
        continue;
      }
      for (let j = i + 1; j < doc.length; j += 1) {
        const next = doc[j];
        if (next.line.trim() === '') continue;
        const nextIndent = next.line.length - next.line.trimStart().length;
        if (nextIndent <= indent) break;
        if (/^\s*\[[^\]]+\]\s*$/.test(next.line)) break;
        const mapping =
          /^\s*(?:[-*]\s+)?["']?[\p{L}\p{N}_.\-/]+["']?\s*[:=]\s*(.*)$/u.exec(
            next.line,
          );
        if (mapping) valueSpan(next, mapping[1]);
        else valueSpan(next, next.line.trim());
      }
    }
  }
  return spans;
}

/**
 * mrqc r31 s4: container secret-manager dạng YAML/TOML — ngữ cảnh
 * cùng tài liệu (Type: SecureString, id vault.azure.net/secrets,
 * name projects/.../secrets/.../versions hoặc dataCrc32c, dấu
 * lease/request của Vault, kind SealedSecret/encryptedData) với
 * giá trị ở khóa generic/tùy ý (Value/value/payload.data, khối
 * data/encryptedData thụt lề, section TOML [data]/
 * [spec.encryptedData]) mà mapping scanner theo tên khóa không
 * thấy credential. Span là đúng giá trị non-null; parameter
 * String, payload topic, data.data nghiệp vụ thiếu dấu Vault,
 * metadata Vault và nhật ký nhắc SecureString giữ nguyên.
 */
function secretManagerTextSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (
    !/securestring|vault\.azure|secrets\/|encrypteddata|sealedsecret|datacrc32c|request_?id|lease/i.test(
      text,
    )
  ) {
    return [];
  }
  const lines = splitStructuredLines(text);
  const docs: Array<Array<{ line: string; start: number }>> = [[]];
  for (const entry of lines) {
    if (entry.line.trim() === '---') docs.push([]);
    else docs[docs.length - 1].push(entry);
  }
  const spans: StructuredSecretSpan[] = [];
  const valueSpan = (
    entry: { line: string; start: number },
    rawValue: string,
  ) => {
    const core = rawValue.replace(/\s+#.*$/, '');
    const value = core.trim();
    if (value === '' || structuredValueNullish(value, altState)) return;
    const at = entry.line.length - rawValue.length +
      (core.length - core.trimStart().length);
    spans.push({
      start: entry.start + at,
      end: entry.start + at + value.length,
      replacement: 'null',
    });
  };
  const mappingPattern =
    /^(\s*)(?:[-*]\s+)?["']?([\p{L}\p{N}_.\-/]+)["']?\s*[:=]\s*(.*)$/u;
  const unquote = (raw: string): string =>
    raw.replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');

  for (const doc of docs) {
    const mappings = doc
      .map((entry) => {
        const match = mappingPattern.exec(entry.line);
        return match
          ? {
              entry,
              indent: match[1].length,
              key: normalizeSecretKey(match[2]),
              raw: match[3],
              value: unquote(match[3]),
            }
          : null;
      })
      .filter((item) => item !== null);
    const hasKey = (key: string): boolean =>
      mappings.some((item) => item.key === key);
    const ssm = mappings.some(
      (item) =>
        item.key === 'type' && item.value.toLowerCase() === 'securestring',
    );
    const azure = mappings.some(
      (item) =>
        item.key === 'id' &&
        /(?:vault\.azure\.(?:net|cn)|managedhsm\.azure\.net)\/secrets\//i.test(
          item.value,
        ),
    );
    const gcp =
      hasKey('datacrc32c') ||
      mappings.some(
        (item) =>
          item.key === 'name' &&
          item.value.includes('projects/') &&
          /(?:^|\/)secrets\/[^/]+\/versions\/[^/]+/.test(item.value),
      );
    const sealed =
      hasKey('encrypteddata') ||
      mappings.some(
        (item) =>
          item.key === 'kind' &&
          item.value.toLowerCase() === 'sealedsecret',
      ) ||
      doc.some(({ line }) =>
        /^\s*\[[^\]]*encrypteddata\]\s*$/i.test(line),
      );
    const markers = VAULT_MARKER_KEYS.filter((name) => hasKey(name)).length;
    const vault =
      markers >= 2 ||
      ((hasKey('destroyed') || hasKey('deletiontime')) &&
        (hasKey('createdtime') || hasKey('version')));
    if (!ssm && !azure && !gcp && !sealed && !vault) continue;

    for (const item of mappings) {
      if ((ssm || azure) && item.key === 'value') {
        valueSpan(item.entry, item.raw);
      }
      if (gcp && item.key === 'data' && item.raw.trim() !== '') {
        valueSpan(item.entry, item.raw);
      }
    }
    if (!vault && !sealed) continue;
    // Khối data/encryptedData thụt lề (YAML) hoặc section TOML.
    let blockIndent: number | null = null;
    let metadataIndent: number | null = null;
    let sectionBlock = false;
    for (const entry of doc) {
      const section = /^\s*\[([^\]]+)\]\s*$/.exec(entry.line);
      if (section) {
        const name = section[1].trim().toLowerCase();
        sectionBlock =
          (vault && /(?:^|\.)data$/.test(name)) ||
          (sealed && /(?:^|\.)encrypteddata$/.test(name));
        blockIndent = null;
        metadataIndent = null;
        continue;
      }
      const match = mappingPattern.exec(entry.line);
      if (!match) {
        if (
          blockIndent !== null &&
          entry.line.trim() !== '' &&
          entry.line.length - entry.line.trimStart().length > blockIndent &&
          metadataIndent === null
        ) {
          valueSpan(entry, entry.line.trim());
        }
        continue;
      }
      const indent = match[1].length;
      const key = normalizeSecretKey(match[2]);
      const raw = match[3];
      if (metadataIndent !== null && indent > metadataIndent) continue;
      if (metadataIndent !== null && indent <= metadataIndent) {
        metadataIndent = null;
      }
      if (sectionBlock) {
        if (raw.trim() !== '') valueSpan(entry, raw);
        continue;
      }
      if (blockIndent !== null && indent <= blockIndent) {
        blockIndent = null;
      }
      const isBlockHeader =
        (vault && key === 'data') || (sealed && key === 'encrypteddata');
      if (isBlockHeader && blockIndent === null) {
        if (raw.trim() === '' || raw.trim() === '{}') blockIndent = indent;
        else valueSpan(entry, raw);
        continue;
      }
      if (blockIndent !== null && indent > blockIndent) {
        if (key === 'metadata' && raw.trim() === '') {
          metadataIndent = indent;
          continue;
        }
        // Tiêu đề lồng (data.data của KV v2) không phải giá trị.
        if (raw.trim() !== '') valueSpan(entry, raw);
      }
    }
  }
  return spans;
}

/**
 * mrqc r32 s4: descriptor tự khai báo dạng văn bản cấu trúc —
 * YAML/TOML mapping (sensitive/masked/type + value/key cùng khối,
 * cả thứ tự ngược, mục danh sách/section là ranh giới), query/
 * form/logfmt trọn chuỗi (sensitive=true&value=..., cả trong URL)
 * và XML (phần tử anh em sensitive/type + value, thuộc tính
 * marker trên thẻ cha/thẻ tự đóng kèm thuộc tính giá trị).
 * Marker tắt, type lành tính, giá trị null/rỗng và văn xuôi nhắc
 * sensitive/password giữ nguyên; span là đúng giá trị generic.
 */
function descriptorTextSpans(
  text: string,
  altState: AltTextState,
): StructuredSecretSpan[] {
  if (
    !/sensitive|masked|password|secret|concealed|confidential|credential|passphrase|pass\s+phrase|pbkdf2|scrypt|argon2|bcrypt|hkdf|yescrypt|balloon|extra[\s_-]?word/i.test(
      text,
    )
  ) {
    return [];
  }
  const spans: StructuredSecretSpan[] = [];
  const unquote = (raw: string): string =>
    raw.trim().replace(/^["']|["']$/g, '');

  // Mapping nhiều dòng YAML/TOML/INI/env.
  if (/[\r\n\u2028\u2029\u0085]/.test(text)) {
    interface MapEntry {
      doc: number;
      lineIndex: number;
      indent: number;
      listStart: boolean;
      norm: string;
      raw: string;
      start: number;
      end: number;
    }
    const entries: MapEntry[] = [];
    const boundaryLines = new Set<number>();
    const mappingPattern =
      /^(\s*)(-\s+)?["']?([\p{L}\p{N}_.\-/]+)["']?\s*[:=]\s*(.*)$/u;
    let doc = 0;
    splitStructuredLines(text).forEach(({ line, start }, lineIndex) => {
      const trimmed = line.trim();
      if (trimmed === '---') {
        doc += 1;
        boundaryLines.add(lineIndex);
        return;
      }
      if (/^\[[^\]]+\]$/.test(trimmed)) {
        boundaryLines.add(lineIndex);
        return;
      }
      const match = mappingPattern.exec(line);
      if (!match) return;
      const raw = match[4].replace(/\s+#.*$/, '');
      const value = raw.trim();
      const at =
        line.length - match[4].length + (raw.length - raw.trimStart().length);
      entries.push({
        doc,
        lineIndex,
        indent: match[1].length,
        listStart: match[2] !== undefined,
        norm: normalizeSecretKey(match[3]),
        raw: value,
        start: start + at,
        end: start + at + value.length,
      });
    });
    // mrqc r76 s4: xét cả cụm anh em quanh value bằng
    // descriptorSecret (marker bool/type vòng 32 + nhãn
    // passphrase/anh em KDF vòng này) thay vì từng marker
    // đơn, vì ngữ cảnh KDF cần thuật toán + tham số cùng lúc.
    const crossesBoundary = (
      a: MapEntry,
      b: MapEntry,
    ): boolean => {
      const [from, to] = [
        Math.min(a.lineIndex, b.lineIndex),
        Math.max(a.lineIndex, b.lineIndex),
      ];
      for (let line = from + 1; line < to; line += 1) {
        if (boundaryLines.has(line)) return true;
      }
      const minIndent = Math.min(a.indent, b.indent);
      for (const entry of entries) {
        if (entry.lineIndex <= from || entry.lineIndex >= to) continue;
        // Mục danh sách mới hoặc khóa cha thụt lề ít hơn là
        // ranh giới object khác.
        if (entry.listStart || entry.indent < minIndent) return true;
      }
      // Value của mục trước, marker của mục sau: marker mở mục
      // danh sách mới sau value cũng là ranh giới.
      return a.lineIndex < b.lineIndex && b.listStart;
    };
    for (const valueEntry of entries) {
      if (!DESCRIPTOR_VALUE_KEYS.has(valueEntry.norm)) continue;
      if (
        valueEntry.raw === '' ||
        structuredValueNullish(valueEntry.raw, altState)
      ) {
        continue;
      }
      const siblings = entries.filter(
        (entry) =>
          entry.doc === valueEntry.doc &&
          Math.abs(entry.lineIndex - valueEntry.lineIndex) <= 8 &&
          !crossesBoundary(valueEntry, entry),
      );
      if (
        descriptorSecret(
          siblings.map(
            (entry) =>
              [entry.norm, unquote(entry.raw)] as [string, unknown],
          ),
        )
      ) {
        spans.push({
          start: valueEntry.start,
          end: valueEntry.end,
          replacement: 'null',
        });
      }
    }
  }

  // Query/form/logfmt/flow trọn chuỗi, hoặc phần query của URL.
  const pairCandidates: Array<{ body: string; offset: number }> = [];
  const trimmedText = text.trim();
  pairCandidates.push({
    body: trimmedText,
    offset: text.indexOf(trimmedText),
  });
  const queryAt = text.indexOf('?');
  if (queryAt >= 0) {
    const rest = text.slice(queryAt + 1);
    const body = rest.split(/[\s#"'<>]/)[0];
    if (body !== trimmedText) {
      pairCandidates.push({ body, offset: queryAt + 1 });
    }
  }
  for (const { body, offset } of pairCandidates) {
    if (!body.includes('=')) continue;
    const separators = /[&;,]/.test(body) ? /[&;,]/ : /\s+/;
    const segments: Array<{ raw: string; start: number }> = [];
    let cursor = 0;
    for (const raw of body.split(separators)) {
      const at = body.indexOf(raw, cursor);
      segments.push({ raw, start: offset + at });
      cursor = at + raw.length;
    }
    const pairs = segments.map(({ raw, start }) => {
      const match = /^([^\s=&;,]+)=([^\s&;,]*)$/.exec(raw.trim());
      if (!match) return null;
      const lead = raw.length - raw.trimStart().length;
      let key = match[1];
      let value = match[2];
      try {
        key = decodeURIComponent(key.replace(/\+/g, ' '));
        value = decodeURIComponent(value.replace(/\+/g, ' '));
      } catch {
        // Percent không hợp lệ: xét nguyên văn.
      }
      return {
        norm: normalizeSecretKey(key),
        value,
        start: start + lead + match[1].length + 1,
        end: start + lead + match[1].length + 1 + match[2].length,
      };
    });
    if (pairs.length < 2 || pairs.some((pair) => pair === null)) continue;
    const valid = pairs.filter((pair) => pair !== null);
    if (
      !descriptorSecret(
        valid.map((pair) => [pair.norm, pair.value] as [string, unknown]),
      )
    ) {
      continue;
    }
    for (const pair of valid) {
      if (!DESCRIPTOR_VALUE_KEYS.has(pair.norm)) continue;
      if (pair.value === '' || structuredValueNullish(pair.value, altState)) {
        continue;
      }
      spans.push({ start: pair.start, end: pair.end, replacement: 'null' });
    }
  }

  // XML: thuộc tính marker + thuộc tính/phần tử giá trị, phần tử anh em.
  if (text.includes('<')) {
    const innerSpan = (
      raw: string,
      rawOffset: number,
    ): { start: number; end: number } => {
      const lead = raw.length - raw.trimStart().length;
      return {
        start: rawOffset + lead,
        end: rawOffset + lead + raw.trim().length,
      };
    };
    const tagPattern =
      /<([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
    let tagMatch: RegExpExecArray | null;
    while ((tagMatch = tagPattern.exec(text)) !== null) {
      const attrsRaw = tagMatch[2];
      const attrsOffset = tagMatch.index + tagMatch[0].indexOf(attrsRaw);
      const attrs: Array<{
        norm: string;
        value: string;
        start: number;
        end: number;
      }> = [];
      const attrPattern = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let attrMatch: RegExpExecArray | null;
      while ((attrMatch = attrPattern.exec(attrsRaw)) !== null) {
        const value = attrMatch[2] ?? attrMatch[3] ?? '';
        const valueAt =
          attrsOffset + attrMatch.index + attrMatch[0].indexOf(value);
        attrs.push({
          norm: normalizeSecretKey(attrMatch[1]),
          value,
          start: valueAt,
          end: valueAt + value.length,
        });
      }
      const attrEntries = attrs.map(
        (attr) => [attr.norm, attr.value] as [string, unknown],
      );
      const attrsSecret = descriptorSecret(attrEntries);
      // Thẻ cha chỉ mang marker/ngữ cảnh, giá trị ở phần tử con:
      // gate phải cho qua cả khi attrs chưa kèm giá trị generic.
      const contextAttr = attrs.some(
        (attr) =>
          (DESCRIPTOR_BOOL_MARKER_KEYS.has(attr.norm) &&
            descriptorMarkerTruthy(attr.value)) ||
          (DESCRIPTOR_TYPE_KEYS.has(attr.norm) &&
            descriptorTypeMarker(attr.value)) ||
          passphraseLabelMarker(attr.norm, attr.value) ||
          (KDF_ALGO_KEYS.has(attr.norm) &&
            KDF_ALGO_NAMES.some((name) =>
              normalizeSecretKey(attr.value).includes(name),
            )) ||
          attr.norm.includes('passphrase'),
      );
      if (!attrsSecret && !contextAttr) continue;
      if (attrsSecret) {
        for (const attr of attrs) {
          if (
            !DESCRIPTOR_VALUE_KEYS.has(attr.norm) &&
            !attr.norm.includes('extraword')
          ) {
            continue;
          }
          if (
            attr.value === '' ||
            structuredValueNullish(attr.value, altState)
          ) {
            continue;
          }
          spans.push({
            start: attr.start,
            end: attr.end,
            replacement: 'null',
          });
        }
      }
      // Thẻ cha mang marker, phần tử giá trị là con trực tiếp.
      if (tagMatch[3] !== '/') {
        const after = tagMatch.index + tagMatch[0].length;
        const childPattern =
          /<(value|content|data|key|input|material)\b[^>]*>([\s\S]*?)<\/\1\s*>/i;
        const child = childPattern.exec(text.slice(after, after + 1000));
        if (child) {
          const between = text.slice(after, after + child.index);
          if (!/<\/[A-Za-z]/.test(between)) {
            const raw = child[2];
            if (
              raw.trim() !== '' &&
              !structuredValueNullish(raw.trim(), altState) &&
              descriptorSecret([
                ...attrEntries,
                [normalizeSecretKey(child[1]), raw.trim()],
              ])
            ) {
              const rawOffset =
                after + child.index + child[0].indexOf(raw);
              spans.push({
                ...innerSpan(raw, rawOffset),
                replacement: 'null',
              });
            }
          }
        }
      }
    }
    // Phần tử anh em marker/giá trị, cả hai thứ tự, không qua
    // thẻ đóng của phần tử cha.
    interface XmlElement {
      norm: string;
      value: string;
      start: number;
      end: number;
      innerStart: number;
      innerEnd: number;
    }
    const elements: XmlElement[] = [];
    const elementPattern =
      /<([A-Za-z][\w:.-]*)\b[^>]*>([^<]*)<\/\1\s*>/g;
    let elementMatch: RegExpExecArray | null;
    while ((elementMatch = elementPattern.exec(text)) !== null) {
      const norm = normalizeSecretKey(elementMatch[1]);
      const relevant =
        DESCRIPTOR_BOOL_MARKER_KEYS.has(norm) ||
        DESCRIPTOR_TYPE_KEYS.has(norm) ||
        DESCRIPTOR_VALUE_KEYS.has(norm) ||
        // mrqc r76 s4: phần tử nhãn/thuật toán/tham số KDF.
        PASSPHRASE_LABEL_KEYS.has(norm) ||
        norm === 'description' ||
        KDF_ALGO_KEYS.has(norm) ||
        KDF_PARAM_KEYS.has(norm) ||
        norm.includes('passphrase') ||
        // mrqc r77 s4: phần tử extraWord vật liệu.
        norm.includes('extraword');
      if (!relevant) continue;
      const raw = elementMatch[2];
      const rawOffset =
        elementMatch.index + elementMatch[0].indexOf(raw);
      const span = innerSpan(raw, rawOffset);
      elements.push({
        norm,
        value: raw.trim(),
        start: elementMatch.index,
        end: elementMatch.index + elementMatch[0].length,
        innerStart: span.start,
        innerEnd: span.end,
      });
    }
    for (const valueElement of elements) {
      if (
        !DESCRIPTOR_VALUE_KEYS.has(valueElement.norm) &&
        !valueElement.norm.includes('extraword')
      ) {
        continue;
      }
      if (
        valueElement.value === '' ||
        structuredValueNullish(valueElement.value, altState)
      ) {
        continue;
      }
      const siblings = elements.filter((element) => {
        const [from, to] =
          element.end <= valueElement.start
            ? [element.end, valueElement.start]
            : [valueElement.end, element.start];
        if (to - from > 1000) return false;
        // Thẻ đóng của chính các phần tử anh em trung gian
        // không phải ranh giới cha; thẻ đóng khác (</cfg>)
        // vẫn ngăn ghép ngữ cảnh qua object khác.
        const between = text
          .slice(from, to)
          .replace(/<\/([A-Za-z][\w:.-]*)>/g, (whole, name: string) =>
            elements.some(
              (candidate) =>
                candidate.norm === normalizeSecretKey(name),
            )
              ? ''
              : whole,
          );
        return !/<\/[A-Za-z]/.test(between);
      });
      if (
        descriptorSecret(
          siblings.map(
            (element) => [element.norm, element.value] as [string, unknown],
          ),
        )
      ) {
        spans.push({
          start: valueElement.innerStart,
          end: valueElement.innerEnd,
          replacement: 'null',
        });
      }
    }
  }
  return spans;
}

/**
 * mrqc r35 s4: cache span cho chuỗi dài — guard/strip/schema
 * quét cùng HTML toàn văn và các ứng viên giải mã của nó nhiều
 * lượt; hàm thuần theo (text, altState) nên cache bounded an
 * toàn, tránh test HTML r21 timeout khi chạy song song.
 */
const structuredSpansCache = new Map<string, StructuredSecretSpan[]>();

function structuredSecretSpans(
  text: string,
  altState: AltTextState = null,
): StructuredSecretSpan[] {
  if (text.length < 512) return structuredSecretSpansUncached(text, altState);
  const key = `${altState ?? ''}\0${text}`;
  const cached = structuredSpansCache.get(key);
  if (cached !== undefined) return cached;
  const spans = structuredSecretSpansUncached(text, altState);
  if (structuredSpansCache.size >= 256) structuredSpansCache.clear();
  structuredSpansCache.set(key, spans);
  return spans;
}

function structuredSecretSpansUncached(
  text: string,
  altState: AltTextState = null,
): StructuredSecretSpan[] {
  if (text.length > 4_000_000) return [];
  // mrqc r59 s4: URI otpauth TOTP/HOTP — span secret đúng giá
  // trị; vùng giá trị/nhãn email dùng loại span generic đọc mơ
  // hồ vượt quá giá trị (null&issuer=...) và authority trong
  // nhãn email ở bước lọc dưới.
  const otpAuth = otpAuthScan(text, altState);
  const genericSpans = [
    ...jwtAndPemSpans(text),
    // mrqc r37 s4: token vendor tiền tố cố định trần.
    ...vendorTokenSpans(text),
    // mrqc r46 s4: khóa riêng bech32 trần.
    ...bech32SecretSpans(text),
    // mrqc r78 s4: khóa riêng Aptos AIP-80 trần.
    ...aptosPrivateKeySpans(text),
    // mrqc r79 s4: khóa bí mật NEAR trần.
    ...nearSecretSpans(text),
    // mrqc r80 s4: khóa Tailscale trần.
    ...tailscaleSecretSpans(text),
    // mrqc r81 s4: khóa Airtable trần.
    ...airtableSecretSpans(text),
    // mrqc r82 s4: token dịch vụ 1Password trần.
    ...onePasswordServiceTokenSpans(text),
    // mrqc r83 s4: token Doppler đủ họ loại trần.
    ...dopplerSecretSpans(text),
    // mrqc r84 s4: token Pulumi trần.
    ...pulumiSecretSpans(text),
    // mrqc r85 s4: token Supabase trần.
    ...supabaseSecretSpans(text),
    // mrqc r47 s4: khóa khôi phục BitLocker/1Password trần.
    ...recoveryKeySecretSpans(text),
    // mrqc r48 s4: số thẻ thanh toán (PAN) trần.
    ...paymentCardSecretSpans(text),
    // mrqc r49 s4: IBAN trần.
    ...ibanSecretSpans(text),
    // mrqc r50 s4: URI otpauth-migration data=.
    ...otpMigrationSecretSpans(text),
    // mrqc r52 s4: mã QR Wi-Fi WIFI:...;P:...;; trần.
    ...wifiQrSecretSpans(text),
    // mrqc r55 s4: token PASETO v1-v4 local/public trần.
    ...pasetoSecretSpans(text),
    // mrqc r56 s4: khóa Fernet 32 byte urlsafe-base64 trần.
    ...fernetKeySecretSpans(text, altState),
    // mrqc r57 s4: mnemonic BIP39 12-24 từ checksum hợp lệ trần.
    ...bip39MnemonicSecretSpans(text),
    // mrqc r63 s4: share mnemonic SLIP-0039 trần.
    ...slip39ShareSecretSpans(text),
    // mrqc r64 s4: mnemonic Electrum trần.
    ...electrumMnemonicSecretSpans(text),
    // mrqc r65 s4: mnemonic Polyseed trần.
    ...polyseedMnemonicSecretSpans(text),
    // mrqc r66 s4: mnemonic Monero legacy trần.
    ...moneroLegacyMnemonicSecretSpans(text),
    // mrqc r67 s4: mnemonic Algorand (Algo25) trần.
    ...algorandMnemonicSecretSpans(text),
    // mrqc r68 s4: mnemonic TON trần.
    ...tonMnemonicSecretSpans(text),
    // mrqc r69 s4: mnemonic đánh số trần.
    ...numberedMnemonicSecretSpans(text),
    // mrqc r58 s4: authority user:password@host thiếu scheme trần.
    ...bareAuthoritySecretSpans(text, altState),
    // mrqc r60 s4: khóa bí mật Stellar StrKey (secret seed) trần.
    ...stellarSecretSpans(text),
    // mrqc r61 s4: secret tách field dạng cặp/XML văn bản.
    ...splitFieldTextSpans(text),
    // mrqc r62 s4: seed/khóa riêng hex có ngữ cảnh khóa.
    ...hexSeedTextSpans(text),
    // mrqc r33 s4: Authorization/Cookie nhúng trong chuỗi tự do.
    ...embeddedAuthHeaderSpans(text, altState),
    // mrqc r35 s4: cặp tên=giá trị trần/URL query giữa văn xuôi
    // (PGP MESSAGE đã ở jwtAndPemSpans trên).
    ...embeddedPairSpans(text, altState),
    // mrqc r38 s4: token không tiền tố trong path URL.
    ...urlPathSecretSpans(text),
    // mrqc r39 s4: URL webhook/bot mang bí mật trong path/query.
    ...webhookUrlSecretSpans(text),
    // mrqc r40 s4: hash mật khẩu định dạng cố định trần.
    ...passwordHashSecretSpans(text),
    // mrqc r51 s4: verifier SCRAM/SQL Server/ASP.NET trần.
    ...passwordVerifierSecretSpans(text),
    // mrqc r41 s4: dump credential Windows/AD định dạng cố định trần.
    ...windowsDumpSecretSpans(text),
    // mrqc r42 s4: khóa riêng ví crypto định dạng cố định trần.
    ...cryptoWalletSecretSpans(text),
    // mrqc r70 s4: seed XRPL (family/Ed25519/secret numbers) trần.
    ...xrplSeedSecretSpans(text),
    // mrqc r71-r75 s4: khóa bí mật Tezos (edsk/spsk/p2sk/BLsk/esk/BLesk/sask/_sask/mdsk/mdesk/seesk/SLsk/SLesk/B8sk/B8esk) trần.
    ...tezosSecretSpans(text),
    // mrqc r43/r44/r45/r54 s4: container khóa riêng/keystore/
    // blob mã hóa đối xứng/Fernet trần.
    ...privateKeyContainerSecretSpans(text),
    ...(text.includes('<') ? tagSpans(text, 0, altState) : []),
    ...mappingBlockSpans(text, 0, false, altState),
    ...pairListSpans(text, 0, false, altState),
    ...urlQuerySpans(text, 0, altState),
    // mrqc r24 s4: userinfo trong mọi vị trí văn bản (giá trị
    // mapping, href, văn xuôi chứa URL) — trùng span với
    // urlQuerySpans/tagSpans được dedupe theo coveredUntil dưới.
    ...(text.includes('://') ? urlUserinfoSpans(text, altState) : []),
    ...(text.includes('s:') ? phpSerializeSpans(text, altState) : []),
    // mrqc r25 s4: bảng cột-hàng/multipart/SQL — chỉ quét khi có
    // dấu hiệu cấu trúc để văn xuôi thường không tốn chi phí.
    ...(/[\r\n\u2028\u2029\u0085]/.test(text) && /[,;\t|]/.test(text)
      ? tabularSpans(text, altState)
      : []),
    ...(text.includes('<') && /<t[rd]\b/i.test(text)
      ? htmlTableSpans(text, altState)
      : []),
    ...(/content-disposition:/i.test(text)
      ? multipartSpans(text, altState)
      : []),
    ...(/\b(?:insert|select|update|delete)\b/i.test(text)
      ? sqlSpans(text, altState)
      : []),
    // mrqc r26 s4: cặp tên–giá trị gián tiếp dạng văn bản.
    ...indirectTextSpans(text, altState),
    // mrqc r28 s4: JWK dạng văn bản cấu trúc (YAML/query/XML/plist).
    ...jwkTextSpans(text, altState),
    // mrqc r29 s4: plist tổng quát + bảng cột–hàng YAML flow.
    ...plistTextSpans(text, altState),
    ...yamlColumnarSpans(text, altState),
    // mrqc r30 s4: manifest Kubernetes Secret YAML/TOML.
    ...k8sTextSpans(text, altState),
    // mrqc r31 s4: container secret-manager YAML/TOML.
    ...secretManagerTextSpans(text, altState),
    // mrqc r32 s4: descriptor sensitive/masked/type + giá trị generic.
    ...descriptorTextSpans(text, altState),
    ...xmlColumnarSpans(text, altState),
    ...binaryPlistSpans(text),
  ];
  const spans = [
    ...otpAuth.spans,
    ...genericSpans.filter(
      (span) =>
        !otpAuth.valueRanges.some(
          (range) =>
            span.start >= range.start &&
            (span.start < range.end ||
              (range.start === range.end && span.start === range.start)) &&
            span.end > range.end,
        ) &&
        !otpAuth.benignValueRanges.some(
          (range) => span.start >= range.start && span.end <= range.end,
        ) &&
        !otpAuth.labelEmailRanges.some(
          (range) => span.start >= range.start && span.end <= range.end,
        ),
    ),
  ];
  // mrqc r24 s4: span cùng start giữ span ngắn nhất — hợp các
  // cách đọc cặp cho span giá trị dài ngắn khác nhau (token=X,px=0
  // theo ;/& dài hơn theo phẩy), span ngắn là giá trị đúng và
  // phần lành tính sau dấu phân cách được giữ nguyên.
  spans.sort((a, b) => a.start - b.start || a.end - b.end);
  const kept: StructuredSecretSpan[] = [];
  let coveredUntil = -1;
  for (const span of spans) {
    if (span.start < coveredUntil) continue;
    kept.push(span);
    coveredUntil = span.end;
  }
  return kept;
}

function hasStructuredSecret(
  text: string,
  altState: AltTextState = null,
): boolean {
  return structuredSecretSpans(text, altState).length > 0;
}

function stripStructuredText(text: string): string {
  let out = text;
  // mrqc r24 s4: lặp tới khi hết span — văn bản trộn phân cách mơ
  // hồ (a=b;token=X,px=0) strip theo cách đọc phẩy xong vẫn còn
  // bí mật theo cách đọc ;/& (token=null,px=0), lượt sau thay cả
  // span dài đó; ca không mơ hồ xong ngay lượt đầu, phần lành
  // tính giữ nguyên. Trần lượt tránh vòng lặp bất thường.
  for (let round = 0; round < 8; round += 1) {
    const spans = structuredSecretSpans(out);
    if (spans.length === 0) break;
    for (const span of [...spans].reverse()) {
      out = out.slice(0, span.start) + span.replacement + out.slice(span.end);
    }
  }
  return out;
}

/**
 * mrqc r11 s4: lớp mã hóa chuỗi ngoài JSON gốc — URL-encode, HTML
 * entity, base64/base64url, hex, escape \uXXXX — từng không parse
 * được ở gốc nên guard coi như text thường, strip giữ nguyên văn
 * chứa bí mật. Giải mã ứng viên rồi quét/strip đệ quy như một lớp
 * JSON (tính vào giới hạn lớp, vượt thì fail-closed); mã hóa lành
 * tính giữ nguyên văn, bản đã strip mã hóa lại cùng dạng. Base64/
 * hex chỉ xét khi giải ra UTF-8 hợp lệ mở đầu như JSON container/
 * string nên mã/ảnh lành tính không bị đụng.
 */
interface DecodedCandidate {
  decoded: string;
  encode: (stripped: string) => string;
  /** rot13/đảo ngược là cách đọc khác của cùng lớp, không lồng thêm. */
  sameLayer?: 'rot13' | 'reversed';
  /**
   * mrqc r17 s4: nhận diện được định dạng nén/lưu trữ (gzip hỏng,
   * bzip2/xz/zstd/zip...) nhưng không giải mã được nội dung để
   * kiểm chứng — guard báo bí mật, strip null hóa (fail-closed).
   */
  undecodable?: boolean;
}

function bytesToUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** mrqc r13 s4: giải escape \uXXXX/\u{XXXX}/\xXX/octal trong chuỗi. */
function decodeEscapes(value: string): string {
  return value.replace(
    /\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2}|[0-7]{3})/g,
    (whole, body: string) => {
      if (body.startsWith('u{')) {
        const code = Number.parseInt(body.slice(2, -1), 16);
        return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      }
      if (body.startsWith('u')) {
        return String.fromCharCode(Number.parseInt(body.slice(1), 16));
      }
      if (body.startsWith('x')) {
        return String.fromCharCode(Number.parseInt(body.slice(1), 16));
      }
      return String.fromCharCode(Number.parseInt(body, 8));
    },
  );
}

function bytesToUtf16(bytes: Uint8Array, littleEndian: boolean): string | null {
  if (bytes.length % 2 !== 0) return null;
  try {
    return new TextDecoder(littleEndian ? 'utf-16le' : 'utf-16be', { fatal: true })
      .decode(bytes);
  } catch {
    return null;
  }
}

function utf16ToBytes(text: string, littleEndian: boolean): Uint8Array {
  const bytes = new Uint8Array(text.length * 2);
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    bytes[i * 2] = littleEndian ? code & 0xff : code >> 8;
    bytes[i * 2 + 1] = littleEndian ? code >> 8 : code & 0xff;
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array, urlSafe: boolean, padded: boolean): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  let out = btoa(binary);
  if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_');
  if (!padded) out = out.replace(/=+$/, '');
  return out;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function decodeBase32(compact: string): Uint8Array | null {
  const core = compact.replace(/=+$/, '').toUpperCase();
  if (![0, 2, 4, 5, 7].includes(core.length % 8)) return null;
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of core) {
    const digit = BASE32_ALPHABET.indexOf(ch);
    if (digit === -1) return null;
    value = (value << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(bytes);
}

function encodeBase32Bytes(bytes: Uint8Array, padded: boolean, lower: boolean): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  if (padded) out = out.padEnd(Math.ceil(out.length / 8) * 8, '=');
  return lower ? out.toLowerCase() : out;
}

/**
 * mrqc r17 s4: residual vòng 16 — JSON bí mật nén gzip/zlib/raw-
 * deflate rồi base64/hex/base85, base85 (Ascii85/b85) thuần, XOR
 * 1 byte, mã hóa lồng nhau (base64 của base64) từng không giải
 * được nên qua guard/strip nguyên văn. Giải nén đồng bộ thuần JS
 * (lib dùng cả phía client nên không node:zlib); bản strip mã hóa
 * lại bằng deflate stored-block hợp lệ cùng định dạng bọc. Định
 * dạng nén nhận diện được mà không giải được (gzip hỏng, bzip2/
 * xz/zstd/zip/rar/lz4) fail-closed thay vì giữ nguyên văn chưa
 * kiểm chứng; nén lành tính (token:null, []/0/null/false) giữ
 * nguyên văn. mrqc r20 s4: XOR khóa lặp nhiều byte được giải
 * bằng mẫu credential biết trước (xem xorMultiDecodings), gzip
 * nhiều member/nối đuôi/header được quét toàn bộ.
 */
const MAX_INFLATED_LENGTH = 4_000_000;

interface HuffmanTable {
  counts: number[];
  symbols: number[];
}

function buildHuffman(lengths: readonly number[]): HuffmanTable | null {
  const counts = new Array<number>(16).fill(0);
  for (const length of lengths) {
    if (length < 0 || length > 15) return null;
    counts[length] += 1;
  }
  if (counts[0] === lengths.length) return null;
  // Kiểm tra mã không quá tải (oversubscribed) như puff.c.
  let left = 1;
  for (let len = 1; len <= 15; len += 1) {
    left <<= 1;
    left -= counts[len];
    if (left < 0) return null;
  }
  const offsets = new Array<number>(16).fill(0);
  for (let len = 1; len < 15; len += 1) {
    offsets[len + 1] = offsets[len] + counts[len];
  }
  const symbols = new Array<number>(lengths.length - counts[0]).fill(0);
  for (let symbol = 0; symbol < lengths.length; symbol += 1) {
    if (lengths[symbol] !== 0) {
      symbols[offsets[lengths[symbol]]] = symbol;
      offsets[lengths[symbol]] += 1;
    }
  }
  return { counts, symbols };
}

const DEFLATE_LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
  35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
];
const DEFLATE_LENGTH_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
  3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DEFLATE_DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
  257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
  8193, 12289, 16385, 24577,
];
const DEFLATE_DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6,
  7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];

/**
 * Giải nén DEFLATE (RFC 1951) từ `start`; null khi hỏng/vượt trần.
 * mrqc r20 s4: trả cả vị trí byte ngay sau stream để caller thấy
 * member/đuôi nối sau stream đầu (gzip nhiều member, zlib/deflate
 * nối đuôi) thay vì bỏ qua phần còn lại chưa kiểm chứng.
 */
function inflateDeflateWithEnd(
  bytes: Uint8Array,
  start = 0,
): { data: Uint8Array; end: number } | null {
  let bitPos = start * 8;
  const totalBits = bytes.length * 8;
  const readBits = (count: number): number => {
    let value = 0;
    for (let i = 0; i < count; i += 1) {
      if (bitPos >= totalBits) return -1;
      value |= ((bytes[bitPos >> 3] >> (bitPos & 7)) & 1) << i;
      bitPos += 1;
    }
    return value;
  };
  const decodeSymbol = (table: HuffmanTable): number => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len <= 15; len += 1) {
      const bit = readBits(1);
      if (bit < 0) return -1;
      code |= bit;
      const count = table.counts[len];
      if (code - first < count) return table.symbols[index + (code - first)];
      index += count;
      first = (first + count) << 1;
      code <<= 1;
    }
    return -1;
  };
  const out: number[] = [];
  for (;;) {
    const bfinal = readBits(1);
    const btype = readBits(2);
    if (bfinal < 0 || btype < 0 || btype === 3) return null;
    if (btype === 0) {
      bitPos = Math.ceil(bitPos / 8) * 8;
      const bytePos = bitPos / 8;
      if (bytePos + 4 > bytes.length) return null;
      const len = bytes[bytePos] | (bytes[bytePos + 1] << 8);
      const nlen = bytes[bytePos + 2] | (bytes[bytePos + 3] << 8);
      if (len !== (nlen ^ 0xffff)) return null;
      if (bytePos + 4 + len > bytes.length) return null;
      if (out.length + len > MAX_INFLATED_LENGTH) return null;
      for (let i = 0; i < len; i += 1) out.push(bytes[bytePos + 4 + i]);
      bitPos = (bytePos + 4 + len) * 8;
    } else {
      let litTable: HuffmanTable | null;
      let distTable: HuffmanTable | null;
      if (btype === 1) {
        const litLengths = [
          ...new Array<number>(144).fill(8),
          ...new Array<number>(112).fill(9),
          ...new Array<number>(24).fill(7),
          ...new Array<number>(8).fill(8),
        ];
        litTable = buildHuffman(litLengths);
        distTable = buildHuffman(new Array<number>(30).fill(5));
      } else {
        const hlit = readBits(5);
        const hdist = readBits(5);
        const hclen = readBits(4);
        if (hlit < 0 || hdist < 0 || hclen < 0) return null;
        const order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
        const codeLengths = new Array<number>(19).fill(0);
        for (let i = 0; i < hclen + 4; i += 1) {
          const length = readBits(3);
          if (length < 0) return null;
          codeLengths[order[i]] = length;
        }
        const codeTable = buildHuffman(codeLengths);
        if (!codeTable) return null;
        const lengths: number[] = [];
        const total = hlit + 257 + hdist + 1;
        while (lengths.length < total) {
          const symbol = decodeSymbol(codeTable);
          if (symbol < 0) return null;
          if (symbol < 16) {
            lengths.push(symbol);
          } else if (symbol === 16) {
            if (lengths.length === 0) return null;
            const repeat = readBits(2);
            if (repeat < 0) return null;
            const prev = lengths[lengths.length - 1];
            for (let i = 0; i < repeat + 3; i += 1) lengths.push(prev);
          } else if (symbol === 17) {
            const repeat = readBits(3);
            if (repeat < 0) return null;
            for (let i = 0; i < repeat + 3; i += 1) lengths.push(0);
          } else {
            const repeat = readBits(7);
            if (repeat < 0) return null;
            for (let i = 0; i < repeat + 11; i += 1) lengths.push(0);
          }
        }
        if (lengths.length !== total) return null;
        litTable = buildHuffman(lengths.slice(0, hlit + 257));
        distTable = buildHuffman(lengths.slice(hlit + 257));
        // Một mã khoảng cách duy nhất độ dài 0/1 vẫn hợp lệ khi
        // block không dùng khoảng cách; buildHuffman trả null cho
        // bảng toàn 0 nên chỉ chặn khi thật sự cần dùng dưới đây.
        if (!litTable) return null;
      }
      if (!litTable) return null;
      for (;;) {
        const symbol = decodeSymbol(litTable);
        if (symbol < 0) return null;
        if (symbol < 256) {
          out.push(symbol);
          if (out.length > MAX_INFLATED_LENGTH) return null;
          continue;
        }
        if (symbol === 256) break;
        if (symbol > 285 || !distTable) return null;
        const lengthIndex = symbol - 257;
        const lengthExtra = readBits(DEFLATE_LENGTH_EXTRA[lengthIndex]);
        if (lengthExtra < 0) return null;
        const length = DEFLATE_LENGTH_BASE[lengthIndex] + lengthExtra;
        const distSymbol = decodeSymbol(distTable);
        if (distSymbol < 0 || distSymbol > 29) return null;
        const distExtra = readBits(DEFLATE_DIST_EXTRA[distSymbol]);
        if (distExtra < 0) return null;
        const dist = DEFLATE_DIST_BASE[distSymbol] + distExtra;
        if (dist > out.length) return null;
        if (out.length + length > MAX_INFLATED_LENGTH) return null;
        for (let i = 0; i < length; i += 1) {
          out.push(out[out.length - dist]);
        }
      }
    }
    if (bfinal === 1) {
      return { data: Uint8Array.from(out), end: Math.ceil(bitPos / 8) };
    }
  }
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

/** DEFLATE stored-block: hợp lệ, không nén, đủ để mã hóa lại bản strip. */
function deflateStored(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  let offset = 0;
  do {
    const chunk = bytes.slice(offset, offset + 65535);
    const final = offset + chunk.length >= bytes.length;
    out.push(final ? 1 : 0, chunk.length & 0xff, chunk.length >> 8,
      ~chunk.length & 0xff, (~chunk.length >> 8) & 0xff);
    for (const byte of chunk) out.push(byte);
    offset += chunk.length;
  } while (offset < bytes.length);
  return Uint8Array.from(out);
}

type CompressedFormat = 'gzip' | 'zlib' | 'deflate';

function compressBytes(bytes: Uint8Array, format: CompressedFormat): Uint8Array {
  const body = deflateStored(bytes);
  if (format === 'deflate') return body;
  if (format === 'zlib') {
    const adler = adler32(bytes);
    return Uint8Array.from([
      0x78, 0x01, ...body,
      (adler >>> 24) & 0xff, (adler >>> 16) & 0xff,
      (adler >>> 8) & 0xff, adler & 0xff,
    ]);
  }
  const crc = crc32(bytes);
  const size = bytes.length >>> 0;
  return Uint8Array.from([
    0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 0xff, ...body,
    crc & 0xff, (crc >> 8) & 0xff, (crc >> 16) & 0xff, (crc >> 24) & 0xff,
    size & 0xff, (size >> 8) & 0xff, (size >> 16) & 0xff, (size >> 24) & 0xff,
  ]);
}

const ARCHIVE_MAGICS: readonly (readonly number[])[] = [
  [0x42, 0x5a, 0x68], // bzip2 BZh
  [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00], // xz
  [0x28, 0xb5, 0x2f, 0xfd], // zstd
  [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], // 7z
  [0x50, 0x4b, 0x03, 0x04], // zip
  [0x50, 0x4b, 0x05, 0x06],
  [0x50, 0x4b, 0x07, 0x08],
  [0x52, 0x61, 0x72, 0x21], // rar
  [0x04, 0x22, 0x4d, 0x18], // lz4 frame
];

interface DecompressedBytes {
  format: CompressedFormat;
  data: Uint8Array;
  /**
   * mrqc r20 s4: byte còn lại sau stream đầu + trailer — member
   * gzip/zlib/deflate thứ hai, JSON plain nối đuôi hoặc rác chưa
   * kiểm chứng từng bị bỏ qua khi member đầu lành tính.
   */
  trailing: Uint8Array;
  /** Trường header gzip (FEXTRA/FNAME/FCOMMENT) dạng latin1. */
  headerText: string;
}

/**
 * Nhận diện + giải nén byte: gzip/zlib theo magic (hỏng thì
 * undecodable fail-closed), định dạng lưu trữ khác undecodable,
 * raw-deflate chỉ thử khi không magic (hỏng thì không phải nén).
 * mrqc r20 s4: header gzip và đuôi sau trailer được trả ra để
 * caller quét như một phần nội dung (tên file/comment chứa JSON
 * bí mật, member thứ hai chứa bí mật từng lọt); thiếu trailer
 * gzip/zlib là undecodable vì không xác định được điểm nối đuôi.
 */
function decompressBytes(
  bytes: Uint8Array,
): DecompressedBytes | 'undecodable' | null {
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (bytes.length < 18 || bytes[2] !== 8) return 'undecodable';
    const flg = bytes[3];
    if (flg & 0xe0) return 'undecodable'; // bit dự trữ phải bằng 0
    let offset = 10;
    const headerParts: string[] = [];
    const headerTextOf = (part: Uint8Array) =>
      bytesToUtf8(part) ??
      [...part].map((byte) => String.fromCharCode(byte)).join('');
    if (flg & 0x04) {
      if (offset + 2 > bytes.length) return 'undecodable';
      const extraLength = bytes[offset] | (bytes[offset + 1] << 8);
      if (offset + 2 + extraLength > bytes.length) return 'undecodable';
      headerParts.push(headerTextOf(bytes.slice(offset + 2, offset + 2 + extraLength)));
      offset += 2 + extraLength;
    }
    for (const flag of [0x08, 0x10]) {
      if (flg & flag) {
        const start = offset;
        while (offset < bytes.length && bytes[offset] !== 0) offset += 1;
        if (offset >= bytes.length) return 'undecodable';
        headerParts.push(headerTextOf(bytes.slice(start, offset)));
        offset += 1;
      }
    }
    if (flg & 0x02) offset += 2;
    if (offset >= bytes.length) return 'undecodable';
    const inflated = inflateDeflateWithEnd(bytes, offset);
    if (inflated === null || bytes.length - inflated.end < 8) {
      return 'undecodable';
    }
    return {
      format: 'gzip',
      data: inflated.data,
      trailing: bytes.slice(inflated.end + 8),
      headerText: headerParts.filter((part) => part !== '').join('\n'),
    };
  }
  if (
    bytes.length >= 2 &&
    (bytes[0] & 0x0f) === 8 &&
    ((bytes[0] << 8) | bytes[1]) % 31 === 0
  ) {
    // mrqc r22 s4: CINFO (nibble cao byte đầu) > 7 là header zlib
    // không hợp lệ theo RFC 1950 — mã hex/base64 lành tính tình
    // cờ khớp checksum từng bị coi là zlib hỏng fail-closed oan.
    // Vẫn thử inflate (nội dung giải được vẫn xét như cũ), chỉ
    // không fail-closed khi không giải được; header hợp lệ
    // CINFO <= 7 giữ nguyên undecodable vòng 17/20.
    const plausibleZlib = bytes[0] >> 4 <= 7;
    if (bytes[1] & 0x20) {
      if (plausibleZlib) return 'undecodable'; // cần từ điển ngoài
    } else {
      const inflated = inflateDeflateWithEnd(bytes, 2);
      if (inflated !== null && bytes.length - inflated.end >= 4) {
        return {
          format: 'zlib',
          data: inflated.data,
          trailing: bytes.slice(inflated.end + 4),
          headerText: '',
        };
      }
      if (plausibleZlib) return 'undecodable';
    }
  }
  if (ARCHIVE_MAGICS.some((magic) => magic.every((byte, i) => bytes[i] === byte))) {
    return 'undecodable';
  }
  if (bytes.length >= 8 && bytes.length <= 2_000_000) {
    const inflated = inflateDeflateWithEnd(bytes);
    if (inflated !== null && inflated.data.length > 0) {
      return {
        format: 'deflate',
        data: inflated.data,
        trailing: bytes.slice(inflated.end),
        headerText: '',
      };
    }
  }
  return null;
}

const ASCII85_ALPHABET = Array.from(
  { length: 85 },
  (_, i) => String.fromCharCode(33 + i),
).join('');
const B85_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';
// mrqc r20 s4: Z85 (ZeroMQ) là biến thể base85 thứ ba — bảng chữ
// khác Ascii85/b85 nên chuỗi Z85 chứa bí mật từng không giải được.
const Z85_ALPHABET =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#';

function decodeBase85(compact: string, alphabet: string): Uint8Array | null {
  let text = compact;
  if (alphabet === ASCII85_ALPHABET) {
    // 'z' = 4 byte 0, 'y' = 4 dấu cách (biến thể Ascii85).
    text = text.replace(/z/g, '!!!!!').replace(/y/g, () =>
      encodeBase85(Uint8Array.from([32, 32, 32, 32]), alphabet));
  }
  if (text.length < 2 || text.length % 5 === 1) return null;
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i += 5) {
    const group = text.slice(i, i + 5);
    const padded = group.padEnd(5, alphabet[84]);
    let value = 0;
    for (const ch of padded) {
      const digit = alphabet.indexOf(ch);
      if (digit === -1) return null;
      value = value * 85 + digit;
    }
    if (group.length === 5 && value > 0xffffffff) return null;
    const capped = Math.min(value, 0xffffffff);
    const groupBytes = [
      Math.floor(capped / 0x1000000) & 0xff,
      Math.floor(capped / 0x10000) & 0xff,
      Math.floor(capped / 0x100) & 0xff,
      capped & 0xff,
    ];
    bytes.push(...groupBytes.slice(0, group.length === 5 ? 4 : group.length - 1));
  }
  return Uint8Array.from(bytes);
}

function encodeBase85(bytes: Uint8Array, alphabet: string): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const chunk = bytes.slice(i, i + 4);
    const padded = new Uint8Array(4);
    padded.set(chunk);
    let value =
      padded[0] * 0x1000000 + padded[1] * 0x10000 + padded[2] * 0x100 + padded[3];
    const digits: string[] = [];
    for (let d = 0; d < 5; d += 1) {
      digits.unshift(alphabet[value % 85]);
      value = Math.floor(value / 85);
    }
    out += chunk.length === 4 ? digits.join('') : digits.slice(0, chunk.length + 1).join('');
  }
  return out;
}

function xorByteArray(bytes: Uint8Array, key: number): Uint8Array {
  return Uint8Array.from(bytes, (byte) => byte ^ key);
}

function xorMultiByteArray(bytes: Uint8Array, key: readonly number[]): Uint8Array {
  return Uint8Array.from(bytes, (byte, i) => byte ^ key[i % key.length]);
}

/**
 * mrqc r20 s4: XOR khóa lặp nhiều byte — residual vòng 17. Khóa
 * không biết trước nhưng JSON bí mật chứa mẫu credential biết
 * trước (`"token":`, `"password":`...): với độ dài
 * khóa L không vượt độ dài mẫu, mẫu ở một vị trí bất kỳ suy ra
 * toàn bộ khóa (kiểm nhất quán ở các vị trí trùng residue, ký tự
 * mở/đóng JSON ở hai đầu). Chỉ nhận bản giải parse được JSON
 * strict object/array nên dữ liệu
 * lành tính không bị báo oan; JSON lành tính XOR khóa lặp chứa
 * token:null giải ra đúng bản lành tính nên guard không chặn.
 * Trần 16K đơn vị để quét mẫu không bùng nổ trên payload lớn;
 * khóa dài hơn mẫu credential dài nhất hiện diện (vd khóa 12 byte
 * chỉ có "token":) vẫn là residual.
 */
const XOR_MULTI_CREDENTIAL_NAMES = [
  'authorization', 'privateKey', 'passphrase', 'credential',
  'accessKey', 'password', 'matKhau', 'apiKey', 'session', 'cookie',
  'bearer', 'secret', 'token', 'passwd', 'hmac', 'jwt', 'pwd',
  // mrqc r23 s4: tên exact ngắn như pwd/jwt — JSON {"otp":...}
  // XOR khóa lặp suy khóa từ mẫu này, bản otp:null lành tính
  // giải ra đúng bản gốc nên không chặn oan.
  'nonce', 'csrf', 'xsrf', 'totp', 'salt', 'otp', 'mfa', 'pin',
] as const;
const XOR_MULTI_PATTERNS: readonly string[] =
  XOR_MULTI_CREDENTIAL_NAMES.map((name) => `"${name}":`);
const XOR_MULTI_MAX_UNITS = 16_384;

interface XorMultiDecoding {
  plain: number[];
  key: number[];
}

function xorMultiDecodings(units: ArrayLike<number>): XorMultiDecoding[] {
  const out: XorMultiDecoding[] = [];
  if (units.length < 16 || units.length > XOR_MULTI_MAX_UNITS) return out;
  // Bản thân đã là JSON strict thì không xét cách đọc XOR thay thế
  // (tránh ứng viên giả biến dạng JSON lành tính + tiết kiệm quét).
  let firstUnit = 0;
  while (
    firstUnit < units.length &&
    (units[firstUnit] === 0x20 || units[firstUnit] === 0x09 ||
      units[firstUnit] === 0x0a || units[firstUnit] === 0x0d)
  ) {
    firstUnit += 1;
  }
  if (units[firstUnit] === 0x7b || units[firstUnit] === 0x5b) {
    let text = '';
    for (let i = 0; i < units.length; i += 8192) {
      const chunk: number[] = [];
      for (let j = i; j < Math.min(i + 8192, units.length); j += 1) {
        chunk.push(units[j]);
      }
      text += String.fromCharCode(...chunk);
    }
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed !== null && typeof parsed === 'object') return out;
    } catch {
      // Không phải JSON plain: xét tiếp XOR khóa lặp.
    }
  }
  const seenKeys = new Set<string>();
  const openerKeys = new Set(
    ['{', '[', ' ', '\t', '\n', '\r'].map((ch) => units[0] ^ ch.charCodeAt(0)),
  );
  for (let keyLength = 2; keyLength <= 16; keyLength += 1) {
    // mrqc r21 s4: điều kiện nhất quán residue tương đương tìm
    // chuỗi diff của mẫu trong chuỗi diff của dữ liệu — dùng
    // indexOf gốc thay vòng lặp mọi offset×mẫu×độ dài khóa, vốn
    // làm HTML toàn văn ~13KB mất vài giây ở mỗi cửa guard/strip
    // dù không phải XOR. Điều kiện chấp nhận phía dưới giữ nguyên.
    let diffText = '';
    for (let i = 0; i + keyLength < units.length; i += 8192) {
      const chunk: number[] = [];
      const end = Math.min(i + 8192, units.length - keyLength);
      for (let j = i; j < end; j += 1) chunk.push(units[j] ^ units[j + keyLength]);
      diffText += String.fromCharCode(...chunk);
    }
    for (const pattern of XOR_MULTI_PATTERNS) {
      if (pattern.length < keyLength) continue;
      const patternCodes = [...pattern].map((ch) => ch.charCodeAt(0));
      const diffPattern = patternCodes
        .slice(0, pattern.length - keyLength)
        .map((code, i) => String.fromCharCode(code ^ patternCodes[i + keyLength]))
        .join('');
      const offsets: number[] = [];
      if (diffPattern === '') {
        for (let offset = 0; offset + pattern.length <= units.length; offset += 1) {
          offsets.push(offset);
        }
      } else {
        let at = diffText.indexOf(diffPattern);
        while (at !== -1) {
          if (at + pattern.length <= units.length) offsets.push(at);
          at = diffText.indexOf(diffPattern, at + 1);
        }
      }
      for (const offset of offsets) {
        // Ký tự mở JSON suy ra khóa residue 0: lọc sớm hầu hết vị trí.
        const openerIndex = (keyLength - (offset % keyLength)) % keyLength;
        if (openerIndex < pattern.length) {
          const openerKey = units[offset + openerIndex] ^ patternCodes[openerIndex];
          if (!openerKeys.has(openerKey)) continue;
        }
        // Nhất quán ở vị trí trùng residue trước khi dựng khóa.
        let consistent = true;
        for (let i = 0; i + keyLength < pattern.length; i += 1) {
          if (
            (units[offset + i] ^ units[offset + i + keyLength]) !==
            (patternCodes[i] ^ patternCodes[i + keyLength])
          ) {
            consistent = false;
            break;
          }
        }
        if (!consistent) continue;
        const key = new Array<number>(keyLength).fill(-1);
        for (let i = 0; i < pattern.length; i += 1) {
          const keyByte = units[offset + i] ^ patternCodes[i];
          if (keyByte > 255) {
            consistent = false;
            break;
          }
          key[(offset + i) % keyLength] = keyByte;
        }
        if (!consistent || key.includes(-1)) continue;
        // Khóa toàn một byte là XOR 1 byte đã xét ở nhánh riêng.
        if (key.every((byte) => byte === key[0])) continue;
        const keyId = key.join(',');
        if (seenKeys.has(keyId)) continue;
        seenKeys.add(keyId);
        // mrqc r21 s4: kiểm ký tự đóng/điều khiển trực tiếp trên
        // đơn vị gốc trước khi dựng bản giải — dựng plain O(n) cho
        // mọi offset ứng viên làm HTML toàn văn ~13KB mất vài giây
        // (O(n²)) dù không phải XOR. Điều kiện chấp nhận giữ nguyên.
        let lastIndex = units.length - 1;
        while (lastIndex > 0) {
          const unit = units[lastIndex] ^ key[lastIndex % keyLength];
          if (unit !== 0x20 && unit !== 0x09 && unit !== 0x0a && unit !== 0x0d) {
            break;
          }
          lastIndex -= 1;
        }
        const last = units[lastIndex] ^ key[lastIndex % keyLength];
        if (last !== 0x7d && last !== 0x5d) continue;
        let hasControl = false;
        for (let i = 0; i < units.length; i += 1) {
          const unit = units[i] ^ key[i % keyLength];
          if (unit < 0x20 && unit !== 0x09 && unit !== 0x0a && unit !== 0x0d) {
            hasControl = true;
            break;
          }
        }
        if (hasControl) continue;
        const plain = Array.from(
          { length: units.length },
          (_, i) => units[i] ^ key[i % keyLength],
        );
        let text = '';
        for (let i = 0; i < plain.length; i += 8192) {
          text += String.fromCharCode(...plain.slice(i, i + 8192));
        }
        // Chỉ JSON strict: bản giải lỏng của JSON/text lành tính
        // tình cờ thành container rác chứa mẫu credential không
        // phải lớp mã hóa thật (báo oan + strip biến dạng dữ liệu).
        let accepted = false;
        try {
          const parsed: unknown = JSON.parse(text);
          accepted = parsed !== null && typeof parsed === 'object';
        } catch {
          accepted = false;
        }
        if (accepted) out.push({ plain, key });
      }
    }
  }
  return out;
}

/** Chuỗi giải mã còn là một lớp mã hóa nữa (base64 của base64...). */
function hasEncodedLayer(text: string): boolean {
  const compact = text.trim().replace(/\s+/g, '');
  if (compact.startsWith('<~')) return true;
  // mrqc r21 s4: data-URI và hex phân cách là lớp mã hóa nữa.
  if (/^data:[^,]*,/i.test(compact)) return true;
  if (/^(?:0x)?[0-9A-Fa-f]{2}(?:[:,-](?:0x)?[0-9A-Fa-f]{2}){7,}$/.test(compact)) {
    return true;
  }
  if (
    compact.length >= 12 &&
    compact.length % 4 !== 1 &&
    /^[A-Za-z0-9+/=_-]+$/.test(compact)
  ) {
    return true;
  }
  if (compact.length >= 16 && /^[A-Za-z2-7]+={0,6}$/.test(compact)) return true;
  // Base85 của JSON gần như luôn chứa dấu câu ngoài chữ-số; chuỗi
  // chữ-số thuần đã xét ở nhánh base64/base32, không xét thêm
  // base85 để tránh bùng nổ ứng viên rác đệ quy.
  if (
    compact.length >= 8 &&
    /[^A-Za-z0-9]/.test(compact) &&
    [...compact].every((ch) => B85_ALPHABET.includes(ch) || Z85_ALPHABET.includes(ch) || ch === 'z')
  ) {
    return true;
  }
  return /%[0-9A-Fa-f]{2}|&(#\d+|#x[0-9A-Fa-f]+|[A-Za-z]+);|\\(u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2})/.test(
    text,
  );
}

interface ByteDecoding {
  text: string;
  encode: (stripped: string) => Uint8Array;
  undecodable?: boolean;
}

/**
 * Mọi cách đọc byte thành text JSON/mã hóa: UTF-8/UTF-16, nén
 * gzip/zlib/deflate (đệ quy nén lồng), XOR 1 byte (khóa suy từ
 * byte mở JSON hoặc magic nén sau XOR). Chỉ nhận bản đọc mở đầu
 * như JSON hoặc còn lớp mã hóa, nên byte ảnh/mã lành tính không
 * bị đụng; định dạng nén không giải được là undecodable.
 */
function decodeByteCandidates(bytes: Uint8Array, depth = 0): ByteDecoding[] {
  const out: ByteDecoding[] = [];
  const acceptable = (text: string) =>
    looksLikeJsonContainerOrString(text) ||
    embeddedJsonSegments(text).segments.length > 0 ||
    // mrqc r21 s4: byte giải ra XML/YAML/query chứa bí mật cũng là
    // ứng viên (base64/gzip của container phi-JSON từng không giải).
    hasStructuredSecret(text);
  // mrqc r22 s4: khóa XOR suy từ magic nén là giả thuyết ÉP hai
  // byte đầu thành gzip/zlib cho mọi chuỗi byte đủ dài — mã định
  // danh lành tính (GUID/hex/base64/mảng byte) tình cờ inflate
  // được một đoạn rồi còn đuôi rác từng thành ứng viên
  // undecodable, làm guard fail-closed oan cả màn người dùng/
  // nhật ký (hồi quy vòng 21) và strip null hóa chính GUID. Chỉ
  // giữ undecodable của giả thuyết XOR-nén khi nội dung giải nén/
  // đuôi/header thật sự chứa JSON/container/lớp mã hóa kiểm
  // chứng được (kể cả nén lồng nhận diện chắc chắn); không có
  // nội dung như vậy thì không có bằng chứng đây là XOR-nén thật.
  // Nén nhận diện trực tiếp từ magic gốc (không qua XOR) giữ
  // nguyên fail-closed như vòng 17/20.
  // Bằng chứng phải mạnh hơn acceptable() (chỉ xét ký tự mở đầu:
  // bản inflate rác 1 byte "'" từng đủ "chứng thực" giả thuyết):
  // JSON parse được thành container/chuỗi bọc container, đoạn
  // JSON nhúng, hoặc container cấu trúc chứa bí mật.
  const corroboratingText = (text: string, layers = 0): boolean => {
    if (hasStructuredSecret(text)) return true;
    if (embeddedJsonSegments(text).segments.length > 0) return true;
    try {
      const parsed: unknown = JSON.parse(text.trimStart());
      if (parsed !== null && typeof parsed === 'object') return true;
      return (
        typeof parsed === 'string' &&
        layers < 3 &&
        corroboratingText(parsed, layers + 1)
      );
    } catch {
      return false;
    }
  };
  const partCorroborates = (part: Uint8Array, budget: number): boolean => {
    if (part.length === 0 || budget < 0) return false;
    const text = bytesToUtf8(part);
    if (text !== null && corroboratingText(text)) return true;
    const nested = decompressBytes(part);
    if (
      nested !== null &&
      nested !== 'undecodable' &&
      nested.format !== 'deflate' &&
      compressedCorroborates(nested, budget - 1)
    ) {
      return true;
    }
    return decodeByteCandidates(part, depth + 1).some(
      (candidate) =>
        !candidate.undecodable && corroboratingText(candidate.text),
    );
  };
  const compressedCorroborates = (
    compressed: DecompressedBytes,
    budget: number,
  ): boolean =>
    budget >= 0 &&
    (corroboratingText(compressed.headerText) ||
      partCorroborates(compressed.data, budget) ||
      partCorroborates(compressed.trailing, budget));
  const pushText = (inner: Uint8Array, encodeInner: (b: Uint8Array) => Uint8Array) => {
    // mrqc r29 s4: binary plist không phải UTF-8 hợp lệ nên ứng
    // viên text thường không sinh — đọc latin1 khi có magic
    // bplist và nội dung chứa bí mật, bản strip mã hóa lại cùng
    // dạng bọc ngoài; bplist lành tính không sinh ứng viên.
    if (
      inner.length >= 40 &&
      inner[0] === 0x62 && inner[1] === 0x70 && inner[2] === 0x6c &&
      inner[3] === 0x69 && inner[4] === 0x73 && inner[5] === 0x74 &&
      inner[6] >= 0x30 && inner[6] <= 0x39 &&
      inner[7] >= 0x30 && inner[7] <= 0x39
    ) {
      const latin1 = [...inner]
        .map((byte) => String.fromCharCode(byte))
        .join('');
      if (hasStructuredSecret(latin1)) {
        out.push({
          text: latin1,
          encode: (s) => encodeInner(new TextEncoder().encode(s)),
        });
        return;
      }
    }
    let utf16Found = false;
    for (const littleEndian of [true, false]) {
      const decoded = bytesToUtf16(inner, littleEndian);
      if (decoded !== null && acceptable(decoded)) {
        utf16Found = true;
        out.push({
          text: decoded,
          encode: (s) => encodeInner(utf16ToBytes(s, littleEndian)),
        });
      }
    }
    const decoded = bytesToUtf8(inner);
    if (decoded === null || (utf16Found && decoded.includes('\0'))) return;
    if (acceptable(decoded)) {
      out.push({
        text: decoded,
        encode: (s) => encodeInner(new TextEncoder().encode(s)),
      });
      return;
    }
    // Mã hóa lồng (base64 của base64/gzip...): giải tiếp lớp trong
    // ngay tại đây với trần độ sâu, chỉ giữ ứng viên lá là JSON —
    // không đẩy text mã hóa mơ hồ lên walk gây bùng nổ đệ quy.
    if (
      depth < 5 &&
      decoded.length >= 12 &&
      !/\s/.test(decoded.trim()) &&
      hasEncodedLayer(decoded)
    ) {
      for (const candidate of decodeCandidates(decoded, depth + 1)) {
        // Chỉ giữ ứng viên lá là JSON/không giải được, bỏ ứng viên
        // biến đổi text mơ hồ (URL/HTML/escape của rác giải mã).
        if (
          !candidate.undecodable &&
          !looksLikeJsonContainerOrString(candidate.decoded) &&
          embeddedJsonSegments(candidate.decoded).segments.length === 0 &&
          !hasStructuredSecret(candidate.decoded)
        ) {
          continue;
        }
        out.push({
          text: candidate.decoded,
          undecodable: candidate.undecodable,
          encode: (s) =>
            encodeInner(new TextEncoder().encode(candidate.encode(s))),
        });
      }
    }
  };
  pushText(bytes, (b) => b);
  if (depth >= 4) return out;
  const compressed = decompressBytes(bytes);
  if (compressed === 'undecodable') {
    out.push({ text: '', encode: () => bytes, undecodable: true });
  } else if (compressed !== null) {
    const inner = decodeByteCandidates(compressed.data, depth + 1);
    // mrqc r20 s4: đuôi sau stream đầu (member thứ hai/JSON nối
    // đuôi/rác) và header gzip là một phần nội dung phải quét —
    // member đầu lành tính không còn che member sau chứa bí mật.
    // Đệm 0/khoảng trắng ở đuôi là padding, không phải nội dung.
    const hasTrailing = compressed.trailing.some(
      (byte) => byte !== 0 && byte !== 0x09 && byte !== 0x0a &&
        byte !== 0x0d && byte !== 0x20,
    );
    if (!hasTrailing && compressed.headerText === '') {
      if (inner.length === 0 && compressed.data.length === 0) {
        // Member rỗng (vd BGZF EOF) lành tính: ứng viên rỗng để
        // member nối đuôi không bị coi là không giải được.
        out.push({
          text: '',
          encode: (s) => compressBytes(new TextEncoder().encode(s), compressed.format),
        });
      }
      for (const candidate of inner) {
        out.push({
          text: candidate.text,
          undecodable: candidate.undecodable,
          encode: (s) => compressBytes(candidate.encode(s), compressed.format),
        });
      }
    } else {
      let innerCandidates = inner;
      if (innerCandidates.length === 0) {
        const text = bytesToUtf8(compressed.data);
        if (text !== null) {
          innerCandidates = [{
            text,
            encode: (s) => new TextEncoder().encode(s),
          }];
        }
      }
      const trailingCandidates = hasTrailing
        ? decodeByteCandidates(compressed.trailing, depth + 1)
        : [{ text: '', encode: () => compressed.trailing }];
      const headerSecretHint = /[{[]/.test(compressed.headerText);
      if (
        innerCandidates.length === 0 ||
        trailingCandidates.length === 0 ||
        innerCandidates.some((candidate) => candidate.undecodable) ||
        trailingCandidates.some((candidate) => candidate.undecodable)
      ) {
        // Nội dung nhị phân + header lành tính (tên file) giữ
        // nguyên như cũ; còn lại không kiểm chứng được thì
        // fail-closed (gzip/zlib nhận diện chắc chắn, raw-deflate
        // chỉ khi bản giải đầu thật là JSON/lớp mã hóa).
        const identified =
          compressed.format !== 'deflate' || inner.length > 0;
        const binaryBenignHeader =
          innerCandidates.length === 0 && !hasTrailing && !headerSecretHint;
        if (identified && !binaryBenignHeader) {
          out.push({ text: '', encode: () => bytes, undecodable: true });
        }
      } else {
        for (const innerCandidate of innerCandidates) {
          for (const trailingCandidate of trailingCandidates) {
            const combined = [
              compressed.headerText,
              innerCandidate.text,
              trailingCandidate.text,
            ].filter((part) => part !== '').join('\n');
            out.push({
              text: combined,
              encode: (s) =>
                compressBytes(new TextEncoder().encode(s), compressed.format),
            });
          }
        }
      }
    }
    // Raw-deflate thử trên mọi byte: chỉ giữ khi bản giải thật sự
    // là JSON/lớp mã hóa (pushText/đệ quy đã lọc), tránh báo oan
    // byte lành tính tình cờ inflate được thành rác.
  }
  // XOR 1 byte: khóa suy từ byte đầu (bỏ trắng) khớp ký tự mở
  // JSON; bản giải phải parse được JSON/là nén giải được mới nhận.
  let first = 0;
  while (first < bytes.length && bytes[first] <= 0x20) first += 1;
  if (first < bytes.length && bytes.length >= 4) {
    const keys = new Set<number>();
    for (const target of [0x7b, 0x5b, 0x22, 0x27, 0x60]) {
      const key = bytes[first] ^ target;
      if (key !== 0) keys.add(key);
    }
    // XOR trên gzip/zlib: khóa suy từ magic nén hai byte đầu.
    if (first === 0 && bytes.length >= 2) {
      const gzipKey = bytes[0] ^ 0x1f;
      if (gzipKey !== 0 && (bytes[1] ^ gzipKey) === 0x8b) keys.add(gzipKey);
      const zlibKey = bytes[0] ^ 0x78;
      if (
        zlibKey !== 0 &&
        (((bytes[0] ^ zlibKey) << 8) | (bytes[1] ^ zlibKey)) % 31 === 0
      ) {
        keys.add(zlibKey);
      }
    }
    for (const key of keys) {
      const plain = xorByteArray(bytes, key);
      const hasCompressionMagic =
        (plain[0] === 0x1f && plain[1] === 0x8b) ||
        ((plain[0] & 0x0f) === 8 && ((plain[0] << 8) | plain[1]) % 31 === 0);
      const innerCompressed = hasCompressionMagic ? decompressBytes(plain) : null;
      if (innerCompressed !== null && innerCompressed !== 'undecodable') {
        // mrqc r20 s4: nén có đuôi/header đi đường generic để
        // phần nối đuôi không bị bỏ khi mã hóa lại bản strip.
        const generic =
          innerCompressed.headerText !== '' ||
          innerCompressed.trailing.some((byte) => byte !== 0);
        const candidates = generic
          ? decodeByteCandidates(plain, depth + 1)
          : decodeByteCandidates(innerCompressed.data, depth + 1);
        // mrqc r22 s4: undecodable từ giả thuyết XOR-nén chỉ giữ
        // khi nội dung kiểm chứng được (xem partCorroborates).
        const corroborated =
          !candidates.some((candidate) => candidate.undecodable) ||
          candidates.some(
            (candidate) =>
              !candidate.undecodable && corroboratingText(candidate.text),
          ) ||
          compressedCorroborates(innerCompressed, 5);
        for (const candidate of candidates) {
          if (candidate.undecodable && !corroborated) continue;
          out.push({
            text: candidate.text,
            undecodable: candidate.undecodable,
            encode: generic
              ? (s) => xorByteArray(candidate.encode(s), key)
              : (s) =>
                  xorByteArray(
                    compressBytes(candidate.encode(s), innerCompressed.format),
                    key,
                  ),
          });
        }
        continue;
      }
      const decoded = bytesToUtf8(plain);
      if (decoded === null || !looksLikeJsonContainerOrString(decoded)) continue;
      let parseable = false;
      try {
        const parsed: unknown = JSON.parse(decoded.trimStart());
        parseable = parsed !== null && typeof parsed === 'object';
      } catch {
        // Chỉ JSON strict: bản XOR của text lành tính tình cờ
        // parse lỏng được thành container rác không phải lớp mã hóa.
        parseable = false;
      }
      if (parseable) {
        out.push({
          text: decoded,
          encode: (s) => xorByteArray(new TextEncoder().encode(s), key),
        });
      }
    }
  }
  // mrqc r20 s4: XOR khóa lặp nhiều byte trên JSON (mẫu credential
  // biết trước suy khóa) và trên gzip/zlib khóa 2–3 byte (magic nén
  // suy khóa). Bản strip mã hóa lại cùng khóa lặp.
  for (const decoding of xorMultiDecodings(bytes)) {
    const text = bytesToUtf8(Uint8Array.from(decoding.plain));
    if (text === null) continue;
    const key = decoding.key;
    out.push({
      text,
      encode: (s) => xorMultiByteArray(new TextEncoder().encode(s), key),
    });
  }
  if (bytes.length >= 18) {
    const magicKeys: number[][] = [];
    const gzipKey2 = [bytes[0] ^ 0x1f, bytes[1] ^ 0x8b];
    if ((bytes[2] ^ gzipKey2[0]) === 8) magicKeys.push(gzipKey2);
    magicKeys.push([bytes[0] ^ 0x1f, bytes[1] ^ 0x8b, bytes[2] ^ 8]);
    for (const second of [0x01, 0x5e, 0x9c, 0xda]) {
      magicKeys.push([bytes[0] ^ 0x78, bytes[1] ^ second]);
    }
    const seenMagicKeys = new Set<string>();
    for (const key of magicKeys) {
      if (key.every((byte) => byte === key[0])) continue;
      const keyId = key.join(',');
      if (seenMagicKeys.has(keyId)) continue;
      seenMagicKeys.add(keyId);
      const plain = xorMultiByteArray(bytes, key);
      const innerCompressed = decompressBytes(plain);
      if (innerCompressed === null || innerCompressed === 'undecodable') continue;
      const candidates = decodeByteCandidates(plain, depth + 1);
      // mrqc r22 s4: khóa ở đây ÉP magic nén nên undecodable
      // (inflate được một đoạn + đuôi rác) chưa đủ bằng chứng —
      // chỉ giữ khi nội dung giải nén/đuôi/header kiểm chứng
      // được là JSON/container/mã hóa, tránh chặn oan GUID/mã
      // định danh lành tính (hồi quy vòng 21).
      const corroborated =
        !candidates.some((candidate) => candidate.undecodable) ||
        candidates.some(
          (candidate) =>
            !candidate.undecodable && corroboratingText(candidate.text),
        ) ||
        compressedCorroborates(innerCompressed, 5);
      for (const candidate of candidates) {
        if (candidate.undecodable && !corroborated) continue;
        out.push({
          text: candidate.text,
          undecodable: candidate.undecodable,
          encode: (s) => xorMultiByteArray(candidate.encode(s), key),
        });
      }
    }
  }
  return out;
}

function decodeCandidates(value: string, depth = 0): DecodedCandidate[] {
  const out: DecodedCandidate[] = [];
  // Trần lớp mã hóa lồng khi sinh ứng viên (gzip/base64 lồng nhau
  // giải trước ở decodeByteCandidates): vượt trần fail-closed.
  if (depth > 5) {
    return [{ decoded: '', encode: () => value, undecodable: true }];
  }
  if (/%[0-9A-Fa-f]{2}/.test(value)) {
    try {
      const decoded = decodeURIComponent(value);
      if (decoded !== value) {
        out.push({ decoded, encode: (s) => encodeURIComponent(s) });
      }
    } catch {
      // % không hợp lệ trong text thường: không phải lớp mã hóa.
    }
  }
  // mrqc r13 s4: %uXXXX (unicode URL-encode kiểu cũ).
  if (/%u[0-9A-Fa-f]{4}/i.test(value)) {
    const decoded = value.replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)));
    if (decoded !== value) {
      out.push({
        decoded,
        encode: (s) => s.split('').map((ch) =>
          (/[^\x20-\x7e]/.test(ch) || '"\\{}[]'.includes(ch)
            ? `%u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`
            : ch)).join(''),
      });
    }
  }
  // mrqc r13 s4: HTML entity named mở rộng + thiếu dấu ; cuối.
  if (/&(#\d+|#x[0-9A-Fa-f]+|quot|amp|lt|gt|apos|tab|newline|colon|sol|bsol|comma|period|semi|equals|lpar|rpar|lsqb|rsqb|lcub|rcub|excl|num|dollar|percnt|ast|plus|hyphen|lowbar|grave|vert|tilde|circ|quest|commat);?/i.test(value)) {
    const decoded = decodeHtmlEntities(value);
    if (decoded !== value) {
      out.push({
        decoded,
        encode: (s) => s
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;'),
      });
    }
  }
  // mrqc r13 s4: escape \xXX/\u{XXXX}/octal ngoài \uXXXX vòng 11.
  if (/\\(u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|x[0-9A-Fa-f]{2}|[0-7]{3})/.test(value)) {
    const decoded = decodeEscapes(value);
    if (decoded !== value) {
      out.push({
        decoded,
        encode: (s) => [...s]
          .map((ch) => (/[^\x20-\x7e]/.test(ch) || ch === '"' || ch === '\\'
            ? `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`
            : ch))
          .join(''),
      });
    }
  }
  // mrqc r13 s4: quoted-printable (=7B=22token...) và chuỗi lồng
  // NUL kiểu UTF-16 đọc như UTF-8 ({\0"token"\0...}).
  if (/(^|[^=])=[0-9A-Fa-f]{2}/.test(value)) {
    const bytes: number[] = [];
    // mrqc r21 s4: cache byte UTF-8 theo ký tự — TextEncoder cho
    // từng ký tự của HTML toàn văn (flag=false cũng khớp =fa) rất
    // chậm dù cuối cùng không phải quoted-printable thật.
    const charBytes = new Map<string, Uint8Array>();
    for (let i = 0; i < value.length; i += 1) {
      if (value[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(value.slice(i + 1, i + 3))) {
        bytes.push(Number.parseInt(value.slice(i + 1, i + 3), 16));
        i += 2;
      } else if (value[i] === '=' && (value[i + 1] === '\n' || value[i + 1] === '\r')) {
        while (value[i + 1] === '\n' || value[i + 1] === '\r') i += 1;
      } else if (value.charCodeAt(i) < 128) {
        bytes.push(value.charCodeAt(i));
      } else {
        let encoded = charBytes.get(value[i]);
        if (!encoded) {
          encoded = new TextEncoder().encode(value[i]);
          charBytes.set(value[i], encoded);
        }
        for (const byte of encoded) bytes.push(byte);
      }
    }
    const decoded = bytesToUtf8(Uint8Array.from(bytes));
    if (
      decoded !== null &&
      (looksLikeJsonContainerOrString(decoded) ||
        embeddedJsonSegments(decoded).segments.length > 0 ||
        hasStructuredSecret(decoded))
    ) {
      out.push({
        decoded,
        encode: (s) => [...new TextEncoder().encode(s)]
          .map((byte) => `=${byte.toString(16).toUpperCase().padStart(2, '0')}`)
          .join(''),
      });
    }
  }
  if (value.includes('\0')) {
    const decoded = value.replace(/\0/g, '');
    if (decoded !== value && looksLikeJsonContainerOrString(decoded)) {
      out.push({
        decoded,
        encode: (s) => (s === '' ? s : `${s.split('').join('\0')}\0`),
      });
    }
  }
  // mrqc r13 s4: rot13/đảo ngược của JSON — ứng viên chỉ khi bản
  // giải mở đầu như JSON; vòng ping-pong rot13/đảo ngược chặn bằng
  // tập chuỗi tổ tiên ở guard/strip, không đệ quy vô hạn.
  const rot13Decoded = rot13Text(value);
  if (
    rot13Decoded !== value &&
    (looksLikeJsonContainerOrString(rot13Decoded) ||
      // mrqc r21 s4: rot13/đảo ngược của YAML/XML/query bí mật.
      // mrqc r24 s4: xét theo altState để dạng bất biến theo rot13
      // (URL userinfo) với mật khẩu null/ahyy lành tính không sinh
      // ứng viên làm strip biến null thành ahyy.
      hasStructuredSecret(rot13Decoded, 'rot13'))
  ) {
    out.push({ decoded: rot13Decoded, encode: (s) => rot13Text(s), sameLayer: 'rot13' });
  }
  const reversedDecoded = [...value].reverse().join('');
  if (
    reversedDecoded !== value &&
    (looksLikeJsonContainerOrString(reversedDecoded) ||
      hasStructuredSecret(reversedDecoded, 'reversed'))
  ) {
    out.push({
      decoded: reversedDecoded,
      encode: (s) => [...s].reverse().join(''),
      sameLayer: 'reversed',
    });
  }
  const compact = value.trim().replace(/\s+/g, '');
  // mrqc r13/r17 s4: byte base64/hex/base32/base85 còn có thể là
  // UTF-16LE/BE, nén gzip/zlib/deflate, XOR 1 byte, hoặc một lớp
  // mã hóa nữa của JSON — decodeByteCandidates liệt kê mọi cách
  // đọc, bản strip mã hóa lại đúng dạng bọc ngoài.
  const pushByteCandidates = (
    bytes: Uint8Array,
    encodeBytes: (bytes: Uint8Array) => string,
  ) => {
    for (const candidate of decodeByteCandidates(bytes, depth)) {
      out.push({
        decoded: candidate.text,
        undecodable: candidate.undecodable,
        encode: (s) => encodeBytes(candidate.encode(s)),
      });
    }
  };
  if (
    compact.length >= 12 &&
    compact.length <= 4_000_000 &&
    /^[A-Za-z0-9+/=_-]+$/.test(compact) &&
    compact.length % 4 !== 1
  ) {
    try {
      const urlSafe = /[-_]/.test(compact);
      const padded = compact.endsWith('=');
      const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
      const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
      pushByteCandidates(bytes, (b) => bytesToBase64(b, urlSafe, padded));
    } catch {
      // Không phải base64 hợp lệ: text thường.
    }
  }
  // mrqc r20 s4: hex ngắn ({"pwd":1} là 18 ký tự hex) từng dưới
  // ngưỡng 24 nên không được giải; hạ xuống 12, ứng viên vẫn chỉ
  // nhận khi byte giải ra là JSON/nén/XOR của JSON.
  if (
    compact.length >= 12 &&
    compact.length <= 4_000_000 &&
    compact.length % 2 === 0 &&
    /^[0-9A-Fa-f]+$/.test(compact)
  ) {
    const bytes = new Uint8Array(compact.length / 2);
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Number.parseInt(compact.slice(i * 2, i * 2 + 2), 16);
    }
    pushByteCandidates(bytes, (b) =>
      [...b].map((byte) => byte.toString(16).padStart(2, '0')).join(''));
  }
  // mrqc r13/r17 s4: base32 (RFC 4648, một case hoa hoặc thường,
  // có/không padding) — chuỗi base64 mixed-case không phải base32.
  if (
    compact.length >= 16 &&
    compact.length <= 4_000_000 &&
    (/^[A-Z2-7]+={0,6}$/.test(compact) || /^[a-z2-7]+={0,6}$/.test(compact))
  ) {
    const bytes = decodeBase32(compact);
    if (bytes !== null) {
      const padded = compact.endsWith('=');
      const lower = compact === compact.toLowerCase();
      pushByteCandidates(bytes, (b) => encodeBase32Bytes(b, padded, lower));
    }
  }
  // mrqc r17 s4: base85 — Ascii85 (có/không <~ ~>, 'z'/'y') và
  // b85 RFC 1924; thử cả hai bảng chữ, chỉ nhận khi byte giải ra
  // là JSON/nén/XOR của JSON nên mã lành tính không bị đụng.
  const delimited85 = /^<~([\s\S]*?)~>$/.exec(value.trim());
  const body85 = delimited85 ? delimited85[1].replace(/\s+/g, '') : compact;
  if (
    body85.length >= 8 &&
    body85.length <= 4_000_000 &&
    (delimited85 !== null || /[^A-Za-z0-9]/.test(body85)) &&
    // Dạng base64 thuần đã xét ở nhánh base64; base85 thật của
    // JSON gần như luôn chứa ký tự ngoài bảng base64.
    !(
      delimited85 === null &&
      /^[A-Za-z0-9+/=_-]+$/.test(body85) &&
      body85.length % 4 !== 1
    )
  ) {
    for (const alphabet of [ASCII85_ALPHABET, B85_ALPHABET, Z85_ALPHABET]) {
      const inAlphabet = [...body85].every(
        (ch) =>
          alphabet.includes(ch) ||
          (alphabet === ASCII85_ALPHABET && (ch === 'z' || ch === 'y')),
      );
      if (!inAlphabet) continue;
      const bytes = decodeBase85(body85, alphabet);
      if (bytes === null) continue;
      pushByteCandidates(bytes, (b) => {
        const encoded = encodeBase85(b, alphabet);
        return delimited85 ? `<~${encoded}~>` : encoded;
      });
    }
  }
  // mrqc r17 s4: XOR 1 byte trên chính chuỗi (không bọc base64/
  // hex) — khóa suy từ ký tự đầu khớp ký tự mở JSON, bản giải
  // phải parse được JSON mới nhận nên text lành tính giữ nguyên.
  const trimmedValue = value.trimStart();
  if (trimmedValue.length >= 4 && trimmedValue.length <= 4_000_000) {
    const firstCode = trimmedValue.charCodeAt(0);
    const keys = new Set<number>();
    for (const target of [0x7b, 0x5b, 0x22, 0x27, 0x60]) {
      const key = firstCode ^ target;
      if (key !== 0 && key < 256) keys.add(key);
    }
    for (const key of keys) {
      const decoded = [...trimmedValue]
        .map((ch) => String.fromCharCode(ch.charCodeAt(0) ^ key))
        .join('');
      if (!looksLikeJsonContainerOrString(decoded)) continue;
      let parseable = false;
      try {
        const parsed: unknown = JSON.parse(decoded.trimStart());
        parseable = parsed !== null && typeof parsed === 'object';
      } catch {
        // Chỉ JSON strict: bản XOR của text lành tính tình cờ
        // parse lỏng được thành container rác không phải lớp mã hóa.
        parseable = false;
      }
      if (parseable) {
        out.push({
          decoded,
          encode: (s) =>
            [...s].map((ch) => String.fromCharCode(ch.charCodeAt(0) ^ key)).join(''),
        });
      }
    }
  }
  // mrqc r20 s4: XOR khóa lặp nhiều byte trên chính chuỗi (đơn vị
  // UTF-16, khóa byte lặp) — cùng mẫu credential biết trước như
  // nhánh byte, bản strip mã hóa lại cùng khóa.
  if (trimmedValue.length >= 16) {
    const units = Array.from(
      { length: trimmedValue.length },
      (_, i) => trimmedValue.charCodeAt(i),
    );
    for (const decoding of xorMultiDecodings(units)) {
      const key = decoding.key;
      let decoded = '';
      for (let i = 0; i < decoding.plain.length; i += 8192) {
        decoded += String.fromCharCode(...decoding.plain.slice(i, i + 8192));
      }
      out.push({
        decoded,
        encode: (s) =>
          Array.from({ length: s.length }, (_, i) =>
            String.fromCharCode(s.charCodeAt(i) ^ key[i % key.length]),
          ).join(''),
      });
    }
  }
  // mrqc r21 s4: data-URI toàn chuỗi bọc JSON/XML/YAML (base64
  // hoặc percent/plain) từng không giải được vì dấu :;, ngoài bảng
  // base64. Ảnh data:image lành tính giải ra byte không phải
  // JSON/container bí mật nên không thành ứng viên, giữ nguyên văn.
  const dataUri = /^data:([^,]*),([\s\S]*)$/i.exec(value.trim());
  if (dataUri) {
    const prefix = `data:${dataUri[1]},`;
    const params = dataUri[1].split(';').map((part) => part.trim().toLowerCase());
    if (params.includes('base64')) {
      const body = dataUri[2].replace(/\s+/g, '');
      if (
        body.length >= 12 &&
        body.length % 4 !== 1 &&
        /^[A-Za-z0-9+/=_-]+$/.test(body)
      ) {
        try {
          const normalized = body.replace(/-/g, '+').replace(/_/g, '/');
          const binary = atob(
            normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='),
          );
          const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
          pushByteCandidates(bytes, (b) => `${prefix}${bytesToBase64(b, false, true)}`);
        } catch {
          // Không phải base64 hợp lệ: text thường.
        }
      }
    } else {
      let decoded = dataUri[2];
      try {
        decoded = decodeURIComponent(dataUri[2]);
      } catch {
        // Percent không hợp lệ: xét bản plain.
      }
      if (decoded !== value.trim()) {
        out.push({
          decoded,
          encode: (s) => `${prefix}${encodeURIComponent(s)}`,
        });
      }
    }
  }
  // mrqc r21 s4: hex phân cách (:,-,0x,) và base58 của JSON/
  // container bí mật. Địa chỉ MAC/ngày tháng/mã lành tính giải ra
  // byte không phải JSON nên giữ nguyên văn.
  const trimmed = value.trim();
  const delimitedHexMatch =
    /^(0x)?[0-9A-Fa-f]{2}([:,-])(?:0x)?[0-9A-Fa-f]{2}(?:\2(?:0x)?[0-9A-Fa-f]{2}){6,}$/.exec(
      trimmed,
    );
  if (delimitedHexMatch) {
    const sep = delimitedHexMatch[2];
    const prefix = delimitedHexMatch[1] ?? '';
    const upper = /[A-F]/.test(trimmed) && !/[a-f]/.test(trimmed.replace(/0x/g, ''));
    const bytes = Uint8Array.from(
      trimmed.split(sep).map((part) => Number.parseInt(part.replace(/^0x/i, ''), 16)),
    );
    pushByteCandidates(bytes, (b) =>
      [...b]
        .map((byte) => {
          const hex = byte.toString(16).padStart(2, '0');
          return `${prefix}${upper ? hex.toUpperCase() : hex}`;
        })
        .join(sep),
    );
  }
  if (
    compact.length >= 16 &&
    compact.length <= 1024 &&
    /^[1-9A-HJ-NP-Za-km-z]+$/.test(compact)
  ) {
    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let number = 0n;
    for (const ch of compact) number = number * 58n + BigInt(alphabet.indexOf(ch));
    const decodedBytes: number[] = [];
    while (number > 0n) {
      decodedBytes.unshift(Number(number % 256n));
      number /= 256n;
    }
    for (const ch of compact) {
      if (ch !== '1') break;
      decodedBytes.unshift(0);
    }
    pushByteCandidates(Uint8Array.from(decodedBytes), (b) => {
      let n = 0n;
      for (const byte of b) n = n * 256n + BigInt(byte);
      let encoded = '';
      while (n > 0n) {
        encoded = alphabet[Number(n % 58n)] + encoded;
        n /= 58n;
      }
      for (const byte of b) {
        if (byte !== 0) break;
        encoded = `1${encoded}`;
      }
      return encoded;
    });
  }
  // mrqc r21 s4: Caesar (mọi shift ngoài rot13)/Atbash/ROT47 của
  // JSON/container bí mật. Chỉ nhận ứng viên khi bản giải thật sự
  // chứa khóa bí mật/container bí mật — JSON lành tính dịch chuyển
  // vẫn parse được nhưng không thành ứng viên nên không bùng nổ
  // đệ quy và không chặn oan token:null/[]/0/null/false.
  if (
    trimmedValue.length >= 8 &&
    // Tiền lọc độ dài/hình dạng: HTML toàn văn dài không phải bản
    // dịch chuyển của container ngắn chứa khóa bí mật; ROT47 đổi
    // cả dấu câu nên container ngắn mọi hình dạng đều xét.
    (trimmedValue.length <= 8192 ||
      (trimmedValue.length <= 1_000_000 && /^[{["'`]/.test(trimmedValue)))
  ) {
    const shiftText = (text: string, shift: number) =>
      text.replace(/[a-z]/gi, (ch) => {
        const base = ch <= 'Z' ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + shift) % 26) + base);
      });
    const atbashText = (text: string) =>
      text.replace(/[a-z]/gi, (ch) =>
        String.fromCharCode((ch <= 'Z' ? 155 : 219) - ch.charCodeAt(0)));
    const rot47Text = (text: string) =>
      text.replace(/[!-~]/g, (ch) =>
        String.fromCharCode(33 + ((ch.charCodeAt(0) - 33 + 47) % 94)));
    const alternativeSecret = (decoded: string): boolean => {
      if (decoded === trimmedValue) return false;
      if (
        !/token|password|passwd|pwd|secret|api[-_ ]?key|authorization|cookie|credential|session|bearer|jwt|hmac|passphrase|mat[-_ ]?khau|private[-_ ]?key|access[-_ ]?key|csrf|xsrf|otp|totp|nonce|salt|\bpin\b/i.test(
          decoded,
        )
      ) {
        return false;
      }
      if (hasStructuredSecret(decoded)) return true;
      if (!looksLikeJsonContainerOrString(decoded)) return false;
      try {
        const parsed: unknown = JSON.parse(decoded.trimStart());
        return (
          parsed !== null &&
          typeof parsed === 'object' &&
          jsonTextHasSecretKey(decoded)
        );
      } catch {
        return false;
      }
    };
    for (let shift = 1; shift < 26; shift += 1) {
      if (shift === 13) continue;
      const decoded = shiftText(trimmedValue, shift);
      if (alternativeSecret(decoded)) {
        out.push({
          decoded,
          encode: (s) => shiftText(s, 26 - shift),
        });
      }
    }
    const atbashDecoded = atbashText(trimmedValue);
    if (alternativeSecret(atbashDecoded)) {
      out.push({ decoded: atbashDecoded, encode: (s) => atbashText(s) });
    }
    const rot47Decoded = rot47Text(trimmedValue);
    if (alternativeSecret(rot47Decoded)) {
      out.push({ decoded: rot47Decoded, encode: (s) => rot47Text(s) });
    }
  }
  return out;
}

/**
 * mrqc r11 s4: JSON nhúng trong text tự do (`log {...} hết`, JSON
 * gốc kèm rác phía sau) từng parse lỗi ở gốc nên lọt nguyên văn.
 * Quét một lượt ngăn xếp ngoặc (hai lượt: tôn trọng chuỗi JSON bên
 * trong ngoặc, và đếm ngoặc thuần cho text có dấu ngoặc kép văn
 * xuôi) lấy đoạn cân bằng parse được thành container; đoạn lành
 * tính giữ nguyên văn. Text/đoạn vượt trần quét thì fail-closed
 * khi còn dấu hiệu khóa bí mật, không đệ quy/quét vô hạn.
 */
const MAX_EMBEDDED_TEXT_LENGTH = 1_000_000;
const MAX_EMBEDDED_SEGMENTS = 2048;

interface EmbeddedSegment {
  start: number;
  end: number;
  text: string;
  parsed: unknown;
  /** Cặp key/value parser lỏng ghi lại (bắt khóa trùng); strict = []. */
  pairs: LooseJsonParse['pairs'];
}

function embeddedJsonSegments(
  text: string,
): { segments: EmbeddedSegment[]; overflow: boolean } {
  if (!text.includes('{') && !text.includes('[')) {
    return { segments: [], overflow: false };
  }
  if (text.length > MAX_EMBEDDED_TEXT_LENGTH) {
    return { segments: [], overflow: true };
  }
  const closed: Array<{ start: number; end: number }> = [];
  const unmatched: number[] = [];
  let overflow = false;
  for (const stringAware of [true, false]) {
    const stack: Array<{ ch: string; at: number }> = [];
    // mrqc r12 s4: tôn trọng cả nháy đơn/backtick/smart-quote trong
    // ngoặc — } nằm trong chuỗi một-nháy không đóng đoạn sớm.
    let inStringClose: string | null = null;
    let escaped = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (stringAware && stack.length > 0 && inStringClose !== null) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === inStringClose) inStringClose = null;
        continue;
      }
      if (stringAware && stack.length > 0 && LOOSE_QUOTE_CLOSE[ch]) {
        inStringClose = LOOSE_QUOTE_CLOSE[ch];
        continue;
      }
      if (ch === '{' || ch === '[') {
        stack.push({ ch, at: i });
      } else if (ch === '}' || ch === ']') {
        const top = stack[stack.length - 1];
        if (top && ((top.ch === '{' && ch === '}') || (top.ch === '[' && ch === ']'))) {
          stack.pop();
          if (closed.length >= MAX_EMBEDDED_SEGMENTS) overflow = true;
          else closed.push({ start: top.at, end: i + 1 });
        } else {
          // Ngoặc đóng lệch trong văn xuôi: bỏ ngăn xếp hiện tại để
          // đoạn JSON thật phía sau vẫn tìm được.
          stack.length = 0;
          inStringClose = null;
        }
      }
    }
    for (const open of stack) unmatched.push(open.at);
  }
  // Đoạn ngoài cùng trước (start nhỏ, dài hơn trước); đoạn lồng
  // trong đoạn đã nhận không xét riêng vì bản parse đệ quy đã quét.
  closed.sort((a, b) => a.start - b.start || b.end - a.end);
  const segments: EmbeddedSegment[] = [];
  let coveredUntil = -1;
  for (const seg of closed) {
    if (seg.start < coveredUntil) continue;
    const segText = text.slice(seg.start, seg.end);
    let parsed: unknown;
    let pairs: LooseJsonParse['pairs'] = [];
    try {
      parsed = JSON.parse(segText);
    } catch {
      // mrqc r12 s4: đoạn cân bằng nhưng một-nháy/malformed —
      // parse lỏng toàn đoạn thay vì bỏ qua nguyên văn.
      const loose = parseLooseJsonWhole(segText);
      if (!loose) continue;
      if (loose.overflow) {
        overflow = true;
        continue;
      }
      parsed = loose.value;
      pairs = loose.pairs;
    }
    if (parsed === null || typeof parsed !== 'object') continue;
    segments.push({ ...seg, text: segText, parsed, pairs });
    coveredUntil = seg.end;
  }
  // mrqc r12 s4: đoạn cụt thiếu ngoặc đóng ở cuối text
  // (`lỗi {"token":"x"`) không có đoạn cân bằng — parse lỏng từ
  // ngoặc mở chưa đóng sau vùng đã phủ, chỉ nhận khi có cặp hoàn
  // chỉnh nên văn xuôi có { dở dang lành tính không bị đụng.
  const tailStarts = [...new Set(unmatched)]
    .filter((at) => at >= coveredUntil)
    .sort((a, b) => a - b)
    .slice(0, 64);
  for (const at of tailStarts) {
    const loose = parseLooseJson(text, at);
    if (!loose) continue;
    if (loose.overflow) {
      overflow = true;
      break;
    }
    if (
      loose.entries > 0 &&
      loose.pairs.length > 0 &&
      loose.value !== null &&
      typeof loose.value === 'object'
    ) {
      segments.push({
        start: at,
        end: text.length,
        text: text.slice(at),
        parsed: loose.value,
        pairs: loose.pairs,
      });
      break;
    }
  }
  return { segments, overflow };
}

/** Dấu hiệu khóa bí mật trong text vượt trần quét nhúng (fail-closed). */
function textHasSecretKeyHint(text: string): boolean {
  const folded = foldSecretKey(text.slice(0, MAX_EMBEDDED_TEXT_LENGTH));
  return SECRET_KEY_PARTS.some((part) => folded.includes(part));
}

/**
 * mrqc r14 s4: container mờ không quét được nội dung bằng own-key
 * — Promise/thenable (bí mật chỉ lộ khi consumer await sau kiểm),
 * WeakMap/WeakSet/WeakRef/FinalizationRegistry (internal slot, WeakRef
 * còn trỏ tới object sửa được sau kiểm). Snapshot/strip vòng 12
 * đã fail-closed Promise/WeakMap/WeakSet, nhưng guard đơn lẻ từng
 * trả false và thenable plain-object/WeakRef còn qua schema/strip
 * nguyên vẹn. Nay mọi cửa cùng hợp đồng: không kiểm chứng được
 * thì fail-closed. `then` dữ liệu không phải hàm (chuỗi/0/null/
 * []) không phải thenable nên giữ nguyên; đọc `then` ném lỗi
 * (Proxy/getter) để caller fail-closed như các trap khác.
 *
 * mrqc r15 s4: cùng họ mờ qua giao thức iterator — generator/
 * async-generator object, iterator tự khai {next()}, iterable tự
 * khai {[Symbol.iterator]/[Symbol.asyncIterator]}, iterator
 * built-in (Map.entries()/Array iterator...) và container mờ
 * iterable (URLSearchParams/FormData...) chứa bí mật trong
 * closure/internal slot, không own-key nào để quét, chỉ lộ khi
 * consumer iterate/next() sau kiểm; snapshot từng sao chép nguyên
 * `next`/Symbol.iterator nên schema passthrough cũng lọt. Không
 * tiêu thụ (consume có side-effect, iterator một-lần) để kiểm
 * được nên fail-closed như thenable. Ngoại lệ duy nhất: iterator
 * built-in của container đã được quét phần tử (Array/Map/Set/
 * String wrapper/TypedArray, kể cả subclass không override và
 * arguments mượn Array iterator — phần tử là own-key đã quét);
 * mảng/Map gắn đè Symbol.iterator hoặc gắn `next` hàm, subclass
 * override iterator đều mờ. `next` dữ liệu không phải hàm
 * (chuỗi/0/null/false/[]) giữ nguyên như `then` dữ liệu.
 */
const BUILTIN_ITERATORS: ReadonlySet<unknown> = new Set([
  Array.prototype[Symbol.iterator],
  Map.prototype[Symbol.iterator],
  Set.prototype[Symbol.iterator],
  String.prototype[Symbol.iterator],
  Object.getPrototypeOf(Uint8Array.prototype)[Symbol.iterator],
]);

function isOpaqueContainerOrThenable(value: object): boolean {
  if (
    value instanceof Promise ||
    value instanceof WeakMap ||
    value instanceof WeakSet ||
    (typeof WeakRef !== 'undefined' && value instanceof WeakRef) ||
    (typeof FinalizationRegistry !== 'undefined' &&
      value instanceof FinalizationRegistry) ||
    // mrqc r16 s4: Blob/File + stream — nội dung nằm trong
    // internal slot, chỉ lộ khi consumer text()/đọc stream sau
    // kiểm, own-key không quét được nên mờ như Promise.
    (typeof Blob !== 'undefined' && value instanceof Blob) ||
    (typeof ReadableStream !== 'undefined' && value instanceof ReadableStream) ||
    (typeof WritableStream !== 'undefined' && value instanceof WritableStream) ||
    (typeof TransformStream !== 'undefined' && value instanceof TransformStream) ||
    // mrqc r21 s4: bộ nhớ WASM/cổng tin nhắn/khóa mật mã là
    // container mờ còn sót — nội dung nằm trong internal slot
    // hoặc chỉ lộ khi consumer đọc/nhận tin sau kiểm.
    (typeof WebAssembly !== 'undefined' &&
      value instanceof WebAssembly.Memory) ||
    (typeof MessagePort !== 'undefined' && value instanceof MessagePort) ||
    (typeof BroadcastChannel !== 'undefined' &&
      value instanceof BroadcastChannel) ||
    (typeof CryptoKey !== 'undefined' && value instanceof CryptoKey)
  ) {
    return true;
  }
  const record = value as Record<PropertyKey, unknown>;
  if (typeof record.then === 'function') return true;
  // mrqc r15 s4: giao thức iterator mờ (xem khối chú thích trên).
  if (typeof record.next === 'function') return true;
  if (typeof record[Symbol.asyncIterator] === 'function') return true;
  const iterator = record[Symbol.iterator];
  return typeof iterator === 'function' && !BUILTIN_ITERATORS.has(iterator);
}

/**
 * mrqc r16 s4: Proxy ownKeys nói dối — Reflect.ownKeys là cửa
 * liệt kê duy nhất guard/snapshot dùng, nên ownKeys trap giấu
 * khóa credential khỏi danh sách trong khi get/descriptor/has
 * vẫn lộ bí mật khi consumer đọc trực tiếp theo tên sau kiểm
 * (guard đơn lẻ từng trả false; schema/strip/snapshot chỉ loại
 * thầm field giấu thay vì fail-closed đồng bộ). Không API liệt
 * kê nào bypass được ownKeys trap, nên đối chiếu bằng probe trực
 * tiếp các tên credential phổ biến (kể cả Symbol.for) không nằm
 * trong danh sách đã liệt kê + chỉ số mảng bị giấu: own descriptor
 * tồn tại mà không được liệt kê (kể cả token:null — liệt kê nói
 * dối về khóa credential thì lần đọc sau không kiểm chứng được,
 * khác token:null liệt kê trung thực), credential ảo chỉ get lộ,
 * hoặc phần tử mảng giấu chứa bí mật đều fail-closed. Method tên
 * credential trên prototype (session()/refreshSession) và bí mật
 * null kế thừa/vắng mặt giữ nguyên như cũ; `allowTopKeys` cấp
 * trên cùng (Token hợp lệ) được bỏ qua đúng khóa đó. Residual
 * không đóng được mà vẫn giữ proxy lành tính: khóa tên lành tính
 * bị giấu chứa bí mật lồng, tên credential ngoài danh sách probe,
 * trap đếm lần đọc/ownKeys lật sau mọi lần đối chiếu — snapshot/
 * strip vẫn chốt bản sao nên consumer của hai cửa đó không giữ
 * tham chiếu proxy gốc.
 */
const HIDDEN_CREDENTIAL_PROBE_BASE = [
  'password', 'passwd', 'pwd', 'passphrase', 'secret', 'secretKey',
  'clientSecret', 'token', 'accessToken', 'refreshToken', 'idToken',
  'authToken', 'userToken', 'sessionToken', 'apiKey', 'accessKey',
  'privateKey', 'signingKey', 'encryptionKey', 'masterKey', 'authKey',
  'authorization', 'cookie', 'credential', 'credentials', 'session',
  'sessionId', 'sessionKey', 'bearer', 'jwt', 'hmac', 'userPassword',
  'currentPassword', 'newPassword',
  // mrqc r23 s4: tên exact giấu khỏi ownKeys (otp/pin/csrf...)
  // là credential như token, không còn chỉ probe dạng container.
  'otp', 'otpCode', 'pin', 'pinCode', 'csrf', 'xsrf', 'totp',
  'mfa', 'salt', 'nonce', 'matKhau',
  // mrqc r30 s4: khóa ngắn pass/authCode/derivedKey giấu ownKeys.
  'pass', 'authCode', 'authValue', 'derivedKey',
  // mrqc r50 s4: PresharedKey/psk giấu ownKeys.
  'presharedKey', 'psk',
  // mrqc r53 s4: tên khóa tài nguyên Azure giấu ownKeys.
  'accountKey', 'primaryKey', 'secondaryKey', 'subscriptionKey',
  'sharedAccessSignature',
  // mrqc r38 s4: tên code nhiều từ giấu ownKeys.
  'recoveryCode', 'backupCode', 'verificationCode', 'securityCode',
  'resetCode', 'activationCode', 'pairingCode', 'oneTimeCode',
  'confirmationCode', 'authenticationCode', 'accessCode',
  'passcode', 'seedPhrase', 'recoveryPhrase', 'mnemonic',
  'maKhoiPhuc', 'maDuPhong', 'maXacMinh', 'maKichHoat',
  // mrqc r27 s4: tên credential phi-Anh giấu khỏi ownKeys cũng
  // là credential như token (密码/令牌/비밀번호/пароль...).
  '密码', '令牌', '密钥', '私钥', '验证码', '会话', '凭证',
  'パスワード', 'トークン', '비밀번호', '토큰', 'пароль', 'токен',
  'รหัสผ่าน', 'كلمة المرور', 'كلمةالمرور', 'maXacThuc', 'khoaBiMat',
] as const;

const HIDDEN_CREDENTIAL_PROBE_BASE_KEYS: readonly (string | symbol)[] = (() => {
  const keys = new Set<string | symbol>(SECRET_KEY_PARTS);
  for (const base of HIDDEN_CREDENTIAL_PROBE_BASE) {
    keys.add(base);
    keys.add(base.charAt(0).toUpperCase() + base.slice(1));
    keys.add(base.toUpperCase());
    keys.add(base.toLowerCase());
    keys.add(Symbol.for(base));
  }
  for (const snake of [
    'access_token', 'refresh_token', 'id_token', 'auth_token',
    'api_key', 'secret_key', 'client_secret', 'private_key',
    'session_id', 'user_password', 'access-key', 'api-key',
  ]) {
    keys.add(snake);
  }
  keys.add('APIKey');
  return [...keys];
})();

const HIDDEN_CREDENTIAL_PROBE_KEYS: readonly (string | symbol)[] = (() => {
  const keys = new Set<string | symbol>(HIDDEN_CREDENTIAL_PROBE_BASE_KEYS);
  // mrqc r17 s4: biến thể credential ngoài danh sách vòng 16
  // (myToken/tokenValue/xApiKey/userSecret/apiToken/bearerToken/
  // access_token_value...) từng giấu được khỏi ownKeys mà probe
  // không chạm tới. Sinh biến thể tiền/hậu tố camel + snake cho
  // lõi credential; khóa giấu tên tùy ý ngoài probe vẫn là
  // residual (snapshot/strip chốt bản sao nên an toàn ở hai cửa).
  const cores = [
    'password', 'passwd', 'pwd', 'passphrase', 'secret', 'token',
    'apiKey', 'accessKey', 'privateKey', 'authorization', 'cookie',
    'credential', 'session', 'bearer', 'jwt', 'hmac',
  ];
  const prefixes = [
    'my', 'user', 'app', 'client', 'access', 'refresh',
    'auth', 'private', 'x', 'api',
    // mrqc r20 s4: tiền tố còn sót (currentToken/theToken/
    // adminSecret/rawToken/innerSecret...).
    'current', 'the', 'new', 'old', 'admin', 'system', 'server',
    'master', 'main', 'primary', 'real', 'actual', 'raw', 'inner',
  ];
  const suffixes = [
    'Value', 'Data', 'Key', 'Token', 'Secret', 'Code',
    // mrqc r20 s4: hậu tố còn sót (tokenString/tokenHash/
    // secretInfo/passwordField...).
    'String', 'Text', 'Hash', 'Info', 'Field', 'Param', 'Header',
    'Raw', 'Plain', 'Encrypted',
  ];
  const snakeOf = (name: string) =>
    name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
  for (const core of cores) {
    const capitalized = core.charAt(0).toUpperCase() + core.slice(1);
    for (const prefix of prefixes) {
      const name = `${prefix}${capitalized}`;
      keys.add(name);
      keys.add(snakeOf(name));
    }
    for (const suffix of suffixes) {
      const name = `${core}${suffix}`;
      keys.add(name);
      keys.add(snakeOf(name));
    }
    keys.add(snakeOf(core));
    keys.add(Symbol.for(core));
  }
  for (const base of HIDDEN_CREDENTIAL_PROBE_BASE) {
    for (const suffix of ['Value', 'Data', 'Code']) {
      keys.add(`${base}${suffix}`);
    }
    keys.add(snakeOf(`${base}Value`));
  }
  // mrqc r20 s4: biến thể hai cấp (userAccessToken/appClientSecret),
  // trang trí _/__/$/số nhiều ( _token/__token/$token/tokens/
  // passwords/token2) và tên tiếng Việt (matKhau) từng giấu được
  // khỏi ownKeys mà probe vòng 17 không chạm tới.
  const compoundBases = [
    'accessToken', 'refreshToken', 'authToken', 'sessionToken',
    'clientSecret', 'apiKey', 'userPassword', 'privateKey',
  ];
  for (const base of compoundBases) {
    const capitalized = base.charAt(0).toUpperCase() + base.slice(1);
    for (const prefix of ['my', 'user', 'app', 'client', 'current', 'the', 'raw', 'inner']) {
      keys.add(`${prefix}${capitalized}`);
    }
    for (const suffix of ['Value', 'String', 'Hash', 'Data']) {
      keys.add(`${base}${suffix}`);
    }
  }
  for (const base of [...HIDDEN_CREDENTIAL_PROBE_BASE, ...cores]) {
    keys.add(`_${base}`);
    keys.add(`__${base}`);
    keys.add(`$${base}`);
    keys.add(`${base}_`);
    keys.add(`${base}2`);
    keys.add(`${base}s`);
    keys.add(snakeOf(`_${base}`));
  }
  for (const name of [
    'matKhau', 'mat_khau', 'matkhau', 'MatKhau', 'matKhauCu',
    'matKhauMoi', '_matKhau', 'myMatKhau',
  ]) {
    keys.add(name);
  }
  return [...keys];
})();

/**
 * mrqc r17 s4: khóa chứa tên lành tính bị giấu khỏi ownKeys
 * (data/meta/payload/config/auth/vault...) chứa object bí mật
 * lồng từng qua guard vì probe vòng 16 chỉ chạm tên credential.
 * Khác credential: khóa chứa lành tính bị giấu (px:0/[]/false/
 * null) giữ nguyên, chỉ chặn khi giá trị chứa bí mật non-null
 * hoặc accessor giấu lật giá trị được.
 */
const HIDDEN_CONTAINER_PROBE_BASE_KEYS: readonly string[] = [
  'data', 'meta', 'metadata', 'payload', 'config', 'configuration',
  'auth', 'user', 'account', 'info', 'information', 'detail', 'details',
  'extra', 'extras', 'props', 'state', 'value', 'values', 'content',
  'body', 'header', 'headers', 'settings', 'options', 'params',
  // mrqc r29 s4: phía hàng/cột của bảng cột–hàng bị giấu.
  'rows', 'columns', 'records', 'columnNames', 'fieldNames',
  // mrqc r30 s4: phía ngữ cảnh/dữ liệu của Kubernetes Secret.
  'kind', 'stringData', 'binaryData',
  // mrqc r31 s4: phía container secret-manager bị giấu.
  'spec', 'Spec', 'parameter', 'Parameter', 'parameters', 'Parameters',
  'encryptedData', 'payload', 'Payload',
  'attributes', 'fields', 'record', 'row', 'item', 'result', 'response',
  'request', 'context', 'env', 'environment', 'private', 'internal',
  'hidden', 'cache', 'store', 'vault', 'key', 'keys', 'code', 'login',
  'profile', 'identity', 'principal', 'cert', 'certificate',
  'signature', 'sign', 'hash', 'salt', 'nonce', 'otp', 'pin', 'mfa',
  'totp', 'Data', 'Meta', 'Payload', 'Config', 'Auth', 'User', 'Info',
  'Extra', 'State', 'Value', 'Content', 'Body', 'Headers', 'Settings',
  // mrqc r20 s4: tên chứa cấu trúc còn sót.
  'nested', 'children', 'child', 'wrapper', 'obj', 'object', 'root',
  'node', 'holder', 'container', 'box', 'sub', 'inner', 'raw',
];

const HIDDEN_CONTAINER_PROBE_KEYS: readonly string[] = (() => {
  const keys = new Set<string>(HIDDEN_CONTAINER_PROBE_BASE_KEYS);
  // mrqc r20 s4: biến thể khóa chứa (_data/rawData/innerData/
  // myData/data2/__meta/$payload/dataValue...) từng giấu được
  // khỏi ownKeys mà probe vòng 17 không chạm tới; khóa chứa lành
  // tính bị giấu vẫn giữ nguyên như vòng 17.
  const cores = [
    'data', 'meta', 'payload', 'config', 'auth', 'extra', 'state',
    'value', 'content', 'body', 'headers', 'settings', 'options',
    'params', 'record', 'result', 'context', 'env', 'private',
    'internal', 'hidden', 'cache', 'store', 'vault', 'profile',
    'identity', 'info', 'detail', 'props', 'fields', 'item', 'row',
  ];
  for (const core of cores) {
    const capitalized = core.charAt(0).toUpperCase() + core.slice(1);
    for (const prefix of [
      'raw', 'inner', 'my', 'x', 'sub', 'nested', 'main', 'real',
      'actual', 'current', 'the',
    ]) {
      keys.add(`${prefix}${capitalized}`);
    }
    for (const suffix of ['Value', 'Object', 'Info', 'Data', '2', '_']) {
      keys.add(`${core}${suffix}`);
    }
    keys.add(`_${core}`);
    keys.add(`__${core}`);
    keys.add(`$${core}`);
  }
  return [...keys];
})();

function enumerationHidesSecret(
  value: object,
  enumerated: ReadonlySet<string | symbol>,
  opts: {
    allowTopKeys?: ReadonlySet<string>;
    isTop?: boolean;
    isAltNullish?: (val: unknown) => boolean;
  } = {},
): boolean {
  const record = value as Record<PropertyKey, unknown>;
  // Khóa đã liệt kê nhưng descriptor lệch get: credential bịa
  // không descriptor, descriptor chứa bí mật nhưng get trả
  // null/lành tính (hoặc ngược lại) — snapshot/guard không được
  // chốt theo một mặt rồi để mặt kia lộ bí mật cho consumer.
  for (const key of enumerated) {
    const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
    const credential =
      isCredentialKey(keyName) &&
      !(opts.isTop && opts.allowTopKeys?.has(keyName));
    const desc = Object.getOwnPropertyDescriptor(value, key);
    if (!desc) {
      if (credential) return true;
      continue;
    }
    if ('value' in desc) {
      const val = record[key];
      if (desc.value !== val) {
        if (
          credential &&
          desc.value !== null && desc.value !== undefined &&
          !opts.isAltNullish?.(desc.value)
        ) {
          return true;
        }
        if (hasNonNullSecretField(desc.value) || hasNonNullSecretField(val)) {
          return true;
        }
      }
    }
  }
  // mrqc r28 s4: ownKeys giấu thành viên riêng JWK (d/k/dp...)
  // khi ngữ cảnh kty/hình dạng hiện, hoặc giấu ngữ cảnh
  // (kty/crv/n/e/x/y) khi thành viên riêng hiện — probe trực
  // tiếp đúng các tên đó như credential vòng 16. JWK công khai
  // liệt kê trung thực và d/p/q nghiệp vụ không ngữ cảnh giữ
  // nguyên (probe không thấy descriptor/giá trị giấu).
  {
    const relevant = (name: string): boolean =>
      name === 'kty' ||
      name === '1' ||
      JWK_PRIVATE_MEMBERS.has(name) ||
      JWK_PUBLIC_MEMBERS.has(name) ||
      /^-[1-9]$/.test(name);
    const visible: Array<[string, unknown]> = [];
    for (const key of enumerated) {
      if (typeof key !== 'string' || !relevant(jwkMemberName(key))) {
        continue;
      }
      try {
        visible.push([key, record[key]]);
      } catch {
        return true;
      }
    }
    if (visible.length > 0) {
      const privateNames = jwkContextPrivateNames(visible);
      if (privateNames !== null) {
        const probeNames = [
          'd', 'p', 'q', 'dp', 'dq', 'qi', 'k', 'oth', 'priv',
          'D', 'P', 'Q', 'DP', 'DQ', 'QI', 'K',
          '-1', '-3', '-4', '-5', '-6', '-7', '-8', '-9',
        ];
        for (const name of probeNames) {
          if (enumerated.has(name)) continue;
          if (!privateNames.has(jwkMemberName(name))) continue;
          try {
            if (Object.getOwnPropertyDescriptor(value, name)) return true;
            const val = record[name];
            if (
              val !== null &&
              val !== undefined &&
              typeof val !== 'function' &&
              !opts.isAltNullish?.(val)
            ) {
              return true;
            }
          } catch {
            return true;
          }
        }
      } else if (
        visible.some(
          ([key, val]) =>
            JWK_PRIVATE_MEMBERS.has(jwkMemberName(key)) &&
            val !== null &&
            val !== undefined &&
            !opts.isAltNullish?.(val),
        )
      ) {
        const probed: Array<[string, unknown]> = [...visible];
        for (const name of [
          'kty', 'Kty', 'crv', 'n', 'e', 'x', 'y', 'pub', 'kid', 'alg',
        ]) {
          if (enumerated.has(name)) continue;
          try {
            const desc = Object.getOwnPropertyDescriptor(value, name);
            const val = record[name];
            if (desc || (val !== null && val !== undefined)) {
              probed.push([name, val]);
            }
          } catch {
            return true;
          }
        }
        if (jwkPrivateSecret(probed, opts.isAltNullish)) return true;
      }
    }
  }
  // mrqc r29 s4: ownKeys giấu một phía của bảng cột–hàng (giấu
  // rows khi headers hiện, hoặc giấu headers khi rows hiện) —
  // probe trực tiếp phía còn thiếu như JWK vòng 28; bảng lành
  // tính liệt kê trung thực và headers/rows đơn lẻ giữ nguyên.
  {
    const visible: Array<[string, unknown]> = [];
    for (const key of enumerated) {
      if (typeof key !== 'string' || columnarKeyKind(key) === null) {
        continue;
      }
      try {
        visible.push([key, record[key]]);
      } catch {
        return true;
      }
    }
    if (visible.length > 0) {
      const probed: Array<[string, unknown]> = [...visible];
      for (const name of [
        'headers', 'header', 'columns', 'columnNames', 'fields',
        'fieldNames', 'schema', 'keys', 'names', 'rows', 'data',
        'values', 'records', 'Headers', 'Columns', 'Fields',
        'Rows', 'Data', 'Values', 'Records',
      ]) {
        if (enumerated.has(name)) continue;
        try {
          const desc = Object.getOwnPropertyDescriptor(value, name);
          const val = record[name];
          if (desc || (val !== null && val !== undefined)) {
            probed.push([name, val]);
          }
        } catch {
          return true;
        }
      }
      if (columnarSecret(probed, opts.isAltNullish)) return true;
    }
  }
  // mrqc r30 s4: ownKeys giấu một phía của Kubernetes Secret
  // (giấu stringData khi kind hiện, hoặc giấu kind khi
  // stringData hiện) — probe trực tiếp phía còn thiếu như
  // columnar vòng 29; ConfigMap liệt kê trung thực giữ nguyên.
  {
    const visible: Array<[string, unknown]> = [];
    for (const key of enumerated) {
      if (
        typeof key !== 'string' ||
        !['kind', 'type', 'data', 'stringdata', 'binarydata'].includes(
          normalizeSecretKey(key),
        )
      ) {
        continue;
      }
      try {
        visible.push([key, record[key]]);
      } catch {
        return true;
      }
    }
    if (visible.length > 0) {
      const probed: Array<[string, unknown]> = [...visible];
      for (const name of [
        'kind', 'type', 'data', 'stringData', 'binaryData',
        'Kind', 'Type', 'Data', 'StringData', 'BinaryData',
      ]) {
        if (enumerated.has(name)) continue;
        try {
          const desc = Object.getOwnPropertyDescriptor(value, name);
          const val = record[name];
          if (desc || (val !== null && val !== undefined)) {
            probed.push([name, val]);
          }
        } catch {
          return true;
        }
      }
      if (k8sSecret(probed, opts.isAltNullish)) return true;
    }
  }
  // mrqc r31 s4: ownKeys giấu một phía của container secret-
  // manager (giấu Value khi Type SecureString hiện, giấu Type/
  // payload/spec/data khi phía còn lại hiện) — probe trực tiếp
  // phía còn thiếu như k8s vòng 30; container lành tính liệt kê
  // trung thực giữ nguyên (probe không thấy giá trị giấu).
  {
    const relevant = new Set([
      'type', 'value', 'name', 'payload', 'id', 'kind', 'spec',
      'encrypteddata', 'data', 'requestid', 'leaseid',
      'leaseduration', 'renewable', 'wrapinfo', 'metadata',
      'datacrc32c', 'parameter', 'parameters',
      // mrqc r32 s4: phía marker/giá trị của descriptor.
      'sensitive', 'issensitive', 'masked', 'ismasked',
      'confidential', 'isconfidential', 'fieldtype', 'inputtype',
      'classification', 'sensitivity', 'visibility', 'content',
      'key', 'defaultvalue', 'values', 'val', 'text',
    ]);
    const visible: Array<[string, unknown]> = [];
    for (const key of enumerated) {
      if (
        typeof key !== 'string' ||
        !relevant.has(normalizeSecretKey(key))
      ) {
        continue;
      }
      try {
        visible.push([key, record[key]]);
      } catch {
        return true;
      }
    }
    if (visible.length > 0) {
      const probed: Array<[string, unknown]> = [...visible];
      for (const name of [
        'type', 'Type', 'value', 'Value', 'name', 'Name',
        'payload', 'Payload', 'id', 'Id', 'ID', 'kind', 'Kind',
        'spec', 'Spec', 'encryptedData', 'data', 'Data',
        'request_id', 'requestId', 'lease_id', 'leaseId',
        'lease_duration', 'leaseDuration', 'renewable',
        'wrap_info', 'wrapInfo', 'metadata', 'Metadata',
        'dataCrc32c', 'parameter', 'Parameter', 'parameters',
        'Parameters',
        // mrqc r32 s4: probe phía còn thiếu của descriptor.
        'sensitive', 'Sensitive', 'isSensitive', 'masked',
        'Masked', 'isMasked', 'confidential', 'isConfidential',
        'fieldType', 'FieldType', 'inputType', 'InputType',
        'classification', 'Classification', 'sensitivity',
        'Sensitivity', 'visibility', 'Visibility', 'key', 'Key',
        'content', 'Content', 'defaultValue', 'DefaultValue',
        'values', 'Values', 'val', 'text', 'Text',
      ]) {
        if (enumerated.has(name)) continue;
        try {
          const desc = Object.getOwnPropertyDescriptor(value, name);
          const val = record[name];
          if (desc || (val !== null && val !== undefined)) {
            probed.push([name, val]);
          }
        } catch {
          return true;
        }
      }
      if (secretManagerSecret(probed, opts.isAltNullish)) return true;
      // mrqc r32 s4: ownKeys giấu một phía descriptor (giấu value
      // khi sensitive/type hiện, giấu marker khi value/key hiện).
      if (descriptorSecret(probed, opts.isAltNullish)) return true;
    }
  }
  // mrqc r62 s4: ownKeys giấu seed hex (probe tên seed trực
  // tiếp, chỉ chặn khi giá trị đúng vật liệu hex), giấu ngữ
  // cảnh curve/algorithm khi vật liệu hiện, hoặc giấu vật liệu
  // generic khi ngữ cảnh hiện — như columnar vòng 29; object
  // lành tính liệt kê trung thực không thấy phía giấu.
  {
    const relevant = new Set([
      ...HEX_SEED_CONTEXT_KEYS,
      'data', 'note', 'value', 'material', 'raw', 'bytes', 'key',
    ]);
    const visible: Array<[string, unknown]> = [];
    for (const key of enumerated) {
      if (typeof key !== 'string') continue;
      if (!relevant.has(normalizeSecretKey(key)) && !hexSeedName(key)) {
        continue;
      }
      try {
        visible.push([key, record[key]]);
      } catch {
        return true;
      }
    }
    const probed: Array<[string, unknown]> = [...visible];
    const probeNames = [
      ...HEX_SEED_PROBE_KEYS,
      ...HEX_SEED_CONTEXT_PROBE_KEYS,
      ...HEX_SEED_MATERIAL_PROBE_KEYS,
    ];
    for (const name of probeNames) {
      if (enumerated.has(name)) continue;
      try {
        const desc = Object.getOwnPropertyDescriptor(value, name);
        const val = record[name];
        if (desc || (val !== null && val !== undefined)) {
          probed.push([name, val]);
        }
      } catch {
        return true;
      }
    }
    if (hexSeedSecret(probed, opts.isAltNullish)) return true;
  }
  // mrqc r61 s4: ownKeys giấu một mảnh secret tách (giấu note2/
  // share2 khi mảnh đầu hiện) — probe trực tiếp tên mảnh còn
  // thiếu như columnar vòng 29; object lành tính liệt kê trung
  // thực không thấy mảnh giấu nên giữ nguyên.
  {
    const visible: Array<[string, unknown]> = [];
    for (const key of enumerated) {
      if (typeof key !== 'string') continue;
      const norm = normalizeSecretKey(key);
      if (
        !splitProbeVisibleKey(key) &&
        norm !== 'scheme' &&
        norm !== 'algorithm'
      ) {
        continue;
      }
      try {
        visible.push([key, record[key]]);
      } catch {
        return true;
      }
    }
    if (visible.length > 0) {
      const probed: Array<[string, unknown]> = [...visible];
      for (const name of SPLIT_PROBE_KEYS) {
        if (enumerated.has(name)) continue;
        try {
          const desc = Object.getOwnPropertyDescriptor(value, name);
          const val = record[name];
          if (desc || (val !== null && val !== undefined)) {
            probed.push([name, val]);
          }
        } catch {
          return true;
        }
      }
      if (splitSecret(probed, opts.isAltNullish)) return true;
    }
  }
  const known = new Set<string | symbol>(enumerated);
  // mrqc r17/r20 s4: probe ba lượt (trap đếm lần đọc chỉ lộ bí
  // mật từ lượt get thứ hai/thứ ba) cho cả tên credential lẫn
  // khóa chứa tên lành tính; đối chiếu liệt kê chéo API sau probe
  // bắt ownKeys lật/mutation trong lúc probe. Trap lật sau mọi
  // lượt đối chiếu vẫn là residual ở guard đơn lẻ.
  for (let round = 0; round < 3; round += 1) {
    // Lượt sau chỉ probe lại danh sách gốc (đếm lần đọc), danh
    // sách mở rộng chỉ cần một lượt.
    const probeKeys =
      round === 0 ? HIDDEN_CREDENTIAL_PROBE_KEYS : HIDDEN_CREDENTIAL_PROBE_BASE_KEYS;
    const containerKeys =
      round === 0 ? HIDDEN_CONTAINER_PROBE_KEYS : HIDDEN_CONTAINER_PROBE_BASE_KEYS;
    for (const name of probeKeys) {
      if (known.has(name)) continue;
      if (opts.isTop && typeof name === 'string' && opts.allowTopKeys?.has(name)) {
        continue;
      }
      // Own descriptor mà ownKeys không liệt kê: liệt kê nói dối.
      if (Object.getOwnPropertyDescriptor(value, name)) return true;
      const val = record[name];
      if (val === null || val === undefined || opts.isAltNullish?.(val)) {
        // `in` nói có mà descriptor/get đều giấu: liệt kê nói dối.
        if (round === 0 && val === undefined && name in value) {
          let owner: object | null = Object.getPrototypeOf(value) as object | null;
          const seenOwners = new Set<object>();
          let inherited = false;
          while (owner !== null && !seenOwners.has(owner)) {
            seenOwners.add(owner);
            if (Object.getOwnPropertyDescriptor(owner, name)) {
              inherited = true;
              break;
            }
            owner = Object.getPrototypeOf(owner) as object | null;
          }
          if (!inherited) return true;
        }
        continue;
      }
      // Method trên prototype không phải field bí mật (như quét
      // prototype bỏ qua method); get lệch method gốc thì không.
      let owner: object | null = Object.getPrototypeOf(value) as object | null;
      const seenOwners = new Set<object>();
      let isMethod = false;
      while (owner !== null && !seenOwners.has(owner)) {
        seenOwners.add(owner);
        const desc = Object.getOwnPropertyDescriptor(owner, name);
        if (desc) {
          isMethod = 'value' in desc && typeof desc.value === 'function' && val === desc.value;
          break;
        }
        owner = Object.getPrototypeOf(owner) as object | null;
      }
      if (!isMethod) return true;
    }
    for (const name of containerKeys) {
      if (known.has(name)) continue;
      const desc = Object.getOwnPropertyDescriptor(value, name);
      // Accessor giấu khỏi liệt kê lật giá trị được sau kiểm.
      if (desc && (desc.get || desc.set)) return true;
      const val = record[name];
      if (val === null || val === undefined || opts.isAltNullish?.(val)) {
        // mrqc r20 s4: container ảo chỉ `has` nói có mà
        // descriptor/get đều giấu — liệt kê nói dối như credential.
        if (round === 0 && val === undefined && !desc && name in value) {
          let owner: object | null = Object.getPrototypeOf(value) as object | null;
          const seenOwners = new Set<object>();
          let inherited = false;
          while (owner !== null && !seenOwners.has(owner)) {
            seenOwners.add(owner);
            if (Object.getOwnPropertyDescriptor(owner, name)) {
              inherited = true;
              break;
            }
            owner = Object.getPrototypeOf(owner) as object | null;
          }
          if (!inherited) return true;
        }
        continue;
      }
      // Method trên prototype (vd Map.get/data()) không phải dữ liệu.
      let owner: object | null = Object.getPrototypeOf(value) as object | null;
      const seenOwners = new Set<object>();
      let isMethod = false;
      while (owner !== null && !seenOwners.has(owner)) {
        seenOwners.add(owner);
        const ownerDesc = Object.getOwnPropertyDescriptor(owner, name);
        if (ownerDesc) {
          isMethod =
            'value' in ownerDesc &&
            typeof ownerDesc.value === 'function' &&
            val === ownerDesc.value;
          break;
        }
        owner = Object.getPrototypeOf(owner) as object | null;
      }
      if (isMethod) continue;
      if (hasNonNullSecretField(val)) return true;
      if (desc && 'value' in desc && desc.value !== val && hasNonNullSecretField(desc.value)) {
        return true;
      }
    }
    // Đối chiếu liệt kê chéo API: khóa mới xuất hiện sau probe
    // (ownKeys lật/getter lazy) — credential hoặc chứa bí mật thì
    // chặn, lành tính thì ghi nhận và giữ nguyên.
    const relisted = new Set<string | symbol>([
      ...Reflect.ownKeys(value),
      ...Object.getOwnPropertyNames(value),
      ...Object.getOwnPropertySymbols(value),
    ]);
    for (const key of relisted) {
      if (known.has(key)) continue;
      known.add(key);
      const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
      if (
        isCredentialKey(keyName) &&
        !(opts.isTop && opts.allowTopKeys?.has(keyName))
      ) {
        const desc = Object.getOwnPropertyDescriptor(value, key);
        const val = record[key];
        if (
          (val !== null && val !== undefined && !opts.isAltNullish?.(val)) ||
          (desc && 'value' in desc && desc.value !== null && desc.value !== undefined)
        ) {
          return true;
        }
        continue;
      }
      if (hasNonNullSecretField(record[key])) return true;
    }
  }
  if (Array.isArray(value)) {
    const length = value.length;
    if (length > MAX_ARRAY_LENGTH) return true;
    for (let index = 0; index < length; index += 1) {
      const key = String(index);
      if (enumerated.has(key)) continue;
      const desc = Object.getOwnPropertyDescriptor(value, key);
      if (desc) {
        // Chỉ số giấu accessor lật giá trị được; phần tử dữ liệu
        // lành tính bị giấu giữ nguyên, chứa bí mật thì chặn.
        if (desc.get || desc.set) return true;
        if (hasNonNullSecretField(desc.value)) return true;
        continue;
      }
      const val = record[key];
      if (val !== undefined && hasNonNullSecretField(val)) return true;
    }
  }
  return false;
}

/**
 * mrqc r21 s4: mảng thường mã hóa byte/ký tự của JSON/container
 * bí mật (số 0-255, chuỗi một ký tự, chuỗi hex hai ký tự) từng
 * qua guard/strip vì từng phần tử lành tính, chỉ khi ghép lại mới
 * lộ bí mật — như TypedArray nhưng ở dạng mảng JSON thường.
 * Mảng nghiệp vụ []/0/false/null và mảng byte/ký tự lành tính
 * (token:null) giữ nguyên; bản ghép chứa bí mật thì fail-closed.
 */
function arrayEncodedSecret(value: readonly unknown[]): boolean {
  if (value.length < 8) return false;
  const first = value[0];
  if (typeof first === 'number') {
    if (
      !value.every(
        (item) =>
          typeof item === 'number' &&
          Number.isInteger(item) &&
          item >= 0 &&
          item <= 255,
      )
    ) {
      return false;
    }
    const bytes = Uint8Array.from(value as number[]);
    const decodings = decodeByteCandidates(bytes);
    return decodings.some(
      (candidate) =>
        candidate.undecodable || hasNonNullSecretField(candidate.text),
    );
  }
  if (typeof first === 'string') {
    if (value.every((item) => typeof item === 'string' && item.length === 1)) {
      return hasNonNullSecretField((value as string[]).join(''));
    }
    if (
      value.every(
        (item) => typeof item === 'string' && /^[0-9A-Fa-f]{2}$/.test(item),
      )
    ) {
      const bytes = Uint8Array.from(
        (value as string[]).map((item) => Number.parseInt(item, 16)),
      );
      const decodings = decodeByteCandidates(bytes);
      return decodings.some(
        (candidate) =>
          candidate.undecodable || hasNonNullSecretField(candidate.text),
      );
    }
  }
  return false;
}

function isSharedArrayBuffer(value: unknown): value is SharedArrayBuffer {
  return (
    typeof SharedArrayBuffer !== 'undefined' &&
    value instanceof SharedArrayBuffer
  );
}

/**
 * Có field bí mật non-null ở bất kỳ cấp nào không — quét đệ quy
 * object/mảng/chuỗi JSON lồng tối đa 5 lớp mã hóa (vượt giới hạn
 * fail-closed như strip). Bí mật null/thiếu và []/0/null/false
 * nghiệp vụ thật không tính; extra lành tính không tính.
 * `allowTopKeys` chỉ dành cho schema token/danh tính (Token/
 * TokenType/MustChangePassword cấp trên cùng là field gốc hợp lệ
 * duy nhất); bí mật lồng cấp sâu hơn vẫn tính.
 * mrqc r23 s4: chuỗi mờ của khóa được phép cấp trên cùng (JWT
 * GetAppToken/GetTokenData) không quét tiếp — nhận diện JWT
 * vòng 21 từng chặn oan token ứng dụng hợp lệ (live vòng 23:
 * GetAppToken 125 lần lỗi schema, cây bệnh án 502) vì allowTopKeys
 * chỉ bỏ qua tên khóa. Object/mảng lồng dưới khóa được phép và
 * bí mật ở khóa khác vẫn quét fail-closed như cũ.
 */
export function hasNonNullSecretField(
  value: unknown,
  allowTopKeys: readonly string[] = [],
): boolean {
  const allow = new Set(allowTopKeys);
  const walk = (
    v: unknown,
    seen: WeakSet<object>,
    jsonDepth: number,
    isTop: boolean,
    depth: number,
    ancestors: ReadonlySet<string> = new Set(),
    altState: 'rot13' | 'reversed' | 'both' | null = null,
  ): boolean => {
    // mrqc r13 s4: trong cách đọc rot13/đảo ngược, literal
    // null/false/true biến đổi theo (ahyy/snyfr/gehr, llun/eslaf/
    // eurt) vẫn là null/false/true — JSON lành tính {"token":null}
    // không bị báo oan qua cách đọc thay thế.
    const altLiteral = (word: string): string =>
      altState === 'rot13'
        ? rot13Text(word)
        : altState === 'reversed'
          ? [...word].reverse().join('')
          : altState === 'both'
            ? [...rot13Text(word)].reverse().join('')
            : word;
    const isAltNullish = (val: unknown): boolean =>
      altState !== null &&
      typeof val === 'string' &&
      [
        'null', 'false', 'true', 'None', 'False', 'True',
        'undefined', 'nil', 'NaN', 'Infinity',
      ].some((word) => val === altLiteral(word));
    const looseSecret = (pairs: LooseJsonParse['pairs']): boolean =>
      pairs.some(
        (pair) =>
          pair.value !== null &&
          pair.value !== undefined &&
          !isAltNullish(pair.value) &&
          isCredentialKey(pair.key),
      ) ||
      // mrqc r26 s4: cặp gián tiếp trong cặp lỏng/trùng khóa.
      indirectPairSecret(
        pairs.map((pair) => [pair.key, pair.value] as [string, unknown]),
        isAltNullish,
      ) ||
      // mrqc r28 s4: JWK trong cặp lỏng/trùng khóa theo từng object.
      jwkGroupedSecret(jwkPairGroups(pairs), isAltNullish) ||
      // mrqc r29 s4: columnar trong cặp lỏng/trùng khóa theo object.
      columnarGroupedSecret(jwkPairGroups(pairs), isAltNullish) ||
      // mrqc r30 s4: Kubernetes Secret trong cặp lỏng/trùng khóa.
      k8sGroupedSecret(jwkPairGroups(pairs), isAltNullish) ||
      // mrqc r31 s4: secret-manager trong cặp lỏng/trùng khóa.
      secretManagerGroupedSecret(jwkPairGroups(pairs), isAltNullish) ||
      // mrqc r32 s4: descriptor trong cặp lỏng/trùng khóa.
      descriptorGroupedSecret(jwkPairGroups(pairs), isAltNullish) ||
      // mrqc r61 s4: secret tách field trong cặp lỏng/trùng khóa.
      splitGroupedSecret(jwkPairGroups(pairs), isAltNullish) ||
      // mrqc r62 s4: seed hex trong cặp lỏng/trùng khóa.
      hexSeedGroupedSecret(jwkPairGroups(pairs), isAltNullish);
    if (typeof v === 'string') {
      // mrqc r13 s4: chuỗi đã là tổ tiên thì khung ngoài đang xét
      // chính nó — không đệ quy lại (tránh tăng lớp giả).
      if (ancestors.has(v)) return false;
      // mrqc r13 s4: ứng viên mã hóa xét cả khi chuỗi parse được ở
      // gốc (rot13 JSON {"gbxra":...} parse thành khóa lành tính);
      // tập tổ tiên chặn ping-pong rot13/đảo ngược vô hạn.
      const encodedCandidateSecret = (): boolean => {
        const candidates = decodeCandidates(v).filter(
          (c) => !ancestors.has(c.decoded),
        );
        // mrqc r17 s4: định dạng nén không giải được fail-closed.
        if (candidates.some((c) => c.undecodable)) return true;
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) {
          return candidates.some(
            (c) =>
              !c.sameLayer &&
              (looksLikeJsonContainerOrString(c.decoded) ||
                hasEncodedLayer(c.decoded) ||
                hasStructuredSecret(c.decoded) ||
                embeddedJsonSegments(c.decoded).segments.length > 0),
          ) || candidates.some(
            (c) =>
              c.sameLayer &&
              walk(
                c.decoded, seen, jsonDepth, false, depth,
                new Set(ancestors).add(v),
                altState === null ? c.sameLayer
                  : altState === c.sameLayer ? null : 'both',
              ),
          );
        }
        const nextAncestors = new Set(ancestors).add(v);
        return candidates.some((candidate) =>
          walk(
            candidate.decoded,
            seen,
            jsonDepth + (candidate.sameLayer ? 0 : 1),
            false,
            depth,
            nextAncestors,
            candidate.sameLayer
              ? altState === null
                ? candidate.sameLayer
                : altState === candidate.sameLayer
                  ? null
                  : 'both'
              : null,
          ),
        );
      };
      const embeddedSecret = (): boolean => {
        const embedded = embeddedJsonSegments(v);
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) return embedded.segments.length > 0;
        if (embedded.overflow && textHasSecretKeyHint(v)) return true;
        const nextAncestors = new Set(ancestors).add(v);
        return embedded.segments.some(
          (segment) =>
            (altState === null && jsonTextHasSecretKey(segment.text)) ||
            looseSecret(segment.pairs) ||
            // Quét chính văn bản đoạn (không chỉ bản parse) để lớp
            // mã hóa trong đoạn (rot13...) cũng bị xét.
            walk(segment.text, seen, jsonDepth, false, depth, nextAncestors, altState),
        );
      };
      // mrqc r10 s4: trimStart bỏ cả BOM đầu chuỗi — JSON có BOM
      // từng parse lỗi và bị coi như text thường, giữ nguyên bí mật.
      const text = v.trimStart();
      const first = text.charAt(0);
      if (first === '{' || first === '[' || LOOSE_QUOTE_CLOSE[first]) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = undefined;
        }
        const nested =
          (parsed !== null && typeof parsed === 'object') ||
          (typeof parsed === 'string' &&
            looksLikeJsonContainerOrString(parsed));
        if (nested) {
          if (jsonDepth >= MAX_JSON_STRING_DEPTH) return true;
          // Khóa trùng bí mật-trước-null chỉ thấy trên văn bản gốc.
          // mrqc r33 s4: header nhúng trong giá trị bị khóa trùng
          // phía sau che ({"note":"Authorization: Bearer ...",
          // "note":"lành tính"}) cũng chỉ thấy trên văn bản gốc —
          // bản parse lấy khóa cuối lành tính nên phải quét hẹp
          // họ header nhúng trên raw, đồng bộ với strip.
          return (
            embeddedAuthHeaderSpans(text, altState).length > 0 ||
            // mrqc r34 s4: armor khóa riêng thiếu END bị khóa
            // trùng che trong JSON strict như header vòng 33.
            privateKeyArmorSpans(text).length > 0 ||
            // mrqc r35 s4: cặp trần/URL query/PGP MESSAGE bị khóa
            // trùng che trong JSON strict như trên.
            embeddedPairSpans(text, altState).length > 0 ||
            pgpMessageArmorSpans(text).length > 0 ||
            // mrqc r37 s4: token vendor bị khóa trùng che.
            vendorTokenSpans(text).length > 0 ||
            // mrqc r46 s4: khóa riêng bech32 bị khóa trùng che.
            bech32SecretSpans(text).length > 0 ||
            // mrqc r78 s4: khóa Aptos AIP-80 bị khóa trùng che.
            aptosPrivateKeySpans(text).length > 0 ||
            // mrqc r79 s4: khóa bí mật NEAR bị khóa trùng che.
            nearSecretSpans(text).length > 0 ||
            // mrqc r80 s4: khóa Tailscale bị khóa trùng che.
            tailscaleSecretSpans(text).length > 0 ||
            // mrqc r81 s4: khóa Airtable bị khóa trùng che.
            airtableSecretSpans(text).length > 0 ||
            // mrqc r82 s4: token 1Password bị khóa trùng che.
            onePasswordServiceTokenSpans(text).length > 0 ||
            // mrqc r83 s4: token Doppler bị khóa trùng che.
            dopplerSecretSpans(text).length > 0 ||
            // mrqc r84 s4: token Pulumi bị khóa trùng che.
            pulumiSecretSpans(text).length > 0 ||
            // mrqc r85 s4: token Supabase bị khóa trùng che.
            supabaseSecretSpans(text).length > 0 ||
            // mrqc r47 s4: khóa khôi phục bị khóa trùng che.
            recoveryKeySecretSpans(text).length > 0 ||
            // mrqc r48 s4: số thẻ thanh toán bị khóa trùng che.
            paymentCardSecretSpans(text).length > 0 ||
            // mrqc r49 s4: IBAN bị khóa trùng che.
            ibanSecretSpans(text).length > 0 ||
            // mrqc r50 s4: URI otpauth-migration bị khóa trùng che.
            otpMigrationSecretSpans(text).length > 0 ||
            // mrqc r59 s4: URI otpauth TOTP/HOTP bị khóa trùng che.
            otpAuthSecretSpans(text).length > 0 ||
            // mrqc r52 s4: mã QR Wi-Fi bị khóa trùng che.
            wifiQrSecretSpans(text).length > 0 ||
            // mrqc r55 s4: token PASETO bị khóa trùng che.
            pasetoSecretSpans(text).length > 0 ||
            // mrqc r56 s4: khóa Fernet bị khóa trùng che.
            fernetKeySecretSpans(text).length > 0 ||
            // mrqc r57 s4: mnemonic BIP39 bị khóa trùng che.
            bip39MnemonicSecretSpans(text).length > 0 ||
            // mrqc r63 s4: share SLIP-0039 bị khóa trùng che.
            slip39ShareSecretSpans(text).length > 0 ||
            // mrqc r64 s4: mnemonic Electrum bị khóa trùng che.
            electrumMnemonicSecretSpans(text).length > 0 ||
            // mrqc r65 s4: mnemonic Polyseed bị khóa trùng che.
            polyseedMnemonicSecretSpans(text).length > 0 ||
            // mrqc r66 s4: mnemonic Monero legacy bị khóa trùng che.
            moneroLegacyMnemonicSecretSpans(text).length > 0 ||
            // mrqc r67 s4: mnemonic Algorand bị khóa trùng che.
            algorandMnemonicSecretSpans(text).length > 0 ||
            // mrqc r68 s4: mnemonic TON bị khóa trùng che.
            tonMnemonicSecretSpans(text).length > 0 ||
            // mrqc r69 s4: mnemonic đánh số bị khóa trùng che.
            numberedMnemonicSecretSpans(text).length > 0 ||
            // mrqc r58 s4: authority thiếu scheme bị khóa trùng che.
            bareAuthoritySecretSpans(text, altState).length > 0 ||
            // mrqc r60 s4: khóa bí mật Stellar StrKey bị khóa trùng che.
            stellarSecretSpans(text).length > 0 ||
            // mrqc r62 s4: seed hex bị khóa trùng che.
            hexSeedTextSpans(text).length > 0 ||
            // mrqc r39 s4: URL webhook/bot bị khóa trùng che.
            webhookUrlSecretSpans(text).length > 0 ||
            // mrqc r40 s4: hash mật khẩu bị khóa trùng che.
            passwordHashSecretSpans(text).length > 0 ||
            // mrqc r51 s4: verifier mật khẩu bị khóa trùng che.
            passwordVerifierSecretSpans(text).length > 0 ||
            // mrqc r41 s4: dump Windows/AD bị khóa trùng che.
            windowsDumpSecretSpans(text).length > 0 ||
            // mrqc r42 s4: khóa riêng ví crypto bị khóa trùng che.
            cryptoWalletSecretSpans(text).length > 0 ||
            // mrqc r70 s4: seed XRPL bị khóa trùng che.
            xrplSeedSecretSpans(text).length > 0 ||
            // mrqc r71-r75 s4: khóa bí mật Tezos bị khóa trùng che.
            tezosSecretSpans(text).length > 0 ||
            // mrqc r43/r44 s4: container/keystore blob bị khóa trùng che.
            privateKeyContainerSecretSpans(text).length > 0 ||
            (altState === null
              ? jsonTextHasSecretKey(text)
              : looseSecret(parseLooseJsonWhole(text)?.pairs ?? [])) ||
            walk(parsed, seen, jsonDepth + 1, false, depth, ancestors, altState) ||
            encodedCandidateSecret()
          );
        }
        // mrqc r12 s4: JSON một-nháy/malformed toàn chuỗi — parse
        // lỏng rồi quét như một lớp JSON; cặp key/value parser ghi
        // lại bắt khóa trùng bí mật-trước-null. Chuỗi bọc container
        // ('{"token":...}') quét tiếp lớp trong.
        const loose = parseLooseJsonWhole(text);
        if (loose?.overflow) return true;
        if (loose) {
          const looseNested =
            (loose.value !== null && typeof loose.value === 'object') ||
            (typeof loose.value === 'string' &&
              looksLikeJsonContainerOrString(loose.value));
          if (looseNested) {
            if (jsonDepth >= MAX_JSON_STRING_DEPTH) return true;
            return (
              // mrqc r33 s4: header nhúng bị khóa trùng che trong
              // JSON lỏng như nhánh strict trên.
              embeddedAuthHeaderSpans(text, altState).length > 0 ||
              // mrqc r34 s4: armor thiếu END bị khóa trùng che
              // trong JSON lỏng như nhánh strict trên.
              privateKeyArmorSpans(text).length > 0 ||
              // mrqc r35 s4: cặp trần/URL query/PGP MESSAGE bị
              // khóa trùng che trong JSON lỏng như trên.
              embeddedPairSpans(text, altState).length > 0 ||
              pgpMessageArmorSpans(text).length > 0 ||
              // mrqc r37 s4: token vendor bị khóa trùng che.
              vendorTokenSpans(text).length > 0 ||
              // mrqc r46 s4: khóa riêng bech32 bị khóa trùng che.
              bech32SecretSpans(text).length > 0 ||
            // mrqc r78 s4: khóa Aptos AIP-80 bị khóa trùng che.
            aptosPrivateKeySpans(text).length > 0 ||
            // mrqc r79 s4: khóa bí mật NEAR bị khóa trùng che.
            nearSecretSpans(text).length > 0 ||
            // mrqc r80 s4: khóa Tailscale bị khóa trùng che.
            tailscaleSecretSpans(text).length > 0 ||
            // mrqc r81 s4: khóa Airtable bị khóa trùng che.
            airtableSecretSpans(text).length > 0 ||
            // mrqc r82 s4: token 1Password bị khóa trùng che.
            onePasswordServiceTokenSpans(text).length > 0 ||
            // mrqc r83 s4: token Doppler bị khóa trùng che.
            dopplerSecretSpans(text).length > 0 ||
            // mrqc r84 s4: token Pulumi bị khóa trùng che.
            pulumiSecretSpans(text).length > 0 ||
            // mrqc r85 s4: token Supabase bị khóa trùng che.
            supabaseSecretSpans(text).length > 0 ||
              // mrqc r47 s4: khóa khôi phục bị khóa trùng che.
              recoveryKeySecretSpans(text).length > 0 ||
              // mrqc r48 s4: số thẻ thanh toán bị khóa trùng che.
              paymentCardSecretSpans(text).length > 0 ||
              // mrqc r49 s4: IBAN bị khóa trùng che.
              ibanSecretSpans(text).length > 0 ||
            // mrqc r50 s4: URI otpauth-migration bị khóa trùng che.
            otpMigrationSecretSpans(text).length > 0 ||
            // mrqc r59 s4: URI otpauth TOTP/HOTP bị khóa trùng che.
            otpAuthSecretSpans(text).length > 0 ||
            // mrqc r52 s4: mã QR Wi-Fi bị khóa trùng che.
            wifiQrSecretSpans(text).length > 0 ||
            // mrqc r55 s4: token PASETO bị khóa trùng che.
            pasetoSecretSpans(text).length > 0 ||
            // mrqc r56 s4: khóa Fernet bị khóa trùng che.
            fernetKeySecretSpans(text).length > 0 ||
            // mrqc r57 s4: mnemonic BIP39 bị khóa trùng che.
            bip39MnemonicSecretSpans(text).length > 0 ||
            // mrqc r63 s4: share SLIP-0039 bị khóa trùng che.
            slip39ShareSecretSpans(text).length > 0 ||
            // mrqc r64 s4: mnemonic Electrum bị khóa trùng che.
            electrumMnemonicSecretSpans(text).length > 0 ||
            // mrqc r65 s4: mnemonic Polyseed bị khóa trùng che.
            polyseedMnemonicSecretSpans(text).length > 0 ||
            // mrqc r66 s4: mnemonic Monero legacy bị khóa trùng che.
            moneroLegacyMnemonicSecretSpans(text).length > 0 ||
            // mrqc r67 s4: mnemonic Algorand bị khóa trùng che.
            algorandMnemonicSecretSpans(text).length > 0 ||
            // mrqc r68 s4: mnemonic TON bị khóa trùng che.
            tonMnemonicSecretSpans(text).length > 0 ||
            // mrqc r69 s4: mnemonic đánh số bị khóa trùng che.
            numberedMnemonicSecretSpans(text).length > 0 ||
            // mrqc r58 s4: authority thiếu scheme bị khóa trùng che.
            bareAuthoritySecretSpans(text, altState).length > 0 ||
            // mrqc r60 s4: khóa bí mật Stellar StrKey bị khóa trùng che.
            stellarSecretSpans(text).length > 0 ||
            // mrqc r62 s4: seed hex bị khóa trùng che.
            hexSeedTextSpans(text).length > 0 ||
              // mrqc r39 s4: URL webhook/bot bị khóa trùng che.
              webhookUrlSecretSpans(text).length > 0 ||
              // mrqc r40 s4: hash mật khẩu bị khóa trùng che.
              passwordHashSecretSpans(text).length > 0 ||
              // mrqc r51 s4: verifier mật khẩu bị khóa trùng che.
              passwordVerifierSecretSpans(text).length > 0 ||
              // mrqc r41 s4: dump Windows/AD bị khóa trùng che.
              windowsDumpSecretSpans(text).length > 0 ||
              // mrqc r42 s4: khóa riêng ví crypto bị khóa trùng che.
              cryptoWalletSecretSpans(text).length > 0 ||
              // mrqc r70 s4: seed XRPL bị khóa trùng che.
              xrplSeedSecretSpans(text).length > 0 ||
              // mrqc r71-r75 s4: khóa bí mật Tezos bị khóa trùng che.
              tezosSecretSpans(text).length > 0 ||
              // mrqc r43/r44 s4: container/keystore blob bị khóa trùng che.
              privateKeyContainerSecretSpans(text).length > 0 ||
              looseSecret(loose.pairs) ||
              walk(loose.value, seen, jsonDepth + 1, false, depth, ancestors, altState) ||
              encodedCandidateSecret()
            );
          }
        }
      }
      // mrqc r11/r13 s4: chuỗi mã hóa và JSON nhúng trong text tự
      // do không parse được ở gốc — giải mã/trích đoạn rồi quét như
      // một lớp JSON nữa, vượt giới hạn lớp thì fail-closed thay vì
      // giữ nguyên văn chưa kiểm chứng.
      // mrqc r21 s4: container phi-JSON (XML/HTML/YAML/query/JWT/
      // PEM/PHP) xét cùng lớp với JSON nhúng.
      return (
        encodedCandidateSecret() ||
        embeddedSecret() ||
        hasStructuredSecret(v, altState)
      );
    }
    // mrqc r16 s4: quét own-key rồi tái liệt kê đối chiếu —
    // getter/trap thêm khóa trong lúc quét (mutation) hoặc ownKeys
    // luân phiên giấu/hiện khóa từng lọt vì danh sách khóa chụp
    // một lần. Khóa mới xuất hiện được quét như khóa gốc; getter
    // lazy thêm field lành tính một lần rồi ổn định giữ nguyên,
    // liệt kê vẫn đổi ở lần đối chiếu thứ hai thì fail-closed.
    const scanEnumerated = (
      target: object,
      scan: (keys: readonly (string | symbol)[]) => boolean,
    ): { secret: boolean; enumerated: ReadonlySet<string | symbol> } => {
      const enumerated = new Set<string | symbol>();
      const initial = Reflect.ownKeys(target);
      initial.forEach((key) => enumerated.add(key));
      if (scan(initial)) return { secret: true, enumerated };
      // mrqc r17/r20 s4: đối chiếu liệt kê tối thiểu 12 lượt
      // (object lớn 6 lượt để không liệt kê mảng khổng lồ lặp lại)
      // — ownKeys giấu khóa chứa bí mật nhiều lượt đầu rồi mới
      // hiện từng qua vì chỉ tái liệt kê tới khi không thấy khóa
      // mới. Khóa mới lành tính (getter lazy) một đợt rồi ổn định
      // giữ nguyên; thêm khóa ở đợt thứ hai trở đi là liệt kê
      // không ổn định.
      let addedBatches = 0;
      const rounds = initial.length > 512 ? 6 : 12;
      for (let round = 0; round < rounds; round += 1) {
        const added = Reflect.ownKeys(target).filter((key) => !enumerated.has(key));
        if (added.length === 0) continue;
        addedBatches += 1;
        if (addedBatches > 1) return { secret: true, enumerated };
        added.forEach((key) => enumerated.add(key));
        if (scan(added)) return { secret: true, enumerated };
      }
      return { secret: false, enumerated };
    };
    // mrqc r13 s4: bí mật gắn trên function (fn.token/fn.meta) và
    // Symbol description là JSON bí mật từng không được quét vì
    // typeof không phải object. Function không sao chép snapshot
    // được nên accessor own (getter lật giá trị TOCTOU) fail-closed.
    if (typeof v === 'function') {
      if (depth > MAX_OBJECT_DEPTH) return true;
      if (seen.has(v)) return false;
      seen.add(v);
      try {
        // mrqc r14 s4: function thenable lộ bí mật khi await.
        if (isOpaqueContainerOrThenable(v)) return true;
        const fnEntries: Array<[string, unknown]> = [];
        const scanned = scanEnumerated(v, (keys) =>
          keys.some((key) => {
            if (key === 'length') return false;
            const desc = Object.getOwnPropertyDescriptor(v, key);
            if (desc && (desc.get || desc.set)) return true;
            const val = (v as unknown as Record<PropertyKey, unknown>)[key];
            const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
            // mrqc r26 s4: tên hàm là phía tên của cặp gián tiếp.
            fnEntries.push([keyName, val]);
            if (key === 'name') return false;
            const allowedTop = isTop && allow.has(keyName);
            const credential =
              key !== 'prototype' && isCredentialKey(keyName) && !allowedTop;
            // mrqc r16 s4: khóa credential bịa không descriptor,
            // hoặc descriptor chứa bí mật nhưng get trả null.
            if (credential && !desc) return true;
            if (
              credential &&
              ((val !== null && val !== undefined) ||
                (desc && 'value' in desc && desc.value !== null && desc.value !== undefined))
            ) {
              return true;
            }
            if (
              desc && 'value' in desc && desc.value !== val &&
              walk(desc.value, seen, jsonDepth, false, depth + 1, ancestors, altState)
            ) {
              return true;
            }
            if (allowedTop && typeof val === 'string') return false;
            return walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState);
          }),
        );
        if (scanned.secret) return true;
        if (indirectPairSecret(fnEntries, isAltNullish)) return true;
        // mrqc r28 s4: JWK gắn trên function (fn.kty/fn.k).
        if (jwkPrivateSecret(fnEntries, isAltNullish)) return true;
        // mrqc r29 s4: columnar gắn trên function (fn.headers/fn.rows).
        if (columnarSecret(fnEntries, isAltNullish)) return true;
        // mrqc r30 s4: Secret gắn trên function (fn.kind/fn.stringData).
        if (k8sSecret(fnEntries, isAltNullish)) return true;
        // mrqc r31 s4: secret-manager gắn trên function.
        if (secretManagerSecret(fnEntries, isAltNullish)) return true;
        // mrqc r32 s4: descriptor gắn trên function.
        if (descriptorSecret(fnEntries, isAltNullish)) return true;
        // mrqc r61 s4: secret tách field gắn trên function.
        if (splitSecret(fnEntries, isAltNullish)) return true;
        // mrqc r62 s4: seed hex gắn trên function.
        if (hexSeedSecret(fnEntries, isAltNullish)) return true;
        return enumerationHidesSecret(v, scanned.enumerated, { isAltNullish });
      } catch {
        return true;
      }
    }
    if (typeof v === 'symbol') {
      return walk(v.description ?? '', seen, jsonDepth, false, depth, ancestors, altState);
    }
    if (v === null || typeof v !== 'object') return false;
    if (depth > MAX_OBJECT_DEPTH) return true;
    if (seen.has(v)) return false;
    seen.add(v);
    // mrqc r12 s4: Proxy revoked/trap ném lỗi (ownKeys/
    // getPrototypeOf/instanceof/Map-Set-String nội bộ) fail-closed
    // true thay vì throw ra caller.
    try {
    // mrqc r14 s4: Promise/thenable/WeakMap/WeakSet/WeakRef mờ —
    // nội dung không quét được nên fail-closed như snapshot/strip.
    if (isOpaqueContainerOrThenable(v)) return true;
    if (Array.isArray(v) && v.length > MAX_ARRAY_LENGTH) return true;
    // mrqc r10 s4: quét mọi own-key (kể cả Symbol/non-enumerable và
    // thuộc tính gắn thêm trên mảng) thay Object.entries; Map/Set/
    // String wrapper quét cả phần tử/giá trị bọc bên trong.
    // mrqc r16 s4: đối chiếu descriptor với get (descriptor chứa
    // bí mật nhưng get trả null/lành tính, khóa credential bịa
    // không descriptor), tái liệt kê bắt mutation/ownKeys luân
    // phiên, rồi probe tên credential/chỉ số mảng bị giấu.
    const ownEntries: Array<[string, unknown]> = [];
    const scanned = scanEnumerated(v, (keys) =>
      keys.some((key) => {
        const desc = Object.getOwnPropertyDescriptor(v, key);
        let val: unknown;
        try {
          val = (v as Record<PropertyKey, unknown>)[key];
        } catch {
          return true;
        }
        const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
        // mrqc r26 s4: ghi entry đã đọc một lần để xét cặp gián
        // tiếp/tuple mà không đọc lại getter/Proxy.
        ownEntries.push([keyName, val]);
        if (desc && 'value' in desc && desc.value !== val) {
          ownEntries.push([keyName, desc.value]);
        }
        const allowedTop = isTop && allow.has(keyName);
        const credential = isCredentialKey(keyName) && !allowedTop;
        if (credential && !desc) return true;
        if (
          credential &&
          ((val !== null && val !== undefined && !isAltNullish(val)) ||
            (desc && 'value' in desc && desc.value !== null &&
              desc.value !== undefined && !isAltNullish(desc.value)))
        ) {
          return true;
        }
        if (
          desc && 'value' in desc && desc.value !== val &&
          walk(desc.value, seen, jsonDepth, false, depth + 1, ancestors, altState)
        ) {
          return true;
        }
        // mrqc r23 s4: JWT/chuỗi mờ của khóa token được phép cấp
        // trên cùng là giá trị hợp lệ của schema GetAppToken —
        // không quét chuỗi này (object lồng vẫn quét ở dưới).
        if (allowedTop && typeof val === 'string') return false;
        return walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState);
      }),
    );
    if (scanned.secret) return true;
    // mrqc r26 s4: cặp gián tiếp object và tuple [tên, bí mật].
    if (indirectPairSecret(ownEntries, isAltNullish)) return true;
    // mrqc r28 s4: JWK/JWKS/COSE thành viên riêng trong object.
    if (jwkPrivateSecret(ownEntries, isAltNullish)) return true;
    // mrqc r29 s4: bảng cột–hàng headers/rows trong object.
    if (columnarSecret(ownEntries, isAltNullish)) return true;
    // mrqc r30 s4: Kubernetes Secret kind + data/stringData.
    if (k8sSecret(ownEntries, isAltNullish)) return true;
    // mrqc r31 s4: container secret-manager theo ngữ cảnh.
    if (secretManagerSecret(ownEntries, isAltNullish)) return true;
    // mrqc r32 s4: descriptor tự khai báo + giá trị generic.
    if (descriptorSecret(ownEntries, isAltNullish)) return true;
    // mrqc r61 s4: secret tách field/mảng mảnh trong object.
    if (splitSecret(ownEntries, isAltNullish)) return true;
    // mrqc r62 s4: seed/khóa riêng hex có ngữ cảnh trong object.
    if (hexSeedSecret(ownEntries, isAltNullish)) return true;
    if (
      Array.isArray(v) &&
      ownEntries.some(
        ([key, val]) =>
          key === '0' &&
          (isCredentialNameValue(val) ||
            (typeof val === 'string' && hexSeedName(val))),
      ) &&
      ownEntries.some(
        ([key, val]) =>
          key === '1' &&
          val !== null &&
          val !== undefined &&
          !isAltNullish(val),
      )
    ) {
      return true;
    }
    if (
      enumerationHidesSecret(v, scanned.enumerated, {
        allowTopKeys: allow, isTop, isAltNullish,
      })
    ) {
      return true;
    }
    // mrqc r11 s4: bí mật kế thừa qua prototype (Object.create/
    // getter trên prototype class) từng sót vì chỉ quét own-key,
    // strip trả nguyên container không plain. Quét chuỗi prototype
    // tới Object.prototype, đọc giá trị qua instance (own lành tính
    // che được prototype), bỏ qua method (data descriptor hàm như
    // refreshSession) để không chặn oan; getter ném lỗi fail-closed.
    let proto: object | null = Object.getPrototypeOf(v) as object | null;
    const protoSeen = new Set<object>();
    const protoEntries: Array<[string, unknown]> = [];
    while (proto !== null && proto !== Object.prototype && !protoSeen.has(proto)) {
      protoSeen.add(proto);
      const protoSecret = Reflect.ownKeys(proto).some((key) => {
        if (key === 'constructor') return false;
        const desc = Object.getOwnPropertyDescriptor(proto, key);
        if (!desc) return false;
        if ('value' in desc && typeof desc.value === 'function') return false;
        let val: unknown;
        try {
          val = (v as Record<PropertyKey, unknown>)[key];
        } catch {
          return true;
        }
        const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
        // mrqc r26 s4: phía tên/giá trị kế thừa không bị own che.
        if (!scanned.enumerated.has(key)) protoEntries.push([keyName, val]);
        if (
          val !== null &&
          val !== undefined &&
          !isAltNullish(val) &&
          !(isTop && allow.has(keyName)) &&
          isCredentialKey(keyName)
        ) {
          return true;
        }
        // mrqc r23 s4: như khóa own — chuỗi token được phép cấp
        // trên cùng kế thừa qua prototype không quét tiếp.
        if (isTop && allow.has(keyName) && typeof val === 'string') {
          return false;
        }
        return walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState);
      });
      if (protoSecret) return true;
      proto = Object.getPrototypeOf(proto) as object | null;
    }
    if (
      indirectPairSecret([...ownEntries, ...protoEntries], isAltNullish)
    ) {
      return true;
    }
    // mrqc r28 s4: ngữ cảnh/thành viên JWK kế thừa qua prototype.
    if (
      jwkPrivateSecret([...ownEntries, ...protoEntries], isAltNullish)
    ) {
      return true;
    }
    // mrqc r29 s4: tiêu đề/hàng columnar kế thừa qua prototype.
    if (
      columnarSecret([...ownEntries, ...protoEntries], isAltNullish)
    ) {
      return true;
    }
    // mrqc r30 s4: ngữ cảnh Secret kế thừa qua prototype.
    if (
      k8sSecret([...ownEntries, ...protoEntries], isAltNullish)
    ) {
      return true;
    }
    // mrqc r31 s4: ngữ cảnh secret-manager kế thừa qua prototype.
    if (
      secretManagerSecret([...ownEntries, ...protoEntries], isAltNullish)
    ) {
      return true;
    }
    // mrqc r32 s4: marker/giá trị descriptor kế thừa qua prototype.
    if (
      descriptorSecret([...ownEntries, ...protoEntries], isAltNullish)
    ) {
      return true;
    }
    // mrqc r61 s4: mảnh secret tách kế thừa qua prototype.
    if (splitSecret([...ownEntries, ...protoEntries], isAltNullish)) {
      return true;
    }
    // mrqc r62 s4: seed hex kế thừa qua prototype.
    if (hexSeedSecret([...ownEntries, ...protoEntries], isAltNullish)) {
      return true;
    }
    // mrqc r13 s4: subclass built-in override hook liệt kê/serialize
    // (EvilMap.entries/EvilSet.values/EvilDate.toJSON/EvilString.
    // valueOf) che dữ liệu thật khỏi lần quét thường — fail-closed;
    // subclass lành tính không override vẫn qua như cũ.
    const builtinProto =
      v instanceof Map ? Map.prototype
      : v instanceof Set ? Set.prototype
      : v instanceof Date ? Date.prototype
      : v instanceof String ? String.prototype
      : v instanceof Number ? Number.prototype
      : v instanceof Boolean ? Boolean.prototype
      : v instanceof RegExp ? RegExp.prototype
      : null;
    if (builtinProto !== null && Object.getPrototypeOf(v) !== builtinProto) {
      const hooks: PropertyKey[] = [
        'toJSON', Symbol.toPrimitive, Symbol.iterator, 'entries',
        'values', 'keys', 'get', 'has', 'forEach', 'valueOf',
        'toString', 'getTime', 'exec',
      ];
      let owner: object | null = Object.getPrototypeOf(v) as object | null;
      const seenOwners = new Set<object>();
      while (owner !== null && owner !== builtinProto && !seenOwners.has(owner)) {
        seenOwners.add(owner);
        if (hooks.some((hook) => Object.getOwnPropertyDescriptor(owner, hook))) {
          return true;
        }
        owner = Object.getPrototypeOf(owner) as object | null;
      }
    }
    // mrqc r13/r17 s4: byte JSON bí mật trong TypedArray/
    // ArrayBuffer/DataView (UTF-8/UTF-16, nén gzip/zlib/deflate,
    // XOR 1 byte, lớp mã hóa) — own-key chỉ là chỉ số nên từng
    // sót; byte lành tính không chứa field bí mật vẫn qua. Vượt
    // trần quét byte/nén không giải được thì fail-closed.
    // mrqc r21 s4: SharedArrayBuffer không phải ArrayBuffer nên
    // byte bí mật trong bộ nhớ dùng chung từng không được quét;
    // mảng byte/ký tự thường cũng xét bản ghép như TypedArray.
    if (Array.isArray(v) && arrayEncodedSecret(v)) return true;
    // mrqc r57 s4: mảng từ mnemonic BIP39 checksum hợp lệ.
    if (Array.isArray(v) && bip39MnemonicArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r63 s4: mảng từ share SLIP-0039 checksum hợp lệ.
    if (Array.isArray(v) && slip39ShareArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r64 s4: mảng từ mnemonic Electrum tiền tố hợp lệ.
    if (Array.isArray(v) && electrumMnemonicArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r65 s4: mảng từ mnemonic Polyseed checksum hợp lệ.
    if (Array.isArray(v) && polyseedMnemonicArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r66 s4: mảng từ mnemonic Monero legacy checksum hợp lệ.
    if (
      Array.isArray(v) &&
      moneroLegacyMnemonicArrayWindows(v).length > 0
    ) {
      return true;
    }
    // mrqc r67 s4: mảng từ mnemonic Algorand checksum hợp lệ.
    if (
      Array.isArray(v) &&
      algorandMnemonicArrayWindows(v).length > 0
    ) {
      return true;
    }
    // mrqc r68 s4: mảng từ mnemonic TON byte kiểm chứng hợp lệ.
    if (Array.isArray(v) && tonMnemonicArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r69 s4: mảng mnemonic đánh số checksum hợp lệ.
    if (Array.isArray(v) && numberedMnemonicArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r70 s4: mảng khối secret numbers XLS-12 checksum hợp lệ.
    if (Array.isArray(v) && xrplSecretNumberArrayWindows(v).length > 0) {
      return true;
    }
    // mrqc r61 s4: mảng mảnh ghép thành bí mật chặt.
    if (Array.isArray(v) && splitSecretArrayIndices(v).size > 0) {
      return true;
    }
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer || isSharedArrayBuffer(v)) {
      const bytes = ArrayBuffer.isView(v)
        ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength)
        : new Uint8Array(v as ArrayBuffer);
      if (bytes.byteLength > 4_000_000) return true;
      const decodings = decodeByteCandidates(bytes);
      if (decodings.some((candidate) => candidate.undecodable)) return true;
      if (
        decodings.some(
          (candidate) =>
            walk(candidate.text, seen, jsonDepth, false, depth + 1, ancestors, altState),
        )
      ) {
        return true;
      }
    }
    // mrqc r13 s4: đọc Map/Set/String bằng method nội bộ, không qua
    // override của subclass/Proxy; Map key String-wrapper/mảng tên
    // khóa (new String('token')/['token']) cũng là khóa bí mật.
    if (v instanceof Map) {
      const mapEntries = [...Map.prototype.entries.call(v)] as Array<
        [unknown, unknown]
      >;
      // mrqc r26 s4: Map name/value cũng là cặp gián tiếp.
      if (
        indirectPairSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r28 s4: Map JWK/COSE (khóa chuỗi hoặc nhãn số).
      if (
        jwkPrivateSecret(
          mapEntries
            .filter(
              ([key]) => typeof key === 'string' || typeof key === 'number',
            )
            .map(([key, val]) => [String(key), val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r29 s4: Map headers/rows cũng là bảng cột–hàng.
      if (
        columnarSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r30 s4: Map kind/stringData cũng là Kubernetes Secret.
      if (
        k8sSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r31 s4: Map Type/Value, request_id/data... secret-manager.
      if (
        secretManagerSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r32 s4: Map sensitive/value cũng là descriptor.
      if (
        descriptorSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r62 s4: Map seed/curve cũng là seed hex có ngữ cảnh.
      if (
        hexSeedSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      // mrqc r61 s4: Map note1/note2 cũng là secret tách field.
      if (
        splitSecret(
          mapEntries
            .filter(([key]) => typeof key === 'string')
            .map(([key, val]) => [key as string, val] as [string, unknown]),
          isAltNullish,
        )
      ) {
        return true;
      }
      return mapEntries.some(([key, val]) => {
        const keyName =
          typeof key === 'string'
            ? key
            : typeof key === 'symbol'
              ? (key.description ?? '')
              : key instanceof String
                ? String.prototype.valueOf.call(key)
                : Array.isArray(key) && key.every((part) => typeof part === 'string')
                  ? key.join('')
                  : null;
        if (keyName !== null && val !== null && val !== undefined && !isAltNullish(val) && isCredentialKey(keyName)) {
          return true;
        }
        return (
          walk(key, seen, jsonDepth, false, depth + 1, ancestors, altState) ||
          walk(val, seen, jsonDepth, false, depth + 1, ancestors, altState)
        );
      });
    }
    if (v instanceof Set) {
      return [...Set.prototype.values.call(v)].some((item) =>
        walk(item, seen, jsonDepth, false, depth + 1, ancestors, altState),
      );
    }
    if (v instanceof String) {
      return walk(String.prototype.valueOf.call(v), seen, jsonDepth, false, depth, ancestors, altState);
    }
    return false;
    } catch {
      return true;
    }
  };
  return walk(value, new WeakSet<object>(), 0, true, 0);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Chuỗi có thể là JSON object/array, hoặc JSON string bọc thêm một
 * lớp (kể cả bọc một-nháy/backtick/smart-quote, mrqc r12 s4).
 */
function looksLikeJsonContainerOrString(value: string): boolean {
  const first = value.trimStart().charAt(0);
  return first === '{' || first === '[' || Boolean(LOOSE_QUOTE_CLOSE[first]);
}

/**
 * mrqc r11 s4: object có getter/setter own hoặc trên prototype
 * không phải built-in (Map.size/Date... của prototype gốc không
 * tính, class kế thừa built-in mà tự khai getter thì tính).
 */
function hasForeignAccessor(value: object): boolean {
  let owner: object | null = value;
  const seenOwners = new Set<object>();
  while (owner !== null && owner !== Object.prototype && !seenOwners.has(owner)) {
    seenOwners.add(owner);
    const ctor = (owner as { constructor?: unknown }).constructor;
    const isBuiltinProto =
      owner !== value &&
      typeof ctor === 'function' &&
      (ctor as { prototype?: unknown }).prototype === owner &&
      /\[native code\]/.test(Function.prototype.toString.call(ctor));
    if (!isBuiltinProto) {
      for (const key of Reflect.ownKeys(owner)) {
        const desc = Object.getOwnPropertyDescriptor(owner, key);
        if (desc && (desc.get || desc.set)) return true;
      }
    }
    owner = Object.getPrototypeOf(owner) as object | null;
  }
  return false;
}

/**
 * mrqc r12 s4: chốt snapshot dữ liệu — Proxy get-trap/getter đếm
 * lần đọc trả null/lành tính suốt mọi lần kiểm rồi mới lộ bí mật
 * khi consumer đọc sau (TOCTOU), nên kiểm lại output không đủ:
 * output phải là bản sao dữ liệu đọc đúng một lần mỗi key. Plain/
 * array/class sao own-key thành data property (prototype class
 * giữ, getter trên prototype được đọc một lần rồi che bằng data
 * property cùng tên); Map/Set/Date/RegExp/wrapper thật dựng lại
 * cùng kiểu với phần tử đã snapshot; Proxy bọc built-in không có
 * internal slot nên ném lỗi để caller fail-closed. Chu trình giữ
 * cấu trúc, lồng quá MAX_OBJECT_DEPTH ném lỗi. Hàm chỉ giữ tham
 * chiếu khi own-prop nguyên thủy lành tính (mrqc r13 s4).
 */
const snapshotObjects = new WeakSet<object>();

export function snapshotPayloadValue(value: unknown): unknown {
  const seen = new WeakMap<object, unknown>();

  const snap = (v: unknown, depth: number): unknown => {
    // mrqc r13 s4: function không sao chép được nên chỉ giữ tham
    // chiếu khi own-prop là dữ liệu nguyên thủy lành tính; accessor
    // (getter lật giá trị), khóa bí mật (kể cả null — tham chiếu
    // dùng chung bị sửa sau parse), prop object/function lồng hoặc
    // chuỗi chứa bí mật đều ném lỗi fail-closed cho schema.
    if (typeof v === 'function') {
      const fnEntries: Array<[string, unknown]> = [];
      for (const key of Reflect.ownKeys(v)) {
        if (key === 'length' || key === 'name') continue;
        const desc = Object.getOwnPropertyDescriptor(v, key);
        if (desc && (desc.get || desc.set)) {
          throw new Error('dữ liệu không snapshot được');
        }
        const raw = (v as unknown as Record<PropertyKey, unknown>)[key];
        if (key === 'prototype') {
          if (hasNonNullSecretField(raw)) throw new Error('dữ liệu không snapshot được');
          continue;
        }
        const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
        fnEntries.push([keyName, raw]);
        if (
          isCredentialKey(keyName) ||
          (raw !== null && (typeof raw === 'object' || typeof raw === 'function')) ||
          hasNonNullSecretField(raw)
        ) {
          throw new Error('dữ liệu không snapshot được');
        }
      }
      // mrqc r28 s4: JWK gắn trên function (fn.kty/fn.k) — tham
      // chiếu dùng chung bị sửa sau parse như khóa bí mật.
      if (jwkPrivateSecret(fnEntries)) {
        throw new Error('dữ liệu không snapshot được');
      }
      // mrqc r30 s4: Secret gắn trên function như khóa bí mật.
      if (k8sSecret(fnEntries)) {
        throw new Error('dữ liệu không snapshot được');
      }
      // mrqc r31 s4: secret-manager gắn trên function như trên.
      if (secretManagerSecret(fnEntries)) {
        throw new Error('dữ liệu không snapshot được');
      }
      // mrqc r32 s4: descriptor gắn trên function như trên.
      if (descriptorSecret(fnEntries)) {
        throw new Error('dữ liệu không snapshot được');
      }
      // mrqc r61 s4: secret tách field gắn trên function như trên.
      if (splitSecret(fnEntries)) {
        throw new Error('dữ liệu không snapshot được');
      }
      // mrqc r16 s4: ownKeys giấu credential trên function —
      // snapshot giữ nguyên tham chiếu nên phải ném lỗi như guard.
      if (enumerationHidesSecret(v, new Set(Reflect.ownKeys(v)))) {
        throw new Error('dữ liệu không snapshot được');
      }
      return v;
    }
    if (v === null || typeof v !== 'object') return v;
    if (depth > MAX_OBJECT_DEPTH) {
      throw new Error('dữ liệu lồng quá sâu');
    }
    if (snapshotObjects.has(v)) return v;
    if (seen.has(v)) return seen.get(v);

    const copyOwn = (out: object, skipExisting: boolean) => {
      const copied = new Set<PropertyKey>();
      const copyKeys = (keys: readonly PropertyKey[]) => {
        for (const key of keys) {
          copied.add(key);
          if (skipExisting && key in out) continue;
          const desc = Object.getOwnPropertyDescriptor(v, key);
          const raw = (v as Record<PropertyKey, unknown>)[key];
          // toJSON/Symbol.toPrimitive hàm tự khai được serialize/
          // ép kiểu gọi sau snapshot — bỏ, chỉ giữ dữ liệu.
          if ((key === 'toJSON' || key === Symbol.toPrimitive) && typeof raw === 'function') {
            continue;
          }
          Object.defineProperty(out, key, {
            value: snap(raw, depth + 1),
            writable: true,
            enumerable: desc?.enumerable ?? true,
            configurable: true,
          });
        }
      };
      copyKeys(Reflect.ownKeys(v));
      // mrqc r16 s4: getter/trap thêm khóa trong lúc sao chép —
      // khóa mới chứa bí mật thì ném lỗi fail-closed thay vì bỏ
      // thầm, khóa lành tính (lazy) được sao chép giữ nguyên;
      // liệt kê vẫn đổi ở lần đối chiếu thứ hai thì ném lỗi.
      for (let round = 0; round < 2; round += 1) {
        const added = Reflect.ownKeys(v).filter((key) => !copied.has(key));
        if (added.length === 0) return;
        if (round === 1) throw new Error('dữ liệu không snapshot được');
        for (const key of added) {
          const desc = Object.getOwnPropertyDescriptor(v, key);
          const raw = (v as Record<PropertyKey, unknown>)[key];
          const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
          if (
            (isCredentialKey(keyName) && raw !== null && raw !== undefined) ||
            (desc && 'value' in desc && desc.value !== raw &&
              hasNonNullSecretField(desc.value)) ||
            hasNonNullSecretField(raw)
          ) {
            throw new Error('dữ liệu không snapshot được');
          }
        }
        copyKeys(added);
      }
    };
    const register = (out: object): object => {
      seen.set(v, out);
      snapshotObjects.add(out);
      return out;
    };

    // mrqc r14/r15 s4: container mờ (Promise/thenable/Weak*/iterator/
    // generator) không snapshot được nội dung — ném lỗi fail-closed
    // thay vì sao chép nguyên `then`/`next`/Symbol.iterator cho
    // consumer await/iterate ra bí mật sau kiểm; đặt trước mọi
    // nhánh built-in để mảng/Map gắn đè iterator/next cũng bị chặn.
    if (isOpaqueContainerOrThenable(v)) {
      throw new Error('dữ liệu không snapshot được');
    }
    // mrqc r16 s4: ownKeys giấu credential/chỉ số mảng chứa bí
    // mật — ném lỗi fail-closed đồng bộ guard thay vì sao chép
    // bản thiếu field giấu (loại thầm). Chỉ số mảng lành tính bị
    // giấu vẫn được sao chép ở nhánh mảng dưới đây.
    if (enumerationHidesSecret(v, new Set(Reflect.ownKeys(v)))) {
      throw new Error('dữ liệu không snapshot được');
    }
    if (v instanceof Date) {
      const out = register(new Date(Date.prototype.getTime.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Map) {
      const out = register(new Map<unknown, unknown>());
      for (const [key, val] of Map.prototype.entries.call(v)) {
        (out as Map<unknown, unknown>).set(snap(key, depth + 1), snap(val, depth + 1));
      }
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Set) {
      const out = register(new Set<unknown>());
      for (const item of Set.prototype.values.call(v)) {
        (out as Set<unknown>).add(snap(item, depth + 1));
      }
      copyOwn(out, true);
      return out;
    }
    if (v instanceof String) {
      const out = register(new String(String.prototype.valueOf.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Number) {
      const out = register(new Number(Number.prototype.valueOf.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof Boolean) {
      const out = register(new Boolean(Boolean.prototype.valueOf.call(v)));
      copyOwn(out, true);
      return out;
    }
    if (v instanceof RegExp) {
      const source = Object.getOwnPropertyDescriptor(RegExp.prototype, 'source')
        ?.get?.call(v) as string;
      const flags = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags')
        ?.get?.call(v) as string;
      const out = register(new RegExp(source, flags)) as RegExp;
      out.lastIndex = v.lastIndex;
      copyOwn(out, true);
      return out;
    }
    if (isSharedArrayBuffer(v)) {
      // mrqc r21 s4: structuredClone SAB trả cùng bộ nhớ dùng
      // chung — sao chép byte sang SAB mới để bản chốt độc lập.
      const out = register(new SharedArrayBuffer(v.byteLength));
      new Uint8Array(out as SharedArrayBuffer).set(new Uint8Array(v));
      copyOwn(out, true);
      return out;
    }
    if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) {
      // Typed array/DataView/ArrayBuffer thật clone được; Proxy bọc
      // chúng structuredClone ném lỗi -> caller fail-closed.
      const out = register(structuredClone(v) as object);
      copyOwn(out, true);
      return out;
    }
    if (
      v instanceof Promise ||
      v instanceof WeakMap ||
      v instanceof WeakSet
    ) {
      // Nội dung không đọc snapshot được: fail-closed.
      throw new Error('dữ liệu không snapshot được');
    }
    if (Array.isArray(v)) {
      const length = v.length;
      if (length > MAX_ARRAY_LENGTH) throw new Error('mảng quá lớn');
      const out = register([]) as unknown[];
      const copied = new Set<PropertyKey>(['length']);
      for (let index = 0; index < length; index += 1) {
        copied.add(String(index));
        if (Object.getOwnPropertyDescriptor(v, String(index))) {
          out[index] = snap(v[index], depth + 1);
        } else {
          // Phần tử ảo lành tính (descriptor giấu, get lộ) giữ
          // nguyên; lỗ thưa thật get undefined nên vẫn là lỗ.
          const virtual = v[index];
          if (virtual !== undefined) out[index] = snap(virtual, depth + 1);
        }
      }
      out.length = length;
      const copyExtra = (keys: readonly PropertyKey[]) => {
        for (const key of keys) {
          copied.add(key);
          if (key === 'length') continue;
          if (typeof key === 'string' && /^(0|[1-9]\d*)$/.test(key) && Number(key) < length) {
            continue;
          }
          const desc = Object.getOwnPropertyDescriptor(v, key);
          Object.defineProperty(out, key, {
            value: snap((v as unknown as Record<PropertyKey, unknown>)[key], depth + 1),
            writable: true,
            enumerable: desc?.enumerable ?? true,
            configurable: true,
          });
        }
      };
      copyExtra(Reflect.ownKeys(v));
      // mrqc r16 s4: mutation thêm khóa trong lúc sao chép mảng
      // như copyOwn — bí mật ném lỗi, lành tính sao chép giữ.
      for (let round = 0; round < 2; round += 1) {
        const added = Reflect.ownKeys(v).filter((key) => !copied.has(key));
        if (added.length === 0) break;
        if (round === 1) throw new Error('dữ liệu không snapshot được');
        for (const key of added) {
          const raw = (v as unknown as Record<PropertyKey, unknown>)[key];
          const keyName = typeof key === 'symbol' ? (key.description ?? '') : key;
          if (
            (isCredentialKey(keyName) && raw !== null && raw !== undefined) ||
            hasNonNullSecretField(raw)
          ) {
            throw new Error('dữ liệu không snapshot được');
          }
        }
        copyExtra(added);
      }
      return out;
    }
    const proto = Object.getPrototypeOf(v) as object | null;
    const out = register(Object.create(proto));
    copyOwn(out, false);
    // Getter trên prototype (class/Proxy giả prototype): đọc một
    // lần qua instance rồi che bằng data property, lần đọc sau của
    // consumer không gọi lại getter/trap nữa.
    let owner: object | null = proto;
    const seenOwners = new Set<object>();
    while (owner !== null && owner !== Object.prototype && !seenOwners.has(owner)) {
      seenOwners.add(owner);
      for (const key of Reflect.ownKeys(owner)) {
        if (key === 'constructor' || key in out) continue;
        const desc = Object.getOwnPropertyDescriptor(owner, key);
        if (!desc || (!desc.get && !desc.set)) continue;
        Object.defineProperty(out, key, {
          value: snap((v as Record<PropertyKey, unknown>)[key], depth + 1),
          writable: true,
          enumerable: desc.enumerable,
          configurable: true,
        });
      }
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    // Hook serialize/ép kiểu trên prototype class cũng bị che:
    // consumer stringify snapshot chỉ thấy dữ liệu đã chốt.
    for (const key of ['toJSON', Symbol.toPrimitive] as const) {
      if (typeof (out as Record<PropertyKey, unknown>)[key] === 'function') {
        Object.defineProperty(out, key, {
          value: undefined,
          writable: true,
          enumerable: false,
          configurable: true,
        });
      }
    }
    return out;
  };

  return snap(value, 0);
}

/**
 * mrqc r12 s4: container lạ có ổn định để trả nguyên tham chiếu
 * không — Map/Set/Date/class thật với dữ liệu thường thì ổn định
 * (giữ nguyên tham chiếu như vòng 10-11); Proxy (structuredClone
 * ném lỗi/internal slot thiếu), getter lạ, hoặc phần tử lồng
 * không ổn định thì không, caller chốt snapshot thay vì trả nguyên.
 */
function isStableValue(
  value: unknown,
  seen: Set<object> = new Set(),
  depth = 0,
): boolean {
  if (value === null || typeof value !== 'object') return true;
  if (snapshotObjects.has(value)) return true;
  if (depth > MAX_OBJECT_DEPTH) return false;
  if (seen.has(value)) return true;
  seen.add(value);
  try {
    if (hasForeignAccessor(value)) return false;
    // Hook toJSON/Symbol.toPrimitive tự khai (own/prototype ngoài
    // built-in) được gọi khi serialize/ép kiểu sau kiểm — không
    // ổn định, phải snapshot để che hook.
    let owner: object | null = value;
    const seenOwners = new Set<object>();
    while (owner !== null && owner !== Object.prototype && !seenOwners.has(owner)) {
      seenOwners.add(owner);
      const ctor = (owner as { constructor?: unknown }).constructor;
      const isBuiltinProto =
        owner !== value &&
        typeof ctor === 'function' &&
        (ctor as { prototype?: unknown }).prototype === owner &&
        /\[native code\]/.test(Function.prototype.toString.call(ctor));
      if (!isBuiltinProto) {
        for (const key of ['toJSON', Symbol.toPrimitive] as const) {
          if (Object.getOwnPropertyDescriptor(owner, key)) return false;
        }
      }
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    if (
      value instanceof Promise ||
      value instanceof WeakMap ||
      value instanceof WeakSet ||
      // mrqc r21 s4: SAB dùng chung bị sửa sau strip từ worker
      // khác — không trả nguyên tham chiếu, chốt bản sao.
      isSharedArrayBuffer(value)
    ) {
      return false;
    }
    // mrqc r13 s4: subclass built-in (Map/Set/Date/String/Number/
    // Boolean/RegExp/TypedArray) có thể override hook liệt kê/
    // serialize che dữ liệu thật — không trả nguyên tham chiếu,
    // chốt snapshot dựng lại kiểu gốc rồi strip bản snapshot.
    const builtinProto =
      value instanceof Map ? Map.prototype
      : value instanceof Set ? Set.prototype
      : value instanceof Date ? Date.prototype
      : value instanceof String ? String.prototype
      : value instanceof Number ? Number.prototype
      : value instanceof Boolean ? Boolean.prototype
      : value instanceof RegExp ? RegExp.prototype
      : null;
    if (builtinProto !== null && Object.getPrototypeOf(value) !== builtinProto) {
      return false;
    }
    if (
      ArrayBuffer.isView(value) &&
      Object.getPrototypeOf(value) !==
        (value.constructor as { prototype?: unknown }).prototype
    ) {
      return false;
    }
    if (value instanceof Map) Map.prototype.has.call(value, undefined);
    if (value instanceof Set) Set.prototype.has.call(value, undefined);
    if (value instanceof Date) Date.prototype.getTime.call(value);
    if (value instanceof String) String.prototype.valueOf.call(value);
    if (value instanceof Number) Number.prototype.valueOf.call(value);
    if (value instanceof Boolean) Boolean.prototype.valueOf.call(value);
    // Proxy mọi cấp trong graph enumerable làm clone ném lỗi; hàm/
    // symbol enumerable cũng vậy — cả hai đều đi đường snapshot.
    structuredClone(value);
    for (const key of Reflect.ownKeys(value)) {
      const desc = Object.getOwnPropertyDescriptor(value, key);
      if (desc && (desc.get || desc.set)) return false;
      if (!isStableValue((value as Record<PropertyKey, unknown>)[key], seen, depth + 1)) {
        return false;
      }
    }
    if (value instanceof Map) {
      for (const [key, val] of Map.prototype.entries.call(value)) {
        if (!isStableValue(key, seen, depth + 1)) return false;
        if (!isStableValue(val, seen, depth + 1)) return false;
      }
    }
    if (value instanceof Set) {
      for (const item of Set.prototype.values.call(value)) {
        if (!isStableValue(item, seen, depth + 1)) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function createStripper(preserve: readonly string[]) {
  const keep = new Set(preserve.map(normalizeKey));
  // Chu trình tham chiếu giữ nguyên cấu trúc; tách theo độ sâu lớp JSON
  // vì cùng một object xuất hiện ở độ sâu khác nhau phải strip theo đúng
  // ngân sách lớp còn lại của vị trí đó.
  const seen = new WeakMap<object, Map<string, unknown>>();

  /**
   * Strip một field chuỗi của payload đọc. Chỉ chuỗi parse được thành
   * JSON object/array (hoặc JSON string bọc JSON object/array — double-
   * encoded) mới xét tiếp; scalar/text thường (xm/jzh/fknr của MsgSendVo,
   * mẫu `{0}`, chuỗi không phải JSON hợp lệ) giữ nguyên văn. Chuỗi JSON
   * không chứa field phải strip cũng giữ nguyên văn (không reformat dữ
   * liệu nghiệp vụ/display); chỉ khi có field bị loại mới stringify lại.
   * `jsonDepth` = số lớp chuỗi JSON đã bọc quanh chuỗi này.
   */
  function walkString(
    value: string,
    jsonDepth: number,
    depth = 0,
    ancestors: ReadonlySet<string> = new Set(),
  ): string | null {
    // mrqc r13 s4: chuỗi tổ tiên đang được khung ngoài strip —
    // lần gọi đệ quy cùng chuỗi trả nguyên để không tăng lớp giả.
    if (ancestors.has(value)) return value;
    if (looksLikeJsonContainerOrString(value)) {
      let parsed: unknown;
      try {
        // mrqc r10 s4: bỏ BOM/khoảng trắng đầu trước parse như guard.
        parsed = JSON.parse(value.trimStart());
      } catch {
        parsed = undefined;
      }
      if (Array.isArray(parsed) || isPlainObject(parsed)) {
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
        const stripped = walk(parsed, jsonDepth + 1, depth + 1, ancestors);
        // mrqc r26 s4: khóa trùng che cặp gián tiếp trên văn bản
        // gốc — bản parse lành tính nhưng chuỗi gốc mang bí mật,
        // chuẩn hóa lại bản đã null phía giá trị.
        if (jsonTextHasSecretKey(value.trimStart())) {
          const loosePairs = parseLooseJsonWhole(value.trimStart())?.pairs ?? [];
          return JSON.stringify(
            // mrqc r28 s4: JWK trùng khóa che ngữ cảnh gỡ sâu.
            // mrqc r29 s4: columnar trùng khóa che tiêu đề null ô.
            // mrqc r31 s4: secret-manager trùng khóa che ngữ cảnh null sâu.
            // mrqc r61 s4: secret tách trùng khóa che mảnh gỡ sâu.
            applyHexSeedStripDeep(
            applySplitStripDeep(
            applyDescriptorStripDeep(
            applySecretManagerStripDeep(
            applyK8sStrip(
              applyColumnarStrip(
                applyJwkStripDeep(
                  applyIndirectStrip(
                    stripped,
                    loosePairs.map((p) => [p.key, p.value] as [string, unknown]),
                  ),
                  loosePairs,
                ),
                loosePairs.map((p) => [p.key, p.value] as [string, unknown]),
              ),
              loosePairs.map((p) => [p.key, p.value] as [string, unknown]),
            ),
            loosePairs,
            ),
            loosePairs,
            ),
            loosePairs,
            ),
            loosePairs,
            ),
          );
        }
        if (JSON.stringify(stripped) !== JSON.stringify(parsed)) {
          return JSON.stringify(stripped);
        }
        // mrqc r13 s4: bản parse không đổi vẫn phải xét lớp mã hóa
        // của chính chuỗi (rot13 JSON khóa lành tính ở gốc) ở dưới.
      } else if (typeof parsed === 'string' && looksLikeJsonContainerOrString(parsed)) {
        // Lớp bọc string: giữ nguyên số lớp mã hóa, chỉ strip lớp trong.
        const inner = walkString(parsed, jsonDepth + 1, depth + 1, ancestors);
        if (inner === null) return null;
        if (inner !== parsed) return JSON.stringify(inner);
      }
      // mrqc r12 s4: JSON một-nháy/malformed toàn chuỗi — strip
      // trên bản parse lỏng; lành tính giữ nguyên văn một-nháy,
      // có field bị loại/khóa trùng bí mật thì chuẩn hóa JSON.
      const loose = parseLooseJsonWhole(value.trimStart());
      if (loose?.overflow) return null;
      if (loose && loose.value !== null && typeof loose.value === 'object') {
        if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
        const stripped = walk(loose.value, jsonDepth + 1, depth + 1, ancestors);
        if (
          loosePairsHaveSecret(loose.pairs) ||
          JSON.stringify(stripped) !== JSON.stringify(loose.value)
        ) {
          return JSON.stringify(
            // mrqc r29 s4: columnar trùng khóa che tiêu đề null ô.
            // mrqc r31 s4: secret-manager trùng khóa che ngữ cảnh null sâu.
            // mrqc r61 s4: secret tách trùng khóa che mảnh gỡ sâu.
            applyHexSeedStripDeep(
            applySplitStripDeep(
            applyDescriptorStripDeep(
            applySecretManagerStripDeep(
            applyK8sStrip(
              applyColumnarStrip(
                applyJwkStripDeep(
                  applyIndirectStrip(
                    stripped,
                    loose.pairs.map((p) => [p.key, p.value] as [string, unknown]),
                  ),
                  loose.pairs,
                ),
                loose.pairs.map((p) => [p.key, p.value] as [string, unknown]),
              ),
              loose.pairs.map((p) => [p.key, p.value] as [string, unknown]),
            ),
            loose.pairs,
            ),
            loose.pairs,
            ),
            loose.pairs,
            ),
            loose.pairs,
            ),
          );
        }
      }
      if (
        loose &&
        typeof loose.value === 'string' &&
        looksLikeJsonContainerOrString(loose.value)
      ) {
        const inner = walkString(loose.value, jsonDepth + 1, depth + 1, ancestors);
        if (inner === null) return null;
        if (inner !== loose.value) return JSON.stringify(inner);
      }
    }
    // mrqc r24 s4: URL userinfo bất biến theo rot13 (cả hai cách
    // đọc đều là user:pass@host) — strip bản plain trước, không để
    // ứng viên rot13 biến mật khẩu thành ahyy rồi guard vẫn báo;
    // phần còn lại (lớp mã hóa/JSON nhúng cùng chuỗi) xét tiếp ở
    // bản đã strip qua đệ quy có tổ tiên.
    // mrqc r27 s4: khóa credential phi-Latin (密码/令牌) cũng bất
    // biến theo rot13 nên cùng xử lý, nếu không strip YAML/CSV/XML
    // chứa 密码 cho ra 密码: ahyy và guard vẫn chặn bản đã strip.
    // mrqc r35 s4: tổng quát mọi structured secret đọc được ở
    // bản plain (cặp trần/URL query giữa văn xuôi kèm limit=100/
    // flag=false từng sinh ứng viên quoted-printable =10/=fa rồi
    // strip mã hóa lại toàn chuỗi) — strip plain trước, phần còn
    // lại xét tiếp ở bản đã strip qua đệ quy có tổ tiên; lớp mã
    // hóa thật không đọc được ở plain nên vẫn qua ứng viên dưới.
    if (hasStructuredSecret(value)) {
      const stripped = stripStructuredText(value);
      if (stripped !== value) {
        return walkString(
          stripped,
          jsonDepth,
          depth + 1,
          new Set(ancestors).add(value),
        );
      }
    }
    // mrqc r11 s4: lớp mã hóa URL/HTML/base64/hex/\uXXXX và JSON
    // nhúng trong text tự do — strip ở lớp giải mã/đoạn nhúng rồi
    // mã hóa lại cùng dạng/giữ nguyên phần text còn lại; lành tính
    // giữ nguyên văn, vượt giới hạn lớp/vượt trần quét kèm dấu
    // hiệu khóa bí mật thì null hóa fail-closed như guard.
    for (const candidate of decodeCandidates(value)) {
      // mrqc r13 s4: tập tổ tiên chặn ping-pong rot13/đảo ngược.
      if (ancestors.has(candidate.decoded)) continue;
      // mrqc r17 s4: nén không giải được null hóa fail-closed.
      if (candidate.undecodable) return null;
      const candidateHasLayer =
        looksLikeJsonContainerOrString(candidate.decoded) ||
        hasEncodedLayer(candidate.decoded) ||
        // mrqc r24 s4: ứng viên cùng lớp xét theo altState (null
        // biến đổi ahyy/llun lành tính như guard).
        hasStructuredSecret(candidate.decoded, candidate.sameLayer ?? null) ||
        embeddedJsonSegments(candidate.decoded).segments.length > 0;
      if (!candidateHasLayer) continue;
      if (!candidate.sameLayer && jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      const stripped = walkString(
        candidate.decoded,
        jsonDepth + (candidate.sameLayer ? 0 : 1),
        depth + 1,
        new Set(ancestors).add(value),
      );
      if (stripped === null) return null;
      if (stripped !== candidate.decoded) return candidate.encode(stripped);
    }
    if (ancestors.has(value)) return value;
    const embedded = embeddedJsonSegments(value);
    if (embedded.overflow && textHasSecretKeyHint(value)) return null;
    if (embedded.segments.length > 0) {
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      let out = '';
      let cursor = 0;
      let changed = false;
      for (const segment of embedded.segments) {
        const stripped = walk(segment.parsed, jsonDepth + 1, depth + 1, ancestors);
        out += value.slice(cursor, segment.start);
        if (
          !loosePairsHaveSecret(segment.pairs) &&
          JSON.stringify(stripped) === JSON.stringify(segment.parsed)
        ) {
          // mrqc r13 s4: đoạn parse không đổi vẫn xét lớp mã hóa
          // của chính đoạn (rot13 JSON nhúng trong text).
          const segmentStripped = walkString(
            segment.text,
            jsonDepth,
            depth + 1,
            new Set(ancestors).add(value),
          );
          if (segmentStripped === null) {
            out += 'null';
            changed = true;
          } else {
            out += segmentStripped;
            if (segmentStripped !== segment.text) changed = true;
          }
        } else {
          out += JSON.stringify(
            // mrqc r29 s4: columnar trùng khóa che tiêu đề null ô.
            // mrqc r31 s4: secret-manager trùng khóa che ngữ cảnh null sâu.
            // mrqc r61 s4: secret tách trùng khóa che mảnh gỡ sâu.
            applyHexSeedStripDeep(
            applySplitStripDeep(
            applyDescriptorStripDeep(
            applySecretManagerStripDeep(
            applyK8sStrip(
              applyColumnarStrip(
                applyJwkStripDeep(
                  applyIndirectStrip(
                    stripped,
                    segment.pairs.map((p) => [p.key, p.value] as [string, unknown]),
                  ),
                  segment.pairs,
                ),
                segment.pairs.map((p) => [p.key, p.value] as [string, unknown]),
              ),
              segment.pairs.map((p) => [p.key, p.value] as [string, unknown]),
            ),
            segment.pairs,
            ),
            segment.pairs,
            ),
            segment.pairs,
            ),
            segment.pairs,
            ),
          );
          changed = true;
        }
        cursor = segment.end;
      }
      out += value.slice(cursor);
      const embeddedOut = changed ? out : value;
      // mrqc r21 s4: JSON nhúng lành tính không che container
      // phi-JSON cùng chuỗi (HTML có script lành tính + data-token).
      return hasStructuredSecret(embeddedOut)
        ? stripStructuredText(embeddedOut)
        : embeddedOut;
    }
    // mrqc r21 s4: container phi-JSON strip theo span giá trị.
    return hasStructuredSecret(value) ? stripStructuredText(value) : value;
  }

  function walk(
    v: unknown,
    jsonDepth: number,
    depth = 0,
    ancestors: ReadonlySet<string> = new Set(),
  ): unknown {
    if (typeof v === 'string') return walkString(v, jsonDepth, depth, ancestors);
    // mrqc r13 s4: function/Symbol chứa bí mật (gắn trên function,
    // description là JSON bí mật) null hóa; lành tính giữ nguyên.
    if (typeof v === 'function' || typeof v === 'symbol') {
      return hasNonNullSecretField(v) ? null : v;
    }
    if (v === null || typeof v !== 'object') return v;
    // mrqc r10 s4: lồng cực sâu null hóa nhánh, không tràn stack.
    if (depth > MAX_OBJECT_DEPTH) return null;
    // mrqc r12 s4: Proxy revoked/trap ném lỗi ở bất kỳ thao tác
    // nào (isArray/getPrototypeOf/entries/ownKeys) null hóa nhánh
    // fail-closed thay vì throw ra caller.
    try {
      // mrqc r14 s4: thenable plain-object/mảng và WeakRef không
      // strip theo field được — null hóa nhánh fail-closed thay vì
      // giữ `then`/bản sao WeakRef hỏng cho consumer await/deref.
      if (isOpaqueContainerOrThenable(v)) return null;
      return walkObject(v, jsonDepth, depth, ancestors);
    } catch {
      return null;
    }
  }

  function walkObject(
    v: object,
    jsonDepth: number,
    depth: number,
    ancestors: ReadonlySet<string>,
  ): unknown {
    const cacheKey = `${jsonDepth}:${depth}`;
    if (Array.isArray(v)) {
      if (v.length > MAX_ARRAY_LENGTH) return null;
      // mrqc r21 s4: mảng byte/ký tự ghép thành bí mật null hóa
      // cả nhánh như TypedArray chứa bí mật.
      if (arrayEncodedSecret(v)) return null;
      let byDepth = seen.get(v);
      if (byDepth?.has(cacheKey)) return byDepth.get(cacheKey);
      const out: unknown[] = [];
      if (!byDepth) {
        byDepth = new Map();
        seen.set(v, byDepth);
      }
      byDepth.set(cacheKey, out);
      // mrqc r26 s4: tuple [tên credential, bí mật] null phía giá
      // trị, phần tử còn lại strip như thường.
      const tupleCredential =
        v.length >= 2 &&
        (isCredentialNameValue(v[0]) ||
          (typeof v[0] === 'string' &&
            hexSeedName(v[0]) &&
            hexSeedMaterial(v[1], true)));
      // mrqc r57 s4: phần tử thuộc cửa sổ mnemonic BIP39 null
      // hóa, phần tử lành tính còn lại strip như thường.
      const mnemonicIndices = new Set<number>();
      for (const [from, to] of bip39MnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r63 s4: phần tử thuộc cửa sổ share SLIP-0039
      // null hóa như mnemonic BIP39 trên.
      for (const [from, to] of slip39ShareArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r64 s4: phần tử thuộc cửa sổ mnemonic Electrum
      // null hóa như mnemonic BIP39 trên.
      for (const [from, to] of electrumMnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r65 s4: phần tử thuộc cửa sổ mnemonic Polyseed
      // null hóa như mnemonic BIP39 trên.
      for (const [from, to] of polyseedMnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r66 s4: phần tử thuộc cửa sổ mnemonic Monero
      // legacy null hóa như mnemonic BIP39 trên.
      for (const [from, to] of moneroLegacyMnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r67 s4: phần tử thuộc cửa sổ mnemonic Algorand
      // null hóa như mnemonic BIP39 trên.
      for (const [from, to] of algorandMnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r68 s4: phần tử thuộc cửa sổ mnemonic TON
      // null hóa như mnemonic BIP39 trên.
      for (const [from, to] of tonMnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r69 s4: phần tử thuộc mảng mnemonic đánh số
      // null hóa như mnemonic BIP39 trên.
      for (const [from, to] of numberedMnemonicArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r70 s4: phần tử thuộc mảng khối secret numbers
      // XLS-12 null hóa như mnemonic BIP39 trên.
      for (const [from, to] of xrplSecretNumberArrayWindows(v)) {
        for (let index = from; index < to; index += 1) {
          mnemonicIndices.add(index);
        }
      }
      // mrqc r61 s4: phần tử mảnh secret tách null hóa, phần tử
      // lành tính còn lại strip như thường.
      const splitIndices = splitSecretArrayIndices(v);
      v.forEach((item, index) => {
        out.push(
          (tupleCredential && index === 1) ||
            mnemonicIndices.has(index) ||
            splitIndices.has(index)
            ? null
            : walk(item, jsonDepth, depth + 1, ancestors),
        );
      });
      return out;
    }
    if (isPlainObject(v)) {
      let byDepth = seen.get(v);
      if (byDepth?.has(cacheKey)) return byDepth.get(cacheKey);
      const out: Record<string, unknown> = {};
      if (!byDepth) {
        byDepth = new Map();
        seen.set(v, byDepth);
      }
      byDepth.set(cacheKey, out);
      const processed = new Set<string>();
      const allEntries: Array<[string, unknown]> = [];
      const processEntries = (entries: [string, unknown][]) => {
        // mrqc r26 s4: cặp gián tiếp xét trên mọi entry đã thấy
        // (kể cả đợt khóa thêm muộn) — phía giá trị null hóa.
        const indirect = indirectPairSecret([...allEntries, ...entries]);
        // mrqc r32 s4: descriptor xét trên mọi entry đã thấy,
        // giá trị generic null hóa (preserve không cứu được).
        const descriptor = descriptorSecret([...allEntries, ...entries]);
        // mrqc r28 s4: thành viên riêng JWK gỡ tuyệt đối như
        // credential (preserve không giữ được), phần công khai giữ.
        const jwkKeys = jwkPrivateKeys([...allEntries, ...entries]);
        // mrqc r61 s4: khóa mảnh secret tách gỡ tuyệt đối như
        // credential (preserve không giữ được), anh em lành tính giữ.
        const splitKeys = splitSecretKeys([...allEntries, ...entries]);
        // mrqc r62 s4: khóa seed hex gỡ tuyệt đối như credential.
        const hexSeedKeySet = hexSeedKeys([...allEntries, ...entries]);
        for (const [key, val] of entries) {
          processed.add(key);
          allEntries.push([key, val]);
          const norm = normalizeKey(key);
          if (jwkKeys.has(key)) continue;
          if (splitKeys.has(key)) continue;
          if (hexSeedKeySet.has(key)) continue;
          if (key.trim().normalize('NFKD') === '__proto__' || isCredentialKey(key)) continue;
          if (TECHNICAL_FIELDS.has(norm) && !keep.has(norm)) continue;
          // mrqc r12 s4: toJSON hàm tự khai sẽ được JSON.stringify
          // gọi sau strip và có thể trả bí mật — bỏ, giữ dữ liệu thật.
          if (key === 'toJSON' && typeof val === 'function') continue;
          out[key] =
            (indirect && indirectKeyKind(key) === 'value') ||
            (descriptor && descriptorValueKey(key))
              ? null
              : walk(val, jsonDepth, depth + 1, ancestors);
        }
      };
      processEntries(Object.entries(v));
      // mrqc r16 s4: getter/trap thêm khóa trong lúc strip đọc —
      // tái entries để khóa lành tính mới không bị strip thầm và
      // khóa credential mới vẫn bị loại theo cùng luật; liệt kê
      // vẫn đổi ở lần đối chiếu thứ hai thì null hóa fail-closed.
      for (let round = 0; round < 2; round += 1) {
        const added = Object.entries(v).filter(([key]) => !processed.has(key));
        if (added.length === 0) break;
        if (round === 1) return null;
        processEntries(added);
      }
      // mrqc r26 s4: phía tên credential xuất hiện ở đợt thêm
      // muộn sau khi phía giá trị đã strip — null hồi tố.
      applyIndirectStrip(out, allEntries);
      // mrqc r28 s4: ngữ cảnh kty xuất hiện ở đợt thêm muộn sau
      // khi thành viên riêng đã strip — gỡ hồi tố.
      applyJwkStrip(out, allEntries);
      // mrqc r29 s4: tiêu đề/hàng columnar xuất hiện ở đợt thêm
      // muộn sau khi ô bí mật đã strip — null ô hồi tố.
      applyColumnarStrip(out, allEntries);
      // mrqc r30 s4: kind Secret xuất hiện ở đợt thêm muộn sau
      // khi data/stringData đã strip — null giá trị hồi tố.
      applyK8sStrip(out, allEntries);
      // mrqc r31 s4: ngữ cảnh secret-manager xuất hiện ở đợt thêm
      // muộn sau khi giá trị đã strip — null giá trị hồi tố.
      applySecretManagerStrip(out, allEntries);
      // mrqc r32 s4: marker descriptor xuất hiện ở đợt thêm muộn
      // sau khi giá trị generic đã strip — null hồi tố.
      applyDescriptorStrip(out, allEntries);
      // mrqc r61 s4: mảnh còn lại/scheme xuất hiện ở đợt thêm
      // muộn sau khi mảnh đầu đã strip — gỡ hồi tố.
      applySplitStrip(out, allEntries);
      // mrqc r62 s4: ngữ cảnh/seed xuất hiện ở đợt thêm muộn
      // sau khi vật liệu đã strip — gỡ hồi tố; Proxy giấu ngữ
      // cảnh khi vật liệu hiện (hoặc ngược lại) probe trực tiếp
      // phía còn thiếu như guard.
      applyHexSeedStrip(out, allEntries);
      {
        const hasClue = allEntries.some(
          ([key, val]) =>
            val !== null &&
            val !== undefined &&
            (hexSeedName(key) ||
              HEX_SEED_CONTEXT_KEYS.has(normalizeSecretKey(key)) ||
              hexSeedMaterial(val)),
        );
        if (hasClue) {
          const probed: Array<[string, unknown]> = [];
          for (const name of [
            ...HEX_SEED_PROBE_KEYS,
            ...HEX_SEED_CONTEXT_PROBE_KEYS,
            ...HEX_SEED_MATERIAL_PROBE_KEYS,
          ]) {
            if (processed.has(name)) continue;
            const desc = Object.getOwnPropertyDescriptor(v, name);
            const val = (v as Record<string, unknown>)[name];
            if (desc || (val !== null && val !== undefined)) {
              probed.push([name, val]);
            }
          }
          if (probed.length > 0) {
            applyHexSeedStrip(out, [...allEntries, ...probed]);
          }
        }
      }
      // mrqc r61 s4: Proxy ownKeys giấu một mảnh trong khi mảnh
      // đầu hiện và đã sao chép — probe tên mảnh còn thiếu như
      // guard rồi gỡ hồi tố; object lành tính giữ nguyên.
      {
        const hasFragment = allEntries.some(
          ([key, val]) =>
            val !== null && val !== undefined && splitProbeVisibleKey(key),
        );
        if (hasFragment) {
          const probed: Array<[string, unknown]> = [];
          for (const name of SPLIT_PROBE_KEYS) {
            if (processed.has(name)) continue;
            const desc = Object.getOwnPropertyDescriptor(v, name);
            const val = (v as Record<string, unknown>)[name];
            if (desc || (val !== null && val !== undefined)) {
              probed.push([name, val]);
            }
          }
          if (probed.length > 0) {
            applySplitStrip(out, [...allEntries, ...probed]);
          }
        }
      }
      // mrqc r32 s4: Proxy ownKeys giấu phía ngữ cảnh (marker/
      // tên credential/Type SecureString) trong khi phía giá trị
      // generic hiện và đã được sao chép — probe trực tiếp phía
      // còn thiếu như guard rồi null hồi tố; object lành tính
      // liệt kê trung thực không thấy phía giấu nên giữ nguyên.
      {
        if (
          allEntries.some(
            ([key, val]) =>
              DESCRIPTOR_VALUE_KEYS.has(normalizeSecretKey(key)) &&
              val !== null &&
              val !== undefined,
          )
        ) {
          const probed: Array<[string, unknown]> = [];
          for (const name of [
            'sensitive', 'Sensitive', 'isSensitive', 'masked',
            'Masked', 'isMasked', 'confidential', 'isConfidential',
            'fieldType', 'inputType', 'classification',
            'sensitivity', 'visibility', 'type', 'Type', 'kind',
            'Kind', 'name', 'Name', 'key', 'Key', 'field',
            'header', 'code', 'path', 'value', 'Value', 'values',
            'content', 'Content', 'val', 'data', 'Data', 'text',
            'default', 'defaultValue', 'payload', 'Payload',
            'id', 'Id', 'ID', 'spec', 'Spec', 'encryptedData',
            'request_id', 'requestId', 'lease_id', 'leaseId',
            'lease_duration', 'leaseDuration', 'renewable',
            'wrap_info', 'wrapInfo', 'metadata', 'Metadata',
            'dataCrc32c',
          ]) {
            if (processed.has(name)) continue;
            const desc = Object.getOwnPropertyDescriptor(v, name);
            const val = (v as Record<string, unknown>)[name];
            if (desc || (val !== null && val !== undefined)) {
              probed.push([name, val]);
            }
          }
          if (probed.length > 0) {
            const combined = [...allEntries, ...probed];
            applyIndirectStrip(out, combined);
            applySecretManagerStrip(out, combined);
            applyDescriptorStrip(out, combined);
          }
        }
      }
      return out;
    }
    // mrqc r10 s4: container không plain (Map/Set/Date/String
    // wrapper/instance) lành tính giữ nguyên; chứa bí mật non-null
    // mọi cấp thì null hóa fail-closed thay vì trả nguyên.
    if (hasNonNullSecretField(v)) return null;
    // mrqc r11/r12 s4: container lạ có getter/Proxy get-trap lật
    // giá trị sau lần kiểm trên — trả nguyên tham chiếu thì lần
    // serialize/đọc sau mới lộ bí mật. Container thật ổn định
    // (Map/Set/Date/class dữ liệu thường) giữ nguyên tham chiếu;
    // còn lại chốt snapshot đọc một lần rồi strip bản snapshot
    // (snapshot lộ bí mật cũng bị strip/null), snapshot lỗi thì
    // null fail-closed.
    if (isStableValue(v)) return v;
    let snapshot: unknown;
    try {
      snapshot = snapshotPayloadValue(v);
    } catch {
      return null;
    }
    return walk(snapshot, jsonDepth, depth + 1, ancestors);
  }

  /**
   * dot-1375/1387 — strip field kỹ thuật/credential BÊN TRONG chuỗi JSON
   * lồng (`ContentData` của MsgNoticeQueue, `DefaultContentData` của nhóm
   * thông báo) trước khi trả browser, giữ nguyên field/shape chuỗi để
   * consumer hiện tại không vỡ: FE chỉ dùng bản `parsed` của ContentData
   * (TinNhanClient) hoặc không dùng chuỗi gốc (tin đã gửi/chưa đọc/chờ xử
   * lý), còn DefaultContentData được hiển thị nguyên chuỗi ở NoticeGroups
   * ("Dữ liệu mẫu") nên phải giữ field dạng chuỗi parse được.
   *
   * - JSON object/array hợp lệ → `JSON.stringify(stripPayload(parsed))`,
   *   cùng `preserve` theo endpoint như tầng ngoài; credential/`__proto__`
   *   vẫn strip tuyệt đối. Field nghiệp vụ (xm/jzh/fknr...) giữ nguyên.
   *   Field chuỗi JSON lồng bên trong (double-encoded) strip đệ quy qua
   *   `walkString`; chuỗi con không phải JSON hợp lệ giữ nguyên văn như
   *   scalar nghiệp vụ (chỉ chuỗi gốc ContentData mới null hóa, dưới đây).
   * - Double-encoded ở gốc (chuỗi JSON bọc chuỗi JSON object/array) giữ
   *   nguyên số lớp mã hóa, strip lớp trong cùng `preserve`/`onInvalid`.
   * - JSON nguyên thủy (`123`, `"abc"`, `true`) không có field để lộ →
   *   giữ nguyên văn, không reformat.
   * - null/undefined/'' giữ nguyên.
   * - Không phải JSON hợp lệ: theo `onInvalid`. Mặc định 'keep' giữ nguyên
   *   văn — dành cho DefaultContentData, nơi chuỗi có thể là mẫu hiển thị
   *   ngoài hợp đồng JSON và việc xóa sẽ làm trắng cột "Dữ liệu mẫu" của
   *   dữ liệu hợp lệ (residual đã ghi nhận: chuỗi ngoài hợp đồng JSON
   *   không strip theo field được). 'null' dành cho ContentData: hợp đồng
   *   ghi là `JSON.stringify(sendvo)`, FE không dùng chuỗi gốc và bản
   *   `parsed` vốn đã null khi parse lỗi, nên null hóa không đổi hành vi
   *   hiển thị mà đóng luôn đường rò qua chuỗi malformed.
   * - Vượt {@link MAX_JSON_STRING_DEPTH} lớp mã hóa: null bất kể
   *   `onInvalid` (fail-closed; khác invalid-JSON ở chỗ chuỗi này chắc
   *   chắn là JSON lồng sâu bất thường, không phải mẫu hiển thị).
   */
  function stripJsonStringTop(
    value: string | null | undefined,
    onInvalid: 'keep' | 'null',
    jsonDepth: number,
  ): string | null | undefined {
    if (value === null || value === undefined || value.trim() === '') return value;
    let parsed: unknown;
    try {
      parsed = JSON.parse(value.trimStart());
    } catch {
      parsed = undefined;
    }
    if (Array.isArray(parsed) || isPlainObject(parsed)) {
      if (jsonDepth >= MAX_JSON_STRING_DEPTH) return null;
      const stripped = walk(parsed, jsonDepth + 1);
      if (JSON.stringify(stripped) !== JSON.stringify(parsed)) {
        return JSON.stringify(stripped);
      }
      // mrqc r13 s4: bản parse không đổi vẫn xét lớp mã hóa của
      // chính chuỗi (rot13 JSON) trước khi trả bản chuẩn hóa.
      const candidate = walkString(value, jsonDepth);
      if (candidate === null) return null;
      return candidate !== value ? candidate : JSON.stringify(stripped);
    }
    if (typeof parsed === 'string' && looksLikeJsonContainerOrString(parsed)) {
      const inner = stripJsonStringTop(parsed, onInvalid, jsonDepth + 1);
      if (inner === null || inner === undefined) return null;
      if (inner !== parsed) return JSON.stringify(inner);
      const candidate = walkString(value, jsonDepth);
      if (candidate === null) return null;
      return candidate;
    }
    if (parsed !== undefined) return value;
    // mrqc r12 s4: một-nháy/malformed/mã hóa/nhúng không còn giữ
    // nguyên văn theo onInvalid=keep khi chứa bí mật — walkString
    // strip các lớp đó; lành tính không đổi thì mới theo onInvalid
    // (mẫu hiển thị giữ nguyên, ContentData malformed null hóa).
    const stripped = walkString(value, jsonDepth);
    if (stripped === null) return null;
    if (stripped !== value) return stripped;
    return onInvalid === 'null' ? null : value;
  }

  return { walk, stripJsonStringTop };
}

/**
 * Trả bản sao đã strip (không sửa input). Mảng/object lồng nhau được xử lý
 * đệ quy; field chuỗi là JSON object/array (kể cả double-encoded) được
 * strip đệ quy trong chuỗi (dot-1387, xem `walkString`); giá trị nguyên
 * thủy còn lại và object không phải plain-object (Date...) giữ nguyên.
 * Chuỗi JSON lồng vượt giới hạn lớp bị null hóa (fail-closed).
 */
export function stripPayload<T>(value: T, preserve: readonly string[] = []): T {
  return createStripper(preserve).walk(value, 0) as T;
}

export function stripJsonString(
  value: string | null | undefined,
  preserve: readonly string[] = [],
  onInvalid: 'keep' | 'null' = 'keep',
): string | null | undefined {
  return createStripper(preserve).stripJsonStringTop(value, onInvalid, 0);
}
