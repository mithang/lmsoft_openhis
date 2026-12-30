using NewtouchHIS.Lib.Base.Exceptions;
using System;
using System.Collections.Generic;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// Một nút cây tra được theo mã: ParentId của nút đó và nút có
    /// thuộc phạm vi của bản ghi đang ghi hay không (tổ chức của
    /// khoa/nhóm thu phí; loại từ điển là cây toàn cục nên luôn
    /// trong phạm vi).
    /// </summary>
    public sealed class TreeParentNode
    {
        public TreeParentNode(string parentId, bool inScope = true)
        {
            ParentId = parentId;
            InScope = inScope;
        }

        public string ParentId { get; }
        public bool InScope { get; }
    }

    /// <summary>
    /// Vòng 27 S1 (web-base-web): chốt phía máy chủ chống tự-cha và
    /// chu trình cây cho SubmitForm của ItemsType/Department/
    /// ChargeCategory. Giao diện/BFF đã chặn tự-cha từ vòng 26,
    /// nhưng gọi thẳng API backend vẫn ghi được ParentId tự-trỏ
    /// (ItemsType_SubmitForm không kiểm tra gì; Department/
    /// ChargeCategory chỉ chặn tự-cha trực tiếp ở controller, không
    /// chặn chu trình gián tiếp, cha không tồn tại hay cha khác tổ
    /// chức). Kiểm tra đặt ở tầng repository để mọi caller đều bị
    /// chốt, không chỉ đường qua BaseController.
    ///
    /// Quy tắc (giữ hành vi gốc hợp lệ):
    /// - ParentId null/rỗng/"0" là gốc, luôn qua (chuẩn hóa null).
    /// - Tự-cha (so sánh không phân biệt hoa-thường, cắt khoảng
    ///   trắng quanh GUID) bị từ chối.
    /// - Cha trực tiếp phải tồn tại và thuộc phạm vi của bản ghi
    ///   đang ghi; không tồn tại/khác phạm vi đều từ chối
    ///   fail-closed bằng cùng một thông báo.
    /// - Đi theo chuỗi tổ tiên từ cha trực tiếp: gặp chính bản ghi
    ///   (cha là con/cháu) hoặc gặp lại một nút đã đi qua (vòng lặp
    ///   có sẵn trong chuỗi) đều từ chối. Tổ tiên khác phạm vi vẫn
    ///   được đi theo để phát hiện chu trình; tổ tiên đã bị xóa từ
    ///   trước (chuỗi mồ côi, không do lần ghi này tạo) thì dừng
    ///   chuỗi, không chặn sửa bản ghi như gốc. Cha đã vô hiệu
    ///   (zt="0") vẫn chấp nhận nếu tồn tại đúng phạm vi: cây chọn
    ///   chỉ hiện bản ghi hiệu lực, nhưng sửa con của cha vô hiệu
    ///   là hành vi gốc, không phá.
    /// - Tạo mới (selfId rỗng): mã bản ghi do máy chủ sinh nên
    ///   tự-cha không thể xảy ra; cha không tồn tại/khác phạm vi
    ///   vẫn bị chặn.
    /// Lỗi ném FailedException (Lib.Base) như các kiểm tra trùng mã
    /// sẵn có, để API trả envelope FAIL với sub_msg tiếng Việt có
    /// dấu thay vì lỗi 500.
    /// </summary>
    public static class TreeParentGuard
    {
        // Trần độ sâu chuỗi tổ tiên: cây thật sâu vài cấp; vượt trần
        // coi như chu trình/dữ liệu hỏng, từ chối fail-closed thay
        // vì truy vấn không giới hạn.
        private const int MaxAncestorDepth = 10000;

        private static string Normalize(string id)
        {
            if (string.IsNullOrWhiteSpace(id)) return null;
            var trimmed = id.Trim();
            return trimmed == "0" ? null : trimmed;
        }

        /// <summary>
        /// Kiểm tra ParentId sắp ghi và trả giá trị đã chuẩn hóa
        /// (null cho gốc, mã đã cắt khoảng trắng cho cha thật).
        /// lookup tra một nút theo mã đã chuẩn hóa, trả null khi
        /// không tồn tại. subject là tên hiển thị của cây, ví dụ
        /// "loại từ điển", "khoa/phòng", "nhóm thu phí".
        /// </summary>
        public static string ValidateAndNormalize(
            string selfId, string parentId,
            Func<string, TreeParentNode> lookup, string subject)
        {
            var parent = Normalize(parentId);
            if (parent == null) return null;
            if (lookup == null) throw new ArgumentNullException(nameof(lookup));

            var self = Normalize(selfId);
            if (self != null && string.Equals(
                    parent, self, StringComparison.OrdinalIgnoreCase))
            {
                throw new FailedException(
                    "Không thể chọn chính bản ghi làm cấp cha của "
                    + subject + ", vui lòng chọn lại.");
            }

            var node = lookup(parent);
            if (node == null || !node.InScope)
            {
                throw new FailedException(
                    "Cấp cha đã chọn cho " + subject
                    + " không tồn tại hoặc không thuộc phạm vi hiện tại"
                    + ", vui lòng chọn lại.");
            }

            var visited = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                parent,
            };
            var ancestorId = Normalize(node.ParentId);
            var depth = 0;
            while (ancestorId != null)
            {
                if ((self != null && string.Equals(
                        ancestorId, self, StringComparison.OrdinalIgnoreCase))
                    || !visited.Add(ancestorId)
                    || ++depth > MaxAncestorDepth)
                {
                    throw new FailedException(
                        "Cấp cha đã chọn cho " + subject
                        + " tạo thành chu trình trong cây"
                        + ", vui lòng chọn lại.");
                }
                var ancestor = lookup(ancestorId);
                if (ancestor == null) break;
                ancestorId = Normalize(ancestor.ParentId);
            }
            return parent;
        }
    }
}
