import { z } from 'zod';
import { hasNonNullSecretField, snapshotPayloadValue } from './strip-payload';

/**
 * mrqc r5 s4 — chặn field bí mật non-null mọi cấp, fail-closed,
 * cho họ schema passthrough còn lại sau vòng 4: manage-api/
 * mrqc-api/users/clients-data (baseapi.ts từ vòng 7 dùng chung
 * bản này thay bản sao kiểm-output). Field lạ passthrough từng
 * lọt qua stripPayload hoặc bị strip/transform thầm thành null
 * thay vì báo payload lệch spec.
 *
 * Kiểm trên INPUT gốc (pipe) chứ không phải output: field khai
 * báo sai kiểu chứa bí mật lồng (vd Xm={apiKey}) bị
 * nullableStr/optStr transform thành null trước superRefine trên
 * output nên kiểm output sẽ sót. Quét đệ quy object/mảng/chuỗi
 * JSON lồng tối đa 5 lớp mã hóa (vượt giới hạn fail-closed như
 * stripPayload); bí mật null/thiếu và []/0/null/false nghiệp vụ
 * thật giữ nguyên, extra lành tính passthrough giữ nguyên.
 * `allowTopKeys` chỉ dành cho schema token (AppToken Token /
 * GetTokenData token / UserIdentity Token-TokenType-
 * MustChangePassword cấp trên cùng là giá trị hợp lệ duy nhất);
 * bí mật lồng cấp sâu hơn vẫn chặn.
 *
 * mrqc r7 s4: mảnh key bí mật/chuẩn hóa Unicode/quét thuần chuyển
 * về strip-payload.ts làm nguồn duy nhất (strip + validator
 * client code-match/sso-admin-grid dùng chung, không zod); file
 * này chỉ còn bọc schema zod + re-export để caller cũ không đổi.
 *
 * mrqc r17 s4: quét thuần nay giải cả gzip/zlib/raw-deflate,
 * base85 (Ascii85/b85), XOR 1 byte, mã hóa lồng nhau và probe
 * ownKeys mở rộng (credential biến thể + khóa chứa tên lành tính)
 * trong strip-payload.ts; schema ở đây tự hưởng qua
 * hasNonNullSecretField/snapshot như các vòng trước.
 *
 * mrqc r20 s4: quét thuần nay xét cả gzip nhiều member/nối đuôi/
 * header, base85 Z85, hex ngắn, XOR khóa lặp nhiều byte và probe
 * ownKeys biến thể trang trí/hai cấp/tiếng Việt + ba lượt probe
 * trong strip-payload.ts; schema ở đây tự hưởng như trên.
 *
 * mrqc r21 s4: quét thuần nay xét cả container phi-JSON (XML/HTML,
 * YAML/TOML/INI/env/header, query/form/cookie, PHP serialize,
 * JWT/PEM), data-URI/hex phân cách/base58/Caesar/Atbash/ROT47,
 * mảng byte/ký tự, SharedArrayBuffer và container mờ WASM/
 * MessagePort trong strip-payload.ts; HTML toàn văn lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r22 s4: sửa hồi quy vòng 21 — giả thuyết XOR-nén suy khóa
 * ép magic vòng 20 từng fail-closed oan trên GUID/mã định danh
 * lành tính ở màn người dùng/nhật ký; nay undecodable của giả
 * thuyết đó chỉ giữ khi nội dung giải nén kiểm chứng được, bí
 * mật non-null thật vẫn chặn, schema ở đây tự hưởng như trên.
 *
 * mrqc r23 s4: tên credential exact ngắn/tiếng Việt (otp/pin/
 * csrf/xsrf/totp/mfa/salt/nonce/matKhau + compound otpCode/
 * userPin...) nay được nhận diện theo segment ở cả khóa object/
 * JSON thường trong strip-payload.ts, không chỉ container văn
 * bản cấu trúc vòng 21; shipping/opinion/hotpot, metadata
 * pinLength/mfaEnabled và []/0/null/false giữ nguyên, schema ở
 * đây tự hưởng như trên. Cùng vòng: chuỗi JWT của khóa được
 * phép cấp trên cùng (AppToken Token/GetTokenData token) không
 * còn bị quét chuỗi chặn oan như live GetAppToken vòng 23 —
 * phân biệt theo schema token qua allowTopKeys, không nới guard
 * toàn cục; bí mật kèm theo/lồng vẫn fail-closed.
 *
 * mrqc r24 s4: quét thuần nay xét cả mapping/header/env ngắt dòng
 * CRLF/CR/LS/PS/NEL, danh sách cặp phẩy/khoảng trắng (logfmt/
 * conninfo), connection string .NET (khóa có khoảng trắng, ; cuối,
 * giá trị quote/brace) và mật khẩu URL userinfo trong
 * strip-payload.ts; credential null/rỗng, URL không mật khẩu và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r25 s4: quét thuần nay xét cả container bảng cột-hàng
 * (CSV/TSV/PSV/markdown/bảng HTML/SQL INSERT), multipart
 * form-data, SQL gán literal cho cột credential, YAML giá trị
 * dòng sau/block scalar, header gấp dòng, tiền tố diff/quote/
 * bullet và cặp pipe/khóa:giá trị trong strip-payload.ts;
 * credential null/rỗng/không có và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r26 s4: cặp tên–giá trị gián tiếp (object name/key/field/
 * header/code/path + value/content, tuple [tên, bí mật], YAML
 * name/value, HTML dl/hàng bảng khóa–giá trị, XML entry/name-
 * value) nay fail-closed trong strip-payload.ts; tên credential
 * giá trị null, metadata pinLength/shipping và []/0/null/false
 * nghiệp vụ giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r27 s4: tên credential không phải tiếng Anh (密码/令牌/
 * 密钥 vendor gốc Trung Quốc, パスワード, 비밀번호, пароль,
 * รหัสผ่าน, كلمة المرور, cụm tiếng Việt maXacThuc/khoaBiMat)
 * nay được nhận diện trong strip-payload.ts thay vì chuẩn hóa
 * thành chuỗi rỗng rồi lọt qua; metadata 密码长度/令牌类型,
 * khóa nghiệp vụ 姓名/科室 và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r28 s4: họ JWK/JWKS/COSE_Key — thành viên khóa riêng
 * tên một ký tự (d/p/q/dp/dq/qi/k/oth/priv) nay fail-closed
 * theo ngữ cảnh kty/hình dạng JWK mạnh/nhãn COSE trong
 * strip-payload.ts; JWK công khai, d/p/q nghiệp vụ ngoài ngữ
 * cảnh, GetAppToken Token JWT, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên, schema ở
 * đây tự hưởng như trên.
 *
 * mrqc r29 s4: residual vòng 28 — bảng cột–hàng dạng object
 * (headers/columns/fields/schema.fields/DataTable Columns +
 * rows/data/values, Sheets values hàng tiêu đề, cặp song song
 * keys/values, YAML flow) và plist tổng quát (<key>token</key>
 * <string>...</string>) nay fail-closed theo bố cục/cặp key-
 * value trong strip-payload.ts; cột metadata pinLength/
 * tokenLength, ô null, bảng/plist lành tính, GUID/số liệu,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r30 s4: residual vòng 29 — Kubernetes Secret theo ngữ
 * cảnh (kind: Secret/type kubernetes.io/* + data/stringData/
 * binaryData khóa tùy ý, cả manifest YAML/TOML) và khóa ngắn
 * pass/authCode/derivedKey nay fail-closed trong
 * strip-payload.ts; ConfigMap data, auth trần, metadata
 * passRate/authMethod/derivedKeyLength, GetAppToken Token JWT,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r31 s4: residual vòng 30 — container secret-manager theo
 * ngữ cảnh (Vault KV data.data/data + lease/request, AWS SSM
 * SecureString + Value, GCP payload.data + dataCrc32c/name
 * secrets/versions, Azure Key Vault value + id
 * vault.azure.net/secrets, SealedSecret encryptedData) nay
 * fail-closed trong strip-payload.ts; parameter String, payload
 * topic, id keys/, data.data thiếu dấu Vault, GetAppToken Token
 * JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r32 s4: descriptor tự khai báo nhạy cảm + giá trị generic
 * ({value, sensitive:true}, {type:'password'|'secret'|
 * 'CONCEALED', value}, {masked:true, key/value}) nay fail-closed
 * trong strip-payload.ts; sensitive:false/masked:false, type
 * lành tính, giá trị null, GetAppToken Token JWT, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false ngoài
 * descriptor giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r33 s4: header Authorization/Cookie nhúng trong chuỗi tự
 * do (văn xuôi/log/curl/backtick, Bearer trần, tham số Digest/
 * AWS4, cặp cookie kèm thuộc tính) nay fail-closed trong
 * strip-payload.ts; mô tả scheme Bearer token/authentication,
 * Authorization null/—, placeholder, Set-Cookie chỉ thuộc tính,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false ngoài header giữ nguyên, schema
 * ở đây tự hưởng như trên.
 *
 * mrqc r34 s4: khóa riêng PGP/PEM thiếu END (cắt cụt, END lệch
 * nhãn/thiếu gạch, PGP PRIVATE KEY BLOCK, OPENSSH/ENCRYPTED,
 * header armor + thân base64/checksum) nay fail-closed trong
 * strip-payload.ts; PUBLIC KEY/CERTIFICATE, marker trần, thân
 * null/[]/0/false/placeholder, GetAppToken Token JWT, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * ngoài armor giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r35 s4: residual vòng 33/34 — cặp tên=giá trị trần giữa
 * văn xuôi/log, URL query/fragment credential nhúng trong văn
 * xuôi/markdown (kể cả signature/sig URL ký sẵn) và PGP MESSAGE
 * (đầy đủ/cắt cụt thiếu END) nay fail-closed trong
 * strip-payload.ts; credential null/rỗng/placeholder, từ trạng
 * thái token=expired, metadata tokenLength/tokenType,
 * shipping/opinion, limit=100/code/key/auth trần, PGP PUBLIC
 * KEY/SIGNED MESSAGE, marker PGP MESSAGE trần/thân
 * null/[]/0/false/placeholder, GetAppToken Token JWT, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * ngoài cặp/armor giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r36 s4: residual vòng 33/35 — cặp trần dấu phân cách
 * khác dấu bằng (token:/X-Api-Key:/"token":/api key:/mật
 * khẩu:, token =>/->/|, cờ CLI --token khoảng trắng hoặc =,
 * -Token, -Dtoken=, ENV/setx khoảng trắng, curl -u user:pass,
 * sshpass -p) và scheme trần Basic/Digest/NTLM/Negotiate nay
 * fail-closed trong strip-payload.ts; giá trị mô tả trần sau
 * dấu yếu (token: string/policy/Bearer, session: không có,
 * giờ/ngày/URL tài liệu, CLI help --token <token>), Basic/
 * Digest authentication mô tả, bảng markdown hàng tiêu đề,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false ngoài cặp giữ nguyên, schema
 * ở đây tự hưởng như trên.
 *
 * mrqc r37 s4: residual vòng 36 — token vendor tiền tố cố
 * định trần (ghp_/github_pat_/glpat-/AKIA/sk_live/whsec_/
 * sk-proj-/xoxb-/AIza/ya29./SG./npm_/hf_/shpat_...) dưới khóa
 * lành tính/giữa văn xuôi nay fail-closed theo định dạng
 * từng hãng trong strip-payload.ts; khóa công khai pk_live,
 * tiền tố trần/thân ngắn, placeholder EXAMPLE/thân x lặp,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false ngoài token giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r38 s4: residual vòng 36/37 — cặp khoảng trắng tự do
 * trong văn xuôi (token <giá trị>, mật khẩu là ..., api key
 * <giá trị>), tên credential nhiều từ dạng code
 * (recoveryCode/verificationCode/passcode/seedPhrase/mnemonic
 * + mã khôi phục/dự phòng/xác minh/kích hoạt), cờ ngắn -p ngữ
 * cảnh mysql/docker login và token không tiền tố trong path
 * URL (/reset/<giá trị>) nay fail-closed trong strip-payload.ts;
 * mô tả/status, metadata recoveryCodeLength, ssh/psql -p cổng,
 * path lành tính, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false ngoài cặp
 * giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r39 s4: residual vòng 38 — URL webhook/bot là
 * capability URL, bí mật trong đoạn path/query đặc thù từng
 * hãng (Slack services/T/B, Telegram bot<id>:, Teams
 * IncomingWebhook, WeChat Work webhook/send?key=) và dạng
 * generic /webhook|/webhooks|/hooks|/hook/<vật liệu>
 * (Discord/Feishu/Mattermost) nay fail-closed trong
 * strip-payload.ts; path mô tả /webhook/status,
 * /webhooks/github, /hooks/pre-commit, placeholder, metadata
 * webhookEnabled/webhookStatus, GetAppToken Token JWT, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r40 s4: hash mật khẩu định dạng cố định trần (bcrypt
 * $2b$12$…, argon2/scrypt PHC, Unix crypt $1$/$5$/$6$/$apr1$/
 * $y$, phpass $P$, Drupal $S$, Django pbkdf2_sha256$…,
 * Werkzeug scrypt:/pbkdf2:sha256:, LDAP {SSHA}/{SMD5}, MySQL
 * native *<40 hex>, PostgreSQL md5<32 hex>) dưới khóa lành
 * tính/giữa văn xuôi nay fail-closed trong strip-payload.ts;
 * nhắc thuật toán, thân cắt cụt, placeholder x lặp/EXAMPLE,
 * metadata hashAlgorithm/hashLength, GetAppToken Token JWT,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 * Cùng vòng: fixture placeholder vòng 39 khôi phục host Slack
 * thật bằng chuỗi ghép (bản hooks.example.com xanh vì không
 * khớp pattern nào, mất coverage miễn trừ placeholder).
 *
 * mrqc r41 s4: dump credential Windows/AD định dạng cố định
 * trần (SAM/pwdump user:RID:LM:NT:::, NetNTLMv1/v2
 * user::domain:challenge:proof:blob, Kerberos $krb5asrep$/
 * $krb5tgs$/$krb5pa$, $DCC2$ cached domain credential) dưới
 * khóa lành tính/giữa văn xuôi nay fail-closed trong
 * strip-payload.ts; nhắc giao thức, dòng passwd uid/gid, SAM
 * rỗng cả LM+NT, placeholder/cắt cụt, MAC/IPv6/giờ, metadata,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r42 s4: khóa riêng ví crypto định dạng cố định trần
 * (BIP32 xprv/yprv/zprv/tprv 111 ký tự base58, WIF/BIP38 bắt
 * buộc base58check checksum hợp lệ) dưới khóa lành tính/giữa
 * văn xuôi nay fail-closed trong strip-payload.ts; xpub công
 * khai, placeholder/thân lặp/cắt cụt/checksum sai, GetAppToken
 * Token JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r43 s4: container khóa riêng/bí mật mã hóa không armor
 * PEM trần (PuTTY PPK Private-Lines, Ansible Vault thân hex,
 * age encrypted file, minisign/signify encrypted secret key,
 * blob OpenSSH private key và DER PKCS#8/Encrypted PKCS#8/
 * SEC1/PKCS#1 base64/hex mất armor) dưới khóa lành tính/giữa
 * văn xuôi nay fail-closed theo header/magic + cấu trúc thân
 * trong strip-payload.ts; nhắc tên định dạng, header trần/
 * placeholder, PPK chỉ Public-Lines, khóa công khai
 * minisign/OpenSSH, DER chứng chỉ/SPKI/RSA public, GetAppToken
 * Token JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r44 s4: residual vòng 43 — keystore/vault blob trần
 * (PKCS#12/PFX, JKS/JCEKS có entry khóa riêng/bí mật, KeePass
 * KDBX, Kerberos keytab, DPAPI blob base64/hex và Bitwarden
 * CipherString) nay fail-closed theo magic + cấu trúc thân
 * trong strip-payload.ts; truststore chỉ chứng chỉ, nhắc tên
 * định dạng, magic/version/enctype sai, thân cắt cụt/
 * placeholder, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r45 s4: residual vòng 44 — blob mã hóa đối xứng trần
 * có magic (OpenSSL/CryptoJS Salted__ + salt + thân bội khối
 * 16, Chromium os_crypt v10/v11/v20 + nonce + thân AES-GCM
 * kèm tag, base64/base64url/hex/X'...'/xuống dòng) nay
 * fail-closed theo magic + cấu trúc thân trong
 * strip-payload.ts; nhắc tên định dạng, magic/phiên bản sai,
 * thân cắt cụt/lệch khối, salt/đuôi toàn 0, placeholder x
 * lặp, base64 văn bản lành tính mở đầu v10/Salted__,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r46 s4: residual vòng 45 — khóa riêng bech32 trần
 * (Nostr nsec/ncryptsec NIP-49, age hậu lượng tử
 * AGE-SECRET-KEY-PQ-1, khóa ký Cardano CIP-5 *_sk/*_xsk) nay
 * fail-closed theo hrp bí mật + checksum bech32 + đúng độ
 * dài/cấu trúc payload trong strip-payload.ts; khóa công khai
 * cùng hệ npub/note/addr/stake/*_vk/*_xvk/age1, checksum sai,
 * sai độ dài, payload toàn 0/một byte lặp, GetAppToken Token
 * JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r47 s4: khóa khôi phục in giấy dạng nhóm ký tự trần
 * (BitLocker numerical password 48 số/8 nhóm 6 số checksum
 * chia 11 + bound 720885, 1Password Secret Key A3 + tài khoản
 * 6 + bí mật 26 ký tự bảng 31) nay fail-closed theo cấu trúc/
 * checksum trong strip-payload.ts; Recovery Key ID GUID, nhóm
 * sai checksum/vượt bound, ký tự ngoài bảng, placeholder
 * X/EXAMPLE/toàn 0, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r48 s4: số thẻ thanh toán trần (PAN 13–19 số, dải IIN
 * theo độ dài từng hãng gồm Napas 9704 trong nước + checksum
 * Luhn, dạng liền/nhóm 4-4-4-4/4-6-5/4-6-4 ngăn khoảng trắng/
 * gạch ngang/xuống dòng) nay fail-closed trong
 * strip-payload.ts; sai Luhn, IIN lạ, placeholder thẻ test ít
 * chữ số phân biệt, số che một phần, GUID/CCCD/điện thoại,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r49 s4: IBAN trần (mã quốc gia trong sổ đăng ký ISO
 * 13616 + đúng độ dài theo quốc gia + số kiểm 02–98 + mod-97,
 * dạng liền hoa/thường và dạng in nhóm 4) nay fail-closed
 * trong strip-payload.ts; sai mod-97, quốc gia ngoài sổ đăng
 * ký (VN), sai độ dài, placeholder ít ký tự phân biệt/XXXX,
 * IBAN che một phần, BIC/SWIFT trần công khai, GetAppToken
 * Token JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r50 s4: residual vòng 49 — URI otpauth-migration
 * data=<base64 protobuf chứa secret OTP> và tên PresharedKey/
 * psk (WireGuard) nay fail-closed trong strip-payload.ts;
 * nhắc định dạng, data rỗng/null/ngắn/placeholder, data= trên
 * URL khác scheme, PublicKey trần, metadata, GUID/CCCD,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r51 s4: residual vòng 40 — verifier mật khẩu trần
 * (SCRAM PostgreSQL/MongoDB, hash SQL Server 0x0100/0x0200
 * hex/base64, ASP.NET Identity v2/v3 base64) và tên
 * storedKey/serverKey nay fail-closed theo cấu trúc chặt
 * trong strip-payload.ts; nhắc thuật toán, cắt cụt/sai cấu
 * trúc, placeholder/toàn 0, metadata, GetAppToken Token JWT,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r52 s4: mã QR Wi-Fi trần (WIFI:T:WPA;S:<ssid>;
 * P:<mật khẩu>;;, trường mật khẩu tên một ký tự P) nay
 * fail-closed theo ngữ pháp trường QR trong strip-payload.ts;
 * mạng mở nopass không P, chỉ SSID, P rỗng/null/placeholder/
 * che sao, nhắc định dạng, khóa công khai DPP, metadata,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r53 s4: tên khóa tài nguyên Azure trần (AccountKey
 * trong connection string Storage/Cosmos, primaryKey/
 * secondaryKey, subscriptionKey, SharedAccessSignature) nay
 * fail-closed theo tên khóa trong strip-payload.ts;
 * AccountName/EndpointSuffix/UseDevelopmentStorage không kèm
 * khóa, URL blob không sig, metadata accountKeyLength/
 * primaryKeyName, khóa null/placeholder, GetAppToken Token
 * JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r54 s4: residual vòng 45 — token Fernet trần (Python
 * cryptography: base64url của 0x80 + timestamp 8 byte + IV 16
 * byte + ciphertext bội khối 16 + HMAC 32 byte, cả dạng
 * base64 chuẩn/hex/xuống dòng) nay fail-closed theo version +
 * timestamp từ năm 2000 + cấu trúc thân trong strip-payload.ts
 * (URL kết nối scheme://user:pass@host đã bao phủ vòng 24);
 * nhắc tên Fernet, sai version, timestamp trước 2000, cắt cụt/
 * lệch khối, placeholder x lặp/toàn 0, base64 văn bản lành
 * tính, CCCD/mã bệnh nhân, GetAppToken Token JWT, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r55 s4: residual vòng 54 — token PASETO trần
 * (v1–v4.local mã hóa/.public ký + payload base64url + footer
 * tùy chọn) nay fail-closed theo header đúng đặc tả + payload
 * đủ kích thước tối thiểu từng họ (nonce/tag/chữ ký) + vật
 * liệu nhị phân thật trong strip-payload.ts; nhắc tên PASETO/
 * header trần, v5/private, payload ngắn/dưới ngưỡng,
 * placeholder x lặp/EXAMPLE/toàn 0/chu kỳ, tên file
 * v4.local.txt, metadata, CCCD/mã bệnh nhân, GetAppToken
 * Token JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r56 s4: residual vòng 54/55 — khóa Fernet trần (32
 * byte urlsafe-base64 đúng 44 ký tự kết thúc '=', kể cả '='
 * dạng percent/entity/fullwidth) nay fail-closed theo hình
 * đứng độc lập + vật liệu nhị phân thật trong
 * strip-payload.ts; nhắc tên Fernet, placeholder/toàn 0/
 * byte thưa, base64 văn bản in được/UTF-8, base64 chuẩn
 * chứa '+'/'/', 43 ký tự không đệm, hex 64, metadata, GUID/
 * CCCD/mã bệnh nhân, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r57 s4: residual vòng 42–56 — mnemonic BIP39 trần
 * (12/15/18/21/24 từ tiếng Anh thuộc wordlist 2048 từ +
 * checksum SHA-256 hợp lệ, cả dạng mảng từ) nay fail-closed
 * trong strip-payload.ts; sai checksum, 11 từ, văn xuôi
 * tiếng Anh/tiếng Việt, GetAppToken Token JWT, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r58 s4: residual vòng 56 — authority thiếu scheme
 * user:password@host trần (kể cả DOMAIN\user, email làm user,
 * user rỗng host mạnh, dấu phân cách percent/entity/fullwidth,
 * host nội bộ một nhãn/IPv4/IPv6/cổng/đường dẫn) nay fail-closed
 * trong strip-payload.ts; email/mailto, giờ, tỉ lệ, mã hồ sơ/
 * CCCD/GUID, SCP git@host:path, host:cổng, mật khẩu null/
 * placeholder/$VAR, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r59 s4: URI otpauth://totp|hotp (secret= BASE32, cả
 * key=/seed= và secret ở nhãn BASE32 trần) nay fail-closed
 * theo ngữ pháp URI trong strip-payload.ts, strip chỉ thay
 * giá trị secret giữ issuer/label/digits/counter lành tính
 * (trước đây strip nuốt tham số sau secret, nhãn email bị
 * authority vòng 58 chặn oan, secret nhóm khoảng trắng để
 * lại phần sau, dấu fullwidth/khóa zero-width/key=/seed= lọt
 * nguyên vẹn); URI không secret, secret null/rỗng/
 * placeholder/$VAR, nhãn email/username, metadata, CCCD/
 * GUID, GetAppToken Token JWT, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên, schema ở
 * đây tự hưởng như trên.
 *
 * mrqc r60 s4: khóa bí mật Stellar StrKey trần (secret seed
 * 56 ký tự base32, byte phiên bản 0x90 nên bắt đầu S+A–D,
 * payload 32 byte + CRC16-XModem) nay fail-closed theo đặc
 * tả StrKey trong strip-payload.ts, kể cả hoa/thường, nhóm
 * khoảng trắng/gạch, zero-width/fullwidth; khóa công khai
 * G... hợp lệ, phiên bản khác 0x90, sai CRC, payload toàn
 * 0/placeholder, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r61 s4: residual vòng 57/60 — secret tách field/mảng
 * mảnh (note1/note2, word1..word12, parts:[...] ghép thành
 * bí mật định dạng chặt; share/shard/fragment/piece vật liệu
 * chia sẻ generic, part kèm scheme shamir) nay fail-closed
 * trong strip-payload.ts; địa chỉ/bodyPart part1/part2, chunk
 * dữ liệu tệp, hash1/hash2 ghép hex 64 mơ hồ, share đơn/null/
 * placeholder, CCCD/GUID tách field, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên, schema ở đây tự hưởng
 * như trên.
 *
 * mrqc r62 s4: residual vòng 60/61 — seed/khóa riêng hex có
 * ngữ cảnh khóa (tên field seed/walletSeed/entropy/privkey/
 * hạt giống chứa hex 32/64/128, hoặc anh em khai curve/
 * algorithm/type khóa riêng kèm hex 64/128 generic) nay
 * fail-closed trong strip-payload.ts; hex 64 trần không ngữ
 * cảnh (mơ hồ hash), hash/sha256/checksum/txHash, khóa công
 * khai kèm curve, seed null/placeholder/metadata, CCCD/GUID,
 * GetAppToken Token + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r63 s4: residual vòng 57/61/62 — share mnemonic
 * SLIP-0039 (Shamir) trần 20/33 từ thuộc wordlist 1024 từ,
 * metadata id/ext/e/GI/Gt/g/I/t hợp lệ, bit đệm share value
 * bằng 0, checksum RS1024 30 bit theo bit ext, nay
 * fail-closed trong strip-payload.ts (kể cả mảng từ và tách
 * field word1..word33); sai checksum, 19 từ, metadata lệch
 * ngưỡng/bit đệm khác 0, nhắc tên SLIP39/Shamir, metadata
 * shareCount, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r64 s4: residual vòng 57/63 — mnemonic Electrum trần
 * 12/24 từ thuộc wordlist BIP39 nhưng không checksum BIP39,
 * tiền tố phiên bản HMAC-SHA512 "Seed version" 01/100/101/
 * 102, nay fail-closed trong strip-payload.ts (kể cả mảng từ
 * và tách field word1..word12); sai tiền tố đồng thời sai
 * checksum BIP39, 11 từ, nhắc tên Electrum/Monero, metadata
 * electrumEnabled, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r65 s4: residual vòng 57/63/64 — mnemonic Polyseed
 * trần 16 từ thuộc wordlist BIP39, checksum đa thức
 * GF(2048) x^11+x^2+1 với coin flag 0..3 XOR vào từ thứ
 * hai, kể cả dạng viết tắt 4 ký tự đầu mỗi từ, nay
 * fail-closed trong strip-payload.ts (kể cả mảng từ và
 * tách field word1..word16); sai checksum, 15 từ, abandon
 * lặp 16, nhắc tên Polyseed/Monero, metadata
 * polyseedEnabled, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r66 s4: residual vòng 57/63/64/65 — mnemonic
 * Monero legacy trần 25 từ (24 từ dữ liệu trên wordlist
 * 1626 từ riêng, nhóm 3 từ giải ra số 32 bit, từ cuối là
 * checksum CRC32 tiền tố 3 ký tự modulo 24) và 13 từ
 * MyMonero (checksum modulo 12), kể cả dạng tiền tố 3 ký
 * tự, nay fail-closed trong strip-payload.ts (kể cả mảng
 * từ và tách field word1..word25); sai checksum, 24 từ
 * thiếu checksum, abbey lặp 25, nhắc tên Monero/Polyseed,
 * metadata moneroEnabled, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r67 s4: residual vòng 57/63/64/65/66 — mnemonic
 * Algorand (Algo25) trần 25 từ wordlist BIP39 (24 từ dữ
 * liệu chunk 11 bit little-endian của seed Ed25519 32
 * byte, từ 24 chỉ số 0-7, từ 25 checksum 11 bit đầu
 * SHA-512/256(seed)) nay fail-closed trong
 * strip-payload.ts (kể cả mảng từ và tách field
 * word1..word25); sai checksum, 24 từ thiếu checksum,
 * abandon lặp 25, nhắc tên Algorand, metadata
 * algorandEnabled, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây
 * tự hưởng như trên.
 *
 * mrqc r68 s4: residual vòng 57/63/64/65/66/67 — mnemonic
 * TON trần 24 từ wordlist BIP39 (entropy HMAC-SHA512 của
 * cụm, byte kiểm chứng PBKDF2 "TON seed version" 390 vòng
 * bằng 0 hoặc dấu cụm có mật khẩu "TON fast seed version"
 * bằng 1) nay fail-closed trong strip-payload.ts (kể cả
 * mảng từ và tách field word1..word24); sai byte kiểm
 * chứng, 23 từ thiếu một từ, abandon lặp 24, nhắc tên TON,
 * metadata tonEnabled, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây
 * tự hưởng như trên.
 *
 * mrqc r69 s4: residual vòng 57-68 — mnemonic đánh số trần
 * (1. word 2. word…, 1) word, #1 word, bảng hai cột
 * 1/7/2/8…, ô bảng | 1 | word |) nay fail-closed trong
 * strip-payload.ts: trích mục đánh số kề nhau, sắp theo số
 * thứ tự rồi kiểm bằng validator checksum/tiền tố của mọi
 * họ mnemonic đã đóng (kể cả mảng chuỗi đánh số/cặp [số,
 * từ]); sai checksum, 11 mục, abandon lặp 12, bước nghiệp
 * vụ đánh số nhiều từ, metadata numberedList, CCCD/GUID,
 * GetAppToken Token + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r70 s4: seed XRPL trần (family seed secp256k1 tiền tố
 * 0x21/29 ký tự s..., seed Ed25519 tiền tố 01 e1 4b/31 ký tự
 * sEd..., base58check bảng chữ XRP Ledger riêng khác Bitcoin
 * vòng 42; secret numbers XLS-12 8 khối 6 số checksum từng
 * khối, kể cả mảng khối) nay fail-closed trong
 * strip-payload.ts; địa chỉ r.../khóa công khai a.../node
 * n..., sai checksum/tiền tố, entropy placeholder, secret
 * numbers sai checksum/thiếu khối/khối lặp, nhắc tên XRPL,
 * metadata, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r71 s4: khóa bí mật Tezos trần (edsk seed 54 ký tự +
 * dạng mở rộng 98 ký tự, spsk/p2sk/BLsk 54 ký tự, dạng mã
 * hóa edesk/spesk/p2esk 88 ký tự, base58check tiền tố byte
 * từng dạng, kể cả unencrypted:/encrypted:) nay fail-closed
 * trong strip-payload.ts; khóa công khai edpk/sppk/p2pk/
 * BLpk, địa chỉ tz1/tz2/tz3, chữ ký edsig, sai checksum/sai
 * tiền tố byte, placeholder, nhắc tên Tezos, metadata,
 * CCCD/GUID, GetAppToken Token + MustChangePassword, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r72 s4: đóng residual vòng 71 — khóa BLS mã hóa BLesk
 * 88 ký tự và khóa chi tiêu Sapling sask 241 ký tự
 * (base58check tiền tố byte từng dạng) nay fail-closed trong
 * strip-payload.ts; địa chỉ zet1/tz4, BLpk, BLsig, sai
 * checksum/sai tiền tố byte, placeholder, nhắc tên định
 * dạng, metadata, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r73 s4: đóng residual vòng 71-72 — khóa Sapling mã
 * hóa _sask 274 ký tự (bắt đầu MMXj), khóa ML-DSA-44
 * mdsk/mdesk 5298/5332 ký tự, scalar secp256k1 mã hóa seesk
 * 93 ký tự cùng scalar trần SSp (base58check tiền tố byte
 * từng dạng) nay fail-closed trong strip-payload.ts; khóa
 * công khai mdpk, địa chỉ tz5/zet1, chữ ký mdsig, phần tử
 * GSp, sai checksum/sai tiền tố byte, placeholder, nhắc tên
 * định dạng, metadata, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r74 s4: đóng residual vòng 73 — khóa SLH-DSA SLsk
 * 98 ký tự/SLesk 132 ký tự nay fail-closed trong
 * strip-payload.ts theo tiền tố chữ + độ dài + checksum
 * (đặc tả công khai không công bố byte tiền tố); khóa công
 * khai SLpk, địa chỉ tz6, sai checksum, placeholder, nhắc
 * tên định dạng, metadata, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên, schema ở đây tự hưởng
 * như trên.
 *
 * mrqc r75 s4: đóng residual vòng 74 — khóa BLS48-581 B8sk
 * 99/100 ký tự/B8esk 133/134 ký tự nay fail-closed trong
 * strip-payload.ts theo tiền tố chữ + độ dài + checksum
 * (đặc tả công khai không công bố byte tiền tố); khóa công
 * khai B8pk, địa chỉ tz7, sai checksum, placeholder, nhắc
 * tên định dạng, metadata, CCCD/GUID, GetAppToken Token +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên, schema ở đây tự hưởng
 * như trên.
 *
 * mrqc r76 s4: đóng residual vòng 75 — passphrase ngữ cảnh
 * khóa chặt (giá trị generic value/input/material kèm nhãn
 * label/purpose/title = passphrase, anh em thuật toán KDF
 * PBKDF2/scrypt/argon2/bcrypt/hkdf kèm tham số dẫn xuất,
 * cặp salt+iterations, field passphrase* dạng cờ kèm KDF)
 * cùng alias twentyFifthWord/25thWord và cặp văn xuôi
 * "pass phrase:"/"cụm từ bí mật:" nay fail-closed trong
 * strip-payload.ts, hết lệch guard/strip khi salt/
 * passphraseRequired đi kèm value generic; thuật toán KDF
 * đơn độc, label chính sách, mô tả dài nhắc passphrase,
 * CCCD/GUID, GetAppToken Token + MustChangePassword, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * giữ nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r77 s4: đóng residual vòng 76 — passphrase vật liệu
 * trần ở ngữ cảnh yếu (alias extraWord trần/cặp gián tiếp,
 * giá trị generic kèm thuật toán KDF đơn độc không tham số,
 * cờ passphrase* không KDF hết lệch guard/strip, mô tả dài
 * nhắc passphrase kèm giá trị, văn xuôi passphrase + cụm
 * >=4 từ thường không dấu phân cách) nay fail-closed trong
 * strip-payload.ts theo hình vật liệu khóa chặt; extraWord
 * một từ ngắn, mô tả/chính sách, slug thuật toán, CCCD/GUID,
 * GetAppToken Token + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên, schema ở đây tự hưởng như trên.
 *
 * mrqc r78 s4: khóa riêng Move-chain trần (Sui suiprivkey1
 * bech32 cờ scheme 0x00/0x01/0x02 + 32 byte, Aptos AIP-80
 * ed25519/secp256k1/secp256r1-priv- + 64 hex) nay fail-closed
 * trong strip-payload.ts; địa chỉ/khóa công khai 0x/-pub-,
 * checksum/cờ sai, placeholder, CCCD/GUID, GetAppToken Token
 * + MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r79 s4: khóa bí mật NEAR trần (ed25519: + base58 64
 * byte seed+khóa công khai, secp256k1: + base58 32 byte; khóa
 * công khai cùng tiền tố là 32/64 byte tương ứng) nay
 * fail-closed trong strip-payload.ts; khóa công khai cùng
 * tiền tố, sai độ dài/placeholder, CCCD/GUID, GetAppToken
 * Token + MustChangePassword, lưới người dùng limit=100, nhật
 * ký lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r80 s4: khóa Tailscale trần (auth key/API access
 * token/OAuth client secret tiền tố loại auth/api/client +
 * đoạn định danh + đoạn bí mật, dạng legacy một đoạn dài) nay
 * fail-closed trong strip-payload.ts; nhắc tên tiền tố, thân
 * ngắn/placeholder/slug toàn chữ thường, CCCD/GUID,
 * GetAppToken Token + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r81 s4: khóa Airtable trần (personal access token
 * tiền tố pat + đoạn định danh 14 ký tự + dấu chấm + đoạn bí
 * mật 64 ký tự, API key legacy tiền tố key + đúng 14 ký tự
 * trộn hoa/thường/số) nay fail-closed trong strip-payload.ts;
 * mã định danh công khai app/tbl/viw, nhắc tên tiền tố, thân
 * ngắn/placeholder/slug toàn chữ thường, CCCD/GUID,
 * GetAppToken Token + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên,
 * schema ở đây tự hưởng như trên.
 *
 * mrqc r82 s4: token dịch vụ 1Password trần (tiền tố ops_ +
 * thân base64/base64url bắt đầu eyJ, thân sau eyJ từ 250 ký
 * tự, trộn hoa/thường/số) nay fail-closed trong
 * strip-payload.ts; nhắc tên tiền tố, thân ngắn/không bắt
 * đầu eyJ, placeholder/lặp một ký tự, tham chiếu op:// công
 * khai, CCCD/GUID, GetAppToken Token + MustChangePassword,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như
 * trên.
 *
 * mrqc r83 s4: token Doppler trần đủ họ loại đã xác minh
 * (token cá nhân/định danh tài khoản dịch vụ còn thiếu ở bảng
 * vendor vòng 37 + biến thể token dịch vụ kèm đoạn môi
 * trường) nay fail-closed trong strip-payload.ts; nhắc tên
 * tiền tố, thân ngắn/placeholder/slug toàn chữ thường, mã
 * công khai, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên, schema ở đây tự hưởng
 * như trên.
 *
 * mrqc r84 s4: token Pulumi trần (tiền tố pul- + thân hex
 * 40 ký tự, mọi loại token cá nhân/tổ chức/nhóm cùng định
 * dạng; HashiCorp Vault hvs./hvb. đã có ở bảng vendor vòng
 * 37) nay fail-closed trong strip-payload.ts; nhắc tên tiền
 * tố, thân ngắn/ngoài hex, placeholder chu kỳ, mã công
 * khai, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên, schema ở đây tự
 * hưởng như trên.
 *
 * mrqc r85 s4: token truy cập cá nhân Supabase trần đủ họ
 * (sbp_ + 40 hex theo CLI hãng, biến thể sbp_oauth_, scoped
 * sbp_fc, viết hoa, xuống dòng thụt lề/nhóm khoảng trắng;
 * bảng vendor vòng 37 mới phủ dạng thường liền mạch) nay
 * fail-closed trong strip-payload.ts; nhắc tên tiền tố,
 * thân ngắn/placeholder, mã công khai sb_publishable_,
 * CCCD/GUID, GetAppToken Token JWT + MustChangePassword,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên, schema ở đây tự hưởng như
 * trên.
 */
export { hasNonNullSecretField, normalizeSecretKey, SECRET_KEY_PARTS } from './strip-payload';

/** Bọc schema: input chứa bí mật non-null mọi cấp -> lỗi tường minh. */
export function rejectSecretFields<S extends z.ZodTypeAny>(
  schema: S,
  allowTopKeys: readonly string[] = [],
): S {
  // Giữ nguyên kiểu S cho caller/ApiClient suy T như trước; runtime
  // là pipe kiểm input gốc rồi mới parse bằng schema thật.
  // mrqc r11 s4: kiểm lại OUTPUT sau parse — getter đổi giá trị
  // giữa lần kiểm input (thấy null/lành tính) và lần zod đọc để
  // passthrough (lấy bí mật) từng lọt vào output.
  // mrqc r12 s4: kiểm output chưa đủ với Proxy get-trap đếm lần
  // đọc (lành tính suốt guard/zod/guard-output, lộ bí mật khi
  // consumer đọc sau) — output được chốt snapshot dữ liệu đọc một
  // lần mỗi key rồi mới kiểm bản snapshot cùng allowTopKeys;
  // snapshot lỗi (Proxy revoked/bọc built-in, lồng quá sâu) là
  // lỗi tường minh fail-closed, consumer không còn giữ tham
  // chiếu proxy/getter gốc.
  // mrqc r16 s4: Proxy ownKeys giấu khóa credential khỏi liệt kê
  // (get/descriptor vẫn lộ khi đọc theo tên) — guard probe trực
  // tiếp tên credential/chỉ số mảng + tái liệt kê đối chiếu
  // mutation, snapshot ném lỗi cùng họ thay vì loại thầm field
  // giấu; Token cấp trên hợp lệ (allowTopKeys) giữ nguyên.
  const issue = (ctx: z.RefinementCtx) => {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'dữ liệu chứa field bí mật không hợp lệ',
    });
  };
  return z
    .unknown()
    .superRefine((v, ctx) => {
      if (hasNonNullSecretField(v, allowTopKeys)) issue(ctx);
    })
    .pipe(schema)
    .transform((v, ctx) => {
      try {
        return snapshotPayloadValue(v);
      } catch {
        issue(ctx);
        return z.NEVER;
      }
    })
    .superRefine((v, ctx) => {
      if (hasNonNullSecretField(v, allowTopKeys)) issue(ctx);
    }) as unknown as S;
}
