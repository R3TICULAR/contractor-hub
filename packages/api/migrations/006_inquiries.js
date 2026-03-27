/**
 * Migration 006: inquiries and inquiry_replies tables with all indexes.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.createTable('inquiries', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    consumer_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
    },
    contractor_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
    },
    listing_id: {
      type: 'uuid',
      references: 'listings(id)',
    },
    message: { type: 'text', notNull: true },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.createIndex('inquiries', ['contractor_id', 'created_at'], {
    name: 'inquiries_contractor_idx',
    order: { created_at: 'DESC' },
  });

  pgm.createIndex('inquiries', ['consumer_id', 'contractor_id', 'created_at'], {
    name: 'inquiries_consumer_contractor_24h',
  });

  pgm.createTable('inquiry_replies', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    inquiry_id: {
      type: 'uuid',
      notNull: true,
      references: 'inquiries(id)',
      onDelete: 'CASCADE',
    },
    sender_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
    },
    message: { type: 'text', notNull: true },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.dropTable('inquiry_replies');
  pgm.dropTable('inquiries');
};
