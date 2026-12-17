using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtouch.OR.ManageSystem.Infrastructure;
using NewtouchHIS.Lib.Base.Model;
using SqlSugar;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Reflection;
using System.Text.RegularExpressions;

namespace Newtouch.OR.ManageSystem.Repository
{
    /// <summary>
    /// SqlSugar generic repository. Replaces FrameworkBase RepositoryBase&lt;T&gt;
    /// (EF6 + Newtouch.Infrastructure.EF, Framework-only, no source).
    /// NOTE: ORDER BY must never be part of the raw SQL text passed to
    /// QueryWithPage: SqlSugar wraps the SQL in a derived table for the COUNT
    /// query, where ORDER BY is illegal. Order via OrderBy() on the queryable
    /// (callers must strip ORDER BY from their SQL before paging).
    /// </summary>
    public class RepositoryBase<T> : IRepositoryBase<T> where T : class, new()
    {
        protected SqlSugarProvider Db => OrDb.GetConnection();

        public ISugarQueryable<T> IQueryable()
        {
            return Db.Queryable<T>();
        }

        public ISugarQueryable<T> IQueryable(Expression<Func<T, bool>> predicate)
        {
            return Db.Queryable<T>().Where(predicate);
        }

        public T FindEntity(string keyValue)
        {
            // FA-009: key trong truoc day day null xuong InSingle, SqlSugar suy
            // tham so kieu int so sanh voi cot Id GUID gay loi SQL "Conversion
            // failed ... to data type int" (bang co du lieu); key khong hop le
            // tra null giong key khong ton tai. Cac SubmitForm deu guard
            // !IsNullOrEmpty truoc khi goi FindEntity nen khong doi write-path.
            if (string.IsNullOrWhiteSpace(keyValue))
            {
                return null;
            }
            return Db.Queryable<T>().InSingle(keyValue);
        }

        public T FindEntity(Expression<Func<T, bool>> predicate)
        {
            return Db.Queryable<T>().Where(predicate).First();
        }

        public int ExecuteSqlCommand(string sql, SugarParameter[] pars = null)
        {
            return Db.Ado.ExecuteCommand(sql, pars);
        }

        public IList<TRes> FindList<TRes>(string sql, SugarParameter[] pars) where TRes : class, new()
        {
            var q = Db.SqlQueryable<TRes>(sql);
            if (pars != null && pars.Length > 0)
            {
                q = q.AddParameters(pars);
            }
            return q.ToList();
        }

        public IList<TRes> QueryWithPage<TRes>(string sql, Pagination pagination, SugarParameter[] pars) where TRes : class, new()
        {
            int total = 0;
            var q = Db.SqlQueryable<TRes>(sql);
            if (pars != null && pars.Length > 0)
            {
                q = q.AddParameters(pars);
            }
            // dot-276: ap sidx/sord + khoa chinh khoa phu; truoc day sidx bi
            // bo qua va SQL khong ORDER BY nen trang khong on dinh.
            var order = OrPagedOrder.Build<TRes>(sql, pagination);
            if (order != null) q = q.OrderBy(order);
            var page = q.ToPageList(pagination.page ?? 1, pagination.rows ?? 15, ref total);
            pagination.records = total;
            return page;
        }

        public int Insert(T entity)
        {
            return Db.Insertable(entity).ExecuteCommand();
        }

        public int Update(T entity)
        {
            return Db.Updateable(entity).ExecuteCommand();
        }

        public int Delete(Expression<Func<T, bool>> predicate)
        {
            return Db.Deleteable<T>().Where(predicate).ExecuteCommand();
        }
    }

    /// <summary>
    /// dot-276: ORDER BY on dinh cho QueryWithPage OR. Chi ap khi SQL chua co
    /// ORDER BY; cot validate theo property kieu ket qua, khoa chinh
    /// (SugarColumn IsPrimaryKey) lam khoa phu chong trung CreateTime.
    /// </summary>
    internal static class OrPagedOrder
    {
        public static string Build<TRes>(string sql, Pagination pagination)
        {
            if (Regex.IsMatch(sql ?? "", @"\border\s+by\b", RegexOptions.IgnoreCase)) return null;
            var cols = new List<string>();
            var props = typeof(TRes).GetProperties(BindingFlags.Public | BindingFlags.Instance);
            if (pagination != null && !string.IsNullOrWhiteSpace(pagination.sidx))
            {
                var defaultDir = string.Equals(pagination.sord, "desc", StringComparison.OrdinalIgnoreCase) ? "desc" : "asc";
                foreach (var part in pagination.sidx.Split(','))
                {
                    var tokens = part.Trim().Split(new[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
                    if (tokens.Length == 0) continue;
                    var prop = props.FirstOrDefault(x => string.Equals(x.Name, tokens[0], StringComparison.OrdinalIgnoreCase));
                    if (prop == null) continue;
                    var dir = tokens.Length > 1 && (string.Equals(tokens[1], "asc", StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(tokens[1], "desc", StringComparison.OrdinalIgnoreCase))
                        ? tokens[1].ToLowerInvariant() : defaultDir;
                    cols.Add(prop.Name + " " + dir);
                }
            }
            var pk = PrimaryKeyColumn<TRes>();
            if (pk != null && !cols.Any(c => string.Equals(c.Split(' ')[0], pk, StringComparison.OrdinalIgnoreCase)))
            {
                cols.Add(pk);
            }
            return cols.Count > 0 ? string.Join(", ", cols) : null;
        }

        private static string PrimaryKeyColumn<TRes>()
        {
            foreach (var prop in typeof(TRes).GetProperties(BindingFlags.Public | BindingFlags.Instance))
            {
                foreach (var a in prop.GetCustomAttributes(false))
                {
                    if (a.GetType().Name == "SugarColumnAttribute" || a.GetType().Name == "SugarColumn")
                    {
                        var isPk = a.GetType().GetProperty("IsPrimaryKey");
                        if (isPk != null && isPk.GetValue(a) is bool b && b)
                        {
                            var colName = a.GetType().GetProperty("ColumnName")?.GetValue(a) as string;
                            return string.IsNullOrWhiteSpace(colName) ? prop.Name : colName;
                        }
                    }
                }
            }
            return null;
        }
    }
}
