using Mapster;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Filter;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Utilities;
using SqlSugar;
using System.Net;
using System.Reflection;
using System.Text;

namespace NewtouchHIS.Lib.Base.Extension
{
    public static class ServiceCollectionExt
    {
        #region config
        public static IServiceCollection ConfigureServices(this IServiceCollection services, IConfiguration configuration)
        {

            services.AddSingleton(new RedisHelper(configuration.GetSection("RedisConfig")));

            ConfigInitHelper.DbConfig = configuration.GetSection("BusinessDB").Get<BusinessDB>();
            ConfigInitHelper.SysConfig = configuration.GetSection("BusinessConfig").Get<BusinessConfig>();
            #region Đang kiểm tra 
            //services.AddSingleton(new AppSettings(configuration));
            //ConfigInitHelper.RedisConfig = configuration.GetSection("RedisConfig").Get<RedisDB>();
            #endregion
            return services;
        }

        #endregion

        #region IOC        
        public static IServiceCollection AddDependencyService(this IServiceCollection services)
        {
            #region Tiêm phụ thuộc
            var baseType = typeof(IDependency);
            var path = AppDomain.CurrentDomain.RelativeSearchPath ?? AppDomain.CurrentDomain.BaseDirectory;
            // BA-006: Directory.GetFiles trả về theo thứ tự readdir thô (không
            // sắp xếp) nên thứ tự quét từng quyết định service nào được đăng
            // ký — b73a1026 đã sửa phần marker, nhưng thứ tự vẫn quyết định
            // implementation nào thắng khi 2 class cùng implement 1 interface
            // (MS DI: đăng ký sau thắng khi resolve đơn) và vẫn là đầu vào
            // của Mapster Scan. Sắp xếp theo tên file để thứ tự quét là xác
            // định trên mọi thư mục deploy.
            var getFiles = Directory.GetFiles(path, "*.dll")
                .OrderBy(f => Path.GetFileName(f), StringComparer.Ordinal)
                .ToList();
            // Một DLL không load được không được giết toàn bộ quá trình quét.
            // - LoadFrom: chỉ bỏ qua file .dll không phải assembly .NET
            //   (BadImageFormatException, VD DLL native trong thư mục bin);
            //   lỗi load file khác vẫn ném như cũ.
            // - DefinedTypes: assembly lỗi một phần (thiếu DLL phụ thuộc, hoặc
            //   type không có implementation trên runtime hiện tại — tiền lệ:
            //   NPOI.Core từng làm abort cả startup, xem ghi chú trong CIS
            //   ExcelHelper) thì chỉ lấy các type còn load được. Đánh đổi có
            //   chủ ý: service của assembly lỗi sẽ thiếu và lộ ra khi resolve
            //   với lỗi "Unable to resolve service" rõ ràng, thay vì abort
            //   toàn bộ startup vì một assembly hỏng.
            var referencedAssemblies = new List<Assembly>();
            foreach (var file in getFiles)
            {
                try
                {
                    referencedAssemblies.Add(Assembly.LoadFrom(file));
                }
                catch (BadImageFormatException)
                {
                    // File .dll không phải assembly .NET: bỏ qua.
                    continue;
                }
            }

            var types = referencedAssemblies
                        .SelectMany(a => GetLoadableDefinedTypes(a))
                        .Select(type => type.AsType())
                        .Where(x => x != baseType && baseType.IsAssignableFrom(x)).ToList();
            var implementTypes = types.Where(x => x.IsClass)
                        // Sắp xếp để khi 2 class cùng implement 1 domain
                        // interface thì class thắng (đăng ký sau, MS DI resolve
                        // đơn lấy registration cuối) luôn là class có FullName
                        // lớn nhất theo Ordinal — xác định, không phụ thuộc
                        // thứ tự thư mục.
                        .OrderBy(x => x.FullName, StringComparer.Ordinal).ToList();
            var interfaceTypes = types.Where(x => x.IsInterface).ToList();
            // Marker interfaces must never be registration targets. Every domain
            // interface inherits one of them, so the old FirstOrDefault over the
            // scanned interface list could pick the marker (interface order
            // follows Directory.GetFiles order, which is filesystem order and
            // unsorted) and leave the domain interface unregistered, aborting
            // startup at DI validation. Register the class under EVERY
            // non-marker interface it implements instead, so the result no
            // longer depends on enumeration order at all. Lifetime rules are
            // unchanged from the old code.
            var markerTypes = new HashSet<Type>
            {
                typeof(IDependency),
                typeof(ITransientDependency),
                typeof(ISingletonDependency),
                typeof(IScopedDependency),
            };
            foreach (var implementType in implementTypes)
            {
                var domainInterfaces = interfaceTypes
                    .Where(x => !markerTypes.Contains(x) && x.IsAssignableFrom(implementType))
                    .OrderBy(x => x.FullName, StringComparer.Ordinal)
                    .ToList();
                if (domainInterfaces.Count == 0)
                {
                    // Marker-only class (no domain interface): keep the old
                    // behaviour so it stays resolvable exactly as before.
                    // BA-006: sắp xếp để fallback cũng xác định, không phụ
                    // thuộc thứ tự quét (hiện cây không có class marker-only).
                    var fallbackInterfaceType = interfaceTypes
                        .OrderBy(x => x.FullName, StringComparer.Ordinal)
                        .FirstOrDefault(x => x.IsAssignableFrom(implementType));
                    if (fallbackInterfaceType == null)
                        continue;
                    domainInterfaces.Add(fallbackInterfaceType);
                }
                foreach (var interfaceType in domainInterfaces)
                {
                    if (typeof(IScopedDependency).IsAssignableFrom(implementType))
                    {
                        services.AddScoped(interfaceType, implementType);
                    }
                    else if (typeof(ISingletonDependency).IsAssignableFrom(implementType))
                    {
                        services.AddSingleton(interfaceType, implementType);
                    }
                    else
                    {
                        services.AddTransient(interfaceType, implementType);
                    }
                }
            }
            AddMapSterDependencyService(services, referencedAssemblies);
            return services;
            #endregion
        }

        /// <summary>
        /// BA-006: DefinedTypes của một assembly. Nếu assembly chứa type không
        /// load được (VD thiếu assembly phụ thuộc, hoặc type không có
        /// implementation trên runtime hiện tại — tiền lệ NPOI.Core), trả về
        /// các type còn load được thay vì để ReflectionTypeLoadException giết
        /// toàn bộ quá trình quét. Assembly lỗi hoàn toàn (không type nào load
        /// được) đóng góp rỗng.
        /// </summary>
        private static IEnumerable<TypeInfo> GetLoadableDefinedTypes(Assembly assembly)
        {
            try
            {
                return assembly.DefinedTypes;
            }
            catch (ReflectionTypeLoadException ex)
            {
                return ex.Types.Where(t => t != null)
                    .Select(t => System.Reflection.IntrospectionExtensions.GetTypeInfo(t!));
            }
        }

        /// <summary>
        /// MapsterInject
        /// </summary>
        /// <param name="services"></param>
        /// <param name="assemblies"></param>
        /// <returns></returns>
        public static IServiceCollection AddMapSterDependencyService(this IServiceCollection services, List<Assembly> assemblies)
        {
            var config = new TypeAdapterConfig();
            // Or
            // var config = TypeAdapterConfig.GlobalSettings;
            services.AddSingleton(config);
            var baseType = typeof(IRegister);
            var profiles = assemblies.SelectMany(a => GetLoadableDefinedTypes(a))
                  .Select(type => type.AsType()).Where(x => x != baseType && baseType.IsAssignableFrom(x)).ToArray();
            // BA-006: Mapster Scan cũng reflect toàn bộ assembly; assembly lỗi
            // một phần không được giết startup — quét lại chỉ với các assembly
            // enumerate sạch (assembly lỗi đóng góp 0 profile load được nên bỏ
            // qua nó ở đây nhất quán với quá trình quét chính ở trên).
            try
            {
                config.Scan(assemblies.ToArray());
            }
            catch (ReflectionTypeLoadException)
            {
                config.Scan(assemblies.Where(IsFullyLoadable).ToArray());
            }

            //services.AddScoped<IMapper, ServiceMapper>();
            return services;
        }

        /// <summary>
        /// BA-006: true khi mọi type của assembly đều enumerate được (dùng
        /// cho fallback của Mapster Scan — chỉ chạy trên đường exception).
        /// </summary>
        private static bool IsFullyLoadable(Assembly assembly)
        {
            try
            {
                _ = assembly.DefinedTypes.Count();
                return true;
            }
            catch (ReflectionTypeLoadException)
            {
                return false;
            }
        }
        #endregion

        #region JWT
        /// <summary>
        /// jwt Cấu hình logic xác thực
        /// </summary>
        /// <param name="services"></param>
        /// <param name="enable"></param>
        /// <param name="jwtOptions"></param>
        /// API ủy quyền lấy thông tin tải trọng
        /// base.HttpContext.AuthenticatAsync().Result.Principal.Claims
        /// <returns></returns>
        public static IServiceCollection JWTAuthentication(this IServiceCollection services, bool enable, SSOAuthIdentity jwtOptions)
        {
            if (enable)
            {
                services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
                {
                    options.TokenValidationParameters = new()
                    {
                        ValidateIssuer = true,//Có kiểm tra nhà phát hành không
                        ValidateAudience = false,//Có kiểm tra đối tượng nhận không
                        ValidateLifetime = true,//Có kiểm tra thời gian hết hiệu lực không
                        ValidateIssuerSigningKey = true,//Có kiểm tra khóa ký không
                        ValidIssuer = jwtOptions.Issuer,
                        ValidAudience = jwtOptions.Audience,
                        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.AppSecret)),
                        AudienceValidator = (m, n, z) => { return m != null; },
                        LifetimeValidator = (notBefore, expires, securityToken, validationParameters) => { return true; },
                    };
                    options.Events = new JwtBearerEvents
                    {
                        //OnAuthenticationFailed = context => { 

                        //},
                        //Kích hoạt khi kiểm tra quyền thất bại
                        OnChallenge = context =>
                        {
                            context.HandleResponse();
                            context.Response.ContentType = "application/json";
                            context.Response.StatusCode = StatusCodes.Status200OK;
                            var data = new Result
                            {
                                HttpStatus = HttpStatusCode.Unauthorized,
                                Message = $"Xác thực token thất bại:{context.Error}",   //{context.AuthenticateFailure?.Message}

                            };
                            context.Response.WriteAsync(data.ToJson());
                            return Task.FromResult(0);
                        },
                        OnMessageReceived = context =>
                        {
                            var accessToken = context.Request.Headers["Authorization"].ToString();
                            var path = context.HttpContext.Request.Path;
                            var msgurl = AppSettings.GetConfig("MessageCenter:Hub");
                            if (path.StartsWithSegments(msgurl))
                            {
                                if (string.IsNullOrWhiteSpace(accessToken) && context.Request.Cookies.ContainsKey("accesstoken"))
                                {
                                    var querys = context.Request.Cookies.Where(p => p.Key.Contains("accesstoken")).FirstOrDefault();
                                    accessToken = querys.Value;
                                }
                            }
                            if (!string.IsNullOrWhiteSpace(accessToken) && (path.StartsWithSegments(msgurl)))
                            {
                                context.Token = accessToken;
                            }
                            return Task.CompletedTask;
                        }
                    };
                });
            }
            return services;
        }


        #endregion

        #region SqlSugar
        public static IServiceCollection AddSqlsugarSetup(this IServiceCollection services, IConfiguration configuration)
        {
            // dot-500 (residual dot-499): trước đây config BusinessDB thiếu/sai
            // bị bỏ qua im lặng (ISqlSugarClient không hề được đăng ký, lỗi chỉ
            // lộ khi resolve), entry Enabled=false vẫn được đăng ký, và DBConn
            // null (mọi appsettings hiện hành chỉ có DBName + DefaultConn chứa
            // "{0}", không có DBConn) bị đăng ký nguyên ConnectionString=null.
            // Nay khớp contract của SqlSugarDbContext (Lib.DataBaseSvr): chỉ
            // entry Enabled, DBConn thiếu thì resolve từ DefaultConn/DBName,
            // config không resolve được thì fail rõ FAILOfConfigInit ngay lúc
            // setup — chỉ nêu tên key/ConnId, không bao giờ lộ connection string.
            var BusinessDBConf = configuration?.GetSection("BusinessDB").Get<BusinessDB>();
            if (BusinessDBConf == null || BusinessDBConf.DBConf == null || BusinessDBConf.DBConf.Count == 0
                || string.IsNullOrWhiteSpace(BusinessDBConf.MainDB))
            {
                throw new FailedException(ResponseResultCode.FAILOfConfigInit, "BusinessDB");
            }
            var configConnection = new List<ConnectionConfig>();
            var connIds = new HashSet<string>(StringComparer.Ordinal);
            BusinessDBConf.DBConf.ForEach(option =>
            {
                if (option == null)
                {
                    throw new FailedException(ResponseResultCode.FAILOfConfigInit, "BusinessDB.DBConf");
                }
                if (!option.Enabled)
                {
                    return;
                }
                if (string.IsNullOrWhiteSpace(option.ConnId) || !connIds.Add(option.ConnId))
                {
                    throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"BusinessDB.DBConf.ConnId: {option.ConnId}");
                }
                var dbConn = option.DBConn;
                if (string.IsNullOrWhiteSpace(dbConn))
                {
                    if (string.IsNullOrWhiteSpace(BusinessDBConf.DefaultConn)
                        || string.IsNullOrWhiteSpace(option.DBName)
                        || !BusinessDBConf.DefaultConn.Contains("{0}"))
                    {
                        throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"BusinessDB.DBConf[{option.ConnId}]");
                    }
                    try
                    {
                        dbConn = string.Format(BusinessDBConf.DefaultConn, option.DBName);
                    }
                    catch (FormatException)
                    {
                        throw new FailedException(ResponseResultCode.FAILOfConfigInit, "BusinessDB.DefaultConn");
                    }
                }
                configConnection.Add(new ConnectionConfig()
                {
                    ConfigId = option.ConnId/*.ToLower()*/,
                    ConnectionString = dbConn,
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
            if (configConnection.Count == 0 || !connIds.Contains(BusinessDBConf.MainDB))
            {
                throw new FailedException(ResponseResultCode.FAILOfConfigInit, $"BusinessDB.MainDB: {BusinessDBConf.MainDB}");
            }
            services.AddSingleton<ISqlSugarClient>(o =>
            {
                //Thêm vòng lặp đa thuê bao AOP
                SqlSugarScope sqlSugar = new SqlSugarScope(configConnection);
                configConnection.ForEach(c =>
                {
                    SqlSugarScopeProvider client = sqlSugar.GetConnectionScope(c.ConfigId);
                    //Sự kiện trước mỗi lần thực thi Sql
                    client.Aop.OnLogExecuting = (sql, pars) =>
                    {
                        //var queryString = new KeyValuePair<string, SugarParameter[]>(sql, pars);
                        //if (sql.StartsWith("UPDATE") || sql.StartsWith("INSERT"))
                        //{
                        //    Console.ForegroundColor = ConsoleColor.Blue;
                        //    Console.WriteLine($"==============Thao tác thêm mới/sửa đổi==============");
                        //    Console.WriteLine(ToSqlExplain.GetSql(queryString));
                        //}
                        //if (sql.StartsWith("DELETE"))
                        //{
                        //    Console.ForegroundColor = ConsoleColor.Red;
                        //    Console.WriteLine($"==============Thao tác xóa==============");
                        //}
                        //if (sql.StartsWith("SELECT"))
                        //{
                        //    Console.ForegroundColor = ConsoleColor.Green;
                        //    Console.WriteLine($"==============Thao tác truy vấn==============");
                        //}
                        //Console.WriteLine(ToSqlExplain.GetSql(queryString));
                        //Console.ForegroundColor = ConsoleColor.White;
                    };
                    //Sự kiện sau mỗi lần thực thi Sql
                    client.Aop.OnLogExecuted = (sql, pars) =>
                    {
                        //Thời gian thực thi vượt quá 10 giây
                        if (client.Ado.SqlExecutionTime.TotalSeconds > 5)
                        {
                            Console.WriteLine(sql);
                        }
                    };

                    ////SQL Báo lỗi
                    //client.Aop.OnError = (exp) =>
                    //{
                    //    var data = new Result
                    //    {
                    //        HttpStatus = HttpStatusCode.ServiceUnavailable,
                    //        Message = exp!.Message,
                    //        BusData = exp!.Sql

                    //    };
                    //};
                });
                return sqlSugar;
            });
            return services;
        }


        #endregion

        #region Swagger
        public static IServiceCollection AddSwagger(this IServiceCollection services)
        {
            #region Thêm chú thích swagger
            services.AddSwaggerGen(c =>
            {
                //c.SwaggerDoc("v1", new OpenApiInfo
                //{
                //    Version = "v1",
                //    Title = "OpenHIS Tổng hợp nguồn mở Api"
                //});
                c.IncludeXmlComments(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, $"{AppDomain.CurrentDomain.FriendlyName}.xml"), true);//WebAPI Tệp XML của dự án
                //c.IncludeXmlComments(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "SugarProjectCore.xml"), true);//Tệp XML cần thiết cho các dự án khác

                c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Description = "Value: Bearer {token}",
                    Name = "Authorization",
                    In = ParameterLocation.Header,
                    Type = SecuritySchemeType.ApiKey,
                    Scheme = "Bearer"
                });
                c.AddSecurityRequirement(new OpenApiSecurityRequirement()
                {
                  {
                    new OpenApiSecurityScheme
                    {
                      Reference = new OpenApiReference
                      {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                      },Scheme = "oauth2",Name = "Bearer",In = ParameterLocation.Header,
                    },new List<string>()
                  }
                });
            });
            return services;
            #endregion
        }
        #endregion


        /// <summary>
        /// Thêm nhật ký
        /// </summary>
        /// <param name="services"></param>
        /// <returns></returns>
        public static IServiceCollection AddLibLogging(this IServiceCollection services)
        {
            services.AddLogging(options =>
            {
                options.AddLog4Net("Configs/Log4Net.config");
                options.AddConsole();
            });
            return services;
        }



        /// <summary>
        /// Web Thành phần tùy chỉnh chung
        /// </summary>
        /// <param name="services"></param>
        /// <returns></returns>
        public static IServiceCollection AddWebServiceBase(this IServiceCollection services, IConfiguration config)
        {
            ConfigServiceBase(services, config);
            services.AddDependencyService();
            services.AddSingleton<IHttpContextAccessor, HttpContextAccessor>();
            //HttpContext Thành phần truy cập
            HttpWebHelper.servicesCollection = services;
            services.AddStackExchangeRedisCache(options =>
            {
                // F7: GetConnectionString("RedisConfig:Connection") tra cứu
                // "ConnectionStrings:RedisConfig:Connection" — section này không
                // tồn tại ở bất kỳ appsettings.json nào nên luôn trả null, khiến
                // RedisCache.Configuration = null và SessionMiddleware log fail
                // "Error closing the session" mỗi request chạm session. Đọc đúng
                // key đã có sẵn "RedisConfig:Connection" (launcher set qua env
                // RedisConfig__Connection, cùng key RedisHelper/TokenStore dùng).
                options.Configuration = config["RedisConfig:Connection"];
                options.InstanceName = "OpenhisInstance";
            });

            return services;
        }

        /// <summary>
        /// Giao diện thành phần tùy chỉnh chung
        /// </summary>
        /// <param name="services"></param>
        /// <param name="config"></param>
        /// <returns></returns>
        public static IServiceCollection AddCorsService(this IServiceCollection services)
        {
            //Cấu hình dịch vụ liên miền
            // NX31-A5 (2): như WebAPI.Manage — bỏ .AllowAnyOrigin() đi kèm WithOrigins
            // (mâu thuẫn: allowlist trong CorsWithOrigins thành code chết). Chỉ
            // allowlist trong config có hiệu lực; dùng bởi HIS.BaseAPI (7001).
            services.AddCors(options =>
            {
                options.AddPolicy("Cors", p =>
                {
                    p.WithOrigins(ConfigInitHelper.SysConfig.CorsWithOrigins!.Split(','))
                    .AllowAnyMethod()
                    .AllowAnyHeader();

                });
            });
            return services;
        }
        public static IServiceCollection AddInterfaceServiceBase(this IServiceCollection services, IConfiguration config)
        {
            ConfigServiceBase(services, config);

            services.AddLibLogging();
            services.AddHttpContextAccessor();
            services.AddDependencyService();
            return services;
        }



        #region private
        private static IServiceCollection ConfigServiceBase(this IServiceCollection services, IConfiguration config)
        {
            #region Cấu hình toàn cục
            ConfigInitHelper.DbConfig = config.GetSection("BusinessDB").Get<BusinessDB>();
            ConfigInitHelper.SysConfig = config.GetSection("BusinessConfig").Get<BusinessConfig>();
            ConfigInitHelper.AccessSetting = config.GetSection("BusinessConfig").Get<AccessConfig>();
            services.AddSingleton(new RedisHelper(config.GetSection("RedisConfig")));
            services.AddSingleton(new AppSettings(config));
            #endregion
            return services;
        }
        #endregion

        #region Tạm dừng sử dụng
        public static IServiceCollection AddSqlsugarBaseDB(this IServiceCollection services, IConfiguration configuration)
        {
            if (string.IsNullOrWhiteSpace(ConfigInitHelper.DbConfig!.DefaultConn) && ConfigInitHelper.DbConfig.DBConf.Count > 0)
            {
                return services;
            }
            var dbMain = ConfigInitHelper.DbConfig.DBConf.FirstOrDefault();
            //Đăng ký SqlSugar
            services.AddSingleton<ISqlSugarClient>(s =>
            {
                SqlSugarScope sqlSugar = new SqlSugarScope(new ConnectionConfig()
                {
                    DbType = SqlSugar.DbType.SqlServer,
                    ConnectionString = string.Format(ConfigInitHelper.DbConfig.DefaultConn ?? "", dbMain!.DBName),
                    IsAutoCloseConnection = true,
                    ConfigId = dbMain!.ConnId ?? "1"
                },
               db =>
               {
                   //Cấu hình tham số đơn lệ, có hiệu lực với mọi ngữ cảnh
                   db.Aop.OnLogExecuting = (sql, pars) =>
                   {
                       //Lấy đối tượng phạm vi IOC
                       var appServive = s.GetService<IHttpContextAccessor>();
                       var obj = appServive?.HttpContext?.RequestServices.GetService<ILogger>();
                       Console.WriteLine("AOP" + obj!.GetHashCode());
                   };
               });
                return sqlSugar;
            });
            //Cơ sở dữ liệu nghiệp vụ được thêm động, chỉ cần inject cơ sở dữ liệu chính là đủ
            return services;
        }

        #region IOC
        /// <summary>
        /// Inject tầng dịch vụ
        /// </summary>
        /// <param name="services"></param>
        /// <param name="assemblyString">Tên assembly (dùng khi tải assembly bằng reflection)</param>
        /// <param name="endsWithName">Chuẩn hóa tên kết thúc của lớp tầng dịch vụ, mặc định kết thúc bằng Service, không phân biệt chữ hoa chữ thường</param>
        /// <returns></returns>
        public static IServiceCollection ServiceInjection(this IServiceCollection services, string assemblyString = "", string endsWithName = "")
        {
            if (string.IsNullOrWhiteSpace(assemblyString) || string.IsNullOrWhiteSpace(endsWithName))
            {
                var dic = services.BuildServiceProvider().GetService<IOptions<DependencyInjectionConfigure>>();
                if (dic != null && dic.Value != null)
                {
                    assemblyString = string.IsNullOrWhiteSpace(assemblyString) ? dic.Value.ServiceAssemblyName : assemblyString;
                    endsWithName = string.IsNullOrWhiteSpace(endsWithName) ? dic.Value.ServiceEndsWith : endsWithName;
                }
                endsWithName = string.IsNullOrWhiteSpace(endsWithName) ? "Service" : endsWithName;
            }
            if (string.IsNullOrWhiteSpace(assemblyString))
            {
                return services;
            }
            try
            {
                var serviceAssembly = Assembly.Load(assemblyString);
                var serviceList = serviceAssembly.GetTypes().Where(t => t.IsClass && !t.IsAbstract && !t.IsGenericType && t.Name.EndsWith(endsWithName, StringComparison.OrdinalIgnoreCase)).ToList();
                foreach (var type in serviceList)
                {
                    var interFaceList = type.GetInterfaces();
                    if (interFaceList.Any())
                    {
                        foreach (var i in interFaceList)
                        {
                            services.AddScoped(i, type);
                        }
                        //services.AddScoped(interFaceList.Where(p => p.Name.EndsWith(endsWithName, StringComparison.OrdinalIgnoreCase)).FirstOrDefault(), type);
                    }
                }
            }
            catch (Exception)
            {

            }
            return services;
        }

        /// <summary>
        /// Inject tầng kho
        /// </summary>
        /// <param name="services"></param>
        /// <param name="assemblyString">Tên assembly (dùng khi tải assembly bằng reflection)</param>
        /// <param name="endsWithName">Chuẩn hóa tên kết thúc của lớp tầng kho, mặc định kết thúc bằng Repository, không phân biệt chữ hoa chữ thường</param>
        /// <returns></returns>
        public static IServiceCollection RepositoryInjection(this IServiceCollection services, string assemblyString = "", string endsWithName = "")
        {
            if (string.IsNullOrWhiteSpace(assemblyString) || string.IsNullOrWhiteSpace(endsWithName))
            {
                var dic = services.BuildServiceProvider().GetService<IOptions<DependencyInjectionConfigure>>();
                if (dic != null && dic.Value != null)
                {
                    assemblyString = string.IsNullOrWhiteSpace(assemblyString) ? dic.Value.RepositoryAssemblyName : assemblyString;
                    endsWithName = string.IsNullOrWhiteSpace(endsWithName) ? dic.Value.RepositoryEndsWith : endsWithName;
                }
                endsWithName = string.IsNullOrWhiteSpace(endsWithName) ? "Repository" : endsWithName;
            }
            if (string.IsNullOrWhiteSpace(assemblyString))
            {
                return services;
            }

            var serviceAssembly = Assembly.Load(assemblyString);
            var repositoryList = serviceAssembly.GetTypes().Where(t => t.IsClass && !t.IsAbstract && !t.IsGenericType && t.Name.EndsWith(endsWithName, StringComparison.OrdinalIgnoreCase)).ToList();
            foreach (var type in repositoryList)
            {
                var interFaceList = type.GetInterfaces();
                if (interFaceList.Any())
                {
                    services.AddScoped(interFaceList.FirstOrDefault(p => p.Name.EndsWith(endsWithName, StringComparison.OrdinalIgnoreCase)), type);
                }
            }
            return services;
        }

        #endregion
        #endregion
    }
}