/**
 * Registry 9 module nghiệp vụ của app mobile (1 app, module theo portal — plan §3.3).
 * Mỗi module là SHELL cho tới khi blocker của nó được mở khóa (xem từng file
 * `src/features/<portal>/module.ts`). Không mock dữ liệu nghiệp vụ.
 */
import type { BlockKind } from './blocked.js';
import { baseModule } from '../features/base/module.js';
import { cisModule } from '../features/cis/module.js';
import { emrModule } from '../features/emr/module.js';
import { herpModule } from '../features/herp/module.js';
import { mrmsModule } from '../features/mrms/module.js';
import { mrqcModule } from '../features/mrqc/module.js';
import { orModule } from '../features/or/module.js';
import { pdsModule } from '../features/pds/module.js';
import { settModule } from '../features/sett/module.js';

export type ModuleStatus = 'DONE' | 'SHELL' | 'BLOCKED';

export interface FeatureModule {
  id: string;
  name: string;
  shortName: string;
  /** Port web .NET gốc (để đối chiếu với plan §2). */
  dotNetPort: number;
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
