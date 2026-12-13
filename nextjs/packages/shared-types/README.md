# @his-next/shared-types

Type + enum + Zod schema dùng chung Web/Mobile. **Chỉ type những gì kiểm chứng
được từ code .NET thật** — mỗi file ghi rõ nguồn (đường dẫn trong
`openhis-core`). Chỗ chưa rõ ghi `TODO` + nguồn cần kiểm tra, không đoán.

Nguồn đã kiểm chứng (2026-12-11, HEAD `20ebf66e`):

- `Request<T>` / `RequestBase` / `BusResult<T>` / `ResponseResultCode` /
  `Pagination` / `OLPagination` / `PageResponseRow` — `Newtouch.HIS.Lib/.../Model/Interface/`
- `LoginBO`, `SysUserVEntity`, `SysOrgVo`, `SysDepartmentEntity`, `SysUserVO`,
  `QueryParamsBase` — `Newtouch.HIS.Center/NewtouchHIS.Base.Domain/`
- `OperatorModel` — `Newtouch.HIS.Lib/.../Model/Authentication/OperatorModel.cs`
- `MenuAuthRequest` — `Newtouch.HIS.SSO/HIS.BaseAPI/Models/System/`
- Endpoint: `POST api/login/CheckPwd`, `BuildLoginStatusOpr`, `GetUserInfo`,
  `POST api/organize/OrgList|GetsysDepartList`, `POST api/sysuser/GetSysUserPage`,
  `POST api/system/GetMenuList` — `HIS.BaseAPI/Controllers/`.
