using System;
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

            Console.WriteLine(_failures == 0
                ? "ALL PASS"
                : _failures + " FAIL");
            return _failures == 0 ? 0 : 1;
        }
    }
}
