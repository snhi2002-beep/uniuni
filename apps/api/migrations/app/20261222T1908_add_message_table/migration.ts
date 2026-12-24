#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/25f88c4650e1245655994b08e61b3d84975321e44a8c8f50d304d926b067758b/contract';
import startContract from '../../snapshots/25f88c4650e1245655994b08e61b3d84975321e44a8c8f50d304d926b067758b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d9ba4b33ae43002831f9d0aa5b20308d54f8a98ba429d16d5529de41f9189b7d/contract';
import endContract from '../../snapshots/d9ba4b33ae43002831f9d0aa5b20308d54f8a98ba429d16d5529de41f9189b7d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Message',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('receiverId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('senderId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
