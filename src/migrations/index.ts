import * as migration_20261126_160553_initial from './20261126_160553_initial';
import * as migration_20261126_175741_specialists from './20261126_175741_specialists';
import * as migration_20261216_082315_client_edits from './20261216_082315_client_edits';

export const migrations = [
  {
    up: migration_20261126_160553_initial.up,
    down: migration_20261126_160553_initial.down,
    name: '20261126_160553_initial',
  },
  {
    up: migration_20261126_175741_specialists.up,
    down: migration_20261126_175741_specialists.down,
    name: '20261126_175741_specialists',
  },
  {
    up: migration_20261216_082315_client_edits.up,
    down: migration_20261216_082315_client_edits.down,
    name: '20261216_082315_client_edits'
  },
];
