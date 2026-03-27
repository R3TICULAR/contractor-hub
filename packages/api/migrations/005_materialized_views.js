/**
 * Migration 005: contractor_avg_ratings and consumer_avg_ratings materialized views.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.sql(`
    CREATE MATERIALIZED VIEW contractor_avg_ratings AS
    SELECT reviewee_id AS contractor_id,
           AVG(rating)::NUMERIC(3,2) AS avg_rating,
           COUNT(*) AS review_count
    FROM reviews
    WHERE direction = 'consumer_to_contractor'
    GROUP BY reviewee_id;
  `);

  pgm.sql(`
    CREATE MATERIALIZED VIEW consumer_avg_ratings AS
    SELECT reviewee_id AS consumer_id,
           AVG(rating)::NUMERIC(3,2) AS avg_rating,
           COUNT(*) AS rating_count
    FROM reviews
    WHERE direction = 'contractor_to_consumer'
    GROUP BY reviewee_id;
  `);
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql('DROP MATERIALIZED VIEW IF EXISTS consumer_avg_ratings;');
  pgm.sql('DROP MATERIALIZED VIEW IF EXISTS contractor_avg_ratings;');
};
