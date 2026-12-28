/**
 * Registry 9 module nghiệp vụ của app mobile (1 app, module theo portal — plan §3.3).
 * Mỗi module là SHELL cho tới khi blocker của nó được mở khóa (xem từng file
 * `src/features/<portal>/module.ts`). Không mock dữ liệu nghiệp vụ.
 */
import type { BlockKind } from './blocked';
import { baseModule } from '../features/base/module';
import { cisModule } from '../features/cis/module';
import { emrModule } from '../features/emr/module';
import { herpModule } from '../features/herp/module';
import { mrmsModule } from '../features/mrms/module';
import { mrqcModule } from '../features/mrqc/module';
import { orModule } from '../features/or/module';
import { pdsModule } from '../features/pds/module';
import { settModule } from '../features/sett/module';

export type ModuleStatus = 'DONE' | 'SHELL' | 'BLOCKED';

export const MODULE_STATUS_LABEL: Record<ModuleStatus, string> = {
  DONE: 'Đã dùng được',
  SHELL: 'Chưa dùng được',
  BLOCKED: 'Đang bị chặn',
} as const;

export interface FeatureModule {
  id: string;
  name: string;
  shortName: string;
  /**
   * Port web .NET gốc (để đối chiếu với plan §2). Optional: module
   * nào Web MVC đã được Next.js thay thế (Base HOSP, X-34 r173)
   * thì bỏ field này thay vì giữ cổng chết.
   */
  dotNetPort?: number;
  /** Port API .NET riêng của portal (nếu có). */
  apiPort: number;
  status: ModuleStatus;
  blockedKind: BlockKind;
  summary: string;
  unlock: string;
  /** Các chức năng dự kiến (chưa làm được — hiển thị kèm trạng thái chặn). */
  actions: string[];
}

/** Thứ tự hiển thị: theo giá trị mobile cao nhất (plan §4-b3: CIS/PDS/Herp/EMR trước). */
export const FEATURE_MODULES: FeatureModule[] = [
  cisModule,
  pdsModule,
  herpModule,
  emrModule,
  mrmsModule,
  orModule,
  mrqcModule,
  settModule,
  baseModule,
] as const;

export function getFeatureModule(id: string): FeatureModule | undefined {
  return FEATURE_MODULES.find((m) => m.id === id);
}
