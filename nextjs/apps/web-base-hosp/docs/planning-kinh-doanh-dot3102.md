# Kế hoạch kinh doanh và tính năng còn thiếu để bán được — cổng quản trị bệnh viện (dot-3102)

> Tài liệu lập kế hoạch (planning) cho cổng `web-base-hosp`: nghiên cứu các hệ
> thống thông tin bệnh viện và hồ sơ bệnh án điện tử tương tự, chỉ ra tính
> năng còn thiếu để bán được, thứ tự ưu tiên, tiêu chí hoàn thành đo được và
> rủi ro pháp lý tại Việt Nam. Đây là tài liệu kế hoạch, không phải cam kết
> bán hàng, không phải bằng chứng đã triển khai thêm tính năng nào.

| Hạng mục | Nội dung |
| --- | --- |
| Cổng áp dụng | `web-base-hosp` — quản trị bệnh viện: tổ chức, khoa/phòng, nhân viên, vai trò/quyền, danh mục dùng chung, thanh toán, phục hồi, hệ thống |
| Nền mã nguồn | Nhánh chính `V2.2` tại `599ccbdcf` |
| Nhánh lập kế hoạch | `dot-3102-business-planning` |
| Đồng bộ dot-3108 | Nền `V2.2` tại `4f1ae90da`, nhánh `dot-3108-business-planning-phase`: đồng bộ số pilot 99+1+0 ở mục 3.1 và chi tiết lộ trình kinh doanh giai đoạn 1 ở mục 5; chỉ cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm |
| Đồng bộ dot-3114 | Nền `V2.2` tại `d5aba8605`, nhánh `dot-3114-business-planning-phase2`: đồng bộ lại số pilot 99+1+0, residual dot-3111 và chi tiết lộ trình kinh doanh giai đoạn 2 (nhóm P1) ở mục 5; chỉ tài liệu và khóa kiểm thử dot3114 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3120 | Nền `V2.2` tại `a6b777cf2`, nhánh `dot-3120-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3117 và chốt GO có điều kiện dot-3118, chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 3 (nhóm P2) ở mục 5; chỉ tài liệu và khóa kiểm thử dot3120 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3127 | Nền `V2.2` tại `30791e4e1`, nhánh `dot-3127-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3123, chốt GO có điều kiện và NO-GO bốn tuyên bố dot-3124, preflight ZZFAKE dot-3125; chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 4 thương mại hóa và vận hành bền vững ở mục 5, gắn gói P0/P1/P2 với hồ sơ chào hàng, triển khai chuẩn, hỗ trợ và điều kiện chấm dứt bàn giao; chỉ tài liệu và khóa kiểm thử dot3127 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3136 | Nền `V2.2` tại `257b68b74`, nhánh `dot-3136-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3130 (chưa residual nào đóng), chốt GO có điều kiện dot-3131 và rà soát ZZFAKE chỉ đọc dot-3133, chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 5 chuẩn hóa sản phẩm, chứng nhận và tăng trưởng sau cơ sở đầu tiên ở mục 5, gắn gói P0/P1/P2 với quản trị phiên bản, đánh giá an toàn thông tin, đối tác tích hợp, đào tạo chuyển giao, đo lường giữ chân và nhân bản chuỗi cơ sở; chỉ tài liệu và khóa kiểm thử dot3136 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3142 | Nền `V2.2` tại `93aa8826c`, nhánh `dot-3142-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3139 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3140 và rà soát ZZFAKE chỉ đọc dot-3138, chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 6 vận hành trưởng thành, cải tiến liên tục và bền vững dài hạn ở mục 5, gắn gói P0/P1/P2 với theo dõi thay đổi pháp lý, chất lượng và an toàn người bệnh, đổi mới có kiểm soát, quản trị dữ liệu, bền vững hợp đồng và kế hoạch nền tảng dài hạn; chỉ tài liệu và khóa kiểm thử dot3142 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3150 | Nền `V2.2` tại `d9570ea55`, nhánh `dot-3150-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3145 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3146 và rà soát ZZFAKE chỉ đọc dot-3138, chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 7 kế thừa, phân khúc cơ sở nhỏ và thế hệ sản phẩm tiếp theo ở mục 5, gắn gói P0/P1/P2 với gói phân khúc cơ sở khám chữa bệnh khác, di trú tương thích ngược, chuyển giao công nghệ, mở rộng vùng, quản trị rủi ro doanh nghiệp và kết thúc vòng đời có bàn giao lưu trữ; chỉ tài liệu và khóa kiểm thử dot3150 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3156 | Nền `V2.2` tại `caed3b9df`, nhánh `dot-3156-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3153 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3154 và rà soát ZZFAKE chỉ đọc dot-3152, chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 8 hệ sinh thái mở, liên thông chuẩn quốc tế và mở rộng danh mục sản phẩm có kiểm soát ở mục 5, gắn gói P0/P1/P2 với danh mục đa cổng sau khi người dùng đồng ý, chợ ứng dụng đối tác qua môi trường thử, liên thông HL7 FHIR và DICOM, trí tuệ nhân tạo có quản trị, bản địa hóa hợp tác quốc tế và quản trị danh mục đầu tư sản phẩm; chỉ tài liệu và khóa kiểm thử dot3156 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3170 | Nền `V2.2` tại `e39095e47`, nhánh `dot-3170-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3165 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3166 và rà soát ZZFAKE chỉ đọc dot-3158, chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 9 sức khỏe dân số, y tế dự phòng và chăm sóc theo giá trị gắn Sổ sức khỏe điện tử ở mục 5, gắn gói P0/P1/P2 với liên thông Sổ sức khỏe điện tử qua cơ chế chính thức, quản lý bệnh mạn tính và sàng lọc, phân tầng nguy cơ dân số, chỉ số chất lượng và kết quả điều trị, hợp đồng dựa trên kết quả và quản trị dữ liệu thứ cấp; chỉ tài liệu và khóa kiểm thử dot3170 của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3178 | Nền `V2.2` tại `bef37a360`, nhánh `dot-3178-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3173 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3174 và rà soát ZZFAKE chỉ đọc dot-3176 (khe hở còn lại chưa đóng), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 10 chăm sóc tại nhà, bệnh viện ảo và liên tục chăm sóc ngoài cơ sở ở mục 5, gắn gói P0/P1/P2 với kế hoạch chăm sóc sau xuất viện, theo dõi chỉ số từ xa bằng thiết bị y tế kết nối, khám chữa bệnh từ xa và hội chẩn từ xa, phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, điều phối chuyển tuyến và cấp cứu, an toàn chăm sóc ngoài cơ sở; chỉ tài liệu và khóa kiểm thử dot3178 (`tests/unit/dot3178-business-planning-phase10.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3184 | Nền `V2.2` tại `caef9ca54`, nhánh `dot-3184-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3181 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3182 và rà soát ZZFAKE dot-3180 (sáu họ khe hở hình thức đã bịt, tồn đọng synonym và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 11 vận hành bệnh viện thông minh, trung tâm điều hành và bền vững ở mục 5, gắn gói P0/P1/P2 với trung tâm điều hành luồng người bệnh và giường bệnh, điều phối nhân lực và ca trực, chuỗi cung ứng dược, vật tư, thiết bị, năng lượng, môi trường và chất thải y tế, ứng phó thảm họa, dịch bệnh và liên tục vận hành, đo lường vận hành và kiểm toán niềm tin số; chỉ tài liệu và khóa kiểm thử dot3184 (`tests/unit/dot3184-business-planning-phase11.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3198 | Nền `V2.2` tại `bebe193d9`, nhánh `dot-3198-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3194 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3195 và rà soát ZZFAKE dot-3193 (chín dạng phá hoại hình thức đã bịt, tồn đọng synonym và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 12 chất lượng lâm sàng, an toàn người bệnh, kiểm định chất lượng và trải nghiệm người bệnh ở mục 5, gắn gói P0/P1/P2 với quản trị chất lượng và tự đánh giá theo bộ tiêu chí chất lượng bệnh viện, báo cáo sự cố y khoa và phân tích nguyên nhân gốc, an toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật, đường lâm sàng và kiểm toán hồ sơ bệnh án, trải nghiệm người bệnh, khiếu nại và khảo sát hài lòng, kiểm định chất lượng, công khai chỉ số và cải tiến liên tục có kiểm chứng; chỉ tài liệu và khóa kiểm thử dot3198 (`tests/unit/dot3198-business-planning-phase12.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3204 | Nền `V2.2` tại `12b78d09e`, nhánh `dot-3204-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3201 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3202 và rà soát ZZFAKE dot-3200 (chín dạng phá hoại hình thức đã bịt, tồn đọng synonym và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 13 đào tạo, nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật và phát triển năng lực chuyên môn ở mục 5, gắn gói P0/P1/P2 với quản trị giấy phép hành nghề và cập nhật kiến thức y khoa liên tục, đào tạo trong cơ sở và đánh giá năng lực, chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật, nghiên cứu khoa học, hội đồng đạo đức và thử nghiệm lâm sàng, thư viện y học và quản trị tri thức lâm sàng, công bố khoa học, sở hữu trí tuệ và đo lường năng lực; chỉ tài liệu và khóa kiểm thử dot3204 (`tests/unit/dot3204-business-planning-phase13.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3211 | Nền `V2.2` tại `3a0bfb8f5`, nhánh `dot-3211-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3207 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3208 và rà soát ZZFAKE dot-3200 (chín dạng phá hoại hình thức đã bịt, tồn đọng synonym và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 14 tài chính bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế và bền vững tài chính ở mục 5, gắn gói P0/P1/P2 với quản trị giá dịch vụ và tự chủ tài chính, chuỗi doanh thu viện phí và công nợ người bệnh, giám định bảo hiểm y tế và xử lý xuất toán, mua sắm đấu thầu thuốc, vật tư, thiết bị và thanh toán nhà cung cấp, kế toán, hóa đơn điện tử, thuế, tài sản và kiểm toán nội bộ, phân tích chi phí theo ca bệnh và công khai tài chính; chỉ tài liệu và khóa kiểm thử dot3211 (`tests/unit/dot3211-business-planning-phase14.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3219 | Nền `V2.2` tại `54ca40746`, nhánh `dot-3219-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3214 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3216 và rà soát ZZFAKE dot-3200 (chín dạng phá hoại hình thức đã bịt, tồn đọng synonym và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 15 quản trị tổ chức, nhân lực y tế, quan hệ lao động và văn hóa bệnh viện ở mục 5, gắn gói P0/P1/P2 với cơ cấu tổ chức, định biên và vị trí việc làm, tuyển dụng, bổ nhiệm, luân chuyển và quy hoạch cán bộ, phân công chuyên môn, lịch trực, chấm công và nghỉ phép, tiền lương, phụ cấp đặc thù, thu nhập tăng thêm và bảo hiểm xã hội, đánh giá, thi đua khen thưởng, kỷ luật và đạo đức nghề nghiệp, văn hóa tổ chức, an toàn lao động, quan hệ lao động và bàn giao khi nghỉ việc, nghỉ hưu; chỉ tài liệu và khóa kiểm thử dot3219 (`tests/unit/dot3219-business-planning-phase15.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3237 | Nền `V2.2` tại `4b37c4faf`, nhánh `dot-3237-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3222 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3223 và rà soát ZZFAKE dot-3225 (chín dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 16 y tế số, an toàn thông tin, bảo vệ dữ liệu và quản trị công nghệ bệnh viện ở mục 5, gắn gói P0/P1/P2 với chiến lược y tế số, kiến trúc hệ thống và quản trị thay đổi công nghệ, an toàn thông tin, danh tính, truy cập và đặc quyền, bảo vệ dữ liệu cá nhân, dữ liệu sức khỏe và quyền của người bệnh, nhân viên, sao lưu, phục hồi, liên tục vận hành công nghệ và ứng phó sự cố, tích hợp, liên thông, quản trị giao diện lập trình ứng dụng và nhà cung cấp công nghệ, đo lường, kiểm toán công nghệ và văn hóa an toàn thông tin; chỉ tài liệu và khóa kiểm thử dot3237 (`tests/unit/dot3237-business-planning-phase16.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3239 | Nền `V2.2` tại `9b8077b78`, nhánh `dot-3239-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3236 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3231 và rà soát ZZFAKE dot-3232 (mười chín dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 17 quản trị rủi ro, tuân thủ, kiểm toán và đạo đức, minh bạch bệnh viện ở mục 5, gắn gói P0/P1/P2 với quản trị rủi ro doanh nghiệp và sổ rủi ro, tuân thủ pháp lý, thanh tra, kiểm tra và khắc phục kiến nghị, kiểm toán nội bộ, kiểm soát nội bộ, phòng chống gian lận, tham nhũng, lãng phí và xung đột lợi ích, đạo đức nghề nghiệp, khiếu nại, tố cáo và bảo vệ người tố cáo, minh bạch, công khai, trách nhiệm giải trình và truyền thông khủng hoảng, đo lường rủi ro, tuân thủ, bảo đảm độc lập và văn hóa tuân thủ; chỉ tài liệu và khóa kiểm thử dot3239 (`tests/unit/dot3239-business-planning-phase17.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3246 | Nền `V2.2` tại `7f3379bbf`, nhánh `dot-3246-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3242 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3243 và rà soát ZZFAKE dot-3244 (hai mươi bốn dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 18 chiến lược, đầu tư, cơ sở vật chất, trang thiết bị y tế và hạ tầng bệnh viện ở mục 5, gắn gói P0/P1/P2 với chiến lược, quy hoạch phát triển và danh mục đầu tư, dự án xây dựng, cải tạo cơ sở vật chất, vòng đời trang thiết bị y tế từ nhu cầu đến thanh lý, hạ tầng kỹ thuật điện, nước, khí y tế, điều hòa, phòng cháy chữa cháy và môi trường, tài sản công, đất đai, liên doanh, liên kết và xã hội hóa, đo lường hiệu quả đầu tư, vòng đời tài sản và bảo đảm độc lập; chỉ tài liệu và khóa kiểm thử dot3246 (`tests/unit/dot3246-business-planning-phase18.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3253 | Nền `V2.2` tại `4d64fcd42`, nhánh `dot-3253-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3249 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3250 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 19 cận lâm sàng khép kín (xét nghiệm, chẩn đoán hình ảnh, giải phẫu bệnh và ngân hàng máu) tại `docs/planning-kinh-doanh-phase19-dot3253.md`, gắn gói P0/P1/P2 với chỉ định và truy vết mẫu, xét nghiệm và kiểm soát chất lượng, chẩn đoán hình ảnh và thăm dò chức năng, giải phẫu bệnh và ngân hàng máu, liên thông kết quả vào hồ sơ bệnh án điện tử và bảo hiểm y tế, đo lường thời gian trả kết quả và cải tiến chất lượng cận lâm sàng; chỉ tài liệu planning và khóa kiểm thử dot3253 (`tests/unit/dot3253-business-planning-phase19.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3260 | Nền `V2.2` tại `ca78b5a3d`, nhánh `dot-3260-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3256 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3257 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 20 dược khép kín và an toàn sử dụng thuốc (kê đơn điện tử, dược lâm sàng, cấp phát, thuốc kiểm soát đặc biệt và cảnh giác dược) tại `docs/planning-kinh-doanh-phase20-dot3260.md`, gắn gói P0/P1/P2 với danh mục thuốc và kê đơn điện tử, dược lâm sàng và hội chẩn kháng sinh, cấp phát và dùng thuốc tại giường, thuốc kiểm soát đặc biệt và chuỗi lạnh, nhà thuốc bệnh viện và bảo hiểm y tế thuốc, cảnh giác dược và đo lường sử dụng thuốc hợp lý; chỉ tài liệu planning và khóa kiểm thử dot3260 (`tests/unit/dot3260-business-planning-phase20.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3267 | Nền `V2.2` tại `cbbfe90d7`, nhánh `dot-3267-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3263 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3264 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 21 điều dưỡng và chăm sóc người bệnh khép kín ở mục 4 của `docs/planning-kinh-doanh-phase21-dot3267.md`, gắn gói P0/P1/P2 với tổ chức điều dưỡng và phân công chăm sóc, nhận định và kế hoạch chăm sóc cá thể hóa, thực hiện chăm sóc và theo dõi tại giường, an toàn chăm sóc và bàn giao ca, dinh dưỡng, phục hồi chức năng, giáo dục sức khỏe và chuẩn bị xuất viện, đo lường chất lượng chăm sóc và cải tiến; chỉ tài liệu planning và khóa kiểm thử dot3267 (`tests/unit/dot3267-business-planning-phase21.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Đồng bộ dot-3274 | Nền `V2.2` tại `cedfe23c8`, nhánh `dot-3274-business-planning`: đồng bộ lại số pilot 99+1+0 với residual dot-3270 (chưa residual nào đóng), chốt GO có điều kiện và NO-GO năm tuyên bố dot-3271 và rà soát ZZFAKE dot-3251 (bốn mươi bảy dạng phá hoại hình thức nữa đã bịt, tồn đọng synonym, view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật), chi tiết lộ trình kinh doanh giai đoạn tiếp theo là giai đoạn 22 cấp cứu và hồi sức tích cực khép kín ở mục 4 của `docs/planning-kinh-doanh-phase22-dot3274.md`, gắn gói P0/P1/P2 với tổ chức cấp cứu và phân loại ưu tiên, ổn định ban đầu và hồi sức theo phác đồ, hồi sức tích cực và hỗ trợ cơ quan, an toàn hồi sức và kiểm soát nhiễm khuẩn, chuyển khoa, chuyển tuyến và bàn giao cấp cứu, đo lường chất lượng cấp cứu, hồi sức tích cực và cải tiến; chỉ tài liệu planning và khóa kiểm thử dot3274 (`tests/unit/dot3274-business-planning-phase22.test.ts`) của cổng đầu tiên `web-base-hosp`, không sửa mã sản phẩm, không chuyển cổng khi người dùng chưa đồng ý |
| Ngày lập | 29/12/2026 |
| Tài liệu nền trong kho mã | `docs/ux-redesign-senior-approve.md`, `docs/decisions-vn-group34.md`, `docs/demo-gonogo-final-dot3099.md`, `docs/demo-ready-2026-12-30.md`, `docs/pilot100-tracker.md`, `docs/demo-gonogo-dot3106.md`, `docs/pilot-residual-production-dot3111.md`, `docs/pilot-residual-production-dot3117.md`, `docs/demo-gonogo-screenshots-dot3118.md`, `docs/pilot-residual-production-dot3123.md`, `docs/demo-gonogo-screenshots-dot3124.md`, `docs/zzfake-verify-readonly-dot3125.md`, `docs/pilot-residual-production-dot3130.md`, `docs/demo-gonogo-screenshots-dot3131.md`, `docs/zzfake-verify-readonly-dot3133.md`, `docs/zzfake-verify-readonly-dot3138.md`, `docs/pilot-residual-production-dot3139.md`, `docs/demo-gonogo-screenshots-dot3140.md`, `docs/pilot-residual-production-dot3145.md`, `docs/demo-gonogo-screenshots-dot3146.md`, `docs/zzfake-verify-readonly-dot3152.md`, `docs/pilot-residual-production-dot3153.md`, `docs/demo-gonogo-screenshots-dot3154.md`, `docs/zzfake-verify-readonly-dot3158.md`, `docs/pilot-residual-production-dot3165.md`, `docs/demo-gonogo-screenshots-dot3166.md`, `docs/pilot-residual-production-dot3173.md`, `docs/demo-gonogo-screenshots-dot3174.md`, `docs/zzfake-verify-readonly-dot3176.md`, `docs/zzfake-verify-readonly-dot3180.md`, `docs/pilot-residual-production-dot3181.md`, `docs/demo-gonogo-screenshots-dot3182.md`, `docs/zzfake-verify-readonly-dot3193.md`, `docs/pilot-residual-production-dot3194.md`, `docs/demo-gonogo-screenshots-dot3195.md`, `docs/zzfake-verify-readonly-dot3200.md`, `docs/pilot-residual-production-dot3201.md`, `docs/demo-gonogo-screenshots-dot3202.md`, `docs/pilot-residual-production-dot3207.md`, `docs/demo-gonogo-screenshots-dot3208.md`, `docs/pilot-residual-production-dot3214.md`, `docs/demo-gonogo-screenshots-dot3216.md`, `docs/pilot-residual-production-dot3222.md`, `docs/demo-gonogo-screenshots-dot3223.md`, `docs/zzfake-verify-readonly-dot3225.md`, `docs/pilot-residual-production-dot3236.md`, `docs/demo-gonogo-screenshots-dot3231.md`, `docs/zzfake-verify-readonly-dot3232.md`, `docs/pilot-residual-production-dot3242.md`, `docs/demo-gonogo-screenshots-dot3243.md`, `docs/zzfake-verify-readonly-dot3244.md` |
| Ngôn ngữ | Tiếng Việt có dấu đầy đủ |
| Giới hạn trung thực | Không bịa số liệu thị trường: tài liệu này không nêu thị phần, doanh thu, số bệnh viện khách hàng hay giá bán của bất kỳ hãng nào, vì không có nguồn kiểm chứng được trong kho mã. Mọi nhận định về hãng tương tự chỉ ở mức mẫu tính năng công khai đã ghi trong `docs/ux-redesign-senior-approve.md` mục 3 |

## 1. Quy trình sáu bước và phê duyệt của senior

Kế hoạch này tuân thủ quy trình bắt buộc cho mọi nhiệm vụ:

1. **Planning (lập kế hoạch):** đối chiếu hiện trạng thật của cổng (mục 3),
   nghiên cứu hệ thống tương tự (mục 2), rồi mới xếp ưu tiên (mục 5).
2. **Review (rà soát, senior tự phê duyệt):** senior rà soát tính trung thực
   của khoảng cách tính năng, tính đo được của tiêu chí ở mục 6 và rủi ro
   pháp lý ở mục 7, rồi tự phê duyệt ở mục 9.
3. **Development (phát triển):** vòng dot-3102 chỉ soạn tài liệu kế hoạch và
   khóa kiểm thử cấu trúc; vòng dot-3108 chỉ đồng bộ số pilot 99+1+0, chi
   tiết hóa giai đoạn 1 và khóa kiểm thử của nó; vòng dot-3114 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3111, chi tiết hóa giai đoạn 2 và khóa kiểm thử của nó; vòng dot-3120 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3117 và chốt GO có điều kiện dot-3118, chi tiết hóa giai đoạn 3 và khóa kiểm thử của nó; vòng dot-3127 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3123, chốt GO có điều kiện dot-3124 và preflight ZZFAKE dot-3125, chi tiết hóa giai đoạn 4 thương mại hóa và khóa kiểm thử của nó; vòng dot-3136 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3130, chốt GO có điều kiện dot-3131 và rà soát ZZFAKE chỉ đọc dot-3133, chi tiết hóa giai đoạn 5 và khóa kiểm thử của nó; vòng dot-3142 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3139, chốt GO có điều kiện dot-3140 và rà soát ZZFAKE chỉ đọc dot-3138, chi tiết hóa giai đoạn 6 và khóa kiểm thử của nó; vòng dot-3150 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3145, chốt GO có điều kiện dot-3146 và rà soát ZZFAKE chỉ đọc dot-3138, chi tiết hóa giai đoạn 7 và khóa kiểm thử của nó; vòng dot-3156 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3153, chốt GO có điều kiện dot-3154 và rà soát ZZFAKE chỉ đọc dot-3152, chi tiết hóa giai đoạn 8 và khóa kiểm thử của nó; vòng dot-3170 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3165, chốt GO có điều kiện dot-3166 và rà soát ZZFAKE chỉ đọc dot-3158, chi tiết hóa giai đoạn 9 và khóa kiểm thử của nó; cả mười không sửa mã sản
   phẩm, không thêm nút giả, không hứa tính năng chưa có. Vòng dot-3204 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3201, chốt GO có điều kiện dot-3202 và rà soát ZZFAKE dot-3200, chi tiết hóa giai đoạn 13 và khóa kiểm thử của nó, không sửa mã sản phẩm. Vòng dot-3211 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3207, chốt GO có điều kiện dot-3208 và rà soát ZZFAKE dot-3200, chi tiết hóa giai đoạn 14 và khóa kiểm thử của nó, không sửa mã sản phẩm. Vòng dot-3219 chỉ đồng bộ lại số pilot 99+1+0 với residual dot-3214, chốt GO có điều kiện dot-3216 và rà soát ZZFAKE dot-3200, chi tiết hóa giai đoạn 15 và khóa kiểm thử của nó, không sửa mã sản phẩm.
4. **Testing (kiểm thử):** kiểm thử đơn vị
   `tests/unit/dot3102-planning-kinh-doanh.test.ts` khóa
   cấu trúc tài liệu, tên hệ thống tương tự, căn cứ pháp lý, tiêu chí đo được,
   tiếng Việt có dấu và điều cấm bịa số liệu thị trường; khóa
   `tests/unit/dot3108-business-planning-phase.test.ts` khóa riêng số pilot
   99+1+0 đối chiếu sổ pilot, đủ tính năng P0 trong giai đoạn 1, tiêu chí đo
   được và rủi ro pháp lý Việt Nam của từng bước giai đoạn 1; khóa `tests/unit/dot3114-business-planning-phase2.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot và residual dot-3111, đủ tính năng P1-1 đến P1-8 trong giai đoạn 2, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS và FPT eHospital, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 2; khóa `tests/unit/dot3120-business-planning-phase3.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3117 và chốt GO có điều kiện dot-3118, đủ tính năng P2-1 đến P2-5 trong giai đoạn 3, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital và Epic, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 3; khóa `tests/unit/dot3127-business-planning-phase4.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3123, chốt GO có điều kiện dot-3124 và preflight ZZFAKE dot-3125, đủ sáu bước 4.1 đến 4.6 của giai đoạn 4 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital và Epic, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 4; khóa `tests/unit/dot3136-business-planning-phase5.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3130, chốt GO có điều kiện dot-3131 và rà soát ZZFAKE chỉ đọc dot-3133, đủ sáu bước 5.1 đến 5.6 của giai đoạn 5 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital và Epic, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 5; khóa `tests/unit/dot3142-business-planning-phase6.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3139, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3140 và rà soát ZZFAKE chỉ đọc dot-3138, đủ sáu bước 6.1 đến 6.6 của giai đoạn 6 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital và Epic, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 6; khóa `tests/unit/dot3150-business-planning-phase7.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3145, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3146 và rà soát ZZFAKE chỉ đọc dot-3138, đủ sáu bước 7.1 đến 7.6 của giai đoạn 7 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital và Epic, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 7; khóa `tests/unit/dot3156-business-planning-phase8.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3153, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3154 và rà soát ZZFAKE chỉ đọc dot-3152, đủ sáu bước 8.1 đến 8.6 của giai đoạn 8 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital và Epic, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 8; khóa `tests/unit/dot3170-business-planning-phase9.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3165, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3166 và rà soát ZZFAKE chỉ đọc dot-3158, đủ sáu bước 9.1 đến 9.6 của giai đoạn 9 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 9; khóa `tests/unit/dot3204-business-planning-phase13.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3201, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3202 và rà soát ZZFAKE dot-3200, đủ sáu bước 13.1 đến 13.6 của giai đoạn 13 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 13. Khóa `tests/unit/dot3211-business-planning-phase14.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3207, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3208 và rà soát ZZFAKE dot-3200, đủ sáu bước 14.1 đến 14.6 của giai đoạn 14 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 14. Khóa `tests/unit/dot3219-business-planning-phase15.test.ts` khóa riêng số pilot 99+1+0 đối chiếu sổ pilot, residual dot-3214, chốt GO có điều kiện và NO-GO năm tuyên bố dot-3216 và rà soát ZZFAKE dot-3200, đủ sáu bước 15.1 đến 15.6 của giai đoạn 15 gắn với toàn bộ P0-1 đến P0-10, P1-1 đến P1-8 và P2-1 đến P2-5, ánh xạ hệ thống tương tự VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health, tiêu chí đo được, rủi ro pháp lý Việt Nam và cổng vào/ra của từng bước giai đoạn 15.
5. **Review (rà soát lại):** đối chiếu lại từng khẳng định với tài liệu nền;
   khẳng định nào chưa có bằng chứng trực tiếp thì ghi rõ là kế hoạch hoặc
   tồn đọng, không ghi là đã đạt.
6. **Publishing (phát hành):** chỉ ghi nhận (commit) trên nhánh riêng chờ
   parent rà soát và hợp nhất; không tự hợp nhất, không tự đẩy, không chuyển
   sang cổng tiếp theo khi người dùng chưa đồng ý.

## 2. Nghiên cứu hệ thống tương tự

Nguồn nghiên cứu là kiến thức phổ quát về mẫu tính năng đã công bố và hồ sơ
nghiên cứu sẵn có `docs/ux-redesign-senior-approve.md` mục 3. Không sao chép
giao diện hay tài liệu có bản quyền của hãng nào; chỉ rút ra mẫu tính năng
mà bệnh viện Việt Nam thường yêu cầu khi mua hệ thống.

### 2.1. Hệ thống tại Việt Nam

| Hệ thống | Điểm mạnh công khai (định tính) | Bài học cho cổng quản trị | Khoảng cách của ta |
| --- | --- | --- | --- |
| VNPT HIS | Tích hợp nghiệp vụ từ tiếp nhận đến xuất viện, quy trình theo quy định của cơ quan quản lý khám chữa bệnh, nhiều mô hình cơ sở, thanh toán viện phí trực tuyến | Quản trị phải hiện rõ trạng thái đồng bộ, phê duyệt và cấu hình theo từng mô hình cơ sở | Chưa có thanh toán trực tuyến thật, chưa có gói cấu hình theo mô hình cơ sở để triển khai nhanh |
| Viettel HIS | Quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, khoa/phòng, dược, vật tư, viện phí, phù hợp nhiều quy mô bệnh viện | Danh mục dược, vật tư, hạng mục phí phải có hiệu lực theo thời gian, lịch sử thay đổi giá và kiểm soát quyền sửa | Danh mục đã có nghiệp vụ thật nhưng chưa có dữ liệu chuẩn thật của bệnh viện, chưa có quy trình phê duyệt thay đổi giá khép kín |
| FPT eHospital | Lấy người bệnh làm trung tâm, hàng đợi thông minh, đăng ký khám qua ứng dụng và ki-ốt, thanh toán trực tuyến, chữ ký số, bệnh án điện tử, bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý | Cổng quản trị phải là nơi cấu hình và giám sát các kênh người bệnh đó, không chỉ là nơi sửa danh mục | Chưa có kênh người bệnh, hàng đợi, ki-ốt, chữ ký số thật; đây là phần phải xây hoặc tích hợp, không được trình diễn như đã có |

Lưu ý tên gọi: eHospital là sản phẩm của FPT, vì vậy tài liệu này gộp
“FPT” và “eHospital” thành một dòng để tránh đếm trùng đối thủ. Đồng bộ
dot-3114 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính:
FPT eHospital công bố đăng ký khám qua ứng dụng hoặc ki-ốt, hàng đợi thông
minh, thanh toán viện phí trực tuyến, chữ ký số và bệnh án điện tử; Viettel
HIS công bố quản lý hàng đợi, tự đăng ký khám và tra cứu tại ki-ốt cùng
nghiệp vụ bảo hiểm y tế; VNPT HIS công bố kết nối xét nghiệm và chẩn đoán
hình ảnh, báo cáo thống kê, chữ ký số và bệnh án điện tử. Chỉ rút mẫu tính
năng từ các công bố đó, không sao chép giao diện, không nêu thị phần, giá
hay số khách hàng của hãng nào. Đồng bộ dot-3127 kiểm tra lại nguồn công
khai ngày 29/12/2026 ở mức định tính về cách đóng gói triển khai: VNPT HIS
công bố các bước giới thiệu sản phẩm, khảo sát và tập hợp dữ liệu bệnh viện,
thống nhất tính năng và quy trình nghiệp vụ, thống nhất kế hoạch hạ tầng,
đào tạo và thử nghiệm, lắp đặt và thiết lập hệ thống, đào tạo nhân lực,
triển khai thử nghiệm, đánh giá và điều chỉnh, rồi lập kế hoạch và triển
khai chính thức; FPT eHospital công bố triển khai linh hoạt nhiều giai đoạn
từ cơ bản đến nâng cao và tùy biến quy trình theo từng bệnh viện. Bài học
cho giai đoạn 4 là bán một lộ trình triển khai có khảo sát, thử nghiệm,
đánh giá và đào tạo đi kèm, không bán một tệp cài đặt đứng một mình; vẫn
không sao chép giao diện hay tài liệu của hãng nào và không nêu thị phần,
giá hay số khách hàng của hãng nào.

Đồng bộ dot-3150 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định
tính cho phân khúc giai đoạn 7: FPT eHospital công bố đăng ký khám qua ứng
dụng hoặc ki-ốt, hàng đợi thông minh, thanh toán viện phí, bệnh án điện tử
trên thiết bị di động và tích hợp chữ ký số, bệnh án điện tử, bảo hiểm xã
hội và bảo hiểm y tế; Viettel HIS công bố hồ sơ bệnh án điện tử, lịch hẹn
khám, khoa/phòng, vật tư, tài chính, hàng đợi và tự đăng ký khám tại ki-ốt
cho nhiều quy mô bệnh viện; VNPT HIS công bố quản lý tổng thể có tích hợp
hệ thống hoạch định nguồn lực bệnh viện, hồ sơ bệnh án điện tử, khám và
điều trị, báo cáo, chữ ký số và lưu trữ đám mây cho nhiều mô hình cơ sở từ
tuyến tỉnh đến trung tâm y tế huyện, xã. Bài học cho giai đoạn 7 là đóng
gói theo phân khúc cơ sở nhỏ và cơ sở khám chữa bệnh khác bằng cấu hình
chuẩn, kênh người bệnh và hỗ trợ tại chỗ, không cắt bỏ P0 để hạ giá và
không hứa kênh người bệnh, ki-ốt hay bệnh án điện tử trọn gói khi cổng
quản trị hiện tại chưa nghiệm thu các phần đó; vẫn không sao chép giao
diện hay tài liệu của hãng nào và không nêu thị phần, giá hay số khách
hàng của hãng nào.

Đồng bộ dot-3156 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho hệ sinh thái giai đoạn 8: Viettel HIS công bố kiến trúc mở, khả năng tích
hợp linh hoạt với các giải pháp thông tin y tế khác, tuân thủ chuẩn thế giới
HL7 FHIR và lộ trình dài hạn tích hợp trí tuệ nhân tạo, dữ liệu lớn, phân
tích dữ liệu; VNPT HIS công bố liên thông chia sẻ cơ sở dữ liệu giữa các bệnh
viện trong cùng hệ thống và hỗ trợ chia sẻ bệnh án điện tử với bệnh viện khác
theo chuẩn HL7, cùng ứng dụng người bệnh đặt lịch, nhắc lịch và thông báo kết
quả; FPT eHospital công bố kiến trúc hướng dịch vụ, cổng dữ liệu mở, tích hợp
phân tích dữ liệu lớn và trí tuệ nhân tạo, hỗ trợ quyết định lâm sàng và trợ
lý ảo, cùng hệ thống trao đổi thông tin y tế; Epic công bố giao diện lập trình
ứng dụng mở theo chuẩn FHIR kèm môi trường thử cho nhà phát triển, chợ ứng
dụng để khách hàng khám phá giải pháp của đối tác và chương trình dịch vụ nhà
cung cấp có rà soát bảo mật trước khi niêm yết. Bài học cho giai đoạn 8 là mở
hệ sinh thái bằng chuẩn liên thông, môi trường thử dữ liệu giả đánh dấu và rà
soát đối tác trước khi chạm dữ liệu thật, không sao chép giao diện, tài liệu
hay tên chương trình của hãng nào, không nêu thị phần, giá hay số khách hàng
của hãng nào và không hứa trí tuệ nhân tạo, liên thông quốc gia hay chợ ứng
dụng đối tác khi cổng quản trị hiện tại chưa nghiệm thu các phần đó.


Đồng bộ dot-3170 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho sức khỏe dân số giai đoạn 9: Bộ Y tế đã ban hành Quyết định
3622/QĐ-BYT ngày 23/11/2026 về Kế hoạch triển khai Nền tảng Sổ sức khỏe
điện tử trên phạm vi toàn quốc, Quyết định 3675/QĐ-BYT ngày 27/11/2026 về
sử dụng Sổ sức khỏe điện tử và các tiện ích y tế liên quan trên ứng dụng
VNeID, và Quyết định 31/QĐ-BYT ngày 06/01/2026 về khai thác dữ liệu Sổ sức
khỏe điện tử thay thế giấy tờ tương ứng khi đáp ứng điều kiện; hướng đi công
khai là mỗi người dân một hồ sơ sức khỏe xuyên suốt, cơ sở khám chữa bệnh
tạo lập, kiểm tra, ký số, cập nhật và liên thông dữ liệu từ hệ thống nguồn
theo cơ chế được kết nối, chia sẻ và phân quyền, còn người dân dùng VNeID để
xác thực và xuất trình giấy tờ điện tử hợp lệ. Ở mẫu quốc tế, Epic công bố
phân tích dữ liệu và quản lý sức khỏe dân số quanh hồ sơ bệnh án điện tử,
Oracle Health công bố nền tảng dữ liệu y tế hợp nhất dữ liệu từ nhiều môi
trường chăm sóc cho phân tích, và cả hai đều mở giao diện chuẩn FHIR cho ứng
dụng đối tác theo phê duyệt của từng cơ sở. Bài học cho giai đoạn 9 là bán
năng lực quản trị dân số, dự phòng và đo kết quả trên nền liên thông chính
thức và dữ liệu thật đã nghiệm thu, không tự tuyên bố đã nối VNeID, không
sao chép giao diện hay tài liệu của hãng nào, không nêu thị phần, giá hay số
khách hàng của hãng nào và không hứa quản lý bệnh mạn tính, phân tầng nguy
cơ hay thanh toán theo giá trị khi cổng quản trị hiện tại chưa nghiệm thu các
phần đó.

Đồng bộ dot-3178 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho chăm sóc ngoài cơ sở giai đoạn 10: Luật Khám bệnh, chữa bệnh 15/2023/QH15
Điều 53 quy định khám bệnh, chữa bệnh từ xa, Nghị định 96/2023/NĐ-CP Điều 87
quy định điều kiện tổ chức khám bệnh, chữa bệnh từ xa và Thông tư
30/2023/TT-BYT quy định danh mục bệnh, bệnh lý được khám bệnh, chữa bệnh từ
xa, nên phạm vi từ xa bị giới hạn bởi danh mục và điều kiện cơ sở, không phải
mọi lượt khám đều chuyển lên trực tuyến được; Nghị định 98/2021/NĐ-CP về quản
lý thiết bị y tế, được sửa đổi bởi Nghị định 07/2023/NĐ-CP, phân loại thiết
bị y tế theo mức độ rủi ro và quản lý lưu hành, nên thiết bị đo tại nhà và
phần mềm kèm theo phải rõ phân loại, số lưu hành và mục đích sử dụng trước
khi nối vào hồ sơ. Ở mẫu hệ thống tương tự, VNPT HIS công bố ứng dụng người
bệnh đặt lịch, nhắc lịch và thông báo kết quả, Viettel HIS công bố lịch hẹn
khám và hàng đợi, FPT eHospital công bố đăng ký khám qua ứng dụng và trợ lý
ảo, Epic và Oracle Health công bố kênh người bệnh, danh sách công việc theo
vai trò và dữ liệu hợp nhất nhiều môi trường chăm sóc. Bài học cho giai đoạn
10 là bán năng lực liên tục chăm sóc ngoài cơ sở trên nền kế hoạch chăm sóc
đã ký, thiết bị đạt chuẩn lưu hành và đường leo thang cấp cứu rõ ràng, không
sao chép giao diện hay tài liệu của hãng nào, không nêu thị phần, giá hay số
khách hàng của hãng nào và không hứa bệnh viện ảo, theo dõi từ xa hay chăm
sóc tại nhà khi cổng quản trị hiện tại chưa nghiệm thu các phần đó.


Đồng bộ dot-3184 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho vận hành bệnh viện thông minh giai đoạn 11: mẫu VNPT HIS quản lý tổng thể
có tích hợp hoạch định nguồn lực bệnh viện và báo cáo thống kê theo mô hình cơ
sở, Viettel HIS quản lý khoa/phòng, dược, vật tư, tài chính và hàng đợi cho
nhiều quy mô bệnh viện, FPT eHospital hàng đợi thông minh và báo cáo cho nhà
quản lý, Epic danh sách công việc theo vai trò và phân tích dữ liệu quanh hồ
sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc
cho phân tích vận hành. Bài học cho giai đoạn 11 là bán năng lực điều hành dựa
trên dữ liệu vận hành thật đã nghiệm thu — luồng người bệnh, giường bệnh, nhân
lực, dược, vật tư, thiết bị và năng lượng nhìn trên cùng một bức tranh có chủ
sở hữu và nhật ký — không bán một màn hình tổng quan đẹp đứng một mình, không
sao chép giao diện hay tài liệu của hãng nào, không nêu thị phần, giá hay số
khách hàng của hãng nào và không hứa trung tâm điều hành, dự báo nhu cầu hay
bệnh viện xanh khi cổng quản trị hiện tại chưa nghiệm thu các phần đó trên dữ
liệu thật của cơ sở.

Đồng bộ dot-3198 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho chất lượng lâm sàng giai đoạn 12: Thông tư 19/2013/TT-BYT hướng dẫn quản
lý chất lượng dịch vụ khám, chữa bệnh tại bệnh viện và Quyết định
6858/QĐ-BYT ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam gồm 83 tiêu
chí để bệnh viện tự đánh giá, cơ quan quản lý kiểm tra và cải tiến chất
lượng; Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa, gồm báo
cáo tự nguyện, báo cáo bắt buộc, phân tích nguyên nhân gốc và khuyến cáo
phòng ngừa, không nhằm mục đích khác ngoài nâng cao chất lượng và an toàn
người bệnh. Ở mẫu hệ thống tương tự, VNPT HIS, Viettel HIS và FPT eHospital
công bố báo cáo thống kê, quản lý khoa/phòng và báo cáo cho nhà quản lý,
Epic và Oracle Health công bố phân tích dữ liệu quanh hồ sơ bệnh án điện tử
và dữ liệu hợp nhất nhiều môi trường chăm sóc cho đo lường chất lượng. Bài
học cho giai đoạn 12 là bán năng lực quản trị chất lượng và an toàn dựa trên
bằng chứng tự đánh giá, báo cáo sự cố và kiểm toán hồ sơ thật đã nghiệm
thu — không bán một điểm chất lượng đẹp đứng một mình, không sao chép giao
diện, tài liệu hay bộ tiêu chí của hãng nào, không nêu thị phần, giá hay số
khách hàng của hãng nào và không hứa đạt kiểm định chất lượng, giảm sự cố y
khoa hay tăng hài lòng người bệnh khi cổng quản trị hiện tại chưa nghiệm thu
các phần đó trên dữ liệu thật của cơ sở.

Đồng bộ dot-3204 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho đào tạo và nghiên cứu giai đoạn 13: Luật Khám bệnh, chữa bệnh
15/2023/QH15, Nghị định 96/2023/NĐ-CP và Thông tư 32/2023/TT-BYT quy định
người hành nghề cập nhật kiến thức y khoa liên tục tối thiểu 120 giờ tín chỉ
trong 05 năm liên tục làm điều kiện gia hạn giấy phép hành nghề; Quyết định
3919/QĐ-BYT ngày 14/12/2026 phân công chỉ đạo chuyên môn kỹ thuật, giao bệnh
viện được phân công hướng dẫn chuyên môn, chuyển giao kỹ thuật, hội chẩn, đào
tạo và cập nhật kiến thức cho cơ sở nhận hỗ trợ, kỹ thuật chuyển giao chỉ
triển khai khi cơ sở đủ điều kiện và trong phạm vi chuyên môn được phép;
Thông tư 43/2024/TT-BYT quy định hội đồng đạo đức trong nghiên cứu y sinh
học thẩm định đề cương, năng lực nghiên cứu viên và địa điểm nghiên cứu.
Ở mẫu hệ thống tương tự, VNPT HIS, Viettel HIS và FPT eHospital công bố quản
lý khoa/phòng, nhân viên và báo cáo cho nhà quản lý, Epic và Oracle Health
công bố không gian làm việc theo vai trò, danh sách công việc và phân tích dữ
liệu quanh hồ sơ bệnh án điện tử. Bài học cho giai đoạn 13 là bán năng lực
phát triển con người và tri thức dựa trên hồ sơ hành nghề, đào tạo, chuyển
giao kỹ thuật và nghiên cứu thật đã nghiệm thu — không bán một sổ giờ đào tạo
đẹp đứng một mình, không sao chép giao diện, tài liệu hay chương trình đào
tạo của hãng nào, không nêu thị phần, giá hay số khách hàng của hãng nào và
không hứa đủ giờ cập nhật kiến thức, chuyển giao kỹ thuật thành công hay kết
quả nghiên cứu khi cổng quản trị hiện tại chưa nghiệm thu các phần đó trên dữ
liệu thật của cơ sở.

Đồng bộ dot-3211 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho tài chính bệnh viện giai đoạn 14: VNPT HIS công bố quản lý tổng thể có
tích hợp hoạch định nguồn lực bệnh viện, thanh toán viện phí, báo cáo thống
kê và lưu trữ đám mây cho nhiều mô hình cơ sở; Viettel HIS công bố quản lý
khoa/phòng, dược, vật tư, tài chính, viện phí và nghiệp vụ bảo hiểm y tế cho
nhiều quy mô bệnh viện; FPT eHospital công bố thanh toán viện phí trực tuyến,
hàng đợi thông minh, chữ ký số, bệnh án điện tử và bảo hiểm xã hội, bảo hiểm
y tế cho nhà quản lý; Epic công bố chuỗi doanh thu hợp nhất với hồ sơ bệnh án
điện tử, trong đó chi phí phát sinh từ chỉ định và ghi chép lâm sàng chảy
thẳng vào thanh toán, kiểm tra điều kiện hưởng, rà soát hồ sơ đòi thanh toán
và quản lý từ chối thanh toán trên cùng một hồ sơ người bệnh; Oracle Health
công bố dữ liệu hợp nhất nhiều môi trường chăm sóc cho phân tích vận hành và
tài chính. Ở phía pháp lý Việt Nam, Luật Khám bệnh, chữa bệnh 15/2023/QH15
quy định nguồn tài chính và tự chủ tài chính của cơ sở khám bệnh, chữa bệnh,
Nghị định 60/2021/NĐ-CP quy định cơ chế tự chủ tài chính của đơn vị sự nghiệp
công lập trong lĩnh vực y tế - dân số, Quyết định 130/QĐ-BYT ngày 18/01/2023
quy định chuẩn và định dạng dữ liệu đầu ra XML phục vụ quản lý, giám định,
thanh toán chi phí khám bệnh, chữa bệnh, Luật Đấu thầu 22/2023/QH15 quy định
mua sắm tập trung, đàm phán giá và lựa chọn nhà thầu cung cấp thuốc, hóa
chất, vật tư xét nghiệm, thiết bị y tế. Bài học cho giai đoạn 14 là bán năng
lực tài chính khép kín từ giá dịch vụ, viện phí, giám định bảo hiểm y tế, mua
sắm, kế toán đến chi phí theo ca bệnh dựa trên chứng từ và đối chiếu thật đã
nghiệm thu — không bán một bảng cân đối đẹp đứng một mình, không sao chép
giao diện, tài liệu hay quy trình tài chính của hãng nào, không nêu thị phần,
giá hay số khách hàng của hãng nào và không hứa giảm xuất toán, tăng thu hay
cân đối tài chính khi cổng quản trị hiện tại chưa nghiệm thu các phần đó trên
dữ liệu thật của cơ sở.


Đồng bộ dot-3219 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho quản trị tổ chức và nhân lực y tế giai đoạn 15: VNPT HIS công bố quản lý
khoa/phòng, nhân viên và hoạch định nguồn lực bệnh viện trong quản lý tổng thể
cho nhiều mô hình cơ sở; Viettel HIS công bố quản lý khoa/phòng, dược, vật tư,
tài chính và viện phí cho nhiều quy mô bệnh viện, trong đó danh mục nhân viên
và vai trò là dữ liệu nền của mọi phân hệ; FPT eHospital công bố bệnh án điện
tử, chữ ký số và báo cáo cho nhà quản lý, gắn trách nhiệm ký hồ sơ tới từng
người hành nghề; Epic công bố không gian làm việc theo vai trò, danh sách công
việc cá nhân và phân công nhân lực quanh hồ sơ bệnh án điện tử; Oracle Health
công bố dữ liệu hợp nhất nhiều môi trường chăm sóc cho phân tích vận hành,
trong đó khối lượng công việc theo khoa, phòng là một chiều phân tích. Ở phía
pháp lý Việt Nam, Luật Khám bệnh, chữa bệnh 15/2023/QH15 quy định giấy phép
hành nghề, phạm vi chuyên môn và trách nhiệm của người hành nghề, Luật Viên
chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14 cùng Nghị định
115/2020/NĐ-CP quy định tuyển dụng, sử dụng và quản lý viên chức, Nghị định
90/2020/NĐ-CP quy định đánh giá, xếp loại chất lượng cán bộ, công chức, viên
chức, Bộ luật Lao động 45/2019/QH14 quy định hợp đồng lao động, thời giờ làm
việc, nghỉ ngơi và kỷ luật lao động, Luật Bảo hiểm xã hội 41/2024/QH15 có
hiệu lực từ ngày 01/7/2025 quy định đăng ký, đóng và hưởng bảo hiểm xã hội bắt
buộc, Luật An toàn, vệ sinh lao động 84/2015/QH13 và Luật Công đoàn
50/2024/QH15 quy định an toàn lao động và quan hệ lao động. Bài học cho giai
đoạn 15 là bán năng lực quản trị con người khép kín từ vị trí việc làm, tuyển
dụng, phân công, lịch trực, lương và bảo hiểm xã hội đến đánh giá, kỷ luật và
bàn giao khi rời cơ sở dựa trên hồ sơ nhân sự và quyết định thật đã nghiệm
thu — không bán một sơ đồ tổ chức đẹp đứng một mình, không sao chép giao
diện, tài liệu hay quy chế nhân sự của hãng nào, không nêu thị phần, giá hay
số khách hàng của hãng nào và không hứa đủ định biên, giảm biến động nhân lực
hay tăng năng suất lao động khi cổng quản trị hiện tại chưa nghiệm thu các
phần đó trên dữ liệu thật của cơ sở.


Đồng bộ dot-3237 đối chiếu mẫu công khai đã ghi ở mục 2.1 ở mức định tính
cho y tế số, an toàn thông tin và bảo vệ dữ liệu giai đoạn 16: VNPT HIS công
bố quản lý tổng thể bệnh viện cho nhiều mô hình cơ sở, trong đó phân quyền
theo khoa, phòng và nhân viên là dữ liệu nền của mọi phân hệ; Viettel HIS
công bố quản lý khoa, phòng, dược, vật tư, tài chính và viện phí cho nhiều
quy mô bệnh viện, trong đó danh mục nhân viên và vai trò là điểm kiểm soát
truy cập chung; FPT eHospital công bố bệnh án điện tử, chữ ký số và báo cáo
cho nhà quản lý, gắn trách nhiệm ký hồ sơ tới từng người hành nghề; Epic
công bố không gian làm việc theo vai trò, danh sách công việc cá nhân và
cảnh báo có màu kèm chữ quanh hồ sơ bệnh án điện tử; Oracle Health công bố
dữ liệu hợp nhất nhiều môi trường chăm sóc cho phân tích vận hành, trong đó
nhật ký truy cập và kiểm toán là điều kiện để hợp nhất dữ liệu mà không mất
truy vết. Ở phía pháp lý Việt Nam, Luật An toàn thông tin mạng
86/2015/QH13 và quy định xác định cấp độ an toàn thông tin còn hiệu lực quy
định bảo vệ hệ thống thông tin theo cấp độ, Luật An ninh mạng 24/2018/QH14
quy định bảo vệ an ninh mạng và ứng phó sự cố, Luật Bảo vệ dữ liệu cá nhân
91/2025/QH15 và Nghị định 356/2025/NĐ-CP quy định xử lý dữ liệu cá nhân,
Luật Giao dịch điện tử 20/2023/QH15 quy định giá trị pháp lý của thông điệp
dữ liệu và chữ ký điện tử, Luật Khám bệnh, chữa bệnh 15/2023/QH15 quy định
hồ sơ bệnh án và trách nhiệm của người hành nghề. Bài học cho giai đoạn 16
là bán năng lực công nghệ đáng tin khép kín từ kiến trúc, danh tính, truy
cập, bảo vệ dữ liệu, sao lưu, phục hồi, tích hợp đến kiểm toán và ứng phó
sự cố dựa trên hồ sơ vận hành công nghệ thật đã nghiệm thu — không bán một
sơ đồ kiến trúc đẹp đứng một mình, không sao chép giao diện, tài liệu hay
quy trình an toàn thông tin của hãng nào, không nêu thị phần, giá hay số
khách hàng của hãng nào và không hứa không bị tấn công, không rò rỉ dữ liệu
hay đạt cấp độ an toàn thông tin khi cổng quản trị hiện tại chưa nghiệm thu
các phần đó trên dữ liệu thật của cơ sở.

Đồng bộ dot-3239 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho quản trị rủi ro, tuân thủ và kiểm toán giai đoạn 17: VNPT HIS công bố
phân hệ báo cáo cho các cấp quản lý, thống kê bảo hiểm y tế phục vụ cơ quan
bảo hiểm xã hội, hạn chế gian lận và cảnh báo trùng thẻ bảo hiểm y tế trên
hệ thống; Viettel HIS công bố quản lý tổng thể toàn bộ hoạt động bệnh viện
từ tiếp nhận đến ra viện, báo cáo tổng hợp và kiến trúc mở tuân thủ chuẩn
HL7 FHIR; FPT eHospital công bố quản lý tài chính chặt chẽ qua hệ thống báo
cáo, tích hợp chữ ký số, bệnh án điện tử và bảo hiểm xã hội, bảo hiểm y tế
cho nhà quản lý, kiến trúc hướng dịch vụ và cổng dữ liệu mở. Ở phía pháp lý
Việt Nam, Nghị định 05/2019/NĐ-CP quy định kiểm toán nội bộ trong cơ quan
nhà nước, đơn vị sự nghiệp công lập và doanh nghiệp theo nguyên tắc độc
lập, khách quan, người làm kiểm toán nội bộ không kiêm nhiệm công việc
thuộc đối tượng kiểm toán; Luật Phòng, chống tham nhũng 36/2018/QH14 quy
định công khai, minh bạch, kiểm soát xung đột lợi ích và xử lý hành vi tham
nhũng; Luật Thanh tra 11/2022/QH15 quy định hoạt động thanh tra và xử lý
sau thanh tra; Luật Khiếu nại 02/2011/QH13 và Luật Tố cáo 25/2018/QH14 quy
định giải quyết khiếu nại, tố cáo và bảo vệ người tố cáo; Luật Tiếp cận
thông tin 104/2016/QH13 quy định công khai thông tin của cơ quan nhà nước
theo phạm vi áp dụng. Bài học cho giai đoạn 17 là bán năng lực quản trị
rủi ro, tuân thủ và kiểm toán khép kín từ sổ rủi ro, kiểm soát nội bộ, kiểm
toán độc lập, khiếu nại, tố cáo đến minh bạch và khắc phục kiến nghị dựa
trên hồ sơ thật đã nghiệm thu — không bán một sổ rủi ro đẹp đứng một mình,
không sao chép giao diện, tài liệu hay quy chế tuân thủ của hãng nào, không
nêu thị phần, giá hay số khách hàng của hãng nào và không hứa không gian
lận, không tham nhũng hay không bị thanh tra xử lý khi cổng quản trị hiện
tại chưa nghiệm thu các phần đó trên dữ liệu thật của cơ sở.

Đồng bộ dot-3246 kiểm tra lại nguồn công khai ngày 29/12/2026 ở mức định tính
cho chiến lược, đầu tư và hạ tầng giai đoạn 18: VNPT HIS công bố quản lý tổng
thể cho nhiều mô hình cơ sở, quản lý khoa, phòng, nhân viên và báo cáo cho các
cấp quản lý; Viettel HIS công bố quản lý tổng thể toàn bộ hoạt động bệnh viện
từ tiếp nhận đến ra viện, quản lý khoa, phòng, dược, vật tư, tài chính cho
nhiều quy mô bệnh viện và báo cáo tổng hợp; FPT eHospital công bố quản lý tài
chính chặt chẽ qua hệ thống báo cáo, tích hợp chữ ký số, bệnh án điện tử và
bảo hiểm xã hội, bảo hiểm y tế cho nhà quản lý. Ở phía pháp lý Việt Nam, Luật
Đầu tư công 58/2024/QH15 và Luật Xây dựng 50/2014/QH13 cùng văn bản sửa đổi,
bổ sung còn hiệu lực quy định chủ trương, thẩm định, quản lý dự án đầu tư xây
dựng; Nghị định 98/2021/NĐ-CP cùng văn bản sửa đổi, bổ sung còn hiệu lực quy
định quản lý trang thiết bị y tế từ phân loại, lưu hành đến sử dụng, bảo trì;
Luật Quản lý, sử dụng tài sản công 15/2017/QH14 và Luật Đất đai 31/2024/QH15
quy định quản lý, sử dụng, khai thác tài sản công và đất đai theo thẩm quyền;
Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 55/2024/QH15, Luật Bảo vệ môi
trường 72/2020/QH14 và Luật Đo lường 04/2011/QH12 quy định an toàn cháy, môi
trường và kiểm định, hiệu chuẩn phương tiện đo theo phạm vi áp dụng. Bài học
cho giai đoạn 18 là bán năng lực chiến lược, đầu tư và hạ tầng khép kín từ quy
hoạch, danh mục đầu tư, dự án xây dựng, vòng đời trang thiết bị, hạ tầng kỹ
thuật đến hiệu quả đầu tư và vòng đời tài sản dựa trên hồ sơ thật đã nghiệm
thu — không bán một danh mục thiết bị đẹp đứng một mình, không sao chép giao
diện, tài liệu hay quy trình đầu tư của hãng nào, không nêu thị phần, giá hay
số khách hàng của hãng nào và không hứa công trình, thiết bị hay hạ tầng đạt
chuẩn nào khi cổng quản trị hiện tại chưa nghiệm thu các phần đó trên dữ liệu
thật của cơ sở.

### 2.2. Hệ thống quốc tế và mã nguồn mở

| Hệ thống | Mẫu đáng học | Áp dụng vào kế hoạch |
| --- | --- | --- |
| Epic | Không gian làm việc theo vai trò, bảng tóm tắt đối tượng, cảnh báo có màu kèm chữ, danh sách công việc cá nhân | Bàn làm việc quản trị theo vai trò, khối “việc cần xử lý” thay cho trang tổng quan chỉ để xem |
| Oracle Health (Cerner) | Bố cục ba vùng, xem và ghi trên cùng một màn hình, cấu hình sâu | Chi tiết mở cạnh danh sách, không mất bộ lọc và vị trí cuộn; cấu hình theo cơ sở phải có giao diện quản trị, không sửa tay trong cơ sở dữ liệu |
| Bahmni và OpenMRS | Hệ thống thiết kế có kỷ luật, tìm kiếm toàn cục, màn hình chia đôi giảm mất ngữ cảnh, in một lần bấm | Tìm kiếm toàn cục không dấu, thành phần dùng chung thống nhất, in và xuất dữ liệu một lần bấm từ đúng ngữ cảnh |

### 2.3. Kết luận nghiên cứu

Bệnh viện không mua “một cổng quản trị danh mục”; bệnh viện mua quy trình
khép kín từ tiếp nhận, khám, cận lâm sàng, dược, viện phí, bảo hiểm y tế đến
báo cáo và lưu trữ hồ sơ. Cổng `web-base-hosp` là lớp quản trị nền của quy
trình đó. Vì vậy kế hoạch bán hàng phải nói rõ hai tầng: tầng đã có thể trình
diễn là quản trị nền, và tầng còn thiếu để ký hợp đồng trọn gói là tích hợp
nghiệp vụ, dữ liệu thật, pháp lý và vận hành ở các mục 4 đến 7. Trình diễn
một cổng quản trị như thể đã là hệ thống bệnh viện trọn gói là tuyên bố sai
và bị cấm trong kế hoạch này.

## 3. Hiện trạng thật: phần đã bán được về mặt trình diễn và phần chưa

### 3.1. Phần đã có bằng chứng

- Cổng có 69 trang và 41 tuyến trung gian (BFF) theo đếm tệp tại nền
  `599ccbdcf`, phủ tổ chức, khoa/phòng, nhân viên, người dùng, vai trò, phân
  quyền, menu, danh mục dùng chung, thuốc, chẩn đoán, hạng mục phí, giường
  bệnh, thông báo, tư vấn và trang giới thiệu sản phẩm.
- Ma trận rà soát đạt 461/461 mục (461 PASS, 0 PARTIAL, 77 mục đã được người
  dùng ký duyệt loại bỏ), vòng rà soát cuối trước khi xóa lớp Web MVC là vòng
  174. Con số 461/461 là số mục, không phải số vòng.
- Pilot trình diễn một trăm vòng ghi 99+1+0 = 100: 99 vòng PASS sạch, 1 vòng
  PASS* và 0 vòng FAIL, đồng thời 0 vòng chưa chạy trực tiếp (live). Số này
  thay thế số cũ 97+1+2 tại nền trước và khớp sổ `docs/pilot100-tracker.md`
  cùng chốt `docs/demo-gonogo-dot3106.md`. Vòng PASS* là vòng 11: bảng nhà
  cung cấp gốc `xt_mldz` vắng trong cơ sở dữ liệu trình diễn, còn tồn đọng
  định nghĩa dữ liệu (DDL) cho vận hành thật; PASS* không phải PASS sạch.
  Hai vòng 61 và 100 từng FAIL vì đường nội trú phụ thuộc dịch vụ thanh toán
  đang tắt đã đạt ở kiểm tra lại trực tiếp final3 (vòng 61 PASS 8/8, vòng
  100 PASS 68/68) với phản hồi suy giảm có kiểm soát (degrade) khi dịch vụ
  đó vẫn tắt; degrade không phải dữ liệu nội trú thật. Vì vòng 11 còn
  PASS*, chưa đạt 100/100 dữ liệu thật và không tuyên bố 100/100 dữ liệu
  thật.
- Kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp theo
  `docs/demo-gonogo-dot3106.md`, không phải GO vận hành thật tại bệnh viện.
  Số pilot 99+1+0 không tự chứng minh dịch vụ thanh toán đang chạy, không
  tự chứng minh thông báo thời gian thực và không thay kiểm thử chấp nhận
  (UAT) với nhân viên thật ở giai đoạn 1.
- Giao diện tiếng Việt có dấu, menu theo vai trò, phiên đăng nhập trượt ba
  mươi phút, cổng kiểm tra quyền cho hành động nhạy cảm và nguyên tắc chỉ
  hiện số liệu thật đã có trong tài liệu nền.

### 3.2. Tồn đọng chặn việc bán và triển khai thật

1. Tên tổ chức mẫu còn ký tự Trung Quốc trên màn tổ chức; chưa có tên, địa
   chỉ và dữ liệu thật của bệnh viện khách hàng, và không được bịa tên thay
   thế.
2. Dữ liệu trình diễn là dữ liệu giả đánh dấu ZZFAKE; trước khi vận hành thật
   phải dọn sạch và kiểm tra số dòng ZZFAKE bằng 0.
3. Một số bảng và danh mục của nhà cung cấp gốc chưa có định nghĩa dữ liệu
   thật, gồm bảng `xt_mldz` của vòng pilot 11 PASS*; phần đang chạy bằng dữ
   liệu giả hoặc trả rỗng có kiểm soát chỉ chứng minh luồng, không chứng
   minh dữ liệu bảo hiểm y tế thật. Vòng 11 chỉ đóng thành PASS sạch khi có
   định nghĩa và dữ liệu nhà cung cấp thật rồi kiểm tra lại trực tiếp đạt.
4. Đường nội trú phụ thuộc dịch vụ thanh toán đang tắt theo lệnh tập trung
   một cổng; phản hồi degrade đã giúp vòng pilot 61 và 100 đạt trong cấu
   hình một cổng, nhưng chưa trình diễn trọn vẹn luồng nội trú bằng dữ liệu
   nội trú thật. Giai đoạn 1 muốn hứa luồng nội trú thật phải bật đúng dịch
   vụ phụ thuộc trong phạm vi hợp đồng và kiểm tra lại trực tiếp.
5. Thông báo thời gian thực chưa được chứng minh lại ở lượt kiểm tra cuối;
   không hứa tin đẩy tức thì cho khách hàng.
6. Chưa có gói cài đặt, nhập dữ liệu ban đầu, đào tạo, hỗ trợ và cam kết mức
   dịch vụ cho một bệnh viện thật; đây là phần sản phẩm thương mại còn thiếu,
   không phải lỗi giao diện.

## 4. Tính năng còn thiếu để bán được

### 4.1. Nhóm P0 — bắt buộc trước hợp đồng triển khai đầu tiên

| Mã | Tính năng còn thiếu | Vì sao bệnh viện đòi | Ghi chú trung thực |
| --- | --- | --- | --- |
| P0-1 | Gói cài đặt và nâng cấp tại cơ sở: cài từ máy trắng, cấu hình cơ sở, sao lưu trước nâng cấp, quay lui khi lỗi | Bệnh viện cần biết ai cài, cài bao lâu, lỗi thì khôi phục thế nào | Hiện mới có cách chạy nội bộ phục vụ phát triển và trình diễn |
| P0-2 | Nhập dữ liệu ban đầu và chuyển đổi dữ liệu: tổ chức, khoa/phòng, nhân viên, danh mục thuốc, dịch vụ kỹ thuật, hạng mục phí từ tệp bảng tính và từ hệ thống cũ, có báo cáo dòng lỗi | Không bệnh viện nào nhập tay lại toàn bộ danh mục | Cần mẫu tệp nhập, kiểm tra trùng mã, nhật ký nhập và khả năng nhập lại an toàn |
| P0-3 | Danh mục chuẩn Việt Nam có hiệu lực theo thời gian: chẩn đoán, thuốc, dịch vụ kỹ thuật, giá và mức hưởng bảo hiểm y tế theo văn bản hiện hành | Sai danh mục là sai thanh toán và bị xuất toán bảo hiểm y tế | Chỉ nạp từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục |
| P0-4 | Xuất dữ liệu giám định bảo hiểm y tế dạng XML theo quy định hiện hành, ký số của tổ chức, kiểm tra trước khi gửi và tra cứu kết quả giám định | Đây là điều kiện để quỹ bảo hiểm y tế thanh toán | Chứng thư số thật thuộc về cơ sở khám chữa bệnh; bản trình diễn chỉ được dùng chứng thư giả đánh dấu rõ |
| P0-5 | Chữ ký số và xác nhận điện tử cho hồ sơ bệnh án điện tử, lưu trữ và truy xuất hồ sơ theo thời hạn quy định | Hồ sơ điện tử phải có giá trị pháp lý như hồ sơ giấy | Cần tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép, không tự chế chữ ký |
| P0-6 | Hóa đơn điện tử và thanh toán: kết nối nhà cung cấp hóa đơn điện tử, thanh toán chuyển khoản hoặc mã QR, đối soát cuối ngày | Viện phí là dòng tiền thật, sai lệch là sự cố tài chính | Tích hợp đối tác được cấp phép; không tự phát hành hóa đơn ngoài quy định thuế |
| P0-7 | Sao lưu, phục hồi và giám sát vận hành: lịch sao lưu tự động, diễn tập phục hồi, cảnh báo khi dịch vụ hoặc kết nối lỗi, nhật ký kiểm toán truy cập và sửa dữ liệu | Bệnh viện vận hành liên tục, mất dữ liệu hồ sơ là rủi ro pháp lý | Phải diễn tập phục hồi thật, không chỉ có nút sao lưu |
| P0-8 | Bảo mật vận hành thật: tài khoản quản trị của bệnh viện, chính sách mật khẩu, khóa tài khoản, phân quyền theo vai trò thật, rà soát quyền định kỳ, bí mật cấu hình qua kho bí mật | Dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm | Tài khoản trình diễn phải bị vô hiệu hóa hoặc đổi mật khẩu khi bàn giao, theo quyết định của bệnh viện |
| P0-9 | Tài liệu và đào tạo: hướng dẫn theo vai trò, tài liệu quản trị hệ thống, kịch bản đào tạo, bài kiểm tra sau đào tạo, quy trình hỗ trợ và cam kết mức dịch vụ | Nhân viên bệnh viện thay ca liên tục, không thể phụ thuộc người bán ngồi cạnh | Trợ giúp trong ứng dụng theo vai trò thuộc nhóm này, không phải trang trí |
| P0-10 | Kiểm thử chấp nhận của người dùng (UAT) với nhân viên thật trên dữ liệu thật của bệnh viện, biên bản nghiệm thu theo từng luồng | Chỉ bệnh viện mới xác nhận được quy trình có đúng thực tế của họ hay không | Không thay UAT bằng pilot nội bộ; pilot nội bộ chỉ chứng minh phần mềm chạy |

### 4.2. Nhóm P1 — cần để cạnh tranh khi bệnh viện so sánh nhà cung cấp

| Mã | Tính năng | Giá trị cạnh tranh |
| --- | --- | --- |
| P1-1 | Đăng ký khám trực tuyến, ki-ốt lấy số và hàng đợi thông minh có màn hình gọi số | Giảm ùn tắc tiếp nhận, là điểm trình diễn dễ thấy nhất với lãnh đạo bệnh viện |
| P1-2 | Ứng dụng cho người bệnh: lịch hẹn, kết quả, đơn thuốc, hóa đơn, nhắc tái khám | Trải nghiệm người bệnh là tiêu chí so sánh trực tiếp với FPT eHospital và VNPT HIS |
| P1-3 | Tích hợp xét nghiệm, chẩn đoán hình ảnh và lưu trữ ảnh y tế theo chuẩn trao đổi dữ liệu y tế | Không tích hợp cận lâm sàng thì bác sĩ phải nhập tay kết quả, quy trình không khép kín |
| P1-4 | Quản lý dược và vật tư sâu: tồn kho theo lô và hạn dùng, cảnh báo hết hạn, dự trù, kiểm kê, liên thông dữ liệu dược theo quy định | Dược là chi phí lớn và là điểm kiểm soát của bảo hiểm y tế |
| P1-5 | Báo cáo quản trị và bảng điều hành cho lãnh đạo: lượt khám, công suất giường, doanh thu, xuất toán, thời gian chờ, xuất dữ liệu có kiểm soát quyền | Nhà quản lý mua hệ thống để ra quyết định, không chỉ để nhập liệu |
| P1-6 | Đa cơ sở và chuỗi phòng khám: cấu hình riêng từng cơ sở, báo cáo hợp nhất, chuyển tuyến nội bộ | Mở rộng thị trường từ một bệnh viện sang chuỗi cơ sở |
| P1-7 | Giao diện lập trình ứng dụng mở (API) có tài liệu, khóa truy cập và nhật ký, cho đối tác tích hợp | Bệnh viện lớn luôn có hệ thống vệ tinh cần nối vào |
| P1-8 | Thông báo thời gian thực được chứng minh lại và đo được: thông báo trong ứng dụng, tin nhắn hoặc thư điện tử theo sự kiện nghiệp vụ | Chỉ bán khi đã chứng minh trực tiếp; hiện còn là tồn đọng ở mục 3.2 |

### 4.3. Nhóm P2 — mở rộng sau khi đã có khách hàng vận hành thật

| Mã | Tính năng | Điều kiện tiên quyết |
| --- | --- | --- |
| P2-1 | Khám chữa bệnh từ xa và hội chẩn trực tuyến | Quy trình pháp lý và thanh toán cho khám từ xa rõ ràng tại cơ sở |
| P2-2 | Cảnh báo hỗ trợ quyết định: tương tác thuốc, dị ứng, trùng xét nghiệm | Dữ liệu dược chuẩn và hội đồng chuyên môn của bệnh viện phê duyệt nội dung cảnh báo |
| P2-3 | Liên thông hồ sơ sức khỏe điện tử và định danh người bệnh qua nền tảng định danh quốc gia theo quy định | Cơ chế kết nối chính thức và thỏa thuận chia sẻ dữ liệu với cơ quan quản lý |
| P2-4 | Phân tích dữ liệu nâng cao và dự báo nhu cầu giường, thuốc, nhân lực | Dữ liệu vận hành thật đủ dài và đủ sạch; không dự báo trên dữ liệu giả |
| P2-5 | Thanh toán theo nhóm chẩn đoán và phân tích chi phí theo ca bệnh | Danh mục và quy tắc thanh toán chính thức được cơ quan quản lý ban hành áp dụng tại cơ sở |

## 5. Ưu tiên và lộ trình theo giai đoạn

Thứ tự dưới đây là thứ tự phụ thuộc kỹ thuật và pháp lý, không phải cam kết
ngày tháng. Không hứa ngày bàn giao cho khách hàng khi chưa có dữ liệu thật,
chứng thư số thật và lịch UAT của bệnh viện.

### Giai đoạn 0 — Từ trình diễn đến sẵn sàng thí điểm

- Hoàn thành các tồn đọng trình diễn ở mục 3.2 trong phạm vi cổng quản trị:
  tiếng Việt có dấu, giao diện theo hồ sơ thiết kế đã phê duyệt, kịch bản
  trình diễn nói thẳng giới hạn.
- Chuẩn bị bộ hồ sơ bán hàng trung thực: danh sách tính năng đã có bằng
  chứng, danh sách tính năng thuộc P0/P1/P2, điều kiện tiên quyết phía bệnh
  viện và mẫu biên bản UAT.
- Điều kiện thoát giai đoạn: trình diễn trực tiếp đạt theo chốt GO có điều
  kiện và không tuyên bố nào vượt quá bằng chứng.

### Giai đoạn 1 — Thí điểm một cơ sở và vận hành thật đầu tiên

Giai đoạn 1 chỉ triển khai tại một cơ sở thí điểm và chỉ gồm toàn bộ nhóm
P0 (P0-1 đến P0-10); tính năng P1 và P2 không nằm trong phạm vi hợp đồng
giai đoạn 1, không được hứa kèm để chốt bán hàng. Thứ tự sáu bước dưới đây
là thứ tự phụ thuộc: bước sau chỉ bắt đầu khi cổng ra của bước trước có
biên bản hoặc bằng chứng đo được, không chạy song song trên dữ liệu thật
khi chưa chốt phạm vi, quyền truy cập và sao lưu. Đây là lộ trình phụ
thuộc, không phải cam kết ngày tháng; không hứa ngày vận hành thật khi bệnh
viện chưa cung cấp dữ liệu thật, chứng thư số thật, hạ tầng và nhân sự UAT.

**Cổng vào giai đoạn 1 (điều kiện bắt đầu, thiếu một mục là chưa bắt đầu
trên dữ liệu thật):** hợp đồng hoặc văn bản thí điểm ký rõ phạm vi P0, cơ
sở thí điểm, chủ sở hữu nghiệp vụ phía bệnh viện và điều kiện dừng; hồ sơ
bản quyền mã nguồn và thư viện đã kiểm kê theo mục 7; bệnh viện cử nhân sự
nghiệp vụ, quản trị hệ thống và UAT theo vai trò; thỏa thuận xử lý dữ liệu
cá nhân, vị trí lưu trữ và quyền truy cập đã ký; hạ tầng cài đặt, sao lưu
và môi trường kiểm thử tách khỏi vận hành thật đã sẵn sàng. Nếu khách hàng
là cơ sở công lập, hồ sơ kỹ thuật phải trung thực theo Luật Đấu thầu
22/2023/QH15: không khai tính năng P1/P2 như đã có, không khai số pilot
99+1+0 thành nghiệm thu vận hành thật.

| Bước giai đoạn 1 | Tính năng P0 | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 1.1 Khảo sát, chốt phạm vi và kịch bản UAT | P0-10 (chuẩn bị), P0-9 (chuẩn bị) | 100% luồng trong phạm vi có kịch bản UAT ký trước, mỗi kịch bản ghi vai trò, dữ liệu mẫu thật đã ẩn danh khi cần, kết quả mong đợi và mức lỗi; danh sách ngoài phạm vi P1/P2 được ký xác nhận | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT: quy trình và biểu mẫu khảo sát sai mẫu sẽ làm hồ sơ điện tử mất giá trị pháp lý; biện pháp là đối chiếu biểu mẫu với văn bản còn hiệu lực tại thời điểm ký và ghi mã mẫu vào kịch bản UAT | Bệnh viện cấp quy trình hiện tại, biểu mẫu đang dùng và người phê duyệt nghiệp vụ; dừng khi chưa có chủ sở hữu nghiệp vụ hoặc phạm vi còn hứa tính năng ngoài P0 |
| 1.2 Cài đặt, bảo mật nền và sao lưu trước dữ liệu thật | P0-1, P0-7, P0-8 | Cài từ máy trắng theo tài liệu hoàn thành trong một buổi làm việc, không sửa mã nguồn tại chỗ, có nhật ký cài đặt; hành động ngoài quyền bị chặn 100% trong bộ ca thử theo vai trò; nhật ký kiểm toán ghi đủ người, thời gian, đối tượng; diễn tập phục hồi vào máy riêng thành công và ghi lại thời gian phục hồi cùng mức mất dữ liệu tối đa đã thỏa thuận | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, phân quyền rộng hoặc bí mật cấu hình lộ là sự cố dữ liệu; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: thiết kế theo cấp độ phù hợp, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã, đánh giá chính thức khi triển khai thật | Bệnh viện cấp hạ tầng, tài khoản quản trị của bệnh viện và chính sách mật khẩu; tài khoản trình diễn phải bị vô hiệu hóa hoặc đổi mật khẩu khi bàn giao theo quyết định của bệnh viện; dừng nạp dữ liệu thật khi chưa diễn tập phục hồi đạt |
| 1.3 Nhập dữ liệu ban đầu và danh mục chuẩn có hiệu lực | P0-2, P0-3 | 100% dòng lỗi khi nhập có lý do và vị trí dòng; nhập lại cùng tệp không tạo bản ghi trùng; đối chiếu số dòng vào, số dòng lỗi, số dòng trùng khớp báo cáo nhập; 0 mã danh mục không rõ nguồn; mọi thay đổi giá có người phê duyệt và lịch sử; số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành trước ngày vận hành thật | Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: sai danh mục, sai giá hoặc sai hiệu lực dẫn tới xuất toán bảo hiểm y tế; biện pháp là chỉ nạp danh mục từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục, không nạp dữ liệu giả ZZFAKE vào vận hành thật | Bệnh viện cấp tệp tổ chức, khoa/phòng, nhân viên, thuốc, dịch vụ kỹ thuật, hạng mục phí và văn bản nguồn của danh mục; dừng khi nguồn danh mục không rõ hoặc còn dòng ZZFAKE chưa dọn |
| 1.4 Tích hợp bảo hiểm y tế, chữ ký số và hóa đơn điện tử | P0-4, P0-5, P0-6 | Tệp XML bảo hiểm y tế mẫu qua kiểm tra cấu trúc bằng công cụ của cơ quan bảo hiểm xã hội và ký số tổ chức kiểm tra được, lỗi giám định tra cứu được tới từng hồ sơ; hồ sơ đã ký kiểm tra được chữ ký, truy xuất được sau phục hồi sao lưu và không sửa được sau ký mà không để lại dấu vết; số hóa đơn, số tiền và trạng thái đối soát cuối ngày khớp 100% với báo cáo viện phí mẫu trên môi trường của nhà cung cấp hóa đơn | Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML: sai định dạng hoặc thiếu ký số tổ chức thì dữ liệu chi phí không được quỹ bảo hiểm y tế thanh toán; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT: chữ ký không đúng quy định làm hồ sơ bệnh án điện tử mất giá trị pháp lý, chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép; hóa đơn điện tử phải qua nhà cung cấp được cấp phép và rà soát quy định thuế tại thời điểm triển khai, không tự phát hành ngoài quy định | Bệnh viện cấp chứng thư số thật của tổ chức và của người ký, tài khoản kết nối bảo hiểm y tế và hóa đơn điện tử; bản trình diễn chỉ dùng chứng thư giả đánh dấu rõ; dừng hứa thanh toán bảo hiểm y tế thật khi chưa có chứng thư số thật hoặc tệp XML mẫu chưa qua kiểm tra |
| 1.5 Tài liệu, đào tạo và hỗ trợ vận hành | P0-9, P0-7 (giám sát) | Mỗi vai trò có hướng dẫn riêng và đạt bài kiểm tra thực hành sau đào tạo, kết quả lưu vào hồ sơ nghiệm thu; nhân viên bệnh viện tự hoàn thành các luồng chính không cần người bán thao tác hộ; yêu cầu hỗ trợ được ghi nhận với thời gian phản hồi và thời gian xử lý để đối chiếu cam kết mức dịch vụ đã ký theo tháng | Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ: đào tạo và tài liệu quản trị phải gồm chính sách lưu trữ theo loại hồ sơ, không xóa hoặc mất hồ sơ trước hạn; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: đào tạo phải gồm quyền tối thiểu, đúng mục đích và cách xử lý khi nghi lộ dữ liệu | Bệnh viện cử đủ nhân sự theo vai trò và ca trực để đào tạo, xác nhận lịch đào tạo; dừng vận hành thật khi vai trò trọng yếu chưa có người đạt bài kiểm tra thực hành |
| 1.6 UAT, vận hành song song và cổng vận hành thật | P0-10, P0-1 (quay lui), P0-7 | Kịch bản UAT ký trước chạy với nhân viên thật trên dữ liệu thật của bệnh viện: không còn lỗi mức chặn, lỗi còn lại có kế hoạch xử lý được hai bên ký; vận hành song song có kiểm soát trong thời gian hai bên thỏa thuận với đối soát số liệu hằng ngày và chênh lệch được ghi lý do 100%; trước ngày vận hành thật, số dòng ZZFAKE bằng 0, diễn tập phục hồi đạt, tài khoản trình diễn đã xử lý theo quyết định của bệnh viện | Toàn bộ căn cứ ở mục 7 phải rà soát lại văn bản còn hiệu lực tại thời điểm ký nghiệm thu; rủi ro lớn nhất là nghiệm thu miệng trên dữ liệu giả hoặc tuyên bố pilot nội bộ 99+1+0 thay cho UAT thật, vì pilot chỉ chứng minh phần mềm chạy trong cấu hình trình diễn một cổng, vòng 11 còn PASS* và degrade nội trú không phải dữ liệu thật | Bệnh viện ký biên bản UAT và nghiệm thu vận hành thật, xác nhận điều kiện quay lui khi lỗi mức chặn xuất hiện; dừng vận hành thật và quay lui theo kế hoạch khi còn lỗi mức chặn, còn ZZFAKE, hoặc đối soát song song chênh lệch chưa rõ nguyên nhân |

- Vận hành song song có kiểm soát với quy trình hiện tại của bệnh viện trong
  thời gian hai bên thỏa thuận, đối soát số liệu hằng ngày; chênh lệch chưa
  rõ nguyên nhân là điều kiện dừng mở rộng phạm vi, không ghi đè số liệu để
  khớp báo cáo.
- Điều kiện thoát giai đoạn: biên bản UAT đạt, dữ liệu giả ZZFAKE bằng 0,
  diễn tập phục hồi đạt, và bệnh viện ký nghiệm thu vận hành thật. Thiếu
  một trong bốn điều kiện này thì giai đoạn 1 chưa thoát, dù pilot trình
  diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 2 — Cạnh tranh và mở rộng

Giai đoạn 2 chỉ bắt đầu sau khi giai đoạn 1 thoát thật tại cơ sở thí điểm
đầu tiên và chỉ gồm toàn bộ nhóm P1 (P1-1 đến P1-8); tính năng P2 không nằm
trong phạm vi hợp đồng giai đoạn 2, không được hứa kèm để chốt bán hàng.
Thứ tự sáu bước dưới đây là thứ tự phụ thuộc và giá trị cạnh tranh so với
VNPT HIS, Viettel HIS và FPT eHospital: kênh người bệnh và hàng đợi trước
vì là điểm bệnh viện so sánh trực tiếp, cận lâm sàng và dược tiếp theo vì
khép kín quy trình, báo cáo quản trị và thông báo thời gian thực sau khi đã
có dữ liệu vận hành thật, đa cơ sở và giao diện lập trình ứng dụng mở cuối
cùng để nhân bản. Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng;
không hứa ngày mở tính năng P1 khi cơ sở thí điểm chưa vận hành thật, chưa
cấp dữ liệu thật và nhân sự nghiệm thu, hoặc đối tác tích hợp chưa sẵn sàng.

**Đồng bộ pilot cho giai đoạn 2:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md` và residual `docs/pilot-residual-production-dot3111.md`.
Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng
vào giai đoạn 2, không thay biên bản UAT giai đoạn 1, không chứng minh dữ
liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một
cổng, và không chứng minh thông báo thời gian thực đã đạt trực tiếp trên
bản hiện hành. Ba residual dot-3111 phải nói thẳng trong mọi hồ sơ giai
đoạn 2: vòng 11 còn PASS*, đường nội trú còn degrade có kiểm soát, thông
báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía
backend. Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa
tuyên bố tương ứng ở bước 2.5 và 2.6.

**Cổng vào giai đoạn 2 (điều kiện bắt đầu, thiếu một mục là chưa bắt đầu
trên dữ liệu thật):** đủ bốn điều kiện thoát giai đoạn 1 (biên bản UAT đạt,
số dòng ZZFAKE bằng 0, diễn tập phục hồi đạt, bệnh viện ký nghiệm thu vận
hành thật); hợp đồng hoặc phụ lục giai đoạn 2 ký rõ phạm vi P1, thứ tự ưu
tiên theo nhu cầu thật của cơ sở thí điểm và điều kiện dừng từng bước; chủ
sở hữu nghiệp vụ phía bệnh viện cho từng kênh người bệnh, cận lâm sàng,
dược và báo cáo; thỏa thuận xử lý dữ liệu cá nhân mở rộng cho kênh người
bệnh và đối tác tích hợp đã ký; môi trường kiểm thử tách khỏi vận hành thật
có dữ liệu kiểm thử ẩn danh hoặc dữ liệu giả đánh dấu ZZFAKE tách biệt. Nếu
khách hàng là cơ sở công lập, hồ sơ kỹ thuật giai đoạn 2 phải trung thực
theo Luật Đấu thầu 22/2023/QH15: không khai tính năng P2 như đã có, không
khai số pilot 99+1+0 thành nghiệm thu vận hành thật, không khai tính năng
P1 chưa nghiệm thu tại cơ sở thí điểm thành tính năng đã vận hành.

| Bước giai đoạn 2 | Tính năng P1 và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 2.1 Đăng ký khám trực tuyến, ki-ốt và hàng đợi thông minh | P1-1; mẫu FPT eHospital đăng ký qua ứng dụng hoặc ki-ốt và hàng đợi thông minh, Viettel HIS tự đăng ký khám và tra cứu tại ki-ốt, VNPT HIS tiếp nhận đến xuất viện | 100% ca đăng ký trực tuyến, ki-ốt và tại quầy dùng chung một hàng đợi và một số thứ tự, không trùng số trong bộ ca thử tải đã thỏa thuận; thời gian chờ đo được theo khoa và theo kênh, ghi trước và sau khi mở kênh; ca hủy, đổi lịch và không đến khám có trạng thái và nhật ký; màn hình gọi số không hiện thông tin sức khỏe nhạy cảm ngoài số thứ tự và phòng khám | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT: đăng ký trực tuyến không được làm sai biểu mẫu và hồ sơ khám; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, ki-ốt và màn hình gọi số phải che thông tin tối thiểu; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: kiểm tra quyền lợi bảo hiểm y tế sai tại khâu đăng ký dẫn tới xuất toán | Bệnh viện cấp quy trình tiếp nhận, lịch khám theo khoa, quy tắc ưu tiên cấp cứu và người phê duyệt nghiệp vụ tiếp nhận; dừng mở kênh trực tuyến khi hàng đợi trực tuyến và tại quầy còn tách rời hoặc số thứ tự còn trùng |
| 2.2 Ứng dụng cho người bệnh | P1-2; mẫu FPT eHospital ứng dụng người bệnh xem hồ sơ và thanh toán trực tuyến, VNPT HIS thanh toán viện phí trực tuyến | Người bệnh chỉ xem được hồ sơ của chính mình trong 100% ca thử phân quyền, gồm ca thử truy cập hồ sơ người khác phải bị chặn và ghi nhật ký; lịch hẹn, kết quả, đơn thuốc và hóa đơn khớp nguồn vận hành thật tại thời điểm hiển thị; nhắc tái khám gửi đúng người, đúng lịch trong bộ ca thử và có cách tắt nhắc; thanh toán trực tuyến đối soát khớp 100% với báo cáo viện phí mẫu như tiêu chí P0-6 | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: lộ kết quả hoặc đơn thuốc cho người khác là sự cố dữ liệu cá nhân nhạy cảm, phải có xác thực người bệnh, quyền tối thiểu và nhật ký truy cập; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT: bản hiển thị cho người bệnh không thay hồ sơ bệnh án điện tử đã ký; hóa đơn điện tử phải qua nhà cung cấp được cấp phép và rà soát quy định thuế tại thời điểm triển khai | Bệnh viện cấp quy định xác thực người bệnh, nội dung được hiển thị và kênh hỗ trợ người bệnh; dừng mở ứng dụng khi còn ca thử xem được hồ sơ người khác hoặc đối soát thanh toán chưa khớp |
| 2.3 Tích hợp xét nghiệm, chẩn đoán hình ảnh và lưu trữ ảnh y tế | P1-3; mẫu VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh, Viettel HIS và FPT eHospital khép kín cận lâm sàng vào hồ sơ điện tử | 100% chỉ định cận lâm sàng trong bộ ca thử có mã truy vết từ chỉ định đến kết quả, kết quả trả về đúng người bệnh và đúng lần khám; kết quả bất thường có cảnh báo và xác nhận đã xem; ảnh y tế mở được từ đúng ngữ cảnh hồ sơ và truy xuất được sau phục hồi sao lưu; lỗi kết nối đối tác hiện trạng thái chờ rõ ràng, không mất chỉ định và không ghi kết quả trùng khi gửi lại | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69, Thông tư 13/2025/TT-BYT và Thông tư 32/2023/TT-BYT: kết quả cận lâm sàng là một phần hồ sơ bệnh án điện tử, sai người bệnh hoặc sai biểu mẫu làm hồ sơ mất giá trị pháp lý; Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ: ảnh và kết quả phải lưu theo loại hồ sơ, không xóa trước hạn; chuẩn trao đổi dữ liệu y tế áp dụng theo thỏa thuận tích hợp và văn bản còn hiệu lực tại thời điểm ký, không tự chế định dạng riêng gây khóa nhà cung cấp | Bệnh viện và đối tác cận lâm sàng cấp đặc tả kết nối, môi trường kiểm thử và dữ liệu kiểm thử ẩn danh; dừng nghiệm thu khi còn kết quả trả sai người bệnh, mất chỉ định khi mất kết nối hoặc ảnh không truy xuất được sau phục hồi |
| 2.4 Quản lý dược và vật tư sâu | P1-4; mẫu Viettel HIS quản lý dược, vật tư và bảo hiểm y tế chặt, VNPT HIS quản lý dược và vật tư trong quy trình tiếp nhận đến xuất viện | Tồn kho theo lô và hạn dùng đối chiếu khớp 100% với kiểm kê mẫu; cảnh báo hết hạn, sắp hết và tồn âm bị chặn hoặc ghi lý do phê duyệt trong 100% ca thử; dự trù, cấp phát và hoàn trả có người phê duyệt và lịch sử; liên thông dữ liệu dược xuất đúng định dạng quy định hiện hành trên dữ liệu mẫu và lỗi liên thông tra cứu được tới từng dòng | Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP cùng Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML: sai mã thuốc, sai lô hoặc sai giá dẫn tới xuất toán bảo hiểm y tế; quy định quản lý dược và liên thông dữ liệu dược phải rà soát văn bản còn hiệu lực tại thời điểm triển khai, chỉ nạp danh mục thuốc từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục | Bệnh viện cấp danh mục thuốc và vật tư thật, tồn đầu kỳ theo lô và hạn dùng, quy trình kiểm kê và người phê duyệt dược; dừng mở quản lý dược sâu khi tồn đầu kỳ chưa đối chiếu khớp hoặc nguồn danh mục thuốc không rõ |
| 2.5 Báo cáo quản trị, bảng điều hành và thông báo thời gian thực | P1-5, P1-8; mẫu VNPT HIS báo cáo thống kê cho nhà quản lý, FPT eHospital quản lý cho nhà quản lý gồm bảo hiểm xã hội và bảo hiểm y tế | Lượt khám, công suất giường, doanh thu, xuất toán và thời gian chờ đối chiếu khớp 100% với báo cáo nguồn trong kỳ mẫu đã ký; xuất dữ liệu báo cáo có kiểm soát quyền và nhật ký người xuất, thời gian, phạm vi; thông báo thời gian thực chỉ đạt khi hub có xác thực phía backend, ca thử danh tính giả bị từ chối, và tin đánh dấu ZZFAKE đẩy tới trình duyệt tài khoản trình diễn mà không cần tải lại trang, có đếm dòng và dọn sạch theo residual dot-3111; chưa đủ hai bằng chứng đó thì P1-8 ghi chưa đạt, không hứa tin đẩy tức thì | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: báo cáo quản trị phải ẩn danh hoặc tổng hợp khi không cần định danh, xuất dữ liệu sai quyền là lộ dữ liệu cá nhân nhạy cảm; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: hub thông báo không xác thực cho phép tự khai người dùng và tổ chức, phải đóng phía backend trước vận hành thật, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã | Bệnh viện cấp định nghĩa chỉ số, kỳ báo cáo mẫu và người xác nhận số liệu nguồn; dừng hứa thông báo thời gian thực khi hub chưa có xác thực hoặc chưa chứng minh trực tiếp trên bản hiện hành, dừng mở báo cáo khi số liệu bảng điều hành chưa đối chiếu khớp nguồn |
| 2.6 Đa cơ sở, giao diện lập trình ứng dụng mở và nhân bản cơ sở thứ hai | P1-6, P1-7; mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital cấu hình và giám sát kênh người bệnh cho nhà quản lý | Cơ sở thứ hai triển khai bằng gói cài đặt và tài liệu chuẩn trong một buổi làm việc cho phần cài đặt, không sửa mã riêng cho từng khách hàng; cấu hình riêng từng cơ sở không rò sang cơ sở khác trong 100% ca thử phân tách dữ liệu; báo cáo hợp nhất đối chiếu khớp tổng từng cơ sở trong kỳ mẫu; giao diện lập trình ứng dụng mở có tài liệu, khóa truy cập theo đối tác, giới hạn quyền, nhật ký gọi và ca thử khóa sai bị chặn 100% | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đa cơ sở và giao diện lập trình ứng dụng mở là điểm rò dữ liệu giữa các cơ sở và đối tác, phải phân tách dữ liệu, quyền tối thiểu và thỏa thuận xử lý dữ liệu từng đối tác; Luật Đấu thầu 22/2023/QH15 khi cơ sở thứ hai là cơ sở công lập: không khai tính năng chưa nghiệm thu tại cơ sở đầu tiên như đã vận hành; bản quyền mã nguồn và thư viện phải kiểm kê lại trước khi nhân bản thương mại | Bệnh viện hoặc chuỗi cơ sở cấp mô hình tổ chức từng cơ sở, quy tắc chuyển tuyến nội bộ và danh sách đối tác tích hợp; dừng nhân bản khi còn sửa mã riêng cho cơ sở thứ hai, còn rò cấu hình hoặc dữ liệu giữa các cơ sở, hoặc khóa giao diện lập trình ứng dụng chưa thu hồi được |

- Mỗi tính năng P1 phải có bệnh viện dùng thật làm bằng chứng nghiệm thu
  tại cơ sở thí điểm trước khi chào cho cơ sở thứ hai; không xây theo suy
  đoán và không trình diễn tính năng P1 bằng dữ liệu giả như dữ liệu thật.
- Điều kiện thoát giai đoạn: cơ sở thứ hai triển khai bằng gói cài đặt và
  tài liệu chuẩn, không cần sửa mã riêng cho từng khách hàng; toàn bộ
  P1-1 đến P1-8 đã nghiệm thu tại ít nhất một cơ sở vận hành thật hoặc ghi
  rõ mục chưa đạt kèm lý do được hai bên ký; residual dot-3111 liên quan
  tới tuyên bố giai đoạn 2 đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố
  tương ứng vẫn bị khóa. Thiếu một điều kiện này thì giai đoạn 2 chưa
  thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 3 — Sản phẩm trưởng thành

Giai đoạn 3 chỉ bắt đầu sau khi giai đoạn 2 thoát thật, tức cơ sở thứ hai
đã triển khai bằng gói cài đặt và tài liệu chuẩn mà không sửa mã riêng cho
từng khách hàng, và chỉ gồm toàn bộ nhóm P2 (P2-1 đến P2-5); tính năng nào
chưa có căn cứ pháp lý hoặc dữ liệu vận hành thật thì giữ ở mức nghiên cứu,
không nằm trong phạm vi hợp đồng giai đoạn 3 và không được hứa kèm để chốt
bán hàng. Thứ tự năm bước dưới đây là thứ tự phụ thuộc pháp lý và dữ liệu:
khám chữa bệnh từ xa và cảnh báo hỗ trợ quyết định trước vì cần chủ sở hữu
chuyên môn tại bệnh viện phê duyệt nội dung, liên thông hồ sơ sức khỏe điện
tử tiếp theo vì cần cơ chế kết nối chính thức, phân tích nâng cao và thanh
toán theo nhóm chẩn đoán cuối cùng vì chỉ có ý nghĩa trên dữ liệu vận hành
thật đủ dài và đủ sạch. Đây là lộ trình phụ thuộc, không phải cam kết ngày
tháng; không hứa ngày mở tính năng P2 khi chưa có căn cứ pháp lý còn hiệu
lực, dữ liệu thật và nhân sự nghiệm thu của bệnh viện.

**Đồng bộ pilot cho giai đoạn 3:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3117.md`
và chốt `docs/demo-gonogo-screenshots-dot3118.md`. Kết luận hiện hành vẫn là
GO có điều kiện để trình diễn trực tiếp, không phải GO vận hành thật tại
bệnh viện. Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị,
không phải cổng vào giai đoạn 3, không thay biên bản UAT giai đoạn 1, không
thay nghiệm thu P1 giai đoạn 2, không chứng minh dữ liệu nội trú thật khi
dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, và không chứng
minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành. Bốn
residual dot-3117 phải nói thẳng trong mọi hồ sơ giai đoạn 3: vòng 11 còn
PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn
degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và
hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc
chờ tên bệnh viện thật. Chưa đóng residual nào bằng bằng chứng trực tiếp
thì không mở khóa tuyên bố tương ứng ở bất kỳ bước giai đoạn 3 nào, và
không dùng dữ liệu giả ZZFAKE làm dữ liệu huấn luyện, dự báo hay nghiệm thu
tính năng P2.

**Cổng vào giai đoạn 3 (điều kiện bắt đầu, thiếu một mục là chưa bắt đầu
trên dữ liệu thật):** đủ điều kiện thoát giai đoạn 2 ở trên; hợp đồng hoặc
phụ lục giai đoạn 3 ký rõ phạm vi P2, thứ tự ưu tiên theo nhu cầu thật của
cơ sở đang vận hành và điều kiện dừng từng bước; chủ sở hữu nghiệp vụ và
chủ sở hữu chuyên môn phía bệnh viện cho từng bước 3.1 đến 3.5, gồm hội
đồng chuyên môn phê duyệt nội dung cảnh báo ở bước 3.2; thỏa thuận xử lý dữ
liệu cá nhân mở rộng cho khám từ xa, liên thông hồ sơ và phân tích dữ liệu
đã ký; dữ liệu vận hành thật đủ dài và đủ sạch theo ngưỡng hai bên ký
trước, số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành; môi trường kiểm
thử tách khỏi vận hành thật có dữ liệu kiểm thử ẩn danh hoặc dữ liệu giả
đánh dấu ZZFAKE tách biệt. Nếu khách hàng là cơ sở công lập, hồ sơ kỹ
thuật giai đoạn 3 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không
khai tính năng P2 chưa nghiệm thu như đã vận hành, không khai số pilot
99+1+0 thành nghiệm thu vận hành thật, không khai kết quả phân tích trên
dữ liệu trình diễn thành kết quả tại bệnh viện khách hàng.

| Bước giai đoạn 3 | Tính năng P2 và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 3.1 Khám chữa bệnh từ xa và hội chẩn trực tuyến | P2-1; mẫu FPT eHospital kênh người bệnh trực tuyến và Epic không gian làm việc theo vai trò kèm danh sách công việc cá nhân cho bác sĩ hội chẩn | 100% ca khám từ xa và hội chẩn trong bộ ca thử có xác thực người bệnh và người hành nghề, đồng ý của người bệnh ghi vào hồ sơ, kết luận hội chẩn ký và truy xuất được từ đúng ngữ cảnh hồ sơ; ca mất kết nối giữa chừng có trạng thái chờ rõ ràng, không mất nội dung đã ghi và không tạo hồ sơ trùng khi nối lại; thời gian chờ hội chẩn đo được theo chuyên khoa, ghi trước và sau khi mở kênh | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT: khám từ xa không được làm sai biểu mẫu và hồ sơ khám, chỉ mở phạm vi chuyên môn mà quy định còn hiệu lực và giấy phép của cơ sở cho phép; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: hình ảnh, âm thanh và nội dung hội chẩn là dữ liệu cá nhân nhạy cảm, phải có đồng ý, quyền tối thiểu và nhật ký truy cập; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT: kết luận hội chẩn điện tử phải ký đúng quy định mới có giá trị pháp lý | Bệnh viện cấp quy trình khám từ xa, danh sách chuyên khoa được phép, quy tắc chuyển khám trực tiếp khi vượt phạm vi và người phê duyệt chuyên môn; dừng mở kênh khi chưa rõ căn cứ pháp lý cho chuyên khoa đó, còn ca thử xem được hồ sơ người khác, hoặc kết luận hội chẩn chưa ký được đúng quy định |
| 3.2 Cảnh báo hỗ trợ quyết định lâm sàng | P2-2; mẫu Epic cảnh báo có màu kèm chữ và bảng tóm tắt đối tượng, Viettel HIS quản lý chặt dữ liệu người bệnh, dược và bảo hiểm y tế | Tương tác thuốc, dị ứng và trùng xét nghiệm trong bộ ca thử do hội đồng chuyên môn ký trước đều cảnh báo đúng người bệnh, đúng thuốc và đúng lần khám; cảnh báo bị bỏ qua phải ghi lý do và người bỏ qua trong 100% ca thử; tỷ lệ cảnh báo sai và cảnh báo bị bỏ qua đo được theo tháng trên dữ liệu vận hành thật và báo cáo cho hội đồng chuyên môn; tắt hoặc sửa nội dung cảnh báo chỉ người có quyền mới làm được và có lịch sử thay đổi | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69: cảnh báo hỗ trợ quyết định không thay trách nhiệm chuyên môn của người hành nghề, nội dung cảnh báo phải do hội đồng chuyên môn của bệnh viện phê duyệt; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP cùng Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML: sai mã thuốc trong dữ liệu cảnh báo dẫn tới sai thanh toán và xuất toán; chỉ nạp dữ liệu dược chuẩn từ nguồn chính thức do bệnh viện hoặc cơ quan quản lý cung cấp, không tự chế danh mục tương tác thuốc | Bệnh viện cấp dữ liệu dược chuẩn, danh mục dị ứng và tương tác được phê duyệt, hội đồng chuyên môn và quy tắc xử lý khi cảnh báo sai; dừng mở cảnh báo khi nguồn dữ liệu dược chưa rõ, hội đồng chuyên môn chưa phê duyệt nội dung, hoặc tỷ lệ cảnh báo sai vượt ngưỡng hai bên đã ký mà chưa có kế hoạch hiệu chỉnh |
| 3.3 Liên thông hồ sơ sức khỏe điện tử và định danh người bệnh | P2-3; mẫu VNPT HIS kết nối theo quy định của cơ quan quản lý khám chữa bệnh và FPT eHospital quản lý cho nhà quản lý gồm bảo hiểm xã hội và bảo hiểm y tế | 100% bản ghi liên thông trong bộ ca thử truy vết được từ hồ sơ nguồn đến kết quả tiếp nhận của nền tảng đích, lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo bản ghi trùng; định danh người bệnh khớp đúng một hồ sơ trong bộ ca thử, ca trùng hoặc thiếu định danh vào hàng đợi xử lý thủ công có nhật ký, không tự gộp hồ sơ; thu hồi đồng ý chia sẻ dữ liệu có hiệu lực trong thời gian hai bên thỏa thuận và kiểm chứng được | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: liên thông hồ sơ sức khỏe là chia sẻ dữ liệu cá nhân nhạy cảm, phải đúng mục đích, có căn cứ đồng ý hoặc căn cứ pháp lý rõ ràng và thỏa thuận chia sẻ dữ liệu với cơ quan quản lý; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: kết nối liên thông phải đạt cấp độ phù hợp, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã, đánh giá chính thức khi triển khai thật; Thông tư 33/2025/TT-BYT về thời hạn lưu trữ hồ sơ: bản ghi đã liên thông vẫn phải lưu và truy xuất theo loại hồ sơ, không xóa trước hạn | Bệnh viện và cơ quan quản lý cấp cơ chế kết nối chính thức, đặc tả liên thông, môi trường kiểm thử và thỏa thuận chia sẻ dữ liệu; dừng liên thông khi chưa có cơ chế kết nối chính thức, còn ca thử tự gộp sai hồ sơ người bệnh, hoặc lỗi liên thông không tra cứu được tới từng bản ghi |
| 3.4 Phân tích dữ liệu nâng cao và dự báo nhu cầu | P2-4; mẫu Epic bảng tóm tắt đối tượng cho nhà quản lý và VNPT HIS báo cáo thống kê, mở rộng từ báo cáo quản trị P1-5 đã nghiệm thu ở giai đoạn 2 | Dự báo nhu cầu giường, thuốc và nhân lực chỉ chạy trên dữ liệu vận hành thật của cơ sở, kỳ dữ liệu và độ sạch dữ liệu ghi rõ trong mọi báo cáo dự báo; sai số dự báo đo được so với số thực tế theo kỳ đã ký và công bố kèm dự báo, không trình bày dự báo như số chắc chắn; dữ liệu phân tích ẩn danh hoặc tổng hợp khi không cần định danh, xuất dữ liệu có kiểm soát quyền và nhật ký như tiêu chí báo cáo giai đoạn 2; số dòng ZZFAKE trong dữ liệu phân tích bằng 0 | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: phân tích trên dữ liệu sức khỏe phải đúng mục đích đã thỏa thuận, ẩn danh khi có thể, không dùng dữ liệu người bệnh cho mục đích thương mại ngoài thỏa thuận; dự báo sai dùng để cắt giảm giường, thuốc hoặc nhân lực là rủi ro an toàn người bệnh, vì vậy dự báo chỉ hỗ trợ quyết định của nhà quản lý, không tự động thay đổi định mức hay lịch trực; không dự báo trên dữ liệu giả ZZFAKE và không trình bày kết quả phân tích dữ liệu trình diễn như kết quả tại bệnh viện khách hàng | Bệnh viện cấp dữ liệu vận hành thật đủ dài và đủ sạch theo ngưỡng đã ký, định nghĩa chỉ số dự báo và người xác nhận số thực tế để đo sai số; dừng mở dự báo khi dữ liệu thật chưa đủ kỳ hoặc chưa đủ sạch, còn dòng ZZFAKE trong dữ liệu phân tích, hoặc sai số dự báo chưa đo được so với số thực tế |
| 3.5 Thanh toán theo nhóm chẩn đoán và phân tích chi phí theo ca bệnh | P2-5; mẫu Viettel HIS quản lý chặt bảo hiểm y tế, viện phí và danh mục, VNPT HIS quy trình theo quy định của cơ quan quản lý khám chữa bệnh | Phân nhóm chẩn đoán và chi phí theo ca bệnh đối chiếu khớp 100% với hồ sơ mẫu do bệnh viện ký xác nhận, ca không phân nhóm được có lý do và hàng đợi rà soát; báo cáo chi phí theo ca bệnh truy vết được tới từng hạng mục phí và mã chẩn đoán nguồn; thay đổi danh mục, giá hoặc quy tắc phân nhóm có hiệu lực theo thời gian, người phê duyệt và lịch sử, áp dụng lại cho kỳ cũ cho kết quả nhất quán trong bộ ca thử | Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP cùng Quyết định 130/QĐ-BYT và các văn bản sửa đổi về định dạng XML: thanh toán theo nhóm chẩn đoán chỉ áp dụng khi danh mục và quy tắc thanh toán chính thức được cơ quan quản lý ban hành áp dụng tại cơ sở, sai mã chẩn đoán hoặc sai quy tắc dẫn tới xuất toán; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT: mã chẩn đoán nguồn phải lấy từ hồ sơ khám chữa bệnh đúng biểu mẫu, không suy diễn mã để tối ưu thanh toán; rà soát văn bản còn hiệu lực tại thời điểm ký, không tự chế quy tắc phân nhóm | Bệnh viện cấp danh mục và quy tắc thanh toán chính thức đang áp dụng tại cơ sở, hồ sơ mẫu đã ký xác nhận và người phê duyệt tài chính, bảo hiểm y tế; dừng mở thanh toán theo nhóm chẩn đoán khi chưa có quy tắc chính thức áp dụng tại cơ sở, còn ca mẫu phân nhóm sai chưa rõ nguyên nhân, hoặc chi phí theo ca bệnh không truy vết được tới hạng mục nguồn |

- Mỗi tính năng P2 phải có bệnh viện dùng thật làm bằng chứng nghiệm thu
  tại cơ sở đang vận hành trước khi chào cho cơ sở tiếp theo; không xây theo
  suy đoán, không trình diễn tính năng P2 bằng dữ liệu giả như dữ liệu thật
  và không dùng kết quả nghiên cứu nội bộ thay nghiệm thu tại bệnh viện.
- Điều kiện thoát giai đoạn: mỗi tính năng P2-1 đến P2-5 có căn cứ pháp lý
  còn hiệu lực, chủ sở hữu nghiệp vụ và chuyên môn tại bệnh viện, tiêu chí
  đo được ở mục 6 và biên bản nghiệm thu tại ít nhất một cơ sở vận hành
  thật, hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; residual
  dot-3117 liên quan tới tuyên bố giai đoạn 3 đã đóng bằng bằng chứng trực
  tiếp hoặc tuyên bố tương ứng vẫn bị khóa. Thiếu một điều kiện này thì
  giai đoạn 3 chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát
  ghi 461/461 mục.

### Giai đoạn 4 — Thương mại hóa và vận hành bền vững

Giai đoạn 4 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 4
là lớp thương mại và vận hành bao quanh ba nhóm đó để sản phẩm bán được,
triển khai lặp lại được và giữ được khách hàng sau nghiệm thu: hồ sơ chào
hàng trung thực, đóng gói theo mô hình cơ sở, triển khai chuẩn, hỗ trợ và
cam kết mức dịch vụ đo được, quản trị thay đổi và đào tạo liên tục, mở rộng
có kiểm soát kèm điều kiện chấm dứt và bàn giao dữ liệu. Thứ tự sáu bước
dưới đây là thứ tự phụ thuộc thương mại: chưa rõ hồ sơ bản quyền và phạm vi
chào hàng thì chưa đóng gói, chưa đóng gói thì chưa báo cấu trúc chi phí,
chưa có triển khai chuẩn và hỗ trợ đo được thì chưa mở rộng sang cơ sở
tiếp theo. Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng; không
hứa ngày ký hợp đồng, ngày vận hành thật hay ngày mở rộng khi bệnh viện
chưa cung cấp dữ liệu thật, chứng thư số thật, hạ tầng và nhân sự nghiệm
thu, và không dùng giai đoạn 4 để hứa kèm tính năng P1 hoặc P2 trong phạm
vi hợp đồng P0.

**Đồng bộ pilot cho giai đoạn 4:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3123.md`,
chốt `docs/demo-gonogo-screenshots-dot3124.md` và preflight ZZFAKE
`docs/zzfake-verify-readonly-dot3125.md`. Kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng, đồng thời NO-GO bốn tuyên bố:
pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc dịch vụ thanh
toán hoặc danh mục nhà cung cấp như dữ liệu thật, và hứa thông báo đẩy thời
gian thực đã chứng minh trực tiếp. Số pilot 99+1+0 là bằng chứng trình diễn
của cổng quản trị, không phải cổng vào giai đoạn 4, không thay biên bản UAT
giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không
chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập
trung một cổng, và không chứng minh thông báo thời gian thực đã đạt trực
tiếp trên bản hiện hành. Bốn residual dot-3123 phải nói thẳng trong mọi hồ
sơ chào hàng giai đoạn 4: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà
cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian
thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên
tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Preflight ZZFAKE
dot-3125 chỉ là lớp an toàn cho bước dọn dữ liệu mẫu trước vận hành thật,
chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở
dữ liệu vận hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì
không mở khóa tuyên bố tương ứng trong hồ sơ chào hàng, gói sản phẩm hay
cam kết mức dịch vụ ở bất kỳ bước giai đoạn 4 nào.

**Cổng vào giai đoạn 4 (điều kiện bắt đầu, thiếu một mục là chưa chào hàng
vận hành thật):** pháp nhân ký hợp đồng và người chịu trách nhiệm thương
mại được xác định; hồ sơ bản quyền mã nguồn, thư viện và tài nguyên giao
diện đã kiểm kê theo mục 7; bảng phạm vi P0, P1, P2 kèm trạng thái bằng
chứng từng tính năng đã rà soát theo mục 3 và mục 4; bốn residual dot-3123
và bốn tuyên bố NO-GO dot-3124 được ghi nguyên văn vào hồ sơ chào hàng;
mẫu hợp đồng có điều khoản dữ liệu cá nhân, bảo mật, sao lưu, nghiệm thu,
cam kết mức dịch vụ, chấm dứt và bàn giao dữ liệu đã sẵn sàng để bệnh viện
rà soát; đội triển khai và hỗ trợ có người phụ trách từng vai trò. Nếu
khách hàng là cơ sở công lập, hồ sơ kỹ thuật giai đoạn 4 phải trung thực
theo Luật Đấu thầu 22/2023/QH15: không khai tính năng P1 hoặc P2 chưa
nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành nghiệm thu vận
hành thật, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 4 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 4.1 Hồ sơ chào hàng và kiểm kê bản quyền | Toàn bộ P0-1 đến P0-10, P1-1 đến P1-8, P2-1 đến P2-5 ở mức bảng phạm vi và trạng thái bằng chứng; mẫu VNPT HIS giới thiệu sản phẩm rồi khảo sát trước khi thống nhất tính năng, FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao | 100% tính năng trong hồ sơ chào hàng có mã P0, P1 hoặc P2, trạng thái bằng chứng và điều kiện tiên quyết phía bệnh viện; 0 tính năng chưa nghiệm thu bị ghi là đã vận hành; bốn residual dot-3123 và bốn tuyên bố NO-GO dot-3124 xuất hiện nguyên trạng trong hồ sơ; kiểm kê bản quyền ghi đủ mã nguồn gốc, thư viện bên thứ ba và tài nguyên giao diện, thành phần không rõ quyền có kế hoạch gỡ hoặc thay trước khi ký | Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: khai tính năng chưa có, khai số pilot 99+1+0 thành nghiệm thu thật hoặc che residual là hồ sơ kỹ thuật không trung thực; bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không bán thành phần đó; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: hồ sơ chào hàng không đính kèm dữ liệu người bệnh thật hay dữ liệu giả ZZFAKE trình bày như dữ liệu thật | Bệnh viện cấp yêu cầu kỹ thuật, mô hình cơ sở và người rà soát hồ sơ; dừng chào hàng vận hành thật khi còn thành phần không rõ bản quyền, còn tính năng chưa nghiệm thu bị ghi là đã có, hoặc residual bị che khỏi hồ sơ |
| 4.2 Đóng gói sản phẩm và cấu trúc chi phí minh bạch | Gói thí điểm gồm toàn bộ P0-1 đến P0-10, gói mở rộng gồm P1-1 đến P1-8, gói trưởng thành gồm P2-1 đến P2-5; mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital tùy biến quy trình theo từng bệnh viện | Mỗi gói ghi rõ tính năng gồm trong gói, tính năng ngoài gói, điều kiện tiên quyết, phần việc của bệnh viện và phần việc của nhà cung cấp; cấu trúc chi phí tách bạch phí bản quyền hoặc phí sử dụng, phí triển khai và đào tạo, phí bảo trì và hỗ trợ, chi phí đối tác tích hợp và hạ tầng, không gộp thành một con số không giải thích được; thay đổi phạm vi sau ký có phụ lục và tác động chi phí ghi trước khi làm; tài liệu này không nêu giá bán cụ thể vì chưa có cơ sở chi phí kiểm chứng trong kho mã | Luật Đấu thầu 22/2023/QH15: cấu trúc chi phí và phạm vi gói phải khớp hồ sơ kỹ thuật, không hứa kèm P1 hoặc P2 trong giá gói P0 rồi cắt bỏ khi triển khai; hóa đơn điện tử và thuế rà soát quy định hiện hành tại thời điểm ký, chỉ qua nhà cung cấp hóa đơn điện tử được cấp phép thuộc P0-6; điều khoản dữ liệu và vị trí lưu trữ phải ký rõ trước mô hình thuê bao kèm vận hành | Bệnh viện xác nhận mô hình cơ sở, quy mô sử dụng dự kiến và mô hình dữ liệu nằm tại cơ sở hay thuê bao vận hành; dừng báo cấu trúc chi phí khi phạm vi gói còn lẫn tính năng chưa nghiệm thu hoặc điều kiện tiên quyết phía bệnh viện chưa ghi rõ |
| 4.3 Triển khai chuẩn theo khảo sát, thử nghiệm và đánh giá | P0-1, P0-2, P0-9, P0-10 làm lõi, P1 và P2 chỉ vào khi giai đoạn tương ứng thoát thật; mẫu VNPT HIS khảo sát, thống nhất quy trình, kế hoạch hạ tầng, đào tạo và thử nghiệm, đánh giá rồi triển khai chính thức, Epic không gian làm việc theo vai trò cho đội triển khai và bệnh viện | Mỗi cơ sở có biên bản khảo sát, bảng thống nhất quy trình, kế hoạch hạ tầng, đào tạo và thử nghiệm ký trước khi nạp dữ liệu thật; triển khai thử nghiệm có kịch bản UAT ký trước và đánh giá sau thử nghiệm ghi lỗi theo mức độ; triển khai chính thức chỉ sau khi đủ điều kiện thoát giai đoạn tương ứng ở mục 5; cơ sở thứ hai dùng lại gói cài đặt và tài liệu chuẩn, mọi khác biệt quy trình ghi thành cấu hình, không sửa mã riêng cho từng khách hàng | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT: khảo sát và thống nhất quy trình sai biểu mẫu làm hồ sơ điện tử mất giá trị pháp lý; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu khảo sát và thử nghiệm phải ẩn danh hoặc là dữ liệu giả đánh dấu ZZFAKE tách biệt, số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành trước ngày vận hành thật theo preflight dot-3125 | Bệnh viện cấp quy trình hiện tại, biểu mẫu đang dùng, dữ liệu khảo sát và người phê duyệt nghiệp vụ từng khoa; dừng triển khai chính thức khi chưa có đánh giá thử nghiệm, còn lỗi mức chặn, hoặc còn dòng ZZFAKE chưa dọn trên dữ liệu vận hành |
| 4.4 Hỗ trợ, cam kết mức dịch vụ và cập nhật pháp lý, danh mục | P0-7, P0-8, P0-9 và P1-8 khi đã chứng minh trực tiếp; mẫu FPT eHospital quản lý cho nhà quản lý và VNPT HIS báo cáo thống kê, mở rộng thành báo cáo vận hành hằng tháng cho bệnh viện | Yêu cầu hỗ trợ được ghi nhận 100% với mức ưu tiên, thời gian phản hồi và thời gian xử lý để đối chiếu cam kết mức dịch vụ đã ký theo tháng; sự cố mức chặn có biên bản nguyên nhân, cách khắc phục và biện pháp phòng ngừa; diễn tập phục hồi và rà soát quyền truy cập thực hiện định kỳ theo lịch hai bên ký, kết quả lưu vào hồ sơ vận hành; văn bản pháp lý và danh mục chuẩn thay đổi có thông báo tác động, kế hoạch cập nhật và kiểm thử lại trước khi áp dụng vào vận hành thật | Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: hỗ trợ từ xa và hub thông báo phải có xác thực, quyền tối thiểu và nhật ký, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: cập nhật danh mục hoặc định dạng XML sai hiệu lực dẫn tới xuất toán, chỉ nạp từ nguồn chính thức; Thông tư 33/2025/TT-BYT: hỗ trợ vận hành không xóa hoặc mất hồ sơ trước hạn lưu trữ | Bệnh viện cấp đầu mối vận hành, lịch diễn tập và người xác nhận báo cáo tháng; dừng hứa cam kết mức dịch vụ cho tính năng còn residual chưa đóng, đặc biệt thông báo thời gian thực khi hub chưa có xác thực phía backend và chưa chứng minh trực tiếp |
| 4.5 Quản trị thay đổi, đào tạo liên tục và đo hài lòng | P0-9, P0-10 và toàn bộ P1, P2 khi mở từng tính năng; mẫu Epic danh sách công việc cá nhân và bảng tóm tắt đối tượng cho đào tạo theo vai trò, Bahmni và OpenMRS thành phần dùng chung thống nhất giảm chi phí đào tạo lại | Mỗi vai trò có hướng dẫn riêng cập nhật theo phiên bản đang vận hành và bài kiểm tra thực hành sau đào tạo; nhân viên mới và nhân viên đổi ca đạt bài kiểm tra trước khi được cấp quyền ghi; yêu cầu thay đổi quy trình có đánh giá tác động, phê duyệt và thông báo tới vai trò bị ảnh hưởng trước khi áp dụng; hài lòng người dùng và thời gian chờ, thời gian xử lý đo được theo kỳ hai bên ký, kết quả xấu có kế hoạch cải tiến ghi rõ người phụ trách | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đào tạo phải gồm quyền tối thiểu, đúng mục đích và cách xử lý khi nghi lộ dữ liệu, khảo sát hài lòng không thu dữ liệu sức khỏe không cần thiết; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69: thay đổi quy trình trên hệ thống không được làm sai biểu mẫu và hồ sơ khám chữa bệnh | Bệnh viện cử nhân sự đào tạo theo vai trò và ca trực, xác nhận lịch đào tạo lại khi đổi phiên bản lớn; dừng cấp quyền ghi cho vai trò trọng yếu chưa đạt bài kiểm tra thực hành, dừng áp dụng thay đổi quy trình chưa có phê duyệt nghiệp vụ |
| 4.6 Mở rộng có kiểm soát, đối tác và chấm dứt bàn giao | P1-6, P1-7 cho đa cơ sở và giao diện lập trình ứng dụng mở, P2-3 cho liên thông khi có cơ chế chính thức; mẫu Viettel HIS phù hợp nhiều quy mô bệnh viện, VNPT HIS nhiều mô hình cơ sở, FPT eHospital cấu hình và giám sát kênh người bệnh cho nhà quản lý | Cơ sở tiếp theo chỉ mở khi cơ sở trước đã nghiệm thu giai đoạn tương ứng và báo cáo vận hành tháng không còn sự cố mức chặn chưa xử lý; đối tác tích hợp có thỏa thuận dữ liệu, khóa truy cập theo đối tác, nhật ký gọi và thu hồi khóa được trong bộ ca thử; chấm dứt hợp đồng có biên bản bàn giao dữ liệu, tài liệu cấu hình và nhật ký kiểm toán, bệnh viện truy xuất được hồ sơ đã ký sau bàn giao trong bộ ca thử; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: mở rộng đa cơ sở và đối tác là điểm rò dữ liệu, phải phân tách dữ liệu từng cơ sở và thỏa thuận xử lý dữ liệu từng đối tác; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: hồ sơ đã ký phải truy xuất và lưu trữ đúng hạn cả sau khi chấm dứt hợp đồng; Luật Đấu thầu 22/2023/QH15 khi cơ sở tiếp theo là cơ sở công lập: không khai tính năng chưa nghiệm thu tại cơ sở trước như đã vận hành | Bệnh viện hoặc chuỗi cơ sở cấp mô hình tổ chức từng cơ sở, danh sách đối tác và điều kiện chấm dứt mong muốn; dừng mở rộng khi cơ sở trước còn sự cố mức chặn chưa xử lý, còn rò dữ liệu giữa các cơ sở, hoặc bàn giao dữ liệu khi chấm dứt chưa kiểm thử được |

- Giai đoạn 4 không tạo quyền tuyên bố mới: gói thí điểm chỉ chào toàn bộ
  P0, gói mở rộng chỉ chào P1 sau khi giai đoạn 1 thoát thật, gói trưởng
  thành chỉ chào P2 sau khi giai đoạn 2 thoát thật và từng tính năng P2 có
  căn cứ pháp lý cùng nghiệm thu tại cơ sở vận hành thật.
- Điều kiện thoát giai đoạn: hồ sơ chào hàng, ba gói P0, P1, P2, quy trình
  triển khai chuẩn, báo cáo cam kết mức dịch vụ hằng tháng, đào tạo liên
  tục và biên bản chấm dứt bàn giao mẫu đều đã dùng thật tại ít nhất một cơ
  sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký;
  residual dot-3123 liên quan tới tuyên bố thương mại đã đóng bằng bằng
  chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO dot-3124.
  Thiếu một điều kiện này thì giai đoạn 4 chưa thoát, dù pilot trình diễn
  ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 5 — Chuẩn hóa sản phẩm, chứng nhận và tăng trưởng sau cơ sở đầu tiên

Giai đoạn 5 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 5
là lớp chuẩn hóa để sản phẩm đã thương mại hóa ở giai đoạn 4 giữ được chất
lượng khi số cơ sở tăng lên: quản trị lộ trình và phiên bản, đánh giá an
toàn thông tin và kiểm định độc lập, hệ sinh thái đối tác tích hợp được cấp
phép, đào tạo và chuyển giao có hệ thống, đo lường vận hành và giữ chân
khách hàng, nhân bản chuỗi cơ sở bằng cấu hình chuẩn. Thứ tự sáu bước dưới
đây là thứ tự phụ thuộc tăng trưởng: chưa quản trị được phiên bản thì chưa
đánh giá an toàn trên bản ổn định, chưa rõ đối tác tích hợp thì chưa hứa
luồng liên thông, chưa đo được vận hành thật thì chưa nhân bản chuỗi cơ sở.
Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày đạt
chứng nhận, ngày ký đối tác hay ngày mở chuỗi cơ sở khi chưa có cơ sở vận
hành thật nghiệm thu, và không dùng giai đoạn 5 để hứa kèm tính năng P2
trong phạm vi hợp đồng P0 hoặc P1.

**Đồng bộ pilot cho giai đoạn 5:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3130.md`,
chốt `docs/demo-gonogo-screenshots-dot3131.md` và rà soát ZZFAKE chỉ đọc
`docs/zzfake-verify-readonly-dot3133.md`. Residual dot-3130 kết luận chưa
residual nào đóng tại nền `257b68b74`; kết luận hiện hành vẫn là GO có điều
kiện để trình diễn trực tiếp sáu chặng theo dot-3131, đồng thời NO-GO bốn
tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc dịch
vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, và hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp. Số pilot 99+1+0 là bằng chứng
trình diễn của cổng quản trị, không phải cổng vào giai đoạn 5, không thay
biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai
đoạn 3, không thay điều kiện thoát giai đoạn 4, không chứng minh dữ liệu nội
trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, và
không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện
hành. Bốn residual dot-3130 phải nói thẳng trong mọi hồ sơ tăng trưởng giai
đoạn 5: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc,
đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng
minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn
ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3133 chỉ là lớp
an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần
dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận
hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa
tuyên bố tương ứng trong lộ trình phiên bản, hồ sơ chứng nhận, thỏa thuận
đối tác hay kế hoạch nhân bản ở bất kỳ bước giai đoạn 5 nào.

**Cổng vào giai đoạn 5 (điều kiện bắt đầu, thiếu một mục là chưa tăng trưởng
sau cơ sở đầu tiên):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn 4
hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; sổ phiên bản và chính
sách hỗ trợ phiên bản đã công bố cho khách hàng; bốn residual dot-3130 và
bốn tuyên bố NO-GO dot-3131 được ghi nguyên văn vào hồ sơ tăng trưởng; kế
hoạch đánh giá an toàn thông tin theo cấp độ và kiểm định độc lập có đơn vị
thực hiện và phạm vi rõ ràng; danh sách đối tác tích hợp dự kiến kèm giấy
phép và thỏa thuận dữ liệu mẫu; chỉ số đo vận hành và hài lòng đã thống nhất
cách đo với cơ sở đầu tiên. Nếu khách hàng là cơ sở công lập, hồ sơ giai
đoạn 5 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không khai chứng
nhận chưa đạt như đã đạt, không khai số pilot 99+1+0 thành nghiệm thu vận
hành thật, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 5 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 5.1 Quản trị lộ trình sản phẩm và phiên bản | Toàn bộ P0-1 đến P0-10, P1-1 đến P1-8, P2-1 đến P2-5 ở mức lộ trình và chính sách hỗ trợ phiên bản; mẫu Epic không gian làm việc theo vai trò và danh sách công việc cá nhân cho hội đồng sản phẩm, VNPT HIS thống nhất tính năng và quy trình nghiệp vụ trước khi triển khai | Mỗi phiên bản có ghi chú thay đổi tiếng Việt có dấu, danh sách tính năng theo mã P0, P1, P2, hướng dẫn nâng cấp và quay lui đã diễn tập; 100% yêu cầu thay đổi từ khách hàng được ghi nhận, phân loại và trả lời trạng thái; không phiên bản nào bỏ hỗ trợ khi khách hàng chưa được thông báo theo chính sách đã ký; tính năng thử nghiệm ghi rõ là thử nghiệm, không ghi là đã vận hành | Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: lộ trình hứa tính năng chưa nghiệm thu như đã có là hồ sơ kỹ thuật không trung thực; bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không đưa thành phần đó vào phiên bản bán; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu phản hồi sản phẩm không chứa dữ liệu sức khỏe người bệnh | Bệnh viện cấp đầu mối nghiệp vụ tham gia hội đồng sản phẩm và lịch nâng cấp chấp nhận được; dừng phát hành phiên bản khi chưa diễn tập quay lui, còn lỗi mức chặn, hoặc ghi chú thay đổi che residual chưa đóng |
| 5.2 Đánh giá an toàn thông tin, cấp độ và kiểm định độc lập | P0-7, P0-8 làm lõi, P1-7 và P1-8 chỉ đánh giá khi đã chứng minh trực tiếp; mẫu Viettel HIS quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, FPT eHospital chữ ký số và bệnh án điện tử cho nhà quản lý | Hồ sơ cấp độ an toàn thông tin được lập theo phạm vi hệ thống thật và đánh giá bởi đơn vị đủ điều kiện, kết quả và khuyến nghị lưu vào hồ sơ vận hành; kiểm thử xâm nhập trên môi trường không chứa dữ liệu người bệnh thật, lỗi mức cao có biên bản khắc phục và kiểm tra lại; diễn tập ứng phó sự cố và phục hồi thực hiện định kỳ theo lịch đã ký; chưa đạt đánh giá thì không tuyên bố đã đạt cấp độ hay chứng nhận | Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: hệ thống chứa dữ liệu sức khỏe nhạy cảm phải xác định cấp độ và biện pháp tương ứng, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: kiểm thử bảo mật không dùng dữ liệu người bệnh thật khi chưa có thỏa thuận xử lý dữ liệu; Thông tư 33/2025/TT-BYT: biện pháp an toàn không xóa hoặc mất hồ sơ trước hạn lưu trữ | Bệnh viện cấp phạm vi hệ thống, đầu mối an toàn thông tin và lịch đánh giá; dừng tuyên bố cấp độ hoặc chứng nhận khi chưa có kết quả đánh giá chính thức, dừng kiểm thử xâm nhập khi chưa có văn bản cho phép và phạm vi ký trước |
| 5.3 Hệ sinh thái đối tác tích hợp được cấp phép | P0-4, P0-5, P0-6 cho bảo hiểm y tế, chữ ký số và hóa đơn điện tử, P1-3, P1-7 cho cận lâm sàng và giao diện lập trình ứng dụng mở, P2-3 cho liên thông khi có cơ chế chính thức; mẫu VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý | Mỗi đối tác có thỏa thuận tích hợp, giấy phép hoặc điều kiện pháp lý tương ứng, tài liệu giao diện, khóa truy cập theo đối tác và nhật ký gọi; bộ ca thử tích hợp chạy trên môi trường thử của đối tác trước khi nối vận hành thật; lỗi tích hợp tra cứu được tới từng bản ghi và gửi lại không tạo trùng; thu hồi khóa đối tác kiểm chứng được trong bộ ca thử | Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: xuất XML và ký số tổ chức sai quy định dẫn tới xuất toán; hóa đơn điện tử chỉ qua nhà cung cấp được cấp phép thuộc P0-6 theo quy định thuế hiện hành; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: mỗi đối tác có thỏa thuận xử lý dữ liệu, quyền tối thiểu và mục đích rõ ràng | Bệnh viện cấp danh sách đối tác hiện hữu, chứng thư số của tổ chức và đầu mối kỹ thuật từng đối tác; dừng nối vận hành thật khi đối tác chưa rõ giấy phép, chưa có thỏa thuận dữ liệu, hoặc bộ ca thử tích hợp còn lỗi mức chặn |
| 5.4 Trung tâm đào tạo, chuyển giao và hỗ trợ theo vùng | P0-9, P0-10 làm lõi, toàn bộ P1 và P2 khi mở từng tính năng; mẫu FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao, Bahmni và OpenMRS thành phần dùng chung thống nhất giảm chi phí đào tạo lại | Chương trình đào tạo theo vai trò có giáo trình, môi trường thực hành dữ liệu giả đánh dấu ZZFAKE và bài kiểm tra thực hành; giảng viên nội bộ của bệnh viện được chuyển giao và tự đào tạo được nhân viên mới trong buổi đánh giá; yêu cầu hỗ trợ theo vùng được ghi nhận 100% với mức ưu tiên và thời gian phản hồi đối chiếu cam kết mức dịch vụ đã ký; tài liệu đào tạo cập nhật theo phiên bản đang vận hành, không dạy trên giao diện đã cũ | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: môi trường đào tạo chỉ dùng dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh, không sao chép hồ sơ người bệnh thật để dạy; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 32/2023/TT-BYT: đào tạo biểu mẫu và hồ sơ phải đúng mẫu quy định; số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành theo rà soát chỉ đọc dot-3133 trước vận hành thật | Bệnh viện cử giảng viên nội bộ, nhân sự đào tạo theo vai trò và ca trực, xác nhận lịch chuyển giao; dừng cấp quyền ghi cho vai trò trọng yếu chưa đạt bài kiểm tra thực hành, dừng đào tạo trên dữ liệu người bệnh thật chưa ẩn danh |
| 5.5 Đo lường vận hành, hài lòng và giữ chân khách hàng | P0-7, P0-9 và P1-5 cho báo cáo quản trị, P2-4 chỉ khi dữ liệu vận hành thật đủ dài và đủ sạch; mẫu VNPT HIS báo cáo thống kê, FPT eHospital quản lý cho nhà quản lý, Epic bảng tóm tắt đối tượng cho lãnh đạo | Chỉ số vận hành đo được theo kỳ đã ký gồm thời gian chờ, thời gian xử lý, sự cố mức chặn, yêu cầu hỗ trợ và kết quả cam kết mức dịch vụ; khảo sát hài lòng có mẫu, cách đo và tỷ lệ phản hồi ghi rõ, kết quả xấu có kế hoạch cải tiến và người phụ trách; báo cáo đo lường đối chiếu được với báo cáo nguồn kỳ mẫu; tài liệu này không nêu tỷ lệ giữ chân, doanh thu hay số khách hàng vì chưa có cơ sở kiểm chứng trong kho mã | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đo lường và khảo sát không thu dữ liệu sức khỏe không cần thiết, báo cáo lãnh đạo tổng hợp không lộ hồ sơ từng người bệnh ngoài quyền; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: chỉ số xuất toán và thanh toán phải truy vết được tới hồ sơ nguồn, không báo cáo số đẹp không đối chiếu được | Bệnh viện xác nhận bộ chỉ số, kỳ báo cáo và người nhận báo cáo lãnh đạo; dừng công bố chỉ số khi số liệu chưa đối chiếu nguồn, còn dòng ZZFAKE trong dữ liệu đo, hoặc khảo sát thu dữ liệu sức khỏe không cần thiết |
| 5.6 Nhân bản chuỗi cơ sở và quản trị danh mục sản phẩm | P1-6, P1-7 cho đa cơ sở và giao diện lập trình ứng dụng mở, P2-1 đến P2-5 chỉ mở khi từng tính năng có căn cứ pháp lý và nghiệm thu tại cơ sở vận hành thật; mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital tùy biến quy trình theo từng bệnh viện | Cơ sở mới trong chuỗi dùng gói cài đặt và cấu hình chuẩn, khác biệt quy trình ghi thành cấu hình, không sửa mã riêng cho từng khách hàng; phân tách dữ liệu và quyền giữa các cơ sở đạt 100% ca thử, báo cáo hợp nhất đối chiếu khớp báo cáo từng cơ sở; danh mục sản phẩm ghi rõ tính năng gồm trong từng gói P0, P1, P2 và trạng thái bằng chứng; chấm dứt từng cơ sở có biên bản bàn giao dữ liệu và truy xuất hồ sơ đã ký sau bàn giao | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: nhân bản chuỗi cơ sở phải phân tách dữ liệu từng cơ sở, thỏa thuận xử lý dữ liệu từng pháp nhân và quyền truy cập theo cơ sở; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: hồ sơ bệnh án điện tử từng cơ sở phải đúng biểu mẫu, ký xác nhận và lưu trữ đúng hạn cả sau chấm dứt; Luật Đấu thầu 22/2023/QH15 khi cơ sở mới là cơ sở công lập: không khai tính năng chưa nghiệm thu tại cơ sở trước như đã vận hành | Chuỗi cơ sở cấp mô hình tổ chức từng cơ sở, quy trình riêng từng cơ sở và điều kiện chấm dứt mong muốn; dừng nhân bản khi còn rò dữ liệu giữa các cơ sở, cơ sở trước còn sự cố mức chặn chưa xử lý, hoặc bàn giao dữ liệu khi chấm dứt chưa kiểm thử được |

- Giai đoạn 5 không tạo quyền tuyên bố mới: chứng nhận chỉ tuyên bố khi đã
  có kết quả đánh giá chính thức, đối tác chỉ tuyên bố khi đã ký thỏa thuận
  và qua bộ ca thử tích hợp, chuỗi cơ sở chỉ tuyên bố khi từng cơ sở đã
  nghiệm thu giai đoạn tương ứng.
- Điều kiện thoát giai đoạn: lộ trình và chính sách hỗ trợ phiên bản, hồ sơ
  đánh giá an toàn thông tin, thỏa thuận đối tác tích hợp, chương trình đào
  tạo chuyển giao, báo cáo đo lường vận hành và gói nhân bản chuỗi cơ sở đều
  đã dùng thật tại ít nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt
  kèm lý do được hai bên ký; residual dot-3130 liên quan tới tuyên bố tăng
  trưởng đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị
  khóa theo NO-GO dot-3131. Thiếu một điều kiện này thì giai đoạn 5 chưa
  thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.


### Giai đoạn 6 — Vận hành trưởng thành, cải tiến liên tục và bền vững dài hạn

Giai đoạn 6 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 6
là lớp vận hành trưởng thành để sản phẩm đã chuẩn hóa ở giai đoạn 5 không
lạc hậu khi pháp lý, danh mục quốc gia, kỳ vọng của bệnh viện và nền tảng
kỹ thuật cùng thay đổi theo thời gian: theo dõi thay đổi pháp lý và danh
mục, cải tiến chất lượng và an toàn người bệnh dựa trên dữ liệu vận hành
thật, đổi mới tính năng thử nghiệm có kiểm soát, quản trị dữ liệu và phân
tích có trách nhiệm, bền vững hợp đồng và gia hạn, kế hoạch nền tảng dài
hạn kèm thoái lui không khóa nhà cung cấp. Thứ tự sáu bước dưới đây là thứ
tự phụ thuộc dài hạn: chưa theo dõi được thay đổi pháp lý thì chưa cải tiến
đúng quy định, chưa đo được chất lượng vận hành thật thì chưa đổi mới trên
người bệnh thật, chưa quản trị được dữ liệu thì chưa phân tích nâng cao,
chưa bền vững hợp đồng thì chưa hứa nâng cấp nền tảng nhiều năm. Đây là lộ
trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày cập nhật
pháp lý, ngày mở tính năng thử nghiệm hay ngày gia hạn hợp đồng khi chưa có
cơ sở vận hành thật nghiệm thu, và không dùng giai đoạn 6 để hứa kèm tính
năng P2 trong phạm vi hợp đồng P0 hoặc P1.

**Đồng bộ pilot cho giai đoạn 6:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3139.md`,
chốt `docs/demo-gonogo-screenshots-dot3140.md` và rà soát ZZFAKE chỉ đọc
`docs/zzfake-verify-readonly-dot3138.md`. Residual dot-3139 kết luận chưa
residual nào đóng tại nền `257b68b74` và không có bằng chứng trực tiếp mới
nào trong các bản hợp nhất tới nền `93aa8826c` đóng thêm residual; kết luận
hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng theo
dot-3140, đồng thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật
ngay, trình diễn màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung
cấp như dữ liệu thật, hứa thông báo đẩy thời gian thực đã chứng minh trực
tiếp, và tuyên bố phiên rảnh đã đạt ở lượt final8 bị máy ảo khởi động lại
cắt giữa chừng. Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị,
không phải cổng vào giai đoạn 6, không thay biên bản UAT giai đoạn 1, không
thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện
thoát giai đoạn 4 hay giai đoạn 5, không chứng minh dữ liệu nội trú thật
khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không chứng
minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không
chứng minh phiên rảnh dài đã đạt sau lượt final8. Bốn residual dot-3139 phải
nói thẳng trong mọi hồ sơ vận hành trưởng thành giai đoạn 6: vòng 11 còn
PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn
degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực tiếp và
hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung Quốc
chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3138 chỉ là lớp an toàn chỉ đọc
cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và chưa
chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng
residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng
trong kế hoạch cập nhật pháp lý, chương trình cải tiến chất lượng, tính
năng thử nghiệm, phân tích dữ liệu, hồ sơ gia hạn hay kế hoạch nền tảng ở
bất kỳ bước giai đoạn 6 nào.

**Cổng vào giai đoạn 6 (điều kiện bắt đầu, thiếu một mục là chưa vận hành
trưởng thành dài hạn):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn
5 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; lịch rà soát văn bản
pháp lý và danh mục quốc gia còn hiệu lực có người phụ trách và kỳ rà soát
đã ký; bốn residual dot-3139 và năm tuyên bố NO-GO dot-3140 được ghi nguyên
văn vào hồ sơ vận hành trưởng thành; bộ chỉ số chất lượng và an toàn người
bệnh đã thống nhất cách đo với cơ sở vận hành thật; quy chế tính năng thử
nghiệm và quản trị dữ liệu phân tích đã được hai bên ký; kế hoạch gia hạn,
nâng cấp nền tảng và thoái lui có điều kiện dừng rõ ràng. Nếu khách hàng là
cơ sở công lập, hồ sơ giai đoạn 6 phải trung thực theo Luật Đấu thầu
22/2023/QH15: không khai cải tiến chưa nghiệm thu như đã đạt, không khai số
pilot 99+1+0 thành kết quả vận hành trưởng thành, không khai residual chưa
đóng thành tính năng đã có.

| Bước giai đoạn 6 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 6.1 Theo dõi thay đổi pháp lý và danh mục quốc gia liên tục | Toàn bộ P0-1 đến P0-10, P1-1 đến P1-8, P2-1 đến P2-5 ở mức rà soát văn bản còn hiệu lực và danh mục dùng chung; mẫu VNPT HIS quy trình theo quy định của cơ quan quản lý khám chữa bệnh, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý | Mỗi kỳ rà soát có danh sách văn bản mới, văn bản hết hiệu lực và tác động tới biểu mẫu, danh mục, XML bảo hiểm y tế, hóa đơn và lưu trữ hồ sơ; 100% thay đổi danh mục quốc gia áp dụng vào hệ thống có ngày hiệu lực, người phê duyệt và khả năng tra cứu bản cũ; thay đổi pháp lý chưa rõ cách áp dụng ghi rõ là chưa rõ, không tự suy diễn thành tính năng đã tuân thủ; tài liệu này không nêu ngày văn bản tương lai có hiệu lực vì chưa có cơ sở kiểm chứng trong kho mã | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT, Thông tư 32/2023/TT-BYT và Thông tư 33/2025/TT-BYT: biểu mẫu, hồ sơ bệnh án điện tử và thời hạn lưu trữ phải theo văn bản còn hiệu lực tại thời điểm áp dụng; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: định dạng XML và danh mục thanh toán sai hiệu lực dẫn tới xuất toán; Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: không khai tuân thủ văn bản chưa rà soát như đã tuân thủ | Bệnh viện cấp đầu mối pháp chế hoặc nghiệp vụ xác nhận cách áp dụng văn bản tại cơ sở và lịch chốt danh mục theo kỳ thanh toán; dừng áp dụng thay đổi danh mục khi chưa rõ ngày hiệu lực, dừng tuyên bố tuân thủ khi chưa rà soát văn bản còn hiệu lực |
| 6.2 Cải tiến chất lượng và an toàn người bệnh dựa trên dữ liệu vận hành | P0-7, P0-9 và P1-5 làm lõi đo lường, P2-2 chỉ khi cảnh báo lâm sàng đã nghiệm thu; mẫu Viettel HIS quản lý chặt dữ liệu người bệnh và bảo hiểm y tế, Epic bảng tóm tắt đối tượng và cảnh báo có màu kèm chữ cho lãnh đạo | Chỉ số chất lượng đo được theo kỳ đã ký gồm sự cố mức chặn, thời gian xử lý yêu cầu hỗ trợ, lỗi xuất toán tra cứu được và kết quả cam kết mức dịch vụ; mỗi cải tiến có số đo trước, số đo sau và biên bản đánh giá, cải tiến không hiệu quả ghi rõ là không hiệu quả; sự cố an toàn người bệnh liên quan hệ thống có biên bản phân tích nguyên nhân và hành động khắc phục được hai bên ký; số dòng ZZFAKE trong dữ liệu đo bằng 0 | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đo chất lượng không thu dữ liệu sức khỏe không cần thiết, báo cáo cải tiến tổng hợp không lộ hồ sơ từng người bệnh ngoài quyền; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69: cải tiến quy trình không làm sai lệch hồ sơ bệnh án và không sửa hồ sơ đã ký mà không để lại dấu vết; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: chỉ số xuất toán phải truy vết được tới hồ sơ nguồn | Bệnh viện cấp hội đồng chất lượng hoặc đầu mối an toàn người bệnh, xác nhận bộ chỉ số và kỳ đánh giá; dừng công bố cải tiến khi số đo chưa đối chiếu nguồn, còn dòng ZZFAKE trong dữ liệu đo, hoặc sự cố mức chặn chưa có biên bản khắc phục |
| 6.3 Đổi mới tính năng thử nghiệm có kiểm soát | P1-1 đến P1-8 và P2-1 đến P2-5 chỉ ở mức thử nghiệm có phạm vi, P0 không thử nghiệm trên luồng vận hành thật khi chưa nghiệm thu; mẫu FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao, Bahmni và OpenMRS thành phần dùng chung thống nhất giảm chi phí thử nghiệm lại | Mỗi tính năng thử nghiệm có phạm vi cơ sở, vai trò, thời gian thử, tiêu chí đạt và điều kiện dừng ký trước; tính năng thử nghiệm ghi rõ là thử nghiệm trên giao diện và tài liệu, không ghi là đã vận hành; kết quả thử nghiệm có biên bản đạt, chưa đạt hoặc dừng kèm lý do, tính năng chưa đạt không mở cho cơ sở khác; tắt tính năng thử nghiệm kiểm chứng được mà không mất dữ liệu đã ghi hợp lệ | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: thử nghiệm trên dữ liệu người bệnh thật phải có thỏa thuận xử lý dữ liệu, quyền tối thiểu và mục đích rõ ràng, ưu tiên dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: tính năng thử nghiệm không thay biểu mẫu và ký xác nhận hồ sơ theo quy định; Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: không khai tính năng thử nghiệm thành tính năng đã nghiệm thu trong hồ sơ kỹ thuật | Bệnh viện cấp phạm vi thử nghiệm, nhân sự tham gia và tiêu chí dừng; dừng thử nghiệm khi còn lỗi mức chặn, rò dữ liệu ngoài phạm vi ký, hoặc người dùng hiểu nhầm tính năng thử nghiệm là đã vận hành chính thức |
| 6.4 Quản trị dữ liệu và phân tích nâng cao có trách nhiệm | P0-7, P0-8 làm lõi quản trị dữ liệu, P1-5 và P1-7 cho báo cáo và giao diện lập trình ứng dụng mở, P2-4 chỉ khi dữ liệu vận hành thật đủ dài và đủ sạch; mẫu VNPT HIS báo cáo thống kê, Epic danh sách công việc cá nhân và bảng tóm tắt đối tượng cho lãnh đạo | Danh mục dữ liệu có chủ sở hữu nghiệp vụ, nguồn, kỳ cập nhật và quyền truy cập từng bộ dữ liệu; báo cáo phân tích đối chiếu khớp báo cáo nguồn kỳ mẫu và ghi rõ giới hạn dữ liệu; mô hình dự báo hoặc phân tích nâng cao công bố sai số so với số thực tế theo kỳ đã ký, chưa đo được sai số thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu phân tích bằng 0 và truy cập dữ liệu phân tích ghi nhật ký kiểm toán | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, phân tích phải đúng mục đích, quyền tối thiểu, ẩn danh khi không cần định danh và có thỏa thuận xử lý dữ liệu với từng cơ sở; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: kho phân tích chứa dữ liệu nhạy cảm phải xác định cấp độ và biện pháp tương ứng, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã; Thông tư 33/2025/TT-BYT: phân tích không xóa hoặc mất hồ sơ trước hạn lưu trữ | Bệnh viện cấp chủ sở hữu dữ liệu từng lĩnh vực và xác nhận mục đích phân tích; dừng phân tích khi dữ liệu chưa rõ nguồn, còn dòng ZZFAKE, sai số chưa đo mà đã dùng để ra quyết định vận hành, hoặc truy cập vượt quyền đã ký |
| 6.5 Bền vững hợp đồng, gia hạn và mở rộng phạm vi có kiểm soát | Toàn bộ P0, P1, P2 ở mức phạm vi hợp đồng và trạng thái bằng chứng từng gói; mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital tùy biến quy trình theo từng bệnh viện | Hồ sơ gia hạn đối chiếu từng tính năng với mã P0, P1, P2, trạng thái bằng chứng và kết quả cam kết mức dịch vụ các kỳ đã ký; mở rộng phạm vi chỉ gồm tính năng đã thoát giai đoạn tương ứng hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; rủi ro tập trung khách hàng và phụ thuộc đối tác tích hợp được ghi thành danh mục rủi ro có biện pháp giảm thiểu; tài liệu này không nêu tỷ lệ gia hạn, doanh thu hay số khách hàng vì chưa có cơ sở kiểm chứng trong kho mã | Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: gia hạn và mở rộng phạm vi phải trung thực hồ sơ kỹ thuật, không khai residual chưa đóng thành tính năng đã có, không khai số pilot 99+1+0 thành nghiệm thu vận hành thật; bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không đưa thành phần đó vào phạm vi gia hạn; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: gia hạn phải rà soát lại thỏa thuận xử lý dữ liệu, vị trí lưu trữ và quyền truy cập | Bệnh viện cấp đầu mối hợp đồng, kế hoạch ngân sách theo kỳ và phạm vi mở rộng mong muốn; dừng chào gia hạn mở rộng khi còn sự cố mức chặn chưa xử lý, cam kết mức dịch vụ kỳ trước chưa đối chiếu, hoặc phạm vi mới chứa tính năng chưa nghiệm thu ghi như đã vận hành |
| 6.6 Kế hoạch nền tảng dài hạn, nợ kỹ thuật và thoái lui không khóa nhà cung cấp | P0-7, P0-8, P0-10 làm lõi vận hành dài hạn, P1-6 và P1-7 cho đa cơ sở và giao diện lập trình ứng dụng mở; mẫu Oracle Health cấu hình sâu theo cơ sở, Bahmni và OpenMRS hệ thống thiết kế có kỷ luật và thành phần dùng chung thống nhất | Lộ trình nâng cấp nền tảng có phiên bản đích, diễn tập nâng cấp và quay lui, danh mục nợ kỹ thuật xếp ưu tiên theo rủi ro vận hành; xuất toàn bộ dữ liệu và hồ sơ đã ký theo định dạng dùng được kiểm chứng định kỳ, bệnh viện truy xuất được hồ sơ đã ký sau bàn giao; chấm dứt hoặc chuyển đổi nhà cung cấp có biên bản bàn giao dữ liệu, thu hồi khóa truy cập và lịch hỗ trợ chuyển đổi đã ký; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: hồ sơ bệnh án điện tử phải đúng biểu mẫu, ký xác nhận và lưu trữ đúng hạn cả sau chấm dứt hoặc chuyển đổi nhà cung cấp; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau bàn giao, chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: thoái lui phải thu hồi quyền truy cập, xóa hoặc bàn giao dữ liệu theo thỏa thuận đã ký và ghi nhật ký | Bệnh viện cấp điều kiện chấm dứt mong muốn, đầu mối tiếp nhận dữ liệu và lịch chuyển đổi chấp nhận được; dừng nâng cấp nền tảng khi chưa diễn tập quay lui, dừng bàn giao khi xuất dữ liệu chưa kiểm chứng, dừng thu hồi quyền khi hồ sơ đã ký chưa truy xuất được sau bàn giao |

- Giai đoạn 6 không tạo quyền tuyên bố mới: tuân thủ pháp lý chỉ tuyên bố
  theo văn bản đã rà soát còn hiệu lực, cải tiến chỉ tuyên bố khi có số đo
  trước và sau đối chiếu nguồn, tính năng thử nghiệm không thành tính năng
  đã vận hành, gia hạn không thành nghiệm thu tính năng chưa đạt.
- Điều kiện thoát giai đoạn: lịch rà soát pháp lý và danh mục, chương trình
  cải tiến chất lượng, quy chế tính năng thử nghiệm, quản trị dữ liệu phân
  tích, hồ sơ gia hạn bền vững và kế hoạch nền tảng kèm thoái lui đều đã
  dùng thật tại ít nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm
  lý do được hai bên ký; residual dot-3139 liên quan tới tuyên bố vận hành
  trưởng thành đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn
  bị khóa theo NO-GO dot-3140. Thiếu một điều kiện này thì giai đoạn 6 chưa
  thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 7 — Kế thừa, phân khúc cơ sở nhỏ và thế hệ sản phẩm tiếp theo

Giai đoạn 7 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 7
là lớp kế thừa sau vận hành trưởng thành ở giai đoạn 6, để sản phẩm không
chỉ bền ở cơ sở đầu tiên mà còn nhân được sang phân khúc cơ sở nhỏ và cơ
sở khám chữa bệnh khác, chuyển được sang thế hệ sản phẩm tiếp theo mà
không mất hồ sơ đã ký, chuyển giao được cho đội ngũ kế thừa tại cơ sở và
đối tác vùng, mở rộng vùng có kiểm soát, chịu được rủi ro doanh nghiệp và
kết thúc vòng đời có bàn giao lưu trữ rõ ràng khi quyết định dừng là đúng.
Thứ tự sáu bước dưới đây là thứ tự phụ thuộc kế thừa: chưa đóng gói được
phân khúc nhỏ bằng cấu hình chuẩn thì chưa hứa di trú thế hệ tiếp theo cho
nhiều cơ sở, chưa di trú tương thích ngược được thì chưa chuyển giao công
nghệ, chưa có đội ngũ kế thừa đạt bài kiểm tra thì chưa mở rộng vùng, chưa
quản trị rủi ro doanh nghiệp thì chưa cam kết vòng đời dài, chưa đánh giá
vòng đời bằng số đo thật thì chưa quyết định tiếp tục, đóng băng hay kết
thúc. Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng; không hứa
ngày ra gói cơ sở nhỏ, ngày di trú thế hệ tiếp theo hay ngày mở vùng mới
khi chưa có cơ sở vận hành thật nghiệm thu, và không dùng giai đoạn 7 để
hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, hay cắt bỏ P0 để
chào gói nhỏ giá thấp.

**Đồng bộ pilot cho giai đoạn 7:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3145.md`,
chốt `docs/demo-gonogo-screenshots-dot3146.md` và rà soát ZZFAKE chỉ đọc
`docs/zzfake-verify-readonly-dot3138.md`. Residual dot-3145 kết luận chưa
residual nào đóng tại cơ sở `93aa8826c` và không có bằng chứng trực tiếp
mới nào trong các bản hợp nhất tới nền `d9570ea55` đóng thêm residual; kết
luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng
theo dot-3146, đồng thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng
thật ngay, trình diễn màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà
cung cấp như dữ liệu thật, hứa thông báo đẩy thời gian thực đã chứng minh
trực tiếp, và tuyên bố bản của cơ sở `93aa8826c` đã được kiểm tra trực
tiếp. Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không
phải cổng vào giai đoạn 7, không thay biên bản UAT giai đoạn 1, không thay
nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát
giai đoạn 4, giai đoạn 5 hay giai đoạn 6, không chứng minh dữ liệu nội trú
thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không
chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và
không chứng minh gói cơ sở nhỏ hay thế hệ sản phẩm tiếp theo đã vận hành.
Bốn residual dot-3145 phải nói thẳng trong mọi hồ sơ kế thừa giai đoạn 7:
vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội
trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh
trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký
tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3138 chỉ là lớp an
toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần
dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận
hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa
tuyên bố tương ứng trong gói phân khúc, kế hoạch di trú, hồ sơ chuyển
giao, kế hoạch mở vùng, hồ sơ rủi ro doanh nghiệp hay quyết định vòng đời
ở bất kỳ bước giai đoạn 7 nào, dù pilot trình diễn ghi 99+1+0 và ma trận
rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 7 (điều kiện bắt đầu, thiếu một mục là chưa kế thừa
và nhân phân khúc):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn 6
hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn residual dot-3145
và năm tuyên bố NO-GO dot-3146 được ghi nguyên văn vào hồ sơ kế thừa; bảng
phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho từng phân
khúc cơ sở; kế hoạch di trú, chuyển giao, mở vùng, dự phòng rủi ro và kết
thúc vòng đời có chủ sở hữu và điều kiện dừng đã ký. Nếu khách hàng là cơ
sở công lập, hồ sơ giai đoạn 7 phải trung thực theo Luật Đấu thầu
22/2023/QH15: không khai gói phân khúc, thế hệ sản phẩm hay vùng mở rộng
chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả
kế thừa, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 7 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 7.1 Gói phân khúc cơ sở nhỏ và cơ sở khám chữa bệnh khác | Toàn bộ P0-1 đến P0-10 là lõi không cắt bỏ, P1-1 đến P1-8 chỉ theo nhu cầu phân khúc đã nghiệm thu, P2-1 đến P2-5 không hứa trong gói nhỏ; mẫu VNPT HIS nhiều mô hình cơ sở từ tuyến tỉnh đến huyện, xã và lưu trữ đám mây, Viettel HIS phù hợp nhiều quy mô bệnh viện, FPT eHospital đăng ký khám qua ứng dụng hoặc ki-ốt và hàng đợi thông minh | Gói phân khúc ghi rõ quy mô cơ sở áp dụng, tính năng P0 bắt buộc, tính năng P1 tùy chọn và tính năng chưa có; cơ sở nhỏ đầu tiên cài bằng gói chuẩn và cấu hình, không sửa mã riêng cho từng khách hàng, không cắt P0-4, P0-5, P0-7, P0-8 hay P0-10 để hạ phạm vi; số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành của cơ sở nhỏ trước ngày vận hành thật; tài liệu này không nêu giá gói nhỏ vì chưa có cơ sở chi phí kiểm chứng trong kho mã | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: cơ sở khám chữa bệnh khác có người bệnh nội trú, điều trị ban ngày và ngoại trú phải triển khai hồ sơ bệnh án điện tử hoàn thành chậm nhất ngày 31/12/2026, gói nhỏ không được hứa tuân thủ mốc này khi biểu mẫu, ký xác nhận và lưu trữ chưa nghiệm thu tại cơ sở đó; Thông tư 32/2023/TT-BYT và Thông tư 33/2025/TT-BYT: biểu mẫu và thời hạn lưu trữ không rút gọn theo quy mô cơ sở; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: XML và danh mục thanh toán của cơ sở nhỏ vẫn phải đúng định dạng và hiệu lực | Cơ sở cấp giấy phép hoạt động, mô hình tổ chức, danh mục thật, chứng thư số thật và nhân sự UAT; dừng chào gói nhỏ khi phạm vi cắt bỏ P0, khi mốc hồ sơ bệnh án điện tử bị hứa như đã đạt, hoặc khi cơ sở chưa cấp dữ liệu thật và đầu mối nghiệm thu |
| 7.2 Thế hệ sản phẩm tiếp theo và di trú tương thích ngược | P0-1, P0-7, P0-10 làm lõi di trú, P1-6 và P1-7 cho đa cơ sở và giao diện lập trình ứng dụng mở, P2 chỉ di trú khi đã nghiệm thu ở giai đoạn 3; mẫu Oracle Health cấu hình sâu theo cơ sở, Bahmni và OpenMRS thành phần dùng chung thống nhất, Epic không gian làm việc theo vai trò giữ thói quen người dùng khi đổi thế hệ | Di trú thử trên bản sao dữ liệu vận hành đã ẩn danh hoặc dữ liệu giả đánh dấu ZZFAKE trước khi chạm dữ liệu thật; đối chiếu số bản ghi, hồ sơ đã ký truy xuất được, chữ ký kiểm tra được và báo cáo kỳ mẫu khớp nguồn sau di trú; quay lui về thế hệ trước diễn tập được và ghi thời gian quay lui; tính năng thế hệ tiếp theo chưa nghiệm thu ghi rõ là chưa vận hành, không ghi là đã có trong hồ sơ chào hàng | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: di trú không làm mất, sai lệch hoặc rút ngắn hạn lưu trữ hồ sơ bệnh án điện tử; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau di trú, chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: bản sao di trú chứa dữ liệu sức khỏe phải đúng mục đích, quyền tối thiểu và xóa sau diễn tập theo thỏa thuận | Bệnh viện cấp cửa sổ di trú, đầu mối nghiệm thu đối chiếu và điều kiện quay lui chấp nhận được; dừng di trú khi đối chiếu lệch chưa giải thích, hồ sơ đã ký không truy xuất được, quay lui chưa diễn tập, hoặc còn dòng ZZFAKE lẫn trong dữ liệu vận hành thật |
| 7.3 Chuyển giao công nghệ và đội ngũ kế thừa tại cơ sở, đối tác vùng | P0-9 và P0-10 làm lõi chuyển giao, P1-7 cho đối tác tích hợp, toàn bộ P0, P1, P2 ở mức tài liệu vận hành và trạng thái bằng chứng; mẫu Viettel HIS hỗ trợ kỹ thuật tại chỗ phủ rộng, FPT eHospital triển khai nhiều giai đoạn từ cơ bản đến nâng cao, Epic danh sách công việc cá nhân và bảng tóm tắt đối tượng cho đào tạo theo vai trò | Đội ngũ kế thừa tại cơ sở và đối tác vùng đạt bài kiểm tra thực hành theo vai trò trước khi được cấp quyền ghi hoặc quyền hỗ trợ dữ liệu thật; tài liệu chuyển giao đủ cài đặt, cấu hình, sao lưu, phục hồi, rà soát quyền, xử lý sự cố và giới hạn tuyên bố residual; chuyển giao không kèm tuyên bố chứng nhận nhà nước khi chưa có đánh giá chính thức; môi trường đào tạo chỉ dùng dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đối tác vùng truy cập dữ liệu sức khỏe phải có thỏa thuận xử lý dữ liệu, quyền tối thiểu, nhật ký kiểm toán và thu hồi quyền khi chấm dứt; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: đội ngũ hỗ trợ phải tuân thủ cấp độ hệ thống đã xác định, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã; bản quyền mã nguồn và thư viện chưa rõ quyền phân phối thì không chuyển giao thành phần đó | Bệnh viện và đối tác cấp danh sách nhân sự kế thừa, vai trò và lịch đào tạo; dừng cấp quyền ghi hoặc quyền hỗ trợ dữ liệu thật cho người chưa đạt bài kiểm tra, dừng chuyển giao thành phần không rõ bản quyền, dừng đào tạo trên dữ liệu người bệnh thật ngoài thỏa thuận |
| 7.4 Mở rộng vùng và thị trường mới có kiểm soát | P1-6 đa cơ sở và P1-7 giao diện lập trình ứng dụng mở làm lõi mở vùng, P0 giữ nguyên cho từng cơ sở mới, P2-3 liên thông chỉ khi cơ chế chính thức đã ký; mẫu VNPT HIS nhiều mô hình cơ sở, Viettel HIS phù hợp nhiều quy mô và hỗ trợ tại chỗ, FPT eHospital tùy biến quy trình theo từng bệnh viện trong hệ sinh thái chuyển đổi số | Vùng hoặc thị trường mới chỉ mở khi cơ sở trước đã nghiệm thu giai đoạn tương ứng và báo cáo vận hành không còn sự cố mức chặn chưa xử lý; mỗi cơ sở mới dùng gói chuẩn và cấu hình, phân tách dữ liệu giữa các cơ sở đạt 100% ca thử, báo cáo hợp nhất đối chiếu khớp nguồn; nghiên cứu thị trường mới ghi rõ nguồn và giới hạn, tài liệu này không nêu thị phần, doanh thu hay số khách hàng vì chưa có cơ sở kiểm chứng trong kho mã | Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: mở vùng không khai tính năng chưa nghiệm thu, residual chưa đóng hay số pilot 99+1+0 như năng lực vận hành tại vùng mới; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu từng cơ sở không dùng chéo ngoài mục đích và thỏa thuận đã ký; Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 13/2025/TT-BYT: mỗi cơ sở mới phải tự đáp ứng hồ sơ bệnh án điện tử theo hình thức tổ chức và mốc lộ trình của cơ sở đó | Đầu mối vùng cấp danh sách cơ sở, mô hình tổ chức, hạ tầng và nhân sự nghiệm thu từng cơ sở; dừng mở vùng khi cơ sở trước còn sự cố mức chặn, phân tách dữ liệu chưa đạt, đội ngũ kế thừa chưa đủ, hoặc hồ sơ vùng mới chứa tuyên bố chưa có bằng chứng |
| 7.5 Quản trị rủi ro doanh nghiệp, dự phòng và kế thừa nhân sự chủ chốt | Toàn bộ P0, P1, P2 ở mức danh mục rủi ro theo gói và trạng thái bằng chứng; mẫu VNPT HIS hệ sinh thái và lưu trữ đám mây cho dự phòng vận hành, Viettel HIS đội ngũ hỗ trợ tại chỗ cho ứng phó sự cố, FPT eHospital hệ sinh thái chuyển đổi số dài hạn | Danh mục rủi ro doanh nghiệp có chủ sở hữu, mức ảnh hưởng, biện pháp giảm thiểu và kỳ rà soát cho rủi ro pháp lý, bản quyền, đối tác tích hợp, nhân sự chủ chốt, hạ tầng và tập trung khách hàng; mỗi vai trò chủ chốt có người kế thừa đã đạt bài kiểm tra thực hành và tài liệu bàn giao nội bộ; kế hoạch dự phòng vận hành và tài chính được rà soát theo kỳ đã ký mà không nêu con số dự phòng cụ thể trong tài liệu này vì chưa có cơ sở kiểm chứng trong kho mã; sự cố mức chặn có biên bản phân tích nguyên nhân và hành động khắc phục | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: kế hoạch dự phòng không sao chép dữ liệu sức khỏe ra ngoài vị trí và mục đích đã thỏa thuận; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: ứng phó sự cố và dự phòng phải theo cấp độ hệ thống đã xác định; Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập: không che rủi ro residual, bản quyền hay nhân sự chủ chốt khỏi hồ sơ năng lực | Ban điều hành cấp chủ sở hữu rủi ro, người kế thừa từng vai trò chủ chốt và kỳ rà soát; dừng cam kết vòng đời dài khi vai trò chủ chốt chưa có người kế thừa đạt kiểm tra, rủi ro bản quyền chưa rõ, hoặc dự phòng vận hành chưa diễn tập |
| 7.6 Đánh giá vòng đời sản phẩm và kết thúc vòng đời có bàn giao lưu trữ | Toàn bộ P0, P1, P2 ở mức quyết định tiếp tục, đóng băng tính năng mới hoặc kết thúc vòng đời theo trạng thái bằng chứng; mẫu Oracle Health cấu hình sâu và lộ trình nền tảng dài hạn, Bahmni và OpenMRS thành phần dùng chung thống nhất giảm chi phí duy trì, Epic không gian làm việc theo vai trò cho đánh giá tác động người dùng khi đóng băng | Quyết định vòng đời dựa trên số đo vận hành thật gồm sự cố mức chặn, cam kết mức dịch vụ các kỳ, lỗi xuất toán tra cứu được, hài lòng và chi phí duy trì đối chiếu nguồn, chưa đo được thì ghi chưa đo; đóng băng hoặc kết thúc có lịch thông báo, hỗ trợ chuyển đổi, xuất toàn bộ dữ liệu và hồ sơ đã ký theo định dạng dùng được kiểm chứng trước bàn giao; bệnh viện truy xuất được hồ sơ đã ký sau bàn giao và thu hồi khóa truy cập ghi nhật ký; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được | Thông tư 33/2025/TT-BYT: kết thúc vòng đời không xóa hoặc mất hồ sơ trước hạn lưu trữ theo loại hồ sơ; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: hồ sơ bệnh án điện tử phải truy xuất và ký xác nhận đúng quy định cả sau kết thúc vòng đời; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau bàn giao; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: bàn giao, xóa hoặc lưu trữ tiếp dữ liệu cá nhân theo thỏa thuận đã ký và ghi nhật ký | Bệnh viện cấp đầu mối tiếp nhận lưu trữ, điều kiện chấm dứt mong muốn và lịch chuyển đổi chấp nhận được; dừng kết thúc vòng đời khi xuất dữ liệu chưa kiểm chứng, hồ sơ đã ký chưa truy xuất được sau bàn giao mẫu, hoặc hạn lưu trữ chưa rõ theo loại hồ sơ |

- Giai đoạn 7 không tạo quyền tuyên bố mới: gói cơ sở nhỏ không thành tuân
  thủ hồ sơ bệnh án điện tử khi chưa nghiệm thu tại cơ sở đó, thế hệ sản
  phẩm tiếp theo không thành đã vận hành khi chưa di trú và đối chiếu thật,
  chuyển giao không thành chứng nhận nhà nước, mở vùng không thành năng lực
  tại vùng mới khi chưa có cơ sở nghiệm thu ở vùng đó.
- Điều kiện thoát giai đoạn: gói phân khúc cơ sở nhỏ, di trú thế hệ tiếp
  theo tương thích ngược, chuyển giao đội ngũ kế thừa, mở rộng vùng, quản
  trị rủi ro doanh nghiệp và đánh giá vòng đời kèm bàn giao lưu trữ đều đã
  dùng thật tại ít nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm
  lý do được hai bên ký; residual dot-3145 liên quan tới tuyên bố kế thừa
  đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa
  theo NO-GO dot-3146. Thiếu một điều kiện này thì giai đoạn 7 chưa thoát,
  dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 8 — Hệ sinh thái mở, liên thông chuẩn quốc tế và mở rộng danh mục sản phẩm có kiểm soát

Giai đoạn 8 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 8
là lớp hệ sinh thái sau kế thừa ở giai đoạn 7, để sản phẩm không chỉ nhân
được sang phân khúc và thế hệ tiếp theo mà còn mở được cho đối tác tích hợp
qua chuẩn liên thông, mở rộng được danh mục sản phẩm đa cổng khi người dùng
đồng ý, dùng được trí tuệ nhân tạo và phân tích dữ liệu có quản trị, hợp tác
được quốc tế mà không vi phạm pháp luật dữ liệu Việt Nam, và dừng được từng
sản phẩm con không còn hiệu quả mà không khóa nhà cung cấp. Thứ tự sáu bước
dưới đây là thứ tự phụ thuộc hệ sinh thái: chưa được người dùng đồng ý
chuyển cổng thì chưa mở danh mục đa cổng, chưa có môi trường thử và rà soát
đối tác thì chưa niêm yết ứng dụng đối tác, chưa liên thông chuẩn đo được
thì chưa hứa liên thông quốc gia, chưa quản trị được dữ liệu và rủi ro trí
tuệ nhân tạo thì chưa đưa hỗ trợ quyết định vào vận hành, chưa rõ pháp lý
chuyển dữ liệu ra nước ngoài thì chưa hợp tác quốc tế trên dữ liệu thật,
chưa có tiêu chí dừng sản phẩm con thì chưa mở rộng danh mục. Đây là lộ
trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày mở cổng tiếp
theo, ngày ra chợ ứng dụng đối tác, ngày liên thông chuẩn quốc tế hay ngày
đưa trí tuệ nhân tạo vào vận hành khi chưa có cơ sở vận hành thật nghiệm
thu, và không dùng giai đoạn 8 để hứa kèm tính năng P1 hoặc P2 trong phạm
vi hợp đồng P0, hay mở hệ sinh thái để lách điều kiện nghiệm thu của các
giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 8:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3153.md`,
chốt `docs/demo-gonogo-screenshots-dot3154.md` và rà soát ZZFAKE chỉ đọc
`docs/zzfake-verify-readonly-dot3152.md`. Residual dot-3153 kết luận chưa
residual nào đóng tại cơ sở `d9570ea55` và không có bằng chứng trực tiếp
mới nào trong các bản hợp nhất tới nền `caed3b9df` đóng thêm residual; kết
luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng
theo dot-3154, đồng thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật
ngay, trình diễn màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung
cấp như dữ liệu thật, hứa thông báo đẩy thời gian thực đã chứng minh trực
tiếp, và tuyên bố bản của cơ sở `d9570ea55` đã được kiểm tra trực tiếp. Số
pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng
vào giai đoạn 8, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu
P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4,
giai đoạn 5, giai đoạn 6 hay giai đoạn 7, không chứng minh dữ liệu nội trú
thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không
chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và
không chứng minh hệ sinh thái đối tác, liên thông chuẩn quốc tế hay trí tuệ
nhân tạo đã vận hành. Bốn residual dot-3153 phải nói thẳng trong mọi hồ sơ
hệ sinh thái giai đoạn 8: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà
cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời gian
thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend, tên
tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE
dot-3152 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu trước vận hành
thật, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên
cơ sở dữ liệu vận hành. Chưa đóng residual nào bằng bằng chứng trực tiếp
thì không mở khóa tuyên bố tương ứng trong hồ sơ danh mục đa cổng, hồ sơ
đối tác, hồ sơ liên thông, hồ sơ trí tuệ nhân tạo, hồ sơ hợp tác quốc tế
hay quyết định danh mục đầu tư ở bất kỳ bước giai đoạn 8 nào, dù pilot
trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 8 (điều kiện bắt đầu, thiếu một mục là chưa mở hệ
sinh thái và danh mục sản phẩm):** ít nhất một cơ sở vận hành thật đã thoát
giai đoạn 7 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; người dùng
đã đồng ý bằng văn bản việc chuyển sang cổng tiếp theo trước khi mở danh
mục đa cổng; bốn residual dot-3153 và năm tuyên bố NO-GO dot-3154 được ghi
nguyên văn vào hồ sơ hệ sinh thái; bảng phạm vi P0, P1, P2 kèm trạng thái
bằng chứng còn hiệu lực cho từng sản phẩm và từng đối tác; quy chế môi
trường thử, rà soát bảo mật đối tác, quản trị trí tuệ nhân tạo, chuyển dữ
liệu ra nước ngoài và tiêu chí dừng sản phẩm con có chủ sở hữu và điều kiện
dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ sơ giai đoạn 8 phải trung
thực theo Luật Đấu thầu 22/2023/QH15: không khai hệ sinh thái đối tác, liên
thông chuẩn quốc tế hay trí tuệ nhân tạo chưa nghiệm thu như đã vận hành,
không khai số pilot 99+1+0 thành kết quả hệ sinh thái, không khai residual
chưa đóng thành tính năng đã có.

| Bước giai đoạn 8 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 8.1 Danh mục sản phẩm đa cổng sau khi người dùng đồng ý | Toàn bộ P0-1 đến P0-10 là lõi không cắt bỏ cho từng cổng, P1-1 đến P1-8 và P2-1 đến P2-5 chỉ theo cổng và giai đoạn đã nghiệm thu; mẫu VNPT HIS nhiều mô hình cơ sở và hệ sinh thái ứng dụng người bệnh, Viettel HIS hệ sinh thái bệnh viện số từ tiếp nhận đến ra viện, FPT eHospital nhiều nhóm phần mềm liên thông nghiệp vụ | Danh mục sản phẩm ghi rõ từng cổng thuộc phạm vi nào, tính năng P0 bắt buộc, tính năng P1 và P2 tùy chọn và tính năng chưa có; cổng tiếp theo chỉ mở khi người dùng đồng ý bằng văn bản và cổng đầu tiên đã có biên bản nghiệm thu tương ứng; mỗi cổng mới có ma trận rà soát, sổ pilot và residual riêng, không mượn số 99+1+0 hay 461/461 mục của cổng quản trị để tuyên bố cho cổng khác; tài liệu này không nêu giá danh mục vì chưa có cơ sở chi phí kiểm chứng trong kho mã | Luật Đấu thầu 22/2023/QH15: không khai cổng chưa nghiệm thu, hệ sinh thái chưa vận hành hay số pilot 99+1+0 của cổng quản trị thành năng lực của danh mục đa cổng; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: từng cổng chạm hồ sơ bệnh án điện tử phải tự đáp ứng biểu mẫu, ký xác nhận và lưu trữ theo cơ sở triển khai; bản quyền mã nguồn và thư viện của từng cổng chưa rõ quyền phân phối thì không đưa cổng đó vào danh mục chào hàng | Người dùng cấp văn bản đồng ý chuyển cổng và thứ tự ưu tiên, bệnh viện cấp phạm vi từng cổng và đầu mối nghiệm thu; dừng mở danh mục đa cổng khi người dùng chưa đồng ý, khi cổng đầu tiên còn residual chặn tuyên bố tương ứng, hoặc khi hồ sơ danh mục mượn bằng chứng của cổng này cho cổng khác |
| 8.2 Hệ sinh thái đối tác và chợ ứng dụng tích hợp qua môi trường thử | P1-7 giao diện lập trình ứng dụng mở làm lõi đối tác, P0-7 và P0-8 cho giám sát, nhật ký và phân quyền khóa đối tác, P1-3 và P2-3 chỉ qua đối tác đã nghiệm thu; mẫu Epic giao diện lập trình ứng dụng mở kèm môi trường thử, chợ ứng dụng khám phá giải pháp và rà soát bảo mật trước niêm yết, FPT eHospital cổng dữ liệu mở và hệ sinh thái chuyển đổi số, Viettel HIS kiến trúc mở tích hợp linh hoạt | Đối tác chỉ phát triển trên môi trường thử dùng dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh, không chạm dữ liệu người bệnh thật trước khi ký thỏa thuận xử lý dữ liệu và đạt rà soát bảo mật; ứng dụng đối tác niêm yết kèm trạng thái bằng chứng thật, phạm vi dữ liệu truy cập, phiên bản giao diện và điều kiện thu hồi khóa; thu hồi khóa đối tác diễn tập được và ghi nhật ký; chứng nhận đối tác nội bộ không ghi là chứng nhận nhà nước | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: đối tác truy cập dữ liệu sức khỏe phải đúng mục đích, quyền tối thiểu, thỏa thuận xử lý dữ liệu, nhật ký kiểm toán và thu hồi quyền khi chấm dứt; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 cùng Nghị định 53/2022/NĐ-CP: ứng dụng đối tác phải tuân thủ cấp độ hệ thống đã xác định, tối thiểu cấp độ 3 theo quyết định đã ghi trong kho mã; Luật Đấu thầu 22/2023/QH15: không khai ứng dụng đối tác chưa nghiệm thu như tính năng đã có trong hồ sơ chào hàng | Bệnh viện cấp danh mục đối tác được phép, phạm vi dữ liệu từng đối tác và đầu mối rà soát bảo mật; dừng cấp khóa dữ liệu thật cho đối tác chưa đạt rà soát, dừng niêm yết ứng dụng chưa có bằng chứng tích hợp thật, dừng môi trường thử khi còn dữ liệu người bệnh thật không ẩn danh |
| 8.3 Liên thông chuẩn HL7 FHIR, DICOM và liên thông quốc gia | P1-3 tích hợp xét nghiệm, chẩn đoán hình ảnh và lưu trữ ảnh y tế, P1-7 giao diện lập trình ứng dụng mở, P2-3 liên thông hồ sơ sức khỏe điện tử và định danh người bệnh; mẫu Viettel HIS tuân thủ chuẩn thế giới HL7 FHIR, VNPT HIS chia sẻ bệnh án điện tử theo chuẩn HL7, FPT eHospital hệ thống trao đổi thông tin y tế, Epic giao diện chuẩn FHIR và giao diện chuẩn DICOM cho ảnh y tế | Liên thông thử trên dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh trước khi chạm dữ liệu thật; đối chiếu số bản ghi, mã danh mục, hồ sơ đã ký truy xuất được và báo cáo kỳ mẫu khớp nguồn sau liên thông; lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo trùng; chuẩn quốc tế đã áp dụng ghi rõ phiên bản và phạm vi tài nguyên đã nghiệm thu, phần chưa nghiệm thu ghi rõ là chưa vận hành | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT và Thông tư 33/2025/TT-BYT: liên thông không làm mất, sai lệch hoặc rút ngắn hạn lưu trữ hồ sơ bệnh án điện tử; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: dữ liệu liên thông phục vụ thanh toán vẫn phải đúng định dạng XML và danh mục hiệu lực; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: chia sẻ hồ sơ giữa cơ sở phải đúng mục đích, thỏa thuận chia sẻ và quyền của người bệnh theo quy định | Bệnh viện và cơ quan quản lý cấp cơ chế kết nối chính thức, danh mục chuẩn áp dụng và đầu mối nghiệm thu đối chiếu; dừng liên thông dữ liệu thật khi đối chiếu lệch chưa giải thích, hồ sơ đã ký không truy xuất được, hoặc cơ chế chia sẻ chính thức chưa ký |
| 8.4 Trí tuệ nhân tạo và phân tích dữ liệu có quản trị | P2-2 cảnh báo hỗ trợ quyết định và P2-4 phân tích dữ liệu nâng cao, dự báo nhu cầu làm lõi, P0-8 và P0-10 cho phân quyền và nghiệm thu với nhân viên thật; mẫu FPT eHospital hỗ trợ quyết định lâm sàng và trợ lý ảo, Viettel HIS lộ trình trí tuệ nhân tạo và dữ liệu lớn cho bệnh viện thông minh, Epic danh sách công việc cá nhân cho việc cần xử lý theo vai trò | Trí tuệ nhân tạo chỉ hỗ trợ, người có chuyên môn quyết định cuối cùng và ghi nhận chấp nhận hay bác bỏ gợi ý; nội dung cảnh báo được hội đồng chuyên môn của bệnh viện phê duyệt trước vận hành; sai số, cảnh báo sai và cảnh báo bỏ sót đo trên dữ liệu vận hành thật đủ dài và đủ sạch, chưa đo được thì ghi chưa đo; không huấn luyện mô hình trên dữ liệu người bệnh thật ngoài thỏa thuận đã ký và số dòng ZZFAKE trong dữ liệu huấn luyện, dữ liệu đo bằng 0 | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 Điều 30 và Nghị định 356/2025/NĐ-CP: xử lý dữ liệu cá nhân bằng trí tuệ nhân tạo và dữ liệu lớn phải đúng mục đích, tối thiểu cần thiết, bảo mật, xác thực, kiểm soát truy cập, phân loại rủi ro và thông báo xử lý tự động theo quy định còn hiệu lực khi triển khai; Luật Khám bệnh, chữa bệnh 15/2023/QH15: gợi ý trí tuệ nhân tạo không thay trách nhiệm chuyên môn của người hành nghề và không ghi vào hồ sơ như quyết định của bác sĩ khi chưa được bác sĩ xác nhận; dùng nền tảng trí tuệ nhân tạo đặt ngoài Việt Nam xử lý dữ liệu cá nhân thu thập tại Việt Nam phải xét nghĩa vụ chuyển dữ liệu ra nước ngoài ở bước 8.5 trước khi dùng | Bệnh viện cấp hội đồng chuyên môn phê duyệt nội dung, phạm vi dữ liệu được xử lý và tiêu chí dừng khi cảnh báo sai vượt ngưỡng đã ký; dừng đưa trí tuệ nhân tạo vào vận hành khi chưa phê duyệt chuyên môn, sai số chưa đo, dữ liệu huấn luyện chưa rõ quyền sử dụng, hoặc gợi ý được trình bày như quyết định lâm sàng đã xác nhận |
| 8.5 Bản địa hóa và hợp tác quốc tế, xuất khẩu phần mềm | Toàn bộ P0, P1, P2 ở mức bản địa hóa ngôn ngữ, danh mục, biểu mẫu và quy trình theo thị trường đích sau khi đã nghiệm thu tại Việt Nam; mẫu VNPT HIS nhiều mô hình cơ sở và lưu trữ đám mây, Viettel HIS hỗ trợ kỹ thuật tại chỗ phủ rộng, FPT eHospital tùy biến quy trình theo từng bệnh viện, Epic chợ ứng dụng và chương trình nhà cung cấp cho đối tác quốc tế | Bản địa hóa ghi rõ ngôn ngữ, danh mục, biểu mẫu và văn bản pháp lý của thị trường đích đã rà soát, phần chưa rà soát ghi rõ là chưa sẵn sàng; dữ liệu người bệnh Việt Nam không chuyển ra nước ngoài và không cho truy cập từ nước ngoài trước khi hoàn thành hồ sơ, thỏa thuận và biện pháp bảo vệ theo pháp luật Việt Nam còn hiệu lực; hợp tác quốc tế không kèm tuyên bố tuân thủ pháp luật nước đích khi chưa có rà soát tại nước đó; tài liệu này không nêu thị trường đích, doanh thu xuất khẩu hay số khách hàng quốc tế vì chưa có cơ sở kiểm chứng trong kho mã | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: chuyển dữ liệu cá nhân ra nước ngoài, gồm dùng nền tảng đặt ngoài Việt Nam xử lý dữ liệu thu thập tại Việt Nam, phải lập hồ sơ đánh giá tác động và thực hiện nghĩa vụ thông báo, nộp hồ sơ theo thời hạn quy định còn hiệu lực khi triển khai; Luật An ninh mạng 24/2018/QH14 và Nghị định 53/2022/NĐ-CP: lưu trữ dữ liệu và đặt hệ thống thông tin tại Việt Nam theo phạm vi áp dụng đã xác định; Luật Đấu thầu 22/2023/QH15 và pháp luật thị trường đích: không khai năng lực, chứng nhận hay khách hàng quốc tế chưa có thật | Đối tác quốc tế cấp yêu cầu pháp lý thị trường đích, vị trí lưu trữ dữ liệu và đầu mối rà soát tuân thủ; dừng hợp tác trên dữ liệu thật khi hồ sơ chuyển dữ liệu ra nước ngoài chưa hoàn thành, vị trí lưu trữ chưa rõ, hoặc hồ sơ chào hàng chứa tuyên bố tuân thủ chưa rà soát |
| 8.6 Quản trị danh mục đầu tư sản phẩm và thoái lui từng sản phẩm con | Toàn bộ P0, P1, P2 ở mức quyết định đầu tư tiếp, đóng băng tính năng mới hoặc thoái lui từng sản phẩm con theo trạng thái bằng chứng; mẫu Epic chợ ứng dụng niêm yết kèm trạng thái kết nối thật, FPT eHospital nhiều nhóm phần mềm liên thông nghiệp vụ, VNPT HIS hệ sinh thái ứng dụng quanh lõi quản trị | Quyết định danh mục dựa trên số đo vận hành thật gồm sự cố mức chặn, cam kết mức dịch vụ các kỳ, lỗi tích hợp đối tác, hài lòng và chi phí duy trì đối chiếu nguồn, chưa đo được thì ghi chưa đo; sản phẩm con thoái lui có lịch thông báo, hỗ trợ chuyển đổi, xuất toàn bộ dữ liệu và hồ sơ đã ký theo định dạng dùng được kiểm chứng trước bàn giao; bệnh viện truy xuất được hồ sơ đã ký sau bàn giao và thu hồi khóa truy cập ghi nhật ký; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được | Thông tư 33/2025/TT-BYT: thoái lui sản phẩm con không xóa hoặc mất hồ sơ trước hạn lưu trữ theo loại hồ sơ; Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23: chữ ký số hồ sơ đã ký phải kiểm tra được sau bàn giao; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: bàn giao, xóa hoặc lưu trữ tiếp dữ liệu cá nhân theo thỏa thuận đã ký và ghi nhật ký; Luật Đấu thầu 22/2023/QH15: không che quyết định thoái lui hay residual chưa đóng khỏi hồ sơ năng lực khi khách hàng là cơ sở công lập | Ban điều hành cấp tiêu chí đầu tư, đóng băng và thoái lui từng sản phẩm con cùng chủ sở hữu quyết định; dừng mở rộng danh mục khi sản phẩm con hiện hữu còn sự cố mức chặn chưa xử lý, số đo danh mục chưa đối chiếu nguồn, hoặc thoái lui chưa kiểm chứng xuất dữ liệu và truy xuất hồ sơ đã ký |

- Giai đoạn 8 không tạo quyền tuyên bố mới: danh mục đa cổng không thành
  hệ thống bệnh viện trọn gói khi từng cổng chưa nghiệm thu riêng, chợ ứng
  dụng đối tác không thành chứng nhận nhà nước, liên thông chuẩn quốc tế
  không thành liên thông quốc gia khi cơ chế chính thức chưa ký, trí tuệ
  nhân tạo không thành quyết định lâm sàng, hợp tác quốc tế không thành
  tuân thủ pháp luật nước đích khi chưa rà soát tại nước đó.
- Điều kiện thoát giai đoạn: danh mục đa cổng sau khi người dùng đồng ý,
  hệ sinh thái đối tác qua môi trường thử, liên thông chuẩn HL7 FHIR và
  DICOM, trí tuệ nhân tạo có quản trị, bản địa hóa hợp tác quốc tế và quản
  trị danh mục đầu tư kèm thoái lui sản phẩm con đều đã dùng thật tại ít
  nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai
  bên ký; residual dot-3153 liên quan tới tuyên bố hệ sinh thái đã đóng
  bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO
  dot-3154. Thiếu một điều kiện này thì giai đoạn 8 chưa thoát, dù pilot
  trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 9 — Sức khỏe dân số, y tế dự phòng và chăm sóc theo giá trị gắn Sổ sức khỏe điện tử

Giai đoạn 9 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 9
là lớp sức khỏe dân số sau hệ sinh thái ở giai đoạn 8, để sản phẩm không chỉ
mở được cho đối tác và liên thông chuẩn mà còn quản trị được một quần thể
người bệnh theo thời gian: liên thông Sổ sức khỏe điện tử qua cơ chế chính
thức, quản lý bệnh mạn tính, sàng lọc và tiêm chủng dự phòng, phân tầng
nguy cơ để đội chăm sóc can thiệp đúng người, đo chất lượng và kết quả điều
trị thay vì chỉ đếm lượt khám, ký hợp đồng dựa trên kết quả khi cơ chế thanh
toán cho phép, và dùng dữ liệu thứ cấp cho quản trị, nghiên cứu mà không
vượt mục đích đã thỏa thuận. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc
dân số: chưa liên thông chính thức và chưa rõ định danh người bệnh thì chưa
quản lý quần thể, chưa có danh sách bệnh mạn tính và lịch dự phòng sạch thì
chưa phân tầng nguy cơ, chưa đo được chất lượng và kết quả trên dữ liệu thật
thì chưa ký hợp đồng dựa trên kết quả, chưa phân loại và quản trị dữ liệu
thứ cấp thì chưa chia sẻ cho nghiên cứu hay cấp vùng. Đây là lộ trình phụ
thuộc, không phải cam kết ngày tháng; không hứa ngày nối Sổ sức khỏe điện tử
hay VNeID, ngày mở quản lý bệnh mạn tính, ngày phân tầng nguy cơ bằng trí
tuệ nhân tạo hay ngày thanh toán theo giá trị khi chưa có cơ sở vận hành thật
nghiệm thu, và không dùng giai đoạn 9 để hứa kèm tính năng P1 hoặc P2 trong
phạm vi hợp đồng P0, hay dùng chỉ số dân số để lách điều kiện nghiệm thu của
các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 9:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3165.md`,
chốt `docs/demo-gonogo-screenshots-dot3166.md` và rà soát ZZFAKE chỉ đọc
`docs/zzfake-verify-readonly-dot3158.md`. Residual dot-3165 kết luận chưa
residual nào đóng tại cơ sở `73ccf4323` và không có bằng chứng trực tiếp
mới nào trong các bản hợp nhất tới nền `e39095e47` đóng thêm residual; kết
luận hiện hành vẫn là GO có điều kiện để trình diễn trực tiếp sáu chặng
theo dot-3166, đồng thời NO-GO năm tuyên bố: pilot đạt tuyệt đối, dùng thật
ngay, trình diễn màn phụ thuộc dịch vụ thanh toán hoặc danh mục nhà cung
cấp như dữ liệu thật, hứa thông báo đẩy thời gian thực đã chứng minh trực
tiếp, và tuyên bố bản của cơ sở `73ccf4323` đã được kiểm tra trực tiếp trọn
vòng. Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải
cổng vào giai đoạn 9, không thay biên bản UAT giai đoạn 1, không thay nghiệm
thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn
4, giai đoạn 5, giai đoạn 6, giai đoạn 7 hay giai đoạn 8, không chứng minh dữ
liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một
cổng, không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản
hiện hành và không chứng minh liên thông Sổ sức khỏe điện tử, quản lý bệnh
mạn tính, phân tầng nguy cơ hay thanh toán theo giá trị đã vận hành. Bốn
residual dot-3165 phải nói thẳng trong mọi hồ sơ sức khỏe dân số giai đoạn
9: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội
trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực
tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung
Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3158 chỉ là lớp an toàn chỉ
đọc cho bước dọn dữ liệu mẫu trước vận hành thật, chưa phải lần dọn thật và
chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng
residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng
trong hồ sơ liên thông Sổ sức khỏe điện tử, hồ sơ quản lý bệnh mạn tính, hồ
sơ phân tầng nguy cơ, hồ sơ chỉ số chất lượng, hồ sơ hợp đồng dựa trên kết
quả hay hồ sơ dữ liệu thứ cấp ở bất kỳ bước giai đoạn 9 nào, dù pilot trình
diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 9 (điều kiện bắt đầu, thiếu một mục là chưa mở sức
khỏe dân số và chăm sóc theo giá trị):** ít nhất một cơ sở vận hành thật đã
thoát giai đoạn 8 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn
residual dot-3165 và năm tuyên bố NO-GO dot-3166 được ghi nguyên văn vào hồ
sơ sức khỏe dân số; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn
hiệu lực cho từng quần thể, từng chương trình dự phòng và từng chỉ số kết
quả; cơ chế liên thông Sổ sức khỏe điện tử chính thức, quy chế quản lý bệnh
mạn tính và sàng lọc, quản trị phân tầng nguy cơ, bộ chỉ số chất lượng và
kết quả, nguyên tắc hợp đồng dựa trên kết quả và quy chế dữ liệu thứ cấp có
chủ sở hữu chuyên môn và điều kiện dừng đã ký. Nếu khách hàng là cơ sở công
lập, hồ sơ giai đoạn 9 phải trung thực theo Luật Đấu thầu 22/2023/QH15:
không khai liên thông Sổ sức khỏe điện tử, quản lý bệnh mạn tính, phân tầng
nguy cơ hay thanh toán theo giá trị chưa nghiệm thu như đã vận hành, không
khai số pilot 99+1+0 thành kết quả sức khỏe dân số, không khai residual chưa
đóng thành tính năng đã có.

| Bước giai đoạn 9 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 9.1 Liên thông Sổ sức khỏe điện tử và giấy tờ y tế điện tử qua cơ chế chính thức | P1-3 tích hợp cận lâm sàng và P2-3 liên thông hồ sơ sức khỏe điện tử, định danh người bệnh làm lõi, P0-5 ký số và P0-8 phân quyền, nhật ký cho từng lần cập nhật, liên thông; mẫu VNPT HIS ứng dụng người bệnh và chia sẻ bệnh án điện tử theo chuẩn HL7, Viettel HIS hồ sơ bệnh án điện tử và lịch hẹn khám, FPT eHospital bệnh án điện tử và trao đổi thông tin y tế, Epic giao diện chuẩn FHIR theo phê duyệt của từng cơ sở | Chỉ liên thông qua cơ chế chính thức được cơ quan quản lý và bệnh viện phê duyệt, thử trên dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh trước khi chạm dữ liệu thật; đối chiếu số bản ghi tạo lập, kiểm tra, ký số, cập nhật và liên thông khớp nguồn, lỗi tra cứu được tới từng bản ghi và gửi lại không tạo trùng; giấy tờ điện tử như phiếu chuyển cơ sở, phiếu hẹn khám lại chỉ hiển thị khi đáp ứng điều kiện giá trị pháp lý và phạm vi sử dụng, phần chưa được phê duyệt ghi rõ là chưa vận hành; không tuyên bố đã nối VNeID khi cơ chế kết nối chính thức chưa ký và chưa nghiệm thu | Quyết định 3622/QĐ-BYT ngày 23/11/2026 về Kế hoạch triển khai Nền tảng Sổ sức khỏe điện tử, Quyết định 3675/QĐ-BYT ngày 27/11/2026 về sử dụng Sổ sức khỏe điện tử và tiện ích y tế trên VNeID, Quyết định 31/QĐ-BYT ngày 06/01/2026 về khai thác dữ liệu Sổ sức khỏe điện tử thay giấy tờ: cơ sở khai thác, tra cứu qua hệ thống đã kết nối, chia sẻ và phân quyền, đúng mục đích khám chữa bệnh, sau khám chữa bệnh phải tạo lập, kiểm tra, ký số dữ liệu thuộc phạm vi phải ký, cập nhật và liên thông từ hệ thống nguồn; Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69 cùng Thông tư 13/2025/TT-BYT: liên thông không làm sai lệch hồ sơ bệnh án điện tử; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: khai thác thông tin sức khỏe phải đúng mục đích, quyền tối thiểu và ghi nhật ký | Bệnh viện và cơ quan quản lý cấp cơ chế kết nối chính thức, phạm vi dữ liệu liên thông, đầu mối đối chiếu và xử lý sự cố đồng bộ; dừng liên thông dữ liệu thật khi cơ chế chính thức chưa ký, đối chiếu lệch chưa giải thích, hồ sơ đã ký không truy xuất được, hoặc hồ sơ chào hàng tuyên bố đã nối VNeID chưa nghiệm thu |
| 9.2 Quản lý bệnh mạn tính, sàng lọc, tiêm chủng và nhắc hẹn dự phòng | P1-1 đăng ký, hàng đợi và nhắc hẹn, P1-2 kênh người bệnh, P2-1 khám từ xa và P2-2 cảnh báo hỗ trợ quyết định làm lõi chương trình, P0-10 đào tạo và nghiệm thu với nhân viên thật; mẫu FPT eHospital đăng ký khám qua ứng dụng, hàng đợi thông minh và trợ lý ảo, Viettel HIS lịch hẹn khám và hàng đợi, VNPT HIS ứng dụng người bệnh đặt lịch, nhắc lịch và thông báo kết quả, Epic danh sách công việc theo vai trò cho việc cần xử lý | Mỗi chương trình bệnh mạn tính, sàng lọc hay tiêm chủng có danh sách quần thể, tiêu chí đưa vào và loại ra, lịch nhắc hẹn và trạng thái hoàn thành đối chiếu được với hồ sơ nguồn; nhắc hẹn chỉ gửi qua kênh người bệnh đã đồng ý và ghi nhật ký, người bệnh từ chối nhắc thì dừng nhắc chương trình đó; kết quả sàng lọc bất thường có đường chuyển khám và người chịu trách nhiệm theo dõi, không để kết quả treo không chủ; tỷ lệ hoàn thành, bỏ hẹn và mất theo dõi đo theo kỳ trên dữ liệu thật, chưa đo được thì ghi chưa đo và số dòng ZZFAKE trong danh sách quần thể bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15: khám sức khỏe, sàng lọc và quản lý bệnh mạn tính phải đúng phạm vi chuyên môn của cơ sở và người hành nghề, kết quả bất thường phải được tư vấn, chuyển khám theo quy định; Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12 và Nghị định 104/2016/NĐ-CP về tiêm chủng: lịch tiêm, đối tượng tiêm và ghi nhận tiêm chủng theo quy định còn hiệu lực khi triển khai; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: nhắc hẹn và theo dõi sức khỏe phải đúng mục đích, có căn cứ đồng ý hoặc căn cứ pháp lý khác, tôn trọng quyền từ chối của người bệnh | Bệnh viện cấp danh mục chương trình, tiêu chí quần thể, phác đồ theo dõi, kênh nhắc hẹn được phép và đội chịu trách nhiệm từng chương trình; dừng mở chương trình khi chưa có chủ sở hữu chuyên môn, danh sách quần thể còn dòng ZZFAKE, kết quả sàng lọc bất thường chưa có đường chuyển khám, hoặc nhắc hẹn gửi tới người bệnh chưa đồng ý |
| 9.3 Phân tầng nguy cơ dân số và danh sách can thiệp có quản trị | P2-2 cảnh báo hỗ trợ quyết định, P2-4 phân tích dữ liệu nâng cao, dự báo nhu cầu và trí tuệ nhân tạo có quản trị ở bước 8.4 làm lõi, P0-8 phân quyền và nhật ký cho từng danh sách can thiệp; mẫu Epic phân tích dữ liệu và quản lý sức khỏe dân số, Oracle Health nền tảng dữ liệu y tế hợp nhất nhiều môi trường chăm sóc, FPT eHospital hỗ trợ quyết định lâm sàng, Viettel HIS lộ trình trí tuệ nhân tạo và dữ liệu lớn | Phân tầng nguy cơ chỉ hỗ trợ ưu tiên can thiệp, người có chuyên môn quyết định cuối cùng và ghi nhận chấp nhận hay bác bỏ gợi ý; tiêu chí phân tầng được hội đồng chuyên môn của bệnh viện phê duyệt, kiểm tra sai lệch theo nhóm tuổi, giới, khoa và cơ sở trên dữ liệu thật, chưa đo được thì ghi chưa đo; danh sách can thiệp truy vết được tới bản ghi nguồn, không tự gộp hồ sơ người bệnh trùng định danh; không huấn luyện mô hình trên dữ liệu người bệnh thật ngoài thỏa thuận đã ký và số dòng ZZFAKE trong dữ liệu huấn luyện, dữ liệu đo bằng 0 | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 Điều 30 và Nghị định 356/2025/NĐ-CP: xử lý dữ liệu sức khỏe bằng trí tuệ nhân tạo và dữ liệu lớn phải đúng mục đích, tối thiểu cần thiết, phân loại rủi ro, thông báo xử lý tự động và kiểm soát truy cập theo quy định còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15: điểm nguy cơ không thay chẩn đoán, không ghi vào hồ sơ như quyết định của bác sĩ khi chưa được bác sĩ xác nhận và không dùng để từ chối khám chữa bệnh; Luật Dữ liệu 60/2024/QH15, Nghị định 165/2025/NĐ-CP và Quyết định 20/2025/QĐ-TTg: phân loại dữ liệu dân số thành dữ liệu cốt lõi, dữ liệu quan trọng hoặc dữ liệu khác theo danh mục và ngưỡng còn hiệu lực trước khi xử lý quy mô lớn | Bệnh viện cấp hội đồng chuyên môn phê duyệt tiêu chí phân tầng, phạm vi dữ liệu được xử lý, ngưỡng dừng khi sai lệch vượt mức đã ký và đội can thiệp từng nhóm nguy cơ; dừng phân tầng khi chưa phê duyệt chuyên môn, sai lệch chưa đo, định danh người bệnh còn trùng chưa xử lý, hoặc điểm nguy cơ được trình bày như chẩn đoán đã xác nhận |
| 9.4 Chỉ số chất lượng, kết quả điều trị và trải nghiệm người bệnh | P1-6 báo cáo và bảng điều hành, P2-4 phân tích dữ liệu nâng cao và P2-5 chi phí ca bệnh làm lõi đo lường, P0-10 nghiệm thu với nhân viên thật cho từng chỉ số; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu y tế hợp nhất cho phân tích, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mỗi chỉ số chất lượng, kết quả điều trị và trải nghiệm người bệnh có định nghĩa tử số, mẫu số, kỳ đo, nguồn dữ liệu và người phê duyệt, đối chiếu khớp báo cáo nguồn kỳ mẫu và truy vết được tới bản ghi gốc; chỉ số chưa đủ dữ liệu thật, chưa đủ dài hoặc chưa sạch thì ghi chưa đo, không nội suy thành đạt; khảo sát trải nghiệm người bệnh ghi rõ tỷ lệ phản hồi và không dùng điểm hài lòng thay kết quả điều trị; số dòng ZZFAKE trong dữ liệu đo bằng 0 và thay đổi định nghĩa chỉ số có lịch sử, không sửa ngược kỳ đã công bố | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 13/2025/TT-BYT, Thông tư 33/2025/TT-BYT: chỉ số rút từ hồ sơ bệnh án điện tử không làm sai lệch hồ sơ gốc và hồ sơ lưu trữ vẫn truy xuất được theo hạn lưu trữ; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: báo cáo dân số phải ẩn danh hoặc tổng hợp đúng mục đích, nhóm nhỏ có nguy cơ lộ danh tính phải gộp hoặc ẩn theo quy chế đã ký; Luật Đấu thầu 22/2023/QH15: không khai chỉ số chất lượng chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số, định nghĩa từng chỉ số, kỳ báo cáo, đầu mối chuyên môn và quản lý chất lượng phê duyệt; dừng công bố chỉ số khi định nghĩa chưa ký, số liệu chưa đối chiếu nguồn, nhóm báo cáo quá nhỏ lộ danh tính, hoặc chỉ số chưa đo bị ghi là đạt |
| 9.5 Hợp đồng dựa trên kết quả và thanh toán theo giá trị có điều kiện | Toàn bộ P0 là lõi không cắt bỏ, P1-6 báo cáo, P2-4 phân tích và P2-5 chi phí ca bệnh làm lõi đo kết quả và chi phí, chỉ áp dụng khi cơ chế thanh toán chính thức cho phép; mẫu Epic và Oracle Health phân tích dân số, kết quả cho chương trình chăm sóc theo giá trị, FPT eHospital và Viettel HIS quản lý bảo hiểm y tế, viện phí cho nhà quản lý | Hợp đồng dựa trên kết quả chỉ ký khi chỉ số kết quả ở bước 9.4 đã đo được trên dữ liệu thật đủ dài, đường cơ sở và cách điều chỉnh rủi ro được hai bên ký trước, cơ chế thanh toán của bảo hiểm y tế hoặc bên chi trả cho phép bằng văn bản; không hứa tiết kiệm, không hứa mức thanh toán và không ghi doanh thu dự kiến trong tài liệu này vì chưa có cơ sở kiểm chứng trong kho mã; tranh chấp số liệu giải quyết bằng truy vết tới bản ghi nguồn và kiểm toán độc lập theo thỏa thuận, chỉ số bị thao túng hoặc chọn lọc quần thể có lợi phải bị phát hiện qua đối chiếu mẫu số | Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP và Quyết định 130/QĐ-BYT: thanh toán bảo hiểm y tế vẫn theo định dạng, danh mục và cơ chế giám định còn hiệu lực, hợp đồng nội bộ không thay quy định thanh toán của quỹ; Luật Khám bệnh, chữa bệnh 15/2023/QH15: cơ chế trả theo kết quả không được làm giảm chỉ định cần thiết, từ chối người bệnh nặng hay ghi hồ sơ sai lệch để đạt chỉ số; Luật Đấu thầu 22/2023/QH15 và quy định hóa đơn điện tử hiện hành: phạm vi, nghiệm thu và hóa đơn của hợp đồng kết quả phải trung thực, tách bạch phần đã nghiệm thu và phần chưa nghiệm thu | Bệnh viện và bên chi trả cấp cơ chế thanh toán chính thức, bộ chỉ số kết quả, đường cơ sở, cách điều chỉnh rủi ro và đầu mối kiểm toán; dừng ký hợp đồng dựa trên kết quả khi cơ chế thanh toán chưa cho phép, chỉ số chưa đo được, đường cơ sở chưa ký, hoặc điều khoản khuyến khích chọn lọc người bệnh nhẹ, bỏ người bệnh nặng |
| 9.6 Quản trị dữ liệu thứ cấp, chia sẻ cấp vùng và nghiên cứu có đạo đức | P1-7 giao diện lập trình ứng dụng mở, P2-3 liên thông hồ sơ sức khỏe điện tử và P2-4 phân tích dữ liệu nâng cao làm lõi chia sẻ, P0-7 sao lưu, giám sát và P0-8 phân quyền, nhật ký cho từng lần cấp dữ liệu; mẫu Epic giao diện chuẩn FHIR và môi trường thử đối tác, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital cổng dữ liệu mở và trao đổi thông tin y tế, VNPT HIS chia sẻ dữ liệu giữa các bệnh viện trong cùng hệ thống | Dữ liệu thứ cấp chỉ cấp theo thỏa thuận ghi rõ mục đích, phạm vi, thời hạn, ẩn danh hoặc giả danh, cấm tái định danh và điều kiện thu hồi, hủy dữ liệu khi hết hạn; chia sẻ cấp vùng đối chiếu số bản ghi, mã danh mục và hồ sơ đã ký truy xuất được, lỗi tra cứu tới từng bản ghi và gửi lại không tạo trùng; nghiên cứu trên dữ liệu người bệnh chỉ chạy khi có phê duyệt đạo đức và căn cứ pháp lý theo quy định còn hiệu lực, kết quả nghiên cứu không ghi ngược vào hồ sơ người bệnh khi chưa được bác sĩ xác nhận; nhật ký cấp dữ liệu, truy cập và thu hồi kiểm tra được, số dòng ZZFAKE trong dữ liệu chia sẻ, dữ liệu nghiên cứu bằng 0 | Luật Dữ liệu 60/2024/QH15, Nghị định 165/2025/NĐ-CP và Quyết định 20/2025/QĐ-TTg: phân loại dữ liệu cốt lõi, dữ liệu quan trọng và dữ liệu khác, quản trị, bảo vệ và xử lý chuyển dữ liệu xuyên biên giới theo danh mục, ngưỡng và hồ sơ còn hiệu lực; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm, dùng cho nghiên cứu, phân tích phải đúng mục đích, tối thiểu cần thiết, ẩn danh khi có thể và tôn trọng quyền của chủ thể dữ liệu; quy định đạo đức nghiên cứu y sinh còn hiệu lực tại thời điểm triển khai và Luật Khám bệnh, chữa bệnh 15/2023/QH15: nghiên cứu không thay trách nhiệm chuyên môn, không làm sai lệch hồ sơ bệnh án; chuyển dữ liệu ra nước ngoài vẫn theo hồ sơ đánh giá tác động ở bước 8.5 | Bệnh viện, cơ quan quản lý cấp vùng và đơn vị nghiên cứu cấp thỏa thuận chia sẻ, phê duyệt đạo đức, phạm vi dữ liệu, thời hạn và đầu mối thu hồi; dừng cấp dữ liệu thứ cấp khi mục đích chưa rõ, ẩn danh chưa kiểm chứng, phê duyệt đạo đức chưa có, phân loại dữ liệu chưa xong, hoặc bên nhận dữ liệu tái định danh, dùng ngoài mục đích đã ký |

- Giai đoạn 9 không tạo quyền tuyên bố mới: liên thông Sổ sức khỏe điện tử
  không thành đã nối VNeID khi cơ chế chính thức chưa nghiệm thu, quản lý
  bệnh mạn tính không thành chăm sóc trọn đời khi chương trình chưa vận hành
  thật, phân tầng nguy cơ không thành chẩn đoán, chỉ số chất lượng không
  thành chứng nhận chất lượng, hợp đồng dựa trên kết quả không thành cam kết
  tiết kiệm hay thanh toán theo giá trị của quỹ bảo hiểm y tế, chia sẻ dữ
  liệu thứ cấp không thành quyền sở hữu dữ liệu người bệnh.
- Điều kiện thoát giai đoạn: liên thông Sổ sức khỏe điện tử qua cơ chế chính
  thức, quản lý bệnh mạn tính, sàng lọc, tiêm chủng và nhắc hẹn dự phòng,
  phân tầng nguy cơ dân số có quản trị, chỉ số chất lượng, kết quả điều trị
  và trải nghiệm người bệnh, hợp đồng dựa trên kết quả có điều kiện và quản
  trị dữ liệu thứ cấp, chia sẻ cấp vùng, nghiên cứu có đạo đức đều đã dùng
  thật tại ít nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do
  được hai bên ký; residual dot-3165 liên quan tới tuyên bố sức khỏe dân số
  đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo
  NO-GO dot-3166. Thiếu một điều kiện này thì giai đoạn 9 chưa thoát, dù
  pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 10 — Chăm sóc tại nhà, bệnh viện ảo và liên tục chăm sóc ngoài cơ sở

Giai đoạn 10 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 10
là lớp liên tục chăm sóc sau sức khỏe dân số ở giai đoạn 9, để sản phẩm không
chỉ quản trị được quần thể trong cơ sở mà còn giữ được một đợt chăm sóc trọn
vẹn khi người bệnh rời cơ sở: kế hoạch chăm sóc sau xuất viện có chủ sở hữu,
theo dõi chỉ số tại nhà bằng thiết bị y tế kết nối đạt chuẩn lưu hành, khám
chữa bệnh từ xa và hội chẩn từ xa trong danh mục được phép, phục hồi chức
năng và chăm sóc giảm nhẹ tại nhà, điều phối chuyển tuyến và cấp cứu khi tình
trạng xấu đi, và quản trị an toàn cho mọi chăm sóc diễn ra ngoài tường cơ sở.
Thứ tự sáu bước dưới đây là thứ tự phụ thuộc liên tục chăm sóc: chưa có kế
hoạch chăm sóc sau xuất viện và người chịu trách nhiệm thì chưa đưa người
bệnh về nhà theo dõi, chưa rõ thiết bị, ngưỡng cảnh báo và đường leo thang
thì chưa theo dõi từ xa, chưa thuộc danh mục bệnh được khám chữa bệnh từ xa
và chưa đủ điều kiện cơ sở thì chưa mở bệnh viện ảo, chưa có đội tại nhà và
quy chế an toàn thì chưa mở phục hồi chức năng, chăm sóc giảm nhẹ tại nhà.
Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày mở
bệnh viện ảo, ngày nối thiết bị đo tại nhà, ngày chăm sóc tại nhà hay ngày
thanh toán bảo hiểm y tế cho chăm sóc ngoài cơ sở khi chưa có cơ sở vận hành
thật nghiệm thu, và không dùng giai đoạn 10 để hứa kèm tính năng P1 hoặc P2
trong phạm vi hợp đồng P0, hay dùng chăm sóc tại nhà để lách điều kiện nghiệm
thu của các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 10:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3173.md`,
chốt `docs/demo-gonogo-screenshots-dot3174.md` và rà soát ZZFAKE chỉ đọc
`docs/zzfake-verify-readonly-dot3176.md`. Residual dot-3173 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `bef37a360` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3174, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố final12 đạt toàn bộ
hay bản của cơ sở `e39095e47` đã được kiểm tra trực tiếp trọn vòng. Số pilot
99+1+0 là bằng chứng trình diễn của cổng quản trị, không phải cổng vào giai
đoạn 10, không thay biên bản UAT giai đoạn 1, không thay nghiệm thu P1 giai
đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai đoạn 4, giai đoạn
5, giai đoạn 6, giai đoạn 7, giai đoạn 8 hay giai đoạn 9, không chứng minh dữ
liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một
cổng, không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản
hiện hành và không chứng minh chăm sóc tại nhà, bệnh viện ảo, theo dõi chỉ số
từ xa hay điều phối cấp cứu đã vận hành. Bốn residual dot-3173 phải nói thẳng
trong mọi hồ sơ chăm sóc ngoài cơ sở giai đoạn 10: vòng 11 còn PASS* vì thiếu
định nghĩa dữ liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát,
thông báo thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực
phía backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật.
Rà soát ZZFAKE dot-3176 chỉ là lớp an toàn chỉ đọc cho bước dọn dữ liệu mẫu
trước vận hành thật, còn khe hở hình thức chưa đóng, chưa phải lần dọn thật
và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa
đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương
ứng trong hồ sơ kế hoạch chăm sóc sau xuất viện, hồ sơ theo dõi từ xa, hồ sơ
bệnh viện ảo, hồ sơ phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, hồ sơ
điều phối chuyển tuyến và cấp cứu hay hồ sơ an toàn chăm sóc ngoài cơ sở ở
bất kỳ bước giai đoạn 10 nào, dù pilot trình diễn ghi 99+1+0 và ma trận rà
soát ghi 461/461 mục.

**Cổng vào giai đoạn 10 (điều kiện bắt đầu, thiếu một mục là chưa mở chăm sóc
tại nhà và bệnh viện ảo):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn
9 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn residual dot-3173 và
năm tuyên bố NO-GO dot-3174 được ghi nguyên văn vào hồ sơ chăm sóc ngoài cơ
sở; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho từng
đợt chăm sóc tại nhà, từng loại thiết bị kết nối và từng bệnh thuộc danh mục
khám chữa bệnh từ xa; quy chế kế hoạch chăm sóc sau xuất viện, quy chế theo
dõi từ xa và ngưỡng cảnh báo, điều kiện tổ chức khám chữa bệnh từ xa, quy chế
phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, quy trình điều phối chuyển
tuyến và cấp cứu, quy chế an toàn chăm sóc ngoài cơ sở có chủ sở hữu chuyên
môn và điều kiện dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ sơ giai
đoạn 10 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không khai chăm sóc
tại nhà, bệnh viện ảo, theo dõi từ xa hay điều phối cấp cứu chưa nghiệm thu
như đã vận hành, không khai số pilot 99+1+0 thành kết quả liên tục chăm sóc,
không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 10 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 10.1 Kế hoạch chăm sóc sau xuất viện và liên tục chăm sóc có chủ sở hữu | P1-1 đăng ký, hàng đợi và nhắc hẹn, P1-2 kênh người bệnh, P2-3 liên thông hồ sơ sức khỏe điện tử làm lõi liên tục, P0-5 ký số và P0-8 phân quyền, nhật ký cho từng kế hoạch chăm sóc; mẫu VNPT HIS ứng dụng người bệnh đặt lịch, nhắc lịch và thông báo kết quả, Viettel HIS lịch hẹn khám và hàng đợi, FPT eHospital đăng ký khám qua ứng dụng, Epic danh sách công việc theo vai trò cho việc cần xử lý sau xuất viện | Mỗi đợt chăm sóc sau xuất viện có kế hoạch ghi rõ chẩn đoán, thuốc, lịch tái khám, dấu hiệu cảnh báo, người chịu trách nhiệm và kênh liên lạc, được bác sĩ ký và người bệnh hoặc người chăm sóc xác nhận đã hiểu; việc cần xử lý sau xuất viện truy vết được tới hồ sơ nguồn, quá hạn chưa xử lý phải leo thang cho người phụ trách thay vì treo không chủ; thuốc dùng tại nhà đối chiếu khớp đơn đã ký, thay đổi thuốc tại nhà chỉ ghi khi có chỉ định của người hành nghề; số dòng ZZFAKE trong danh sách đợt chăm sóc bằng 0 và tỷ lệ tái khám đúng hẹn, mất theo dõi đo theo kỳ trên dữ liệu thật, chưa đo được thì ghi chưa đo | Luật Khám bệnh, chữa bệnh 15/2023/QH15: kế hoạch chăm sóc sau xuất viện thuộc trách nhiệm chuyên môn của cơ sở và người hành nghề, hướng dẫn tại nhà không thay chỉ định điều trị và dấu hiệu cảnh báo phải có đường quay lại cơ sở; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: chia sẻ kế hoạch chăm sóc cho người chăm sóc phải đúng mục đích, có căn cứ đồng ý hoặc căn cứ pháp lý khác và ghi nhật ký; Thông tư 13/2025/TT-BYT: kế hoạch chăm sóc ghi vào hồ sơ bệnh án điện tử phải ký xác nhận và truy xuất được theo hạn lưu trữ | Bệnh viện cấp mẫu kế hoạch chăm sóc, danh mục dấu hiệu cảnh báo theo chuyên khoa, đội chịu trách nhiệm sau xuất viện và kênh liên lạc được phép; dừng đưa người bệnh vào chăm sóc tại nhà khi chưa có người chịu trách nhiệm, kế hoạch chưa được bác sĩ ký, người bệnh chưa hiểu dấu hiệu cảnh báo, hoặc danh sách đợt chăm sóc còn dòng ZZFAKE |
| 10.2 Theo dõi chỉ số từ xa bằng thiết bị y tế kết nối đạt chuẩn lưu hành | P1-3 tích hợp cận lâm sàng, P2-2 cảnh báo hỗ trợ quyết định và P2-4 phân tích dữ liệu nâng cao làm lõi theo dõi, P1-7 giao diện lập trình ứng dụng mở cho thiết bị, P0-7 sao lưu, giám sát và P0-8 phân quyền, nhật ký cho từng luồng số đo; mẫu Epic và Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital cổng dữ liệu mở và hỗ trợ quyết định lâm sàng, Viettel HIS lộ trình trí tuệ nhân tạo và dữ liệu lớn, VNPT HIS chia sẻ dữ liệu giữa các bệnh viện trong cùng hệ thống | Chỉ nối thiết bị đo tại nhà đã rõ phân loại rủi ro, số lưu hành và mục đích sử dụng, thử trên dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh trước khi chạm số đo thật; mỗi số đo truy vết được tới người bệnh, thiết bị, thời điểm đo và người đã xem, số đo lỗi, trùng hoặc ngoài ngưỡng sinh lý bị đánh dấu chứ không tự ghi thành kết quả lâm sàng; ngưỡng cảnh báo do hội đồng chuyên môn phê duyệt theo từng bệnh, cảnh báo vượt ngưỡng có người trực nhận và ghi nhận xử lý, cảnh báo sai và cảnh báo bỏ sót đo trên dữ liệu thật, chưa đo được thì ghi chưa đo; mất kết nối thiết bị phải hiển thị trạng thái mất dữ liệu, không nội suy thành chỉ số bình thường và số dòng ZZFAKE trong dữ liệu số đo bằng 0 | Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế, được sửa đổi bởi Nghị định 07/2023/NĐ-CP: thiết bị đo tại nhà và phần mềm kèm theo phải đúng phân loại mức độ rủi ro, công bố tiêu chuẩn áp dụng hoặc đăng ký lưu hành theo loại thiết bị, dùng đúng mục đích sử dụng đã lưu hành; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: số đo sức khỏe tại nhà là dữ liệu cá nhân nhạy cảm, thu thập tối thiểu cần thiết, đúng mục đích và kiểm soát truy cập; Luật Khám bệnh, chữa bệnh 15/2023/QH15: số đo từ xa không thay thăm khám trực tiếp khi dấu hiệu cảnh báo xuất hiện và không tự điều chỉnh thuốc khi chưa có chỉ định của bác sĩ | Bệnh viện cấp danh mục thiết bị được phép nối kèm hồ sơ lưu hành, ngưỡng cảnh báo từng bệnh, đội trực nhận cảnh báo và quy trình xử lý mất kết nối; dừng theo dõi từ xa khi thiết bị chưa rõ lưu hành, ngưỡng cảnh báo chưa phê duyệt, cảnh báo vượt ngưỡng không có người trực nhận, hoặc số đo mất kết nối bị hiển thị như chỉ số bình thường |
| 10.3 Khám chữa bệnh từ xa và hội chẩn từ xa trong danh mục được phép | P2-1 khám từ xa làm lõi bệnh viện ảo, P1-1 đăng ký, hàng đợi và nhắc hẹn, P1-3 tích hợp cận lâm sàng cho hội chẩn, P0-5 ký số cho kết luận và đơn thuốc điện tử, P0-8 phân quyền, nhật ký cho từng lượt khám từ xa; mẫu FPT eHospital đăng ký khám qua ứng dụng và trợ lý ảo, Viettel HIS lịch hẹn khám, VNPT HIS ứng dụng người bệnh đặt lịch và thông báo kết quả, Epic giao diện chuẩn FHIR theo phê duyệt của từng cơ sở | Chỉ mở lượt khám chữa bệnh từ xa cho bệnh thuộc danh mục được phép và cơ sở đáp ứng điều kiện tổ chức, định danh người bệnh và người hành nghề được xác thực trước lượt khám; kết luận, chỉ định và đơn thuốc điện tử của lượt khám từ xa ký số, ghi vào hồ sơ bệnh án điện tử và truy xuất được như lượt khám trực tiếp; lượt khám từ xa phát hiện dấu hiệu cần thăm khám trực tiếp phải chuyển khám trực tiếp hoặc cấp cứu, không cố giữ trên trực tuyến; thuốc kiểm soát đặc biệt không kê qua khám từ xa khi quy định còn hiệu lực yêu cầu thăm khám trực tiếp; chất lượng kết nối, tỷ lệ lượt khám phải chuyển trực tiếp và sự cố kỹ thuật đo theo kỳ trên dữ liệu thật, chưa đo được thì ghi chưa đo | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 53 về khám bệnh, chữa bệnh từ xa, Nghị định 96/2023/NĐ-CP Điều 87 về điều kiện tổ chức khám bệnh, chữa bệnh từ xa và Thông tư 30/2023/TT-BYT về danh mục bệnh, bệnh lý được khám bệnh, chữa bệnh từ xa: chỉ khám từ xa trong danh mục, đúng phạm vi chuyên môn và điều kiện cơ sở, rà soát văn bản còn hiệu lực khi triển khai; Luật Dược và quy định kê đơn còn hiệu lực: đơn thuốc điện tử, thuốc kiểm soát đặc biệt tuân thủ điều kiện kê đơn tại thời điểm khám; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15 và Nghị định 188/2025/NĐ-CP: thanh toán bảo hiểm y tế cho lượt khám từ xa chỉ khi cơ chế thanh toán còn hiệu lực cho phép, không tự khai lượt khám từ xa thành lượt khám được quỹ chi trả | Bệnh viện cấp giấy phép và phạm vi chuyên môn của cơ sở tổ chức khám từ xa, danh mục bệnh mở khám từ xa, đội người hành nghề và quy trình chuyển khám trực tiếp; dừng mở bệnh viện ảo khi bệnh ngoài danh mục được phép, cơ sở chưa đủ điều kiện tổ chức, định danh chưa xác thực, hoặc lượt khám có dấu hiệu cấp cứu vẫn giữ trên trực tuyến |
| 10.4 Phục hồi chức năng, chăm sóc giảm nhẹ và chăm sóc cuối đời tại nhà | P1-2 kênh người bệnh, P2-1 khám từ xa và P1-6 báo cáo, bảng điều hành làm lõi chương trình tại nhà, P0-10 đào tạo và nghiệm thu với nhân viên thật cho từng chương trình; mẫu Epic danh sách công việc theo vai trò, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital đăng ký khám qua ứng dụng và hàng đợi thông minh, VNPT HIS ứng dụng người bệnh nhắc lịch và thông báo kết quả | Mỗi chương trình phục hồi chức năng, chăm sóc giảm nhẹ hay chăm sóc cuối đời tại nhà có mục tiêu chăm sóc được người bệnh và gia đình thống nhất, lịch thăm tại nhà, người chịu trách nhiệm từng buổi và tiêu chí dừng hoặc chuyển cơ sở; buổi thăm tại nhà ghi nhận được nội dung đã làm, tình trạng người bệnh và việc cần xử lý tiếp, truy vết tới kế hoạch chăm sóc ở bước 10.1; đau và triệu chứng khó chịu được đánh giá bằng thang đo đã phê duyệt, vượt ngưỡng phải có đường liên lạc và xử lý, không để người bệnh chịu đựng không chủ; nguyện vọng chăm sóc cuối đời ghi rõ người quyết định thay thế khi người bệnh không còn khả năng quyết định và được rà soát lại khi tình trạng thay đổi; số dòng ZZFAKE trong danh sách chương trình tại nhà bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15: phục hồi chức năng, chăm sóc giảm nhẹ tại nhà phải đúng phạm vi chuyên môn của cơ sở và người hành nghề, tôn trọng quyền của người bệnh và người đại diện hợp pháp; quy định về thuốc giảm đau, thuốc kiểm soát đặc biệt còn hiệu lực tại thời điểm triển khai: cấp phát, sử dụng tại nhà phải đúng chỉ định, sổ theo dõi và điều kiện bảo quản; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: thông tin chăm sóc cuối đời và nguyện vọng của người bệnh là dữ liệu nhạy cảm, chỉ chia sẻ cho người được người bệnh hoặc người đại diện cho phép | Bệnh viện cấp danh mục chương trình tại nhà, đội thăm tại nhà, thang đo triệu chứng, quy trình xử lý đau vượt ngưỡng và mẫu ghi nguyện vọng chăm sóc; dừng mở chương trình tại nhà khi chưa có đội chịu trách nhiệm, mục tiêu chăm sóc chưa thống nhất với gia đình, thuốc kiểm soát đặc biệt tại nhà chưa rõ điều kiện bảo quản, hoặc nguyện vọng của người bệnh chưa được ghi nhận |
| 10.5 Điều phối chuyển tuyến, cấp cứu và vận chuyển liên tục hồ sơ | P1-1 đăng ký, hàng đợi, P1-3 tích hợp cận lâm sàng và P2-3 liên thông hồ sơ sức khỏe điện tử làm lõi điều phối, P0-5 ký số cho phiếu chuyển cơ sở, P0-8 phân quyền, nhật ký cho từng lần chuyển; mẫu VNPT HIS chia sẻ bệnh án điện tử theo chuẩn HL7, FPT eHospital trao đổi thông tin y tế, Viettel HIS hồ sơ bệnh án điện tử, Epic giao diện chuẩn FHIR theo phê duyệt của từng cơ sở | Mỗi lần chuyển tuyến hoặc cấp cứu có phiếu chuyển cơ sở ký số kèm tóm tắt hồ sơ, lý do chuyển, tình trạng khi chuyển và cơ sở tiếp nhận đã xác nhận, đối chiếu được với hồ sơ nguồn; thời điểm phát hiện dấu hiệu cảnh báo, quyết định chuyển, xe vận chuyển đến và bàn giao tại cơ sở tiếp nhận đều ghi nhật ký, chậm trễ tra cứu được tới từng khâu; hồ sơ chuyển đi không tạo trùng khi gửi lại, cơ sở tiếp nhận truy xuất được hồ sơ đã ký và phản hồi kết quả tiếp nhận; diễn tập chuyển cấp cứu từ nhà người bệnh đạt quy trình đã ký trước khi vận hành thật và số dòng ZZFAKE trong danh sách chuyển tuyến bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 13/2025/TT-BYT: phiếu chuyển cơ sở, tóm tắt hồ sơ bệnh án điện tử phải đúng biểu mẫu, ký xác nhận và không làm sai lệch hồ sơ gốc; quy định cấp cứu và vận chuyển người bệnh còn hiệu lực tại thời điểm triển khai: điều phối cấp cứu đúng phạm vi, phương tiện và nhân sự theo quy định; Luật Bảo hiểm y tế sửa đổi 51/2024/QH15: chuyển tuyến đúng tuyến, đúng thủ tục để quyền lợi bảo hiểm y tế của người bệnh không bị mất vì lỗi điều phối của hệ thống | Bệnh viện và cơ sở tiếp nhận cấp quy trình chuyển tuyến, đầu mối xác nhận tiếp nhận, phương tiện vận chuyển và quy trình diễn tập cấp cứu; dừng điều phối chuyển tuyến qua hệ thống khi cơ sở tiếp nhận chưa xác nhận, phiếu chuyển chưa ký số, tóm tắt hồ sơ lệch nguồn, hoặc diễn tập cấp cứu chưa đạt quy trình đã ký |
| 10.6 An toàn chăm sóc ngoài cơ sở, sự cố và kiểm toán chất lượng tại nhà | Toàn bộ P0 là lõi không cắt bỏ, P1-6 báo cáo, bảng điều hành, P2-2 cảnh báo hỗ trợ quyết định và P2-4 phân tích dữ liệu nâng cao làm lõi giám sát an toàn, P0-7 sao lưu, giám sát và P0-8 phân quyền, nhật ký cho từng sự cố; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mọi sự cố chăm sóc ngoài cơ sở như cảnh báo bỏ sót, thiết bị mất kết nối kéo dài, buổi thăm tại nhà bị lỡ, chuyển cấp cứu chậm đều ghi nhận, phân loại mức độ và có người chịu trách nhiệm xử lý, khắc phục; chỉ số an toàn và chất lượng tại nhà có định nghĩa tử số, mẫu số, kỳ đo và nguồn dữ liệu như bước 9.4, chưa đủ dữ liệu thật thì ghi chưa đo, không nội suy thành đạt; kiểm toán định kỳ đối chiếu nhật ký cảnh báo, buổi thăm và chuyển tuyến với hồ sơ nguồn, phát hiện chọn lọc người bệnh nhẹ để đẹp chỉ số phải bị xử lý; quyền truy cập dữ liệu tại nhà của nhân viên và người chăm sóc rà soát theo kỳ, thu hồi ngay khi hết vai trò và số dòng ZZFAKE trong dữ liệu kiểm toán bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15: sự cố y khoa và an toàn người bệnh ngoài cơ sở vẫn thuộc trách nhiệm quản lý chất lượng của cơ sở tổ chức chăm sóc, không đẩy trách nhiệm cho người bệnh hay gia đình vì chăm sóc diễn ra tại nhà; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: truy cập dữ liệu chăm sóc tại nhà phải đúng vai trò, ghi nhật ký và thu hồi khi hết mục đích; Luật Đấu thầu 22/2023/QH15: không khai chỉ số an toàn, chất lượng tại nhà chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp quy chế báo cáo sự cố ngoài cơ sở, bộ chỉ số an toàn tại nhà, lịch kiểm toán và đầu mối quản lý chất lượng; dừng mở rộng chăm sóc ngoài cơ sở khi sự cố mức chặn chưa xử lý, chỉ số an toàn chưa đo bị ghi là đạt, kiểm toán phát hiện chọn lọc người bệnh, hoặc quyền truy cập dữ liệu tại nhà chưa thu hồi của người đã hết vai trò |

- Giai đoạn 10 không tạo quyền tuyên bố mới: kế hoạch chăm sóc sau xuất viện
  không thành cam kết người bệnh không tái nhập viện, theo dõi chỉ số từ xa
  không thành giám sát cấp cứu hai mươi bốn giờ khi chưa có đội trực nhận
  cảnh báo, khám chữa bệnh từ xa không thành khám mọi bệnh trên trực tuyến
  ngoài danh mục được phép, chăm sóc giảm nhẹ tại nhà không thành thay thế
  điều trị tại cơ sở khi tình trạng vượt khả năng tại nhà, điều phối chuyển
  tuyến không thành cam kết thời gian cấp cứu khi chưa đo trên vận hành thật,
  kiểm toán chất lượng tại nhà không thành chứng nhận chất lượng.
- Điều kiện thoát giai đoạn: kế hoạch chăm sóc sau xuất viện có chủ sở hữu,
  theo dõi chỉ số từ xa bằng thiết bị y tế kết nối đạt chuẩn lưu hành, khám
  chữa bệnh từ xa và hội chẩn từ xa trong danh mục được phép, phục hồi chức
  năng, chăm sóc giảm nhẹ và chăm sóc cuối đời tại nhà, điều phối chuyển
  tuyến, cấp cứu và vận chuyển liên tục hồ sơ, an toàn chăm sóc ngoài cơ sở
  và kiểm toán chất lượng tại nhà đều đã dùng thật tại ít nhất một cơ sở vận
  hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; residual
  dot-3173 liên quan tới tuyên bố chăm sóc ngoài cơ sở đã đóng bằng bằng
  chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO dot-3174.
  Thiếu một điều kiện này thì giai đoạn 10 chưa thoát, dù pilot trình diễn
  ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 11 — Vận hành bệnh viện thông minh, trung tâm điều hành và bền vững

Giai đoạn 11 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 11
là lớp điều hành bao quanh toàn bộ hành trình đã dựng ở các giai đoạn trước,
để sản phẩm không chỉ đúng nghiệp vụ từng màn hình mà còn giúp ban giám đốc
và trưởng khoa điều hành được cả cơ sở theo thời gian gần thực: luồng người
bệnh và giường bệnh không tắc nghẽn không chủ, nhân lực và ca trực khớp nhu
cầu thật, dược, vật tư và thiết bị không đứt gãy giữa chừng, năng lượng, môi
trường và chất thải y tế được quản trị như một phần của an toàn người bệnh,
thảm họa, dịch bệnh và gián đoạn hệ thống có phương án liên tục vận hành đã
diễn tập, và mọi quyết định điều hành đều đo được, kiểm toán được thay vì dựa
vào cảm tính. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc điều hành: chưa rõ
luồng người bệnh và giường bệnh thì chưa điều phối nhân lực theo nhu cầu,
chưa rõ tồn kho và thiết bị thì chưa cam kết lịch mổ, lịch thủ thuật, chưa
quản trị năng lượng và chất thải thì chưa gọi là bệnh viện bền vững, chưa diễn
tập gián đoạn thì chưa tuyên bố liên tục vận hành. Đây là lộ trình phụ thuộc,
không phải cam kết ngày tháng; không hứa ngày mở trung tâm điều hành, ngày dự
báo nhu cầu tự động, ngày đạt bệnh viện xanh hay ngày tiết kiệm chi phí vận
hành khi chưa có cơ sở vận hành thật nghiệm thu, và không dùng giai đoạn 11
để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, hay dùng màn hình
điều hành để che tồn đọng nghiệm thu của các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 11:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3181.md`,
chốt `docs/demo-gonogo-screenshots-dot3182.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3180.md`. Residual dot-3181 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `caef9ca54` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3182, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố final12, final13 hay
final14 đạt toàn bộ hay bản của cơ sở `bef37a360` đã được kiểm tra trực tiếp
trọn vòng. Số pilot 99+1+0 là bằng chứng trình diễn của cổng quản trị, không
phải cổng vào giai đoạn 11, không thay biên bản UAT giai đoạn 1, không thay
nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay điều kiện thoát giai
đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn 8, giai đoạn 9 hay
giai đoạn 10, không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán
còn tắt theo lệnh tập trung một cổng, không chứng minh thông báo thời gian
thực đã đạt trực tiếp trên bản hiện hành và không chứng minh trung tâm điều
hành, điều phối nhân lực, chuỗi cung ứng, quản trị năng lượng hay ứng phó
thảm họa đã vận hành. Bốn residual dot-3181 phải nói thẳng trong mọi hồ sơ
vận hành thông minh giai đoạn 11: vòng 11 còn PASS* vì thiếu định nghĩa dữ
liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo thời
gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía backend,
tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE
dot-3180 đã bịt sáu họ khe hở hình thức của dot-3176 nhưng tồn đọng synonym
và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần dọn thật và
chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng
residual nào bằng bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng
trong hồ sơ trung tâm điều hành, hồ sơ điều phối nhân lực, hồ sơ chuỗi cung
ứng, hồ sơ năng lượng và môi trường, hồ sơ ứng phó thảm họa hay hồ sơ đo
lường vận hành ở bất kỳ bước giai đoạn 11 nào, dù pilot trình diễn ghi
99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 11 (điều kiện bắt đầu, thiếu một mục là chưa mở vận hành
bệnh viện thông minh và trung tâm điều hành):** ít nhất một cơ sở vận hành
thật đã thoát giai đoạn 10 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký;
bốn residual dot-3181 và năm tuyên bố NO-GO dot-3182 được ghi nguyên văn vào
hồ sơ vận hành thông minh; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng
còn hiệu lực cho từng luồng điều hành, từng khoa/phòng, từng nhóm nhân lực,
từng nhóm dược, vật tư, thiết bị và từng hệ thống kỹ thuật của tòa nhà; quy
chế trung tâm điều hành, quy chế điều phối nhân lực và ca trực, quy chế chuỗi
cung ứng và bảo trì thiết bị, quy chế năng lượng, môi trường và chất thải y
tế, phương án ứng phó thảm họa, dịch bệnh và liên tục vận hành, bộ chỉ số vận
hành có chủ sở hữu và điều kiện dừng đã ký. Nếu khách hàng là cơ sở công lập,
hồ sơ giai đoạn 11 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không khai
trung tâm điều hành, dự báo nhu cầu, bệnh viện xanh hay liên tục vận hành chưa
nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành kết quả điều
hành, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 11 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 11.1 Trung tâm điều hành luồng người bệnh, giường bệnh và lịch thủ thuật | P1-1 đăng ký, hàng đợi và nhắc hẹn, P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao làm lõi điều hành, P0-8 phân quyền, nhật ký cho từng quyết định điều phối; mẫu FPT eHospital hàng đợi thông minh và báo cáo cho nhà quản lý, Viettel HIS hàng đợi và khoa/phòng, VNPT HIS báo cáo thống kê theo mô hình cơ sở, Epic danh sách công việc theo vai trò cho việc điều hành cần xử lý | Mỗi điểm tắc nghẽn luồng người bệnh như chờ khám, chờ giường, chờ phòng mổ, chờ xuất viện có người chịu trách nhiệm, ngưỡng cảnh báo đã phê duyệt và nhật ký quyết định điều phối truy vết được tới hồ sơ nguồn; trạng thái giường bệnh đối chiếu khớp danh sách nội trú thật theo kỳ kiểm kê, giường trống hiển thị sai bị đánh dấu sự cố dữ liệu chứ không dùng để nhận bệnh; thời gian chờ, thời gian nằm viện và tỷ lệ hủy lịch thủ thuật đo theo kỳ trên dữ liệu thật, chưa đo được thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu điều hành bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15: điều phối giường bệnh, lịch thủ thuật thuộc quản lý chất lượng và an toàn người bệnh của cơ sở, ưu tiên cấp cứu không bị đánh đổi vì chỉ số luồng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: màn hình điều hành chỉ hiển thị dữ liệu tối thiểu cần thiết theo vai trò, không lộ danh tính người bệnh trên màn hình công cộng; Luật Đấu thầu 22/2023/QH15: không khai chỉ số luồng chưa đo thành năng lực điều hành đã chứng minh | Bệnh viện cấp quy chế điều hành, ngưỡng cảnh báo từng điểm tắc nghẽn, đội trực điều hành và quy trình leo thang; dừng mở trung tâm điều hành khi trạng thái giường bệnh chưa đối chiếu khớp nội trú thật, điểm tắc nghẽn chưa có người chịu trách nhiệm, ngưỡng cảnh báo chưa phê duyệt, hoặc dữ liệu điều hành còn dòng ZZFAKE |
| 11.2 Điều phối nhân lực, ca trực, năng lực hành nghề và an toàn lao động | P0-3 quản trị tổ chức, nhân viên, vai trò và quyền làm lõi nhân lực, P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao cho dự báo nhu cầu nhân lực, P0-10 đào tạo và nghiệm thu với nhân viên thật cho từng quy chế ca trực; mẫu Viettel HIS khoa/phòng và nhân sự theo quy mô cơ sở, VNPT HIS quản lý tổng thể tích hợp hoạch định nguồn lực bệnh viện, Epic danh sách công việc theo vai trò, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc | Mỗi ca trực có danh sách nhân lực khớp giấy phép hành nghề, phạm vi chuyên môn và chứng chỉ còn hiệu lực, người hết hiệu lực bị chặn xếp ca độc lập và cảnh báo cho trưởng khoa; nhu cầu nhân lực theo luồng người bệnh ở bước 11.1 đối chiếu được với nhân lực thực có, thiếu hụt leo thang thay vì xếp ca vượt sức; giờ làm thêm, trực đêm và sự cố an toàn lao động ghi nhận, đo theo kỳ trên dữ liệu thật, chưa đo được thì ghi chưa đo; số dòng ZZFAKE trong danh sách nhân lực và ca trực bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15: người hành nghề chỉ làm việc trong phạm vi chuyên môn và giấy phép còn hiệu lực, xếp ca sai phạm vi là rủi ro an toàn người bệnh; Luật An toàn, vệ sinh lao động 84/2015/QH13 và quy định lao động còn hiệu lực: thời giờ làm việc, nghỉ ngơi, trực đêm và bảo hộ lao động phải đúng quy định, không dùng hệ thống để ép ca vượt giới hạn; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: dữ liệu nhân viên chỉ dùng đúng mục đích quản trị nhân lực, kiểm soát truy cập theo vai trò | Bệnh viện cấp định mức nhân lực từng khoa, quy chế ca trực, danh mục giấy phép và chứng chỉ cần theo dõi; dừng điều phối nhân lực qua hệ thống khi giấy phép hành nghề chưa đối chiếu, ca trực còn người hết hiệu lực xếp độc lập, định mức chưa phê duyệt, hoặc danh sách nhân lực còn dòng ZZFAKE |
| 11.3 Chuỗi cung ứng dược, vật tư, thiết bị và bảo trì có kiểm soát | P1-4 dược, vật tư và liên thông dữ liệu dược, P0-2 danh mục dùng chung có hiệu lực theo thời gian và P1-6 báo cáo, bảng điều hành làm lõi cung ứng, P0-7 sao lưu, giám sát cho từng luồng tồn kho; mẫu Viettel HIS dược, vật tư và tài chính, VNPT HIS hoạch định nguồn lực bệnh viện và báo cáo thống kê, FPT eHospital báo cáo cho nhà quản lý, Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử | Mỗi mặt hàng dược, vật tư và thiết bị truy vết được tới lô, hạn dùng, nhà cung cấp và khoa sử dụng, tồn kho đối chiếu khớp kiểm kê thật theo kỳ, lệch tồn kho bị đánh dấu sự cố chứ không tự điều chỉnh lặng lẽ; cảnh báo sắp hết, sắp hết hạn và thiết bị đến kỳ bảo trì, kiểm định có người chịu trách nhiệm xử lý, quá hạn chưa xử lý phải leo thang; thiết bị chưa rõ lưu hành, hết hạn kiểm định bị chặn đưa vào sử dụng lâm sàng; số dòng ZZFAKE trong dữ liệu tồn kho và thiết bị bằng 0 | Luật Dược 105/2016/QH13 và quy định quản lý dược còn hiệu lực: thuốc phải đúng nguồn gốc, điều kiện bảo quản, hạn dùng và sổ theo dõi, thuốc kiểm soát đặc biệt tuân thủ điều kiện riêng; Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế, được sửa đổi bởi Nghị định 07/2023/NĐ-CP: thiết bị phải đúng phân loại, lưu hành, kiểm định và bảo trì theo quy định, dùng đúng mục đích sử dụng đã lưu hành; Luật Đấu thầu 22/2023/QH15: mua sắm dược, vật tư, thiết bị của cơ sở công lập đúng trình tự, không dùng cảnh báo tồn kho để lách thủ tục mua sắm | Bệnh viện cấp danh mục dược, vật tư, thiết bị kèm định mức tồn kho, lịch bảo trì, kiểm định và đầu mối kho; dừng điều phối cung ứng qua hệ thống khi tồn kho chưa đối chiếu kiểm kê thật, thiết bị hết hạn kiểm định vẫn xếp lịch sử dụng, thuốc sắp hết hạn không có người xử lý, hoặc dữ liệu tồn kho còn dòng ZZFAKE |
| 11.4 Năng lượng, môi trường, chất thải y tế và bệnh viện bền vững | P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao làm lõi đo lường bền vững, P0-7 sao lưu, giám sát cho hệ thống kỹ thuật tòa nhà, P0-8 phân quyền, nhật ký cho từng chỉ số môi trường; mẫu VNPT HIS báo cáo thống kê theo mô hình cơ sở, Viettel HIS quản lý tổng thể nhiều quy mô bệnh viện, FPT eHospital báo cáo cho nhà quản lý, Oracle Health dữ liệu hợp nhất cho phân tích vận hành | Mỗi chỉ số điện, nước, khí y tế và chất thải y tế có định nghĩa, nguồn đo, kỳ đo và người chịu trách nhiệm, số đo mất kết nối hiển thị mất dữ liệu chứ không nội suy thành mức bình thường; chất thải y tế phân loại, thu gom, lưu giữ và bàn giao truy vết được tới từng đợt, lệch khối lượng giữa phát sinh và bàn giao bị điều tra; mục tiêu tiết kiệm năng lượng và giảm chất thải chỉ công bố khi đã đo trên dữ liệu thật đủ kỳ, chưa đo được thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu năng lượng và chất thải bằng 0 | Luật Bảo vệ môi trường 72/2020/QH14, Nghị định 08/2022/NĐ-CP và Thông tư 20/2021/TT-BYT về quản lý chất thải y tế: phân loại, thu gom, lưu giữ, vận chuyển và xử lý chất thải y tế đúng quy định, không để chất thải nguy hại lẫn chất thải thông thường; Luật Sử dụng năng lượng tiết kiệm và hiệu quả 50/2010/QH12 và quy định còn hiệu lực: kiểm toán năng lượng và báo cáo sử dụng năng lượng theo phạm vi áp dụng; Luật Phòng cháy và chữa cháy 27/2001/QH10, được sửa đổi bởi Luật 40/2013/QH13: hệ thống kỹ thuật tòa nhà, khí y tế và kho hóa chất phải đáp ứng điều kiện an toàn phòng cháy, chữa cháy | Bệnh viện cấp sơ đồ hệ thống kỹ thuật, điểm đo năng lượng, quy trình chất thải y tế và đầu mối môi trường; dừng tuyên bố bệnh viện bền vững khi chỉ số năng lượng, chất thải chưa đo đủ kỳ, chất thải y tế chưa truy vết bàn giao, điểm đo mất kết nối bị hiển thị như bình thường, hoặc dữ liệu môi trường còn dòng ZZFAKE |
| 11.5 Ứng phó thảm họa, dịch bệnh, gián đoạn và liên tục vận hành | Toàn bộ P0 là lõi không cắt bỏ, P0-7 sao lưu, giám sát và phục hồi, P1-6 báo cáo, bảng điều hành và P2-3 liên thông hồ sơ sức khỏe điện tử làm lõi liên tục vận hành; mẫu Epic danh sách công việc theo vai trò khi sự cố, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, VNPT HIS chia sẻ dữ liệu giữa các bệnh viện trong cùng hệ thống, FPT eHospital cổng dữ liệu mở theo phê duyệt | Mỗi kịch bản gián đoạn như mất điện, mất mạng, sự cố hệ thống, dịch bệnh bùng phát, quá tải cấp cứu có phương án vận hành thủ công, người chỉ huy, ngưỡng kích hoạt và diễn tập định kỳ đạt quy trình đã ký trước khi tuyên bố sẵn sàng; sao lưu phục hồi được kiểm chứng bằng diễn tập khôi phục thật, thời gian khôi phục và lượng dữ liệu mất tối đa đo trên diễn tập, chưa diễn tập thì ghi chưa đo; khi vận hành thủ công, hồ sơ giấy được nhập bù và đối chiếu không tạo trùng, không làm sai lệch hồ sơ gốc; số dòng ZZFAKE trong dữ liệu diễn tập lẫn vào vận hành thật bằng 0 | Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12 và quy định phòng, chống thiên tai, tình trạng khẩn cấp còn hiệu lực: ứng phó dịch bệnh, thảm họa đúng thẩm quyền, báo cáo đúng cơ quan quản lý, không tự công bố thông tin dịch bệnh ngoài thẩm quyền; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14: ứng phó sự cố an ninh mạng, sao lưu và khôi phục theo cấp độ hệ thống; Luật Khám bệnh, chữa bệnh 15/2023/QH15: gián đoạn vận hành không làm mất quyền cấp cứu của người bệnh, hồ sơ nhập bù phải truy xuất được nguồn gốc | Bệnh viện cấp phương án ứng phó từng kịch bản, đội chỉ huy sự cố, lịch diễn tập và quy trình vận hành thủ công; dừng tuyên bố liên tục vận hành khi chưa diễn tập khôi phục thật, phương án thủ công chưa ký, ngưỡng kích hoạt chưa rõ, hoặc dữ liệu diễn tập còn lẫn dòng ZZFAKE vào vận hành thật |
| 11.6 Đo lường vận hành, cải tiến luồng và kiểm toán niềm tin số | P1-6 báo cáo, bảng điều hành, P2-2 cảnh báo hỗ trợ quyết định và P2-4 phân tích dữ liệu nâng cao làm lõi đo lường, P0-8 phân quyền, nhật ký cho từng chỉ số và từng quyết định điều hành; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mỗi chỉ số vận hành có định nghĩa tử số, mẫu số, kỳ đo, nguồn dữ liệu và chủ sở hữu, đối chiếu được với báo cáo nguồn kỳ mẫu, chưa đủ dữ liệu thật thì ghi chưa đo, không nội suy thành đạt; cải tiến luồng chỉ ghi nhận kết quả khi đo trước và sau trên cùng định nghĩa chỉ số, không chọn lọc khoa dễ để đẹp số; kiểm toán định kỳ đối chiếu nhật ký quyết định điều hành, ca trực, tồn kho và chất thải với nguồn, phát hiện sửa số lặng lẽ phải bị xử lý; quyền truy cập dữ liệu điều hành rà soát theo kỳ, thu hồi ngay khi hết vai trò và số dòng ZZFAKE trong dữ liệu kiểm toán bằng 0 | Luật Đấu thầu 22/2023/QH15: không khai chỉ số vận hành, tiết kiệm hay bền vững chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: phân tích vận hành dùng dữ liệu tối thiểu cần thiết, nhóm báo cáo quá nhỏ lộ danh tính phải gộp hoặc ẩn; Luật Khám bệnh, chữa bệnh 15/2023/QH15: cải tiến luồng không được làm giảm an toàn người bệnh, chỉ số đẹp không thay quản lý chất lượng thật | Bệnh viện cấp bộ chỉ số vận hành, lịch kiểm toán, đầu mối quản lý chất lượng và quy chế công bố chỉ số; dừng mở rộng vận hành thông minh khi chỉ số chưa đo bị ghi là đạt, kiểm toán phát hiện sửa số lặng lẽ, cải tiến luồng làm tăng sự cố an toàn, hoặc quyền truy cập dữ liệu điều hành chưa thu hồi của người đã hết vai trò |

- Giai đoạn 11 không tạo quyền tuyên bố mới: trung tâm điều hành không thành
  cam kết hết tắc nghẽn hay hết chờ đợi, điều phối nhân lực không thành cam
  kết đủ nhân lực mọi ca, cảnh báo tồn kho không thành cam kết không bao giờ
  đứt thuốc, đo năng lượng và chất thải không thành chứng nhận bệnh viện
  xanh, diễn tập gián đoạn không thành cam kết không gián đoạn, chỉ số vận
  hành đẹp không thành chứng nhận chất lượng.
- Điều kiện thoát giai đoạn: trung tâm điều hành luồng người bệnh, giường
  bệnh và lịch thủ thuật, điều phối nhân lực, ca trực và an toàn lao động,
  chuỗi cung ứng dược, vật tư, thiết bị và bảo trì có kiểm soát, năng lượng,
  môi trường, chất thải y tế và bệnh viện bền vững, ứng phó thảm họa, dịch
  bệnh, gián đoạn và liên tục vận hành, đo lường vận hành, cải tiến luồng và
  kiểm toán niềm tin số đều đã dùng thật tại ít nhất một cơ sở vận hành thật
  hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; residual dot-3181 liên
  quan tới tuyên bố vận hành thông minh đã đóng bằng bằng chứng trực tiếp
  hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO dot-3182. Thiếu một điều
  kiện này thì giai đoạn 11 chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma
  trận rà soát ghi 461/461 mục.

### Giai đoạn 12 — Chất lượng lâm sàng, an toàn người bệnh, kiểm định chất lượng và trải nghiệm người bệnh

Giai đoạn 12 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 12
là lớp chất lượng và an toàn bao quanh toàn bộ hành trình đã dựng ở các giai
đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ từng màn hình và điều hành
được luồng vận hành mà còn giúp ban giám đốc, hội đồng chất lượng và trưởng
khoa chứng minh được chất lượng khám, chữa bệnh bằng bằng chứng: tự đánh giá
theo bộ tiêu chí chất lượng bệnh viện có hồ sơ minh chứng truy vết được, sự
cố y khoa và tình huống suýt xảy ra được báo cáo, phân tích nguyên nhân gốc
và phòng ngừa tái diễn thay vì giấu lỗi, an toàn thuốc, kiểm soát nhiễm
khuẩn và an toàn phẫu thuật, thủ thuật được đo trên dữ liệu thật, đường lâm
sàng và hướng dẫn chuyên môn được kiểm toán qua hồ sơ bệnh án, trải nghiệm,
khiếu nại và hài lòng của người bệnh được lắng nghe và xử lý có chủ sở hữu,
và kiểm định chất lượng, công khai chỉ số chỉ diễn ra khi số đo đã kiểm
chứng. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc chất lượng: chưa có hệ
thống quản trị chất lượng và tự đánh giá thì chưa diễn giải được số sự cố,
chưa báo cáo và phân tích sự cố trung thực thì chưa cam kết an toàn thuốc,
nhiễm khuẩn hay phẫu thuật, chưa kiểm toán hồ sơ theo đường lâm sàng thì
chưa tuyên bố tuân thủ hướng dẫn chuyên môn, chưa xử lý trải nghiệm và
khiếu nại có kiểm chứng thì chưa công khai chỉ số hài lòng. Đây là lộ trình
phụ thuộc, không phải cam kết ngày tháng; không hứa ngày đạt kiểm định chất
lượng, ngày giảm sự cố y khoa, ngày đạt mức chất lượng nào hay ngày tăng hài
lòng người bệnh khi chưa có cơ sở vận hành thật nghiệm thu, và không dùng
giai đoạn 12 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0, hay
dùng điểm tự đánh giá chất lượng để che tồn đọng nghiệm thu của các giai
đoạn trước.

**Đồng bộ pilot cho giai đoạn 12:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3194.md`,
chốt `docs/demo-gonogo-screenshots-dot3195.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3193.md`. Residual dot-3194 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `bebe193d9` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3195, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`2dddfa644` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final15 là ảnh
của chính cơ sở `2dddfa644`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 12, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10 hay giai đoạn 11, không chứng minh dữ liệu nội
trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không
chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và
không chứng minh quản trị chất lượng, báo cáo sự cố y khoa, an toàn thuốc,
kiểm soát nhiễm khuẩn, kiểm toán hồ sơ hay kiểm định chất lượng đã vận hành.
Bốn residual dot-3194 phải nói thẳng trong mọi hồ sơ chất lượng giai đoạn 12:
vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội
trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực
tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung
Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3193 đã bịt chín dạng phá
hoại hình thức của dot-3180 nhưng tồn đọng synonym và nội dung `RS2_SQL` còn
ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số dòng
ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng residual nào bằng bằng
chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ quản trị
chất lượng, hồ sơ sự cố y khoa, hồ sơ an toàn thuốc và nhiễm khuẩn, hồ sơ
kiểm toán lâm sàng, hồ sơ trải nghiệm người bệnh hay hồ sơ kiểm định chất
lượng ở bất kỳ bước giai đoạn 12 nào, dù pilot trình diễn ghi 99+1+0 và ma
trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 12 (điều kiện bắt đầu, thiếu một mục là chưa mở chất
lượng lâm sàng, an toàn người bệnh và kiểm định chất lượng):** ít nhất một cơ
sở vận hành thật đã thoát giai đoạn 11 hoặc ghi rõ mục chưa đạt kèm lý do được
hai bên ký; bốn residual dot-3194 và năm tuyên bố NO-GO dot-3195 được ghi
nguyên văn vào hồ sơ chất lượng; bảng phạm vi P0, P1, P2 kèm trạng thái bằng
chứng còn hiệu lực cho từng tiêu chí chất lượng, từng nhóm sự cố y khoa, từng
khoa/phòng, từng đường lâm sàng và từng kênh trải nghiệm người bệnh; quy chế
quản trị chất lượng và hội đồng chất lượng, quy chế báo cáo và phân tích sự
cố y khoa, quy chế an toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu
thuật, quy chế kiểm toán hồ sơ bệnh án, quy chế tiếp nhận và xử lý khiếu nại,
bộ chỉ số chất lượng và an toàn có chủ sở hữu và điều kiện dừng đã ký. Nếu
khách hàng là cơ sở công lập, hồ sơ giai đoạn 12 phải trung thực theo Luật Đấu
thầu 22/2023/QH15: không khai kiểm định chất lượng, giảm sự cố y khoa, an
toàn phẫu thuật hay hài lòng người bệnh chưa nghiệm thu như đã vận hành,
không khai số pilot 99+1+0 thành kết quả chất lượng, không khai residual chưa
đóng thành tính năng đã có.

| Bước giai đoạn 12 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 12.1 Quản trị chất lượng và tự đánh giá theo bộ tiêu chí chất lượng bệnh viện | P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao làm lõi tự đánh giá, P0-8 phân quyền, nhật ký cho từng tiêu chí và từng minh chứng, P0-10 đào tạo và nghiệm thu với nhân viên thật cho từng đợt tự đánh giá; mẫu VNPT HIS báo cáo thống kê theo mô hình cơ sở, Viettel HIS quản lý khoa/phòng, FPT eHospital báo cáo cho nhà quản lý, Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử | Mỗi tiêu chí chất lượng có mức tự đánh giá, minh chứng truy vết được tới hồ sơ, văn bản hoặc số đo nguồn, người chấm và người kiểm tra chéo khác nhau, tiêu chí chấm cao không có minh chứng bị hạ về chưa đạt minh chứng chứ không giữ điểm đẹp; kế hoạch cải tiến từng tiêu chí chưa đạt có chủ sở hữu, hạn xử lý và bằng chứng đóng việc, quá hạn chưa đóng phải leo thang hội đồng chất lượng; điểm tự đánh giá đối chiếu được với kết quả kiểm tra của cơ quan quản lý hoặc đoàn đánh giá độc lập khi có, lệch điểm lớn phải phân tích nguyên nhân; số dòng ZZFAKE trong dữ liệu tự đánh giá và minh chứng bằng 0 | Thông tư 19/2013/TT-BYT về quản lý chất lượng dịch vụ khám, chữa bệnh tại bệnh viện và Quyết định 6858/QĐ-BYT ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam gồm 83 tiêu chí: tự đánh giá, kiểm tra và cải tiến chất lượng đúng khung còn hiệu lực, rà soát văn bản tiêu chuẩn chất lượng cơ bản còn hiệu lực tại thời điểm ký hợp đồng; Luật Khám bệnh, chữa bệnh 15/2023/QH15: quản lý chất lượng thuộc trách nhiệm của cơ sở, điểm tự đánh giá không thay giấy phép hoạt động và phạm vi chuyên môn; Luật Đấu thầu 22/2023/QH15: không khai mức chất lượng tự chấm thành chứng nhận đã đạt | Bệnh viện cấp quy chế quản trị chất lượng, thành viên hội đồng chất lượng, lịch tự đánh giá và đầu mối từng tiêu chí; dừng mở quản trị chất lượng qua hệ thống khi tiêu chí chưa có minh chứng truy vết, người chấm tự kiểm tra chính mình, kế hoạch cải tiến chưa có chủ sở hữu, hoặc dữ liệu tự đánh giá còn dòng ZZFAKE |
| 12.2 Báo cáo sự cố y khoa, tình huống suýt xảy ra và phân tích nguyên nhân gốc | P0-8 phân quyền, nhật ký và P1-6 báo cáo, bảng điều hành làm lõi báo cáo sự cố, P2-2 cảnh báo hỗ trợ quyết định cho khuyến cáo phòng ngừa, P0-10 đào tạo văn hóa báo cáo không đổ lỗi; mẫu Epic danh sách công việc theo vai trò cho việc xử lý sự cố cần xử lý, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mỗi sự cố y khoa và tình huống suýt xảy ra có phân loại mức độ tổn thương, hình thức báo cáo tự nguyện hay bắt buộc, thời điểm phát hiện, thời điểm báo cáo và người chịu trách nhiệm phân tích, sự cố nghiêm trọng báo cáo đúng hạn quy định và truy vết được tới hồ sơ nguồn; phân tích nguyên nhân gốc có khuyến cáo phòng ngừa, chủ sở hữu, hạn khắc phục và bằng chứng kiểm tra lại, khuyến cáo quá hạn chưa đóng phải leo thang; số sự cố tăng do văn hóa báo cáo tốt lên không bị diễn giải thành chất lượng giảm, số sự cố bằng 0 kéo dài ở khoa đông người bệnh bị đánh dấu nghi ngờ báo cáo thiếu chứ không khen thưởng; số dòng ZZFAKE trong dữ liệu sự cố bằng 0 | Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh: báo cáo tự nguyện, báo cáo bắt buộc và sự cố nghiêm trọng đúng danh mục, phân tích, phản hồi, khuyến cáo và khắc phục để phòng ngừa, không nhằm mục đích khác ngoài nâng cao chất lượng và an toàn người bệnh; Luật Khám bệnh, chữa bệnh 15/2023/QH15: quyền của người bệnh, giải quyết khiếu nại và trách nhiệm chuyên môn không bị thay bằng quy trình nội bộ; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: hồ sơ sự cố chỉ truy cập theo vai trò, báo cáo tổng hợp ẩn danh tính người bệnh và nhân viên khi không cần thiết | Bệnh viện cấp quy chế báo cáo sự cố, danh mục sự cố bắt buộc, đội phân tích nguyên nhân gốc và quy trình phản hồi người báo cáo; dừng tuyên bố an toàn người bệnh qua hệ thống khi sự cố nghiêm trọng báo cáo quá hạn, phân tích chưa có khuyến cáo và chủ sở hữu, người báo cáo bị xử lý kỷ luật vì báo cáo trung thực, hoặc dữ liệu sự cố còn dòng ZZFAKE |
| 12.3 An toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật, thủ thuật | P1-4 dược, vật tư và liên thông dữ liệu dược, P2-2 cảnh báo hỗ trợ quyết định và P1-6 báo cáo, bảng điều hành làm lõi an toàn, P0-2 danh mục dùng chung có hiệu lực theo thời gian cho thuốc nguy cơ cao và kháng sinh; mẫu Viettel HIS dược, vật tư và khoa/phòng, VNPT HIS kết nối xét nghiệm và chẩn đoán hình ảnh, FPT eHospital báo cáo cho nhà quản lý, Epic cảnh báo có màu kèm chữ trong không gian làm việc theo vai trò | Mỗi ca phản ứng có hại của thuốc, sai sót thuốc bị chặn trước khi tới người bệnh và nhiễm khuẩn liên quan chăm sóc y tế có phân loại, nguồn phát hiện và biện pháp khắc phục truy vết được tới hồ sơ nguồn; tuân thủ vệ sinh tay, dự phòng kháng sinh phẫu thuật và bảng kiểm an toàn phẫu thuật đo theo kỳ trên quan sát và hồ sơ thật, chưa đo được thì ghi chưa đo, không suy từ biểu mẫu đã điền; thuốc nguy cơ cao, thuốc kiểm soát đặc biệt đối chiếu khớp sổ theo dõi và tồn thực tế theo kỳ, lệch sổ bị điều tra chứ không điều chỉnh lặng lẽ; số dòng ZZFAKE trong dữ liệu an toàn thuốc, nhiễm khuẩn và phẫu thuật bằng 0 | Luật Dược 105/2016/QH13 và quy định dược cảnh giác còn hiệu lực: theo dõi, báo cáo phản ứng có hại của thuốc và quản lý thuốc kiểm soát đặc biệt đúng điều kiện; Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn trong các cơ sở khám bệnh, chữa bệnh: tổ chức, giám sát và phòng ngừa nhiễm khuẩn liên quan chăm sóc y tế đúng quy định còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15: phẫu thuật, thủ thuật đúng phạm vi chuyên môn, đồng ý của người bệnh và quy trình chuyên môn đã phê duyệt | Bệnh viện cấp danh mục thuốc nguy cơ cao, quy chế kiểm soát nhiễm khuẩn, bảng kiểm an toàn phẫu thuật và đầu mối dược lâm sàng, kiểm soát nhiễm khuẩn; dừng tuyên bố an toàn thuốc, nhiễm khuẩn, phẫu thuật qua hệ thống khi phản ứng có hại chưa báo cáo theo quy định, số đo tuân thủ chưa đo bị ghi là đạt, thuốc kiểm soát đặc biệt lệch sổ chưa điều tra, hoặc dữ liệu an toàn còn dòng ZZFAKE |
| 12.4 Đường lâm sàng, hướng dẫn chuyên môn và kiểm toán hồ sơ bệnh án | P2-2 cảnh báo hỗ trợ quyết định, P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao làm lõi kiểm toán, P0-5 chữ ký số hồ sơ và P0-8 phân quyền, nhật ký cho từng hồ sơ được kiểm toán; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, VNPT HIS hồ sơ bệnh án điện tử và báo cáo thống kê, FPT eHospital bệnh án điện tử và chữ ký số | Mỗi đường lâm sàng có phiên bản hướng dẫn chuyên môn được hội đồng chuyên môn phê duyệt, tiêu chí chọn hồ sơ kiểm toán và mẫu hồ sơ truy vết được tới hồ sơ bệnh án đã ký, lệch đường lâm sàng có lý do lâm sàng ghi trong hồ sơ chứ không tự động coi là sai phạm; kết quả kiểm toán hồ sơ phản hồi tới khoa, bác sĩ liên quan kèm kế hoạch cải tiến và kiểm toán lại, chưa kiểm toán lại thì ghi chưa đóng; thời gian cập nhật hồ sơ bệnh án điện tử và tính đầy đủ biểu mẫu đo theo kỳ trên hồ sơ thật, hồ sơ sửa sau ký phải để lại dấu vết; số dòng ZZFAKE trong mẫu hồ sơ kiểm toán bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử: hồ sơ đầy đủ, ký và xác nhận điện tử đúng quy định, không sửa hồ sơ làm sai lệch nội dung; hướng dẫn chẩn đoán, điều trị do Bộ Y tế ban hành và quy trình chuyên môn của cơ sở còn hiệu lực: đường lâm sàng không thay phán đoán lâm sàng của bác sĩ điều trị từng người bệnh; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: kiểm toán hồ sơ đúng mục đích quản lý chất lượng, truy cập tối thiểu cần thiết và ghi nhật ký | Bệnh viện cấp danh mục đường lâm sàng ưu tiên, hội đồng chuyên môn phê duyệt, quy chế kiểm toán hồ sơ và lịch phản hồi; dừng tuyên bố tuân thủ đường lâm sàng qua hệ thống khi hướng dẫn chưa phê duyệt, mẫu hồ sơ chưa truy vết được tới hồ sơ đã ký, lệch đường lâm sàng bị xử lý tự động không xét lý do lâm sàng, hoặc mẫu kiểm toán còn dòng ZZFAKE |
| 12.5 Trải nghiệm người bệnh, khiếu nại, khảo sát hài lòng và đồng thiết kế dịch vụ | P1-1 đăng ký, hàng đợi và nhắc hẹn, P1-2 ứng dụng người bệnh và P1-6 báo cáo, bảng điều hành làm lõi trải nghiệm, P0-8 phân quyền, nhật ký cho từng khiếu nại và từng phiếu khảo sát; mẫu FPT eHospital đăng ký khám qua ứng dụng và ki-ốt, hàng đợi thông minh, Viettel HIS tự đăng ký khám và tra cứu tại ki-ốt, VNPT HIS ứng dụng người bệnh đặt lịch, nhắc lịch và thông báo kết quả, Epic kênh người bệnh theo vai trò | Mỗi khiếu nại, phản ánh có mã tiếp nhận, phân loại, người chịu trách nhiệm, hạn trả lời và kết quả xử lý thông báo tới người bệnh, khiếu nại quá hạn chưa trả lời phải leo thang lãnh đạo cơ sở; khảo sát hài lòng công bố kèm cỡ mẫu, tỷ lệ phản hồi, cách chọn mẫu và kỳ khảo sát, mẫu chọn lọc người bệnh hài lòng bị đánh dấu không đại diện chứ không công bố thành mức hài lòng toàn cơ sở; cải tiến trải nghiệm chỉ ghi nhận kết quả khi đo trước và sau trên cùng định nghĩa chỉ số, chưa đo được thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu khiếu nại và khảo sát bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15: quyền của người bệnh, tiếp nhận và giải quyết khiếu nại, tố cáo trong khám, chữa bệnh đúng trình tự, không trả đũa người khiếu nại; Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 và quy định còn hiệu lực: thông tin dịch vụ, giá dịch vụ và giải quyết tranh chấp trung thực theo phạm vi áp dụng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: khảo sát và phản hồi chỉ dùng đúng mục đích cải tiến chất lượng, ẩn danh khi công bố tổng hợp | Bệnh viện cấp quy chế tiếp nhận khiếu nại, bộ câu hỏi khảo sát hài lòng, đầu mối chăm sóc người bệnh và quy trình đồng thiết kế dịch vụ; dừng tuyên bố trải nghiệm người bệnh qua hệ thống khi khiếu nại quá hạn chưa trả lời, khảo sát không công bố cỡ mẫu và cách chọn mẫu, người bệnh khiếu nại bị đối xử bất lợi, hoặc dữ liệu trải nghiệm còn dòng ZZFAKE |
| 12.6 Kiểm định chất lượng, công khai chỉ số và cải tiến liên tục có kiểm chứng | P1-6 báo cáo, bảng điều hành, P2-4 phân tích dữ liệu nâng cao và P2-2 cảnh báo hỗ trợ quyết định làm lõi đo lường chất lượng, P0-8 phân quyền, nhật ký cho từng chỉ số và từng quyết định cải tiến; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mỗi chỉ số chất lượng và an toàn có định nghĩa tử số, mẫu số, kỳ đo, nguồn dữ liệu, chủ sở hữu và điều chỉnh theo đặc điểm người bệnh khi so sánh giữa các khoa, đối chiếu được với báo cáo nguồn kỳ mẫu, chưa đủ dữ liệu thật thì ghi chưa đo, không nội suy thành đạt; hồ sơ kiểm định chất lượng đối chiếu được từng tiêu chí với minh chứng và kết quả tự đánh giá ở bước 12.1, kết luận kiểm định của tổ chức có thẩm quyền mới được công bố là kết quả kiểm định, tự đánh giá không ghi thành chứng nhận; chỉ số công khai kèm định nghĩa, kỳ đo và giới hạn diễn giải, nhóm báo cáo quá nhỏ lộ danh tính phải gộp hoặc ẩn; quyền truy cập dữ liệu chất lượng rà soát theo kỳ, thu hồi ngay khi hết vai trò và số dòng ZZFAKE trong dữ liệu kiểm định và công khai bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quản lý chất lượng và tiêu chuẩn chất lượng cơ bản đối với bệnh viện theo văn bản còn hiệu lực tại thời điểm triển khai: đánh giá, công nhận chất lượng đúng thẩm quyền, không tự phong chứng nhận; Luật Đấu thầu 22/2023/QH15: không khai mức chất lượng, giảm sự cố hay hài lòng chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: công khai chỉ số dùng dữ liệu tối thiểu cần thiết, không lộ danh tính người bệnh, nhân viên | Bệnh viện cấp bộ chỉ số chất lượng và an toàn, lịch kiểm định, đầu mối quản lý chất lượng và quy chế công bố chỉ số; dừng mở rộng chất lượng lâm sàng khi chỉ số chưa đo bị ghi là đạt, tự đánh giá bị công bố thành chứng nhận kiểm định, kiểm toán phát hiện sửa số lặng lẽ, hoặc quyền truy cập dữ liệu chất lượng chưa thu hồi của người đã hết vai trò |

- Giai đoạn 12 không tạo quyền tuyên bố mới: tự đánh giá chất lượng không
  thành chứng nhận kiểm định, báo cáo sự cố trung thực không thành cam kết
  không còn sự cố, đo tuân thủ vệ sinh tay và bảng kiểm phẫu thuật không
  thành cam kết không nhiễm khuẩn hay không tai biến, kiểm toán hồ sơ không
  thành cam kết mọi ca đều đúng đường lâm sàng, khảo sát hài lòng không thành
  cam kết mọi người bệnh đều hài lòng, chỉ số chất lượng đẹp không thành
  chứng nhận chất lượng.
- Điều kiện thoát giai đoạn: quản trị chất lượng và tự đánh giá theo bộ tiêu
  chí chất lượng bệnh viện, báo cáo sự cố y khoa, tình huống suýt xảy ra và
  phân tích nguyên nhân gốc, an toàn thuốc, kiểm soát nhiễm khuẩn và an toàn
  phẫu thuật, thủ thuật, đường lâm sàng, hướng dẫn chuyên môn và kiểm toán hồ
  sơ bệnh án, trải nghiệm người bệnh, khiếu nại, khảo sát hài lòng và đồng
  thiết kế dịch vụ, kiểm định chất lượng, công khai chỉ số và cải tiến liên
  tục có kiểm chứng đều đã dùng thật tại ít nhất một cơ sở vận hành thật hoặc
  ghi rõ mục chưa đạt kèm lý do được hai bên ký; residual dot-3194 liên quan
  tới tuyên bố chất lượng đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố
  tương ứng vẫn bị khóa theo NO-GO dot-3195. Thiếu một điều kiện này thì giai
  đoạn 12 chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi
  461/461 mục.

### Giai đoạn 13 — Đào tạo, nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật và phát triển năng lực chuyên môn

Giai đoạn 13 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 13
là lớp phát triển con người và tri thức bao quanh toàn bộ hành trình đã dựng
ở các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ, điều hành được
và chứng minh được chất lượng mà còn giúp ban giám đốc, hội đồng chuyên môn
và trưởng khoa chứng minh được năng lực của đội ngũ bằng bằng chứng: giấy
phép hành nghề và phạm vi hành nghề còn hiệu lực, giờ cập nhật kiến thức y
khoa liên tục tích lũy đúng quy định, đào tạo và thực hành lâm sàng được đánh
giá năng lực theo vị trí việc làm, chỉ đạo chuyên môn kỹ thuật và chuyển giao
kỹ thuật cho tuyến dưới có theo dõi khả năng duy trì, nghiên cứu khoa học và
thử nghiệm lâm sàng qua hội đồng đạo đức, tri thức lâm sàng được quản trị có
phiên bản và công bố khoa học trung thực. Thứ tự sáu bước dưới đây là thứ tự
phụ thuộc năng lực: chưa quản trị giấy phép và phạm vi hành nghề thì chưa xếp
đào tạo đúng người, chưa đánh giá năng lực trong cơ sở thì chưa chuyển giao
kỹ thuật cho tuyến dưới, chưa có hội đồng đạo đức và quy chế nghiên cứu thì
chưa mở thử nghiệm lâm sàng, chưa quản trị tri thức có phiên bản thì chưa
công bố khoa học từ dữ liệu hệ thống. Đây là lộ trình phụ thuộc, không phải
cam kết ngày tháng; không hứa ngày mọi nhân viên đủ giờ cập nhật kiến thức,
ngày chuyển giao kỹ thuật thành công, ngày có công bố khoa học hay ngày đạt
năng lực chuyên môn nào khi chưa có cơ sở vận hành thật nghiệm thu, và không
dùng giai đoạn 13 để hứa kèm tính năng P1 hoặc P2 trong phạm vi hợp đồng P0,
hay dùng sổ giờ đào tạo để che tồn đọng nghiệm thu của các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 13:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3201.md`,
chốt `docs/demo-gonogo-screenshots-dot3202.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3200.md`. Residual dot-3201 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `12b78d09e` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3202, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`bebe193d9` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final17 là ảnh
của chính cơ sở `bebe193d9`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 13, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10, giai đoạn 11 hay giai đoạn 12, không chứng minh
dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một
cổng, không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản
hiện hành và không chứng minh quản trị giấy phép hành nghề, đào tạo, chuyển
giao kỹ thuật, nghiên cứu khoa học hay thử nghiệm lâm sàng đã vận hành.
Bốn residual dot-3201 phải nói thẳng trong mọi hồ sơ đào tạo và nghiên cứu
giai đoạn 13: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc,
đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng
minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký
tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3200 đã bịt chín dạng
phá hoại hình thức của dot-3193 nhưng tồn đọng synonym và nội dung `RS2_SQL`
còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số
dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng residual nào bằng
bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ giấy
phép hành nghề, hồ sơ đào tạo và đánh giá năng lực, hồ sơ chỉ đạo chuyên môn
kỹ thuật và chuyển giao kỹ thuật, hồ sơ nghiên cứu và hội đồng đạo đức, hồ sơ
tri thức lâm sàng hay hồ sơ công bố khoa học ở bất kỳ bước giai đoạn 13 nào,
dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 13 (điều kiện bắt đầu, thiếu một mục là chưa mở đào tạo,
nghiên cứu khoa học và chỉ đạo chuyên môn kỹ thuật):** ít nhất một cơ sở vận
hành thật đã thoát giai đoạn 12 hoặc ghi rõ mục chưa đạt kèm lý do được hai
bên ký; bốn residual dot-3201 và năm tuyên bố NO-GO dot-3202 được ghi nguyên
văn vào hồ sơ đào tạo và nghiên cứu; bảng phạm vi P0, P1, P2 kèm trạng thái
bằng chứng còn hiệu lực cho từng chức danh hành nghề, từng khoa/phòng, từng
kỹ thuật chuyển giao và từng đề tài nghiên cứu; quy chế quản trị giấy phép
hành nghề và cập nhật kiến thức y khoa liên tục, quy chế đào tạo và đánh giá
năng lực, quy chế chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật, quy
chế nghiên cứu khoa học và hội đồng đạo đức, quy chế quản trị tri thức và
công bố khoa học cùng điều kiện dừng đã ký. Nếu khách hàng là cơ sở công lập,
hồ sơ giai đoạn 13 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không
khai đủ giờ cập nhật kiến thức, chuyển giao kỹ thuật thành công, thử nghiệm
lâm sàng hay công bố khoa học chưa nghiệm thu như đã vận hành, không khai số
pilot 99+1+0 thành năng lực chuyên môn, không khai residual chưa đóng thành
tính năng đã có.

| Bước giai đoạn 13 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 13.1 Quản trị giấy phép hành nghề, phạm vi hành nghề và cập nhật kiến thức y khoa liên tục | P0-8 phân quyền, nhật ký và P1-6 báo cáo, bảng điều hành làm lõi hồ sơ hành nghề, P0-10 đào tạo và nghiệm thu với nhân viên thật cho từng chức danh; mẫu Viettel HIS quản lý khoa/phòng và nhân viên, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý, Epic danh sách công việc theo vai trò | Mỗi người hành nghề có giấy phép, phạm vi hành nghề, cơ sở đăng ký hành nghề và hạn gia hạn truy vết được tới văn bản gốc, giấy phép sắp hết hạn được cảnh báo trước hạn theo quy chế, người hết hạn hoặc ngoài phạm vi bị chặn xếp ca và ký hồ sơ tương ứng; giờ cập nhật kiến thức y khoa liên tục tích lũy tối thiểu 120 giờ tín chỉ trong 05 năm liên tục đối chiếu được từng chứng nhận, hình thức cập nhật và cơ sở đào tạo, giờ ghi không có chứng nhận bị loại khỏi tổng chứ không giữ số đẹp; số dòng ZZFAKE trong dữ liệu giấy phép và giờ cập nhật bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15, Nghị định 96/2023/NĐ-CP và Thông tư 32/2023/TT-BYT: cập nhật kiến thức y khoa liên tục tối thiểu 120 giờ tín chỉ trong 05 năm liên tục là điều kiện gia hạn giấy phép hành nghề, hành nghề đúng phạm vi và đăng ký hành nghề; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: hồ sơ hành nghề chỉ truy cập theo vai trò; Luật Đấu thầu 22/2023/QH15: không khai đủ giờ cập nhật chưa đối chiếu chứng nhận thành năng lực đã chứng minh | Bệnh viện cấp danh sách người hành nghề, giấy phép và phạm vi hành nghề, quy chế cảnh báo gia hạn và đầu mối nhân sự; dừng tuyên bố quản trị hành nghề qua hệ thống khi giấy phép hết hạn vẫn xếp ca hoặc ký hồ sơ, giờ cập nhật không đối chiếu được chứng nhận, phạm vi hành nghề không rõ, hoặc dữ liệu hành nghề còn dòng ZZFAKE |
| 13.2 Đào tạo trong cơ sở, thực hành lâm sàng và đánh giá năng lực theo vị trí việc làm | P0-10 đào tạo, tài liệu theo vai trò và UAT làm lõi đào tạo, P1-6 báo cáo, bảng điều hành cho tiến độ và kết quả đánh giá, P2-2 cảnh báo hỗ trợ quyết định cho nội dung đào tạo theo sự cố và kiểm toán; mẫu Epic không gian làm việc theo vai trò và danh sách công việc cá nhân, Oracle Health cấu hình sâu theo cơ sở, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mỗi vị trí việc làm có khung năng lực, chương trình đào tạo, người hướng dẫn thực hành và bài đánh giá truy vết được tới kết quả từng nhân viên, nhân viên chưa đạt đánh giá năng lực không được giao độc lập kỹ thuật tương ứng; đào tạo lại sau sự cố y khoa, kiểm toán hồ sơ và thay đổi quy trình có danh sách người phải học, hạn hoàn thành và bằng chứng kiểm tra lại, quá hạn chưa học phải leo thang trưởng khoa; tỷ lệ hoàn thành đào tạo công bố kèm mẫu số là toàn bộ nhân viên thuộc diện phải học, chưa đo được năng lực thì ghi chưa đo, không suy từ điểm danh; số dòng ZZFAKE trong dữ liệu đào tạo và đánh giá bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Nghị định 96/2023/NĐ-CP: hướng dẫn thực hành, phạm vi hành nghề và điều kiện hành nghề độc lập đúng quy định còn hiệu lực; quy định đào tạo, bồi dưỡng viên chức và người lao động còn hiệu lực tại thời điểm triển khai: hồ sơ đào tạo trung thực, không cấp chứng nhận khi chưa học và chưa đánh giá; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: kết quả đánh giá năng lực chỉ dùng đúng mục đích quản trị nhân sự | Bệnh viện cấp khung năng lực từng vị trí, chương trình đào tạo, danh sách người hướng dẫn và quy chế đánh giá; dừng tuyên bố đào tạo qua hệ thống khi nhân viên chưa đạt năng lực vẫn giao độc lập kỹ thuật, điểm danh bị ghi thành đạt năng lực, chứng nhận cấp khi chưa đánh giá, hoặc dữ liệu đào tạo còn dòng ZZFAKE |
| 13.3 Chỉ đạo chuyên môn kỹ thuật, chuyển giao kỹ thuật và hội chẩn hỗ trợ tuyến dưới | P1-6 báo cáo, bảng điều hành và P1-7 giao diện lập trình ứng dụng mở làm lõi điều phối hỗ trợ, P2-1 khám chữa bệnh từ xa và hội chẩn trực tuyến cho hội chẩn hỗ trợ, P0-8 phân quyền, nhật ký cho từng đợt chuyển giao; mẫu VNPT HIS liên thông chia sẻ dữ liệu giữa các bệnh viện cùng hệ thống, Viettel HIS quản lý khoa/phòng cho nhiều quy mô bệnh viện, FPT eHospital báo cáo cho nhà quản lý, Epic dữ liệu quanh hồ sơ bệnh án điện tử cho hội chẩn | Mỗi kỹ thuật chuyển giao có khảo sát năng lực cơ sở nhận, kế hoạch đào tạo, danh sách nhân lực và trang thiết bị điều kiện, biên bản nghiệm thu và theo dõi khả năng triển khai, duy trì kỹ thuật tại cơ sở nhận theo kỳ, kỹ thuật chưa đủ điều kiện thì ghi chưa triển khai chứ không ghi đã chuyển giao; hội chẩn hỗ trợ truy vết được tới hồ sơ người bệnh, ý kiến chuyên môn và người chịu trách nhiệm điều trị, ca vượt khả năng cơ sở nhận được leo thang đúng tuyến; số dòng ZZFAKE trong dữ liệu chuyển giao và hội chẩn bằng 0 | Quyết định 3919/QĐ-BYT ngày 14/12/2026 về phân công chỉ đạo chuyên môn kỹ thuật trong khám bệnh, chữa bệnh: hướng dẫn chuyên môn, chuyển giao kỹ thuật, hội chẩn và đào tạo đúng phân công, kỹ thuật chỉ triển khai khi cơ sở đủ điều kiện và trong phạm vi chuyên môn được phép; Luật Khám bệnh, chữa bệnh 15/2023/QH15: danh mục kỹ thuật, phạm vi chuyên môn và trách nhiệm điều trị không bị thay bằng thỏa thuận hỗ trợ; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: hồ sơ hội chẩn chia sẻ tối thiểu cần thiết và ghi nhật ký | Bệnh viện cấp phân công chỉ đạo chuyên môn, danh mục kỹ thuật chuyển giao, đầu mối cơ sở nhận và lịch khảo sát, nghiệm thu; dừng tuyên bố chuyển giao kỹ thuật qua hệ thống khi cơ sở nhận chưa đủ nhân lực hoặc trang thiết bị, kỹ thuật ngoài phạm vi chuyên môn được phép, chưa theo dõi khả năng duy trì, hoặc dữ liệu chuyển giao còn dòng ZZFAKE |
| 13.4 Nghiên cứu khoa học, hội đồng đạo đức và thử nghiệm lâm sàng | P0-8 phân quyền, nhật ký và P1-6 báo cáo, bảng điều hành làm lõi hồ sơ nghiên cứu, P2-4 phân tích dữ liệu nâng cao cho phân tích nghiên cứu trên dữ liệu đã phê duyệt, P0-5 chữ ký số cho đề cương và chấp thuận; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi đề tài nghiên cứu có đề cương, chấp thuận của hội đồng đạo đức, người nghiên cứu chính, nguồn dữ liệu và thời hạn báo cáo truy vết được, nghiên cứu chưa có chấp thuận đạo đức không được truy xuất dữ liệu người bệnh cho nghiên cứu; thử nghiệm lâm sàng có phê duyệt của cơ quan có thẩm quyền, đồng ý tự nguyện của người tham gia, theo dõi biến cố bất lợi và báo cáo an toàn đúng hạn, lệch đề cương bị ghi nhận và xử lý chứ không sửa lặng lẽ; số dòng ZZFAKE trong dữ liệu nghiên cứu và thử nghiệm bằng 0 | Thông tư 43/2024/TT-BYT về hội đồng đạo đức trong nghiên cứu y sinh học: thẩm định đề cương, năng lực nghiên cứu viên và địa điểm nghiên cứu, chấp thuận hoặc không chấp thuận độc lập; Luật Dược 105/2016/QH13, Thông tư 29/2018/TT-BYT về thử thuốc trên lâm sàng và Thông tư 04/2020/TT-BYT về thực hành tốt thử thuốc trên lâm sàng theo văn bản còn hiệu lực; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: dữ liệu nghiên cứu ẩn danh hoặc mã hóa, đồng ý của người tham gia và truy cập tối thiểu cần thiết | Bệnh viện cấp quy chế nghiên cứu khoa học, thành viên hội đồng đạo đức, danh mục đề tài và đầu mối quản lý nghiên cứu; dừng mở nghiên cứu qua hệ thống khi đề tài chưa có chấp thuận đạo đức, người tham gia chưa đồng ý tự nguyện, biến cố bất lợi chưa báo cáo đúng hạn, hoặc dữ liệu nghiên cứu còn dòng ZZFAKE |
| 13.5 Thư viện y học, tài liệu chuyên môn và quản trị tri thức lâm sàng | P1-6 báo cáo, bảng điều hành và P2-2 cảnh báo hỗ trợ quyết định làm lõi tri thức, P0-2 danh mục dùng chung có hiệu lực theo thời gian cho hướng dẫn chuyên môn và phác đồ, P0-10 tài liệu theo vai trò; mẫu Bahmni và OpenMRS tìm kiếm toàn cục và hệ thống thiết kế có kỷ luật, Epic cảnh báo có màu kèm chữ, Oracle Health xem và ghi trên cùng một màn hình, VNPT HIS hồ sơ bệnh án điện tử và báo cáo thống kê | Mỗi hướng dẫn chuyên môn, phác đồ và tài liệu đào tạo có phiên bản, cơ quan hoặc hội đồng phê duyệt, ngày hiệu lực và văn bản thay thế truy vết được, tài liệu hết hiệu lực bị đánh dấu và không hiện như hướng dẫn hiện hành; tìm kiếm tri thức không dấu trả đúng tài liệu còn hiệu lực trước tài liệu cũ, lượt dùng tài liệu đo theo khoa và vai trò, chưa đo được thì ghi chưa đo; nội dung sao chép từ nguồn ngoài ghi rõ nguồn và quyền sử dụng, số dòng ZZFAKE trong dữ liệu tri thức bằng 0 | Luật Sở hữu trí tuệ và quy định bản quyền còn hiệu lực: tài liệu, giáo trình và cơ sở dữ liệu thư viện chỉ dùng trong phạm vi quyền được cấp, không sao chép tài liệu của hãng hay nhà xuất bản ngoài thỏa thuận; Luật Khám bệnh, chữa bệnh 15/2023/QH15: hướng dẫn chẩn đoán, điều trị và quy trình chuyên môn còn hiệu lực là căn cứ hành nghề, tri thức trong hệ thống không thay văn bản gốc; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: ca bệnh dùng đào tạo phải ẩn danh | Bệnh viện cấp danh mục hướng dẫn chuyên môn, phác đồ, tài liệu thư viện có quyền sử dụng và đầu mối cập nhật tri thức; dừng tuyên bố quản trị tri thức qua hệ thống khi tài liệu hết hiệu lực hiện như hiện hành, nguồn và quyền sử dụng không rõ, ca bệnh đào tạo lộ danh tính người bệnh, hoặc dữ liệu tri thức còn dòng ZZFAKE |
| 13.6 Công bố khoa học, sở hữu trí tuệ, đổi mới sáng tạo và đo lường năng lực | P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao làm lõi đo lường năng lực, P0-8 phân quyền, nhật ký cho từng công bố và từng sáng kiến; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, FPT eHospital báo cáo cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở | Mỗi công bố khoa học truy vết được tới đề tài đã chấp thuận đạo đức, bộ dữ liệu phân tích và đóng góp tác giả, số liệu công bố đối chiếu được với báo cáo nguồn, chưa đối chiếu được thì ghi chưa công bố chứ không ghi thành thành tích; sáng kiến đổi mới có vấn đề, giải pháp, kết quả đo trước và sau trên cùng định nghĩa chỉ số và quyết định áp dụng hay không, sáng kiến chưa đo kết quả không ghi thành hiệu quả đã chứng minh; chỉ số năng lực công bố kèm định nghĩa, kỳ đo và giới hạn diễn giải, quyền truy cập dữ liệu năng lực rà soát theo kỳ và số dòng ZZFAKE trong dữ liệu công bố và sáng kiến bằng 0 | Luật Sở hữu trí tuệ và quy định khoa học, công nghệ còn hiệu lực tại thời điểm triển khai: quyền tác giả, quyền sở hữu kết quả nghiên cứu và chuyển giao công nghệ đúng thỏa thuận; Luật Đấu thầu 22/2023/QH15: không khai công bố, sáng kiến hay năng lực chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: công bố dùng dữ liệu tối thiểu cần thiết, không lộ danh tính người bệnh, nhân viên | Bệnh viện cấp quy chế công bố khoa học, quy chế sáng kiến, đầu mối khoa học công nghệ và bộ chỉ số năng lực; dừng mở rộng đào tạo và nghiên cứu khi công bố chưa đối chiếu được dữ liệu nguồn, sáng kiến chưa đo bị ghi là hiệu quả, tranh chấp tác giả chưa xử lý, hoặc quyền truy cập dữ liệu năng lực chưa thu hồi của người đã hết vai trò |

- Giai đoạn 13 không tạo quyền tuyên bố mới: sổ giờ cập nhật kiến thức không
  thành cam kết mọi nhân viên đủ điều kiện gia hạn giấy phép, điểm danh đào
  tạo không thành năng lực chuyên môn, biên bản chuyển giao kỹ thuật không
  thành cam kết cơ sở nhận duy trì được kỹ thuật, chấp thuận đạo đức không
  thành cam kết kết quả nghiên cứu, thư viện tri thức không thành chứng nhận
  chuyên môn, công bố khoa học không thành chứng nhận chất lượng điều trị.
- Điều kiện thoát giai đoạn: quản trị giấy phép hành nghề, phạm vi hành nghề
  và cập nhật kiến thức y khoa liên tục, đào tạo trong cơ sở, thực hành lâm
  sàng và đánh giá năng lực theo vị trí việc làm, chỉ đạo chuyên môn kỹ
  thuật, chuyển giao kỹ thuật và hội chẩn hỗ trợ tuyến dưới, nghiên cứu khoa
  học, hội đồng đạo đức và thử nghiệm lâm sàng, thư viện y học, tài liệu
  chuyên môn và quản trị tri thức lâm sàng, công bố khoa học, sở hữu trí tuệ,
  đổi mới sáng tạo và đo lường năng lực đều đã dùng thật tại ít nhất một cơ
  sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký;
  residual dot-3201 liên quan tới tuyên bố đào tạo và nghiên cứu đã đóng bằng
  bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO
  dot-3202. Thiếu một điều kiện này thì giai đoạn 13 chưa thoát, dù pilot
  trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 14 — Tài chính bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế và bền vững tài chính

Giai đoạn 14 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 14
là lớp tài chính bao quanh toàn bộ hành trình đã dựng ở các giai đoạn trước,
để sản phẩm không chỉ đúng nghiệp vụ, điều hành được, chứng minh được chất
lượng và phát triển được năng lực mà còn giúp ban giám đốc, phòng tài chính
kế toán và hội đồng quản lý chứng minh được đồng tiền đi đúng đường bằng bằng
chứng: giá dịch vụ có căn cứ và hiệu lực theo thời gian, viện phí thu đủ và
đối soát khớp, hồ sơ bảo hiểm y tế gửi giám định đúng chuẩn và xuất toán được
xử lý tới từng dòng, mua sắm thuốc, vật tư, thiết bị đúng trình tự đấu thầu
và thanh toán theo nghiệm thu, sổ kế toán, hóa đơn điện tử, thuế và tài sản
đối chiếu được, chi phí theo ca bệnh và hiệu quả từng khoa, phòng đo trên
cùng định nghĩa chỉ số. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc chứng
từ: chưa quản trị giá và danh mục thu thì chưa thu viện phí đúng, chưa thu và
đối soát viện phí thì chưa quyết toán bảo hiểm y tế, chưa mua sắm đúng trình
tự thì chưa thanh toán nhà cung cấp, chưa hạch toán và kiểm toán nội bộ thì
chưa phân tích chi phí theo ca bệnh để ra quyết định bền vững tài chính. Đây
là lộ trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày giảm
xuất toán bảo hiểm y tế, ngày cân đối thu chi, ngày đạt mức tự chủ tài chính
nào hay ngày tiết kiệm chi phí mua sắm nào khi chưa có cơ sở vận hành thật
nghiệm thu, và không dùng giai đoạn 14 để hứa kèm tính năng P1 hoặc P2 trong
phạm vi hợp đồng P0, hay dùng báo cáo tài chính đẹp để che tồn đọng nghiệm
thu của các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 14:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3207.md`,
chốt `docs/demo-gonogo-screenshots-dot3208.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3200.md`. Residual dot-3207 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `3a0bfb8f5` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3208, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`12b78d09e` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final17 là ảnh
của chính cơ sở `12b78d09e`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 14, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12 hay giai đoạn 13,
không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán còn tắt theo
lệnh tập trung một cổng, không chứng minh thông báo thời gian thực đã đạt
trực tiếp trên bản hiện hành và không chứng minh giá dịch vụ, viện phí, giám
định bảo hiểm y tế, mua sắm đấu thầu, kế toán hay chi phí theo ca bệnh đã vận
hành. Bốn residual dot-3207 phải nói thẳng trong mọi hồ sơ tài chính giai
đoạn 14: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc,
đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng
minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký
tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3200 đã bịt chín dạng
phá hoại hình thức của dot-3193 nhưng tồn đọng synonym và nội dung `RS2_SQL`
còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số
dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng residual nào bằng
bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ giá dịch
vụ và tự chủ tài chính, hồ sơ viện phí và công nợ người bệnh, hồ sơ giám định
bảo hiểm y tế và xuất toán, hồ sơ mua sắm đấu thầu và thanh toán nhà cung
cấp, hồ sơ kế toán, hóa đơn điện tử và kiểm toán nội bộ hay hồ sơ chi phí
theo ca bệnh và công khai tài chính ở bất kỳ bước giai đoạn 14 nào, dù pilot
trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 14 (điều kiện bắt đầu, thiếu một mục là chưa mở tài
chính bệnh viện, chuỗi doanh thu và giám định bảo hiểm y tế):** ít nhất một cơ
sở vận hành thật đã thoát giai đoạn 13 hoặc ghi rõ mục chưa đạt kèm lý do được
hai bên ký; bốn residual dot-3207 và năm tuyên bố NO-GO dot-3208 được ghi
nguyên văn vào hồ sơ tài chính; bảng phạm vi P0, P1, P2 kèm trạng thái bằng
chứng còn hiệu lực cho từng danh mục thu, từng nguồn thanh toán, từng gói mua
sắm và từng kỳ kế toán; quy chế quản trị giá dịch vụ và tự chủ tài chính, quy
chế thu viện phí, tạm ứng, hoàn tiền và công nợ, quy chế giám định bảo hiểm y
tế và xử lý xuất toán, quy chế mua sắm, đấu thầu và thanh toán nhà cung cấp,
quy chế kế toán, hóa đơn điện tử, thuế, tài sản và kiểm toán nội bộ, quy chế
phân tích chi phí và công khai tài chính cùng điều kiện dừng đã ký. Nếu khách
hàng là cơ sở công lập, hồ sơ giai đoạn 14 phải trung thực theo Luật Đấu thầu
22/2023/QH15: không khai giảm xuất toán, cân đối thu chi, mức tự chủ tài
chính hay tiết kiệm mua sắm chưa nghiệm thu như đã vận hành, không khai số
pilot 99+1+0 thành năng lực tài chính, không khai residual chưa đóng thành
tính năng đã có.

| Bước giai đoạn 14 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 14.1 Quản trị giá dịch vụ, danh mục thu, dự toán và tự chủ tài chính | P0-3 danh mục chuẩn có hiệu lực theo thời gian và P1-6 báo cáo, bảng điều hành làm lõi giá và dự toán, P0-8 phân quyền, nhật ký cho từng lần đổi giá; mẫu VNPT HIS hoạch định nguồn lực bệnh viện và báo cáo thống kê theo mô hình cơ sở, Viettel HIS tài chính và viện phí, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý, Epic chuỗi doanh thu trên cùng hồ sơ người bệnh | Mỗi dịch vụ, thuốc, vật tư có giá, nguồn giá, văn bản căn cứ, ngày hiệu lực và người phê duyệt truy vết được, giá hết hiệu lực không áp cho lượt khám mới và đổi giá không sửa ngược chứng từ đã phát sinh; dự toán thu chi theo nguồn ngân sách nhà nước, quỹ bảo hiểm y tế, người bệnh chi trả và nguồn hợp pháp khác đối chiếu được với thực hiện từng kỳ, chênh lệch có giải trình chứ không điều chỉnh lặng lẽ; số dòng ZZFAKE trong dữ liệu giá và dự toán bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về nguồn tài chính và tự chủ tài chính của cơ sở khám bệnh, chữa bệnh, Nghị định 60/2021/NĐ-CP về cơ chế tự chủ tài chính của đơn vị sự nghiệp công lập trong lĩnh vực y tế - dân số và pháp luật về giá còn hiệu lực: dịch vụ do Nhà nước định giá thì áp đúng giá Nhà nước, dịch vụ tự định giá phải có căn cứ, công khai và quy chế chi tiêu nội bộ; Luật Đấu thầu 22/2023/QH15: không khai mức tự chủ hay cân đối thu chi chưa đối chiếu thành năng lực đã chứng minh | Bệnh viện cấp danh mục dịch vụ, bảng giá và văn bản căn cứ, quy chế chi tiêu nội bộ, dự toán và đầu mối tài chính; dừng tuyên bố quản trị giá qua hệ thống khi giá không rõ căn cứ vẫn thu tiền, đổi giá sửa ngược chứng từ cũ, dự toán không đối chiếu được thực hiện, hoặc dữ liệu giá còn dòng ZZFAKE |
| 14.2 Chuỗi doanh thu viện phí, tạm ứng, thu tiền, hoàn tiền và công nợ người bệnh | P0-6 hóa đơn điện tử và thanh toán làm lõi thu viện phí, P1-2 ứng dụng người bệnh cho lịch hẹn, hóa đơn và thanh toán, P0-8 phân quyền, nhật ký cho từng giao dịch tiền; mẫu FPT eHospital thanh toán viện phí trực tuyến và hàng đợi thông minh, Viettel HIS viện phí và bảo hiểm y tế, VNPT HIS thanh toán viện phí và báo cáo thống kê, Epic chi phí từ chỉ định chảy thẳng vào thanh toán | Mỗi khoản tạm ứng, thu tiền, hoàn tiền và công nợ truy vết được tới lượt khám, chứng từ và người thu, đối soát cuối ngày giữa tiền mặt, chuyển khoản, mã QR và báo cáo viện phí khớp từng khoản, khoản lệch có biên bản xử lý chứ không bù trừ lặng lẽ; người bệnh ra viện còn công nợ có trạng thái, lịch nhắc và phương án xử lý theo quy chế, miễn giảm viện phí có quyết định phê duyệt chứ không giảm tại quầy; số dòng ZZFAKE trong dữ liệu viện phí và công nợ bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quyền của người bệnh và chi trả chi phí khám bệnh, chữa bệnh, pháp luật về hóa đơn điện tử, thanh toán không dùng tiền mặt và quản lý thuế còn hiệu lực tại thời điểm triển khai: thu đúng giá đã công khai, hóa đơn phát hành đúng thời điểm, hoàn tiền đúng chứng từ gốc; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: thông tin thanh toán gắn hồ sơ người bệnh chỉ truy cập theo vai trò | Bệnh viện cấp quy chế thu, tạm ứng, hoàn tiền, miễn giảm và xử lý công nợ, tài khoản nhận thanh toán và đầu mối thu ngân; dừng tuyên bố chuỗi doanh thu qua hệ thống khi đối soát cuối ngày còn lệch chưa giải trình, hoàn tiền không có chứng từ gốc, miễn giảm không có phê duyệt, hoặc dữ liệu viện phí còn dòng ZZFAKE |
| 14.3 Giám định bảo hiểm y tế, dữ liệu XML, xử lý xuất toán và quyết toán quỹ | P0-4 xuất dữ liệu giám định bảo hiểm y tế dạng XML, ký số tổ chức và tra cứu kết quả làm lõi giám định, P0-3 danh mục chuẩn bảo hiểm y tế có hiệu lực theo thời gian, P1-6 báo cáo, bảng điều hành cho tỷ lệ xuất toán theo khoa và nguyên nhân; mẫu Viettel HIS nghiệp vụ bảo hiểm y tế, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý, VNPT HIS báo cáo thống kê theo mô hình cơ sở, Epic rà soát hồ sơ đòi thanh toán và quản lý từ chối thanh toán | Mỗi hồ sơ gửi giám định có dữ liệu XML đúng chuẩn hiện hành, ký số tổ chức, trạng thái tiếp nhận và kết quả giám định truy vết được tới từng dòng thuốc, dịch vụ kỹ thuật, vật tư; dòng bị xuất toán có nguyên nhân, khoa, phòng chịu trách nhiệm và trạng thái khiếu nại hoặc chấp nhận, tỷ lệ xuất toán công bố kèm mẫu số là tổng chi phí đề nghị thanh toán cùng kỳ, chưa đối chiếu được quyết toán quỹ thì ghi chưa quyết toán chứ không ghi đã thu; số dòng ZZFAKE trong dữ liệu giám định bằng 0 | Quyết định 130/QĐ-BYT ngày 18/01/2023 quy định chuẩn và định dạng dữ liệu đầu ra XML phục vụ quản lý, giám định, thanh toán chi phí khám bệnh, chữa bệnh, cùng văn bản sửa đổi, bổ sung còn hiệu lực tại thời điểm gửi: gửi đúng bảng dữ liệu, đúng hạn và ký số theo quy định; Luật Bảo hiểm y tế và quy định giám định, thanh toán chi phí khám bệnh, chữa bệnh bảo hiểm y tế còn hiệu lực: chỉ đề nghị thanh toán chi phí đúng phạm vi hưởng, đúng giá và có hồ sơ bệnh án chứng minh | Bệnh viện cấp mã cơ sở khám bệnh, chữa bệnh, chứng thư số tổ chức, tài khoản cổng giám định và đầu mối bảo hiểm y tế; dừng tuyên bố giám định qua hệ thống khi hồ sơ gửi không ký số hoặc sai chuẩn XML, xuất toán không rõ nguyên nhân vẫn ghi đã thu, quyết toán quỹ chưa đối chiếu, hoặc dữ liệu giám định còn dòng ZZFAKE |
| 14.4 Mua sắm, đấu thầu thuốc, vật tư, thiết bị, hợp đồng và thanh toán nhà cung cấp | P1-6 báo cáo, bảng điều hành và P0-8 phân quyền, nhật ký làm lõi hồ sơ mua sắm, P0-2 danh mục thuốc, vật tư có hiệu lực theo thời gian cho kế hoạch mua sắm; mẫu Viettel HIS dược, vật tư và tài chính, VNPT HIS hoạch định nguồn lực bệnh viện, FPT eHospital báo cáo cho nhà quản lý, Oracle Health dữ liệu hợp nhất cho phân tích chi phí mua sắm | Mỗi gói mua sắm có kế hoạch, hình thức lựa chọn nhà thầu, kết quả trúng thầu, hợp đồng, biên bản nghiệm thu, nhập kho và thanh toán truy vết được thành một chuỗi, thanh toán không vượt giá hợp đồng và khối lượng đã nghiệm thu; thuốc, vật tư thuộc danh mục mua sắm tập trung hoặc đàm phán giá được mua đúng kênh quy định, mua ngoài kênh có văn bản căn cứ và hạn mức rõ ràng; công nợ nhà cung cấp đối chiếu theo hợp đồng từng kỳ, số dòng ZZFAKE trong dữ liệu mua sắm và công nợ bằng 0 | Luật Đấu thầu 22/2023/QH15 về mua sắm tập trung, đàm phán giá và lựa chọn nhà thầu cung cấp thuốc, hóa chất, vật tư xét nghiệm, thiết bị y tế, Nghị định 24/2024/NĐ-CP quy định chi tiết thi hành theo văn bản còn hiệu lực: đúng hình thức, đúng trình tự, công khai kết quả và lưu hồ sơ đấu thầu; Luật Dược 105/2016/QH13 và Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế: thuốc, thiết bị mua vào phải rõ nguồn gốc, số lưu hành và điều kiện bảo quản, sử dụng | Bệnh viện cấp kế hoạch mua sắm, danh mục thuốc, vật tư, thiết bị cần mua, quy chế mua sắm và đầu mối dược, vật tư, thiết bị; dừng tuyên bố mua sắm qua hệ thống khi thanh toán trước nghiệm thu, mua ngoài kênh tập trung không có căn cứ, giá thanh toán vượt hợp đồng, hoặc dữ liệu mua sắm còn dòng ZZFAKE |
| 14.5 Kế toán, hóa đơn điện tử, thuế, tài sản cố định và kiểm toán nội bộ | P0-6 hóa đơn điện tử và đối soát, P0-8 phân quyền, nhật ký kiểm toán và P1-6 báo cáo, bảng điều hành làm lõi kế toán và kiểm toán nội bộ; mẫu VNPT HIS hoạch định nguồn lực bệnh viện và báo cáo thống kê, Viettel HIS tài chính cho nhiều quy mô bệnh viện, Epic chuỗi doanh thu hợp nhất hồ sơ người bệnh, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc | Mỗi bút toán truy vết được tới chứng từ gốc, kỳ kế toán khóa sổ có biên bản đối chiếu tiền, công nợ, tồn kho và tài sản, sửa bút toán kỳ đã khóa phải qua điều chỉnh có phê duyệt chứ không sửa lặng lẽ; hóa đơn điện tử phát hành, hủy, điều chỉnh đúng trạng thái và đối soát với báo cáo viện phí, nghĩa vụ thuế kê khai từ dữ liệu hệ thống đối chiếu được với tờ khai đã nộp; tài sản cố định có nguyên giá, khấu hao, kiểm kê và thanh lý truy vết được, kiến nghị kiểm toán nội bộ có chủ sở hữu và hạn khắc phục; số dòng ZZFAKE trong dữ liệu kế toán và tài sản bằng 0 | Luật Kế toán 88/2015/QH13 về chứng từ, sổ kế toán, báo cáo tài chính và lưu trữ chứng từ, pháp luật về hóa đơn điện tử, quản lý thuế và quản lý, sử dụng tài sản công còn hiệu lực tại thời điểm triển khai: hạch toán đúng chế độ kế toán áp dụng cho loại hình cơ sở, hóa đơn đúng quy định thuế, tài sản công quản lý đúng thẩm quyền; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: chứng từ gắn người bệnh chỉ truy cập theo vai trò kế toán | Bệnh viện cấp chế độ kế toán áp dụng, hệ thống tài khoản, quy chế kiểm toán nội bộ, danh mục tài sản và đầu mối kế toán trưởng; dừng tuyên bố kế toán qua hệ thống khi bút toán không có chứng từ gốc, kỳ đã khóa bị sửa lặng lẽ, hóa đơn lệch báo cáo viện phí chưa giải trình, hoặc dữ liệu kế toán còn dòng ZZFAKE |
| 14.6 Phân tích chi phí theo ca bệnh, hiệu quả khoa, phòng, bền vững tài chính và công khai tài chính | P2-5 thanh toán theo nhóm chẩn đoán và phân tích chi phí theo ca bệnh, P1-6 báo cáo, bảng điều hành và P2-4 phân tích dữ liệu nâng cao làm lõi phân tích tài chính; mẫu Epic phân tích dữ liệu quanh hồ sơ bệnh án điện tử và chuỗi doanh thu, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số chi phí theo ca bệnh, chi phí theo khoa, phòng và cân đối thu chi công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải, chi phí phân bổ gián tiếp ghi rõ phương pháp phân bổ chứ không trình bày như chi phí trực tiếp; dự báo dòng tiền và kịch bản bền vững tài chính ghi rõ giả định, chưa đo được hiệu quả thì ghi chưa đo, không suy từ một kỳ thuận lợi; công khai tài chính đúng nội dung, thời điểm và phạm vi quy định, quyền truy cập dữ liệu tài chính rà soát theo kỳ và số dòng ZZFAKE trong dữ liệu phân tích bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Nghị định 60/2021/NĐ-CP về tự chủ tài chính, phân phối kết quả tài chính và trích lập quỹ theo quy chế chi tiêu nội bộ, pháp luật về công khai ngân sách, tài chính và phòng, chống tham nhũng còn hiệu lực theo loại hình cơ sở: công khai đúng thẩm quyền, không dùng phân tích chi phí để từ chối người bệnh thuộc diện được hưởng; Luật Đấu thầu 22/2023/QH15: không khai hiệu quả tài chính, tiết kiệm mua sắm hay mức tự chủ chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số tài chính, phương pháp phân bổ chi phí, quy chế công khai tài chính và đầu mối phân tích; dừng mở rộng tài chính bệnh viện khi chỉ số chi phí không rõ định nghĩa và mẫu số, dự báo không ghi giả định, công khai tài chính sai phạm vi quy định, hoặc quyền truy cập dữ liệu tài chính chưa thu hồi của người đã hết vai trò |

- Giai đoạn 14 không tạo quyền tuyên bố mới: bảng giá dịch vụ không thành cam
  kết cân đối thu chi, đối soát viện phí khớp không thành cam kết không còn
  công nợ người bệnh, hồ sơ XML qua tiếp nhận không thành cam kết quỹ bảo
  hiểm y tế thanh toán đủ, kết quả đấu thầu không thành cam kết tiết kiệm mua
  sắm, khóa sổ kế toán không thành chứng nhận kiểm toán độc lập, phân tích
  chi phí theo ca bệnh không thành cam kết bền vững tài chính.
- Điều kiện thoát giai đoạn: quản trị giá dịch vụ, danh mục thu, dự toán và tự
  chủ tài chính, chuỗi doanh thu viện phí, tạm ứng, thu tiền, hoàn tiền và
  công nợ người bệnh, giám định bảo hiểm y tế, dữ liệu XML, xử lý xuất toán
  và quyết toán quỹ, mua sắm, đấu thầu thuốc, vật tư, thiết bị, hợp đồng và
  thanh toán nhà cung cấp, kế toán, hóa đơn điện tử, thuế, tài sản cố định và
  kiểm toán nội bộ, phân tích chi phí theo ca bệnh, hiệu quả khoa, phòng, bền
  vững tài chính và công khai tài chính đều đã dùng thật tại ít nhất một cơ
  sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký;
  residual dot-3207 liên quan tới tuyên bố tài chính đã đóng bằng bằng chứng
  trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO dot-3208. Thiếu một
  điều kiện này thì giai đoạn 14 chưa thoát, dù pilot trình diễn ghi 99+1+0 và
  ma trận rà soát ghi 461/461 mục.

### Giai đoạn 15 — Quản trị tổ chức, nhân lực y tế, quan hệ lao động và văn hóa bệnh viện

Giai đoạn 15 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 15
là lớp quản trị con người bao quanh toàn bộ hành trình đã dựng ở các giai
đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ, điều hành được, chứng minh
được chất lượng, phát triển được năng lực và bền vững tài chính mà còn giúp
ban giám đốc, phòng tổ chức cán bộ và hội đồng quản lý chứng minh được đúng
người, đúng vị trí, đúng phạm vi chuyên môn bằng bằng chứng: cơ cấu tổ chức,
định biên và vị trí việc làm có căn cứ phê duyệt, tuyển dụng, bổ nhiệm, luân
chuyển đúng trình tự, phân công chuyên môn và lịch trực không vượt giấy phép
hành nghề, chấm công, nghỉ phép và làm thêm giờ đối chiếu được, tiền lương,
phụ cấp đặc thù, thu nhập tăng thêm và bảo hiểm xã hội tính đúng chế độ,
đánh giá, thi đua khen thưởng và kỷ luật có hồ sơ, văn hóa an toàn, an toàn
lao động và quan hệ lao động được đo, người rời cơ sở bàn giao và bị thu hồi
quyền truy cập. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc hồ sơ nhân sự:
chưa có vị trí việc làm và định biên thì chưa tuyển dụng đúng chỉ tiêu, chưa
tuyển dụng và bổ nhiệm đúng trình tự thì chưa phân công chuyên môn, chưa
phân công và chấm công đúng thì chưa tính lương và bảo hiểm xã hội, chưa
đánh giá và xử lý kỷ luật có hồ sơ thì chưa đo được văn hóa tổ chức và giữ
chân nhân lực. Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng;
không hứa ngày đủ định biên nhân lực y tế, ngày giảm biến động nhân lực, ngày
tăng năng suất lao động hay ngày đạt văn hóa an toàn nào khi chưa có cơ sở
vận hành thật nghiệm thu, và không dùng giai đoạn 15 để hứa kèm tính năng P1
hoặc P2 trong phạm vi hợp đồng P0, hay dùng sơ đồ tổ chức đẹp để che tồn đọng
nghiệm thu của các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 15:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3214.md`,
chốt `docs/demo-gonogo-screenshots-dot3216.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3200.md`. Residual dot-3214 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `54ca40746` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3216, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`3a0bfb8f5` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final19 là ảnh
của chính cơ sở `3a0bfb8f5`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 15, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13 hay
giai đoạn 14, không chứng minh dữ liệu nội trú thật khi dịch vụ thanh toán
còn tắt theo lệnh tập trung một cổng, không chứng minh thông báo thời gian
thực đã đạt trực tiếp trên bản hiện hành và không chứng minh định biên, tuyển
dụng, lịch trực, tiền lương, bảo hiểm xã hội hay đánh giá nhân viên đã vận
hành. Bốn residual dot-3214 phải nói thẳng trong mọi hồ sơ nhân lực giai
đoạn 15: vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc,
đường nội trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng
minh trực tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký
tự Trung Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3200 đã bịt chín dạng
phá hoại hình thức của dot-3193 nhưng tồn đọng synonym và nội dung `RS2_SQL`
còn ngoài mô hình hình thức, chưa phải lần dọn thật và chưa chứng minh số
dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành. Chưa đóng residual nào bằng
bằng chứng trực tiếp thì không mở khóa tuyên bố tương ứng trong hồ sơ cơ cấu
tổ chức và vị trí việc làm, hồ sơ tuyển dụng, bổ nhiệm và luân chuyển, hồ sơ
phân công, lịch trực và chấm công, hồ sơ tiền lương và bảo hiểm xã hội, hồ sơ
đánh giá, thi đua khen thưởng và kỷ luật hay hồ sơ văn hóa, an toàn lao động
và bàn giao ở bất kỳ bước giai đoạn 15 nào, dù pilot trình diễn ghi 99+1+0 và
ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 15 (điều kiện bắt đầu, thiếu một mục là chưa mở quản trị
tổ chức, nhân lực y tế và quan hệ lao động):** ít nhất một cơ sở vận hành thật
đã thoát giai đoạn 14 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn
residual dot-3214 và năm tuyên bố NO-GO dot-3216 được ghi nguyên văn vào hồ sơ
nhân lực; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho
từng khoa, phòng, từng nhóm chức danh và từng kỳ lương; quy chế tổ chức và
hoạt động, đề án vị trí việc làm, quy chế tuyển dụng, bổ nhiệm, luân chuyển,
quy chế phân công, lịch trực, chấm công và nghỉ phép, quy chế tiền lương,
phụ cấp, thu nhập tăng thêm và bảo hiểm xã hội, quy chế đánh giá, thi đua
khen thưởng, kỷ luật, quy chế văn hóa, an toàn lao động và bàn giao cùng điều
kiện dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ sơ giai đoạn 15 phải
trung thực theo Luật Đấu thầu 22/2023/QH15: không khai đủ định biên, giảm biến
động nhân lực, tăng năng suất lao động hay văn hóa an toàn chưa nghiệm thu như
đã vận hành, không khai số pilot 99+1+0 thành năng lực quản trị nhân lực,
không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 15 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 15.1 Cơ cấu tổ chức, định biên, vị trí việc làm và mô tả công việc | P0-2 nhập dữ liệu tổ chức, khoa/phòng, nhân viên và P0-8 phân quyền theo vai trò làm lõi cơ cấu, P1-6 đa cơ sở cho cấu hình riêng từng cơ sở, P1-5 báo cáo quản trị cho biến động định biên; mẫu VNPT HIS quản lý khoa/phòng, nhân viên và hoạch định nguồn lực bệnh viện, Viettel HIS quản lý khoa/phòng cho nhiều quy mô bệnh viện, FPT eHospital báo cáo cho nhà quản lý, Epic không gian làm việc theo vai trò | Mỗi khoa, phòng, vị trí việc làm có quyết định thành lập hoặc phê duyệt, số lượng người làm việc, chức danh nghề nghiệp, mô tả công việc và người phụ trách truy vết được, thay đổi cơ cấu có hiệu lực theo thời gian và không sửa ngược hồ sơ nhân sự, phân công, chấm công đã phát sinh; vị trí trống, vị trí thừa so với định biên được báo cáo kèm kỳ đo và nguyên nhân chứ không tự điều chỉnh lặng lẽ; số dòng ZZFAKE trong dữ liệu tổ chức và vị trí việc làm bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về tổ chức cơ sở khám bệnh, chữa bệnh, phạm vi chuyên môn và giấy phép hoạt động, Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14 về vị trí việc làm và số lượng người làm việc trong đơn vị sự nghiệp công lập theo văn bản còn hiệu lực: cơ cấu và định biên phải có thẩm quyền phê duyệt, không tự lập khoa, phòng ngoài giấy phép hoạt động; Luật Đấu thầu 22/2023/QH15: không khai đủ định biên chưa đối chiếu thành năng lực đã chứng minh | Bệnh viện cấp quyết định thành lập, quy chế tổ chức và hoạt động, đề án vị trí việc làm, giấy phép hoạt động và đầu mối tổ chức cán bộ; dừng tuyên bố quản trị tổ chức qua hệ thống khi khoa, phòng chưa có căn cứ phê duyệt vẫn phân công người bệnh, đổi cơ cấu sửa ngược hồ sơ cũ, định biên không đối chiếu được danh sách nhân viên thật, hoặc dữ liệu tổ chức còn dòng ZZFAKE |
| 15.2 Tuyển dụng, bổ nhiệm, luân chuyển, quy hoạch cán bộ và hồ sơ nhân sự | P0-2 nhập và chuyển đổi hồ sơ nhân viên, P0-8 phân quyền, nhật ký cho từng quyết định nhân sự, P0-9 tài liệu và đào tạo hội nhập cho người mới; mẫu VNPT HIS quản lý nhân viên trong hoạch định nguồn lực bệnh viện, Viettel HIS danh mục nhân viên và vai trò cho nhiều quy mô, FPT eHospital chữ ký số gắn trách nhiệm tới người hành nghề, Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc cho hồ sơ nhân sự đa cơ sở | Mỗi đợt tuyển dụng, bổ nhiệm, luân chuyển, quy hoạch có chỉ tiêu, tiêu chuẩn, trình tự xét hoặc thi, kết quả, quyết định và ngày hiệu lực truy vết được tới từng người, người chưa đủ tiêu chuẩn chức danh hoặc chưa có giấy phép hành nghề phù hợp không được xếp vị trí hành nghề độc lập; hồ sơ nhân sự đối chiếu được văn bản gốc, thay đổi chức vụ, khoa, phòng có lịch sử và không xóa lịch sử cũ; số dòng ZZFAKE trong dữ liệu tuyển dụng và hồ sơ nhân sự bằng 0 | Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14 và Nghị định 115/2020/NĐ-CP về tuyển dụng, sử dụng và quản lý viên chức, cùng văn bản sửa đổi, bổ sung còn hiệu lực tại thời điểm tuyển dụng: đúng chỉ tiêu, tiêu chuẩn, trình tự và thẩm quyền bổ nhiệm; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về giấy phép hành nghề và phạm vi chuyên môn: chỉ phân công hành nghề trong phạm vi được phép; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: hồ sơ nhân sự chỉ truy cập theo vai trò tổ chức cán bộ | Bệnh viện cấp kế hoạch tuyển dụng, tiêu chuẩn chức danh, quy trình bổ nhiệm, luân chuyển, quy hoạch và đầu mối tổ chức cán bộ; dừng tuyên bố tuyển dụng, bổ nhiệm qua hệ thống khi quyết định không có căn cứ chỉ tiêu và tiêu chuẩn, người chưa đủ giấy phép vẫn xếp hành nghề độc lập, hồ sơ nhân sự không đối chiếu được văn bản gốc, hoặc dữ liệu nhân sự còn dòng ZZFAKE |
| 15.3 Phân công chuyên môn, lịch trực, chấm công, làm thêm giờ và nghỉ phép | P0-8 phân quyền theo vai trò và nhật ký cho từng ca trực, P1-5 báo cáo quản trị cho thiếu hụt nhân lực theo khoa, phòng, P1-8 thông báo thời gian thực cho thay đổi lịch trực chỉ khi đã chứng minh trực tiếp; mẫu Epic danh sách công việc cá nhân và phân công nhân lực quanh hồ sơ bệnh án điện tử, VNPT HIS quản lý khoa/phòng và nhân viên, Viettel HIS quản lý khoa/phòng cho nhiều quy mô bệnh viện, FPT eHospital hàng đợi thông minh gắn người phụ trách từng lượt khám | Mỗi ca trực, phân công chuyên môn truy vết được tới người, khoa, phòng, giấy phép hành nghề và phạm vi chuyên môn còn hiệu lực tại thời điểm trực, người hết hiệu lực giấy phép hoặc ngoài phạm vi chuyên môn bị chặn xếp ca độc lập; chấm công, làm thêm giờ, trực đêm, nghỉ phép đối chiếu được lịch trực, đơn đã phê duyệt và bảng lương kỳ tương ứng, giờ làm thêm vượt giới hạn quy định bị cảnh báo chứ không tự hợp thức hóa; số dòng ZZFAKE trong dữ liệu lịch trực và chấm công bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về giấy phép hành nghề, phạm vi chuyên môn và trách nhiệm người hành nghề, Bộ luật Lao động 45/2019/QH14 về thời giờ làm việc, làm thêm giờ, nghỉ ngơi, nghỉ hằng năm và làm việc ban đêm theo văn bản còn hiệu lực: xếp ca đúng phạm vi, đúng giới hạn thời giờ và trả chế độ trực, làm thêm đúng quy định; Luật An toàn, vệ sinh lao động 84/2015/QH13: ca trực kéo dài gây mệt mỏi là rủi ro an toàn người bệnh và an toàn lao động | Bệnh viện cấp quy chế phân công, lịch trực, chấm công, nghỉ phép, danh sách giấy phép hành nghề và đầu mối điều phối nhân lực; dừng tuyên bố phân công, lịch trực qua hệ thống khi người hết hiệu lực giấy phép vẫn trực độc lập, chấm công lệch lịch trực chưa giải trình, làm thêm giờ vượt giới hạn vẫn được duyệt lặng lẽ, hoặc dữ liệu lịch trực còn dòng ZZFAKE |
| 15.4 Tiền lương, phụ cấp đặc thù y tế, thu nhập tăng thêm và bảo hiểm xã hội | P0-6 hóa đơn điện tử và thanh toán làm lõi chi trả thu nhập, P0-8 phân quyền, nhật ký cho từng bảng lương, P1-5 báo cáo quản trị cho quỹ lương theo khoa, phòng và nguồn chi; mẫu Viettel HIS tài chính và viện phí cho nhiều quy mô bệnh viện, VNPT HIS hoạch định nguồn lực bệnh viện và báo cáo thống kê, FPT eHospital bảo hiểm xã hội và bảo hiểm y tế cho nhà quản lý, Epic chuỗi doanh thu hợp nhất hồ sơ người bệnh cho phân bổ chi phí nhân lực | Mỗi khoản lương, phụ cấp đặc thù, phụ cấp trực, thu nhập tăng thêm truy vết được tới hệ số, chức danh, chấm công, quyết định phê duyệt và nguồn chi, bảng lương đối chiếu khớp chấm công, lịch trực và chứng từ chi trả từng kỳ, khoản lệch có biên bản xử lý chứ không bù trừ lặng lẽ; đăng ký, đóng bảo hiểm xã hội bắt buộc đối chiếu được danh sách người lao động thuộc diện tham gia và tiền lương làm căn cứ đóng, chậm đóng hoặc đóng thiếu có trạng thái xử lý chứ không ghi đã đóng đủ; số dòng ZZFAKE trong dữ liệu lương và bảo hiểm xã hội bằng 0 | Bộ luật Lao động 45/2019/QH14 về tiền lương, thang lương, bảng lương và trả lương, Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14 về tiền lương và phụ cấp của viên chức, quy định phụ cấp đặc thù trong ngành y tế còn hiệu lực tại thời điểm chi trả: trả đúng chế độ, đúng đối tượng và công khai quy chế chi tiêu nội bộ; Luật Bảo hiểm xã hội 41/2024/QH15 có hiệu lực từ ngày 01/7/2025 về đăng ký, quản lý thu, đóng và hưởng bảo hiểm xã hội bắt buộc: không trốn đóng, chậm đóng và không khai đã đóng khi chưa đối chiếu cơ quan bảo hiểm xã hội | Bệnh viện cấp quy chế tiền lương, phụ cấp, thu nhập tăng thêm, thang lương, bảng lương, danh sách tham gia bảo hiểm xã hội và đầu mối kế toán, tổ chức cán bộ; dừng tuyên bố tiền lương qua hệ thống khi bảng lương lệch chấm công chưa giải trình, phụ cấp chi sai đối tượng, bảo hiểm xã hội chậm đóng vẫn ghi đã đóng đủ, hoặc dữ liệu lương còn dòng ZZFAKE |
| 15.5 Đánh giá, xếp loại, thi đua khen thưởng, kỷ luật và đạo đức nghề nghiệp | P1-5 báo cáo quản trị và P0-8 phân quyền, nhật ký làm lõi đánh giá và hồ sơ kỷ luật, P0-9 đào tạo và bài kiểm tra sau đào tạo cho kế hoạch khắc phục sau đánh giá; mẫu Epic danh sách công việc cá nhân và không gian làm việc theo vai trò, Oracle Health dữ liệu hợp nhất cho phân tích khối lượng công việc, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi kỳ đánh giá, xếp loại có tiêu chí gắn vị trí việc làm, sản phẩm công việc, người đánh giá, kết quả và ý kiến của người được đánh giá truy vết được, kết quả đánh giá không sửa ngược sau khi đã công bố mà không có quyết định điều chỉnh; thi đua khen thưởng có thành tích đối chiếu được số liệu nguồn, kỷ luật có trình tự, biên bản, quyết định và thời hạn xóa kỷ luật theo quy định, khiếu nại về đánh giá, kỷ luật có trạng thái và hạn trả lời; số dòng ZZFAKE trong dữ liệu đánh giá và kỷ luật bằng 0 | Nghị định 90/2020/NĐ-CP về đánh giá, xếp loại chất lượng cán bộ, công chức, viên chức và quy định xử lý kỷ luật viên chức, người lao động còn hiệu lực tại thời điểm đánh giá, xử lý: đúng tiêu chí, trình tự, thẩm quyền và quyền được giải trình; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về đạo đức nghề nghiệp, trách nhiệm người hành nghề và xử lý vi phạm hành nghề; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: kết quả đánh giá, kỷ luật chỉ công khai đúng phạm vi quy định, không dùng để bêu xấu cá nhân | Bệnh viện cấp quy chế đánh giá, thi đua khen thưởng, kỷ luật, bộ tiêu chí theo vị trí việc làm và đầu mối hội đồng thi đua, kỷ luật; dừng tuyên bố đánh giá qua hệ thống khi xếp loại không có tiêu chí và sản phẩm công việc, khen thưởng không đối chiếu được thành tích, kỷ luật sai trình tự vẫn ghi đã xử lý, hoặc dữ liệu đánh giá còn dòng ZZFAKE |
| 15.6 Văn hóa tổ chức, an toàn lao động, quan hệ lao động, giữ chân nhân lực và bàn giao khi rời cơ sở | P2-4 phân tích dữ liệu nâng cao và dự báo nhu cầu nhân lực, P1-5 báo cáo quản trị cho biến động nhân lực theo khoa, phòng, chức danh, P0-8 rà soát quyền định kỳ và thu hồi quyền khi rời cơ sở; mẫu Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc cho phân tích nhân lực, Epic phân công nhân lực quanh hồ sơ bệnh án điện tử, VNPT HIS hoạch định nguồn lực bệnh viện, Viettel HIS quản lý khoa/phòng cho nhiều quy mô bệnh viện | Mỗi chỉ số biến động nhân lực, nghỉ việc, tai nạn lao động, bệnh nghề nghiệp, hài lòng nhân viên công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải, chưa đo được văn hóa an toàn hay hiệu quả giữ chân thì ghi chưa đo, không suy từ một kỳ thuận lợi; khám sức khỏe định kỳ, huấn luyện an toàn lao động và trang bị bảo hộ truy vết được tới từng người thuộc diện, tranh chấp lao động và ý kiến công đoàn có trạng thái xử lý; người nghỉ việc, nghỉ hưu, chuyển công tác bàn giao hồ sơ, tài sản và bị thu hồi quyền truy cập, tài khoản, chữ ký số đúng thời điểm hiệu lực, quyền truy cập dữ liệu nhân sự rà soát theo kỳ và số dòng ZZFAKE trong dữ liệu văn hóa, an toàn lao động bằng 0 | Luật An toàn, vệ sinh lao động 84/2015/QH13 về huấn luyện, khám sức khỏe, bảo hộ lao động và phòng ngừa tai nạn lao động, bệnh nghề nghiệp, Bộ luật Lao động 45/2019/QH14 về đối thoại, thương lượng tập thể, tranh chấp lao động và chấm dứt hợp đồng lao động, Luật Công đoàn 50/2024/QH15 về quyền, trách nhiệm của công đoàn và người sử dụng lao động theo văn bản còn hiệu lực: không dùng chỉ số văn hóa để che vi phạm an toàn lao động, không cản trở hoạt động công đoàn hợp pháp; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Luật Đấu thầu 22/2023/QH15: không khai văn hóa an toàn, giữ chân nhân lực hay năng suất lao động chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp quy chế văn hóa, an toàn lao động, thỏa ước lao động tập thể nếu có, quy trình bàn giao khi rời cơ sở và đầu mối công đoàn, an toàn lao động; dừng mở rộng quản trị nhân lực khi chỉ số biến động không rõ định nghĩa và mẫu số, tai nạn lao động không rõ nguyên nhân vẫn ghi đã khắc phục, người đã rời cơ sở còn quyền truy cập, hoặc tranh chấp lao động chưa xử lý vẫn tuyên bố quan hệ lao động hài hòa |

- Giai đoạn 15 không tạo quyền tuyên bố mới: sơ đồ tổ chức không thành cam
  kết đủ định biên, quyết định tuyển dụng không thành cam kết người được
  tuyển hành nghề đúng phạm vi, lịch trực đủ tên không thành cam kết an toàn
  người bệnh, bảng lương khớp chấm công không thành chứng nhận đã đóng đủ bảo
  hiểm xã hội, xếp loại tốt không thành cam kết năng lực chuyên môn, khảo sát
  hài lòng nhân viên không thành cam kết văn hóa an toàn.
- Điều kiện thoát giai đoạn: cơ cấu tổ chức, định biên, vị trí việc làm và mô
  tả công việc, tuyển dụng, bổ nhiệm, luân chuyển, quy hoạch cán bộ và hồ sơ
  nhân sự, phân công chuyên môn, lịch trực, chấm công, làm thêm giờ và nghỉ
  phép, tiền lương, phụ cấp đặc thù y tế, thu nhập tăng thêm và bảo hiểm xã
  hội, đánh giá, xếp loại, thi đua khen thưởng, kỷ luật và đạo đức nghề
  nghiệp, văn hóa tổ chức, an toàn lao động, quan hệ lao động, giữ chân nhân
  lực và bàn giao khi rời cơ sở đều đã dùng thật tại ít nhất một cơ sở vận
  hành thật hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; residual
  dot-3214 liên quan tới tuyên bố nhân lực đã đóng bằng bằng chứng trực tiếp
  hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO dot-3216. Thiếu một điều
  kiện này thì giai đoạn 15 chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma
  trận rà soát ghi 461/461 mục.

### Giai đoạn 16 — Y tế số, an toàn thông tin, bảo vệ dữ liệu và quản trị công nghệ bệnh viện

Giai đoạn 16 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 16
là lớp quản trị công nghệ và niềm tin số bao quanh toàn bộ hành trình đã
dựng ở các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ, điều hành
được, chứng minh được chất lượng, phát triển được năng lực, bền vững tài
chính và đúng người, đúng vị trí mà còn giúp ban giám đốc, bộ phận công nghệ
thông tin và hội đồng quản lý chứng minh được hệ thống đáng tin bằng bằng
chứng: kiến trúc và danh mục ứng dụng có chủ sở hữu, thay đổi công nghệ có
phê duyệt và quay lui, danh tính, truy cập và đặc quyền đúng vai trò, dữ
liệu cá nhân và dữ liệu sức khỏe chỉ xử lý đúng mục đích và đúng quyền, sao
lưu phục hồi được và sự cố an toàn thông tin ứng phó có hồ sơ, tích hợp và
nhà cung cấp công nghệ bị ràng buộc bằng thỏa thuận và khóa truy cập thu
hồi được, đo lường và kiểm toán công nghệ công bố kèm giới hạn diễn giải.
Thứ tự sáu bước dưới đây là thứ tự phụ thuộc hồ sơ công nghệ: chưa có kiến
trúc và danh mục ứng dụng thì chưa phân loại được hệ thống theo cấp độ an
toàn thông tin, chưa quản trị danh tính và đặc quyền thì chưa bảo vệ được dữ
liệu theo vai trò, chưa bảo vệ dữ liệu và sao lưu, phục hồi thì chưa tích
hợp an toàn với đối tác, chưa đo lường và kiểm toán thì chưa chứng minh được
niềm tin số. Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng; không
hứa ngày đạt cấp độ an toàn thông tin, ngày không còn sự cố, ngày không rò
rỉ dữ liệu hay ngày tích hợp toàn bộ đối tác nào khi chưa có cơ sở vận hành
thật nghiệm thu, và không dùng giai đoạn 16 để hứa kèm tính năng P1 hoặc P2
trong phạm vi hợp đồng P0, hay dùng sơ đồ kiến trúc đẹp để che tồn đọng
nghiệm thu của các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 16:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3222.md`,
chốt `docs/demo-gonogo-screenshots-dot3223.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3225.md`. Residual dot-3222 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `4b37c4faf` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3223, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`54ca40746` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final20 là ảnh
của chính cơ sở `54ca40746`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 16, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai
đoạn 14 hay giai đoạn 15, không chứng minh dữ liệu nội trú thật khi dịch vụ
thanh toán còn tắt theo lệnh tập trung một cổng, không chứng minh thông báo
thời gian thực đã đạt trực tiếp trên bản hiện hành và không chứng minh kiến
trúc, danh tính, đặc quyền, bảo vệ dữ liệu, sao lưu, phục hồi hay ứng phó sự
cố an toàn thông tin đã vận hành. Bốn residual dot-3222 phải nói thẳng trong
mọi hồ sơ công nghệ giai đoạn 16: vòng 11 còn PASS* vì thiếu định nghĩa dữ
liệu nhà cung cấp gốc, đường nội trú còn degrade có kiểm soát, thông báo
thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực phía
backend, tên tổ chức mẫu còn ký tự Trung Quốc chờ tên bệnh viện thật. Rà soát
ZZFAKE dot-3225 đã bịt chín dạng phá hoại hình thức nữa nhưng tồn đọng
synonym, view, hàm ngoài sổ và nội dung `RS2_SQL` còn ngoài mô hình hình
thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên
cơ sở dữ liệu vận hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì
không mở khóa tuyên bố tương ứng trong hồ sơ kiến trúc và thay đổi công
nghệ, hồ sơ danh tính, truy cập và đặc quyền, hồ sơ bảo vệ dữ liệu cá nhân
và dữ liệu sức khỏe, hồ sơ sao lưu, phục hồi và ứng phó sự cố, hồ sơ tích
hợp, giao diện lập trình ứng dụng và nhà cung cấp công nghệ hay hồ sơ đo
lường, kiểm toán công nghệ ở bất kỳ bước giai đoạn 16 nào, dù pilot trình
diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 16 (điều kiện bắt đầu, thiếu một mục là chưa mở y tế
số, an toàn thông tin và bảo vệ dữ liệu):** ít nhất một cơ sở vận hành thật
đã thoát giai đoạn 15 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn
residual dot-3222 và năm tuyên bố NO-GO dot-3223 được ghi nguyên văn vào hồ sơ
công nghệ; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho
từng hệ thống, từng nhóm dữ liệu và từng nhà cung cấp công nghệ; chiến lược
y tế số, kiến trúc hệ thống, quy chế quản trị thay đổi, quy chế an toàn thông
tin, danh tính, truy cập và đặc quyền, quy chế bảo vệ dữ liệu cá nhân và dữ
liệu sức khỏe, quy chế sao lưu, phục hồi và ứng phó sự cố, quy chế tích hợp
và nhà cung cấp công nghệ, quy chế đo lường và kiểm toán công nghệ cùng điều
kiện dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ sơ giai đoạn 16 phải
trung thực theo Luật Đấu thầu 22/2023/QH15: không khai cấp độ an toàn thông
tin, không rò rỉ dữ liệu, phục hồi sau sự cố hay tích hợp đối tác chưa nghiệm
thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực an toàn thông
tin, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 16 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 16.1 Chiến lược y tế số, kiến trúc hệ thống, danh mục ứng dụng và quản trị thay đổi công nghệ | P0-10 cài đặt, sao lưu, tài liệu vận hành và P0-8 phân quyền, nhật ký làm lõi danh mục ứng dụng, P1-6 đa cơ sở cho kiến trúc dùng chung và cấu hình riêng từng cơ sở, P1-5 báo cáo quản trị cho danh mục hệ thống và thay đổi; mẫu VNPT HIS quản lý tổng thể cho nhiều mô hình cơ sở, Viettel HIS quản lý khoa, phòng, dược, vật tư, tài chính cho nhiều quy mô bệnh viện, FPT eHospital bệnh án điện tử và báo cáo cho nhà quản lý, Epic không gian làm việc theo vai trò | Mỗi ứng dụng, hệ thống trong danh mục có chủ sở hữu nghiệp vụ, chủ sở hữu kỹ thuật, nhóm dữ liệu xử lý, cấp độ an toàn thông tin dự kiến và trạng thái vòng đời truy vết được, thay đổi kiến trúc, phiên bản, cấu hình trọng yếu có phê duyệt, kế hoạch quay lui và hiệu lực theo thời gian, không sửa ngược nhật ký vận hành đã phát sinh; hệ thống ngoài danh mục, hệ thống hết vòng đời được báo cáo kèm kỳ đo và kế hoạch xử lý chứ không tự gia hạn lặng lẽ; số dòng ZZFAKE trong dữ liệu danh mục ứng dụng bằng 0 | Luật An toàn thông tin mạng 86/2015/QH13 và quy định xác định cấp độ an toàn thông tin còn hiệu lực: hệ thống phải được phân loại và bảo vệ theo cấp độ, không tự tuyên bố cấp độ khi chưa có hồ sơ và phê duyệt theo quy định; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về hồ sơ bệnh án và trách nhiệm người hành nghề: thay đổi công nghệ không được làm mất truy vết hồ sơ đã ký; Luật Đấu thầu 22/2023/QH15: không khai kiến trúc hay cấp độ an toàn thông tin chưa nghiệm thu thành năng lực đã chứng minh | Bệnh viện cấp chiến lược y tế số, sơ đồ kiến trúc hiện trạng, danh mục ứng dụng, quy chế quản trị thay đổi và đầu mối công nghệ thông tin; dừng tuyên bố quản trị kiến trúc qua hệ thống khi ứng dụng xử lý dữ liệu sức khỏe không có trong danh mục, thay đổi trọng yếu không có phê duyệt và quay lui, cấp độ an toàn thông tin tự khai không hồ sơ, hoặc dữ liệu danh mục ứng dụng còn dòng ZZFAKE |
| 16.2 An toàn thông tin, danh tính, truy cập, đặc quyền và nhật ký kiểm toán | P0-8 phân quyền theo vai trò, nhật ký kiểm toán làm lõi danh tính và đặc quyền, P0-2 dữ liệu nhân viên làm nguồn danh tính, P1-8 thông báo thời gian thực cho cảnh báo truy cập bất thường chỉ khi đã chứng minh trực tiếp; mẫu Epic không gian làm việc theo vai trò và danh sách công việc cá nhân, VNPT HIS quản lý khoa, phòng, nhân viên, Viettel HIS danh mục nhân viên và vai trò cho nhiều quy mô, FPT eHospital chữ ký số gắn trách nhiệm tới người hành nghề | Mỗi tài khoản truy vết được tới một người thật, một vai trò và một phạm vi dữ liệu còn hiệu lực, tài khoản dùng chung, tài khoản đặc quyền không có chủ sở hữu bị chặn hoặc thu hồi theo kỳ rà soát, người rời cơ sở, chuyển vị trí bị thu hồi hoặc điều chỉnh quyền đúng thời điểm hiệu lực; hành động ngoài quyền trong bộ ca thử bị chặn và ghi nhật ký đủ người, thời gian, đối tượng, nhật ký kiểm toán không sửa, không xóa lặng lẽ và tra cứu được khi điều tra sự cố; số dòng ZZFAKE trong dữ liệu danh tính và phân quyền bằng 0 | Luật An toàn thông tin mạng 86/2015/QH13, Luật An ninh mạng 24/2018/QH14 và quy định bảo vệ hệ thống thông tin theo cấp độ còn hiệu lực: kiểm soát truy cập, nhật ký và ứng phó sự cố đúng cấp độ đã phê duyệt; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: truy cập dữ liệu cá nhân chỉ đúng mục đích, đúng vai trò và có truy vết; Luật Giao dịch điện tử 20/2023/QH15: chữ ký điện tử và thông điệp dữ liệu phải kiểm tra được tính toàn vẹn và người ký | Bệnh viện cấp quy chế an toàn thông tin, ma trận vai trò và quyền, danh sách tài khoản đặc quyền và đầu mối an toàn thông tin; dừng tuyên bố an toàn thông tin qua hệ thống khi tài khoản dùng chung vẫn truy cập dữ liệu sức khỏe, người đã rời cơ sở còn quyền, nhật ký kiểm toán sửa hoặc xóa được lặng lẽ, hoặc dữ liệu phân quyền còn dòng ZZFAKE |
| 16.3 Bảo vệ dữ liệu cá nhân, dữ liệu sức khỏe, đồng ý và quyền của người bệnh, nhân viên | P0-8 phân quyền, nhật ký cho từng lần truy xuất dữ liệu sức khỏe, P0-9 tài liệu và đào tạo cho quy chế bảo vệ dữ liệu, P2-5 quản trị dữ liệu thứ cấp cho chia sẻ và nghiên cứu sau khi giai đoạn 9 thoát thật; mẫu Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc cho phân tích có truy vết, Epic hồ sơ bệnh án điện tử theo vai trò, FPT eHospital bệnh án điện tử và chữ ký số, VNPT HIS quản lý tổng thể bệnh viện | Mỗi nhóm dữ liệu cá nhân, dữ liệu sức khỏe có mục đích xử lý, căn cứ xử lý, thời hạn lưu trữ, vai trò được truy cập và biện pháp bảo vệ truy vết được, yêu cầu của chủ thể dữ liệu về truy cập, chỉnh sửa, hạn chế xử lý, rút đồng ý khi thuộc trường hợp áp dụng có trạng thái và hạn trả lời; chia sẻ dữ liệu ra ngoài cơ sở có thỏa thuận, phạm vi tối thiểu và nhật ký cấp, thu hồi, dữ liệu dùng cho báo cáo, nghiên cứu được ẩn danh hoặc gộp nhóm khi nhóm quá nhỏ lộ danh tính; số dòng ZZFAKE trong dữ liệu bảo vệ dữ liệu cá nhân bằng 0 | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: xử lý dữ liệu cá nhân đúng mục đích, đúng căn cứ, bảo đảm quyền của chủ thể dữ liệu và đánh giá tác động khi thuộc trường hợp quy định; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về hồ sơ bệnh án, bảo mật thông tin người bệnh và trách nhiệm người hành nghề; Luật An toàn thông tin mạng 86/2015/QH13: biện pháp kỹ thuật và quản lý tương xứng cấp độ hệ thống | Bệnh viện cấp quy chế bảo vệ dữ liệu cá nhân, danh mục nhóm dữ liệu và mục đích xử lý, mẫu đồng ý và đầu mối bảo vệ dữ liệu; dừng tuyên bố bảo vệ dữ liệu qua hệ thống khi dữ liệu sức khỏe chia sẻ ngoài cơ sở không thỏa thuận và không nhật ký, yêu cầu của chủ thể dữ liệu không có trạng thái xử lý, báo cáo nhóm nhỏ lộ danh tính vẫn công bố, hoặc dữ liệu bảo vệ dữ liệu còn dòng ZZFAKE |
| 16.4 Sao lưu, phục hồi, liên tục vận hành công nghệ và ứng phó sự cố an toàn thông tin | P0-7 sao lưu, phục hồi và P0-10 tài liệu vận hành làm lõi liên tục vận hành, P1-5 báo cáo quản trị cho sự cố và thời gian phục hồi, P1-8 thông báo thời gian thực cho cảnh báo sự cố chỉ khi đã chứng minh trực tiếp; mẫu VNPT HIS quản lý tổng thể cho nhiều mô hình cơ sở, Viettel HIS quản lý cho nhiều quy mô bệnh viện, Epic danh sách công việc cá nhân cho việc cần xử lý khi sự cố, Oracle Health dữ liệu hợp nhất cho đối chiếu sau phục hồi | Mỗi hệ thống trọng yếu có lịch sao lưu, bản sao tách khỏi hệ thống chính, diễn tập phục hồi vào môi trường riêng đăng nhập và mở được hồ sơ mẫu, thời gian phục hồi và dữ liệu mất tối đa đo được so với cam kết đã thỏa thuận, chưa diễn tập thì ghi chưa đo; sự cố an toàn thông tin, gián đoạn vận hành có phân loại mức độ, người chỉ huy ứng phó, nhật ký quyết định, thông báo theo quy định còn hiệu lực và bài học sau sự cố, sự cố chưa rõ nguyên nhân không ghi đã khắc phục; số dòng ZZFAKE trong dữ liệu sao lưu và sự cố bằng 0 | Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 về bảo vệ hệ thống, ứng phó và thông báo sự cố theo quy định còn hiệu lực; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP về xử lý vi phạm dữ liệu cá nhân và thông báo khi thuộc trường hợp quy định; Luật Khám bệnh, chữa bệnh 15/2023/QH15: gián đoạn công nghệ không được làm mất hồ sơ bệnh án và trách nhiệm chăm sóc người bệnh | Bệnh viện cấp quy chế sao lưu, phục hồi, kế hoạch liên tục vận hành, quy trình ứng phó sự cố và đầu mối chỉ huy sự cố; dừng tuyên bố liên tục vận hành qua hệ thống khi bản sao lưu chưa từng diễn tập phục hồi, sự cố rò rỉ dữ liệu chưa rõ phạm vi vẫn ghi đã xử lý xong, hồ sơ đã ký không truy xuất được sau phục hồi, hoặc dữ liệu sự cố còn dòng ZZFAKE |
| 16.5 Tích hợp, liên thông, quản trị giao diện lập trình ứng dụng và nhà cung cấp công nghệ | P1-7 giao diện lập trình ứng dụng mở và khóa truy cập đối tác sau khi giai đoạn 2 thoát thật, P0-8 phân quyền, nhật ký cho từng khóa và từng bản ghi liên thông, P2-2 liên thông chuẩn quốc tế sau khi giai đoạn 8 thoát thật; mẫu Oracle Health dữ liệu hợp nhất nhiều môi trường chăm sóc, Epic hồ sơ bệnh án điện tử theo vai trò, VNPT HIS quản lý tổng thể bệnh viện, FPT eHospital bệnh án điện tử và chữ ký số | Mỗi tích hợp, đối tác có thỏa thuận xử lý dữ liệu, phạm vi dữ liệu tối thiểu, khóa truy cập có chủ sở hữu, thời hạn và diễn tập thu hồi, lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo trùng, khóa sai, khóa hết hạn bị chặn và ghi nhật ký; nhà cung cấp công nghệ truy cập dữ liệu thật chỉ trong phạm vi, thời gian và mục đích đã phê duyệt, hết hợp đồng hoặc hết mục đích thì thu hồi khóa, tài khoản và bàn giao dữ liệu, tài liệu vận hành; số dòng ZZFAKE trong môi trường thử tích hợp ngoài dữ liệu giả đánh dấu bằng 0 trên dữ liệu vận hành | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP về chia sẻ, chuyển dữ liệu cá nhân và trách nhiệm của bên xử lý dữ liệu, hồ sơ chuyển dữ liệu ra nước ngoài khi thuộc trường hợp quy định; Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 về bảo vệ hệ thống kết nối; Luật Đấu thầu 22/2023/QH15: không khai tích hợp đối tác chưa nghiệm thu thành năng lực đã chứng minh | Bệnh viện cấp danh mục tích hợp, thỏa thuận xử lý dữ liệu với đối tác, quy chế cấp và thu hồi khóa, đầu mối quản trị nhà cung cấp công nghệ; dừng tuyên bố tích hợp qua hệ thống khi đối tác chưa có thỏa thuận vẫn nhận dữ liệu sức khỏe thật, khóa truy cập không thu hồi được, lỗi liên thông không tra cứu được tới bản ghi, hoặc dữ liệu tích hợp còn dòng ZZFAKE |
| 16.6 Đo lường, kiểm toán công nghệ, cải tiến và văn hóa an toàn thông tin | P2-4 phân tích dữ liệu nâng cao cho chỉ số công nghệ sau khi giai đoạn 3 thoát thật, P1-5 báo cáo quản trị cho sự cố, truy cập và phục hồi, P0-9 đào tạo và bài kiểm tra sau đào tạo cho nhận thức an toàn thông tin theo vai trò; mẫu Oracle Health dữ liệu hợp nhất cho phân tích vận hành, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số an toàn thông tin, sự cố, phục hồi, truy cập bất thường công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải, chưa đo được hiệu quả đào tạo, văn hóa an toàn thông tin hay giảm sự cố thì ghi chưa đo, không suy từ một kỳ không sự cố; kiểm toán công nghệ, rà soát quyền, kiểm tra lỗ hổng theo phạm vi đã phê duyệt có kiến nghị, chủ sở hữu và hạn khắc phục, kiến nghị quá hạn vẫn ghi quá hạn chứ không ghi đã đóng; số dòng ZZFAKE trong dữ liệu đo lường và kiểm toán công nghệ bằng 0 | Luật An toàn thông tin mạng 86/2015/QH13, Luật An ninh mạng 24/2018/QH14 và quy định kiểm tra, đánh giá an toàn thông tin còn hiệu lực: kiểm toán và kiểm tra đúng thẩm quyền, phạm vi và bảo mật kết quả; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: chỉ số và báo cáo không lộ dữ liệu cá nhân ngoài mục đích; Luật Đấu thầu 22/2023/QH15: không khai văn hóa an toàn thông tin, giảm sự cố hay cấp độ an toàn thông tin chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số công nghệ, kế hoạch kiểm toán và rà soát quyền, chương trình đào tạo an toàn thông tin và đầu mối kiểm toán nội bộ; dừng mở rộng quản trị công nghệ khi chỉ số không rõ định nghĩa và mẫu số, kiến nghị kiểm toán quá hạn vẫn ghi đã đóng, đào tạo chưa kiểm tra vẫn ghi đã nâng cao nhận thức, hoặc tranh chấp trách nhiệm sự cố chưa xử lý vẫn tuyên bố hệ thống an toàn tuyệt đối |

- Giai đoạn 16 không tạo quyền tuyên bố mới: sơ đồ kiến trúc không thành cam
  kết đạt cấp độ an toàn thông tin, phân quyền theo vai trò không thành cam
  kết không rò rỉ dữ liệu, quy chế bảo vệ dữ liệu không thành chứng nhận tuân
  thủ, bản sao lưu tồn tại không thành cam kết phục hồi được, khóa giao diện
  lập trình ứng dụng cấp cho đối tác không thành cam kết tích hợp an toàn,
  một kỳ không sự cố không thành cam kết văn hóa an toàn thông tin.
- Điều kiện thoát giai đoạn: chiến lược y tế số, kiến trúc hệ thống, danh mục
  ứng dụng và quản trị thay đổi công nghệ, an toàn thông tin, danh tính, truy
  cập, đặc quyền và nhật ký kiểm toán, bảo vệ dữ liệu cá nhân, dữ liệu sức
  khỏe, đồng ý và quyền của người bệnh, nhân viên, sao lưu, phục hồi, liên
  tục vận hành công nghệ và ứng phó sự cố an toàn thông tin, tích hợp, liên
  thông, quản trị giao diện lập trình ứng dụng và nhà cung cấp công nghệ, đo
  lường, kiểm toán công nghệ, cải tiến và văn hóa an toàn thông tin đều đã
  dùng thật tại ít nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm
  lý do được hai bên ký; residual dot-3222 liên quan tới tuyên bố công nghệ
  đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo
  NO-GO dot-3223. Thiếu một điều kiện này thì giai đoạn 16 chưa thoát, dù
  pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

### Giai đoạn 17 — Quản trị rủi ro, tuân thủ, kiểm toán và đạo đức, minh bạch bệnh viện

Giai đoạn 17 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 17
là lớp quản trị rủi ro, tuân thủ và niềm tin thể chế bao quanh toàn bộ hành
trình đã dựng ở các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ,
điều hành được, chứng minh được chất lượng, bền vững tài chính, đúng người
đúng vị trí và đáng tin về công nghệ mà còn giúp ban giám đốc, hội đồng quản
lý và cơ quan chủ quản chứng minh được bệnh viện được quản trị có kiểm soát:
rủi ro được nhận diện và có chủ sở hữu, nghĩa vụ pháp lý được theo dõi tới
hạn, kiểm toán nội bộ độc lập với đơn vị được kiểm toán, gian lận, tham
nhũng, lãng phí và xung đột lợi ích bị phòng ngừa bằng kiểm soát chứ không
chỉ bằng khẩu hiệu, khiếu nại và tố cáo được giải quyết đúng thẩm quyền và
bảo vệ người tố cáo, thông tin công khai và trách nhiệm giải trình có hồ sơ,
kiến nghị thanh tra, kiểm tra, kiểm toán được khắc phục và kiểm tra lại.
Thứ tự sáu bước dưới đây là thứ tự phụ thuộc hồ sơ quản trị: chưa có sổ rủi
ro và khẩu vị rủi ro thì chưa xếp được ưu tiên kiểm soát, chưa theo dõi
nghĩa vụ tuân thủ thì chưa kiểm toán được mức tuân thủ, chưa kiểm soát nội
bộ và phòng chống gian lận thì đạo đức nghề nghiệp chỉ là cam kết miệng,
chưa giải quyết khiếu nại, tố cáo minh bạch thì chưa công khai và giải
trình đáng tin, chưa đo lường và bảo đảm độc lập thì chưa chứng minh được
văn hóa tuân thủ. Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng;
không hứa ngày không còn rủi ro, ngày không gian lận, ngày không tham nhũng
hay ngày đạt chuẩn quản trị nào khi chưa có cơ sở vận hành thật nghiệm thu,
và không dùng giai đoạn 17 để hứa kèm tính năng P1 hoặc P2 trong phạm vi
hợp đồng P0, hay dùng sổ rủi ro đẹp để che tồn đọng nghiệm thu của các giai
đoạn trước.

**Đồng bộ pilot cho giai đoạn 17:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3236.md`,
chốt `docs/demo-gonogo-screenshots-dot3231.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3232.md`. Residual dot-3236 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `9b8077b78` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3231, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`4b37c4faf` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final21 là ảnh
của chính cơ sở `4b37c4faf`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 17, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai
đoạn 14, giai đoạn 15 hay giai đoạn 16, không chứng minh dữ liệu nội trú thật
khi dịch vụ thanh toán còn tắt theo lệnh tập trung một cổng, không chứng
minh thông báo thời gian thực đã đạt trực tiếp trên bản hiện hành và không
chứng minh sổ rủi ro, tuân thủ pháp lý, kiểm toán nội bộ, phòng chống gian
lận, tham nhũng, khiếu nại, tố cáo hay minh bạch, giải trình đã vận hành.
Bốn residual dot-3236 phải nói thẳng trong mọi hồ sơ quản trị giai đoạn 17:
vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội
trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực
tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung
Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3232 đã bịt mười chín dạng
phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm
viết cứng và nội dung `RS2_SQL` còn ngoài mô hình hình thức, chưa phải lần
dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận
hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì không mở khóa
tuyên bố tương ứng trong hồ sơ quản trị rủi ro, hồ sơ tuân thủ và thanh tra,
hồ sơ kiểm toán nội bộ và phòng chống gian lận, hồ sơ đạo đức, khiếu nại và
tố cáo, hồ sơ minh bạch và giải trình hay hồ sơ đo lường và văn hóa tuân
thủ ở bất kỳ bước giai đoạn 17 nào, dù pilot trình diễn ghi 99+1+0 và ma
trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 17 (điều kiện bắt đầu, thiếu một mục là chưa mở quản
trị rủi ro, tuân thủ và kiểm toán):** ít nhất một cơ sở vận hành thật đã
thoát giai đoạn 16 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn
residual dot-3236 và năm tuyên bố NO-GO dot-3231 được ghi nguyên văn vào hồ
sơ quản trị; bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực
cho từng nhóm rủi ro, từng nghĩa vụ tuân thủ và từng đơn vị được kiểm toán;
quy chế quản trị rủi ro và khẩu vị rủi ro, danh mục nghĩa vụ pháp lý, quy chế
kiểm toán nội bộ và kiểm soát nội bộ, quy chế phòng, chống tham nhũng và
xung đột lợi ích, quy chế đạo đức nghề nghiệp, khiếu nại và tố cáo, quy chế
công khai, minh bạch và truyền thông khủng hoảng, quy chế đo lường và bảo
đảm độc lập cùng điều kiện dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ
sơ giai đoạn 17 phải trung thực theo Luật Đấu thầu 22/2023/QH15: không khai
không gian lận, không tham nhũng, tuân thủ tuyệt đối hay kiểm toán độc lập
chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0 thành năng lực
quản trị rủi ro, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 17 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 17.1 Quản trị rủi ro doanh nghiệp, khẩu vị rủi ro, sổ rủi ro và kế hoạch ứng phó | P0-8 phân quyền, nhật ký và P1-5 báo cáo quản trị làm lõi sổ rủi ro, P2-4 phân tích dữ liệu nâng cao cho chỉ số rủi ro sớm sau khi giai đoạn 3 thoát thật, P1-6 đa cơ sở cho sổ rủi ro hợp nhất và riêng từng cơ sở; mẫu VNPT HIS báo cáo cho các cấp quản lý và thống kê bảo hiểm y tế, Viettel HIS quản lý tổng thể và báo cáo tổng hợp, FPT eHospital báo cáo cho nhà quản lý, Epic danh sách công việc cá nhân cho việc ứng phó rủi ro | Mỗi rủi ro trọng yếu có nguyên nhân, hậu quả, mức độ trước và sau kiểm soát, chủ sở hữu, biện pháp ứng phó, hạn rà soát và ngưỡng chấp nhận truy vết được, rủi ro vượt khẩu vị rủi ro đã phê duyệt có quyết định xử lý của cấp có thẩm quyền chứ không tự hạ mức lặng lẽ; sự cố, sự cố suýt xảy ra và thay đổi pháp lý, tổ chức, hệ thống làm phát sinh rủi ro mới được ghi vào sổ kèm kỳ rà soát, rủi ro đã đóng có bằng chứng kiểm tra lại; số dòng ZZFAKE trong dữ liệu sổ rủi ro bằng 0 | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quản lý chất lượng và trách nhiệm của cơ sở khám bệnh, chữa bệnh: rủi ro an toàn người bệnh không được chấp nhận chỉ vì lý do tài chính; Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ: quản trị rủi ro là đối tượng bảo đảm độc lập, không tự đánh giá thay kiểm toán; Luật Đấu thầu 22/2023/QH15: không khai sổ rủi ro chưa vận hành thành năng lực đã chứng minh | Bệnh viện cấp quy chế quản trị rủi ro, khẩu vị rủi ro, danh mục rủi ro trọng yếu và đầu mối quản trị rủi ro; dừng tuyên bố quản trị rủi ro qua hệ thống khi rủi ro vượt ngưỡng vẫn vận hành không quyết định, sổ rủi ro không có chủ sở hữu và hạn rà soát, sự cố nghiêm trọng không ghi vào sổ, hoặc dữ liệu sổ rủi ro còn dòng ZZFAKE |
| 17.2 Tuân thủ pháp lý, theo dõi nghĩa vụ, thanh tra, kiểm tra và khắc phục kiến nghị | P0-9 tài liệu và đào tạo cho phổ biến nghĩa vụ tuân thủ, P0-8 nhật ký cho từng nghĩa vụ, kiến nghị và hạn khắc phục, P1-5 báo cáo quản trị cho nghĩa vụ quá hạn theo khoa, phòng; mẫu VNPT HIS quản lý tổng thể cho nhiều mô hình cơ sở, Viettel HIS quản lý khoa, phòng, dược, vật tư, tài chính cho nhiều quy mô bệnh viện, FPT eHospital bệnh án điện tử, chữ ký số và báo cáo cho nhà quản lý, Oracle Health dữ liệu hợp nhất cho đối chiếu kiến nghị đa cơ sở | Mỗi nghĩa vụ pháp lý áp dụng cho cơ sở có văn bản căn cứ còn hiệu lực, chủ sở hữu, chu kỳ thực hiện, bằng chứng hoàn thành và hạn tiếp theo truy vết được, văn bản hết hiệu lực hoặc bị thay thế được cập nhật kèm ngày hiệu lực chứ không áp dụng lặng lẽ bản cũ; kết luận thanh tra, kiểm tra, kiểm toán và kiến nghị của cơ quan có thẩm quyền có trạng thái khắc phục, người phụ trách, hạn xử lý và bằng chứng kiểm tra lại, kiến nghị quá hạn vẫn ghi quá hạn chứ không ghi đã khắc phục; số dòng ZZFAKE trong dữ liệu tuân thủ và kiến nghị bằng 0 | Luật Thanh tra 11/2022/QH15 về hoạt động thanh tra, kết luận thanh tra và xử lý sau thanh tra theo thẩm quyền: không cản trở thanh tra, không sửa hồ sơ để đối phó thanh tra; Luật Khám bệnh, chữa bệnh 15/2023/QH15 và văn bản chuyên ngành còn hiệu lực tại thời điểm kiểm tra: nghĩa vụ tuân thủ phải rà soát lại khi văn bản thay đổi; Luật Đấu thầu 22/2023/QH15: không khai tuân thủ tuyệt đối chưa kiểm chứng thành năng lực đã chứng minh | Bệnh viện cấp danh mục nghĩa vụ pháp lý, kết luận thanh tra, kiểm tra, kiểm toán còn hiệu lực, quy chế theo dõi kiến nghị và đầu mối pháp chế, tuân thủ; dừng tuyên bố tuân thủ qua hệ thống khi nghĩa vụ quá hạn không có trạng thái xử lý, kiến nghị cơ quan có thẩm quyền quá hạn vẫn ghi đã khắc phục, hồ sơ bị sửa ngược trước thanh tra, hoặc dữ liệu tuân thủ còn dòng ZZFAKE |
| 17.3 Kiểm toán nội bộ, kiểm soát nội bộ, phòng chống gian lận, tham nhũng, lãng phí và xung đột lợi ích | P0-8 phân quyền theo vai trò, nhật ký kiểm toán làm lõi kiểm soát nội bộ và tách nhiệm vụ, P0-6 hóa đơn điện tử và thanh toán cho kiểm soát dòng tiền, P2-4 phân tích dữ liệu nâng cao cho phát hiện bất thường sau khi giai đoạn 3 thoát thật; mẫu VNPT HIS hạn chế gian lận và cảnh báo trùng thẻ bảo hiểm y tế, Viettel HIS quản lý tổng thể và báo cáo tổng hợp, FPT eHospital quản lý tài chính chặt chẽ qua hệ thống báo cáo, Epic không gian làm việc theo vai trò | Mỗi chu trình trọng yếu như mua sắm, thu viện phí, giám định bảo hiểm y tế, dược, vật tư, nhân sự có kiểm soát phòng ngừa, phát hiện, người thực hiện và người kiểm tra tách bạch, trường hợp kiêm nhiệm không tách được có kiểm soát bù trừ được phê duyệt; kế hoạch kiểm toán nội bộ theo rủi ro, báo cáo kiểm toán có kiến nghị, chủ sở hữu, hạn khắc phục và kiểm tra lại, người làm kiểm toán nội bộ không kiểm toán công việc mình kiêm nhiệm; khai báo xung đột lợi ích, quà tặng, tài trợ và quan hệ với nhà cung cấp của vị trí trọng yếu có trạng thái rà soát, bất thường gian lận được điều tra theo trình tự chứ không kết luận miệng; số dòng ZZFAKE trong dữ liệu kiểm toán và kiểm soát nội bộ bằng 0 | Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ trong đơn vị sự nghiệp công lập và doanh nghiệp: độc lập, khách quan, người làm kiểm toán nội bộ không kiêm nhiệm công việc thuộc đối tượng kiểm toán, đơn vị thuộc diện bắt buộc phải tổ chức kiểm toán nội bộ theo quy định còn hiệu lực; Luật Phòng, chống tham nhũng 36/2018/QH14 về công khai, minh bạch, kiểm soát xung đột lợi ích, kê khai tài sản, thu nhập theo đối tượng và xử lý hành vi tham nhũng; Luật Thực hành tiết kiệm, chống lãng phí 44/2013/QH13 và Luật Đấu thầu 22/2023/QH15: không dùng kiểm soát nội bộ để lách trình tự mua sắm, không khai không tham nhũng chưa kiểm chứng | Bệnh viện cấp quy chế kiểm toán nội bộ, kiểm soát nội bộ, phòng, chống tham nhũng, xung đột lợi ích, kế hoạch kiểm toán theo rủi ro và đầu mối kiểm toán nội bộ độc lập; dừng tuyên bố kiểm toán, kiểm soát qua hệ thống khi người kiểm toán kiêm nhiệm đơn vị được kiểm toán, một người vừa tạo vừa phê duyệt giao dịch trọng yếu không kiểm soát bù trừ, xung đột lợi ích chưa khai báo vẫn tham gia quyết định mua sắm, hoặc dữ liệu kiểm toán còn dòng ZZFAKE |
| 17.4 Đạo đức nghề nghiệp, y đức, khiếu nại, tố cáo và bảo vệ người tố cáo | P0-8 phân quyền, nhật ký cho từng hồ sơ khiếu nại, tố cáo và quyết định xử lý, P0-9 đào tạo và bài kiểm tra sau đào tạo cho đạo đức nghề nghiệp theo vai trò, P1-8 thông báo thời gian thực cho cảnh báo hạn giải quyết chỉ khi đã chứng minh trực tiếp; mẫu FPT eHospital chữ ký số gắn trách nhiệm tới người hành nghề và báo cáo cho nhà quản lý, VNPT HIS quản lý khoa, phòng, nhân viên, Viettel HIS danh mục nhân viên và vai trò cho nhiều quy mô, Epic danh sách công việc cá nhân cho hồ sơ cần giải quyết | Mỗi khiếu nại, tố cáo, phản ánh có mã tiếp nhận, thẩm quyền giải quyết, hạn trả lời, trạng thái, kết quả và quyền khiếu nại tiếp theo truy vết được, hồ sơ quá hạn được leo thang chứ không đóng lặng lẽ; danh tính người tố cáo và nội dung tố cáo chỉ truy cập theo vai trò được phân công, hành vi trả thù, trù dập người tố cáo bị ghi nhận và xử lý theo quy định, tố cáo sai sự thật được phân biệt với phản ánh thiện chí chưa đủ bằng chứng; vi phạm đạo đức nghề nghiệp có trình tự xem xét, ý kiến giải trình và quyết định xử lý, chưa đo được mức độ tin cậy của kênh tố cáo thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu khiếu nại, tố cáo và đạo đức bằng 0 | Luật Khiếu nại 02/2011/QH13 về trình tự, thẩm quyền và thời hạn giải quyết khiếu nại, Luật Tố cáo 25/2018/QH14 về giải quyết tố cáo, bảo vệ người tố cáo và xử lý hành vi trả thù, trù dập theo văn bản còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về đạo đức nghề nghiệp, quyền của người bệnh và trách nhiệm người hành nghề; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP: hồ sơ khiếu nại, tố cáo chỉ truy cập đúng mục đích và đúng vai trò | Bệnh viện cấp quy chế đạo đức nghề nghiệp, tiếp công dân, giải quyết khiếu nại, tố cáo, bảo vệ người tố cáo và đầu mối thanh tra, pháp chế; dừng tuyên bố đạo đức, khiếu nại qua hệ thống khi danh tính người tố cáo bị lộ ngoài vai trò được phân công, hồ sơ quá hạn vẫn ghi đã giải quyết, người bị tố cáo tự giải quyết hồ sơ của mình, hoặc dữ liệu khiếu nại, tố cáo còn dòng ZZFAKE |
| 17.5 Minh bạch, công khai, trách nhiệm giải trình, quan hệ cơ quan quản lý và truyền thông khủng hoảng | P1-5 báo cáo quản trị và P0-9 tài liệu công khai làm lõi công khai, giải trình, P0-8 nhật ký cho từng nội dung công khai, đính chính và phát ngôn, P1-6 đa cơ sở cho công khai hợp nhất và riêng từng cơ sở; mẫu VNPT HIS báo cáo cho các cấp quản lý và thống kê bảo hiểm y tế, Viettel HIS báo cáo tổng hợp quản lý bệnh viện, FPT eHospital báo cáo tài chính và bảo hiểm cho nhà quản lý, Oracle Health dữ liệu hợp nhất cho giải trình đa cơ sở | Mỗi nội dung công khai bắt buộc có căn cứ, kỳ công khai, người phê duyệt, phiên bản và đường đính chính truy vết được, số liệu công khai đối chiếu khớp báo cáo nguồn kỳ tương ứng, sai lệch được đính chính công khai chứ không sửa lặng lẽ; yêu cầu giải trình của cơ quan quản lý, người bệnh và cộng đồng có trạng thái, hạn trả lời và người phát ngôn được phân công, khủng hoảng truyền thông, sự cố nghiêm trọng có nhật ký quyết định, thông tin đã kiểm chứng và thông tin chưa rõ ghi rõ chưa rõ, không phát ngôn suy đoán thành sự thật; số dòng ZZFAKE trong dữ liệu công khai và giải trình bằng 0 | Luật Tiếp cận thông tin 104/2016/QH13 về công khai thông tin của cơ quan nhà nước theo phạm vi áp dụng và thông tin được tiếp cận có điều kiện, Luật Phòng, chống tham nhũng 36/2018/QH14 về công khai, minh bạch trong hoạt động của cơ quan, tổ chức, đơn vị; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quyền của người bệnh và bảo mật thông tin người bệnh: công khai không lộ danh tính, tình trạng sức khỏe ngoài quy định; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: báo cáo công khai nhóm nhỏ lộ danh tính phải gộp hoặc ẩn | Bệnh viện cấp danh mục nội dung công khai, quy chế phát ngôn, truyền thông khủng hoảng, đầu mối cơ quan quản lý và người phát ngôn; dừng tuyên bố minh bạch qua hệ thống khi số liệu công khai lệch báo cáo nguồn chưa đính chính, thông tin chưa kiểm chứng được phát ngôn thành sự thật, nội dung công khai lộ dữ liệu người bệnh, hoặc dữ liệu công khai còn dòng ZZFAKE |
| 17.6 Đo lường rủi ro, tuân thủ, bảo đảm độc lập, cải tiến và văn hóa tuân thủ | P2-4 phân tích dữ liệu nâng cao cho chỉ số rủi ro, tuân thủ sau khi giai đoạn 3 thoát thật, P1-5 báo cáo quản trị cho kiến nghị, khiếu nại và kiểm soát quá hạn, P0-9 đào tạo và bài kiểm tra sau đào tạo cho nhận thức tuân thủ theo vai trò; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi chỉ số rủi ro, tuân thủ, kiểm toán, khiếu nại công bố kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải, chưa đo được văn hóa tuân thủ, hiệu quả phòng chống gian lận hay mức giảm vi phạm thì ghi chưa đo, không suy từ một kỳ không phát hiện vi phạm; bảo đảm độc lập theo ba tuyến kiểm soát có đánh giá định kỳ, kiến nghị kiểm toán, thanh tra quá hạn vẫn ghi quá hạn, đào tạo tuân thủ có bài kiểm tra theo vai trò và người chưa đạt chưa được giao việc trọng yếu tương ứng; số dòng ZZFAKE trong dữ liệu đo lường rủi ro và tuân thủ bằng 0 | Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ và Luật Thanh tra 11/2022/QH15 về xử lý sau thanh tra: bảo đảm độc lập không thay trách nhiệm của người đứng đầu và cơ quan có thẩm quyền; Luật Phòng, chống tham nhũng 36/2018/QH14 và Luật Tố cáo 25/2018/QH14: chỉ số tuân thủ không được dùng để che giấu vi phạm hoặc gây áp lực không tố cáo; Luật Đấu thầu 22/2023/QH15: không khai văn hóa tuân thủ, không gian lận hay quản trị rủi ro chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số rủi ro, tuân thủ, kế hoạch bảo đảm độc lập, chương trình đào tạo tuân thủ và đầu mối kiểm toán nội bộ, pháp chế; dừng mở rộng quản trị rủi ro, tuân thủ khi chỉ số không rõ định nghĩa và mẫu số, kiến nghị quá hạn vẫn ghi đã đóng, một kỳ không phát hiện vi phạm vẫn tuyên bố không gian lận, hoặc tranh chấp trách nhiệm vi phạm chưa xử lý vẫn tuyên bố bệnh viện tuân thủ tuyệt đối |

- Giai đoạn 17 không tạo quyền tuyên bố mới: sổ rủi ro không thành cam kết
  không còn rủi ro, danh mục nghĩa vụ tuân thủ không thành chứng nhận tuân
  thủ pháp luật, kế hoạch kiểm toán nội bộ không thành cam kết không gian
  lận, quy chế đạo đức không thành cam kết không vi phạm y đức, nội dung
  công khai không thành cam kết minh bạch tuyệt đối, một kỳ không phát hiện
  vi phạm không thành cam kết văn hóa tuân thủ.
- Điều kiện thoát giai đoạn: quản trị rủi ro doanh nghiệp, khẩu vị rủi ro, sổ
  rủi ro và kế hoạch ứng phó, tuân thủ pháp lý, theo dõi nghĩa vụ, thanh tra,
  kiểm tra và khắc phục kiến nghị, kiểm toán nội bộ, kiểm soát nội bộ, phòng
  chống gian lận, tham nhũng, lãng phí và xung đột lợi ích, đạo đức nghề
  nghiệp, y đức, khiếu nại, tố cáo và bảo vệ người tố cáo, minh bạch, công
  khai, trách nhiệm giải trình, quan hệ cơ quan quản lý và truyền thông
  khủng hoảng, đo lường rủi ro, tuân thủ, bảo đảm độc lập, cải tiến và văn
  hóa tuân thủ đều đã dùng thật tại ít nhất một cơ sở vận hành thật hoặc ghi
  rõ mục chưa đạt kèm lý do được hai bên ký; residual dot-3236 liên quan tới
  tuyên bố quản trị đã đóng bằng bằng chứng trực tiếp hoặc tuyên bố tương
  ứng vẫn bị khóa theo NO-GO dot-3231. Thiếu một điều kiện này thì giai đoạn
  17 chưa thoát, dù pilot trình diễn ghi 99+1+0 và ma trận rà soát ghi
  461/461 mục.

### Giai đoạn 18 — Chiến lược, đầu tư, cơ sở vật chất, trang thiết bị y tế và hạ tầng bệnh viện

Giai đoạn 18 không thêm nhóm tính năng mới ngoài P0, P1 và P2; giai đoạn 18
là lớp chiến lược, đầu tư và nền tảng vật chất bao quanh toàn bộ hành trình
đã dựng ở các giai đoạn trước, để sản phẩm không chỉ đúng nghiệp vụ, điều
hành được, chứng minh được chất lượng, bền vững tài chính, đúng người đúng vị
trí, đáng tin về công nghệ và được quản trị có kiểm soát mà còn giúp ban giám
đốc, hội đồng quản lý và cơ quan chủ quản chứng minh được bệnh viện phát
triển có quy hoạch: chiến lược và danh mục đầu tư có thẩm định, dự án xây
dựng, cải tạo đúng chủ trương và an toàn công trình, trang thiết bị y tế được
quản lý trọn vòng đời từ nhu cầu, mua sắm, tiếp nhận, kiểm định, hiệu chuẩn,
bảo trì đến thanh lý, hạ tầng kỹ thuật điện, nước, khí y tế, điều hòa, phòng
cháy chữa cháy và môi trường được kiểm tra định kỳ, tài sản công, đất đai,
liên doanh, liên kết và xã hội hóa đúng thẩm quyền, hiệu quả đầu tư và vòng
đời tài sản được đo bằng hồ sơ chứ không bằng khẩu hiệu. Giai đoạn 18 khác
giai đoạn 11 ở chỗ giai đoạn 11 điều hành luồng vận hành hằng ngày, còn giai
đoạn 18 quản trị quyết định đầu tư và vòng đời tài sản, công trình, thiết bị,
hạ tầng dài hạn. Thứ tự sáu bước dưới đây là thứ tự phụ thuộc hồ sơ đầu tư:
chưa có chiến lược, quy hoạch và danh mục đầu tư thì chưa thẩm định được dự
án xây dựng hay mua sắm thiết bị, chưa quản lý vòng đời trang thiết bị thì
hạ tầng kỹ thuật chỉ là danh sách máy móc, chưa rõ tài sản công, đất đai và
thẩm quyền liên doanh, liên kết thì chưa xã hội hóa được, chưa đo hiệu quả
đầu tư và bảo đảm độc lập thì chưa chứng minh được danh mục đầu tư đúng.
Đây là lộ trình phụ thuộc, không phải cam kết ngày tháng; không hứa ngày hoàn
thành công trình, ngày thiết bị đưa vào sử dụng, ngày đạt chuẩn cơ sở vật
chất hay ngày thu hồi vốn đầu tư nào khi chưa có cơ sở vận hành thật nghiệm
thu, và không dùng giai đoạn 18 để hứa kèm tính năng P1 hoặc P2 trong phạm vi
hợp đồng P0, hay dùng danh mục thiết bị đẹp để che tồn đọng nghiệm thu của
các giai đoạn trước.

**Đồng bộ pilot cho giai đoạn 18:** sổ pilot hiện hành vẫn là 99+1+0 = 100
(99 vòng PASS sạch, 1 vòng PASS* là vòng 11 vì bảng nhà cung cấp gốc
`xt_mldz` vắng, 0 vòng FAIL, 0 vòng chưa chạy trực tiếp) theo
`docs/pilot100-tracker.md`, residual `docs/pilot-residual-production-dot3242.md`,
chốt `docs/demo-gonogo-screenshots-dot3243.md` và rà soát ZZFAKE
`docs/zzfake-verify-readonly-dot3244.md`. Residual dot-3242 kết luận chưa
residual nào đóng và không có bằng chứng trực tiếp mới nào trong các bản hợp
nhất tới nền `7f3379bbf` đóng thêm residual; kết luận hiện hành vẫn là GO có
điều kiện để trình diễn trực tiếp sáu chặng theo dot-3243, đồng thời NO-GO
năm tuyên bố: pilot đạt tuyệt đối, dùng thật ngay, trình diễn màn phụ thuộc
dịch vụ thanh toán hoặc danh mục nhà cung cấp như dữ liệu thật, hứa thông báo
đẩy thời gian thực đã chứng minh trực tiếp, và tuyên bố bản của cơ sở
`9b8077b78` đã được kiểm tra trực tiếp trọn vòng hay bộ ảnh final22 là ảnh
của chính cơ sở `9b8077b78`. Số pilot 99+1+0 là bằng chứng trình diễn của
cổng quản trị, không phải cổng vào giai đoạn 18, không thay biên bản UAT giai
đoạn 1, không thay nghiệm thu P1 giai đoạn 2 hay P2 giai đoạn 3, không thay
điều kiện thoát giai đoạn 4, giai đoạn 5, giai đoạn 6, giai đoạn 7, giai đoạn
8, giai đoạn 9, giai đoạn 10, giai đoạn 11, giai đoạn 12, giai đoạn 13, giai
đoạn 14, giai đoạn 15, giai đoạn 16 hay giai đoạn 17, không chứng minh dữ
liệu nội trú thật khi dịch vụ thanh toán còn tắt theo lệnh tập trung một
cổng, không chứng minh thông báo thời gian thực đã đạt trực tiếp trên bản
hiện hành và không chứng minh chiến lược, đầu tư, cơ sở vật chất, trang thiết
bị y tế, hạ tầng kỹ thuật, tài sản công hay hiệu quả đầu tư đã vận hành.
Bốn residual dot-3242 phải nói thẳng trong mọi hồ sơ đầu tư giai đoạn 18:
vòng 11 còn PASS* vì thiếu định nghĩa dữ liệu nhà cung cấp gốc, đường nội
trú còn degrade có kiểm soát, thông báo thời gian thực chưa chứng minh trực
tiếp và hub còn thiếu xác thực phía backend, tên tổ chức mẫu còn ký tự Trung
Quốc chờ tên bệnh viện thật. Rà soát ZZFAKE dot-3244 đã bịt hai mươi bốn dạng
phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm ngoài sổ, số đếm
viết cứng, điều kiện giả mạo và nội dung `RS2_SQL` còn ngoài mô hình hình
thức, chưa phải lần dọn thật và chưa chứng minh số dòng ZZFAKE bằng 0 trên cơ
sở dữ liệu vận hành. Chưa đóng residual nào bằng bằng chứng trực tiếp thì
không mở khóa tuyên bố tương ứng trong hồ sơ chiến lược và danh mục đầu tư,
hồ sơ dự án xây dựng, hồ sơ vòng đời trang thiết bị, hồ sơ hạ tầng kỹ thuật,
hồ sơ tài sản công, đất đai và liên doanh, liên kết hay hồ sơ hiệu quả đầu
tư và vòng đời tài sản ở bất kỳ bước giai đoạn 18 nào, dù pilot trình diễn
ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

**Cổng vào giai đoạn 18 (điều kiện bắt đầu, thiếu một mục là chưa mở chiến
lược, đầu tư và hạ tầng):** ít nhất một cơ sở vận hành thật đã thoát giai đoạn
17 hoặc ghi rõ mục chưa đạt kèm lý do được hai bên ký; bốn residual dot-3242
và năm tuyên bố NO-GO dot-3243 được ghi nguyên văn vào hồ sơ đầu tư; bảng
phạm vi P0, P1, P2 kèm trạng thái bằng chứng còn hiệu lực cho từng danh mục
đầu tư, từng dự án xây dựng, từng nhóm trang thiết bị và từng hệ thống hạ
tầng kỹ thuật; quy chế chiến lược và danh mục đầu tư, quy chế quản lý dự án
xây dựng, quy chế vòng đời trang thiết bị y tế, quy chế hạ tầng kỹ thuật và
an toàn cháy, môi trường, quy chế tài sản công, đất đai, liên doanh, liên kết
và xã hội hóa, quy chế đo hiệu quả đầu tư và bảo đảm độc lập cùng điều kiện
dừng đã ký. Nếu khách hàng là cơ sở công lập, hồ sơ giai đoạn 18 phải trung
thực theo Luật Đấu thầu 22/2023/QH15: không khai dự án, thiết bị, hạ tầng hay
hiệu quả đầu tư chưa nghiệm thu như đã vận hành, không khai số pilot 99+1+0
thành năng lực đầu tư, không khai residual chưa đóng thành tính năng đã có.

| Bước giai đoạn 18 | Gói tính năng và mẫu hệ thống tương tự | Tiêu chí hoàn thành đo được (DOD) | Rủi ro pháp lý Việt Nam và biện pháp | Đầu vào bệnh viện phải cấp và điều kiện dừng |
| --- | --- | --- | --- | --- |
| 18.1 Chiến lược, quy hoạch phát triển, danh mục đầu tư và thẩm định chủ trương | P1-5 báo cáo quản trị làm lõi danh mục đầu tư và thứ tự ưu tiên, P0-8 phân quyền, nhật ký cho từng quyết định chủ trương, P2-4 phân tích dữ liệu nâng cao cho dự báo nhu cầu giường, thiết bị sau khi giai đoạn 3 thoát thật, P1-6 đa cơ sở cho danh mục đầu tư hợp nhất và riêng từng cơ sở; mẫu VNPT HIS báo cáo cho các cấp quản lý, Viettel HIS quản lý tổng thể và báo cáo tổng hợp, FPT eHospital báo cáo cho nhà quản lý, Epic danh sách công việc cá nhân cho việc thẩm định | Mỗi danh mục đầu tư có nhu cầu chuyên môn, hiện trạng năng lực, phương án không đầu tư, chi phí vòng đời, nguồn vốn, chủ sở hữu và quyết định chủ trương truy vết được, dự án ngoài quy hoạch, danh mục đã phê duyệt có quyết định điều chỉnh của cấp có thẩm quyền chứ không tự thêm lặng lẽ; thứ tự ưu tiên đầu tư đối chiếu được với nhu cầu giường, nhân lực, thiết bị và khả năng chi trả, chưa đo được nhu cầu thật thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu chiến lược và danh mục đầu tư bằng 0 | Luật Đầu tư công 58/2024/QH15 và Luật Khám bệnh, chữa bệnh 15/2023/QH15 theo phạm vi áp dụng: chủ trương đầu tư, quy hoạch phát triển cơ sở phải đúng thẩm quyền và quy hoạch được phê duyệt; Luật Đấu thầu 22/2023/QH15: không khai danh mục đầu tư, năng lực thiết bị chưa nghiệm thu thành năng lực đã chứng minh | Bệnh viện cấp chiến lược, quy hoạch phát triển, danh mục đầu tư, hiện trạng giường, nhân lực, thiết bị và đầu mối kế hoạch, đầu tư; dừng tuyên bố chiến lược, đầu tư qua hệ thống khi dự án ngoài danh mục vẫn triển khai không quyết định, danh mục không có chủ sở hữu và nguồn vốn, nhu cầu đầu tư không có số liệu hiện trạng, hoặc dữ liệu danh mục đầu tư còn dòng ZZFAKE |
| 18.2 Dự án đầu tư xây dựng, cải tạo, mở rộng cơ sở vật chất và an toàn công trình | P0-8 phân quyền, nhật ký cho từng dự án, gói thầu, biên bản nghiệm thu, P0-9 tài liệu và đào tạo cho bàn giao đưa công trình vào sử dụng, P1-5 báo cáo quản trị cho tiến độ, giải ngân và tồn đọng dự án; mẫu VNPT HIS quản lý tổng thể cho nhiều mô hình cơ sở, Viettel HIS quản lý khoa, phòng, tài chính cho nhiều quy mô bệnh viện, FPT eHospital báo cáo cho nhà quản lý, Oracle Health dữ liệu hợp nhất cho đối chiếu dự án đa cơ sở | Mỗi dự án xây dựng, cải tạo có chủ trương, thiết kế, dự toán, gói thầu, tiến độ, giải ngân, biên bản nghiệm thu, quyết toán và hồ sơ hoàn công truy vết được, thay đổi thiết kế, phát sinh khối lượng có phê duyệt của cấp có thẩm quyền chứ không ghi miệng; công trình đưa vào sử dụng có nghiệm thu, kiểm tra an toàn, phòng cháy chữa cháy và bàn giao cho đơn vị sử dụng, hạng mục chưa nghiệm thu vẫn ghi chưa nghiệm thu chứ không ghi đã hoàn thành; số dòng ZZFAKE trong dữ liệu dự án xây dựng bằng 0 | Luật Xây dựng 50/2014/QH13 cùng văn bản sửa đổi, bổ sung còn hiệu lực và Luật Đầu tư công 58/2024/QH15 theo phạm vi áp dụng: thẩm định, phê duyệt, quản lý chất lượng, nghiệm thu và quyết toán dự án đúng trình tự, thẩm quyền; Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 55/2024/QH15: công trình chưa đủ điều kiện an toàn cháy không đưa vào sử dụng như đã đủ điều kiện | Bệnh viện cấp hồ sơ chủ trương, thiết kế, dự toán, hợp đồng, nghiệm thu, hoàn công và đầu mối quản lý dự án, kỹ thuật; dừng tuyên bố cơ sở vật chất qua hệ thống khi hạng mục chưa nghiệm thu vẫn ghi đã hoàn thành, phát sinh không phê duyệt vẫn giải ngân, công trình chưa đủ điều kiện an toàn vẫn đưa vào sử dụng, hoặc dữ liệu dự án còn dòng ZZFAKE |
| 18.3 Trang thiết bị y tế: nhu cầu, mua sắm, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì và thanh lý | P1-4 quản lý dược và vật tư sâu làm lõi tồn kho, lô, hạn dùng cho vật tư kèm thiết bị, P0-8 nhật ký cho từng thiết bị, lần bảo trì và sự cố, P1-3 tích hợp xét nghiệm, chẩn đoán hình ảnh cho thiết bị cận lâm sàng sau khi giai đoạn 2 thoát thật; mẫu VNPT HIS quản lý khoa, phòng, nhân viên và danh mục dùng chung, Viettel HIS quản lý dược, vật tư, tài chính, FPT eHospital quản lý tài chính chặt chẽ qua hệ thống báo cáo, Epic không gian làm việc theo vai trò | Mỗi trang thiết bị y tế có nhu cầu chuyên môn, cấu hình, nguồn gốc, số đăng ký lưu hành hoặc giấy phép nhập khẩu theo quy định, biên bản tiếp nhận, nghiệm thu, người quản lý, vị trí đặt, lịch kiểm định, hiệu chuẩn, bảo trì và trạng thái sử dụng truy vết được, thiết bị hết hạn kiểm định, hiệu chuẩn hoặc đang hỏng vẫn ghi đúng trạng thái chứ không ghi sẵn sàng sử dụng; sự cố thiết bị, thu hồi, cảnh báo an toàn của nhà sản xuất, cơ quan quản lý có trạng thái xử lý và thiết bị thay thế, thanh lý có hội đồng, phê duyệt và xử lý dữ liệu, phụ kiện kèm theo; số dòng ZZFAKE trong dữ liệu trang thiết bị bằng 0 | Nghị định 98/2021/NĐ-CP cùng văn bản sửa đổi, bổ sung còn hiệu lực về quản lý trang thiết bị y tế: phân loại, lưu hành, nhập khẩu, sử dụng, bảo trì và thu hồi đúng quy định, không dùng thiết bị chưa đủ điều kiện lưu hành như đã đủ điều kiện; Luật Đo lường 04/2011/QH12: phương tiện đo thuộc diện kiểm định phải kiểm định, hiệu chuẩn đúng hạn; Luật Đấu thầu 22/2023/QH15: cấu hình, xuất xứ, bảo hành trong hồ sơ mua sắm không khai vượt bằng chứng | Bệnh viện cấp danh mục trang thiết bị, hồ sơ lưu hành, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì, sự cố và đầu mối vật tư, trang thiết bị; dừng tuyên bố trang thiết bị qua hệ thống khi thiết bị hết hạn kiểm định vẫn ghi sẵn sàng, thiết bị hỏng không có trạng thái và phương án thay thế, cảnh báo thu hồi chưa xử lý vẫn sử dụng, hoặc dữ liệu thiết bị còn dòng ZZFAKE |
| 18.4 Hạ tầng kỹ thuật điện, nước, khí y tế, điều hòa, phòng cháy chữa cháy và môi trường | P0-7 sao lưu, phục hồi và giám sát vận hành làm lõi cảnh báo hạ tầng, P0-8 nhật ký cho từng lần kiểm tra, bảo trì hệ thống kỹ thuật, P1-5 báo cáo quản trị cho sự cố, thời gian gián đoạn theo khoa, phòng; mẫu Viettel HIS quản lý tổng thể và báo cáo tổng hợp, VNPT HIS báo cáo cho các cấp quản lý, FPT eHospital báo cáo cho nhà quản lý, Oracle Health dữ liệu hợp nhất cho hạ tầng đa cơ sở | Mỗi hệ thống điện, nước, khí y tế, điều hòa, thang máy, phòng cháy chữa cháy, xử lý nước thải và chất thải y tế có sơ đồ, công suất, đơn vị vận hành, lịch kiểm tra, bảo trì, kết quả đo kiểm và phương án dự phòng truy vết được, hệ thống quá hạn kiểm tra, đo kiểm vẫn ghi quá hạn chứ không ghi đạt; sự cố mất điện, mất nước, rò khí y tế, cháy, tràn nước thải có nhật ký thời gian, phạm vi ảnh hưởng, biện pháp khắc phục và kiểm tra lại, diễn tập phương án khẩn cấp có biên bản và tồn đọng khắc phục; số dòng ZZFAKE trong dữ liệu hạ tầng kỹ thuật bằng 0 | Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 55/2024/QH15: kiểm tra, bảo dưỡng hệ thống phòng cháy chữa cháy và điều kiện an toàn cháy đúng quy định còn hiệu lực; Luật Bảo vệ môi trường 72/2020/QH14: nước thải, chất thải y tế, khí thải phải xử lý, quan trắc theo giấy phép và quy định áp dụng; Luật Khám bệnh, chữa bệnh 15/2023/QH15: hạ tầng không bảo đảm an toàn người bệnh thì không khai cơ sở đủ điều kiện hoạt động phần tương ứng | Bệnh viện cấp sơ đồ hạ tầng, hồ sơ kiểm tra, đo kiểm, giấy phép môi trường, phương án khẩn cấp và đầu mối kỹ thuật, an toàn; dừng tuyên bố hạ tầng qua hệ thống khi hệ thống quá hạn kiểm tra vẫn ghi đạt, sự cố nghiêm trọng không ghi nhật ký, phương án dự phòng chưa diễn tập vẫn khai sẵn sàng, hoặc dữ liệu hạ tầng còn dòng ZZFAKE |
| 18.5 Tài sản công, đất đai, liên doanh, liên kết và xã hội hóa | P0-8 phân quyền, nhật ký cho từng tài sản, hợp đồng liên doanh, liên kết, P0-6 hóa đơn điện tử và thanh toán cho đối soát thu, chi liên kết, P1-6 đa cơ sở cho tài sản hợp nhất và riêng từng cơ sở sau khi giai đoạn 2 thoát thật; mẫu FPT eHospital quản lý tài chính chặt chẽ qua hệ thống báo cáo, VNPT HIS báo cáo thống kê bảo hiểm y tế và quản lý tổng thể, Viettel HIS quản lý tài chính và báo cáo tổng hợp, Epic danh sách công việc cá nhân cho hồ sơ tài sản cần xử lý | Mỗi tài sản, thửa đất, công trình, thiết bị liên doanh, liên kết có nguồn gốc, giá trị sổ sách, đơn vị quản lý, hiện trạng sử dụng, hợp đồng, thời hạn, phân chia thu, chi và quyết định phê duyệt của cấp có thẩm quyền truy vết được, tài sản dùng sai mục đích, cho thuê, liên kết ngoài phê duyệt vẫn ghi đúng trạng thái chứ không ghi đúng quy định; giá dịch vụ, thu, chi của hoạt động liên doanh, liên kết, xã hội hóa đối chiếu được với hợp đồng và báo cáo tài chính kỳ tương ứng, hết hạn hợp đồng có phương án gia hạn, chấm dứt và bàn giao tài sản, dữ liệu người bệnh; số dòng ZZFAKE trong dữ liệu tài sản và liên kết bằng 0 | Luật Quản lý, sử dụng tài sản công 15/2017/QH14 và Luật Đất đai 31/2024/QH15: quản lý, sử dụng, khai thác, cho thuê, liên doanh, liên kết tài sản công, đất đai đúng thẩm quyền, mục đích và trình tự; Luật Đầu tư theo phương thức đối tác công tư 64/2020/QH14 chỉ áp dụng khi dự án thuộc phạm vi luật này, không gọi mọi liên kết là đối tác công tư; Luật Đấu thầu 22/2023/QH15 và Luật Phòng, chống tham nhũng 36/2018/QH14: xung đột lợi ích trong liên doanh, liên kết phải khai báo và kiểm soát | Bệnh viện cấp sổ tài sản, hồ sơ đất đai, hợp đồng liên doanh, liên kết, quyết định phê duyệt, báo cáo thu, chi và đầu mối tài chính, pháp chế; dừng tuyên bố tài sản, liên kết qua hệ thống khi tài sản dùng ngoài phê duyệt vẫn ghi đúng quy định, hợp đồng hết hạn vẫn thu, chi không phương án xử lý, phân chia thu, chi lệch hợp đồng chưa giải trình, hoặc dữ liệu tài sản còn dòng ZZFAKE |
| 18.6 Đo lường hiệu quả đầu tư, vòng đời tài sản, bảo đảm độc lập và cải tiến danh mục | P2-4 phân tích dữ liệu nâng cao cho hiệu quả đầu tư, dự báo thay thế thiết bị sau khi giai đoạn 3 thoát thật, P1-5 báo cáo quản trị cho công suất sử dụng, chi phí bảo trì và tồn đọng đầu tư, P2-5 phân tích chi phí theo ca bệnh cho chi phí khấu hao, bảo trì trong giá thành sau khi giai đoạn 3 thoát thật; mẫu Oracle Health dữ liệu hợp nhất cho phân tích quản trị, Epic cảnh báo có màu kèm chữ và danh sách công việc cá nhân, VNPT HIS báo cáo thống kê theo mô hình cơ sở, FPT eHospital báo cáo cho nhà quản lý | Mỗi dự án, thiết bị, hệ thống hạ tầng trọng yếu công bố kèm định nghĩa chỉ số, kỳ đo, mẫu số và giới hạn diễn giải về công suất sử dụng, thời gian ngừng hoạt động, chi phí bảo trì, sửa chữa và mức đáp ứng nhu cầu chuyên môn, chưa đo được hiệu quả đầu tư, thời gian thu hồi vốn hay mức cải thiện chất lượng nhờ đầu tư thì ghi chưa đo, không suy từ việc thiết bị mới được mua; đánh giá sau đầu tư, kiểm kê tài sản và bảo đảm độc lập có kiến nghị, chủ sở hữu, hạn khắc phục và kiểm tra lại, tài sản hư hỏng, hết khấu hao, không còn nhu cầu có phương án sửa chữa, điều chuyển hoặc thanh lý đúng thẩm quyền; số dòng ZZFAKE trong dữ liệu hiệu quả đầu tư và vòng đời tài sản bằng 0 | Luật Đầu tư công 58/2024/QH15, Luật Quản lý, sử dụng tài sản công 15/2017/QH14 và Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ theo phạm vi áp dụng: đánh giá sau đầu tư, kiểm kê, thanh lý và bảo đảm độc lập không thay quyết định của cấp có thẩm quyền; Luật Đấu thầu 22/2023/QH15: không khai hiệu quả đầu tư, công suất thiết bị hay chuẩn cơ sở vật chất chưa đo thành năng lực đã chứng minh trong hồ sơ chào hàng | Bệnh viện cấp bộ chỉ số hiệu quả đầu tư, kế hoạch kiểm kê, đánh giá sau đầu tư, bảo đảm độc lập và đầu mối kế hoạch, tài chính, kiểm toán nội bộ; dừng mở rộng đầu tư, hạ tầng khi chỉ số không rõ định nghĩa và mẫu số, thiết bị công suất thấp vẫn mua thêm cùng loại không giải trình, kiến nghị sau đầu tư quá hạn vẫn ghi đã đóng, hoặc tranh chấp tài sản, hợp đồng liên kết chưa xử lý vẫn tuyên bố đầu tư hiệu quả |

- Giai đoạn 18 không tạo quyền tuyên bố mới: danh mục đầu tư không thành cam
  kết dự án hiệu quả, biên bản nghiệm thu công trình không thành cam kết cơ
  sở vật chất đạt chuẩn, danh mục trang thiết bị không thành cam kết thiết bị
  luôn sẵn sàng, lịch kiểm tra hạ tầng không thành cam kết không sự cố kỹ
  thuật, hợp đồng liên doanh, liên kết không thành cam kết đúng pháp luật mọi
  kỳ, một kỳ công suất sử dụng cao không thành cam kết thu hồi vốn đầu tư.
- Điều kiện thoát giai đoạn: chiến lược, quy hoạch phát triển, danh mục đầu
  tư và thẩm định chủ trương, dự án đầu tư xây dựng, cải tạo, mở rộng cơ sở
  vật chất và an toàn công trình, trang thiết bị y tế từ nhu cầu, mua sắm,
  tiếp nhận, kiểm định, hiệu chuẩn, bảo trì đến thanh lý, hạ tầng kỹ thuật
  điện, nước, khí y tế, điều hòa, phòng cháy chữa cháy và môi trường, tài sản
  công, đất đai, liên doanh, liên kết và xã hội hóa, đo lường hiệu quả đầu
  tư, vòng đời tài sản, bảo đảm độc lập và cải tiến danh mục đều đã dùng thật
  tại ít nhất một cơ sở vận hành thật hoặc ghi rõ mục chưa đạt kèm lý do được
  hai bên ký; residual dot-3242 liên quan tới tuyên bố đầu tư, hạ tầng đã đóng
  bằng bằng chứng trực tiếp hoặc tuyên bố tương ứng vẫn bị khóa theo NO-GO
  dot-3243. Thiếu một điều kiện này thì giai đoạn 18 chưa thoát, dù pilot
  trình diễn ghi 99+1+0 và ma trận rà soát ghi 461/461 mục.

## 6. Tiêu chí hoàn thành đo được (DOD)

Các ngưỡng dưới đây là mục tiêu nội bộ để nghiệm thu, không phải số liệu thị
trường. Ngưỡng nào chưa đo được trên dữ liệu thật thì ghi “chưa đo”, không
ghi đạt.

| Hạng mục | Cách đo | Ngưỡng đạt |
| --- | --- | --- |
| Cài đặt từ máy trắng | Cài theo tài liệu trên máy sạch, bấm giờ từ bắt đầu đến đăng nhập được | Hoàn thành trong một buổi làm việc, không sửa mã nguồn tại chỗ, có nhật ký cài đặt |
| Nhập dữ liệu ban đầu | Nhập tệp mẫu của bệnh viện, đối chiếu số dòng vào, số dòng lỗi, số dòng trùng | 100% dòng lỗi có lý do và vị trí dòng; nhập lại cùng tệp không tạo bản ghi trùng |
| Danh mục chuẩn | Đối chiếu mã và hiệu lực với văn bản nguồn do bệnh viện cung cấp | 0 mã không rõ nguồn; mọi thay đổi giá có người phê duyệt và lịch sử |
| Bảo hiểm y tế | Xuất XML mẫu, kiểm tra bằng công cụ kiểm tra của cơ quan bảo hiểm xã hội, ký số tổ chức | Tệp mẫu qua kiểm tra cấu trúc; lỗi giám định tra cứu được tới từng hồ sơ |
| Chữ ký số hồ sơ | Ký, kiểm tra chữ ký, truy xuất hồ sơ đã ký sau phục hồi sao lưu | Chữ ký kiểm tra được, hồ sơ không sửa được sau ký mà không để lại dấu vết |
| Hóa đơn và đối soát | Phát hành hóa đơn thử trên môi trường của nhà cung cấp, đối soát cuối ngày | Số hóa đơn, số tiền và trạng thái khớp 100% với báo cáo viện phí mẫu |
| Sao lưu và phục hồi | Diễn tập phục hồi vào máy riêng, đăng nhập và mở hồ sơ mẫu | Phục hồi thành công theo tài liệu, thời gian phục hồi được ghi lại, dữ liệu mất tối đa theo cam kết đã thỏa thuận |
| Bảo mật và phân quyền | Thử tài khoản từng vai trò, thử hành động ngoài quyền, xem nhật ký kiểm toán | Hành động ngoài quyền bị chặn 100% trong bộ ca thử; nhật ký ghi đủ người, thời gian, đối tượng |
| Hiệu năng trang trọng điểm | Đo thời gian tải danh sách nhân viên, thuốc, hạng mục phí trên dữ liệu thật của cơ sở | Thời gian đo được ghi trước và sau tối ưu; không tuyên bố nhanh khi chưa đo |
| Đào tạo | Nhân viên bệnh viện tự hoàn thành các luồng chính không cần người bán thao tác hộ | Mỗi vai trò đạt bài kiểm tra thực hành sau đào tạo, kết quả lưu vào hồ sơ nghiệm thu |
| UAT | Chạy kịch bản UAT ký trước với nhân viên thật, ghi lỗi theo mức độ | Không còn lỗi mức chặn; lỗi còn lại có kế hoạch xử lý được hai bên ký |
| Dữ liệu giả | Truy vấn đếm dấu ZZFAKE trên toàn bộ cơ sở dữ liệu vận hành | Số dòng ZZFAKE bằng 0 trước ngày vận hành thật |
| Tiếng Việt | Rà soát nhãn, thông báo, tài liệu hiển thị và kiểm thử khóa dấu | 100% nội dung hiển thị có dấu đầy đủ, trừ tên riêng và mã kỹ thuật có giải thích |
| Hỗ trợ vận hành | Ghi nhận yêu cầu hỗ trợ, thời gian phản hồi và thời gian xử lý theo cam kết | Báo cáo hằng tháng đối chiếu cam kết mức dịch vụ đã ký, không tự đánh giá miệng |
| Cổng vào giai đoạn 1 | Kiểm tra danh mục điều kiện bắt đầu ở mục 5 trước khi nạp dữ liệu thật | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa bắt đầu trên dữ liệu thật |
| Cổng ra giai đoạn 1 | Đối chiếu biên bản UAT, đếm ZZFAKE, biên bản diễn tập phục hồi và nghiệm thu vận hành thật | Đủ bốn điều kiện thoát giai đoạn 1; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào trong bốn điều kiện này |
| Cổng vào giai đoạn 2 | Kiểm tra bốn điều kiện thoát giai đoạn 1, phụ lục phạm vi P1, chủ sở hữu nghiệp vụ từng bước 2.1 đến 2.6 và thỏa thuận dữ liệu kênh người bệnh | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa bắt đầu giai đoạn 2 trên dữ liệu thật |
| Hàng đợi và kênh người bệnh giai đoạn 2 | Đăng ký trực tuyến, ki-ốt và tại quầy trên cùng hàng đợi, đo thời gian chờ theo khoa và kênh | Không trùng số thứ tự, 100% ca hủy và đổi lịch có trạng thái và nhật ký, màn hình gọi số không hiện thông tin sức khỏe nhạy cảm |
| Ứng dụng người bệnh giai đoạn 2 | Thử phân quyền hồ sơ người bệnh, đối chiếu lịch hẹn, kết quả, đơn thuốc, hóa đơn và thanh toán với nguồn | Ca thử xem hồ sơ người khác bị chặn 100% và ghi nhật ký; đối soát thanh toán khớp 100% với báo cáo viện phí mẫu |
| Cận lâm sàng và dược giai đoạn 2 | Truy vết chỉ định đến kết quả, mở ảnh từ hồ sơ sau phục hồi, kiểm kê tồn theo lô và hạn dùng, xuất liên thông dược mẫu | 100% chỉ định có mã truy vết và kết quả đúng người bệnh; tồn theo lô đối chiếu khớp 100% kiểm kê mẫu; lỗi liên thông tra cứu được tới từng dòng |
| Báo cáo và thông báo giai đoạn 2 | Đối chiếu bảng điều hành với báo cáo nguồn kỳ mẫu, thử danh tính giả vào hub, gửi tin ZZFAKE tới tài khoản trình diễn | Số liệu khớp 100% nguồn; hub từ chối danh tính giả và tin đẩy tới không cần tải lại trang mới được hứa thông báo thời gian thực |
| Nhân bản cơ sở thứ hai giai đoạn 2 | Cài cơ sở thứ hai bằng gói chuẩn, thử phân tách cấu hình và dữ liệu, đối chiếu báo cáo hợp nhất, thử khóa giao diện lập trình ứng dụng sai | Không sửa mã riêng cho từng khách hàng; phân tách dữ liệu đạt 100% ca thử; khóa sai bị chặn 100% và thu hồi được |
| Cổng ra giai đoạn 2 | Đối chiếu nghiệm thu P1-1 đến P1-8 tại cơ sở vận hành thật, triển khai cơ sở thứ hai bằng gói chuẩn và residual dot-3111 liên quan | Đủ điều kiện thoát giai đoạn 2 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 3 | Kiểm tra điều kiện thoát giai đoạn 2, phụ lục phạm vi P2, chủ sở hữu nghiệp vụ và chuyên môn từng bước 3.1 đến 3.5, thỏa thuận dữ liệu khám từ xa, liên thông và phân tích, độ dài và độ sạch dữ liệu thật | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa bắt đầu giai đoạn 3 trên dữ liệu thật |
| Khám từ xa và cảnh báo giai đoạn 3 | Thử xác thực, đồng ý, ký kết luận hội chẩn, mất kết nối giữa chừng; thử tương tác thuốc, dị ứng, trùng xét nghiệm theo bộ ca hội đồng chuyên môn ký trước | 100% ca hội chẩn có đồng ý ghi vào hồ sơ và kết luận ký truy xuất được; cảnh báo bị bỏ qua ghi lý do và người bỏ qua 100%; tỷ lệ cảnh báo sai đo được theo tháng |
| Liên thông hồ sơ giai đoạn 3 | Truy vết bản ghi liên thông tới kết quả tiếp nhận, thử định danh trùng và thiếu, thử thu hồi đồng ý chia sẻ dữ liệu | Lỗi liên thông tra cứu được tới từng bản ghi, gửi lại không trùng; không tự gộp hồ sơ người bệnh; thu hồi đồng ý kiểm chứng được |
| Dự báo và chi phí ca bệnh giai đoạn 3 | Đo sai số dự báo so với số thực tế theo kỳ đã ký, đếm ZZFAKE trong dữ liệu phân tích, đối chiếu phân nhóm chẩn đoán và chi phí theo ca với hồ sơ mẫu đã ký | Sai số dự báo công bố kèm dự báo; số dòng ZZFAKE trong dữ liệu phân tích bằng 0; phân nhóm khớp 100% hồ sơ mẫu và truy vết được tới hạng mục nguồn |
| Cổng ra giai đoạn 3 | Đối chiếu nghiệm thu P2-1 đến P2-5 tại cơ sở vận hành thật, căn cứ pháp lý còn hiệu lực, chủ sở hữu nghiệp vụ và chuyên môn, residual dot-3117 liên quan | Đủ điều kiện thoát giai đoạn 3 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 4 | Kiểm tra pháp nhân ký hợp đồng, kiểm kê bản quyền, bảng phạm vi P0, P1, P2 kèm trạng thái bằng chứng, bốn residual dot-3123 và bốn tuyên bố NO-GO dot-3124 trong hồ sơ chào hàng, mẫu hợp đồng và đội triển khai, hỗ trợ | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa chào hàng vận hành thật |
| Hồ sơ chào hàng và đóng gói giai đoạn 4 | Đối chiếu từng tính năng trong hồ sơ với mã P0, P1, P2 và trạng thái bằng chứng, kiểm tra cấu trúc chi phí tách bạch theo gói thí điểm, gói mở rộng và gói trưởng thành | 0 tính năng chưa nghiệm thu bị ghi là đã vận hành; không hứa kèm P1 hoặc P2 trong phạm vi hợp đồng P0; tài liệu không nêu giá bán cụ thể khi chưa có cơ sở chi phí kiểm chứng |
| Triển khai chuẩn giai đoạn 4 | Kiểm tra biên bản khảo sát, bảng thống nhất quy trình, kế hoạch hạ tầng, đào tạo và thử nghiệm, đánh giá sau thử nghiệm và đếm ZZFAKE trước vận hành thật | Triển khai chính thức chỉ sau điều kiện thoát giai đoạn tương ứng; số dòng ZZFAKE bằng 0 trên cơ sở dữ liệu vận hành; cơ sở thứ hai không sửa mã riêng cho từng khách hàng |
| Hỗ trợ và đào tạo liên tục giai đoạn 4 | Đối chiếu nhật ký yêu cầu hỗ trợ với cam kết mức dịch vụ đã ký theo tháng, biên bản diễn tập phục hồi, rà soát quyền và bài kiểm tra thực hành theo vai trò | Báo cáo hằng tháng đối chiếu cam kết mức dịch vụ đã ký; vai trò trọng yếu chưa đạt bài kiểm tra thực hành thì chưa được cấp quyền ghi; không hứa thông báo thời gian thực khi hub chưa xác thực và chưa chứng minh trực tiếp |
| Mở rộng và chấm dứt bàn giao giai đoạn 4 | Kiểm tra nghiệm thu cơ sở trước, báo cáo vận hành tháng, thỏa thuận đối tác, thu hồi khóa giao diện lập trình ứng dụng và biên bản bàn giao dữ liệu mẫu | Cơ sở tiếp theo chỉ mở khi cơ sở trước không còn sự cố mức chặn chưa xử lý; bệnh viện truy xuất được hồ sơ đã ký sau bàn giao; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được |
| Cổng ra giai đoạn 4 | Đối chiếu hồ sơ chào hàng, ba gói P0, P1, P2, triển khai chuẩn, báo cáo cam kết mức dịch vụ, đào tạo liên tục, biên bản chấm dứt bàn giao mẫu và residual dot-3123 liên quan | Đủ điều kiện thoát giai đoạn 4 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |

| Cổng vào giai đoạn 5 | Kiểm tra điều kiện thoát giai đoạn 4, sổ phiên bản và chính sách hỗ trợ phiên bản, bốn residual dot-3130 và bốn tuyên bố NO-GO dot-3131 trong hồ sơ tăng trưởng, kế hoạch đánh giá an toàn thông tin, danh sách đối tác tích hợp và bộ chỉ số đo vận hành | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa tăng trưởng sau cơ sở đầu tiên |
| Phiên bản và chứng nhận giai đoạn 5 | Đối chiếu ghi chú thay đổi, hướng dẫn nâng cấp và quay lui đã diễn tập, hồ sơ cấp độ an toàn thông tin và kết quả kiểm định độc lập | 0 tính năng thử nghiệm bị ghi là đã vận hành; chưa đạt đánh giá chính thức thì không tuyên bố đã đạt cấp độ hay chứng nhận; lỗi mức cao có biên bản khắc phục và kiểm tra lại |
| Đối tác và đào tạo giai đoạn 5 | Kiểm tra thỏa thuận tích hợp, giấy phép đối tác, bộ ca thử tích hợp, thu hồi khóa đối tác, giáo trình đào tạo và bài kiểm tra thực hành theo vai trò | Lỗi tích hợp tra cứu được tới từng bản ghi và gửi lại không tạo trùng; môi trường đào tạo chỉ dùng dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh; vai trò trọng yếu chưa đạt bài kiểm tra thực hành thì chưa được cấp quyền ghi |
| Đo lường và nhân bản chuỗi giai đoạn 5 | Đối chiếu báo cáo chỉ số vận hành với báo cáo nguồn kỳ mẫu, khảo sát hài lòng, phân tách dữ liệu giữa các cơ sở và báo cáo hợp nhất | Số liệu khớp nguồn và truy vết được; số dòng ZZFAKE trong dữ liệu đo bằng 0; phân tách dữ liệu đạt 100% ca thử; cơ sở mới không sửa mã riêng cho từng khách hàng |
| Cổng ra giai đoạn 5 | Đối chiếu lộ trình phiên bản, hồ sơ đánh giá an toàn thông tin, thỏa thuận đối tác, đào tạo chuyển giao, báo cáo đo lường, gói nhân bản chuỗi cơ sở và residual dot-3130 liên quan | Đủ điều kiện thoát giai đoạn 5 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 6 | Kiểm tra điều kiện thoát giai đoạn 5, lịch rà soát pháp lý và danh mục quốc gia, bốn residual dot-3139 và năm tuyên bố NO-GO dot-3140 trong hồ sơ vận hành trưởng thành, bộ chỉ số chất lượng, quy chế tính năng thử nghiệm, quản trị dữ liệu phân tích và kế hoạch gia hạn, nền tảng, thoái lui | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa vận hành trưởng thành dài hạn |
| Pháp lý, danh mục và chất lượng giai đoạn 6 | Đối chiếu danh sách văn bản còn hiệu lực theo kỳ rà soát, ngày hiệu lực và người phê duyệt thay đổi danh mục, số đo chất lượng trước và sau cải tiến với báo cáo nguồn kỳ mẫu | 100% thay đổi danh mục áp dụng có ngày hiệu lực và tra cứu được bản cũ; cải tiến không hiệu quả ghi rõ là không hiệu quả; số dòng ZZFAKE trong dữ liệu đo bằng 0 |
| Thử nghiệm và phân tích dữ liệu giai đoạn 6 | Kiểm tra phạm vi, tiêu chí đạt và điều kiện dừng của tính năng thử nghiệm, biên bản kết quả thử nghiệm, danh mục dữ liệu, sai số dự báo và nhật ký truy cập dữ liệu phân tích | Tính năng thử nghiệm ghi rõ là thử nghiệm, không ghi là đã vận hành; chưa đo được sai số thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu phân tích bằng 0 |
| Gia hạn, nền tảng và thoái lui giai đoạn 6 | Đối chiếu hồ sơ gia hạn với mã P0, P1, P2 và cam kết mức dịch vụ các kỳ đã ký, diễn tập nâng cấp và quay lui, xuất dữ liệu và truy xuất hồ sơ đã ký sau bàn giao mẫu | Mở rộng phạm vi chỉ gồm tính năng đã thoát giai đoạn tương ứng; bệnh viện truy xuất được hồ sơ đã ký sau bàn giao; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được |
| Cổng ra giai đoạn 6 | Đối chiếu lịch rà soát pháp lý, cải tiến chất lượng, quy chế thử nghiệm, quản trị dữ liệu, hồ sơ gia hạn, kế hoạch nền tảng kèm thoái lui và residual dot-3139 liên quan | Đủ điều kiện thoát giai đoạn 6 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 7 | Kiểm tra điều kiện thoát giai đoạn 6, bốn residual dot-3145 và năm tuyên bố NO-GO dot-3146 trong hồ sơ kế thừa, bảng phạm vi P0, P1, P2 theo phân khúc và kế hoạch di trú, chuyển giao, mở vùng, dự phòng, kết thúc vòng đời | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa kế thừa và nhân phân khúc |
| Gói cơ sở nhỏ và di trú giai đoạn 7 | Đối chiếu phạm vi gói phân khúc với P0 không cắt bỏ, mốc hồ sơ bệnh án điện tử của cơ sở, đối chiếu số bản ghi và hồ sơ đã ký sau di trú thử, diễn tập quay lui và đếm ZZFAKE | Không cắt P0-4, P0-5, P0-7, P0-8 hay P0-10 để hạ phạm vi; hồ sơ đã ký truy xuất và chữ ký kiểm tra được sau di trú; số dòng ZZFAKE bằng 0 trên dữ liệu vận hành |
| Chuyển giao và mở vùng giai đoạn 7 | Kiểm tra bài kiểm tra thực hành đội ngũ kế thừa và đối tác vùng, thỏa thuận xử lý dữ liệu, phân tách dữ liệu giữa các cơ sở và báo cáo hợp nhất kỳ mẫu | Vai trò trọng yếu chưa đạt bài kiểm tra thực hành thì chưa được cấp quyền ghi hoặc quyền hỗ trợ dữ liệu thật; phân tách dữ liệu đạt 100% ca thử; cơ sở mới không sửa mã riêng cho từng khách hàng |
| Rủi ro doanh nghiệp và vòng đời giai đoạn 7 | Đối chiếu danh mục rủi ro, người kế thừa vai trò chủ chốt, số đo vòng đời với báo cáo nguồn, xuất dữ liệu và truy xuất hồ sơ đã ký sau bàn giao mẫu | Chưa đo được số đo vòng đời thì ghi chưa đo; bệnh viện truy xuất được hồ sơ đã ký sau bàn giao; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được |
| Cổng ra giai đoạn 7 | Đối chiếu gói phân khúc, di trú tương thích ngược, chuyển giao kế thừa, mở rộng vùng, quản trị rủi ro doanh nghiệp, đánh giá vòng đời kèm bàn giao lưu trữ và residual dot-3145 liên quan | Đủ điều kiện thoát giai đoạn 7 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 8 | Kiểm tra điều kiện thoát giai đoạn 7, văn bản người dùng đồng ý chuyển cổng, bốn residual dot-3153 và năm tuyên bố NO-GO dot-3154 trong hồ sơ hệ sinh thái, bảng phạm vi P0, P1, P2 từng sản phẩm và đối tác, quy chế môi trường thử, rà soát đối tác, quản trị trí tuệ nhân tạo, chuyển dữ liệu ra nước ngoài và tiêu chí dừng sản phẩm con | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở hệ sinh thái và danh mục sản phẩm |
| Danh mục đa cổng và đối tác giai đoạn 8 | Đối chiếu văn bản đồng ý chuyển cổng, ma trận và residual riêng từng cổng, thỏa thuận xử lý dữ liệu đối tác, rà soát bảo mật, diễn tập thu hồi khóa và đếm ZZFAKE trong môi trường thử | Không mượn số 99+1+0 hay 461/461 mục của cổng quản trị cho cổng khác; đối tác chưa đạt rà soát bảo mật thì chưa được cấp khóa dữ liệu thật; môi trường thử chỉ dùng dữ liệu giả đánh dấu ZZFAKE hoặc dữ liệu ẩn danh |
| Liên thông và trí tuệ nhân tạo giai đoạn 8 | Đối chiếu số bản ghi, mã danh mục và hồ sơ đã ký sau liên thông thử, phê duyệt chuyên môn nội dung cảnh báo, sai số và cảnh báo sai trên dữ liệu thật, nhật ký chấp nhận hay bác bỏ gợi ý | Lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo trùng; chưa đo được sai số thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu huấn luyện và dữ liệu đo bằng 0; gợi ý chưa được bác sĩ xác nhận không ghi là quyết định lâm sàng |
| Hợp tác quốc tế và danh mục đầu tư giai đoạn 8 | Đối chiếu hồ sơ chuyển dữ liệu ra nước ngoài, vị trí lưu trữ dữ liệu, rà soát pháp lý thị trường đích, số đo danh mục với báo cáo nguồn, xuất dữ liệu và truy xuất hồ sơ đã ký sau bàn giao mẫu khi thoái lui sản phẩm con | Chưa hoàn thành hồ sơ chuyển dữ liệu ra nước ngoài thì chưa chuyển dữ liệu thật; chưa đo được số đo danh mục thì ghi chưa đo; bệnh viện truy xuất được hồ sơ đã ký sau bàn giao; không khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được |
| Cổng ra giai đoạn 8 | Đối chiếu danh mục đa cổng, hệ sinh thái đối tác, liên thông chuẩn quốc tế, trí tuệ nhân tạo có quản trị, bản địa hóa hợp tác quốc tế, quản trị danh mục đầu tư kèm thoái lui và residual dot-3153 liên quan | Đủ điều kiện thoát giai đoạn 8 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 9 | Kiểm tra điều kiện thoát giai đoạn 8, bốn residual dot-3165 và năm tuyên bố NO-GO dot-3166 trong hồ sơ sức khỏe dân số, bảng phạm vi P0, P1, P2 từng quần thể và chỉ số, cơ chế liên thông Sổ sức khỏe điện tử chính thức, quy chế bệnh mạn tính, sàng lọc, phân tầng nguy cơ, bộ chỉ số kết quả, nguyên tắc hợp đồng dựa trên kết quả và quy chế dữ liệu thứ cấp | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở sức khỏe dân số và chăm sóc theo giá trị |
| Liên thông và dự phòng giai đoạn 9 | Đối chiếu số bản ghi tạo lập, kiểm tra, ký số, cập nhật, liên thông Sổ sức khỏe điện tử với nguồn, danh sách quần thể bệnh mạn tính, sàng lọc, tiêm chủng, nhật ký nhắc hẹn và đường chuyển khám khi kết quả bất thường | Lỗi liên thông tra cứu được tới từng bản ghi và gửi lại không tạo trùng; không tuyên bố đã nối VNeID khi cơ chế chính thức chưa nghiệm thu; số dòng ZZFAKE trong danh sách quần thể bằng 0; người bệnh từ chối nhắc thì dừng nhắc chương trình đó |
| Phân tầng và chỉ số giai đoạn 9 | Kiểm tra phê duyệt chuyên môn tiêu chí phân tầng, sai lệch theo nhóm trên dữ liệu thật, định nghĩa tử số, mẫu số, kỳ đo của chỉ số chất lượng, kết quả, trải nghiệm và đối chiếu báo cáo nguồn kỳ mẫu | Chưa đo được sai lệch hay chỉ số thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu huấn luyện, dữ liệu đo bằng 0; điểm nguy cơ chưa được bác sĩ xác nhận không ghi là chẩn đoán; nhóm báo cáo quá nhỏ lộ danh tính phải gộp hoặc ẩn |
| Hợp đồng kết quả và dữ liệu thứ cấp giai đoạn 9 | Đối chiếu cơ chế thanh toán chính thức, đường cơ sở, điều chỉnh rủi ro, thỏa thuận chia sẻ dữ liệu thứ cấp, phê duyệt đạo đức nghiên cứu, phân loại dữ liệu và nhật ký cấp, thu hồi dữ liệu | Chưa có cơ chế thanh toán cho phép thì chưa ký hợp đồng dựa trên kết quả; không hứa tiết kiệm hay mức thanh toán khi chưa đo; dữ liệu thứ cấp hết hạn phải thu hồi hoặc hủy theo thỏa thuận; số dòng ZZFAKE trong dữ liệu chia sẻ, dữ liệu nghiên cứu bằng 0 |
| Cổng ra giai đoạn 9 | Đối chiếu liên thông Sổ sức khỏe điện tử, quản lý bệnh mạn tính và dự phòng, phân tầng nguy cơ, chỉ số chất lượng và kết quả, hợp đồng dựa trên kết quả, quản trị dữ liệu thứ cấp và residual dot-3165 liên quan | Đủ điều kiện thoát giai đoạn 9 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 10 | Kiểm tra điều kiện thoát giai đoạn 9, bốn residual dot-3173 và năm tuyên bố NO-GO dot-3174 trong hồ sơ chăm sóc ngoài cơ sở, bảng phạm vi P0, P1, P2 từng đợt chăm sóc tại nhà, thiết bị kết nối và bệnh khám từ xa, quy chế kế hoạch chăm sóc sau xuất viện, theo dõi từ xa, khám chữa bệnh từ xa, phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, điều phối chuyển tuyến và an toàn ngoài cơ sở | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở chăm sóc tại nhà và bệnh viện ảo |
| Kế hoạch chăm sóc và theo dõi từ xa giai đoạn 10 | Đối chiếu kế hoạch chăm sóc sau xuất viện đã ký, việc cần xử lý quá hạn và leo thang, hồ sơ lưu hành thiết bị đo tại nhà, ngưỡng cảnh báo đã phê duyệt, nhật ký cảnh báo và xử lý, trạng thái mất kết nối | Kế hoạch chưa được bác sĩ ký thì chưa đưa người bệnh vào chăm sóc tại nhà; thiết bị chưa rõ lưu hành thì chưa nối số đo thật; mất kết nối hiển thị mất dữ liệu, không nội suy thành bình thường; số dòng ZZFAKE trong danh sách đợt chăm sóc và dữ liệu số đo bằng 0 |
| Bệnh viện ảo và chăm sóc tại nhà giai đoạn 10 | Đối chiếu danh mục bệnh được khám chữa bệnh từ xa, điều kiện cơ sở tổ chức, xác thực định danh, kết luận và đơn thuốc điện tử đã ký, lượt khám chuyển trực tiếp, mục tiêu chăm sóc và buổi thăm tại nhà | Bệnh ngoài danh mục được phép thì chưa mở lượt khám từ xa; thuốc kiểm soát đặc biệt tuân thủ điều kiện kê đơn còn hiệu lực; buổi thăm tại nhà truy vết được tới kế hoạch chăm sóc; số dòng ZZFAKE trong danh sách chương trình tại nhà bằng 0 |
| Chuyển tuyến, cấp cứu và an toàn giai đoạn 10 | Đối chiếu phiếu chuyển cơ sở đã ký, xác nhận của cơ sở tiếp nhận, nhật ký thời điểm cảnh báo, quyết định chuyển, vận chuyển và bàn giao, diễn tập cấp cứu, sự cố ngoài cơ sở và kiểm toán chất lượng tại nhà | Cơ sở tiếp nhận chưa xác nhận thì chưa điều phối chuyển qua hệ thống; chưa đo được chỉ số an toàn tại nhà thì ghi chưa đo; sự cố mức chặn chưa xử lý thì chưa mở rộng chăm sóc ngoài cơ sở; số dòng ZZFAKE trong danh sách chuyển tuyến và dữ liệu kiểm toán bằng 0 |
| Cổng ra giai đoạn 10 | Đối chiếu kế hoạch chăm sóc sau xuất viện, theo dõi chỉ số từ xa, khám chữa bệnh từ xa và hội chẩn từ xa, phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, điều phối chuyển tuyến và cấp cứu, an toàn chăm sóc ngoài cơ sở và residual dot-3173 liên quan | Đủ điều kiện thoát giai đoạn 10 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 11 | Kiểm tra điều kiện thoát giai đoạn 10, bốn residual dot-3181 và năm tuyên bố NO-GO dot-3182 trong hồ sơ vận hành thông minh, bảng phạm vi P0, P1, P2 từng luồng điều hành, khoa/phòng, nhóm nhân lực, nhóm dược, vật tư, thiết bị và hệ thống kỹ thuật, quy chế trung tâm điều hành, điều phối nhân lực, chuỗi cung ứng, năng lượng, môi trường, chất thải y tế, phương án ứng phó thảm họa và bộ chỉ số vận hành | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở vận hành bệnh viện thông minh và trung tâm điều hành |
| Điều hành luồng và nhân lực giai đoạn 11 | Đối chiếu trạng thái giường bệnh với danh sách nội trú thật, nhật ký quyết định điều phối, ngưỡng cảnh báo điểm tắc nghẽn, danh sách ca trực với giấy phép hành nghề và phạm vi chuyên môn, giờ làm thêm và sự cố an toàn lao động | Giường trống hiển thị sai thì chưa dùng để nhận bệnh; người hết hiệu lực giấy phép thì chưa xếp ca độc lập; chưa đo được thời gian chờ hay thiếu hụt nhân lực thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu điều hành, nhân lực và ca trực bằng 0 |
| Chuỗi cung ứng và bền vững giai đoạn 11 | Đối chiếu tồn kho dược, vật tư với kiểm kê thật, lô, hạn dùng và điều kiện bảo quản, lịch bảo trì, kiểm định thiết bị, số đo điện, nước, khí y tế và biên bản bàn giao chất thải y tế từng đợt | Lệch tồn kho chưa điều tra thì chưa điều chỉnh lặng lẽ; thiết bị hết hạn kiểm định thì chưa đưa vào sử dụng lâm sàng; chưa đo đủ kỳ năng lượng, chất thải thì chưa tuyên bố bệnh viện bền vững; số dòng ZZFAKE trong dữ liệu tồn kho, thiết bị, năng lượng và chất thải bằng 0 |
| Liên tục vận hành và kiểm toán giai đoạn 11 | Đối chiếu phương án ứng phó thảm họa, dịch bệnh, gián đoạn, biên bản diễn tập khôi phục thật và vận hành thủ công, định nghĩa chỉ số vận hành với báo cáo nguồn kỳ mẫu, nhật ký quyết định điều hành và rà soát quyền truy cập | Chưa diễn tập khôi phục thật thì chưa tuyên bố liên tục vận hành; chỉ số chưa đo thì ghi chưa đo, không nội suy thành đạt; kiểm toán phát hiện sửa số lặng lẽ thì chưa mở rộng vận hành thông minh; số dòng ZZFAKE trong dữ liệu diễn tập và kiểm toán bằng 0 |
| Cổng ra giai đoạn 11 | Đối chiếu trung tâm điều hành luồng người bệnh và giường bệnh, điều phối nhân lực và ca trực, chuỗi cung ứng dược, vật tư, thiết bị, năng lượng, môi trường và chất thải y tế, ứng phó thảm họa và liên tục vận hành, đo lường vận hành và kiểm toán niềm tin số và residual dot-3181 liên quan | Đủ điều kiện thoát giai đoạn 11 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 12 | Kiểm tra điều kiện thoát giai đoạn 11, bốn residual dot-3194 và năm tuyên bố NO-GO dot-3195 trong hồ sơ chất lượng, bảng phạm vi P0, P1, P2 từng tiêu chí chất lượng, nhóm sự cố y khoa, khoa/phòng, đường lâm sàng và kênh trải nghiệm, quy chế quản trị chất lượng, báo cáo sự cố, an toàn thuốc, kiểm soát nhiễm khuẩn, an toàn phẫu thuật, kiểm toán hồ sơ, khiếu nại và bộ chỉ số chất lượng | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở chất lượng lâm sàng, an toàn người bệnh và kiểm định chất lượng |
| Tự đánh giá và sự cố y khoa giai đoạn 12 | Đối chiếu mức tự đánh giá từng tiêu chí với minh chứng nguồn và người kiểm tra chéo, phân loại và hạn báo cáo sự cố y khoa, phân tích nguyên nhân gốc, khuyến cáo phòng ngừa và bằng chứng kiểm tra lại | Tiêu chí không minh chứng thì chưa giữ điểm tự đánh giá; sự cố nghiêm trọng báo cáo quá hạn thì chưa tuyên bố an toàn người bệnh; số sự cố bằng 0 kéo dài bị rà soát báo cáo thiếu; số dòng ZZFAKE trong dữ liệu tự đánh giá và sự cố bằng 0 |
| An toàn thuốc, nhiễm khuẩn, phẫu thuật và hồ sơ giai đoạn 12 | Đối chiếu báo cáo phản ứng có hại của thuốc, sổ thuốc kiểm soát đặc biệt với tồn thực tế, số đo vệ sinh tay, dự phòng kháng sinh và bảng kiểm an toàn phẫu thuật, mẫu kiểm toán hồ sơ với hồ sơ bệnh án đã ký và lý do lệch đường lâm sàng | Chưa đo được tuân thủ thì ghi chưa đo, không suy từ biểu mẫu; thuốc kiểm soát đặc biệt lệch sổ chưa điều tra thì chưa tuyên bố an toàn thuốc; lệch đường lâm sàng xét lý do lâm sàng, không xử lý tự động; số dòng ZZFAKE trong dữ liệu an toàn và mẫu kiểm toán bằng 0 |
| Trải nghiệm, kiểm định và công khai giai đoạn 12 | Đối chiếu mã tiếp nhận, hạn trả lời và kết quả xử lý khiếu nại, cỡ mẫu, tỷ lệ phản hồi và cách chọn mẫu khảo sát hài lòng, hồ sơ kiểm định với minh chứng từng tiêu chí, định nghĩa chỉ số công khai với báo cáo nguồn kỳ mẫu | Khiếu nại quá hạn chưa trả lời thì chưa tuyên bố trải nghiệm tốt; khảo sát không đại diện thì chưa công bố thành mức hài lòng toàn cơ sở; tự đánh giá chưa ghi thành chứng nhận kiểm định; chỉ số chưa đo ghi chưa đo; số dòng ZZFAKE trong dữ liệu trải nghiệm, kiểm định và công khai bằng 0 |
| Cổng ra giai đoạn 12 | Đối chiếu quản trị chất lượng và tự đánh giá, báo cáo sự cố y khoa và phân tích nguyên nhân gốc, an toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật, đường lâm sàng và kiểm toán hồ sơ, trải nghiệm người bệnh và khiếu nại, kiểm định chất lượng và công khai chỉ số và residual dot-3194 liên quan | Đủ điều kiện thoát giai đoạn 12 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 13 | Kiểm tra điều kiện thoát giai đoạn 12, bốn residual dot-3201 và năm tuyên bố NO-GO dot-3202 trong hồ sơ đào tạo và nghiên cứu, bảng phạm vi P0, P1, P2 từng chức danh hành nghề, khoa/phòng, kỹ thuật chuyển giao và đề tài nghiên cứu, quy chế giấy phép hành nghề, đào tạo, chuyển giao kỹ thuật, nghiên cứu, tri thức và công bố khoa học | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở đào tạo, nghiên cứu khoa học và chỉ đạo chuyên môn kỹ thuật |
| Giấy phép và đào tạo giai đoạn 13 | Đối chiếu giấy phép, phạm vi hành nghề và hạn gia hạn với văn bản gốc, giờ cập nhật kiến thức y khoa liên tục với từng chứng nhận, khung năng lực và kết quả đánh giá từng vị trí việc làm | Giờ cập nhật không chứng nhận thì loại khỏi tổng 120 giờ tín chỉ trong 05 năm liên tục; nhân viên chưa đạt năng lực không giao độc lập kỹ thuật; điểm danh không ghi thành đạt năng lực; số dòng ZZFAKE trong dữ liệu hành nghề và đào tạo bằng 0 |
| Chuyển giao và nghiên cứu giai đoạn 13 | Đối chiếu khảo sát năng lực cơ sở nhận, biên bản nghiệm thu và theo dõi duy trì kỹ thuật chuyển giao, chấp thuận hội đồng đạo đức, đồng ý người tham gia và báo cáo biến cố bất lợi của thử nghiệm lâm sàng | Kỹ thuật chưa đủ điều kiện thì ghi chưa triển khai; nghiên cứu chưa chấp thuận đạo đức không truy xuất dữ liệu người bệnh; biến cố bất lợi báo cáo đúng hạn; số dòng ZZFAKE trong dữ liệu chuyển giao và nghiên cứu bằng 0 |
| Tri thức và công bố giai đoạn 13 | Đối chiếu phiên bản, ngày hiệu lực và quyền sử dụng tài liệu chuyên môn, số liệu công bố khoa học với bộ dữ liệu và báo cáo nguồn, kết quả sáng kiến đo trước và sau trên cùng định nghĩa chỉ số | Tài liệu hết hiệu lực không hiện như hiện hành; công bố chưa đối chiếu được thì chưa ghi thành thành tích; sáng kiến chưa đo ghi chưa đo; số dòng ZZFAKE trong dữ liệu tri thức, công bố và sáng kiến bằng 0 |
| Cổng ra giai đoạn 13 | Đối chiếu quản trị giấy phép hành nghề và cập nhật kiến thức, đào tạo và đánh giá năng lực, chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật, nghiên cứu khoa học và hội đồng đạo đức, thư viện y học và quản trị tri thức, công bố khoa học và đo lường năng lực và residual dot-3201 liên quan | Đủ điều kiện thoát giai đoạn 13 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 14 | Kiểm tra điều kiện thoát giai đoạn 13, bốn residual dot-3207 và năm tuyên bố NO-GO dot-3208 trong hồ sơ tài chính, bảng phạm vi P0, P1, P2 từng danh mục thu, nguồn thanh toán, gói mua sắm và kỳ kế toán, quy chế giá dịch vụ, viện phí, giám định bảo hiểm y tế, mua sắm đấu thầu, kế toán và công khai tài chính | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở tài chính bệnh viện, chuỗi doanh thu và giám định bảo hiểm y tế |
| Giá dịch vụ và viện phí giai đoạn 14 | Đối chiếu giá từng dịch vụ, thuốc, vật tư với văn bản căn cứ và ngày hiệu lực, đối soát cuối ngày tiền mặt, chuyển khoản, mã QR với báo cáo viện phí, rà soát tạm ứng, hoàn tiền, miễn giảm và công nợ người bệnh | Giá hết hiệu lực không áp cho lượt khám mới; đối soát khớp từng khoản, khoản lệch có biên bản; hoàn tiền có chứng từ gốc, miễn giảm có phê duyệt; số dòng ZZFAKE trong dữ liệu giá và viện phí bằng 0 |
| Giám định bảo hiểm y tế và mua sắm giai đoạn 14 | Đối chiếu dữ liệu XML, chữ ký số tổ chức, trạng thái tiếp nhận, kết quả giám định và dòng xuất toán theo nguyên nhân, đối chiếu chuỗi kế hoạch, đấu thầu, hợp đồng, nghiệm thu, nhập kho và thanh toán nhà cung cấp | Xuất toán có nguyên nhân và trạng thái xử lý, tỷ lệ xuất toán kèm mẫu số cùng kỳ; thanh toán không vượt giá hợp đồng và khối lượng nghiệm thu; số dòng ZZFAKE trong dữ liệu giám định và mua sắm bằng 0 |
| Kế toán và chi phí theo ca bệnh giai đoạn 14 | Đối chiếu bút toán với chứng từ gốc, biên bản khóa sổ, hóa đơn điện tử với báo cáo viện phí và tờ khai thuế, kiểm kê tài sản cố định, định nghĩa và mẫu số của chỉ số chi phí theo ca bệnh | Kỳ đã khóa không sửa lặng lẽ; hóa đơn và thuế đối chiếu được; chỉ số chi phí kèm định nghĩa, kỳ đo, mẫu số và phương pháp phân bổ; số dòng ZZFAKE trong dữ liệu kế toán và phân tích bằng 0 |
| Cổng ra giai đoạn 14 | Đối chiếu quản trị giá dịch vụ và tự chủ tài chính, chuỗi doanh thu viện phí và công nợ, giám định bảo hiểm y tế và xuất toán, mua sắm đấu thầu và thanh toán nhà cung cấp, kế toán, hóa đơn điện tử và kiểm toán nội bộ, phân tích chi phí theo ca bệnh và công khai tài chính và residual dot-3207 liên quan | Đủ điều kiện thoát giai đoạn 14 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 15 | Kiểm tra điều kiện thoát giai đoạn 14, bốn residual dot-3214 và năm tuyên bố NO-GO dot-3216 trong hồ sơ nhân lực, bảng phạm vi P0, P1, P2 từng khoa, phòng, nhóm chức danh và kỳ lương, quy chế tổ chức, vị trí việc làm, tuyển dụng, bổ nhiệm, lịch trực, tiền lương, bảo hiểm xã hội, đánh giá, kỷ luật và bàn giao | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở quản trị tổ chức, nhân lực y tế và quan hệ lao động |
| Tổ chức và tuyển dụng giai đoạn 15 | Đối chiếu cơ cấu, định biên, vị trí việc làm với quyết định phê duyệt và danh sách nhân viên thật, đối chiếu chỉ tiêu, tiêu chuẩn, trình tự tuyển dụng, bổ nhiệm, luân chuyển với hồ sơ từng người và giấy phép hành nghề | Khoa, phòng chưa có căn cứ phê duyệt thì chưa phân công người bệnh; người chưa đủ giấy phép thì chưa xếp hành nghề độc lập; số dòng ZZFAKE trong dữ liệu tổ chức, tuyển dụng và hồ sơ nhân sự bằng 0 |
| Lịch trực, lương và bảo hiểm xã hội giai đoạn 15 | Đối chiếu ca trực với giấy phép hành nghề và phạm vi chuyên môn còn hiệu lực, chấm công, làm thêm giờ, nghỉ phép với lịch trực và bảng lương, đăng ký, đóng bảo hiểm xã hội với danh sách thuộc diện tham gia và tiền lương làm căn cứ đóng | Người hết hiệu lực giấy phép bị chặn xếp ca độc lập; bảng lương khớp chấm công từng kỳ, khoản lệch có biên bản; chậm đóng bảo hiểm xã hội ghi chưa đóng đủ; số dòng ZZFAKE trong dữ liệu lịch trực, lương và bảo hiểm xã hội bằng 0 |
| Đánh giá, văn hóa và bàn giao giai đoạn 15 | Đối chiếu tiêu chí đánh giá với vị trí việc làm và sản phẩm công việc, thành tích khen thưởng với số liệu nguồn, trình tự kỷ luật với biên bản và quyết định, chỉ số biến động, tai nạn lao động với định nghĩa và mẫu số, bàn giao và thu hồi quyền của người rời cơ sở | Xếp loại không tiêu chí thì chưa công bố; kỷ luật sai trình tự thì chưa ghi đã xử lý; chỉ số chưa đo ghi chưa đo; người đã rời cơ sở còn quyền truy cập thì chưa mở rộng quản trị nhân lực; số dòng ZZFAKE trong dữ liệu đánh giá, văn hóa và an toàn lao động bằng 0 |
| Cổng ra giai đoạn 15 | Đối chiếu cơ cấu tổ chức và vị trí việc làm, tuyển dụng, bổ nhiệm và hồ sơ nhân sự, phân công, lịch trực và chấm công, tiền lương, phụ cấp và bảo hiểm xã hội, đánh giá, thi đua khen thưởng và kỷ luật, văn hóa, an toàn lao động, quan hệ lao động và bàn giao khi rời cơ sở và residual dot-3214 liên quan | Đủ điều kiện thoát giai đoạn 15 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 16 | Kiểm tra điều kiện thoát giai đoạn 15, bốn residual dot-3222 và năm tuyên bố NO-GO dot-3223 trong hồ sơ công nghệ, bảng phạm vi P0, P1, P2 từng hệ thống, nhóm dữ liệu và nhà cung cấp công nghệ, quy chế kiến trúc, thay đổi, an toàn thông tin, danh tính, bảo vệ dữ liệu, sao lưu, phục hồi, ứng phó sự cố, tích hợp và kiểm toán công nghệ | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở y tế số, an toàn thông tin và bảo vệ dữ liệu |
| Kiến trúc và danh tính giai đoạn 16 | Đối chiếu danh mục ứng dụng với chủ sở hữu, nhóm dữ liệu, cấp độ an toàn thông tin dự kiến, phê duyệt và quay lui của thay đổi trọng yếu, tài khoản, vai trò, đặc quyền với người thật và nhật ký hành động ngoài quyền | Ứng dụng xử lý dữ liệu sức khỏe ngoài danh mục thì chưa tuyên bố quản trị kiến trúc; tài khoản dùng chung và người rời cơ sở còn quyền bị chặn hoặc thu hồi; nhật ký kiểm toán không sửa, không xóa lặng lẽ; số dòng ZZFAKE trong dữ liệu danh mục, danh tính và phân quyền bằng 0 |
| Bảo vệ dữ liệu và phục hồi giai đoạn 16 | Đối chiếu mục đích, căn cứ, thời hạn lưu trữ từng nhóm dữ liệu, trạng thái yêu cầu của chủ thể dữ liệu, thỏa thuận và nhật ký chia sẻ dữ liệu, diễn tập phục hồi, thời gian phục hồi, dữ liệu mất tối đa và hồ sơ sự cố an toàn thông tin | Chia sẻ dữ liệu sức khỏe không thỏa thuận và không nhật ký thì chưa tuyên bố bảo vệ dữ liệu; chưa diễn tập phục hồi thì ghi chưa đo; sự cố chưa rõ nguyên nhân không ghi đã khắc phục; số dòng ZZFAKE trong dữ liệu bảo vệ dữ liệu, sao lưu và sự cố bằng 0 |
| Tích hợp và kiểm toán công nghệ giai đoạn 16 | Đối chiếu thỏa thuận xử lý dữ liệu đối tác, khóa truy cập, diễn tập thu hồi khóa, lỗi liên thông tới từng bản ghi, định nghĩa và mẫu số chỉ số công nghệ, kiến nghị kiểm toán và hạn khắc phục | Đối tác chưa thỏa thuận thì chưa nhận dữ liệu sức khỏe thật; khóa sai, khóa hết hạn bị chặn và ghi nhật ký; chỉ số chưa đo ghi chưa đo; kiến nghị quá hạn ghi quá hạn; số dòng ZZFAKE trong dữ liệu tích hợp, đo lường và kiểm toán công nghệ bằng 0 |
| Cổng ra giai đoạn 16 | Đối chiếu chiến lược y tế số, kiến trúc và quản trị thay đổi, an toàn thông tin, danh tính và đặc quyền, bảo vệ dữ liệu cá nhân và dữ liệu sức khỏe, sao lưu, phục hồi và ứng phó sự cố, tích hợp và nhà cung cấp công nghệ, đo lường, kiểm toán công nghệ và văn hóa an toàn thông tin và residual dot-3222 liên quan | Đủ điều kiện thoát giai đoạn 16 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 17 | Kiểm tra điều kiện thoát giai đoạn 16, bốn residual dot-3236 và năm tuyên bố NO-GO dot-3231 trong hồ sơ quản trị, bảng phạm vi P0, P1, P2 từng nhóm rủi ro, nghĩa vụ tuân thủ và đơn vị được kiểm toán, quy chế quản trị rủi ro, tuân thủ, kiểm toán nội bộ, phòng, chống tham nhũng, đạo đức, khiếu nại, tố cáo, công khai và đo lường | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở quản trị rủi ro, tuân thủ và kiểm toán |
| Rủi ro và tuân thủ giai đoạn 17 | Đối chiếu sổ rủi ro với sự cố, thay đổi pháp lý và quyết định xử lý rủi ro vượt ngưỡng, đối chiếu nghĩa vụ pháp lý với văn bản còn hiệu lực, kết luận thanh tra, kiểm tra và bằng chứng khắc phục kiến nghị | Rủi ro vượt khẩu vị rủi ro không quyết định xử lý thì chưa tuyên bố quản trị rủi ro; kiến nghị quá hạn vẫn ghi quá hạn; số dòng ZZFAKE trong dữ liệu rủi ro, tuân thủ bằng 0 |
| Kiểm toán và đạo đức giai đoạn 17 | Kiểm tra tách nhiệm vụ và kiểm soát bù trừ chu trình trọng yếu, tính độc lập của kiểm toán nội bộ, khai báo xung đột lợi ích, hạn giải quyết khiếu nại, tố cáo và quyền truy cập danh tính người tố cáo | Người kiểm toán kiêm nhiệm đơn vị được kiểm toán thì chưa tuyên bố kiểm toán độc lập; danh tính người tố cáo lộ ngoài vai trò được phân công thì dừng mở rộng; số dòng ZZFAKE trong dữ liệu kiểm toán, khiếu nại, tố cáo bằng 0 |
| Minh bạch và đo lường giai đoạn 17 | Đối chiếu số liệu công khai với báo cáo nguồn kỳ mẫu, nhật ký đính chính và phát ngôn khủng hoảng, định nghĩa, kỳ đo, mẫu số của chỉ số rủi ro, tuân thủ và kiến nghị quá hạn | Số liệu công khai lệch nguồn chưa đính chính thì chưa tuyên bố minh bạch; chưa đo được văn hóa tuân thủ thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu công khai, đo lường bằng 0 |
| Cổng ra giai đoạn 17 | Đối chiếu quản trị rủi ro và sổ rủi ro, tuân thủ và khắc phục kiến nghị, kiểm toán nội bộ và phòng chống gian lận, tham nhũng, đạo đức, khiếu nại, tố cáo, minh bạch và giải trình, đo lường và văn hóa tuân thủ và residual dot-3236 liên quan | Đủ điều kiện thoát giai đoạn 17 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |
| Cổng vào giai đoạn 18 | Kiểm tra điều kiện thoát giai đoạn 17, bốn residual dot-3242 và năm tuyên bố NO-GO dot-3243 trong hồ sơ đầu tư, bảng phạm vi P0, P1, P2 từng danh mục đầu tư, dự án xây dựng, nhóm trang thiết bị và hệ thống hạ tầng, quy chế chiến lược, đầu tư, xây dựng, trang thiết bị, hạ tầng, tài sản công, liên doanh, liên kết và đo hiệu quả đầu tư | Đủ 100% mục cổng vào có văn bản hoặc bằng chứng; thiếu một mục thì chưa mở chiến lược, đầu tư và hạ tầng |
| Chiến lược và xây dựng giai đoạn 18 | Đối chiếu danh mục đầu tư với quy hoạch, nhu cầu giường, nhân lực, thiết bị và nguồn vốn, đối chiếu dự án xây dựng với chủ trương, thiết kế, dự toán, nghiệm thu, hoàn công và quyết toán | Dự án ngoài danh mục không quyết định điều chỉnh thì chưa tuyên bố đầu tư có quy hoạch; hạng mục chưa nghiệm thu vẫn ghi chưa nghiệm thu; số dòng ZZFAKE trong dữ liệu chiến lược, dự án bằng 0 |
| Thiết bị và hạ tầng giai đoạn 18 | Đối chiếu danh mục trang thiết bị với hồ sơ lưu hành, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì và cảnh báo thu hồi, đối chiếu hạ tầng điện, nước, khí y tế, điều hòa, phòng cháy chữa cháy, môi trường với lịch kiểm tra, đo kiểm và nhật ký sự cố | Thiết bị hết hạn kiểm định vẫn ghi sẵn sàng thì chưa tuyên bố thiết bị sẵn sàng; hệ thống quá hạn kiểm tra vẫn ghi đạt thì dừng mở rộng; số dòng ZZFAKE trong dữ liệu thiết bị, hạ tầng bằng 0 |
| Tài sản và hiệu quả đầu tư giai đoạn 18 | Đối chiếu sổ tài sản, đất đai, hợp đồng liên doanh, liên kết với quyết định phê duyệt và báo cáo thu, chi kỳ mẫu, định nghĩa, kỳ đo, mẫu số của chỉ số công suất, chi phí bảo trì và hiệu quả đầu tư | Tài sản dùng ngoài phê duyệt vẫn ghi đúng quy định thì chưa tuyên bố tài sản, liên kết đúng quy định; chưa đo được hiệu quả đầu tư thì ghi chưa đo; số dòng ZZFAKE trong dữ liệu tài sản, hiệu quả đầu tư bằng 0 |
| Cổng ra giai đoạn 18 | Đối chiếu chiến lược và danh mục đầu tư, dự án xây dựng và cơ sở vật chất, vòng đời trang thiết bị y tế, hạ tầng kỹ thuật và an toàn cháy, môi trường, tài sản công, đất đai và liên doanh, liên kết, hiệu quả đầu tư và vòng đời tài sản và residual dot-3242 liên quan | Đủ điều kiện thoát giai đoạn 18 ở mục 5; pilot 99+1+0 và ma trận 461/461 mục không thay được điều kiện nào |

## 7. Rủi ro pháp lý tại Việt Nam

Căn cứ dưới đây lấy từ `docs/decisions-vn-group34.md` đã nghiên cứu và tự
quyết theo ủy quyền; khi triển khai thật phải rà soát lại văn bản còn hiệu
lực tại thời điểm ký hợp đồng, vì văn bản y tế và dữ liệu thay đổi nhanh.
Bảng ở mục 5 đã ánh xạ từng rủi ro pháp lý vào bước giai đoạn 1 tương ứng
(1.1 biểu mẫu và hồ sơ, 1.2 dữ liệu cá nhân và an toàn thông tin, 1.3 danh
mục bảo hiểm y tế, 1.4 XML bảo hiểm y tế, chữ ký số và hóa đơn điện tử, 1.5
lưu trữ hồ sơ, 1.6 rà soát lại toàn bộ trước nghiệm thu) và bước giai đoạn
2 tương ứng (2.1 đăng ký trực tuyến, ki-ốt và hàng đợi, 2.2 ứng dụng người
bệnh và thanh toán, 2.3 cận lâm sàng và lưu trữ ảnh, 2.4 dược, vật tư và
liên thông dữ liệu dược, 2.5 báo cáo quản trị và xác thực hub thông báo,
2.6 đa cơ sở, giao diện lập trình ứng dụng mở và nhân bản) và bước giai đoạn
3 tương ứng (3.1 khám chữa bệnh từ xa và hội chẩn trực tuyến, 3.2 cảnh báo
hỗ trợ quyết định lâm sàng, 3.3 liên thông hồ sơ sức khỏe điện tử và định
danh người bệnh, 3.4 phân tích dữ liệu nâng cao và dự báo nhu cầu, 3.5 thanh
toán theo nhóm chẩn đoán và phân tích chi phí theo ca bệnh) và bước giai đoạn
4 tương ứng (4.1 hồ sơ chào hàng và bản quyền, 4.2 đóng gói và cấu trúc chi
phí, 4.3 triển khai chuẩn theo khảo sát, thử nghiệm và đánh giá, 4.4 hỗ trợ,
cam kết mức dịch vụ và cập nhật pháp lý, danh mục, 4.5 quản trị thay đổi và
đào tạo liên tục, 4.6 mở rộng có kiểm soát, đối tác và chấm dứt bàn giao);
và bước giai đoạn
5 tương ứng (5.1 quản trị lộ trình sản phẩm và phiên bản, 5.2 đánh giá an
toàn thông tin, cấp độ và kiểm định độc lập, 5.3 hệ sinh thái đối tác tích
hợp được cấp phép, 5.4 trung tâm đào tạo, chuyển giao và hỗ trợ theo vùng,
5.5 đo lường vận hành, hài lòng và giữ chân khách hàng, 5.6 nhân bản chuỗi
cơ sở và quản trị danh mục sản phẩm) và bước giai đoạn 6 tương ứng (6.1 theo
dõi thay đổi pháp lý và danh mục quốc gia liên tục, 6.2 cải tiến chất lượng
và an toàn người bệnh dựa trên dữ liệu vận hành, 6.3 đổi mới tính năng thử
nghiệm có kiểm soát, 6.4 quản trị dữ liệu và phân tích nâng cao có trách
nhiệm, 6.5 bền vững hợp đồng, gia hạn và mở rộng phạm vi có kiểm soát, 6.6
kế hoạch nền tảng dài hạn, nợ kỹ thuật và thoái lui không khóa nhà cung
cấp) và bước giai đoạn 7 tương ứng (7.1 gói phân khúc cơ sở nhỏ và cơ sở khám chữa bệnh khác, 7.2 thế hệ sản phẩm tiếp theo và di trú tương thích ngược, 7.3 chuyển giao công nghệ và đội ngũ kế thừa, 7.4 mở rộng vùng và thị trường mới, 7.5 quản trị rủi ro doanh nghiệp và kế thừa nhân sự chủ chốt, 7.6 đánh giá vòng đời và kết thúc vòng đời có bàn giao lưu trữ) và bước giai đoạn 8 tương ứng (8.1 danh mục sản phẩm đa cổng sau khi người dùng đồng ý, 8.2 hệ sinh thái đối tác và chợ ứng dụng tích hợp qua môi trường thử, 8.3 liên thông chuẩn HL7 FHIR, DICOM và liên thông quốc gia, 8.4 trí tuệ nhân tạo và phân tích dữ liệu có quản trị, 8.5 bản địa hóa và hợp tác quốc tế, xuất khẩu phần mềm, 8.6 quản trị danh mục đầu tư sản phẩm và thoái lui từng sản phẩm con) và bước giai đoạn 9 tương ứng (9.1 liên thông Sổ sức khỏe điện tử, 9.2 bệnh mạn tính, sàng lọc và dự phòng, 9.3 phân tầng nguy cơ dân số, 9.4 chỉ số chất lượng và kết quả điều trị, 9.5 hợp đồng dựa trên kết quả, 9.6 quản trị dữ liệu thứ cấp) và bước giai đoạn 10 tương ứng (10.1 kế hoạch chăm sóc sau xuất viện, 10.2 theo dõi chỉ số từ xa, 10.3 khám chữa bệnh từ xa và hội chẩn từ xa, 10.4 phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, 10.5 điều phối chuyển tuyến và cấp cứu, 10.6 an toàn chăm sóc ngoài cơ sở) và bước giai đoạn 11 tương ứng (11.1 trung tâm điều hành luồng người bệnh và giường bệnh, 11.2 điều phối nhân lực và ca trực, 11.3 chuỗi cung ứng dược, vật tư, thiết bị, 11.4 năng lượng, môi trường và chất thải y tế, 11.5 ứng phó thảm họa và liên tục vận hành, 11.6 đo lường vận hành và kiểm toán niềm tin số) và bước giai đoạn 12 tương ứng (12.1 quản trị chất lượng và tự đánh giá theo bộ tiêu chí chất lượng bệnh viện, 12.2 báo cáo sự cố y khoa và phân tích nguyên nhân gốc, 12.3 an toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật, 12.4 đường lâm sàng và kiểm toán hồ sơ bệnh án, 12.5 trải nghiệm người bệnh, khiếu nại và khảo sát hài lòng, 12.6 kiểm định chất lượng, công khai chỉ số và cải tiến liên tục) và bước giai đoạn 13 tương ứng (13.1 quản trị giấy phép hành nghề và cập nhật kiến thức y khoa liên tục, 13.2 đào tạo trong cơ sở và đánh giá năng lực, 13.3 chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật, 13.4 nghiên cứu khoa học, hội đồng đạo đức và thử nghiệm lâm sàng, 13.5 thư viện y học và quản trị tri thức lâm sàng, 13.6 công bố khoa học, sở hữu trí tuệ và đo lường năng lực); bảng dưới đây là và bước giai đoạn 14 tương ứng (14.1 quản trị giá dịch vụ, danh mục thu, dự toán và tự chủ tài chính, 14.2 chuỗi doanh thu viện phí, tạm ứng, hoàn tiền và công nợ người bệnh, 14.3 giám định bảo hiểm y tế, dữ liệu XML, xử lý xuất toán và quyết toán quỹ, 14.4 mua sắm, đấu thầu thuốc, vật tư, thiết bị và thanh toán nhà cung cấp, 14.5 kế toán, hóa đơn điện tử, thuế, tài sản cố định và kiểm toán nội bộ, 14.6 phân tích chi phí theo ca bệnh, hiệu quả khoa, phòng, bền vững tài chính và công khai tài chính); bảng dưới đây là
danh mục căn cứ đầy đủ để đối chiếu, không phải tư vấn pháp lý thay cho rà
soát văn bản còn hiệu lực khi ký hợp đồng thật.

| Lĩnh vực | Căn cứ đã ghi trong kho mã | Rủi ro nếu làm sai | Biện pháp trong kế hoạch |
| --- | --- | --- | --- |
| Hồ sơ bệnh án và bệnh án điện tử | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 10 và Điều 69; Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử; Thông tư 32/2023/TT-BYT về biểu mẫu | Hồ sơ điện tử không có giá trị pháp lý, biểu mẫu sai mẫu quy định | Ký và xác nhận điện tử đúng quy định, biểu mẫu in đúng mã mẫu, không sửa hồ sơ làm sai lệch nội dung |
| Lưu trữ hồ sơ | Thông tư 33/2025/TT-BYT về thời hạn lưu trữ theo loại hồ sơ | Xóa hoặc mất hồ sơ trước hạn, không truy xuất được khi thanh tra | Chính sách lưu trữ theo loại hồ sơ, sao lưu và diễn tập phục hồi thuộc P0-7 |
| Bảo vệ dữ liệu cá nhân | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP; dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm | Lộ dữ liệu người bệnh, dùng dữ liệu sai mục đích, phân quyền quá rộng | Quyền tối thiểu, đúng mục đích, nhật ký kiểm toán, rà soát quyền định kỳ, thỏa thuận xử lý dữ liệu với bệnh viện |
| Bảo hiểm y tế | Luật Bảo hiểm y tế sửa đổi 51/2024/QH15, Nghị định 188/2025/NĐ-CP, định dạng XML theo Quyết định 130/QĐ-BYT và các văn bản sửa đổi | Dữ liệu chi phí không được quỹ thanh toán, bị xuất toán hàng loạt | XML đúng định dạng, ký số tổ chức, kiểm tra trước khi gửi thuộc P0-4 |
| Giao dịch điện tử và chữ ký số | Luật Giao dịch điện tử 20/2023/QH15 Điều 22 và Điều 23 | Chữ ký không được công nhận, tranh chấp về người ký và thời điểm ký | Chỉ tích hợp nhà cung cấp dịch vụ chữ ký số được cấp phép thuộc P0-5 |
| An toàn thông tin và an ninh mạng | Luật An toàn thông tin mạng 86/2015/QH13 về phân cấp độ hệ thống; Luật An ninh mạng 24/2018/QH14 và Nghị định 53/2022/NĐ-CP | Hệ thống bệnh viện bị đánh giá không đạt cấp độ, sự cố an ninh làm gián đoạn khám chữa bệnh | Thiết kế theo cấp độ phù hợp dữ liệu nhạy cảm, đánh giá chính thức khi triển khai thật, kế hoạch ứng phó sự cố |
| Hóa đơn điện tử và thuế | Quy định hóa đơn điện tử hiện hành của cơ quan thuế tại thời điểm triển khai | Hóa đơn không hợp lệ, sai lệch doanh thu viện phí | Kết nối nhà cung cấp hóa đơn điện tử được cấp phép thuộc P0-6, rà soát văn bản thuế khi ký hợp đồng |
| Mua sắm công và đấu thầu | Luật Đấu thầu 22/2023/QH15 khi khách hàng là cơ sở công lập | Hồ sơ chào hàng không đáp ứng yêu cầu kỹ thuật, thương hiệu và xuất xứ bị chất vấn | Hồ sơ kỹ thuật trung thực theo mục 3, không khai tính năng P1/P2 như đã có, chuẩn bị chứng cứ bản quyền phần mềm |
| Bản quyền mã nguồn và thư viện | Rà soát giấy phép của mã nguồn gốc, thư viện bên thứ ba và tài nguyên giao diện trước khi bán | Bán sản phẩm khi chưa rõ quyền phân phối, bị yêu cầu gỡ bỏ thành phần | Kiểm kê giấy phép, gỡ hoặc thay thành phần không rõ quyền, giữ hồ sơ nguồn gốc mã nguồn; việc này là điều kiện tiên quyết thương mại, không phải việc làm sau |
| Dữ liệu giả trình diễn | Quyết định ZZFAKE trong `docs/decisions-vn-group34.md` mục 7 | Dữ liệu giả lọt vào vận hành thật, báo cáo sai cho cơ quan quản lý | Đánh dấu ZZFAKE, kịch bản dọn sạch và kiểm tra số dòng bằng 0 thuộc tiêu chí ở mục 6 |
| Trí tuệ nhân tạo và dữ liệu lớn | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 Điều 30 và Nghị định 356/2025/NĐ-CP về xử lý dữ liệu cá nhân bằng trí tuệ nhân tạo, dữ liệu lớn và điện toán đám mây | Huấn luyện hoặc gợi ý trên dữ liệu sức khỏe sai mục đích, gợi ý tự động bị coi là quyết định lâm sàng, không giải thích được xử lý tự động | Đúng mục đích và tối thiểu cần thiết, phân loại rủi ro, thông báo xử lý tự động, hội đồng chuyên môn phê duyệt nội dung, bác sĩ quyết định cuối cùng thuộc bước 8.4 |
| Chuyển dữ liệu cá nhân ra nước ngoài | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP về hồ sơ đánh giá tác động chuyển dữ liệu ra nước ngoài; Luật An ninh mạng 24/2018/QH14 và Nghị định 53/2022/NĐ-CP về lưu trữ dữ liệu tại Việt Nam theo phạm vi áp dụng | Dùng nền tảng đặt ngoài Việt Nam xử lý dữ liệu người bệnh mà chưa lập hồ sơ, truy cập từ nước ngoài không kiểm soát, vi phạm vị trí lưu trữ | Lập hồ sơ đánh giá tác động và thực hiện nghĩa vụ theo thời hạn quy định còn hiệu lực, xác định vị trí lưu trữ và quyền truy cập từ nước ngoài trước khi hợp tác quốc tế thuộc bước 8.5 |
| Sổ sức khỏe điện tử và giấy tờ y tế điện tử | Quyết định 3622/QĐ-BYT ngày 23/11/2026 về Kế hoạch triển khai Nền tảng Sổ sức khỏe điện tử; Quyết định 3675/QĐ-BYT ngày 27/11/2026 về sử dụng Sổ sức khỏe điện tử và tiện ích y tế trên VNeID; Quyết định 31/QĐ-BYT ngày 06/01/2026 về khai thác dữ liệu Sổ sức khỏe điện tử thay giấy tờ tương ứng | Tuyên bố đã nối VNeID khi chưa có cơ chế chính thức, khai thác thông tin sức khỏe sai mục đích hoặc quá phạm vi chuyên môn, giấy tờ điện tử chưa đủ giá trị pháp lý đã được dùng thay bản giấy | Chỉ liên thông qua cơ chế chính thức được phê duyệt, tạo lập, kiểm tra, ký số, cập nhật và đối soát dữ liệu từ hệ thống nguồn thuộc bước 9.1, rà soát văn bản còn hiệu lực khi ký hợp đồng |
| Phân loại và quản trị dữ liệu dân số | Luật Dữ liệu 60/2024/QH15, Nghị định 165/2025/NĐ-CP và Quyết định 20/2025/QĐ-TTg về danh mục dữ liệu quan trọng, dữ liệu cốt lõi | Dữ liệu sức khỏe quy mô lớn bị xử lý, chia sẻ hoặc chuyển xuyên biên giới mà chưa phân loại, chưa đánh giá tác động, lộ dữ liệu nhạy cảm của quần thể | Phân loại dữ liệu cốt lõi, dữ liệu quan trọng và dữ liệu khác theo danh mục, ngưỡng còn hiệu lực, quản trị dữ liệu thứ cấp và nghiên cứu thuộc bước 9.6 |
| Y tế dự phòng, sàng lọc và tiêm chủng | Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12, Nghị định 104/2016/NĐ-CP về tiêm chủng và Luật Khám bệnh, chữa bệnh 15/2023/QH15 về khám sức khỏe, phạm vi chuyên môn | Sàng lọc, tiêm chủng sai đối tượng hoặc sai lịch, kết quả bất thường không được chuyển khám, nhắc hẹn làm phiền hoặc lộ tình trạng sức khỏe | Chương trình dự phòng có chủ sở hữu chuyên môn, tiêu chí quần thể, đường chuyển khám và đồng ý nhắc hẹn thuộc bước 9.2 |
| Nghiên cứu và dữ liệu thứ cấp | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, Nghị định 356/2025/NĐ-CP, Luật Dữ liệu 60/2024/QH15 và quy định đạo đức nghiên cứu y sinh còn hiệu lực tại thời điểm triển khai | Dùng dữ liệu người bệnh cho nghiên cứu ngoài mục đích, tái định danh dữ liệu ẩn danh, kết quả nghiên cứu ghi ngược vào hồ sơ khi chưa được bác sĩ xác nhận | Thỏa thuận chia sẻ ghi rõ mục đích, thời hạn, ẩn danh, cấm tái định danh, phê duyệt đạo đức và thu hồi dữ liệu thuộc bước 9.6 |
| Khám chữa bệnh từ xa và bệnh viện ảo | Luật Khám bệnh, chữa bệnh 15/2023/QH15 Điều 53, Nghị định 96/2023/NĐ-CP Điều 87 và Thông tư 30/2023/TT-BYT về danh mục bệnh, bệnh lý được khám bệnh, chữa bệnh từ xa | Khám từ xa ngoài danh mục được phép, cơ sở chưa đủ điều kiện tổ chức, kê thuốc kiểm soát đặc biệt qua trực tuyến trái điều kiện kê đơn, khai lượt khám từ xa được bảo hiểm y tế chi trả khi cơ chế thanh toán chưa cho phép | Chỉ khám từ xa trong danh mục và đúng phạm vi chuyên môn, xác thực định danh, ký số kết luận và đơn thuốc điện tử, chuyển khám trực tiếp khi có dấu hiệu cảnh báo thuộc bước 10.3, rà soát văn bản còn hiệu lực khi ký hợp đồng |
| Thiết bị y tế kết nối và phần mềm theo dõi tại nhà | Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế, được sửa đổi bởi Nghị định 07/2023/NĐ-CP, về phân loại mức độ rủi ro, công bố tiêu chuẩn áp dụng và đăng ký lưu hành | Nối thiết bị đo tại nhà chưa rõ phân loại, số lưu hành vào hồ sơ, dùng thiết bị ngoài mục đích sử dụng đã lưu hành, số đo lỗi bị ghi thành kết quả lâm sàng | Chỉ nối thiết bị đã rõ phân loại, lưu hành và mục đích sử dụng, đánh dấu số đo lỗi, trùng và mất kết nối, ngưỡng cảnh báo được hội đồng chuyên môn phê duyệt thuộc bước 10.2 |
| Chăm sóc tại nhà, chuyển tuyến và cấp cứu ngoài cơ sở | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về phạm vi chuyên môn, quyền của người bệnh, quản lý chất lượng và Thông tư 13/2025/TT-BYT về hồ sơ bệnh án điện tử, phiếu chuyển cơ sở | Chăm sóc tại nhà vượt phạm vi chuyên môn, thuốc kiểm soát đặc biệt tại nhà sai điều kiện bảo quản, chuyển tuyến chậm hoặc mất quyền lợi bảo hiểm y tế vì lỗi điều phối, đẩy trách nhiệm sự cố cho gia đình | Kế hoạch chăm sóc có chủ sở hữu, phiếu chuyển cơ sở ký số và cơ sở tiếp nhận xác nhận, sự cố ngoài cơ sở thuộc quản lý chất lượng của cơ sở tổ chức chăm sóc thuộc các bước 10.1, 10.4, 10.5 và 10.6 |

| Vận hành thông minh, nhân lực và an toàn lao động | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về phạm vi chuyên môn, giấy phép hành nghề và quản lý chất lượng; Luật An toàn, vệ sinh lao động 84/2015/QH13 về thời giờ làm việc, nghỉ ngơi và bảo hộ lao động | Xếp ca người hết hiệu lực giấy phép hoặc ngoài phạm vi chuyên môn, ép ca vượt giới hạn lao động, màn hình điều hành lộ danh tính người bệnh, ưu tiên chỉ số luồng hơn cấp cứu | Đối chiếu giấy phép trước khi xếp ca, ngưỡng cảnh báo và leo thang thiếu hụt nhân lực, dữ liệu điều hành tối thiểu theo vai trò thuộc các bước 11.1 và 11.2 |
| Chuỗi cung ứng dược, vật tư và thiết bị | Luật Dược 105/2016/QH13 về nguồn gốc, bảo quản, hạn dùng của thuốc; Nghị định 98/2021/NĐ-CP, được sửa đổi bởi Nghị định 07/2023/NĐ-CP, về phân loại, lưu hành, kiểm định và bảo trì thiết bị y tế; Luật Đấu thầu 22/2023/QH15 về mua sắm của cơ sở công lập | Thuốc hết hạn, sai điều kiện bảo quản vẫn cấp phát, thiết bị hết hạn kiểm định vẫn dùng lâm sàng, cảnh báo tồn kho bị dùng để lách thủ tục mua sắm | Truy vết lô, hạn dùng, kiểm kê đối chiếu, chặn thiết bị hết hạn kiểm định và mua sắm đúng trình tự thuộc bước 11.3 |
| Năng lượng, môi trường, chất thải y tế và phòng cháy | Luật Bảo vệ môi trường 72/2020/QH14, Nghị định 08/2022/NĐ-CP, Thông tư 20/2021/TT-BYT về quản lý chất thải y tế, Luật Sử dụng năng lượng tiết kiệm và hiệu quả 50/2010/QH12, Luật Phòng cháy và chữa cháy 27/2001/QH10 được sửa đổi bởi Luật 40/2013/QH13 | Chất thải nguy hại lẫn chất thải thông thường, bàn giao chất thải không truy vết, tuyên bố bệnh viện xanh khi chưa đo đủ kỳ, hệ thống khí y tế và kho hóa chất không đạt điều kiện phòng cháy, chữa cháy | Phân loại, thu gom, lưu giữ và bàn giao chất thải truy vết từng đợt, đo năng lượng theo kỳ và chỉ công bố mục tiêu bền vững khi đã đo thật thuộc bước 11.4 |
| Thảm họa, dịch bệnh và liên tục vận hành | Luật Phòng, chống bệnh truyền nhiễm 03/2007/QH12, quy định phòng, chống thiên tai và tình trạng khẩn cấp còn hiệu lực, Luật An toàn thông tin mạng 86/2015/QH13 và Luật An ninh mạng 24/2018/QH14 | Công bố thông tin dịch bệnh ngoài thẩm quyền, sao lưu chưa diễn tập khôi phục đã tuyên bố sẵn sàng, hồ sơ nhập bù sau vận hành thủ công tạo trùng hoặc sai lệch hồ sơ gốc | Phương án ứng phó đúng thẩm quyền, diễn tập khôi phục và vận hành thủ công, nhập bù đối chiếu không tạo trùng thuộc bước 11.5 |

| Quản trị chất lượng và bộ tiêu chí chất lượng bệnh viện | Thông tư 19/2013/TT-BYT về quản lý chất lượng dịch vụ khám, chữa bệnh tại bệnh viện; Quyết định 6858/QĐ-BYT ban hành Bộ tiêu chí chất lượng bệnh viện Việt Nam gồm 83 tiêu chí; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quản lý chất lượng và tiêu chuẩn chất lượng cơ bản theo văn bản còn hiệu lực | Tự chấm điểm chất lượng không minh chứng, tự đánh giá bị công bố thành chứng nhận kiểm định, điểm chất lượng đẹp che tồn đọng an toàn người bệnh | Tự đánh giá có minh chứng truy vết và kiểm tra chéo, kế hoạch cải tiến có chủ sở hữu thuộc bước 12.1, chỉ tổ chức có thẩm quyền mới kết luận kiểm định thuộc bước 12.6 |
| Sự cố y khoa và an toàn người bệnh | Thông tư 43/2018/TT-BYT hướng dẫn phòng ngừa sự cố y khoa trong các cơ sở khám bệnh, chữa bệnh về báo cáo tự nguyện, báo cáo bắt buộc, phân tích, phản hồi và khắc phục | Sự cố nghiêm trọng báo cáo quá hạn hoặc giấu sự cố, người báo cáo bị đổ lỗi nên không báo cáo, khuyến cáo phòng ngừa không kiểm tra lại nên sự cố tái diễn | Báo cáo đúng danh mục và hạn, phân tích nguyên nhân gốc, khuyến cáo có chủ sở hữu và kiểm tra lại, văn hóa báo cáo không đổ lỗi thuộc bước 12.2 |
| An toàn thuốc, kiểm soát nhiễm khuẩn và an toàn phẫu thuật | Luật Dược 105/2016/QH13 và quy định dược cảnh giác còn hiệu lực; Thông tư 16/2018/TT-BYT về kiểm soát nhiễm khuẩn; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về phạm vi chuyên môn và đồng ý của người bệnh | Phản ứng có hại của thuốc không báo cáo, thuốc kiểm soát đặc biệt lệch sổ, nhiễm khuẩn liên quan chăm sóc y tế không giám sát, phẫu thuật ngoài phạm vi chuyên môn hoặc thiếu đồng ý | Báo cáo phản ứng có hại, đối chiếu sổ thuốc kiểm soát đặc biệt, đo tuân thủ vệ sinh tay và bảng kiểm an toàn phẫu thuật trên dữ liệu thật thuộc bước 12.3 |
| Trải nghiệm, khiếu nại và công khai chỉ số chất lượng | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quyền của người bệnh và giải quyết khiếu nại; Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15 theo phạm vi áp dụng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP | Khiếu nại quá hạn không trả lời, khảo sát hài lòng chọn mẫu lệch bị công bố thành mức hài lòng toàn cơ sở, chỉ số công khai lộ danh tính người bệnh hoặc nhân viên | Tiếp nhận, xử lý và trả lời khiếu nại đúng hạn, khảo sát công bố cỡ mẫu và cách chọn mẫu, chỉ số công khai kèm định nghĩa và ẩn danh thuộc các bước 12.5 và 12.6 |
| Giấy phép hành nghề và cập nhật kiến thức y khoa liên tục | Luật Khám bệnh, chữa bệnh 15/2023/QH15; Nghị định 96/2023/NĐ-CP; Thông tư 32/2023/TT-BYT về cập nhật kiến thức y khoa liên tục tối thiểu 120 giờ tín chỉ trong 05 năm liên tục | Hành nghề ngoài phạm vi hoặc giấy phép hết hạn vẫn xếp ca, ký hồ sơ, giờ cập nhật ghi không chứng nhận bị dùng để gia hạn giấy phép | Quản trị giấy phép, phạm vi hành nghề, cảnh báo gia hạn và đối chiếu giờ cập nhật với chứng nhận thuộc bước 13.1 |
| Chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ thuật | Quyết định 3919/QĐ-BYT ngày 14/12/2026 về phân công chỉ đạo chuyên môn kỹ thuật trong khám bệnh, chữa bệnh; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về danh mục kỹ thuật và phạm vi chuyên môn | Chuyển giao kỹ thuật khi cơ sở nhận chưa đủ nhân lực, trang thiết bị hoặc ngoài phạm vi chuyên môn được phép, hội chẩn không rõ người chịu trách nhiệm điều trị | Khảo sát năng lực, đào tạo, nghiệm thu và theo dõi duy trì kỹ thuật, hội chẩn truy vết tới hồ sơ thuộc bước 13.3 |
| Nghiên cứu khoa học, đạo đức nghiên cứu và thử nghiệm lâm sàng | Thông tư 43/2024/TT-BYT về hội đồng đạo đức trong nghiên cứu y sinh học; Luật Dược 105/2016/QH13; Thông tư 29/2018/TT-BYT về thử thuốc trên lâm sàng; Thông tư 04/2020/TT-BYT về thực hành tốt thử thuốc trên lâm sàng; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP | Nghiên cứu chưa chấp thuận đạo đức đã truy xuất dữ liệu người bệnh, người tham gia chưa đồng ý tự nguyện, biến cố bất lợi báo cáo chậm, dữ liệu nghiên cứu lộ danh tính | Chấp thuận đạo đức trước truy xuất dữ liệu, đồng ý tự nguyện, báo cáo an toàn đúng hạn và ẩn danh dữ liệu nghiên cứu thuộc bước 13.4 |
| Tri thức, công bố khoa học và sở hữu trí tuệ | Luật Sở hữu trí tuệ và quy định khoa học, công nghệ, bản quyền còn hiệu lực; Luật Đấu thầu 22/2023/QH15; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP | Sao chép tài liệu ngoài quyền được cấp, công bố số liệu chưa đối chiếu nguồn, tranh chấp tác giả, khai công bố và sáng kiến chưa đo thành năng lực đã chứng minh | Quản trị phiên bản và quyền sử dụng tri thức, đối chiếu công bố với dữ liệu nguồn, đo sáng kiến trước và sau thuộc các bước 13.5 và 13.6 |
| Giá dịch vụ và tự chủ tài chính | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về nguồn tài chính và tự chủ tài chính; Nghị định 60/2021/NĐ-CP về cơ chế tự chủ tài chính của đơn vị sự nghiệp công lập trong lĩnh vực y tế - dân số; pháp luật về giá còn hiệu lực | Thu giá không rõ căn cứ hoặc sai giá Nhà nước định giá, đổi giá sửa ngược chứng từ cũ, chi vượt quy chế chi tiêu nội bộ, khai mức tự chủ chưa đối chiếu thành thành tích | Quản trị giá có căn cứ và hiệu lực theo thời gian, dự toán đối chiếu thực hiện, quy chế chi tiêu nội bộ thuộc bước 14.1 |
| Viện phí, hóa đơn điện tử và công nợ người bệnh | Luật Khám bệnh, chữa bệnh 15/2023/QH15; pháp luật về hóa đơn điện tử, thanh toán không dùng tiền mặt và quản lý thuế còn hiệu lực; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP | Thu sai giá đã công khai, hóa đơn phát hành sai thời điểm, hoàn tiền không chứng từ gốc, miễn giảm không phê duyệt, công nợ người bệnh bị xóa lặng lẽ | Đối soát cuối ngày từng kênh thu, hoàn tiền đúng chứng từ, miễn giảm có quyết định và công nợ có trạng thái thuộc bước 14.2 |
| Giám định và thanh toán bảo hiểm y tế | Quyết định 130/QĐ-BYT ngày 18/01/2023 về chuẩn và định dạng dữ liệu đầu ra XML phục vụ quản lý, giám định, thanh toán chi phí khám bệnh, chữa bệnh và văn bản sửa đổi, bổ sung còn hiệu lực; Luật Bảo hiểm y tế và quy định giám định, thanh toán còn hiệu lực | Gửi dữ liệu sai chuẩn hoặc quá hạn, đề nghị thanh toán chi phí ngoài phạm vi hưởng hoặc không có hồ sơ chứng minh, xuất toán bị ghi thành đã thu | Dữ liệu XML đúng chuẩn, ký số tổ chức, xuất toán xử lý tới từng dòng và quyết toán quỹ đối chiếu thuộc bước 14.3 |
| Mua sắm, đấu thầu thuốc, vật tư, thiết bị | Luật Đấu thầu 22/2023/QH15 về mua sắm tập trung, đàm phán giá và lựa chọn nhà thầu cung cấp thuốc, hóa chất, vật tư xét nghiệm, thiết bị y tế; Nghị định 24/2024/NĐ-CP; Luật Dược 105/2016/QH13; Nghị định 98/2021/NĐ-CP về quản lý thiết bị y tế | Mua ngoài kênh tập trung không căn cứ, chia nhỏ gói thầu lách trình tự, thanh toán trước nghiệm thu hoặc vượt giá hợp đồng, thuốc, thiết bị không rõ nguồn gốc và số lưu hành | Chuỗi kế hoạch, đấu thầu, hợp đồng, nghiệm thu, nhập kho, thanh toán truy vết và công nợ nhà cung cấp đối chiếu thuộc bước 14.4 |
| Kế toán, thuế, tài sản và kiểm toán nội bộ | Luật Kế toán 88/2015/QH13; pháp luật về hóa đơn điện tử, quản lý thuế, quản lý, sử dụng tài sản công và kiểm toán còn hiệu lực theo loại hình cơ sở | Bút toán không chứng từ gốc, sửa kỳ đã khóa lặng lẽ, hóa đơn lệch báo cáo viện phí, tài sản mất kiểm kê, kiến nghị kiểm toán không khắc phục | Khóa sổ có biên bản đối chiếu, điều chỉnh có phê duyệt, kiểm kê tài sản và theo dõi kiến nghị kiểm toán nội bộ thuộc bước 14.5 |
| Chi phí theo ca bệnh và công khai tài chính | Luật Khám bệnh, chữa bệnh 15/2023/QH15 và Nghị định 60/2021/NĐ-CP về tự chủ tài chính và phân phối kết quả tài chính; pháp luật về công khai ngân sách, tài chính và phòng, chống tham nhũng còn hiệu lực; Luật Đấu thầu 22/2023/QH15 | Chỉ số chi phí không rõ định nghĩa và mẫu số bị dùng ra quyết định, dự báo không ghi giả định, công khai tài chính sai phạm vi, khai hiệu quả tài chính chưa đo thành năng lực đã chứng minh | Chỉ số kèm định nghĩa, kỳ đo, mẫu số, phương pháp phân bổ và giả định dự báo, công khai đúng quy định thuộc bước 14.6 |
| Tổ chức, vị trí việc làm và định biên | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về tổ chức cơ sở, phạm vi chuyên môn và giấy phép hoạt động; Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14 về vị trí việc làm và số lượng người làm việc | Lập khoa, phòng ngoài giấy phép hoạt động, định biên không căn cứ phê duyệt, đổi cơ cấu sửa ngược hồ sơ nhân sự và phân công đã phát sinh | Cơ cấu, định biên, vị trí việc làm có quyết định phê duyệt và hiệu lực theo thời gian thuộc bước 15.1 |
| Tuyển dụng, bổ nhiệm, luân chuyển viên chức và người lao động | Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14; Nghị định 115/2020/NĐ-CP về tuyển dụng, sử dụng và quản lý viên chức; Bộ luật Lao động 45/2019/QH14 về hợp đồng lao động; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về giấy phép hành nghề | Tuyển dụng, bổ nhiệm sai chỉ tiêu, tiêu chuẩn, trình tự, thẩm quyền, người chưa đủ giấy phép hành nghề vẫn xếp hành nghề độc lập, hồ sơ nhân sự lộ ngoài vai trò | Chỉ tiêu, tiêu chuẩn, trình tự và quyết định truy vết từng người, đối chiếu giấy phép trước phân công thuộc bước 15.2 |
| Lịch trực, thời giờ làm việc và nghỉ ngơi | Bộ luật Lao động 45/2019/QH14 về thời giờ làm việc, làm thêm giờ, nghỉ ngơi, nghỉ hằng năm, làm việc ban đêm; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về phạm vi chuyên môn; Luật An toàn, vệ sinh lao động 84/2015/QH13 | Xếp ca ngoài phạm vi chuyên môn hoặc giấy phép hết hiệu lực, ép làm thêm giờ vượt giới hạn, chấm công lệch lịch trực làm sai lương và chế độ trực | Chặn xếp ca độc lập khi giấy phép hết hiệu lực, cảnh báo làm thêm giờ vượt giới hạn, đối chiếu chấm công với lịch trực thuộc bước 15.3 |
| Tiền lương, phụ cấp đặc thù và bảo hiểm xã hội | Bộ luật Lao động 45/2019/QH14 về tiền lương; Luật Viên chức 58/2010/QH12 được sửa đổi, bổ sung bởi Luật 52/2019/QH14; quy định phụ cấp đặc thù ngành y tế còn hiệu lực; Luật Bảo hiểm xã hội 41/2024/QH15 có hiệu lực từ ngày 01/7/2025 | Chi lương, phụ cấp sai đối tượng, thu nhập tăng thêm vượt quy chế chi tiêu nội bộ, trốn đóng, chậm đóng bảo hiểm xã hội bị ghi thành đã đóng đủ | Bảng lương truy vết hệ số, chấm công, quyết định và nguồn chi, đối chiếu đóng bảo hiểm xã hội với cơ quan bảo hiểm xã hội thuộc bước 15.4 |
| Đánh giá, thi đua khen thưởng và kỷ luật | Nghị định 90/2020/NĐ-CP về đánh giá, xếp loại chất lượng cán bộ, công chức, viên chức; quy định xử lý kỷ luật viên chức, người lao động còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về đạo đức nghề nghiệp | Xếp loại không tiêu chí, khen thưởng không thành tích đối chiếu, kỷ luật sai trình tự, thẩm quyền, kết quả đánh giá, kỷ luật công khai ngoài phạm vi làm tổn hại cá nhân | Tiêu chí gắn vị trí việc làm, thành tích đối chiếu số liệu nguồn, kỷ luật đúng trình tự và quyền giải trình thuộc bước 15.5 |
| An toàn lao động, công đoàn và bàn giao khi rời cơ sở | Luật An toàn, vệ sinh lao động 84/2015/QH13; Bộ luật Lao động 45/2019/QH14 về đối thoại, thương lượng tập thể, tranh chấp lao động, chấm dứt hợp đồng; Luật Công đoàn 50/2024/QH15; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15; Luật Đấu thầu 22/2023/QH15 | Tai nạn lao động, bệnh nghề nghiệp không huấn luyện, khám sức khỏe, bảo hộ, cản trở công đoàn hợp pháp, người rời cơ sở còn quyền truy cập hồ sơ người bệnh, khai văn hóa an toàn chưa đo thành năng lực đã chứng minh | Huấn luyện, khám sức khỏe, bảo hộ truy vết từng người, tranh chấp có trạng thái xử lý, bàn giao và thu hồi quyền đúng thời điểm hiệu lực thuộc bước 15.6 |

| Kiến trúc, cấp độ an toàn thông tin và thay đổi công nghệ | Luật An toàn thông tin mạng 86/2015/QH13 và quy định xác định cấp độ an toàn thông tin còn hiệu lực; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về hồ sơ bệnh án; Luật Đấu thầu 22/2023/QH15 | Hệ thống xử lý dữ liệu sức khỏe ngoài danh mục, tự khai cấp độ an toàn thông tin không hồ sơ, thay đổi trọng yếu không phê duyệt và quay lui làm mất truy vết hồ sơ đã ký | Danh mục ứng dụng có chủ sở hữu, phân loại cấp độ có hồ sơ, thay đổi có phê duyệt, quay lui và hiệu lực theo thời gian thuộc bước 16.1 |
| Danh tính, truy cập, đặc quyền và nhật ký kiểm toán | Luật An toàn thông tin mạng 86/2015/QH13; Luật An ninh mạng 24/2018/QH14; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP; Luật Giao dịch điện tử 20/2023/QH15 | Tài khoản dùng chung, đặc quyền không chủ sở hữu, người rời cơ sở còn quyền, nhật ký kiểm toán sửa hoặc xóa lặng lẽ, chữ ký điện tử không kiểm tra được người ký và tính toàn vẹn | Tài khoản truy vết một người thật, rà soát quyền theo kỳ, chặn và ghi nhật ký hành động ngoài quyền thuộc bước 16.2 |
| Bảo vệ dữ liệu cá nhân và dữ liệu sức khỏe | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về hồ sơ bệnh án và bảo mật thông tin người bệnh; Luật An toàn thông tin mạng 86/2015/QH13 | Xử lý dữ liệu ngoài mục đích và căn cứ, chia sẻ dữ liệu sức khỏe không thỏa thuận, yêu cầu của chủ thể dữ liệu không xử lý, báo cáo nhóm nhỏ lộ danh tính | Mục đích, căn cứ, thời hạn lưu trữ từng nhóm dữ liệu, quyền của chủ thể dữ liệu có trạng thái và hạn trả lời thuộc bước 16.3 |
| Sao lưu, phục hồi và ứng phó sự cố an toàn thông tin | Luật An toàn thông tin mạng 86/2015/QH13; Luật An ninh mạng 24/2018/QH14; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP; Luật Khám bệnh, chữa bệnh 15/2023/QH15 | Bản sao lưu chưa diễn tập phục hồi, sự cố rò rỉ dữ liệu thông báo chậm hoặc ghi đã khắc phục khi chưa rõ nguyên nhân, gián đoạn làm mất hồ sơ bệnh án đã ký | Diễn tập phục hồi đo thời gian và dữ liệu mất tối đa, sự cố có chỉ huy ứng phó, nhật ký quyết định và bài học sau sự cố thuộc bước 16.4 |
| Tích hợp, giao diện lập trình ứng dụng và nhà cung cấp công nghệ | Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP về chia sẻ, chuyển dữ liệu cá nhân; Luật An toàn thông tin mạng 86/2015/QH13; Luật An ninh mạng 24/2018/QH14; Luật Đấu thầu 22/2023/QH15 | Đối tác chưa thỏa thuận vẫn nhận dữ liệu sức khỏe thật, khóa truy cập không thu hồi được, nhà cung cấp giữ dữ liệu sau khi hết mục đích, khai tích hợp chưa nghiệm thu thành năng lực đã chứng minh | Thỏa thuận xử lý dữ liệu, khóa có chủ sở hữu và diễn tập thu hồi, lỗi liên thông tra cứu tới từng bản ghi thuộc bước 16.5 |
| Đo lường, kiểm toán công nghệ và văn hóa an toàn thông tin | Luật An toàn thông tin mạng 86/2015/QH13; Luật An ninh mạng 24/2018/QH14; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP; Luật Đấu thầu 22/2023/QH15 | Chỉ số không rõ định nghĩa và mẫu số, kiến nghị kiểm toán quá hạn ghi đã đóng, một kỳ không sự cố bị khai thành văn hóa an toàn thông tin và cấp độ an toàn thông tin đã chứng minh | Chỉ số kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải, kiến nghị kiểm toán có chủ sở hữu và hạn khắc phục thuộc bước 16.6 |
| Quản trị rủi ro và khẩu vị rủi ro bệnh viện | Luật Khám bệnh, chữa bệnh 15/2023/QH15 về quản lý chất lượng; Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ và quản trị rủi ro; Luật Đấu thầu 22/2023/QH15 | Rủi ro an toàn người bệnh bị chấp nhận vì lý do tài chính, sổ rủi ro tự đánh giá thay bảo đảm độc lập, khai quản trị rủi ro chưa vận hành thành năng lực đã chứng minh | Sổ rủi ro có chủ sở hữu, ngưỡng chấp nhận và quyết định xử lý rủi ro vượt ngưỡng thuộc bước 17.1 |
| Tuân thủ, thanh tra và khắc phục kiến nghị | Luật Thanh tra 11/2022/QH15 về thanh tra và xử lý sau thanh tra; Luật Khám bệnh, chữa bệnh 15/2023/QH15 và văn bản chuyên ngành còn hiệu lực; Luật Đấu thầu 22/2023/QH15 | Cản trở thanh tra, sửa hồ sơ để đối phó thanh tra, kiến nghị quá hạn ghi đã khắc phục, áp dụng văn bản hết hiệu lực | Danh mục nghĩa vụ có văn bản căn cứ còn hiệu lực, kiến nghị có trạng thái, hạn và bằng chứng kiểm tra lại thuộc bước 17.2 |
| Kiểm toán nội bộ, kiểm soát nội bộ và phòng, chống tham nhũng | Nghị định 05/2019/NĐ-CP về kiểm toán nội bộ; Luật Phòng, chống tham nhũng 36/2018/QH14; Luật Thực hành tiết kiệm, chống lãng phí 44/2013/QH13; Luật Đấu thầu 22/2023/QH15 | Kiểm toán nội bộ kiêm nhiệm đơn vị được kiểm toán, một người vừa tạo vừa phê duyệt giao dịch trọng yếu, xung đột lợi ích không khai báo, khai không tham nhũng chưa kiểm chứng | Tách nhiệm vụ, kiểm soát bù trừ, kiểm toán độc lập theo rủi ro và khai báo xung đột lợi ích thuộc bước 17.3 |
| Đạo đức nghề nghiệp, khiếu nại, tố cáo và bảo vệ người tố cáo | Luật Khiếu nại 02/2011/QH13; Luật Tố cáo 25/2018/QH14; Luật Khám bệnh, chữa bệnh 15/2023/QH15 về đạo đức nghề nghiệp; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP | Lộ danh tính người tố cáo, trả thù người tố cáo, giải quyết khiếu nại, tố cáo quá hạn hoặc sai thẩm quyền, người bị tố cáo tự giải quyết hồ sơ của mình | Mã tiếp nhận, thẩm quyền, hạn trả lời, phân quyền hồ sơ và bảo vệ người tố cáo thuộc bước 17.4 |
| Minh bạch, công khai và trách nhiệm giải trình | Luật Tiếp cận thông tin 104/2016/QH13; Luật Phòng, chống tham nhũng 36/2018/QH14 về công khai, minh bạch; Luật Khám bệnh, chữa bệnh 15/2023/QH15; Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 | Số liệu công khai lệch báo cáo nguồn, sửa lặng lẽ không đính chính, công khai lộ dữ liệu người bệnh, phát ngôn suy đoán thành sự thật khi khủng hoảng | Nội dung công khai có căn cứ, kỳ, phê duyệt, đính chính và người phát ngôn được phân công thuộc bước 17.5 |
| Đo lường rủi ro, tuân thủ và văn hóa tuân thủ | Nghị định 05/2019/NĐ-CP; Luật Thanh tra 11/2022/QH15; Luật Phòng, chống tham nhũng 36/2018/QH14; Luật Tố cáo 25/2018/QH14; Luật Đấu thầu 22/2023/QH15 | Chỉ số không rõ định nghĩa và mẫu số, một kỳ không phát hiện vi phạm bị khai thành không gian lận và văn hóa tuân thủ đã chứng minh, kiến nghị quá hạn ghi đã đóng | Chỉ số kèm định nghĩa, kỳ đo, mẫu số và giới hạn diễn giải, bảo đảm độc lập và kiến nghị có hạn khắc phục thuộc bước 17.6 |
| Chiến lược, quy hoạch và danh mục đầu tư bệnh viện | Luật Đầu tư công 58/2024/QH15; Luật Khám bệnh, chữa bệnh 15/2023/QH15; Luật Đấu thầu 22/2023/QH15 | Đầu tư ngoài quy hoạch, danh mục đã phê duyệt, nhu cầu đầu tư không có số liệu hiện trạng, khai năng lực thiết bị chưa nghiệm thu thành năng lực đã chứng minh | Danh mục đầu tư có nhu cầu, hiện trạng, chi phí vòng đời, nguồn vốn và quyết định chủ trương thuộc bước 18.1 |
| Dự án xây dựng, cải tạo cơ sở vật chất | Luật Xây dựng 50/2014/QH13 cùng văn bản sửa đổi, bổ sung còn hiệu lực; Luật Đầu tư công 58/2024/QH15; Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 55/2024/QH15 | Hạng mục chưa nghiệm thu ghi đã hoàn thành, phát sinh không phê duyệt vẫn giải ngân, công trình chưa đủ điều kiện an toàn vẫn đưa vào sử dụng | Hồ sơ chủ trương, thiết kế, dự toán, nghiệm thu, hoàn công, quyết toán và điều kiện an toàn thuộc bước 18.2 |
| Trang thiết bị y tế và đo lường | Nghị định 98/2021/NĐ-CP cùng văn bản sửa đổi, bổ sung còn hiệu lực; Luật Đo lường 04/2011/QH12; Luật Đấu thầu 22/2023/QH15 | Thiết bị chưa đủ điều kiện lưu hành vẫn sử dụng, hết hạn kiểm định, hiệu chuẩn vẫn ghi sẵn sàng, cảnh báo thu hồi chưa xử lý, khai cấu hình, xuất xứ vượt bằng chứng | Hồ sơ lưu hành, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì, sự cố, thu hồi và thanh lý thuộc bước 18.3 |
| Hạ tầng kỹ thuật, an toàn cháy và môi trường | Luật Phòng cháy, chữa cháy và cứu nạn, cứu hộ 55/2024/QH15; Luật Bảo vệ môi trường 72/2020/QH14; Luật Khám bệnh, chữa bệnh 15/2023/QH15 | Hệ thống quá hạn kiểm tra, đo kiểm ghi đạt, sự cố điện, nước, khí y tế, cháy, nước thải không ghi nhật ký, khai cơ sở đủ điều kiện khi hạ tầng không bảo đảm an toàn | Sơ đồ hạ tầng, lịch kiểm tra, đo kiểm, giấy phép môi trường, phương án khẩn cấp và diễn tập thuộc bước 18.4 |
| Tài sản công, đất đai, liên doanh, liên kết và xã hội hóa | Luật Quản lý, sử dụng tài sản công 15/2017/QH14; Luật Đất đai 31/2024/QH15; Luật Đầu tư theo phương thức đối tác công tư 64/2020/QH14 theo phạm vi áp dụng; Luật Phòng, chống tham nhũng 36/2018/QH14 | Tài sản, đất đai dùng sai mục đích hoặc ngoài phê duyệt, hợp đồng hết hạn vẫn thu, chi, phân chia thu, chi lệch hợp đồng, xung đột lợi ích không khai báo | Sổ tài sản, hồ sơ đất đai, quyết định phê duyệt, hợp đồng, đối soát thu, chi và bàn giao khi hết hạn thuộc bước 18.5 |
| Hiệu quả đầu tư và vòng đời tài sản | Luật Đầu tư công 58/2024/QH15; Luật Quản lý, sử dụng tài sản công 15/2017/QH14; Nghị định 05/2019/NĐ-CP; Luật Đấu thầu 22/2023/QH15 | Chỉ số không rõ định nghĩa và mẫu số, mua thêm thiết bị công suất thấp không giải trình, khai thu hồi vốn, chuẩn cơ sở vật chất chưa đo thành năng lực đã chứng minh | Chỉ số kèm định nghĩa, kỳ đo, mẫu số, đánh giá sau đầu tư, kiểm kê và bảo đảm độc lập thuộc bước 18.6 |

## 8. Mô hình kinh doanh gợi ý và điều kiện tiên quyết

Phần này chỉ nêu cấu trúc thương mại định tính, không nêu giá, không nêu quy
mô thị trường và không dự báo doanh thu.

1. **Bán theo dự án triển khai tại cơ sở:** phí bản quyền hoặc phí sử dụng,
   phí triển khai và đào tạo, phí bảo trì và hỗ trợ hằng năm. Phù hợp bệnh
   viện muốn dữ liệu nằm trong hạ tầng của mình.
2. **Thuê bao kèm vận hành:** nhà cung cấp vận hành hạ tầng và sao lưu, bệnh
   viện trả phí định kỳ. Chỉ áp dụng khi thỏa thuận xử lý dữ liệu cá nhân,
   vị trí lưu trữ và quyền truy cập được ký rõ theo mục 7.
3. **Thí điểm có giới hạn:** một khoa hoặc một luồng nghiệp vụ, tiêu chí UAT
   ký trước, điều kiện mở rộng và điều kiện dừng ghi trong hợp đồng. Không
   thí điểm miệng trên dữ liệu thật.
4. **Điều kiện tiên quyết trước khi chào hàng:** pháp nhân ký hợp đồng, hồ sơ
   bản quyền phần mềm, đội hỗ trợ có cam kết mức dịch vụ, mẫu hợp đồng có
   điều khoản dữ liệu, bảo mật, sao lưu, nghiệm thu và chấm dứt kèm bàn giao
   dữ liệu cho bệnh viện.
5. **Điều cấm khi chào hàng:** không khai thị phần hay khách hàng không có
   thật, không trình diễn dữ liệu giả như dữ liệu thật, không hứa tính năng
   P1/P2 trong phạm vi hợp đồng P0, không cam kết ngày vận hành khi bệnh viện
   chưa cung cấp dữ liệu, chứng thư số và nhân sự UAT.
6. **Ba gói theo giai đoạn ở bước 4.2:** gói thí điểm gồm toàn bộ P0, gói mở
   rộng gồm P1 sau khi giai đoạn 1 thoát thật, gói trưởng thành gồm P2 sau
   khi giai đoạn 2 thoát thật; cấu trúc chi phí tách bạch từng phần và tài
   liệu này không nêu giá bán cụ thể vì chưa có cơ sở chi phí kiểm chứng
   trong kho mã.

7. **Chuẩn hóa và tăng trưởng giai đoạn 5:** sau cơ sở đầu tiên, doanh thu
   bền vững đến từ hỗ trợ phiên bản, đào tạo chuyển giao, đối tác tích hợp
   và nhân bản chuỗi cơ sở bằng cấu hình chuẩn ở các bước 5.1 đến 5.6;
   không tăng trưởng bằng cách hứa chứng nhận chưa đạt, đối tác chưa ký hay
   tính năng P2 chưa nghiệm thu.

8. **Vận hành trưởng thành giai đoạn 6:** sau chuẩn hóa và tăng trưởng,
   doanh thu bền vững dài hạn đến từ cập nhật pháp lý và danh mục, cải tiến
   chất lượng đo được, gia hạn hợp đồng trung thực và nâng cấp nền tảng có
   thoái lui rõ ràng ở các bước 6.1 đến 6.6; không bền vững bằng cách khai
   tính năng thử nghiệm thành đã vận hành, khai tuân thủ văn bản chưa rà
   soát hay khóa nhà cung cấp bằng định dạng dữ liệu riêng không xuất được.

9. **Kế thừa và thế hệ tiếp theo giai đoạn 7:** sau vận hành trưởng thành,
   doanh thu bền vững đến từ gói phân khúc cơ sở nhỏ không cắt P0, di trú
   thế hệ sản phẩm tiếp theo tương thích ngược, chuyển giao đội ngũ kế thừa,
   mở rộng vùng có kiểm soát và quản trị rủi ro doanh nghiệp ở các bước 7.1
   đến 7.6; không kế thừa bằng cách hứa tuân thủ mốc hồ sơ bệnh án điện tử
   chưa nghiệm thu, khai thế hệ tiếp theo thành đã vận hành, hay kết thúc
   vòng đời mà không bàn giao lưu trữ truy xuất được.

10. **Hệ sinh thái mở giai đoạn 8:** sau kế thừa, doanh thu bền vững đến từ
    danh mục sản phẩm đa cổng sau khi người dùng đồng ý, đối tác tích hợp
    qua môi trường thử và rà soát bảo mật, liên thông chuẩn HL7 FHIR và
    DICOM, trí tuệ nhân tạo có quản trị và hợp tác quốc tế đúng pháp luật
    dữ liệu ở các bước 8.1 đến 8.6; không mở hệ sinh thái bằng cách mượn
    bằng chứng của cổng quản trị cho cổng khác, niêm yết ứng dụng đối tác
    chưa nghiệm thu, khai trí tuệ nhân tạo thành quyết định lâm sàng, hay
    chuyển dữ liệu người bệnh ra nước ngoài khi hồ sơ chưa hoàn thành.

11. **Sức khỏe dân số và chăm sóc theo giá trị giai đoạn 9:** sau hệ sinh
    thái, doanh thu bền vững đến từ chương trình quản lý bệnh mạn tính, sàng
    lọc, tiêm chủng và nhắc hẹn dự phòng, phân tầng nguy cơ có quản trị, đo
    chất lượng và kết quả điều trị, hợp đồng dựa trên kết quả khi cơ chế
    thanh toán cho phép và dịch vụ quản trị dữ liệu thứ cấp đúng pháp luật ở
    các bước 9.1 đến 9.6; không bán sức khỏe dân số bằng cách tuyên bố đã nối
    VNeID chưa nghiệm thu, hứa tiết kiệm hay mức thanh toán chưa đo, dùng
    điểm nguy cơ thay chẩn đoán, hay bán dữ liệu người bệnh cho nghiên cứu,
    đối tác ngoài mục đích đã thỏa thuận.

12. **Chăm sóc tại nhà và bệnh viện ảo giai đoạn 10:** sau sức khỏe dân số,
    doanh thu bền vững đến từ chương trình chăm sóc sau xuất viện, theo dõi
    chỉ số từ xa bằng thiết bị đạt chuẩn lưu hành, khám chữa bệnh từ xa trong
    danh mục được phép, phục hồi chức năng và chăm sóc giảm nhẹ tại nhà, điều
    phối chuyển tuyến và kiểm toán an toàn ngoài cơ sở ở các bước 10.1 đến
    10.6; không bán chăm sóc ngoài cơ sở bằng cách hứa giám sát cấp cứu khi
    chưa có đội trực nhận cảnh báo, khám mọi bệnh trên trực tuyến ngoài danh
    mục, nối thiết bị chưa rõ lưu hành, hay khai thanh toán bảo hiểm y tế cho
    chăm sóc tại nhà khi cơ chế thanh toán chưa cho phép.

13. **Vận hành bệnh viện thông minh và bền vững giai đoạn 11:** sau chăm sóc
    tại nhà và bệnh viện ảo, doanh thu bền vững đến từ trung tâm điều hành
    luồng người bệnh và giường bệnh, điều phối nhân lực và ca trực, chuỗi
    cung ứng dược, vật tư, thiết bị, quản trị năng lượng, môi trường và chất
    thải y tế, ứng phó thảm họa và liên tục vận hành, đo lường vận hành và
    kiểm toán niềm tin số ở các bước 11.1 đến 11.6; không bán vận hành thông
    minh bằng cách hứa hết tắc nghẽn, không đứt thuốc, bệnh viện xanh hay
    không gián đoạn khi chưa đo và chưa diễn tập trên vận hành thật, và không
    khai chỉ số vận hành chưa đo thành năng lực đã chứng minh.

14. **Chất lượng lâm sàng và an toàn người bệnh giai đoạn 12:** sau vận hành
    bệnh viện thông minh, doanh thu bền vững đến từ quản trị chất lượng và tự
    đánh giá theo bộ tiêu chí chất lượng bệnh viện, báo cáo sự cố y khoa và
    phân tích nguyên nhân gốc, an toàn thuốc, kiểm soát nhiễm khuẩn và an
    toàn phẫu thuật, đường lâm sàng và kiểm toán hồ sơ bệnh án, trải nghiệm
    người bệnh, khiếu nại và khảo sát hài lòng, kiểm định chất lượng và công
    khai chỉ số có kiểm chứng ở các bước 12.1 đến 12.6; không bán chất lượng
    bằng cách tự phong chứng nhận kiểm định, hứa không còn sự cố y khoa,
    không nhiễm khuẩn hay mọi người bệnh đều hài lòng khi chưa đo trên vận
    hành thật, và không khai điểm tự đánh giá hay chỉ số chưa đo thành năng
    lực đã chứng minh.

15. **Đào tạo, nghiên cứu và phát triển năng lực giai đoạn 13:** sau chất
    lượng lâm sàng và an toàn người bệnh, doanh thu bền vững đến từ quản trị
    giấy phép hành nghề và cập nhật kiến thức y khoa liên tục, đào tạo trong
    cơ sở và đánh giá năng lực, chỉ đạo chuyên môn kỹ thuật và chuyển giao kỹ
    thuật, nghiên cứu khoa học và hội đồng đạo đức, thư viện y học và quản
    trị tri thức lâm sàng, công bố khoa học, sở hữu trí tuệ và đo lường năng
    lực ở các bước 13.1 đến 13.6; không bán đào tạo bằng cách cấp chứng nhận
    khi chưa học, hứa đủ giờ cập nhật kiến thức, chuyển giao kỹ thuật thành
    công hay kết quả nghiên cứu khi chưa đo trên vận hành thật, và không khai
    sổ giờ đào tạo hay công bố chưa đối chiếu thành năng lực đã chứng minh.

16. **Tài chính bệnh viện và bền vững tài chính giai đoạn 14:** sau đào tạo,
    nghiên cứu và phát triển năng lực, doanh thu bền vững đến từ quản trị giá
    dịch vụ và tự chủ tài chính, chuỗi doanh thu viện phí và công nợ người
    bệnh, giám định bảo hiểm y tế và xử lý xuất toán, mua sắm đấu thầu và
    thanh toán nhà cung cấp, kế toán, hóa đơn điện tử và kiểm toán nội bộ,
    phân tích chi phí theo ca bệnh và công khai tài chính ở các bước 14.1 đến
    14.6; không bán tài chính bằng cách hứa giảm xuất toán, cân đối thu chi,
    đạt mức tự chủ hay tiết kiệm mua sắm khi chưa đo trên vận hành thật, và
    không khai báo cáo tài chính hay chỉ số chi phí chưa đối chiếu thành năng
    lực đã chứng minh.

17. **Quản trị tổ chức và nhân lực y tế giai đoạn 15:** sau tài chính bệnh
    viện, doanh thu bền vững đến từ cơ cấu tổ chức, định biên và vị trí việc
    làm, tuyển dụng, bổ nhiệm, luân chuyển và quy hoạch cán bộ, phân công
    chuyên môn, lịch trực, chấm công và nghỉ phép, tiền lương, phụ cấp đặc
    thù, thu nhập tăng thêm và bảo hiểm xã hội, đánh giá, thi đua khen
    thưởng, kỷ luật và đạo đức nghề nghiệp, văn hóa tổ chức, an toàn lao
    động, quan hệ lao động và bàn giao khi rời cơ sở ở các bước 15.1 đến
    15.6; không bán nhân lực bằng cách hứa đủ định biên, giảm biến động nhân
    lực, tăng năng suất lao động hay đạt văn hóa an toàn khi chưa đo trên vận
    hành thật, và không khai sơ đồ tổ chức hay xếp loại nhân viên chưa đối
    chiếu thành năng lực đã chứng minh.

18. **Y tế số, an toàn thông tin và bảo vệ dữ liệu giai đoạn 16:** sau quản
    trị tổ chức và nhân lực y tế, doanh thu bền vững đến từ chiến lược y tế
    số, kiến trúc hệ thống, danh mục ứng dụng và quản trị thay đổi công nghệ,
    an toàn thông tin, danh tính, truy cập, đặc quyền và nhật ký kiểm toán,
    bảo vệ dữ liệu cá nhân, dữ liệu sức khỏe, đồng ý và quyền của người bệnh,
    nhân viên, sao lưu, phục hồi, liên tục vận hành công nghệ và ứng phó sự
    cố an toàn thông tin, tích hợp, liên thông, quản trị giao diện lập trình
    ứng dụng và nhà cung cấp công nghệ, đo lường, kiểm toán công nghệ, cải
    tiến và văn hóa an toàn thông tin ở các bước 16.1 đến 16.6; không bán
    công nghệ bằng cách hứa đạt cấp độ an toàn thông tin, không bị tấn công,
    không rò rỉ dữ liệu hay tích hợp toàn bộ đối tác khi chưa đo trên vận
    hành thật, và không khai sơ đồ kiến trúc hay quy chế an toàn thông tin
    chưa đối chiếu thành năng lực đã chứng minh.

19. **Quản trị rủi ro, tuân thủ và kiểm toán giai đoạn 17:** sau y tế số, an
    toàn thông tin và bảo vệ dữ liệu, doanh thu bền vững đến từ quản trị rủi
    ro doanh nghiệp, khẩu vị rủi ro và sổ rủi ro, tuân thủ pháp lý, thanh
    tra, kiểm tra và khắc phục kiến nghị, kiểm toán nội bộ, kiểm soát nội
    bộ, phòng chống gian lận, tham nhũng, lãng phí và xung đột lợi ích, đạo
    đức nghề nghiệp, khiếu nại, tố cáo và bảo vệ người tố cáo, minh bạch,
    công khai, trách nhiệm giải trình và truyền thông khủng hoảng, đo lường
    rủi ro, tuân thủ, bảo đảm độc lập và văn hóa tuân thủ ở các bước 17.1
    đến 17.6; không bán quản trị bằng cách hứa không gian lận, không tham
    nhũng, tuân thủ tuyệt đối hay đạt chuẩn quản trị nào khi chưa đo trên
    vận hành thật, và không khai sổ rủi ro hay quy chế tuân thủ chưa đối
    chiếu thành năng lực đã chứng minh.

20. **Chiến lược, đầu tư và hạ tầng giai đoạn 18:** sau quản trị rủi ro,
    tuân thủ và kiểm toán, doanh thu bền vững đến từ chiến lược, quy hoạch
    phát triển, danh mục đầu tư và thẩm định chủ trương, dự án đầu tư xây
    dựng, cải tạo, mở rộng cơ sở vật chất và an toàn công trình, trang thiết
    bị y tế từ nhu cầu, mua sắm, tiếp nhận, kiểm định, hiệu chuẩn, bảo trì
    đến thanh lý, hạ tầng kỹ thuật điện, nước, khí y tế, điều hòa, phòng
    cháy chữa cháy và môi trường, tài sản công, đất đai, liên doanh, liên
    kết và xã hội hóa, đo lường hiệu quả đầu tư, vòng đời tài sản, bảo đảm
    độc lập và cải tiến danh mục ở các bước 18.1 đến 18.6; không bán đầu tư
    bằng cách hứa hoàn thành công trình, thiết bị luôn sẵn sàng, đạt chuẩn
    cơ sở vật chất hay thu hồi vốn đầu tư nào khi chưa đo trên vận hành
    thật, và không khai danh mục thiết bị hay quy chế đầu tư chưa đối chiếu
    thành năng lực đã chứng minh.

## 9. Phê duyệt của senior và việc tiếp theo

Tôi, với vai trò senior rà soát kế hoạch, **tự phê duyệt** bản kế hoạch này
làm cơ sở xếp ưu tiên kinh doanh cho cổng quản trị bệnh viện:

- Phê duyệt cách phân nhóm P0, P1, P2 ở mục 4 và thứ tự giai đoạn ở mục 5;
  nhóm P0 là điều kiện để ký hợp đồng triển khai đầu tiên, không được cắt bỏ
  để chào giá thấp.
- Phê duyệt đồng bộ dot-3108: số pilot hiện hành là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, chưa đạt 100/100 dữ liệu thật; chi tiết
  sáu bước giai đoạn 1 (1.1 đến 1.6) cùng cổng vào và cổng ra ở mục 5 là lộ
  trình phụ thuộc để chuẩn bị hợp đồng thí điểm một cơ sở, không phải cam
  kết ngày vận hành thật.
- Phê duyệt đồng bộ dot-3114: số pilot vẫn là 99+1+0 với vòng 11 PASS* còn
  tồn đọng bảng `xt_mldz`, đường nội trú còn degrade và thông báo thời gian
  thực chưa chứng minh trực tiếp theo residual dot-3111; chi tiết sáu bước
  giai đoạn 2 (2.1 đến 2.6) cùng cổng vào và cổng ra ở mục 5 là lộ trình
  cạnh tranh nhóm P1 so với VNPT HIS, Viettel HIS và FPT eHospital sau khi
  giai đoạn 1 thoát thật, không phải cam kết ngày mở tính năng và không mở
  khóa tuyên bố nào khi residual tương ứng chưa đóng.
- Phê duyệt đồng bộ dot-3120: số pilot vẫn là 99+1+0 với vòng 11 PASS* còn
  tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời gian
  thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ chức mẫu
  còn ký tự Trung Quốc theo residual dot-3117; kết luận hiện hành là GO có
  điều kiện để trình diễn trực tiếp theo dot-3118, không phải GO vận hành
  thật; chi tiết năm bước giai đoạn 3 (3.1 đến 3.5) cùng cổng vào và cổng
  ra ở mục 5 là lộ trình sản phẩm trưởng thành nhóm P2 so với VNPT HIS,
  Viettel HIS, FPT eHospital và Epic sau khi giai đoạn 2 thoát thật, không
  phải cam kết ngày mở tính năng và không mở khóa tuyên bố nào khi residual
  tương ứng chưa đóng.
- Phê duyệt đồng bộ dot-3127: số pilot vẫn là 99+1+0 với vòng 11 PASS* còn
  tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo thời gian
  thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ chức mẫu
  còn ký tự Trung Quốc theo residual dot-3123; kết luận hiện hành là GO có
  điều kiện để trình diễn trực tiếp sáu chặng đồng thời NO-GO bốn tuyên bố
  theo dot-3124, preflight ZZFAKE dot-3125 chưa phải lần dọn thật; chi tiết
  sáu bước giai đoạn 4 (4.1 đến 4.6) cùng cổng vào và cổng ra ở mục 5 là lớp
  thương mại hóa và vận hành bền vững bao quanh P0, P1, P2 so với mẫu triển
  khai VNPT HIS, Viettel HIS, FPT eHospital và Epic, không phải cam kết ngày
  ký hợp đồng hay ngày vận hành thật và không mở khóa tuyên bố nào khi
  residual tương ứng chưa đóng.
- Phê duyệt đồng bộ dot-3136: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3130 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO bốn tuyên bố theo dot-3131, rà soát ZZFAKE dot-3133
  chỉ đọc chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 5 (5.1 đến
  5.6) cùng cổng vào và cổng ra ở mục 5 là lớp chuẩn hóa sản phẩm, chứng
  nhận và tăng trưởng sau cơ sở đầu tiên bao quanh P0, P1, P2 so với mẫu
  VNPT HIS, Viettel HIS, FPT eHospital và Epic, không phải cam kết ngày đạt
  chứng nhận, ngày ký đối tác hay ngày mở chuỗi cơ sở và không mở khóa
  tuyên bố nào khi residual tương ứng chưa đóng.
- Phê duyệt đồng bộ dot-3142: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3139 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3140, rà soát ZZFAKE dot-3138
  chỉ đọc chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 6 (6.1 đến
  6.6) cùng cổng vào và cổng ra ở mục 5 là lớp vận hành trưởng thành, cải
  tiến liên tục và bền vững dài hạn bao quanh P0, P1, P2 so với mẫu VNPT
  HIS, Viettel HIS, FPT eHospital và Epic, không phải cam kết ngày cập nhật
  pháp lý, ngày mở tính năng thử nghiệm hay ngày gia hạn hợp đồng và không
  mở khóa tuyên bố nào khi residual tương ứng chưa đóng.
- Phê duyệt đồng bộ dot-3150: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3145 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3146, rà soát ZZFAKE dot-3138
  chỉ đọc chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 7 (7.1 đến
  7.6) cùng cổng vào và cổng ra ở mục 5 là lớp kế thừa, phân khúc cơ sở nhỏ
  và thế hệ sản phẩm tiếp theo bao quanh P0, P1, P2 so với mẫu VNPT HIS,
  Viettel HIS, FPT eHospital và Epic, không phải cam kết ngày ra gói cơ sở
  nhỏ, ngày di trú thế hệ tiếp theo hay ngày mở vùng mới và không mở khóa
  tuyên bố nào khi residual tương ứng chưa đóng.
- Phê duyệt đồng bộ dot-3156: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3153 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3154, rà soát ZZFAKE dot-3152
  chỉ đọc chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 8 (8.1 đến
  8.6) cùng cổng vào và cổng ra ở mục 5 là lớp hệ sinh thái mở, liên thông
  chuẩn quốc tế và mở rộng danh mục sản phẩm có kiểm soát bao quanh P0, P1,
  P2 so với mẫu VNPT HIS, Viettel HIS, FPT eHospital và Epic, không phải cam
  kết ngày mở cổng tiếp theo, ngày ra chợ ứng dụng đối tác hay ngày đưa trí
  tuệ nhân tạo vào vận hành và không mở khóa tuyên bố nào khi residual tương
  ứng chưa đóng, không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3170: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3165 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3166, rà soát ZZFAKE dot-3158
  chỉ đọc chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 9 (9.1 đến
  9.6) cùng cổng vào và cổng ra ở mục 5 là lớp sức khỏe dân số, y tế dự
  phòng và chăm sóc theo giá trị gắn Sổ sức khỏe điện tử bao quanh P0, P1,
  P2 so với mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health,
  không phải cam kết ngày nối Sổ sức khỏe điện tử hay VNeID, ngày mở quản lý
  bệnh mạn tính, ngày phân tầng nguy cơ hay ngày thanh toán theo giá trị và
  không mở khóa tuyên bố nào khi residual tương ứng chưa đóng, không chuyển
  cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3178: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3173 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3174, rà soát ZZFAKE dot-3176
  chỉ đọc còn khe hở chưa đóng chưa phải lần dọn thật; chi tiết sáu bước giai
  đoạn 10 (10.1 đến 10.6) cùng cổng vào và cổng ra ở mục 5 là lớp chăm sóc
  tại nhà, bệnh viện ảo và liên tục chăm sóc ngoài cơ sở bao quanh P0, P1,
  P2 so với mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health,
  không phải cam kết ngày mở bệnh viện ảo, ngày nối thiết bị đo tại nhà,
  ngày chăm sóc tại nhà hay ngày thanh toán bảo hiểm y tế cho chăm sóc ngoài
  cơ sở và không mở khóa tuyên bố nào khi residual tương ứng chưa đóng,
  không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3184: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3181 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3182, rà soát ZZFAKE dot-3180
  đã bịt sáu họ khe hở hình thức nhưng tồn đọng synonym và nội dung
  `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật; chi tiết sáu bước
  giai đoạn 11 (11.1 đến 11.6) cùng cổng vào và cổng ra ở mục 5 là lớp vận
  hành bệnh viện thông minh, trung tâm điều hành và bền vững bao quanh P0,
  P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic và Oracle
  Health, không phải cam kết ngày mở trung tâm điều hành, ngày dự báo nhu
  cầu tự động, ngày đạt bệnh viện xanh hay ngày tiết kiệm chi phí vận hành
  và không mở khóa tuyên bố nào khi residual tương ứng chưa đóng, không
  chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3198: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3194 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3195, rà soát ZZFAKE dot-3193
  đã bịt chín dạng phá hoại hình thức nhưng tồn đọng synonym và nội dung
  `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật; chi tiết sáu bước
  giai đoạn 12 (12.1 đến 12.6) cùng cổng vào và cổng ra ở mục 5 là lớp chất
  lượng lâm sàng, an toàn người bệnh, kiểm định chất lượng và trải nghiệm
  người bệnh bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT
  eHospital, Epic và Oracle Health, không phải cam kết ngày đạt kiểm định
  chất lượng, ngày giảm sự cố y khoa, ngày đạt mức chất lượng nào hay ngày
  tăng hài lòng người bệnh và không mở khóa tuyên bố nào khi residual tương
  ứng chưa đóng, không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3204: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3201 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3202, rà soát ZZFAKE dot-3200
  đã bịt chín dạng phá hoại hình thức nhưng tồn đọng synonym và nội dung
  `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật; chi tiết sáu bước
  giai đoạn 13 (13.1 đến 13.6) cùng cổng vào và cổng ra ở mục 5 là lớp đào
  tạo, nghiên cứu khoa học, chỉ đạo chuyên môn kỹ thuật và phát triển năng
  lực chuyên môn bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT
  eHospital, Epic và Oracle Health, không phải cam kết ngày mọi nhân viên đủ
  giờ cập nhật kiến thức, ngày chuyển giao kỹ thuật thành công, ngày có công
  bố khoa học hay ngày đạt năng lực chuyên môn nào và không mở khóa tuyên bố
  nào khi residual tương ứng chưa đóng, không chuyển cổng khi người dùng
  chưa đồng ý.
- Phê duyệt đồng bộ dot-3211: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3207 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3208, rà soát ZZFAKE dot-3200
  đã bịt chín dạng phá hoại hình thức nhưng tồn đọng synonym và nội dung
  `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật; chi tiết sáu bước
  giai đoạn 14 (14.1 đến 14.6) cùng cổng vào và cổng ra ở mục 5 là lớp tài
  chính bệnh viện, chuỗi doanh thu, giám định bảo hiểm y tế và bền vững tài
  chính bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT
  eHospital, Epic và Oracle Health, không phải cam kết ngày giảm xuất toán
  bảo hiểm y tế, ngày cân đối thu chi, ngày đạt mức tự chủ tài chính nào hay
  ngày tiết kiệm chi phí mua sắm nào và không mở khóa tuyên bố nào khi
  residual tương ứng chưa đóng, không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3219: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3214 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3216, rà soát ZZFAKE dot-3200
  đã bịt chín dạng phá hoại hình thức nhưng tồn đọng synonym và nội dung
  `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật; chi tiết sáu bước
  giai đoạn 15 (15.1 đến 15.6) cùng cổng vào và cổng ra ở mục 5 là lớp quản
  trị tổ chức, nhân lực y tế, quan hệ lao động và văn hóa bệnh viện bao
  quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT eHospital, Epic và
  Oracle Health, không phải cam kết ngày đủ định biên nhân lực y tế, ngày
  giảm biến động nhân lực, ngày tăng năng suất lao động hay ngày đạt văn hóa
  an toàn nào và không mở khóa tuyên bố nào khi residual tương ứng chưa đóng,
  không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3237: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3222 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3223, rà soát ZZFAKE dot-3225
  đã bịt chín dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view, hàm
  ngoài sổ và nội dung `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật;
  chi tiết sáu bước giai đoạn 16 (16.1 đến 16.6) cùng cổng vào và cổng ra ở
  mục 5 là lớp y tế số, an toàn thông tin, bảo vệ dữ liệu và quản trị công
  nghệ bệnh viện bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT
  eHospital, Epic và Oracle Health, không phải cam kết ngày đạt cấp độ an
  toàn thông tin, ngày không còn sự cố, ngày không rò rỉ dữ liệu hay ngày
  tích hợp toàn bộ đối tác nào và không mở khóa tuyên bố nào khi residual
  tương ứng chưa đóng, không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3239: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3236 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3231, rà soát ZZFAKE dot-3232
  đã bịt mười chín dạng phá hoại hình thức nữa nhưng tồn đọng synonym, view,
  hàm ngoài sổ, số đếm viết cứng và nội dung `RS2_SQL` còn chặn chạy thật,
  chưa phải lần dọn thật; chi tiết sáu bước giai đoạn 17 (17.1 đến 17.6)
  cùng cổng vào và cổng ra ở mục 5 là lớp quản trị rủi ro, tuân thủ, kiểm
  toán và đạo đức, minh bạch bệnh viện bao quanh P0, P1, P2 so với mẫu VNPT
  HIS, Viettel HIS, FPT eHospital, Epic và Oracle Health, không phải cam kết
  ngày không gian lận, ngày không tham nhũng, ngày tuân thủ tuyệt đối hay
  ngày đạt chuẩn quản trị nào và không mở khóa tuyên bố nào khi residual
  tương ứng chưa đóng, không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt đồng bộ dot-3246: số pilot vẫn là 99+1+0 với vòng 11
  PASS* còn tồn đọng bảng `xt_mldz`, đường nội trú còn degrade, thông báo
  thời gian thực chưa chứng minh trực tiếp và hub còn thiếu xác thực, tên tổ
  chức mẫu còn ký tự Trung Quốc theo residual dot-3242 (chưa residual nào
  đóng); kết luận hiện hành là GO có điều kiện để trình diễn trực tiếp sáu
  chặng đồng thời NO-GO năm tuyên bố theo dot-3243, rà soát ZZFAKE dot-3244
  đã bịt hai mươi bốn dạng phá hoại hình thức nữa nhưng tồn đọng synonym,
  view, hàm ngoài sổ, số đếm viết cứng, điều kiện giả mạo và nội dung
  `RS2_SQL` còn chặn chạy thật, chưa phải lần dọn thật; chi tiết sáu bước
  giai đoạn 18 (18.1 đến 18.6) cùng cổng vào và cổng ra ở mục 5 là lớp
  chiến lược, đầu tư, cơ sở vật chất, trang thiết bị y tế và hạ tầng bệnh
  viện bao quanh P0, P1, P2 so với mẫu VNPT HIS, Viettel HIS, FPT
  eHospital, Epic và Oracle Health, không phải cam kết ngày hoàn thành công
  trình, ngày thiết bị đưa vào sử dụng, ngày đạt chuẩn cơ sở vật chất hay
  ngày thu hồi vốn đầu tư nào và không mở khóa tuyên bố nào khi residual
  tương ứng chưa đóng, không chuyển cổng khi người dùng chưa đồng ý.
- Phê duyệt tiêu chí đo được ở mục 6 làm mẫu nghiệm thu; ngưỡng nào chưa đo
  trên dữ liệu thật thì ghi chưa đo.
- Phê duyệt danh mục rủi ro pháp lý ở mục 7 và yêu cầu rà soát lại văn bản
  còn hiệu lực tại thời điểm ký hợp đồng.
- Không phê duyệt việc bịa số liệu thị trường, sao chép giao diện hãng khác,
  trình diễn dữ liệu giả như dữ liệu thật, hoặc tuyên bố một cổng quản trị là
  hệ thống bệnh viện trọn gói.

Việc tiếp theo thuộc parent và người dùng quyết định: chọn cơ sở thí điểm,
xác nhận phạm vi hợp đồng đầu tiên và đồng ý thời điểm chuyển sang cổng tiếp
theo. Trong lúc chờ quyết định đó, công việc an toàn là hoàn thiện hồ sơ
trình diễn trung thực và chuẩn bị mẫu tài liệu P0 trong phạm vi cổng quản
trị, không tự ý mở rộng sang cổng khác.

Ký phê duyệt: **Senior — rà soát kế hoạch kinh doanh** · Ngày 29/12/2026 ·
Trạng thái: **ĐÃ PHÊ DUYỆT, dùng để xếp ưu tiên, chưa phải cam kết bán hàng**.
