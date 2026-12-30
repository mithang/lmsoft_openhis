using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Reflection;
using Microsoft.Data.SqlClient;
using Newtonsoft.Json.Linq;
using Newtouch.HIS.Domain.Entity;
using Newtouch.HIS.Repository;
using SqlSugar;

namespace Newtouch.HIS.Base.Infrastructure.Tests
{
    /// <summary>
    /// Vòng 20 S2 (web-base-web): chứng minh chuỗi tiếng Việt có dấu
    /// không bị biến đổi ở tầng mã trên đường ghi mục từ điển, và tham
    /// số ghi lại là NVarChar kể cả khi cấu hình chung
    /// DisableNvarchar = true. Không kết nối cơ sở dữ liệu thật: máy chủ
    /// trong chuỗi kết nối là giả, chỉ dùng bộ chuyển đổi tham số của
    /// SqlSugar (GetSqlParameter) và ToSql.
    /// </summary>
    internal static class Program
    {
        private static int _failures;

        private static void Check(string name, bool ok)
        {
            Console.WriteLine((ok ? "PASS " : "FAIL ") + name);
            if (!ok) _failures++;
        }

        private static SqlParameter[] ToSqlParameters(SqlSugarClient db, SugarParameter[] pars)
        {
            var method = db.Ado.GetType().GetMethod(
                "GetSqlParameter",
                BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance);
            return (SqlParameter[])method.Invoke(db.Ado, new object[] { pars });
        }

        private static int Main()
        {
            // Chuỗi chứa đủ nhóm dấu dễ mất ngoài GBK: ệ, ộ, ữ, đ, ơ, ư,
            // ạ, ể, ẫ cùng dấu Latin-1 còn nguyên (á, à, ò, ê).
            const string vnName =
                "ZZFAKE vòng 20 — bệnh viện, điều trị, phẫu thuật, đường huyết, sẽ xóa";
            const string vnDesc = "Mô tả kiểm tra: chẩn đoán, xét nghiệm, thuốc đặc trị";

            // 1) JSON entity (đường Ent<T> của BaseController) giữ nguyên.
            var jo = JObject.Parse(
                "{\"Name\":" + Newtonsoft.Json.JsonConvert.ToString(vnName)
                + ",\"Description\":" + Newtonsoft.Json.JsonConvert.ToString(vnDesc)
                + ",\"Code\":\"ZZFAKE_R20\"}");
            var entity = jo.ToObject<SysItemsDetailEntity>();
            Check("JSON -> SysItemsDetailEntity.Name giữ nguyên dấu", entity.Name == vnName);
            Check("JSON -> SysItemsDetailEntity.Description giữ nguyên dấu",
                entity.Description == vnDesc);

            var db = new SqlSugarClient(new ConnectionConfig
            {
                ConnectionString =
                    "Server=127.0.0.1;Database=unused;User Id=unused;Password=unused;",
                DbType = SqlSugar.DbType.SqlServer,
                IsAutoCloseConnection = true,
                // Đúng cấu hình dùng chung hiện hành (SqlSugarDbContext).
                MoreSettings = new ConnMoreSettings
                {
                    IsAutoRemoveDataCache = true,
                    IsWithNoLockQuery = true,
                    DisableNvarchar = true,
                },
            });

            // 2) Defect gốc: Insertable thường bị hạ tham số xuống VarChar.
            entity.Id = "zzfake-r20-id";
            var insertPars = ToSqlParameters(
                db, db.Insertable(entity).ToSql().Value.ToArray());
            var insertName = insertPars.First(p => p.ParameterName == "@Name");
            Check("Insertable thường: @Name là VarChar (defect DisableNvarchar)",
                insertName.SqlDbType == SqlDbType.VarChar);
            Check("Insertable thường: giá trị .NET vẫn nguyên dấu trước khi gửi",
                (string)insertName.Value == vnName);

            // 3) Ghi lại Unicode: Name/Description là NVarChar, giá trị
            // nguyên vẹn, Id vẫn VarChar như cột khóa gốc.
            var (sql, pars) = UnicodeColumnRewrite.BuildUpdate(
                "Sys_ItemsDetail", entity.Id,
                ("Name", entity.Name), ("Description", entity.Description));
            Check("SQL ghi lại đúng bảng/cột/khóa",
                sql == "UPDATE [Sys_ItemsDetail] SET [Name] = @u_Name, "
                    + "[Description] = @u_Description WHERE [Id] = @u_Id");
            var sqlPars = ToSqlParameters(db, pars);
            var namePar = sqlPars.First(p => p.ParameterName == "@u_Name");
            var descPar = sqlPars.First(p => p.ParameterName == "@u_Description");
            var idPar = sqlPars.First(p => p.ParameterName == "@u_Id");
            Check("Ghi lại: @u_Name là NVarChar dù DisableNvarchar = true",
                namePar.SqlDbType == SqlDbType.NVarChar);
            Check("Ghi lại: @u_Description là NVarChar",
                descPar.SqlDbType == SqlDbType.NVarChar);
            Check("Ghi lại: giá trị Name nguyên dấu", (string)namePar.Value == vnName);
            Check("Ghi lại: giá trị Description nguyên dấu",
                (string)descPar.Value == vnDesc);
            Check("Ghi lại: @u_Id giữ VarChar", idPar.SqlDbType == SqlDbType.VarChar);

            // 4) Giá trị null thành DBNull, vẫn NVarChar.
            var (_, nullPars) = UnicodeColumnRewrite.BuildUpdate(
                "Sys_Items", "x", ("Name", vnName), ("Description", null));
            var nullSqlPars = ToSqlParameters(db, nullPars);
            var nullDesc = nullSqlPars.First(p => p.ParameterName == "@u_Description");
            Check("Description null -> DBNull + NVarChar",
                nullDesc.Value == DBNull.Value
                && nullDesc.SqlDbType == SqlDbType.NVarChar);

            // 5) Định danh lạ bị chặn, không nội suy vào SQL.
            var rejected = false;
            try
            {
                UnicodeColumnRewrite.BuildUpdate(
                    "Sys_Items]; DROP TABLE Sys_Items; --", "x", ("Name", vnName));
            }
            catch (ArgumentException) { rejected = true; }
            Check("Tên bảng lạ bị từ chối", rejected);

            // 6) Vòng 27 S1: TreeParentGuard chặn tự-cha/chu trình/cha
            // không tồn tại/khác phạm vi ở tầng repository (backend),
            // không kết nối DB: lookup giả lập cây trong bộ nhớ.
            TreeGuardChecks();

            Console.WriteLine(_failures == 0
                ? "ALL PASS"
                : _failures + " FAIL");
            return _failures == 0 ? 0 : 1;
        }

        // Cây giả: A -> B -> C (A cha B, B cha C theo ParentId của
        // từng nút: ParentId[B]=A, ParentId[C]=B, ParentId[A]=null).
        // OUT thuộc phạm vi khác; LOOP1 <-> LOOP2 là vòng lặp có sẵn;
        // ORPHAN có cha trực tiếp tồn tại nhưng tổ tiên đã bị xóa.
        private static Func<string, TreeParentNode> FakeTree(
            IDictionary<string, TreeParentNode> nodes)
        {
            return id => nodes.TryGetValue(id, out var node) ? node : null;
        }

        private static Dictionary<string, TreeParentNode> Nodes()
        {
            return new Dictionary<string, TreeParentNode>(
                StringComparer.OrdinalIgnoreCase)
            {
                ["A"] = new TreeParentNode(null),
                ["B"] = new TreeParentNode("A"),
                ["C"] = new TreeParentNode("B"),
                ["OUT"] = new TreeParentNode(null, inScope: false),
                ["LOOP1"] = new TreeParentNode("LOOP2"),
                ["LOOP2"] = new TreeParentNode("LOOP1"),
                ["ORPHAN"] = new TreeParentNode("GONE"),
            };
        }

        private static string GuardError(
            string selfId, string parentId,
            Func<string, TreeParentNode> lookup)
        {
            try
            {
                TreeParentGuard.ValidateAndNormalize(
                    selfId, parentId, lookup, "loại từ điển");
                return null;
            }
            catch (Exception ex)
            {
                // FailedException của Lib.Base -> envelope FAIL phía API.
                return ex.GetType().Name == "FailedException"
                    ? ex.Message : "SAI LOẠI LỖI: " + ex.GetType().Name;
            }
        }

        private static void TreeGuardChecks()
        {
            var lookup = FakeTree(Nodes());

            // Tự-cha: đúng mã, khác hoa-thường, thừa khoảng trắng.
            var self = GuardError("A", "A", lookup);
            Check("Tự-cha bị từ chối, lỗi tiếng Việt có dấu",
                self != null && self.Contains(
                    "Không thể chọn chính bản ghi làm cấp cha"));
            Check("Tự-cha khác hoa-thường/khoảng trắng bị từ chối",
                GuardError("A", "  a  ", lookup) != null);

            // Chu trình gián tiếp: sửa A đặt cha là C (cháu) hoặc B (con).
            var cycle = GuardError("A", "C", lookup);
            Check("Cha là cháu (chu trình gián tiếp) bị từ chối",
                cycle != null && cycle.Contains("chu trình"));
            Check("Cha là con trực tiếp bị từ chối",
                GuardError("A", "B", lookup) != null);
            // Vòng lặp có sẵn trong chuỗi cha cũng không được gắn thêm.
            Check("Chuỗi cha đã có vòng lặp bị từ chối",
                GuardError("X", "LOOP1", lookup) != null);
            // Tổ tiên khác phạm vi vẫn phải đi theo để thấy chu trình:
            // sửa A, cha B (trong phạm vi), B -> OUT (khác phạm vi),
            // OUT -> A.
            var cross = Nodes();
            cross["B"] = new TreeParentNode("OUT");
            cross["OUT"] = new TreeParentNode("A", inScope: false);
            Check("Chu trình qua tổ tiên khác phạm vi bị từ chối",
                GuardError("A", "B", FakeTree(cross)) != null);

            // Cha không tồn tại / khác phạm vi: fail-closed.
            var missing = GuardError("A", "KHONG-CO", lookup);
            Check("Cha không tồn tại bị từ chối, lỗi có dấu",
                missing != null && missing.Contains(
                    "không tồn tại hoặc không thuộc phạm vi"));
            Check("Cha khác phạm vi bị từ chối",
                GuardError("A", "OUT", lookup) != null);
            Check("Tạo mới với cha không tồn tại bị từ chối",
                GuardError(null, "KHONG-CO", lookup) != null);

            // Hành vi gốc hợp lệ không đổi.
            Check("Gốc null/rỗng/0 qua, chuẩn hóa thành null",
                TreeParentGuard.ValidateAndNormalize(
                    "A", null, lookup, "loại từ điển") == null
                && TreeParentGuard.ValidateAndNormalize(
                    "A", "  ", lookup, "loại từ điển") == null
                && TreeParentGuard.ValidateAndNormalize(
                    "A", "0", lookup, "loại từ điển") == null);
            Check("Cha thật trong phạm vi qua, cắt khoảng trắng",
                TreeParentGuard.ValidateAndNormalize(
                    "C", "  B  ", lookup, "loại từ điển") == "B");
            Check("Tạo mới dưới cha thật qua",
                TreeParentGuard.ValidateAndNormalize(
                    null, "A", lookup, "loại từ điển") == "A");
            Check("Giữ nguyên cha hợp lệ khi sửa qua",
                GuardError("C", "B", lookup) == null);
            // Tổ tiên phía trên đã bị xóa từ trước (mồ côi) không chặn
            // sửa: chỉ cha trực tiếp phải tồn tại đúng phạm vi.
            Check("Tổ tiên mồ côi có sẵn không chặn sửa",
                GuardError("X", "ORPHAN", lookup) == null);
        }
    }
}
