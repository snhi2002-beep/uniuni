#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3007e0b6ae78778eac1a5858999f2612dd5d5ac4933999b4c3fb9982258fced4/contract';
import endContract from '../../snapshots/3007e0b6ae78778eac1a5858999f2612dd5d5ac4933999b4c3fb9982258fced4/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4b4aa77b79fafc28d04abb9ed1ec3e4ad0458e831ad8b13eef3117b12ed9d660/contract';
import startContract from '../../snapshots/4b4aa77b79fafc28d04abb9ed1ec3e4ad0458e831ad8b13eef3117b12ed9d660/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('imageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
