/**
 * Migration 003: listing_images table with position constraint (1–10) and cascade delete.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.createTable('listing_images', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    listing_id: {
      type: 'uuid',
      notNull: true,
      references: 'listings(id)',
      onDelete: 'CASCADE',
    },
    storage_key: { type: 'text', notNull: true },
    position: { type: 'smallint', notNull: true },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.addConstraint('listing_images', 'listing_images_listing_position_unique', 'UNIQUE (listing_id, position)');
  pgm.addConstraint('listing_images', 'listing_images_position_range', 'CHECK (position BETWEEN 1 AND 10)');
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.dropTable('listing_images');
};
