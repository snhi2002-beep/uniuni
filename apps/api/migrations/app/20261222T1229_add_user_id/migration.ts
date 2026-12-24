#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/25f88c4650e1245655994b08e61b3d84975321e44a8c8f50d304d926b067758b/contract';
import endContract from '../../snapshots/25f88c4650e1245655994b08e61b3d84975321e44a8c8f50d304d926b067758b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/646333a2800c387ec5519c940a248129f6080c3078fcd6beadb69645d9446c1f/contract';
import startContract from '../../snapshots/646333a2800c387ec5519c940a248129f6080c3078fcd6beadb69645d9446c1f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'Post',
        column: 'userId',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
