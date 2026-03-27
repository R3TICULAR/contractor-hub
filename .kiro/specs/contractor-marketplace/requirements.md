# Requirements Document

## Introduction

A web platform that connects independent contractors with consumers seeking services. Contractors can create profiles, list their services with pricing and availability, and manage inquiries. Consumers can browse, search, filter, and review contractor listings — similar to Yelp but focused on independent contractor services (e.g., plumbing, tutoring, photography, landscaping, etc.).

## Glossary

- **Platform**: The contractor marketplace web application
- **Contractor**: An independent service provider who registers and lists services on the Platform
- **Consumer**: A user who browses, searches, and contacts Contractors for services
- **Listing**: A service offering created by a Contractor, including description, pricing, category, and availability
- **Profile**: A Contractor's public page containing their bio, contact info, and all active Listings
- **Review**: A rating and written feedback submitted by a Consumer about a Contractor
- **Category**: A service classification (e.g., Home Repair, Tutoring, Photography) used to organize Listings
- **Search_Engine**: The Platform component responsible for querying and filtering Listings
- **Auth_Service**: The Platform component responsible for user registration, login, and session management
- **Review_Service**: The Platform component responsible for collecting and displaying Reviews

---

## Requirements

### Requirement 1: Contractor Registration and Profile Management

**User Story:** As an independent contractor, I want to register and manage my profile, so that consumers can discover me and my services.

#### Acceptance Criteria

1. THE Auth_Service SHALL allow a Contractor to register using a valid email address and password.
2. WHEN a Contractor submits a registration form with a duplicate email address, THE Auth_Service SHALL return an error indicating the email is already in use.
3. WHEN a Contractor logs in with valid credentials, THE Auth_Service SHALL create an authenticated session lasting no longer than 24 hours.
4. IF a Contractor submits a login request with invalid credentials, THEN THE Auth_Service SHALL return an error and SHALL NOT create a session.
5. THE Platform SHALL allow an authenticated Contractor to update their Profile, including display name, bio (up to 1000 characters), service area, and contact information.
6. WHEN a Contractor deactivates their account, THE Platform SHALL hide all associated Listings from Consumer search results within 60 seconds.

---

### Requirement 2: Service Listing Creation and Management

**User Story:** As a contractor, I want to create and manage service listings, so that consumers can understand what I offer and at what price.

#### Acceptance Criteria

1. THE Platform SHALL allow an authenticated Contractor to create a Listing with a title, description (up to 2000 characters), Category, price or price range, and availability.
2. WHEN a Contractor publishes a Listing, THE Platform SHALL make the Listing visible in Consumer search results within 60 seconds.
3. THE Platform SHALL allow a Contractor to edit or delete any of their own Listings at any time.
4. WHEN a Contractor deletes a Listing, THE Platform SHALL remove the Listing from Consumer search results within 60 seconds.
5. IF a Contractor submits a Listing without a required field (title, description, Category, or price), THEN THE Platform SHALL return a descriptive validation error identifying the missing field.
6. THE Platform SHALL allow a Contractor to upload up to 10 images per Listing, each no larger than 5 MB.

---

### Requirement 3: Consumer Registration and Authentication

**User Story:** As a consumer, I want to register and log in, so that I can save favorites, submit reviews, and contact contractors.

#### Acceptance Criteria

1. THE Auth_Service SHALL allow a Consumer to register using a valid email address and password.
2. WHEN a Consumer logs in with valid credentials, THE Auth_Service SHALL create an authenticated session lasting no longer than 24 hours.
3. IF a Consumer submits a login request with invalid credentials, THEN THE Auth_Service SHALL return an error and SHALL NOT create a session.
4. THE Platform SHALL allow unauthenticated users to browse and search Listings without registering.

---

### Requirement 4: Browsing and Search

**User Story:** As a consumer, I want to search and filter contractor listings, so that I can find the right service for my needs.

#### Acceptance Criteria

1. THE Search_Engine SHALL allow a Consumer to search Listings by keyword, matching against Listing title and description.
2. THE Search_Engine SHALL allow a Consumer to filter Listings by Category, price range, and minimum Review rating.
3. WHEN a Consumer submits a search query, THE Search_Engine SHALL return results within 2 seconds for indexes containing up to 100,000 Listings.
4. THE Search_Engine SHALL return search results ordered by relevance by default, with options to sort by price (ascending or descending) and average Review rating.
5. WHEN a search query returns no results, THE Search_Engine SHALL display a message indicating no Listings were found and suggest broadening the search criteria.
6. THE Platform SHALL allow a Consumer to view a Contractor's full Profile and all associated active Listings from a single page.

---

### Requirement 5: Reviews and Ratings

**User Story:** As a consumer, I want to leave reviews for contractors I've worked with, so that other consumers can make informed decisions.

#### Acceptance Criteria

1. THE Review_Service SHALL allow an authenticated Consumer to submit a Review for a Contractor, including a rating from 1 to 5 and an optional written comment up to 500 characters.
2. WHEN a Consumer submits a Review, THE Review_Service SHALL display the Review on the Contractor's Profile within 60 seconds.
3. THE Review_Service SHALL calculate and display the average rating for each Contractor based on all submitted Reviews.
4. IF a Consumer attempts to submit more than one Review for the same Contractor, THEN THE Review_Service SHALL reject the duplicate and return an error.
5. THE Platform SHALL display the total number of Reviews alongside the average rating on each Contractor's Profile and Listing.

---

### Requirement 6: Contractor Ratings for Consumers

**User Story:** As a contractor, I want to rate consumers I've worked with, so that other contractors can make informed decisions about who they take on as clients.

#### Acceptance Criteria

1. THE Review_Service SHALL allow an authenticated Contractor to submit a rating for a Consumer, including a rating from 1 to 5 and an optional written comment up to 500 characters.
2. WHEN a Contractor submits a rating for a Consumer, THE Review_Service SHALL display the rating on the Consumer's profile within 60 seconds.
3. THE Review_Service SHALL calculate and display the average rating for each Consumer based on all submitted Contractor ratings.
4. IF a Contractor attempts to submit more than one rating for the same Consumer, THEN THE Review_Service SHALL reject the duplicate and return an error.
5. THE Platform SHALL display the total number of Contractor ratings alongside the average rating on each Consumer's profile.

---

### Requirement 7: Consumer Inquiry and Contact

**User Story:** As a consumer, I want to contact a contractor directly through the platform, so that I can inquire about their services without sharing my personal contact details upfront.

#### Acceptance Criteria

1. THE Platform SHALL allow an authenticated Consumer to send an inquiry message to a Contractor through a contact form on the Contractor's Profile or Listing page.
2. WHEN a Consumer sends an inquiry, THE Platform SHALL deliver a notification to the Contractor within 60 seconds.
3. THE Platform SHALL allow a Contractor to reply to an inquiry from within the Platform.
4. IF a Consumer sends more than 10 inquiry messages to the same Contractor within a 24-hour period, THEN THE Platform SHALL block further messages and return an error indicating the limit has been reached.

---

### Requirement 8: Categories and Discovery

**User Story:** As a consumer, I want to browse services by category, so that I can discover contractors even when I don't have a specific search term.

#### Acceptance Criteria

1. THE Platform SHALL display a browsable list of all active Categories on the homepage.
2. WHEN a Consumer selects a Category, THE Platform SHALL display all active Listings within that Category.
3. THE Platform SHALL allow an administrator to create, rename, and deactivate Categories.
4. WHEN a Category is deactivated, THE Platform SHALL hide all Listings in that Category from Consumer search results and category browsing within 60 seconds.

---

### Requirement 9: Contractor Verification (Optional Feature)

**User Story:** As a consumer, I want to know which contractors have been verified by the platform, so that I can trust the services I'm considering.

#### Acceptance Criteria

1. WHERE contractor verification is enabled, THE Platform SHALL display a verified badge on the Profile and Listings of verified Contractors.
2. WHERE contractor verification is enabled, THE Platform SHALL allow Consumers to filter search results to show only verified Contractors.
3. WHERE contractor verification is enabled, THE Platform SHALL allow an administrator to grant or revoke verified status for any Contractor.
