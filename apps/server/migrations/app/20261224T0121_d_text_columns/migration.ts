#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/ad81c631773730c661d6f7b3364b4197dae94c8799a1355879becc6bb73ab562/contract';
import startContract from '../../snapshots/ad81c631773730c661d6f7b3364b4197dae94c8799a1355879becc6bb73ab562/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d29e86dd643209db9a5517d9d37a1bc981a3659be20846011d72df6799b6d8ad/contract';
import endContract from '../../snapshots/d29e86dd643209db9a5517d9d37a1bc981a3659be20846011d72df6799b6d8ad/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.alterColumnType({
        schema: 'public',
        table: 'care_memos',
        column: 'content',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'feeding_sos',
        column: 'memo',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'feeding_spots',
        column: 'alias',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'feeding_spots',
        column: 'memo',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'guardian_applications',
        column: 'intro',
        type: 'text',
        operationClass: 'widening',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
