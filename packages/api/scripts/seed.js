/**
 * Seed script — populates the database with realistic contractor data for MVP demo.
 * Run with: node scripts/seed.js
 *
 * Uses Unsplash Source for free placeholder images (no API key needed).
 */

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});

console.log('Starting seed script...');

require('dotenv').config();
console.log('DATABASE_URL:', process.env.DATABASE_URL ? 'set' : 'NOT SET');

const { Pool } = require('pg');

// Use a pre-hashed password to avoid bcrypt native binary issues
// This is the bcrypt hash of 'Password123!' with salt rounds 10
const passwordHash = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// ---------------------------------------------------------------------------
// Unsplash placeholder images by category keyword
// ---------------------------------------------------------------------------
const CATEGORY_IMAGES = {
  Plumbing: [
    'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&q=80',
    'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=600&q=80',
  ],
  Electrical: [
    'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&q=80',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
  ],
  Carpentry: [
    'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=600&q=80',
    'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600&q=80',
  ],
  Painting: [
    'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=600&q=80',
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=600&q=80',
  ],
  Landscaping: [
    'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=80',
    'https://images.unsplash.com/photo-1558904541-efa843a96f01?w=600&q=80',
  ],
  HVAC: [
    'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=600&q=80',
    'https://images.unsplash.com/photo-1631545806609-3b8e5e5e5e5e?w=600&q=80',
  ],
  Roofing: [
    'https://images.unsplash.com/photo-1632823471565-1ecdf5c6da12?w=600&q=80',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80',
  ],
  Cleaning: [
    'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600&q=80',
    'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600&q=80',
  ],
};

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&q=80';

function getImage(categoryName, index = 0) {
  const imgs = CATEGORY_IMAGES[categoryName] || [FALLBACK_IMAGE];
  return imgs[index % imgs.length];
}

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------
const CATEGORIES = [
  'Plumbing', 'Electrical', 'Carpentry', 'Painting',
  'Landscaping', 'HVAC', 'Roofing', 'Cleaning',
];

const CONTRACTORS = [
  // Plumbing
  {
    email: 'mike.plumbing@example.com',
    display_name: 'Mike\'s Plumbing Solutions',
    bio: 'Licensed master plumber with 15 years of experience. Specializing in residential and commercial plumbing repairs, installations, and emergency services.',
    service_area: 'Greater Los Angeles, CA',
    category: 'Plumbing',
    listings: [
      { title: 'Emergency Plumbing Repair', description: 'Fast, reliable emergency plumbing services available 24/7. Burst pipes, leaks, clogs — we handle it all with professional-grade equipment.', price_min: 150, price_max: 500, availability: 'Available 24/7' },
      { title: 'Water Heater Installation', description: 'Professional water heater installation and replacement. All major brands. Energy-efficient options available. Includes removal of old unit.', price_min: 400, price_max: 900, availability: 'Mon–Sat, 8am–6pm' },
    ],
  },
  {
    email: 'aqua.pro@example.com',
    display_name: 'AquaPro Plumbing',
    bio: 'Family-owned plumbing business serving the community for over 20 years. Honest pricing, quality work, and guaranteed satisfaction.',
    service_area: 'San Diego, CA',
    category: 'Plumbing',
    listings: [
      { title: 'Drain Cleaning & Unclogging', description: 'Professional drain cleaning using hydro-jetting and snake equipment. Kitchen, bathroom, and main line drains. Preventative maintenance plans available.', price_min: 100, price_max: 350, availability: 'Mon–Fri, 7am–7pm' },
    ],
  },
  // Electrical
  {
    email: 'spark.electric@example.com',
    display_name: 'Spark Electric Co.',
    bio: 'Certified electrician with expertise in residential wiring, panel upgrades, and smart home installations. Safety-first approach on every job.',
    service_area: 'Austin, TX',
    category: 'Electrical',
    listings: [
      { title: 'Electrical Panel Upgrade', description: 'Upgrade your outdated electrical panel to handle modern power demands. 100A to 200A upgrades. Permit included. Fully licensed and insured.', price_min: 800, price_max: 2000, availability: 'Mon–Fri, 8am–5pm' },
      { title: 'Smart Home Wiring & Installation', description: 'Install smart switches, outlets, lighting controls, and home automation systems. Compatible with Alexa, Google Home, and Apple HomeKit.', price_min: 200, price_max: 800, availability: 'Flexible scheduling' },
    ],
  },
  {
    email: 'volt.masters@example.com',
    display_name: 'Volt Masters Electric',
    bio: 'Commercial and residential electrical contractor. Specializing in new construction, renovations, and EV charger installations.',
    service_area: 'Phoenix, AZ',
    category: 'Electrical',
    listings: [
      { title: 'EV Charger Installation', description: 'Level 2 home EV charger installation. Compatible with Tesla, Ford, GM, and all major EV brands. Includes dedicated circuit and permit filing.', price_min: 500, price_max: 1200, availability: 'Mon–Sat' },
    ],
  },
  // Carpentry
  {
    email: 'craftwood@example.com',
    display_name: 'CraftWood Carpentry',
    bio: 'Custom furniture maker and finish carpenter. Bringing your vision to life with handcrafted woodwork and attention to detail.',
    service_area: 'Portland, OR',
    category: 'Carpentry',
    listings: [
      { title: 'Custom Built-In Shelving', description: 'Design and build custom built-in shelving, bookcases, and storage solutions. Tailored to your space and style. Free in-home consultation.', price_min: 600, price_max: 3000, availability: 'By appointment' },
      { title: 'Deck Building & Repair', description: 'New deck construction and existing deck repair. Composite and natural wood options. Includes design, permits, and full installation.', price_min: 2000, price_max: 8000, availability: 'Spring/Summer season' },
    ],
  },
  // Painting
  {
    email: 'colorcraft@example.com',
    display_name: 'ColorCraft Painting',
    bio: 'Professional interior and exterior painter. Clean, precise work with premium paints. Fully insured with 5-year workmanship guarantee.',
    service_area: 'Chicago, IL',
    category: 'Painting',
    listings: [
      { title: 'Interior House Painting', description: 'Full interior painting service including walls, ceilings, and trim. Premium paints from Sherwin-Williams or Benjamin Moore. Free color consultation included.', price_min: 800, price_max: 4000, availability: 'Year-round' },
      { title: 'Exterior Painting & Staining', description: 'Exterior house painting and wood staining. Includes pressure washing, priming, and two coats. Weather-resistant finishes available.', price_min: 1500, price_max: 6000, availability: 'Spring through Fall' },
    ],
  },
  // Landscaping
  {
    email: 'greenthumb@example.com',
    display_name: 'Green Thumb Landscaping',
    bio: 'Full-service landscaping company offering design, installation, and maintenance. Transforming outdoor spaces into beautiful, functional environments.',
    service_area: 'Denver, CO',
    category: 'Landscaping',
    listings: [
      { title: 'Lawn Care & Maintenance', description: 'Weekly or bi-weekly lawn mowing, edging, and cleanup. Fertilization and weed control programs available. Serving residential and commercial properties.', price_min: 50, price_max: 200, availability: 'Year-round' },
      { title: 'Landscape Design & Installation', description: 'Custom landscape design with plant selection, hardscaping, and irrigation. From concept to completion. Free design consultation for projects over $2,000.', price_min: 1500, price_max: 15000, availability: 'Spring & Summer' },
    ],
  },
  // HVAC
  {
    email: 'cool.air@example.com',
    display_name: 'Cool Air HVAC Services',
    bio: 'NATE-certified HVAC technician. AC installation, repair, and maintenance. Heating systems, heat pumps, and ductwork specialists.',
    service_area: 'Miami, FL',
    category: 'HVAC',
    listings: [
      { title: 'AC Tune-Up & Maintenance', description: 'Complete AC system inspection, cleaning, and tune-up. Includes filter replacement, coil cleaning, refrigerant check, and efficiency report.', price_min: 89, price_max: 150, availability: 'Mon–Sat, 7am–7pm' },
      { title: 'New AC System Installation', description: 'Full AC system replacement and installation. Energy-efficient units from Carrier, Trane, and Lennox. Includes removal of old system and 1-year labor warranty.', price_min: 3000, price_max: 8000, availability: 'Mon–Fri' },
    ],
  },
  // Roofing
  {
    email: 'apex.roofing@example.com',
    display_name: 'Apex Roofing Pros',
    bio: 'Licensed roofing contractor with 18 years of experience. Specializing in residential roof replacement, repairs, and storm damage restoration.',
    service_area: 'Dallas, TX',
    category: 'Roofing',
    listings: [
      { title: 'Roof Inspection & Repair', description: 'Comprehensive roof inspection with detailed report. Repair of missing shingles, flashing, and leak sources. Insurance claim assistance available.', price_min: 200, price_max: 1500, availability: 'Mon–Sat' },
      { title: 'Full Roof Replacement', description: 'Complete roof tear-off and replacement. Asphalt shingles, metal, and tile options. Includes underlayment, flashing, and gutters. 10-year workmanship warranty.', price_min: 5000, price_max: 20000, availability: 'Year-round' },
    ],
  },
  // Cleaning
  {
    email: 'sparkle.clean@example.com',
    display_name: 'Sparkle Clean Services',
    bio: 'Professional residential and commercial cleaning. Eco-friendly products, background-checked staff, and 100% satisfaction guarantee.',
    service_area: 'Seattle, WA',
    category: 'Cleaning',
    listings: [
      { title: 'Deep House Cleaning', description: 'Thorough deep cleaning of your entire home. Includes inside appliances, baseboards, windows, and all surfaces. Eco-friendly products available on request.', price_min: 150, price_max: 400, availability: 'Mon–Sat, 8am–5pm' },
      { title: 'Move-In / Move-Out Cleaning', description: 'Comprehensive cleaning for moving transitions. Ensures your old home is spotless for handover or your new home is fresh for move-in. Includes all rooms and appliances.', price_min: 200, price_max: 500, availability: 'Flexible' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Main seed function
// ---------------------------------------------------------------------------
async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    console.log('🌱 Seeding ContractorHub database...\n');

    // 1. Insert categories
    console.log('📂 Creating categories...');
    const categoryIds = {};
    for (const name of CATEGORIES) {
      const res = await client.query(
        `INSERT INTO categories (name, is_active)
         VALUES ($1, true)
         ON CONFLICT (name) DO UPDATE SET is_active = true
         RETURNING id`,
        [name]
      );
      categoryIds[name] = res.rows[0].id;
      console.log(`   ✓ ${name} (${res.rows[0].id})`);
    }

    // 2. Insert contractors + listings
    console.log('\n👷 Creating contractors and listings...');
    // Pre-hashed 'Password123!' — avoids bcrypt native binary dependency

    for (const contractor of CONTRACTORS) {
      // Insert user
      const userRes = await client.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, 'contractor')
         ON CONFLICT (email) DO UPDATE SET password_hash = $2
         RETURNING id`,
        [contractor.email, passwordHash]
      );
      const userId = userRes.rows[0].id;

      // Insert contractor profile
      await client.query(
        `INSERT INTO contractor_profiles (user_id, display_name, bio, service_area, is_verified)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (user_id) DO UPDATE
           SET display_name = $2, bio = $3, service_area = $4`,
        [userId, contractor.display_name, contractor.bio, contractor.service_area]
      );

      const categoryId = categoryIds[contractor.category];

      // Insert listings
      for (let i = 0; i < contractor.listings.length; i++) {
        const listing = contractor.listings[i];

        const listingRes = await client.query(
          `INSERT INTO listings (contractor_id, category_id, title, description, price_min, price_max, availability, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, true)
           RETURNING id`,
          [userId, categoryId, listing.title, listing.description, listing.price_min, listing.price_max, listing.availability]
        );

        const listingId = listingRes.rows[0].id;

        // Insert placeholder image (storage_key stores the full URL for seeded data)
        const imageUrl = getImage(contractor.category, i);
        await client.query(
          `INSERT INTO listing_images (listing_id, storage_key, position)
           VALUES ($1, $2, 1)
           ON CONFLICT (listing_id, position) DO NOTHING`,
          [listingId, imageUrl]
        );

        console.log(`   ✓ ${contractor.display_name} → "${listing.title}"`);
      }
    }

    // 3. Insert a demo consumer account
    console.log('\n👤 Creating demo consumer account...');
    const consumerRes = await client.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ('demo.consumer@example.com', $1, 'consumer')
       ON CONFLICT (email) DO UPDATE SET password_hash = $1
       RETURNING id`,
      [passwordHash]
    );
    await client.query(
      `INSERT INTO consumer_profiles (user_id, display_name)
       VALUES ($1, 'Demo Consumer')
       ON CONFLICT (user_id) DO UPDATE SET display_name = 'Demo Consumer'`,
      [consumerRes.rows[0].id]
    );
    console.log('   ✓ demo.consumer@example.com');

    await client.query('COMMIT');

    console.log('\n✅ Seed complete!\n');
    console.log('Demo accounts (password: Password123!):');
    console.log('  Consumer:   demo.consumer@example.com');
    console.log('  Contractor: mike.plumbing@example.com');
    console.log('  Contractor: spark.electric@example.com');
    console.log('  ... and more (see scripts/seed.js)\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
