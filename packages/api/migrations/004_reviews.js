/**
 * Migration 004: reviews table with UNIQUE(direction, reviewer_id, reviewee_id)
 * constraint and reviews_reviewee_idx.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.createTable('reviews', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    direction: {
      type: 'text',
      notNull: true,
      check: "direction IN ('consumer_to_contractor', 'contractor_to_consumer')",
    },
    reviewer_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
    },
    reviewee_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
    },
    rating: {
      type: 'smallint',
      notNull: true,
      check: 'rating BETWEEN 1 AND 5',
    },
    comment: { type: 'text', check: 'char_length(comment) <= 500' },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  pgm.addConstraint(
    'reviews',
    'reviews_direction_reviewer_reviewee_unique',
    'UNIQUE (direction, reviewer_id, reviewee_id)'
  );

  pgm.createIndex('reviews', ['reviewee_id', 'direction'], {
    name: 'reviews_reviewee_idx',
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.dropTable('reviews');
};
