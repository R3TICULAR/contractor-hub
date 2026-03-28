/**
 * Migration 007: Add unique constraint on (contractor_id, title) to prevent
 * duplicate listings, and clean up any existing duplicates first.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  // Remove duplicates, keeping the earliest created_at per (contractor_id, title)
  pgm.sql(`
    DELETE FROM listings
    WHERE id NOT IN (
      SELECT DISTINCT ON (contractor_id, title) id
      FROM listings
      ORDER BY contractor_id, title, created_at ASC
    );
  `);

  pgm.addConstraint('listings', 'listings_contractor_title_unique', {
    unique: ['contractor_id', 'title'],
  });
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.dropConstraint('listings', 'listings_contractor_title_unique');
};
