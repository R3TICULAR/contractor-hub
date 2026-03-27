# Implementation Plan: Contractor Marketplace

## Overview

Implement a three-tier web application: React SPA (mobile-first, Tailwind CSS), Node.js/Express REST API, and PostgreSQL database. Tasks are sequenced so each step builds on the previous, ending with full integration. All frontend tasks use a mobile-first CSS approach.

## Tasks

- [x] 1. Project scaffolding and configuration
  - Initialize monorepo with two workspaces: `packages/api` (Node/Express/TypeScript) and `packages/web` (React/TypeScript/Vite)
  - Configure root `package.json` with workspaces, shared scripts, and `concurrently` for local dev
  - Add `tsconfig.json` for each package with strict mode enabled
  - Configure Tailwind CSS in `packages/web` with mobile-first breakpoints (`sm`, `md`, `lg`, `xl`)
  - Set up ESLint + Prettier for both packages
  - Add `vitest` and `fast-check` to `packages/api`; add `vitest` + `@testing-library/react` to `packages/web`
  - Create `.env.example` files for both packages documenting required environment variables (`DATABASE_URL`, `JWT_SECRET`, `S3_*`, `FEATURE_VERIFICATION`)
  - _Requirements: all_

- [ ] 2. Database schema and migrations
  - [x] 2.1 Create migration tooling and initial schema
    - Add `node-postgres` (`pg`) and `node-pg-migrate` (or `db-migrate`) to `packages/api`
    - Write migration 001: create `users`, `contractor_profiles`, `consumer_profiles`, `categories` tables exactly as specified in the design
    - Write migration 002: create `listings` table with `search_vector TSVECTOR` column, GIN index, category/contractor partial indexes, and the `listings_search_vector_trigger` trigger function
    - Write migration 003: create `listing_images` table with position constraint (1–10) and cascade delete
    - Write migration 004: create `reviews` table with `UNIQUE(direction, reviewer_id, reviewee_id)` constraint and `reviews_reviewee_idx`
    - Write migration 005: create `contractor_avg_ratings` and `consumer_avg_ratings` materialized views
    - Write migration 006: create `inquiries` and `inquiry_replies` tables with all indexes
    - _Requirements: 1.1, 1.5, 2.1, 2.6, 5.1, 6.1, 7.1, 8.1_

- [ ] 3. API foundation — middleware and shared utilities
  - [x] 3.1 Set up Express app skeleton
    - Create `packages/api/src/app.ts` with Express app, JSON body parser, CORS, and error-handling middleware
    - Create `packages/api/src/db.ts` exporting a `pg.Pool` instance configured from `DATABASE_URL`
    - Create `packages/api/src/middleware/auth.ts` — JWT verification middleware that attaches `req.user` (`{ id, role }`) or returns 401
    - Create `packages/api/src/middleware/requireRole.ts` — role-guard middleware factory returning 403 for insufficient roles
    - Create `packages/api/src/errors.ts` — typed error classes (`ValidationError`, `ConflictError`, `NotFoundError`, `RateLimitError`) and a central Express error handler that maps them to the JSON shapes defined in the design
    - _Requirements: 1.3, 1.4, 3.2, 3.3_

- [ ] 4. Auth service
  - [x] 4.1 Implement registration and login endpoints
    - Create `packages/api/src/routes/auth.ts` with `POST /auth/register` and `POST /auth/login`
    - `POST /auth/register`: validate email format and password presence, hash password with `bcrypt`, insert into `users`, insert into `contractor_profiles` or `consumer_profiles` based on role, return 201 with JWT
    - `POST /auth/login`: look up user by email, compare password hash, return JWT with `{ sub, role, exp: now+24h }` payload; return 401 on mismatch
    - `POST /auth/logout`: stateless — return 200 (client drops token)
    - Return 409 with `CONFLICT` error shape on duplicate email
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 3.3_

  - [ ]* 4.2 Write property test — Property 1: Registration round-trip
    - **Property 1: Registration round-trip**
    - **Validates: Requirements 1.1, 3.1**
    - File: `src/__tests__/property/auth.property.test.ts`

  - [ ]* 4.3 Write property test — Property 2: Duplicate email rejected
    - **Property 2: Duplicate email rejected**
    - **Validates: Requirements 1.2**
    - File: `src/__tests__/property/auth.property.test.ts`

  - [ ]* 4.4 Write property test — Property 3: Session expiry within 24 hours
    - **Property 3: Session expiry within 24 hours**
    - **Validates: Requirements 1.3, 3.2**
    - File: `src/__tests__/property/auth.property.test.ts`

  - [ ]* 4.5 Write property test — Property 4: Invalid credentials do not produce a session
    - **Property 4: Invalid credentials do not produce a session**
    - **Validates: Requirements 1.4, 3.3**
    - File: `src/__tests__/property/auth.property.test.ts`

  - [ ]* 4.6 Write unit tests for auth endpoints
    - Test duplicate email returns 409
    - Test invalid credentials return 401 with no token
    - Test unauthenticated access to protected routes returns 401
    - File: `src/__tests__/unit/auth.test.ts`
    - _Requirements: 1.2, 1.4, 3.3_

- [ ] 5. Contractor and consumer profile services
  - [x] 5.1 Implement contractor profile endpoints
    - Create `packages/api/src/routes/contractors.ts`
    - `GET /contractors/:id`: return `contractor_profiles` joined with `users`, plus all active listings for that contractor; return 404 if not found or deactivated
    - `PUT /contractors/:id`: auth middleware + ownership check; validate bio ≤1000 chars; update `contractor_profiles`; return updated profile
    - `DELETE /contractors/:id`: set `users.deactivated_at = now()` and `listings.is_active = false` for all contractor listings (batch update); return 204
    - `PUT /contractors/:id/verify`: `requireRole('admin')` guard; toggle `contractor_profiles.is_verified`; return updated profile
    - _Requirements: 1.5, 1.6, 4.6, 9.1, 9.3_

  - [x] 5.2 Implement consumer profile endpoints
    - Create `packages/api/src/routes/consumers.ts`
    - `GET /consumers/:id`: return `consumer_profiles` joined with `users` and average consumer rating from `consumer_avg_ratings`
    - `PUT /consumers/:id`: auth + ownership check; update `consumer_profiles`; return updated profile
    - _Requirements: 6.2, 6.3, 6.5_

  - [ ]* 5.3 Write property test — Property 5: Profile update round-trip
    - **Property 5: Profile update round-trip**
    - **Validates: Requirements 1.5**
    - File: `src/__tests__/property/profiles.property.test.ts`

  - [ ]* 5.4 Write property test — Property 6: Listing search visibility after publish and delete
    - **Property 6: Listing search visibility after publish and delete**
    - **Validates: Requirements 1.6, 2.2, 2.4, 8.4**
    - File: `src/__tests__/property/profiles.property.test.ts`

- [ ] 6. Category service
  - [x] 6.1 Implement category endpoints
    - Create `packages/api/src/routes/categories.ts`
    - `GET /categories`: return all `categories` where `is_active = true`
    - `POST /categories`: `requireRole('admin')`; insert new category; return 201
    - `PUT /categories/:id`: `requireRole('admin')`; update name or `is_active`; when deactivating, set `listings.is_active = false` for all listings in that category; return updated category
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [ ]* 6.2 Write unit tests for category service
    - Test `GET /categories` returns only active categories
    - Test category deactivation sets associated listings inactive
    - File: `src/__tests__/unit/categories.test.ts`
    - _Requirements: 8.1, 8.3, 8.4_

- [ ] 7. Listing service
  - [x] 7.1 Implement listing CRUD endpoints
    - Create `packages/api/src/routes/listings.ts`
    - `POST /listings`: auth + `requireRole('contractor')`; validate all required fields (title, description ≤2000, category_id, price); insert listing; return 201 with created listing
    - `GET /listings/:id`: return listing with images; 404 if not active
    - `PUT /listings/:id`: auth + ownership check; validate fields; update listing; return updated listing
    - `DELETE /listings/:id`: auth + ownership check; set `is_active = false`; return 204
    - Return `VALIDATION_ERROR` with `fields` array for any missing required field
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 7.2 Implement image upload endpoint
    - `POST /listings/:id/images`: auth + ownership check; count existing images for listing; reject with 400 if already at 10; generate pre-signed S3 upload URL for the next position slot; insert row into `listing_images`; return pre-signed URL
    - Enforce 5 MB max size via pre-signed URL conditions
    - _Requirements: 2.6_

  - [ ]* 7.3 Write property test — Property 7: Listing creation round-trip
    - **Property 7: Listing creation round-trip**
    - **Validates: Requirements 2.1**
    - File: `src/__tests__/property/listings.property.test.ts`

  - [ ]* 7.4 Write property test — Property 8: Listing validation rejects missing required fields
    - **Property 8: Listing validation rejects missing required fields**
    - **Validates: Requirements 2.5**
    - File: `src/__tests__/property/listings.property.test.ts`

  - [ ]* 7.5 Write unit tests for listing service
    - Test uploading an 11th image is rejected with 400
    - Test bio exactly 1000 chars is accepted; 1001 chars is rejected
    - Test description exactly 2000 chars is accepted; 2001 chars is rejected
    - File: `src/__tests__/unit/listings.test.ts`
    - _Requirements: 2.5, 2.6_

- [ ] 8. Search engine
  - [x] 8.1 Implement search endpoint
    - Create `packages/api/src/routes/search.ts`
    - `GET /search`: build a parameterized PostgreSQL query using `search_vector @@ to_tsquery(...)` for keyword, `WHERE category_id = $n` for category filter, `WHERE price_min >= $n AND price_max <= $n` for price range, `JOIN contractor_avg_ratings WHERE avg_rating >= $n` for min_rating filter
    - Apply `ORDER BY` based on `sort` param: `ts_rank` for relevance (default), `price_min ASC/DESC`, `avg_rating DESC`
    - If `FEATURE_VERIFICATION=true` and `verified_only=true`, join `contractor_profiles WHERE is_verified = true`
    - Return empty array with `no_results_message` field when result set is empty
    - No auth required (Req 3.4)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 9.2_

  - [ ]* 8.2 Write property test — Property 14: Category filter returns only matching active listings
    - **Property 14: Category filter returns only matching active listings**
    - **Validates: Requirements 8.2**
    - File: `src/__tests__/property/search.property.test.ts`

  - [ ]* 8.3 Write property test — Property 15: Search filter invariant
    - **Property 15: Search filter invariant**
    - **Validates: Requirements 4.1, 4.2**
    - File: `src/__tests__/property/search.property.test.ts`

  - [ ]* 8.4 Write property test — Property 16: Sort order invariant
    - **Property 16: Sort order invariant**
    - **Validates: Requirements 4.4**
    - File: `src/__tests__/property/search.property.test.ts`

  - [ ]* 8.5 Write unit tests for search
    - Test known keyword returns expected listing
    - Test search with no matches returns `no_results_message`
    - Test unauthenticated request returns results (no 401)
    - File: `src/__tests__/unit/search.test.ts`
    - _Requirements: 4.1, 4.5, 3.4_

- [ ] 9. Review service
  - [x] 9.1 Implement review endpoints
    - Create `packages/api/src/routes/reviews.ts`
    - `POST /reviews`: auth required; validate `direction`, `rating` (1–5), `comment` ≤500 chars; insert into `reviews`; on unique constraint violation return 409 `CONFLICT`; after insert, call `REFRESH MATERIALIZED VIEW CONCURRENTLY` for the relevant view
    - `GET /contractors/:id/reviews`: return all reviews where `direction = 'consumer_to_contractor'` and `reviewee_id = :id`, joined with `contractor_avg_ratings`
    - `GET /consumers/:id/ratings`: return all reviews where `direction = 'contractor_to_consumer'` and `reviewee_id = :id`, joined with `consumer_avg_ratings`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 9.2 Write property test — Property 9: Review submission round-trip (both directions)
    - **Property 9: Review submission round-trip (both directions)**
    - **Validates: Requirements 5.1, 5.2, 6.1, 6.2**
    - File: `src/__tests__/property/reviews.property.test.ts`

  - [ ]* 9.3 Write property test — Property 10: Average rating equals arithmetic mean
    - **Property 10: Average rating equals arithmetic mean**
    - **Validates: Requirements 5.3, 5.5, 6.3, 6.5**
    - File: `src/__tests__/property/reviews.property.test.ts`

  - [ ]* 9.4 Write property test — Property 11: Duplicate review rejected
    - **Property 11: Duplicate review rejected**
    - **Validates: Requirements 5.4, 6.4**
    - File: `src/__tests__/property/reviews.property.test.ts`

  - [ ]* 9.5 Write unit tests for review service
    - Test rating below 1 or above 5 is rejected
    - Test comment over 500 chars is rejected
    - File: `src/__tests__/unit/reviews.test.ts`
    - _Requirements: 5.1, 6.1_

- [ ] 10. Inquiry service and notification dispatcher
  - [x] 10.1 Implement inquiry endpoints
    - Create `packages/api/src/routes/inquiries.ts`
    - `POST /inquiries`: auth + `requireRole('consumer')`; count rows in `inquiries` for `(consumer_id, contractor_id)` within last 24h; if ≥10 return 429 `RATE_LIMIT_EXCEEDED`; insert inquiry; trigger SSE notification to contractor; return 201
    - `GET /inquiries`: auth required; return paginated list of inquiries for the authenticated user (consumer sees sent, contractor sees received), ordered by `created_at DESC`
    - `POST /inquiries/:id/reply`: auth + `requireRole('contractor')`; verify inquiry belongs to contractor; insert into `inquiry_replies`; return 201
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 10.2 Implement SSE notification dispatcher
    - Create `packages/api/src/notifications/dispatcher.ts` — exports a `Map<string, Response>` of open SSE connections and `push(contractorId, event)` function
    - Create `GET /notifications/stream` endpoint: auth required; set SSE headers; register connection in dispatcher map; remove on client disconnect
    - Wire `push()` call into `POST /inquiries` after successful insert
    - _Requirements: 7.2_

  - [ ]* 10.3 Write property test — Property 12: Inquiry round-trip
    - **Property 12: Inquiry round-trip**
    - **Validates: Requirements 7.1, 7.3**
    - File: `src/__tests__/property/inquiries.property.test.ts`

  - [ ]* 10.4 Write property test — Property 13: Inquiry rate limit enforced
    - **Property 13: Inquiry rate limit enforced**
    - **Validates: Requirements 7.4**
    - File: `src/__tests__/property/inquiries.property.test.ts`

  - [ ]* 10.5 Write unit tests for inquiry service
    - Test SSE dispatcher pushes event when inquiry is created
    - Test 11th inquiry within 24h returns 429
    - File: `src/__tests__/unit/inquiries.test.ts`
    - _Requirements: 7.2, 7.4_

- [ ] 11. Checkpoint — backend complete
  - Ensure all tests pass, ask the user if questions arise.
  - Verify all API routes are registered in `packages/api/src/app.ts`
  - Confirm `FEATURE_VERIFICATION` env flag gates verification routes correctly

- [ ] 12. Frontend — project setup and shared components
  - [x] 12.1 Configure React app with routing and auth state
    - Set up `react-router-dom` v6 with routes for all pages (see tasks 13–17)
    - Create `src/context/AuthContext.tsx` — stores JWT in memory, exposes `login`, `logout`, `user` (with role); persists nothing to localStorage (security)
    - Create `src/api/client.ts` — Axios (or `fetch`) wrapper that attaches `Authorization: Bearer <token>` header and handles 401 by redirecting to login
    - _Requirements: 1.3, 3.2_

  - [x] 12.2 Build mobile-first shared UI components
    - Create `src/components/Navbar.tsx` — mobile-first responsive nav with hamburger menu for small screens, full horizontal nav for `md+`; shows Login/Register or user menu based on auth state
    - Create `src/components/StarRating.tsx` — accessible star rating display component (read-only and interactive variants)
    - Create `src/components/ListingCard.tsx` — card component showing listing title, category, price range, average rating, and verified badge (if applicable); mobile-first layout stacks vertically on small screens
    - Create `src/components/CategoryBadge.tsx` — pill badge for category labels
    - Create `src/components/LoadingSpinner.tsx` and `src/components/ErrorMessage.tsx`
    - _Requirements: 4.6, 5.3, 5.5, 8.1, 9.1_

- [ ] 13. Frontend — homepage and category browsing
  - [x] 13.1 Build homepage
    - Create `src/pages/HomePage.tsx`
    - Mobile-first layout: full-width hero search bar on all screen sizes; category grid below (2 columns on mobile, 4 on `md+`)
    - Fetch `GET /categories` on mount; render each as a clickable `CategoryBadge` that navigates to `/search?category=<id>`
    - Include a prominent search input that navigates to `/search?q=<term>` on submit
    - _Requirements: 8.1, 4.1_

  - [x] 13.2 Build search results page
    - Create `src/pages/SearchPage.tsx`
    - Read `q`, `category`, `min_price`, `max_price`, `min_rating`, `sort`, `verified_only` from URL query params; call `GET /search` on param change
    - Mobile-first layout: filter panel collapses into a drawer/modal on small screens, sidebar on `lg+`
    - Render results as a list of `ListingCard` components; show no-results message when empty
    - Sort controls: dropdown for relevance / price asc / price desc / rating
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 9.2_

- [ ] 14. Frontend — contractor profile and listing detail pages
  - [x] 14.1 Build contractor profile page
    - Create `src/pages/ContractorProfilePage.tsx`
    - Fetch `GET /contractors/:id`; display display name, bio, service area, verified badge (if applicable), average rating + review count, and all active listings as `ListingCard` grid
    - Mobile-first: single column on mobile, two-column grid on `md+`
    - Include "Contact" button that opens inquiry form (inline on `lg+`, bottom sheet on mobile)
    - _Requirements: 4.6, 5.3, 5.5, 9.1_

  - [x] 14.2 Build listing detail page
    - Create `src/pages/ListingDetailPage.tsx`
    - Fetch `GET /listings/:id`; display all listing fields, image gallery (horizontal scroll on mobile, grid on `md+`), price, availability, and contractor summary card
    - Include "Send Inquiry" button (navigates to inquiry form or opens modal)
    - _Requirements: 2.1, 7.1_

  - [x] 14.3 Build reviews section component
    - Create `src/components/ReviewsSection.tsx`
    - Fetch `GET /contractors/:id/reviews`; render list of reviews with star rating, comment, and reviewer name
    - If authenticated consumer has not yet reviewed this contractor, render inline review form (`StarRating` + textarea ≤500 chars + submit); call `POST /reviews` on submit; handle 409 gracefully
    - _Requirements: 5.1, 5.2, 5.4, 5.5_

- [ ] 15. Frontend — authentication flows
  - [x] 15.1 Build registration and login pages
    - Create `src/pages/RegisterPage.tsx` — form with email, password, role selector (contractor / consumer); call `POST /auth/register`; on success store JWT via `AuthContext.login()` and redirect to dashboard; display inline field errors from `VALIDATION_ERROR` response
    - Create `src/pages/LoginPage.tsx` — email + password form; call `POST /auth/login`; on success store JWT and redirect; display 401 error inline
    - Both pages: mobile-first centered card layout, full-width inputs on small screens
    - _Requirements: 1.1, 1.2, 1.4, 3.1, 3.3_

- [ ] 16. Frontend — contractor dashboard
  - [x] 16.1 Build contractor dashboard
    - Create `src/pages/ContractorDashboardPage.tsx` — protected route (redirect to login if not `contractor` role)
    - Sections: "My Listings" table with edit/delete actions; "Create Listing" button; "Inquiries" inbox
    - Mobile-first: stacked sections on mobile, tabbed layout on `md+`
    - _Requirements: 2.1, 2.3, 7.3_

  - [x] 16.2 Build listing create/edit form
    - Create `src/components/ListingForm.tsx` — controlled form for title, description (textarea with 2000-char counter), category select (populated from `GET /categories`), price min/max, availability text
    - On submit call `POST /listings` (create) or `PUT /listings/:id` (edit); display `VALIDATION_ERROR` field errors inline
    - Image upload section: show existing images, allow adding up to 10 (fetch pre-signed URL from `POST /listings/:id/images`, upload directly to S3)
    - _Requirements: 2.1, 2.5, 2.6_

- [ ] 17. Frontend — inquiry and messaging UI
  - [x] 17.1 Build inquiry form and thread view
    - Create `src/components/InquiryForm.tsx` — textarea + submit; call `POST /inquiries`; display 429 rate-limit error inline
    - Create `src/pages/InquiryThreadPage.tsx` — fetch `GET /inquiries` and display thread; contractor reply form calls `POST /inquiries/:id/reply`
    - Mobile-first: full-screen thread view on mobile, panel layout on `lg+`
    - _Requirements: 7.1, 7.3, 7.4_

  - [x] 17.2 Wire SSE notifications in frontend
    - In `AuthContext` (or a dedicated `useNotifications` hook), open `EventSource` to `GET /notifications/stream` when user is a contractor and is authenticated; close on logout
    - On incoming SSE event, show a toast/badge indicating a new inquiry
    - _Requirements: 7.2_

- [ ] 18. Frontend — consumer profile and ratings
  - [x] 18.1 Build consumer profile page
    - Create `src/pages/ConsumerProfilePage.tsx`
    - Fetch `GET /consumers/:id`; display display name, average consumer rating + count
    - If authenticated contractor has not yet rated this consumer, render inline rating form; call `POST /reviews` with `direction: 'contractor_to_consumer'`; handle 409 gracefully
    - Mobile-first single-column layout
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 19. Checkpoint — frontend complete
  - Ensure all tests pass, ask the user if questions arise.
  - Verify all routes are reachable and protected routes redirect unauthenticated users
  - Confirm mobile-first layouts render correctly at 375px, 768px, and 1280px breakpoints

- [ ] 20. Optional: Contractor verification feature
  - [ ]* 20.1 Backend — verification admin endpoint
    - Implement `PUT /contractors/:id/verify` with `requireRole('admin')` guard (may already exist from task 5.1 — wire it up if not yet active)
    - Gate the endpoint behind `FEATURE_VERIFICATION=true` env check; return 404 if flag is off
    - _Requirements: 9.3_

  - [ ]* 20.2 Frontend — verified badge and filter
    - Add verified badge rendering to `ListingCard`, `ContractorProfilePage`, and `ListingDetailPage` when `is_verified = true`
    - Add "Verified only" toggle to `SearchPage` filter panel; pass `verified_only=true` to `GET /search`
    - _Requirements: 9.1, 9.2_

  - [ ]* 20.3 Write property test — Property 17: Verified status round-trip
    - **Property 17: Verified status round-trip**
    - **Validates: Requirements 9.1, 9.2, 9.3**
    - File: `src/__tests__/property/verification.property.test.ts`

- [x] 21. Final checkpoint — full integration
  - Ensure all tests pass, ask the user if questions arise.
  - Verify `packages/api` and `packages/web` start cleanly with `concurrently`
  - Confirm all correctness properties (1–16, and 17 if verification enabled) have corresponding property tests

- [ ]* 22. Optional: Google OAuth (Sign in with Google)
  - Add Passport.js with Google OAuth 2.0 strategy to `packages/api`
  - Add `/auth/google` and `/auth/google/callback` routes
  - Handle new user role selection (contractor vs consumer) on first login
  - Add "Sign in with Google" button to `RegisterPage` and `LoginPage`
  - _Requires: Google Cloud Console OAuth app setup_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests run against a real PostgreSQL instance (Docker in CI); unit tests may use mocks
- All frontend tasks use Tailwind CSS with mobile-first breakpoints (`sm:`, `md:`, `lg:`)
- The `FEATURE_VERIFICATION` environment variable gates all of Requirement 9
- Each property test file maps to the groupings defined in the design's test organization section
