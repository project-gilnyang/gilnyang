#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/20061b55ff887cbddd7e7ea5db940cb67ff30d0887a2584eb5b8b1a0a8c98218/contract';
import startContract from '../../snapshots/20061b55ff887cbddd7e7ea5db940cb67ff30d0887a2584eb5b8b1a0a8c98218/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ad81c631773730c661d6f7b3364b4197dae94c8799a1355879becc6bb73ab562/contract';
import endContract from '../../snapshots/ad81c631773730c661d6f7b3364b4197dae94c8799a1355879becc6bb73ab562/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.alterColumnType({
        schema: 'public',
        table: 'notices',
        column: 'content',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'notices',
        column: 'title',
        type: 'text',
        operationClass: 'widening',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
