#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4ae83d38431ae11dc055aba76df4288d1f964bdd7c6b0f1b51f72b168551c033/contract';
import endContract from '../../snapshots/4ae83d38431ae11dc055aba76df4288d1f964bdd7c6b0f1b51f72b168551c033/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d9ba4b33ae43002831f9d0aa5b20308d54f8a98ba429d16d5529de41f9189b7d/contract';
import startContract from '../../snapshots/d9ba4b33ae43002831f9d0aa5b20308d54f8a98ba429d16d5529de41f9189b7d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'Message',
        column: 'senderName',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
