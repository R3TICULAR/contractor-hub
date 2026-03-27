# Design Document: Contractor Marketplace

## Overview

The Contractor Marketplace is a web platform connecting independent contractors with consumers seeking services. It functions similarly to Yelp but is focused on service listings rather than venues — contractors create profiles and listings, consumers browse, search, contact, and review them, and both sides can rate each other.

The system is a standard three-tier web application: a React SPA frontend, a RESTful API backend (Node.js/Express), and a PostgreSQL database. Full-text search is handled by PostgreSQL's built-in `tsvector`/`tsquery` capabilities, which is sufficient for up to 100,000 listings without requiring a separate search cluster. Images are stored in object storage (e.g., S3-compatible). Real-time notifications (inquiry delivery, review visibility) are handled via server-sent events (SSE) or short-poll fallback, with a 60-second SLA that is easily met.

### Key Design Decisions

- **PostgreSQL full-text search over Elasticsearch**: Avoids operational complexity for the stated scale (≤100k listings). Can be migrated later if needed.
- **JWT sessions with 24-hour expiry**: Stateless, horizontally scalable. Refresh tokens are not in scope per requirements.
- **Unified `reviews` table with a `direction` discriminator**: Both consumer→contractor and contractor→consumer ratings share the same schema, reducing duplication.
- **Rate limiting at the application layer**: The 10-messages/24h inquiry limit is enforced in the API with a sliding window counter backed by the database.
- **Verification as a feature flag**: Requirement 9 is optional; verification status is a nullable boolean on the contractor record, and the feature is toggled via an environment variable.

---

## Architecture

```mermaid
graph TD
    Browser["Browser (React SPA)"]
    API["API Server (Node/Express)"]
    DB["PostgreSQL"]
    ObjectStore["Object Storage (S3)"]
    Notify["Notification Dispatcher (SSE)"]

    Browser -->|REST + SSE| API
    API --> DB
    API --> ObjectStore
    API --> Notify
    Notify -->|SSE stream| Browser
```

### Layers

- **Frontend**: React SPA, communicates with the API over HTTPS. Handles routing, auth state (JWT in memory + httpOnly refresh cookie pattern), and SSE subscription for notifications.
- **API Server**: Express.js. Organized into route modules mirroring the domain services: `auth`, `contractors`, `listings`, `consumers`, `reviews`, `inquiries`, `categories`. Middleware handles JWT verification, rate limiting, and file upload (multipart → object storage).
- **Database**: PostgreSQL. Single schema. Full-text search indexes on `listings(title, description)`. Triggers or application-level logic maintain `tsvector` columns.
- **Object Storage**: Stores listing images. The API generates pre-signed upload URLs; the browser uploads directly. Max 10 images × 5 MB per listing enforced at the API layer before issuing the pre-signed URL.
- **Notification Dispatcher**: A lightweight in-process SSE manager. When an inquiry is created, the dispatcher pushes an event to any open SSE connection for the target contractor. Falls back gracefully if no connection is open (contractor polls on next page load).

---

## Components and Interfaces

### Auth Service

Handles registration, login, and session management for both contractors and consumers. A single `users` table with a `role` column (`contractor` | `consumer` | `admin`) avoids duplicating auth logic.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register a new user (role in body) |
| POST | `/auth/login` | Authenticate and return JWT |
| POST | `/auth/logout` | Invalidate session (client-side token drop) |

**JWT payload**
```json
{ "sub": "<user_id>", "role": "contractor|consumer|admin", "exp": "<now+24h>" }
```

### Contractor Service

Manages contractor profiles and verification status.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/contractors/:id` | Get public profile + active listings |
| PUT | `/contractors/:id` | Update profile (authenticated, own profile) |
| DELETE | `/contractors/:id` | Deactivate account |
| PUT | `/contractors/:id/verify` | Admin: grant/revoke verified status |

### Listing Service

Manages service listings including image uploads.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/listings` | Create listing |
| GET | `/listings/:id` | Get single listing |
| PUT | `/listings/:id` | Edit listing |
| DELETE | `/listings/:id` | Delete listing |
| POST | `/listings/:id/images` | Get pre-signed upload URL (max 10) |

### Search Engine

Handles keyword search and filtering.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/search` | Search/filter listings |

**Query parameters**: `q` (keyword), `category`, `min_price`, `max_price`, `min_rating`, `sort` (`relevance` \| `price_asc` \| `price_desc` \| `rating`), `verified_only` (optional feature flag).

### Review Service

Handles both consumer→contractor reviews and contractor→consumer ratings.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/reviews` | Submit a review (direction in body) |
| GET | `/contractors/:id/reviews` | Get reviews for a contractor |
| GET | `/consumers/:id/ratings` | Get contractor ratings for a consumer |

### Inquiry Service

Handles messaging between consumers and contractors.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| POST | `/inquiries` | Send inquiry to contractor |
| GET | `/inquiries` | List own inquiries (paginated) |
| POST | `/inquiries/:id/reply` | Contractor replies to inquiry |

### Category Service

Manages service categories.

**Endpoints**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/categories` | List all active categories |
| POST | `/categories` | Admin: create category |
| PUT | `/categories/:id` | Admin: rename or deactivate category |

### Notification Dispatcher

In-process SSE manager. Contractors connect to `/notifications/stream` (authenticated SSE endpoint). The dispatcher maintains a `Map<contractor_id, Response>` of open connections and pushes events when inquiries arrive.

---

## Data Models

### users

```sql
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('contractor', 'consumer', 'admin')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  deactivated_at TIMESTAMPTZ
);
```

### contractor_profiles

```sql
CREATE TABLE contractor_profiles (
  user_id       UUID PRIMARY KEY REFERENCES users(id),
  display_name  TEXT NOT NULL,
  bio           TEXT CHECK (char_length(bio) <= 1000),
  service_area  TEXT,
  contact_info  JSONB,
  is_verified   BOOLEAN NOT NULL DEFAULT false,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### consumer_profiles

```sql
CREATE TABLE consumer_profiles (
  user_id       UUID PRIMARY KEY REFERENCES users(id),
  display_name  TEXT NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### categories

```sql
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### listings

```sql
CREATE TABLE listings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contractor_id UUID NOT NULL REFERENCES users(id),
  category_id   UUID NOT NULL REFERENCES categories(id),
  title         TEXT NOT NULL,
  description   TEXT NOT NULL CHECK (char_length(description) <= 2000),
  price_min     NUMERIC(10,2),
  price_max     NUMERIC(10,2),
  availability  TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  search_vector TSVECTOR,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX listings_search_idx ON listings USING GIN(search_vector);
CREATE INDEX listings_category_idx ON listings(category_id) WHERE is_active = true;
CREATE INDEX listings_contractor_idx ON listings(contractor_id) WHERE is_active = true;
```

The `search_vector` column is maintained by a trigger:

```sql
CREATE OR REPLACE FUNCTION listings_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', coalesce(NEW.title,'') || ' ' || coalesce(NEW.description,''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER listings_search_vector_trigger
BEFORE INSERT OR UPDATE ON listings
FOR EACH ROW EXECUTE FUNCTION listings_search_vector_update();
```

### listing_images

```sql
CREATE TABLE listing_images (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id  UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL,
  position    SMALLINT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (listing_id, position),
  CHECK (position BETWEEN 1 AND 10)
);
```

### reviews

A single table covers both directions using a discriminator pattern.

```sql
CREATE TABLE reviews (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  direction    TEXT NOT NULL CHECK (direction IN ('consumer_to_contractor', 'contractor_to_consumer')),
  reviewer_id  UUID NOT NULL REFERENCES users(id),
  reviewee_id  UUID NOT NULL REFERENCES users(id),
  rating       SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment      TEXT CHECK (char_length(comment) <= 500),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (direction, reviewer_id, reviewee_id)
);

CREATE INDEX reviews_reviewee_idx ON reviews(reviewee_id, direction);
```

The `UNIQUE (direction, reviewer_id, reviewee_id)` constraint enforces the one-review-per-pair rule at the database level.

Average ratings are computed on read with a simple aggregate query, or maintained as a materialized view for performance:

```sql
CREATE MATERIALIZED VIEW contractor_avg_ratings AS
SELECT reviewee_id AS contractor_id,
       AVG(rating)::NUMERIC(3,2) AS avg_rating,
       COUNT(*) AS review_count
FROM reviews
WHERE direction = 'consumer_to_contractor'
GROUP BY reviewee_id;

CREATE MATERIALIZED VIEW consumer_avg_ratings AS
SELECT reviewee_id AS consumer_id,
       AVG(rating)::NUMERIC(3,2) AS avg_rating,
       COUNT(*) AS rating_count
FROM reviews
WHERE direction = 'contractor_to_consumer'
GROUP BY reviewee_id;
```

### inquiries

```sql
CREATE TABLE inquiries (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumer_id   UUID NOT NULL REFERENCES users(id),
  contractor_id UUID NOT NULL REFERENCES users(id),
  listing_id    UUID REFERENCES listings(id),
  message       TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX inquiries_contractor_idx ON inquiries(contractor_id, created_at DESC);
CREATE INDEX inquiries_consumer_contractor_24h ON inquiries(consumer_id, contractor_id, created_at);
```

### inquiry_replies

```sql
CREATE TABLE inquiry_replies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id  UUID NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  sender_id   UUID NOT NULL REFERENCES users(id),
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Registration round-trip

*For any* valid email address and password (regardless of whether the registering user is a contractor or consumer), after a successful registration call the user record should be retrievable from the system with the same email and the correct role.

**Validates: Requirements 1.1, 3.1**

---

### Property 2: Duplicate email rejected

*For any* email address that has already been registered, a second registration attempt with that same email should always return an error and the total number of users with that email should remain exactly one.

**Validates: Requirements 1.2**

---

### Property 3: Session expiry within 24 hours

*For any* successful login (contractor or consumer), the JWT returned should have an expiry timestamp that is no more than 24 hours after the time of issuance.

**Validates: Requirements 1.3, 3.2**

---

### Property 4: Invalid credentials do not produce a session

*For any* login attempt where the email does not exist or the password does not match, the response should be an error and no JWT should be issued.

**Validates: Requirements 1.4, 3.3**

---

### Property 5: Profile update round-trip

*For any* authenticated contractor and any valid profile update payload (display name, bio ≤1000 chars, service area, contact info), after a successful update the profile endpoint should return the updated values.

**Validates: Requirements 1.5**

---

### Property 6: Listing search visibility after publish and delete

*For any* listing, after it is published it should appear in search results; after it is deleted (or its owner's account is deactivated, or its category is deactivated), it should no longer appear in search results.

**Validates: Requirements 1.6, 2.2, 2.4, 8.4**

---

### Property 7: Listing creation round-trip

*For any* valid listing payload (title, description ≤2000 chars, category, price), after a successful creation the listing should be retrievable by its ID with all fields intact.

**Validates: Requirements 2.1**

---

### Property 8: Listing validation rejects missing required fields

*For any* listing submission that omits one or more required fields (title, description, category, or price), the system should return a validation error that identifies each missing field by name.

**Validates: Requirements 2.5**

---

### Property 9: Review submission round-trip (both directions)

*For any* valid review payload in either direction (consumer→contractor or contractor→consumer), after a successful submission the review should appear when querying the reviewee's reviews, with the correct rating, comment, and reviewer identity.

**Validates: Requirements 5.1, 5.2, 6.1, 6.2**

---

### Property 10: Average rating equals arithmetic mean

*For any* user (contractor or consumer) with one or more reviews, the displayed average rating should equal the arithmetic mean of all submitted ratings for that user in the relevant direction, and the displayed count should equal the number of those reviews.

**Validates: Requirements 5.3, 5.5, 6.3, 6.5**

---

### Property 11: Duplicate review rejected

*For any* reviewer–reviewee pair in a given direction, submitting a second review should always return an error and the total number of reviews for that pair in that direction should remain exactly one.

**Validates: Requirements 5.4, 6.4**

---

### Property 12: Inquiry round-trip

*For any* valid inquiry from a consumer to a contractor, after submission the inquiry should be retrievable by both parties; and for any contractor reply to that inquiry, the reply should be retrievable as part of the inquiry thread.

**Validates: Requirements 7.1, 7.3**

---

### Property 13: Inquiry rate limit enforced

*For any* consumer–contractor pair, the first 10 inquiries within any 24-hour window should succeed, and the 11th should be rejected with an error indicating the limit has been reached.

**Validates: Requirements 7.4**

---

### Property 14: Category filter returns only matching active listings

*For any* category selection or search filter, all returned listings should belong to the selected category and have `is_active = true`.

**Validates: Requirements 8.2**

---

### Property 15: Search filter invariant

*For any* combination of search filters (keyword, category, price range, minimum rating), every listing in the result set should satisfy all applied filter conditions simultaneously.

**Validates: Requirements 4.1, 4.2**

---

### Property 16: Sort order invariant

*For any* search result set sorted by price ascending, each result's minimum price should be ≤ the next result's minimum price; for price descending, the reverse; for rating, each result's average rating should be ≥ the next result's average rating.

**Validates: Requirements 4.4**

---

### Property 17: Verified status round-trip

*For any* contractor, after an admin grants verified status the contractor's profile and all their active listings should display the verified badge; after an admin revokes it, the badge should no longer appear and the contractor should be excluded from `verified_only` search results.

**Validates: Requirements 9.1, 9.2, 9.3**

---

## Error Handling

### Validation Errors (400)

All input validation failures return a structured JSON body:

```json
{
  "error": "VALIDATION_ERROR",
  "fields": [
    { "field": "title", "message": "Title is required" }
  ]
}
```

The `fields` array lists every failing field so the client can display inline errors. This satisfies Requirement 2.5's "descriptive validation error identifying the missing field."

### Authentication Errors (401 / 403)

- **401 Unauthorized**: No token or expired token. Client should redirect to login.
- **403 Forbidden**: Valid token but insufficient role (e.g., consumer trying to create a listing, non-admin trying to manage categories).

### Conflict Errors (409)

Used for duplicate email registration (Req 1.2) and duplicate review submission (Req 5.4, 6.4):

```json
{ "error": "CONFLICT", "message": "A review from this reviewer already exists for this user" }
```

### Rate Limit Errors (429)

Used for the inquiry rate limit (Req 7.4):

```json
{ "error": "RATE_LIMIT_EXCEEDED", "message": "You have reached the 10 inquiry limit for this contractor in the past 24 hours" }
```

### Not Found (404)

Returned when a resource (listing, contractor, inquiry) does not exist or is not visible to the requesting user (e.g., deactivated listing).

### Internal Errors (500)

Generic error shape for unexpected failures. Stack traces are logged server-side but never returned to the client.

### Deactivation Propagation

When a contractor deactivates their account or an admin deactivates a category, the application sets `is_active = false` on the relevant records. Because search queries always include `WHERE is_active = true`, the change propagates to search results immediately on the next query — well within the 60-second SLA.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and error conditions.
- **Property-based tests** verify universal properties across randomly generated inputs, catching edge cases that hand-written examples miss.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (TypeScript/JavaScript).

Each correctness property from the design document maps to exactly one property-based test. Tests run a minimum of **100 iterations** each.

Tag format for each test:
```
// Feature: contractor-marketplace, Property <N>: <property_text>
```

Example:

```typescript
// Feature: contractor-marketplace, Property 11: Duplicate review rejected
it('rejects a second review for the same reviewer-reviewee pair', () =>
  fc.assert(
    fc.asyncProperty(
      fc.record({ reviewerId: fc.uuid(), revieweeId: fc.uuid(), direction: fc.constantFrom('consumer_to_contractor', 'contractor_to_consumer') }),
      fc.integer({ min: 1, max: 5 }),
      async ({ reviewerId, revieweeId, direction }, rating) => {
        await submitReview({ reviewerId, revieweeId, direction, rating });
        const result = await submitReview({ reviewerId, revieweeId, direction, rating });
        expect(result.status).toBe(409);
        const count = await countReviews({ reviewerId, revieweeId, direction });
        expect(count).toBe(1);
      }
    ),
    { numRuns: 100 }
  )
);
```

### Unit Tests

Unit tests focus on:

- **Specific examples**: e.g., a known keyword search returns the expected listing (Req 4.1).
- **Integration points**: e.g., the SSE dispatcher pushes an event when an inquiry is created (Req 7.2).
- **Edge cases**: e.g., uploading an 11th image is rejected (Req 2.6), bio exactly 1000 characters is accepted, bio of 1001 characters is rejected.
- **Unauthenticated access**: search and browse endpoints return results without a token (Req 3.4).
- **No-results message**: a search with no matches returns the suggestion message (Req 4.5).
- **Homepage categories**: the categories endpoint returns all active categories (Req 8.1).
- **Contractor profile page**: the profile endpoint returns both profile data and all active listings (Req 4.6).

### Test Organization

```
src/
  __tests__/
    unit/
      auth.test.ts
      listings.test.ts
      reviews.test.ts
      inquiries.test.ts
      categories.test.ts
      search.test.ts
    property/
      auth.property.test.ts       # Properties 1-4
      profiles.property.test.ts   # Properties 5-6
      listings.property.test.ts   # Properties 7-8
      reviews.property.test.ts    # Properties 9-11
      inquiries.property.test.ts  # Properties 12-13
      search.property.test.ts     # Properties 14-16
      verification.property.test.ts # Property 17
```

### Test Database

Property tests run against a real PostgreSQL instance (via Docker in CI) to exercise the `UNIQUE` constraints, `tsvector` triggers, and materialized views that are central to correctness. Unit tests may use an in-memory mock for speed.
