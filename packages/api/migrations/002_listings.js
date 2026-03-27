/**
 * Migration 002: listings table with full-text search vector, GIN index,
 * partial indexes, and the search_vector trigger.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.createTable('listings', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('gen_random_uuid()'),
    },
    contractor_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
    },
    category_id: {
      type: 'uuid',
      notNull: true,
      references: 'categories(id)',
    },
    title: { type: 'text', notNull: true },
    description: {
      type: 'text',
      notNull: true,
      check: 'char_length(description) <= 2000',
    },
    price_min: { type: 'numeric(10,2)' },
    price_max: { type: 'numeric(10,2)' },
    availability: { type: 'text' },
    is_active: { type: 'boolean', notNull: true, default: true },
    search_vector: { type: 'tsvector' },
    created_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
    updated_at: {
      type: 'timestamptz',
      notNull: true,
      default: pgm.func('now()'),
    },
  });

  // GIN index for full-text search
  pgm.createIndex('listings', 'search_vector', {
    name: 'listings_search_idx',
    method: 'gin',
  });

  // Partial index on category_id for active listings
  pgm.createIndex('listings', 'category_id', {
    name: 'listings_category_idx',
    where: 'is_active = true',
  });

  // Partial index on contractor_id for active listings
  pgm.createIndex('listings', 'contractor_id', {
    name: 'listings_contractor_idx',
    where: 'is_active = true',
  });

  // Trigger function to maintain search_vector
  pgm.sql(`
    CREATE OR REPLACE FUNCTION listings_search_vector_update() RETURNS trigger AS $$
    BEGIN
      NEW.search_vector := to_tsvector('english', coalesce(NEW.title,'') || ' ' || coalesce(NEW.description,''));
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  pgm.sql(`
    CREATE TRIGGER listings_search_vector_trigger
    BEFORE INSERT OR UPDATE ON listings
    FOR EACH ROW EXECUTE FUNCTION listings_search_vector_update();
  `);
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql('DROP TRIGGER IF EXISTS listings_search_vector_trigger ON listings;');
  pgm.sql('DROP FUNCTION IF EXISTS listings_search_vector_update();');
  pgm.dropTable('listings');
};
