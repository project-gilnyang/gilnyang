#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/99f0c7fe1e4b68772304ffbe20e1d6be6d91fe87a285c6161a95e1757e7d8636/contract';
import endContract from '../../snapshots/99f0c7fe1e4b68772304ffbe20e1d6be6d91fe87a285c6161a95e1757e7d8636/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d29e86dd643209db9a5517d9d37a1bc981a3659be20846011d72df6799b6d8ad/contract';
import startContract from '../../snapshots/d29e86dd643209db9a5517d9d37a1bc981a3659be20846011d72df6799b6d8ad/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.alterColumnType({
        schema: 'public',
        table: 'cat_analyses',
        column: 'suggested_name',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'cat_analyses',
        column: 'suggested_note',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'cats',
        column: 'name',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'cats',
        column: 'note',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'invite_codes',
        column: 'memo',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'maintenance_settings',
        column: 'message',
        type: 'text',
        operationClass: 'widening',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'notifications',
        column: 'target_name',
        type: 'text',
        operationClass: 'widening',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
