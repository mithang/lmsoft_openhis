using NewtouchHIS.Lib.Base;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Model;
using SqlSugar;


namespace NewtouchHIS.Lib.DataBaseSvr
{
    public class SqlSugarDbContext
    {
        //private static int i = 0;
        private readonly static BusinessDB DbConfig = ConfigInitHelper.DbConfig ?? throw new FailedException(ResponseResultCode.FAILOfConfigInit, "DbConfig");
        public static string DefaultDb => ConfigInitHelper.DbConfig.MainDB;
        public static SqlSugarScope Db = new SqlSugarScope(ConnectionConfigInit(),
            db =>
            {
                DbConfig.DBConf.Where(p => p.Enabled).ToList()!.ForEach(option =>
                {

                    if (db.IsAnyConnection(option.ConnId))
                    {
                        db.GetConnectionScope(option.ConnId).Aop.OnLogExecuting = (sql, pars) =>
                        {
                            if (option.EnabledSqlTrace)
                            {
                                Console.WriteLine(sql);
                            }
                        };
                    }
                });
            });

        private static List<ConnectionConfig> ConnectionConfigInit()
        {
            // dot-499: an Enabled entry is a declared connection that callers fetch by
            // ConnId (GetConnection("BaseDb") etc.). Silently dropping one whose
            // connection string cannot be resolved only defers the failure to an
            // obscure per-request GetConnection error, and a DefaultConn template
            // without "{0}" would silently point every database at the same
            // connection string. Fail at config init instead, naming only the
            // ConnId/MainDB (never the connection string itself).
            if (DbConfig.DBConf == null || DbConfig.DBConf.Count == 0)
            {
                throw new FailedException(ResponseResultCode.FAILOfConfigInit, "DbConfig.DBConf");
            }
            var configConnection = new List<ConnectionConfig>();
            var seenConnIds = new HashSet<string>(StringComparer.Ordinal);
            DbConfig.DBConf.Where(p => p.Enabled).ToList()!.ForEach(option =>
            {
                if (string.IsNullOrWhiteSpace(option.ConnId))
                {
                    throw new FailedException(ResponseResultCode.FAILOfConfigInit, "DbConfig.DBConf.ConnId");
                }
                if (!seenConnIds.Add(option.ConnId))
                {
                    throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"DbConfig.DBConf.ConnId trùng lặp: {option.ConnId}");
                }
                if (string.IsNullOrWhiteSpace(option.DBConn))
                {
                    if (string.IsNullOrWhiteSpace(DbConfig.DefaultConn) || !DbConfig.DefaultConn.Contains("{0}") || string.IsNullOrWhiteSpace(option.DBName))
                    {
                        throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"DbConfig.DBConf[{option.ConnId}] thiếu DBConn và không suy ra được từ DefaultConn/DBName");
                    }
                    try
                    {
                        option.DBConn = string.Format(DbConfig.DefaultConn, option.DBName);
                    }
                    catch (FormatException)
                    {
                        throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"DbConfig.DefaultConn không phải mẫu hợp lệ cho [{option.ConnId}]");
                    }
                }
                configConnection.Add(new ConnectionConfig()
                {
                    ConfigId = option.ConnId/*.ToLower()*/,
                    ConnectionString = option.DBConn,
                    DbType = (DbType)option.DBType,
                    IsAutoCloseConnection = true,
                    MoreSettings = new ConnMoreSettings()
                    {
                        IsAutoRemoveDataCache = true,
                        IsWithNoLockQuery = true,
                        DisableNvarchar = true,
                    }
                    //InitKeyType = InitKeyType.SystemTable
                });

            });
            if (configConnection.Count == 0)
            {
                throw new FailedException(ResponseResultCode.FAILOfConfigInit, "DbConfig.DBConf không có kết nối nào Enabled");
            }
            if (string.IsNullOrWhiteSpace(DbConfig.MainDB) || !seenConnIds.Contains(DbConfig.MainDB))
            {
                throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"DbConfig.MainDB không khớp kết nối Enabled nào: {DbConfig.MainDB}");
            }
            return configConnection;
        }
    }
}
