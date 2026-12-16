#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/20061b55ff887cbddd7e7ea5db940cb67ff30d0887a2584eb5b8b1a0a8c98218/contract';
import endContract from '../../snapshots/20061b55ff887cbddd7e7ea5db940cb67ff30d0887a2584eb5b8b1a0a8c98218/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/64d4b64f45a5eed5da75f456d92729b2412d5c23b7d6f01bafaa8bdb542016de/contract';
import startContract from '../../snapshots/64d4b64f45a5eed5da75f456d92729b2412d5c23b7d6f01bafaa8bdb542016de/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'admins',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('email', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('password_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'care_logs',
        columns: [
          col('care_date', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('fed_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('fed_by_type', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('fed_by_user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('spot_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'care_logs_fed_by_type_check_e03f37cc',
            sql`"fed_by_type" IN ('OWNER', 'SOS_NEIGHBOR')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'care_memos',
        columns: [
          col('author_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('content', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('memo_date', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('spot_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'cat_analyses',
        columns: [
          col('art_bg_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('body_bg_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('cutout_image_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('expires_at', 'timestamptz(6)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`gen_random_uuid()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('image_hash', 'character(64)', {
            notNull: true,
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 64 } },
          }),
          col('is_field_verified', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('source_image_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'character varying', {
            notNull: true,
            default: lit('PROCESSING'),
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('suggested_attribute', 'character varying(10)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('suggested_coat_code', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('suggested_ear_cut', 'character varying(10)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('suggested_name', 'character varying(12)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 12 } },
          }),
          col('suggested_note', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('used_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'cat_analyses_status_check_53cbf571',
            sql`"status" IN ('PROCESSING', 'SUCCEEDED', 'FAILED_RECOGNITION', 'FAILED_ERROR')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'cat_cares',
        columns: [
          col('cat_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'cats',
        columns: [
          col('analysis_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('art_bg_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('attribute', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('author_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('body_bg_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('care_count', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('catalog_no', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('coat_code', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('cutout_image_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('deleted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('ear_cut', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('hidden_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('hidden_by_admin_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('image_hash', 'character(64)', {
            notNull: true,
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 64 } },
          }),
          col('is_emergency', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_field_verified', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_hidden_by_admin', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_rare', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('lat', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('lng', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('name', 'character varying(12)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 12 } },
          }),
          col('note', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('region_name', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'cats_attribute_check_8f1816ac',
            sql`"attribute" IN ('SUN', 'FOREST', 'WATER', 'MOON')`,
          ),
          checkExpression(
            'cats_ear_cut_check_17c71ae9',
            sql`"ear_cut" IN ('NONE', 'YES', 'UNKNOWN')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'feeding_sos',
        columns: [
          col('accepted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('accepted_by_user_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('close_reason', 'character varying', { codecRef: { codecId: 'pg/varchar@1' } }),
          col('closed_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('completed_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('memo', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('requester_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('spot_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'character varying', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('target_date', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('time_slot', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('time_slot_notified_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'feeding_sos_close_reason_check_f07aae26',
            sql`"close_reason" IN ('OWNER_CLOSED', 'SPOT_DELETED', 'ADMIN_ACTION')`,
          ),
          checkExpression(
            'feeding_sos_status_check_3a0a963b',
            sql`"status" IN ('OPEN', 'ACCEPTED', 'COMPLETED', 'CLOSED', 'EXPIRED')`,
          ),
          checkExpression(
            'feeding_sos_time_slot_check_1de3ecbd',
            sql`"time_slot" IN ('MORNING', 'AFTERNOON', 'EVENING', 'ANY')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'feeding_spot_images',
        columns: [
          col('deleted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('image_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sort_order', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('spot_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'feeding_spot_images_sort_order_range_42c4c846',
            sql`sort_order BETWEEN 1 AND 3`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'feeding_spots',
        columns: [
          col('address', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('alias', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('author_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('deleted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('hidden_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('hidden_by_admin_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_hidden_by_admin', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('lat', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('lng', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('memo', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('region_name', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('total_feed_count', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'guardian_application_images',
        columns: [
          col('application_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('image_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sort_order', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'guardian_application_images_sort_order_range_ed53f757',
            sql`sort_order BETWEEN 1 AND 5`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'guardian_application_neighborhoods',
        columns: [
          col('application_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lat', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('lng', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('region_code', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('region_name', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('slot', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'guardian_application_neighborhoods_slot_range_80817b0e',
            sql`slot IN (1, 2)`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'guardian_applications',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('intro', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('reviewed_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('reviewed_by_admin_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'character varying', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'guardian_applications_status_check_56005a61',
            sql`"status" IN ('PENDING', 'APPROVED', 'REJECTED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'invite_codes',
        columns: [
          col('code', 'character varying(16)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 16 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('issuer_admin_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('issuer_type', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('issuer_user_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('memo', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('revoked_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('status', 'character varying', {
            notNull: true,
            default: lit('UNUSED'),
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('used_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('used_by_user_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'invite_codes_issuer_match_fd12bf5d',
            sql`(issuer_type = 'USER' AND issuer_user_id IS NOT NULL AND issuer_admin_id IS NULL AND status <> 'REVOKED') OR (issuer_type = 'ADMIN' AND issuer_admin_id IS NOT NULL AND issuer_user_id IS NULL)`,
          ),
          checkExpression(
            'invite_codes_issuer_type_check_3833cbd0',
            sql`"issuer_type" IN ('USER', 'ADMIN')`,
          ),
          checkExpression(
            'invite_codes_status_check_6ed7ebf6',
            sql`"status" IN ('UNUSED', 'USED', 'REVOKED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'maintenance_settings',
        columns: [
          col('end_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'int2', { notNull: true, default: lit(1), codecRef: { codecId: 'pg/int2@1' } }),
          col('is_active', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('message', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('start_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('updated_by_admin_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('maintenance_settings_single_row_7faf435e', sql`id = 1`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'notice_reads',
        columns: [
          col('notice_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('read_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'notice_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'notices',
        columns: [
          col('content', 'character varying(2000)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2000 } },
          }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('created_by_admin_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('deleted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('title', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'notifications',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_read', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('target_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('target_name', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('target_type', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('title', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('type', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_neighborhoods',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lat', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('lng', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('locked_until', 'timestamptz(6)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('region_code', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('region_name', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('slot', 'int2', { notNull: true, codecRef: { codecId: 'pg/int2@1' } }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('user_neighborhoods_slot_range_80817b0e', sql`slot IN (1, 2)`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('invite_code_issued_count', 'int2', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int2@1' },
          }),
          col('next_catalog_no', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('nickname', 'character varying(10)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
          col('profile_image_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('promoted_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('promotion_type', 'character varying', { codecRef: { codecId: 'pg/varchar@1' } }),
          col('provider', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('push_enabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('role', 'character varying', {
            notNull: true,
            default: lit('BUTLER'),
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('social_id', 'character varying(128)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 128 } },
          }),
          col('status', 'character varying', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/varchar@1' },
          }),
          col('suspended_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('withdrawn_at', 'timestamptz(6)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'users_invite_code_issued_count_range_988c4962',
            sql`invite_code_issued_count BETWEEN 0 AND 3`,
          ),
          checkExpression(
            'users_promotion_type_check_722db28f',
            sql`"promotion_type" IN ('INVITE_CODE', 'EVIDENCE')`,
          ),
          checkExpression(
            'users_role_check_b4687638',
            sql`"role" IN ('BUTLER', 'GUARDIAN_BUTLER')`,
          ),
          checkExpression(
            'users_status_check_67616b80',
            sql`"status" IN ('ACTIVE', 'SUSPENDED', 'WITHDRAWN')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'web_push_subscriptions',
        columns: [
          col('auth', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('endpoint', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('p256dh', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'withdrawn_rejoin_blocks',
        columns: [
          col('created_at', 'timestamptz(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('expires_at', 'timestamptz(6)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 6 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('rejoin_block_hash', 'character(64)', {
            notNull: true,
            codecRef: { codecId: 'sql/char@1', typeParams: { length: 64 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'admins',
        constraint: 'admins_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'care_logs',
        constraint: 'care_logs_spot_id_care_date_key',
        columns: ['spot_id', 'care_date'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'care_memos',
        constraint: 'care_memos_spot_id_memo_date_key',
        columns: ['spot_id', 'memo_date'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'cat_cares',
        constraint: 'cat_cares_user_id_cat_id_key',
        columns: ['user_id', 'cat_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'cats',
        constraint: 'cats_author_id_catalog_no_key',
        columns: ['author_id', 'catalog_no'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'guardian_application_neighborhoods',
        constraint: 'guardian_application_neighborhoods_application_id_region_code_k',
        columns: ['application_id', 'region_code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'guardian_application_neighborhoods',
        constraint: 'guardian_application_neighborhoods_application_id_slot_key',
        columns: ['application_id', 'slot'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'invite_codes',
        constraint: 'invite_codes_code_key',
        columns: ['code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user_neighborhoods',
        constraint: 'user_neighborhoods_user_id_region_code_key',
        columns: ['user_id', 'region_code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user_neighborhoods',
        constraint: 'user_neighborhoods_user_id_slot_key',
        columns: ['user_id', 'slot'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'web_push_subscriptions',
        constraint: 'web_push_subscriptions_endpoint_key',
        columns: ['endpoint'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'withdrawn_rejoin_blocks',
        constraint: 'withdrawn_rejoin_blocks_rejoin_block_hash_key',
        columns: ['rejoin_block_hash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'cat_analyses',
        index: 'idx_cat_analyses_expires_7fd3d155',
        columns: ['expires_at'],
        extras: { where: sql`used_at IS NULL` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'cats',
        index: 'idx_cats_image_hash',
        columns: ['image_hash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'cats',
        index: 'idx_cats_location_6006338a',
        columns: ['lat', 'lng'],
        extras: { where: sql`deleted_at IS NULL AND is_hidden_by_admin = FALSE` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'cats',
        index: 'idx_cats_visible_d2793e3e',
        expression: sql`created_at DESC`,
        extras: { where: sql`deleted_at IS NULL AND is_hidden_by_admin = FALSE` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'cats',
        index: 'uq_cats_analysis_id_251364e5',
        columns: ['analysis_id'],
        extras: { where: sql`analysis_id IS NOT NULL`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'feeding_sos',
        index: 'idx_feeding_sos_status_date',
        columns: ['status', 'target_date'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'feeding_sos',
        index: 'uq_feeding_sos_active_per_spot_509206f1',
        columns: ['spot_id'],
        extras: { where: sql`status IN ('OPEN', 'ACCEPTED')`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'feeding_spots',
        index: 'idx_feeding_spots_author',
        columns: ['author_id', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'feeding_spots',
        index: 'idx_feeding_spots_geo_7087cea9',
        expression: sql`(ST_MakePoint(lng, lat)::geography)`,
        extras: { type: 'gist' },
      }),
      this.createIndex({
        schema: 'public',
        table: 'feeding_spots',
        index: 'idx_feeding_spots_location_6006338a',
        columns: ['lat', 'lng'],
        extras: { where: sql`deleted_at IS NULL AND is_hidden_by_admin = FALSE` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'guardian_applications',
        index: 'uq_guardian_applications_pending_9c2d2be2',
        columns: ['user_id'],
        extras: { where: sql`status = 'PENDING'`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'invite_codes',
        index: 'idx_invite_codes_issuer_user_8534caac',
        columns: ['issuer_user_id'],
        extras: { where: sql`issuer_user_id IS NOT NULL` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'notices',
        index: 'idx_notices_active_created_d623aecb',
        expression: sql`created_at DESC`,
        extras: { where: sql`deleted_at IS NULL` },
      }),
      this.createIndex({
        schema: 'public',
        table: 'notifications',
        index: 'idx_notifications_user_created_34496d8f',
        expression: sql`user_id, created_at DESC`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_neighborhoods',
        index: 'idx_user_neighborhoods_geo_7087cea9',
        expression: sql`(ST_MakePoint(lng, lat)::geography)`,
        extras: { type: 'gist' },
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'idx_users_status',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'uq_users_nickname_5c3b788e',
        columns: ['nickname'],
        extras: { where: sql`nickname IS NOT NULL`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'users',
        index: 'uq_users_social_c26e0f28',
        columns: ['provider', 'social_id'],
        extras: { where: sql`provider IS NOT NULL AND social_id IS NOT NULL`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'web_push_subscriptions',
        index: 'idx_web_push_subscriptions_user_id',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'withdrawn_rejoin_blocks',
        index: 'idx_withdrawn_rejoin_blocks_expires',
        columns: ['expires_at'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'care_logs',
        foreignKey: {
          name: 'care_logs_spot_id_fkey',
          columns: ['spot_id'],
          references: { schema: 'public', table: 'feeding_spots', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'care_logs',
        foreignKey: {
          name: 'care_logs_fed_by_user_id_fkey',
          columns: ['fed_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'care_memos',
        foreignKey: {
          name: 'care_memos_spot_id_fkey',
          columns: ['spot_id'],
          references: { schema: 'public', table: 'feeding_spots', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'care_memos',
        foreignKey: {
          name: 'care_memos_author_id_fkey',
          columns: ['author_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cat_analyses',
        foreignKey: {
          name: 'cat_analyses_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cat_cares',
        foreignKey: {
          name: 'cat_cares_cat_id_fkey',
          columns: ['cat_id'],
          references: { schema: 'public', table: 'cats', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cat_cares',
        foreignKey: {
          name: 'cat_cares_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cats',
        foreignKey: {
          name: 'cats_analysis_id_fkey',
          columns: ['analysis_id'],
          references: { schema: 'public', table: 'cat_analyses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cats',
        foreignKey: {
          name: 'cats_author_id_fkey',
          columns: ['author_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cats',
        foreignKey: {
          name: 'cats_hidden_by_admin_id_fkey',
          columns: ['hidden_by_admin_id'],
          references: { schema: 'public', table: 'admins', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feeding_sos',
        foreignKey: {
          name: 'feeding_sos_accepted_by_user_id_fkey',
          columns: ['accepted_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feeding_sos',
        foreignKey: {
          name: 'feeding_sos_requester_id_fkey',
          columns: ['requester_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feeding_sos',
        foreignKey: {
          name: 'feeding_sos_spot_id_fkey',
          columns: ['spot_id'],
          references: { schema: 'public', table: 'feeding_spots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feeding_spot_images',
        foreignKey: {
          name: 'feeding_spot_images_spot_id_fkey',
          columns: ['spot_id'],
          references: { schema: 'public', table: 'feeding_spots', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feeding_spots',
        foreignKey: {
          name: 'feeding_spots_author_id_fkey',
          columns: ['author_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'feeding_spots',
        foreignKey: {
          name: 'feeding_spots_hidden_by_admin_id_fkey',
          columns: ['hidden_by_admin_id'],
          references: { schema: 'public', table: 'admins', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'guardian_application_images',
        foreignKey: {
          name: 'guardian_application_images_application_id_fkey',
          columns: ['application_id'],
          references: { schema: 'public', table: 'guardian_applications', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'guardian_application_neighborhoods',
        foreignKey: {
          name: 'guardian_application_neighborhoods_application_id_fkey',
          columns: ['application_id'],
          references: { schema: 'public', table: 'guardian_applications', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'guardian_applications',
        foreignKey: {
          name: 'guardian_applications_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'guardian_applications',
        foreignKey: {
          name: 'guardian_applications_reviewed_by_admin_id_fkey',
          columns: ['reviewed_by_admin_id'],
          references: { schema: 'public', table: 'admins', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'invite_codes',
        foreignKey: {
          name: 'invite_codes_issuer_admin_id_fkey',
          columns: ['issuer_admin_id'],
          references: { schema: 'public', table: 'admins', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'invite_codes',
        foreignKey: {
          name: 'invite_codes_issuer_user_id_fkey',
          columns: ['issuer_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'invite_codes',
        foreignKey: {
          name: 'invite_codes_used_by_user_id_fkey',
          columns: ['used_by_user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'maintenance_settings',
        foreignKey: {
          name: 'maintenance_settings_updated_by_admin_id_fkey',
          columns: ['updated_by_admin_id'],
          references: { schema: 'public', table: 'admins', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notice_reads',
        foreignKey: {
          name: 'notice_reads_notice_id_fkey',
          columns: ['notice_id'],
          references: { schema: 'public', table: 'notices', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notice_reads',
        foreignKey: {
          name: 'notice_reads_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notices',
        foreignKey: {
          name: 'notices_created_by_admin_id_fkey',
          columns: ['created_by_admin_id'],
          references: { schema: 'public', table: 'admins', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'notifications',
        foreignKey: {
          name: 'notifications_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_neighborhoods',
        foreignKey: {
          name: 'user_neighborhoods_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'web_push_subscriptions',
        foreignKey: {
          name: 'web_push_subscriptions_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
