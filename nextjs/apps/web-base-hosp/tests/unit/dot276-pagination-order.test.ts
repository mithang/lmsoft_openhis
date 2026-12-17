import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-276: helper phan trang Base/OR/MRMS bo qua pagination.sidx nen luoi
// "CreateTime desc" chay ORDER BY (SELECT NULL) / khong ORDER BY -> dong
// nhay trang khi CreateTime trung. Khoa: ap sidx da validate + khoa chinh
// lam khoa phu o ca 3 helper.
const root = join(process.cwd(), '..', '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-276 sap xep phan trang backend', () => {
  it('Base QueryWithPage ap sidx + khoa phu, khong con ORDER BY (SELECT NULL) cung', () => {
    const repo = read(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/RepositoryBase.cs',
    );
    const svc = read(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DmnServiceBase.cs',
    );
    expect(repo).toContain('PagedOrder.BuildSuffix<TQ>(pageSql, pagination)');
    expect(repo).toContain('PagedOrder.BuildEntityOrder<TEntity>(pagination)');
    expect(svc).toContain('PagedOrder.BuildSuffix<TQ>(pageSql, pagination)');
    expect(svc).not.toContain('ORDER BY (SELECT NULL)');
  });

  it('OR/MRMS QueryWithPage + FindList ap sidx + khoa phu', () => {
    const orRepo = read('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/RepositoryBase.cs');
    const orSvc = read('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/DmnServiceBase.cs');
    const mrms = read(
      'Newtouch.HIS.MRMS/Newtouch.MRMS.Infrastructure/Infrastructure/RepositoryBase.cs',
    );
    expect(orRepo).toContain('OrPagedOrder.Build<TRes>(sql, pagination)');
    expect(orSvc).toContain('OrPagedOrder.Build<TRes>(sql, pagination)');
    expect(mrms).toContain('MrmsPagedOrder.Build<T>(pagination)');
    expect(mrms).toContain('MrmsPagedOrder.PrimaryKeyColumn<TRes>()');
  });
});
