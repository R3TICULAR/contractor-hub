/**
 * Migration 001: Initial schema — users, contractor_profiles, consumer_profiles, categories
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.createTable('users', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    email: { type: 'text', notNull: true, unique: true },
    password_hash: { type: 'text', notNull: true },
    role: {
      type: 'text',
      notNull: true,
      check: "role IN ('contractor', 'consumer', 'admin')",
    },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    deactivated_at: { type: 'timestamptz' },
  });

  pgm.createTable('contractor_profiles', {
    user_id: {
      type: 'uuid',
      primaryKey: true,
      references: 'users(id)',
    },
    display_name: { type: 'text', notNull: true },
    bio: { type: 'text', check: 'char_length(bio) <= 1000' },
    service_area: { type: 'text' },
    contact_info: { type: 'jsonb' },
    is_verified: { type: 'boolean', notNull: true, default: false },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.createTable('consumer_profiles', {
    user_id: {
      type: 'uuid',
      primaryKey: true,
      references: 'users(id)',
    },
    display_name: { type: 'text', notNull: true },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.createTable('categories', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    name: { type: 'text', notNull: true, unique: true },
    is_active: { type: 'boolean', notNull: true, default: true },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.dropTable('categories');
  pgm.dropTable('consumer_profiles');
  pgm.dropTable('contractor_profiles');
  pgm.dropTable('users');
};
