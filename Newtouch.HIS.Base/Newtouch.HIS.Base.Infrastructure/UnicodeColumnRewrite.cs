using SqlSugar;
using System;
using System.Collections.Generic;
using System.Data;
using System.Text.RegularExpressions;

namespace Newtouch.HIS.Repository
{
    /// <summary>
    /// Vòng 20 S2 (web-base-web): ghi lại cột tên/mô tả tiếng Việt bằng
    /// tham số NVarChar tường minh sau Insert/Update của SqlSugar.
    ///
    /// Nguyên nhân mất dấu: cấu hình SqlSugar dùng chung đặt
    /// ConnMoreSettings.DisableNvarchar = true (SqlSugarDbContext.cs:83 và
    /// ServiceExtensions.AddSqlsugarSetup), nên mọi tham số string của
    /// Insertable/Updateable bị hạ xuống SqlDbType.VarChar. SQL Server
    /// chuyển Unicode -> varchar theo codepage của collation (bảng gốc
    /// Trung Quốc, GBK/936): ký tự Việt ngoài GBK (ệ, ộ, ữ, đ, ơ, ư, ạ...)
    /// bị best-fit bỏ dấu, ký tự Latin-1 có trong GBK (á, à, ò, ê...) còn
    /// nguyên — đúng hiện tượng "mất một số dấu" ở hàng ZZFAKE vòng 19.
    /// JSON/entity/repository giữ nguyên Unicode; mất dấu chỉ ở tầng
    /// tham số/cột. Thuộc tính SugarColumn.SqlParameterDbType không thắng
    /// được DisableNvarchar ở SqlSugarCore 5.1.4.222 (đã kiểm chứng
    /// offline), nhưng SugarParameter.CustomDbType = SqlDbType.NVarChar
    /// thì thắng (GetSqlParameter giữ NVarChar kể cả khi
    /// DisableNvarchar = true).
    ///
    /// Giới hạn còn lại: nếu cột vật lý là varchar (GBK) thì ghi NVarChar
    /// vẫn bị máy chủ chuyển xuống varchar khi lưu và vẫn mất dấu — khi
    /// đó cần migration cột sang nvarchar ở production (không tự đổi
    /// schema trong vòng này). Nếu cột là nvarchar, ghi lại này khôi phục
    /// đúng chuỗi có dấu. Không đổi cấu hình toàn cục DisableNvarchar vì
    /// ảnh hưởng mọi API/cột varchar (chuyển đổi ngầm, mất index seek).
    /// </summary>
    public static class UnicodeColumnRewrite
    {
        private static readonly Regex Identifier =
            new Regex("^[A-Za-z_][A-Za-z0-9_]*$", RegexOptions.Compiled);

        /// <summary>
        /// Dựng câu UPDATE ghi lại các cột văn bản theo khóa chính Id, mọi
        /// giá trị cột là tham số NVarChar(-1). Tên bảng/cột là hằng số nội
        /// bộ nhưng vẫn kiểm tra định danh để không bao giờ nội suy chuỗi
        /// lạ vào SQL.
        /// </summary>
        public static (string Sql, SugarParameter[] Parameters) BuildUpdate(
            string table, string id, params (string Column, string Value)[] columns)
        {
            if (table == null || !Identifier.IsMatch(table))
                throw new ArgumentException("Tên bảng không hợp lệ.", nameof(table));
            if (string.IsNullOrEmpty(id))
                throw new ArgumentException("Thiếu khóa chính để ghi lại cột Unicode.", nameof(id));
            if (columns == null || columns.Length == 0)
                throw new ArgumentException("Thiếu cột Unicode cần ghi lại.", nameof(columns));

            var sets = new List<string>();
            var pars = new List<SugarParameter>();
            foreach (var (column, value) in columns)
            {
                if (column == null || !Identifier.IsMatch(column))
                    throw new ArgumentException("Tên cột không hợp lệ.", nameof(columns));
                var paramName = "@u_" + column;
                sets.Add("[" + column + "] = " + paramName);
                pars.Add(new SugarParameter(paramName, (object)value ?? DBNull.Value)
                {
                    CustomDbType = SqlDbType.NVarChar,
                    Size = -1,
                });
            }
            pars.Add(new SugarParameter("@u_Id", id));
            var sql = "UPDATE [" + table + "] SET " + string.Join(", ", sets)
                + " WHERE [Id] = @u_Id";
            return (sql, pars.ToArray());
        }
    }
}
