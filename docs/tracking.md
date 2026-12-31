## Feature

Centralized Configuration

### What

Created a centralized configuration module (`config.js`) to manage all environment variables.

### Why

Avoid direct use of `process.env` across the application and establish a single source of truth for configuration.

### How

- Created `src/config/config.js`
- Loaded `.env` using `dotenv`
- Grouped configuration into:
  - server
  - database
  - jwt
- Updated `index.js` and `mongodb.js` to use the configuration module.

### Status

✅ Completed


## Feature

API Response Standardization

### What

Introduced a reusable `ApiResponse` class to standardize all successful API responses.

### Why

To ensure every endpoint returns a consistent response structure, making frontend integration simpler and improving maintainability.

### How

- Created `src/utils/ApiResponse.js`
- Updated the health endpoint to use the new response wrapper.

### Status

✅ Completed


## Feature

API Error Handling

### What

Introduced a reusable `ApiError` class and centralized error middleware.

### Why

To standardize error responses and remove duplicate error-handling logic from controllers.

### How

- Created `ApiError`
- Added `error.middleware.js`
- Added `notFound.middleware.js`
- Registered both in `app.js`

### Status

✅ Completed

Date - 10/08/2026

## Feature

API Routing Architecture & Versioning

### What

Moved API routes into a dedicated routing layer and introduced `/api/v1`.

### Why

To keep `app.js` focused on application configuration and make the API scalable as new modules are added.

### How

- Created `routes/index.js`
- Created `routes/health.routes.js`
- Moved the health endpoint into its own route module
- Mounted the router under `/api/v1`
- Kept 404 and global error middleware after all routes

### Result

Health endpoint:

GET /api/v1/health

### Status

✅ Completed


## Feature

Async Handler

### What

Created a reusable asyncHandler utility for asynchronous controllers.

### Why

To avoid repetitive try/catch blocks in every asynchronous controller and forward errors to the centralized error middleware.

### How

Created `src/utils/asyncHandler.js`.

The utility wraps an asynchronous function and forwards rejected promises to Express's `next()` middleware.

### Testing

Tested:
- ApiError
- Unexpected JavaScript Error

Both were correctly handled by the global error middleware.

### Status

✅ Completed

## Feature

Request ID Middleware

### What

Added a unique request identifier to every incoming HTTP request.

### Why

Request IDs allow us to trace individual requests through application logs and simplify debugging in production.

### How

- Used Node.js `crypto.randomUUID()`.
- Stored the ID on `req.requestId`.
- Returned the ID using the `X-Request-ID` response header.
- Accepted an existing `X-Request-ID` from clients for request propagation.

### Testing

Verified:
- Every request receives a unique request ID.
- Request ID is returned in the response headers.
- Existing request IDs can be propagated.

### Status

✅ Completed

## Feature

HTTP Request Logging

### What

Replaced Morgan with a centralized Winston-based HTTP request logger.

### Why

To capture structured request information and prepare the application for production observability and AWS CloudWatch integration.

### How

- Removed Morgan.
- Updated Winston to output structured JSON logs.
- Created `requestLogger.middleware.js`.
- Captured:
  - Request ID
  - HTTP method
  - URL
  - Status code
  - Response time
  - IP address
  - User-Agent
- Used the response `finish` event to calculate actual request duration.

### Status

✅ Completed

## Feature

Graceful Shutdown

### What

Implemented graceful shutdown handling for the HTTP server and MongoDB connection.

### Why

The application must safely release resources when the process receives termination signals from Docker, AWS, CI/CD systems, or the operating system.

### How

- Added `disconnectDB()` to close the MongoDB connection.
- Updated `connectDB()` to throw startup errors instead of terminating the process directly.
- Added SIGINT handling.
- Added SIGTERM handling.
- HTTP server stops accepting new connections.
- Existing requests are allowed to complete.
- MongoDB connection is closed.
- Application exits after cleanup.

### Testing

Verified graceful shutdown using Ctrl+C / SIGINT during local development.

### Status

✅ Completed

Date: 11/08/2026

## Feature

Authentication - User Model Testing

### What

Tested the User model against MongoDB Atlas.

### Why

To verify that the model, password hashing, password comparison, validation, and database persistence work correctly before building the authentication API.

### How

- Created a temporary test user.
- Verified MongoDB persistence.
- Verified bcrypt password hashing.
- Verified correct password comparison.
- Verified incorrect password rejection.
- Removed temporary test data after verification.

### Issues Resolved

- Fixed Mongoose async `pre("save")` middleware usage.
- Fixed MongoDB write concern typo from `majority` to `majority`.

### Status

✅ Completed

### Final Test Result

- New user registration: ✅ 201 Created
- User persisted in MongoDB Atlas: ✅
- Duplicate email: ✅ 409 Conflict
- Password hashing: ✅
- Password excluded from response: ✅
- Public admin role injection prevented: ✅
- MongoDB write concern configuration: ✅

### Status

✅ Completed

## 2026-08-12 — ShopEasy Authentication Progress

### Completed
- [x] User registration service
- [x] User login service
- [x] Password comparison using bcrypt
- [x] JWT token generation
- [x] JWT payload with `userId` and `role`
- [x] JWT authentication middleware
- [x] Authorization header parsing
- [x] JWT verification
- [x] `req.user` population
- [x] Login controller
- [x] Login validation
- [x] Authentication routes
- [x] Protected `/me` endpoint
- [x] Tested registration using Postman
- [x] Tested login using Postman
- [x] Tested protected endpoint using Bearer JWT
- [x] Debugged Mongoose `select: false` password issue

### Authentication Flow Status

Registration: ✅ Working

Login: ✅ Working

JWT Generation: ✅ Working

JWT Verification: ✅ Working

Protected Routes: ✅ Working

Role included in JWT: ✅ Working

### Current Authentication Architecture

routes
↓
validation middleware
↓
controller
↓
service
↓
model / database

Protected routes additionally use:

authMiddleware
↓
jwt.verify()
↓
req.user

### Next Session
- Implement authorization/role checks on top of authentication.
- Continue building authenticated user-side features.
- Use `req.user.userId` to identify the currently authenticated user.
- Begin user-specific resources such as profile, cart, orders, etc.

## 2026-08-21 — Authentication & User Management Progress

### Completed

- [x] JWT authentication implemented
- [x] JWT token generated during login
- [x] JWT authentication middleware implemented
- [x] Protected `/auth/me` route tested successfully
- [x] Role-based authorization middleware implemented
- [x] Admin/user role access tested successfully
- [x] User profile retrieval implemented
- [x] User profile update implemented
- [x] Nested address update implemented
- [x] Password change functionality implemented
- [x] Current password verification implemented
- [x] New password validation implemented
- [x] Confirm password validation implemented
- [x] Password hashing through Mongoose `pre("save")` middleware
- [x] Old password rejected after password change
- [x] New password verified successfully after password change
- [x] All implemented features tested through Postman
- [x] Changes committed and pushed to GitHub

### Current Backend Status

Authentication and user-management foundation is functional.

Current flow:

Request
→ Route
→ Authentication/Authorization
→ Validation
→ Controller
→ Service
→ Model/Database
→ Response

### Latest Completed Feature

**Change Password**

Endpoint:

`PUT /api/v1/users/change-password`

Verified:
- Correct current password → update succeeds
- Incorrect current password → rejected
- Invalid new password → validation fails
- Mismatched confirmation password → validation fails
- Old password after update → login rejected
- New password after update → login succeeds

Date: 22/08/2026

## Current Status

### Completed

* [x] Product schema created
* [x] Product name validation
* [x] Product description validation
* [x] Product price validation
* [x] Integer validation for product price
* [x] Variant schema created
* [x] Variant SKU field
* [x] Variant color field
* [x] Optional variant size
* [x] Variant quantity validation
* [x] Integer validation for variant quantity
* [x] Embedded variants in Product
* [x] Category schema created
* [x] Category name
* [x] Optional category description
* [x] Category slug
* [x] Category → Product reference design
* [x] Product → Category ObjectId reference
* [x] Product schema validation manually tested
* [x] Decimal product price rejected
* [x] Integer product price accepted
* [x] Changes committed and pushed to GitHub
* [x] Working tree confirmed clean

## Current Product Structure

```text
Product
├── name
├── description
├── price
├── category → Category ObjectId
└── variants[]
      ├── sku
      ├── color
      ├── size
      └── quantity
```

## Next Development Stage

### Product Management API

Next session will begin the Product creation flow.

Planned sequence:

```text
Product creation design
        ↓
Request validation
        ↓
Product Service
        ↓
Category existence validation
        ↓
SKU/business-rule handling
        ↓
Create Product
        ↓
Product Controller
        ↓
Product Route
        ↓
JWT authentication
        ↓
Admin authorization
        ↓
API testing
```

## Tomorrow's Goal

Build the architecture and implementation for:

**Create Product**

Target endpoint:

```text
POST /api/v1/products
```

Before implementation, understand the responsibility of:

* Route
* Authentication middleware
* Authorization middleware
* Request validation
* Controller
* Service
* Product model
* Category reference

## 2026-08-25 — Product Creation API

### What we worked on
- Built the Product creation API.
- Added Product service layer, controller, and routes.
- Connected Product routes to the main Express application.
- Added admin-only authorization for product creation.
- Connected product request validation with the existing validation middleware.
- Added Category existence verification in the Product service.
- Tested the complete Product creation flow with Postman.

### Testing completed
- Valid admin request → 201 Created ✅
- Invalid product fields → 400 Bad Request ✅
- Normal user attempting product creation → 403 Forbidden ✅
- Valid MongoDB ObjectId but nonexistent category → 404 Not Found ✅
- Missing authentication token → 401 Unauthorized ✅

### Result
Product creation is working end-to-end through authentication, authorization, validation, controller, service, category verification, and MongoDB persistence.

## 2026-08-27 ## Product Management — CRUD — COMPLETED + TESTED

### Get All Products
`GET /api/v1/products`

- JWT authentication required
- Returns all products
- Category is populated
- Empty database returns an empty array
- Tested successfully

### Get Product by ID
`GET /api/v1/products/:id`

- JWT authentication required
- MongoDB ObjectId format validated
- Invalid ID format returns 400
- Non-existent product returns 404
- Category is populated
- Tested successfully

### Update Product
`PATCH /api/v1/products/:id`

- Admin-only access
- JWT authentication
- Partial updates supported
- Only supplied fields are updated
- Update fields are validated
- Category existence is checked when supplied
- Invalid product ID returns 400
- Non-existent product returns 404
- Empty update request returns 400
- Returns the updated product
- Tested successfully

### Delete Product
`DELETE /api/v1/products/:id`

- Admin-only access
- JWT authentication
- MongoDB ObjectId format validated
- Non-existent product returns 404
- Product successfully deleted
- Returns the deleted product
- Tested successfully

### Authorization Testing

Product management endpoints were tested for:

- No authentication token → 401
- Authenticated non-admin user → 403
- Invalid product ID → 400
- Non-existent product → 404
- Successful operations → 200/201

## 2026-09-10

- Product model now supports simple and variable types.
- Simple products store price + stock at Product level.
- Variable products do not store price + stock at Product level.
- Product creation validation and Postman tests completed.

## 2026-09-11

## Variant Management — IN PROGRESS

### Completed

- Variant Mongoose model created.
- Variant creation endpoint implemented.
- Admin-only authorization implemented.
- Product existence check implemented.
- Simple Products rejected from Variant creation.
- Variant SKU uniqueness enforced.
- Variant price validation implemented.
- Variant stock validation implemented.
- Variant attribute validation implemented.
- Duplicate Variant combination detection implemented.
- Attribute normalization implemented.
- Attribute order independence implemented.
- Postman testing completed.

### Variant Endpoint

POST /api/v1/variants/

Authorization:
- Admin only

### Tests Completed

- Valid Variant for variable Product → 201 Created
- Variant for simple Product → 400 Bad Request
- Nonexistent Product → 404 Not Found
- Duplicate SKU → 409 Conflict
- Duplicate Variant combination → 409 Conflict
- Same combination with different attribute order/capitalization → 409 Conflict

## 2026-09-20 — Product + Variant Creation Transaction

### Completed

- [x] Variable Product creation with initial Variants
- [x] Product + Variant creation wrapped in a MongoDB transaction
- [x] Product created before its Variants
- [x] Multiple Variants created within the same transaction
- [x] Variant creation uses the newly-created Product ID
- [x] Duplicate Variant combination detection during Product creation
- [x] Duplicate SKU handling during Product creation
- [x] Transaction rollback on duplicate Variant combination
- [x] Transaction rollback on duplicate SKU
- [x] Simple Product creation without Variants preserved
- [x] Simple Product rejected when Variants are supplied
- [x] Variable Product requires at least one Variant
- [x] Nested Variant request validation added
- [x] Variant price validation
- [x] Variant stock validation
- [x] Variant SKU validation
- [x] Variant attributes validation
- [x] Attribute name validation
- [x] Attribute value validation
- [x] Duplicate attribute-name validation
- [x] Standalone Variant validation aligned with nested Variant validation

### Transaction Testing

- Variable Product + one Variant → 201 Created 
- Variable Product + multiple Variants → 201 Created 
- Duplicate Variant combination → 409 Conflict + complete rollback 
- Duplicate SKU → 409 Conflict + complete rollback 
- Simple Product without Variants → 201 Created 
- Simple Product with Variants → 400 Bad Request 
- Variable Product without Variants → 400 Bad Request 
- Variable Product with empty Variants array → 400 Bad Request 
- Invalid nested Variant fields → 400 Bad Request 
- Numeric attribute value → accepted 
- Boolean attribute value → accepted 
- Duplicate attribute names → 400 Bad Request 

### Result

Product + Variant creation is now implemented and tested end-to-end.

Variable Products are created together with their initial Variants inside a MongoDB transaction, preventing partially-created Products or Variants when a creation failure occurs.

### Status

Completed

---

## 2026-10-01 — Variant Update

### Completed

- [x] Added Variant update endpoint
- [x] Added PATCH `/api/v1/variants/:id`
- [x] Added Variant ID validation from route parameters
- [x] Added optional SKU update
- [x] Added optional attribute update
- [x] Added optional price update
- [x] Added optional stock update
- [x] Prevented Product reassignment during Variant update
- [x] Added global SKU duplicate detection
- [x] Added duplicate Variant-combination detection
- [x] Excluded the current Variant when checking duplicates
- [x] Added empty PATCH protection
- [x] Enabled Mongoose validators during updates with `runValidators: true`
- [x] Restricted Variant updates to admin users

### Variant Update Testing

- Update price → 200 OK ✅
- Update stock → 200 OK ✅
- Update SKU → 200 OK ✅
- Update attributes → 200 OK ✅
- Duplicate SKU → 409 Conflict ✅
- Duplicate Variant combination → 409 Conflict ✅
- Invalid price → 400 Bad Request ✅
- Invalid stock → 400 Bad Request ✅
- Empty PATCH request → 400 Bad Request ✅
- Nonexistent Variant → 404 Not Found ✅
- Invalid Variant ID → 400 Bad Request ✅

### Result

Variant update is implemented and tested end-to-end.

Only fields explicitly supplied in the PATCH request are updated.

SKU uniqueness and Variant-combination uniqueness are enforced during updates.

### Status

Completed

## 2026-10-30 — Get Product Variants API

### Completed

- Implemented endpoint to retrieve all variants belonging to a Product.
- Added route: `GET /api/v1/products/:productId/variants`.
- Added `productIdValidator` to validate the Product ID.
- Added `getProductVariants` to `variant.controller.js`.
- Added `getProductVariants` to `variant.service.js`.
- Verified that the Product exists before retrieving its variants.
- Implemented retrieval using `Variant.find({ product: productId })`.
- Applied authentication middleware.
- Allowed authenticated users to retrieve variants without requiring the admin role.
- Tested the endpoint using Postman.

### Test Results

| Test Case                         | Expected Status            | Result |
| --------------------------------- | -------------------------- | ------ |
| Existing Product with variants    | 200 OK                     | Passed |
| Existing Product without variants | 200 OK with an empty array | Passed |
| Nonexistent Product               | 404 Not Found              | Passed |
| Missing authentication            | 401 Unauthorized           | Passed |
| Normal authenticated user         | 200 OK                     | Passed |
| Malformed Product ID              | 400 Bad Request            | Passed |

### Current Status

**Get Product Variants API: COMPLETED AND TESTED**

Endpoint:
`GET /api/v1/products/:productId/variants`

### Next Session

- Review the overall Variant implementation.
- Update and verify project documentation.
- Commit the completed changes to Git if they have not already been committed.

## 2026-11-17 — Delete Product Variant API

### Completed

- [ ] Implemented the Delete Variant API.
- [ ] Added endpoint: `DELETE /api/v1/variants/:variantId`.
- [ ] Implemented `deleteVariant` in `variant.controller.js`.
- [ ] Implemented `deleteVariant` in `variant.service.js`.
- [ ] Added Variant ID validation using `deleteIdValidator`.
- [ ] Applied authentication middleware.
- [ ] Restricted Variant deletion to admin users.
- [ ] Checked whether the requested Variant exists.
- [ ] Retrieved the associated Product ID from the existing Variant.
- [ ] Verified that the associated Product exists.
- [ ] Used `Variant.countDocuments()` with `$ne` to count the remaining variants, excluding the current Variant.
- [ ] Prevented deletion of the last remaining Variant of a variable Product.
- [ ] Implemented deletion using `Variant.findByIdAndDelete()`.
- [ ] Returned the deleted Variant in the success response.
- [ ] Tested the endpoint successfully using Postman.

### Test Results

| Test Case                                                | Expected Status  | Result |
| -------------------------------------------------------- | ---------------- | ------ |
| Admin deletes a Variant with multiple variants available | 200 OK           | Passed |
| Admin attempts to delete the last remaining Variant      | 409 Conflict     | Passed |
| Nonexistent Variant ID                                   | 404 Not Found    | Passed |
| Invalid Variant ID                                       | 400 Bad Request  | Passed |
| Missing authentication                                   | 401 Unauthorized | Passed |
| Normal user attempts Variant deletion                    | 403 Forbidden    | Passed |

### Current Status

**Delete Variant API: COMPLETED AND TESTED**

Endpoint: `DELETE /api/v1/variants/:variantId`

### Next Session

- Commit and push the completed changes to GitHub.
- Continue with the next ShopEasy feature: Product–Variant consistency and inventory management.

### Product Cascade Deletion — Completed (2026-11-19)

**Feature:** Admin-only Product deletion with transactional cascade deletion of associated Variants.

**Endpoint:** `DELETE /api/v1/products/:id`

**Implementation completed:**
- Reused the existing Product deletion endpoint and service.
- Added MongoDB session and transaction handling.
- Validated the Product ID before starting the transaction.
- Verified Product existence using the transaction session.
- Deleted all associated Variants using `Variant.deleteMany()` within the same session.
- Deleted the Product using the same session.
- Committed the transaction after successful deletion.
- Aborted the transaction on failure.
- Ensured session cleanup using `finally` and `session.endSession()`.

**Testing completed:**
1. Delete Product with multiple Variants — 200 OK.
2. Delete Product without Variants — 200 OK.
3. Delete nonexistent Product — 404 Not Found.
4. Invalid Product ID — 400 Bad Request.
5. Missing authentication token — 401 Unauthorized.
6. Normal user attempts deletion — 403 Forbidden.
7. Transaction rollback after simulated failure — 500 Internal Server Error; Product and both Variants remained intact.

**Status:** Implementation and functional testing completed.

---

## Product–Variant Consistency Review & Hardening
**Date:** 21 November 2026  
**Status:** Completed

### Changes Implemented
- **Blocked top-level `price` updates on `variable` products:** Updated `updateProduct` in `services/product.service.js` to reject `price` updates when `product.type === "variable"` with HTTP `400` (`VARIABLE_PRODUCT_PRICE_NOT_ALLOWED`).
- **Fixed `category` update persistence:** Added missing `updateData.category = category` assignment inside `updateProduct` after verifying category existence.
- **Enabled update schema validation:** Passed `runValidators: true` to `Product.findByIdAndUpdate()`.
- **Schema-level consistency guard:** Added a `pre("validate")` hook in `models/Product.js` using `this.invalidate()` to prevent `variable` products from storing top-level `price` or `stock`.

### Postman Tests Verified
1. `PATCH /api/v1/products/:id` (variable product with `price`) → `400 Bad Request` (`VARIABLE_PRODUCT_PRICE_NOT_ALLOWED`).
2. `PATCH /api/v1/products/:id` (simple product with `price`) → `200 OK`, price updated.
3. `PATCH /api/v1/products/:id` (valid `category`) → `200 OK`, category updated.
4. `PATCH /api/v1/products/:id` (non-existent `category`) → `404 Not Found` (`CATEGORY_NOT_FOUND`).
5. `POST /api/v1/products` (valid variable product with `variants` array) → `201 Created` (regression check passed).

**Date:** 23 November 2026
**Status:** Completed

## Priority 2: Inventory Management — Completed

- [x] **Inventory Domain Design:** Finalized stock ownership rules (`Product.stock` for `simple` products, `Variant.stock` for `variable` products) and relative delta adjustments (`+` / `-`) to prevent lost updates.
- [x] **`services/inventory.service.js`:**
  - [x] `deductStock`: Atomic conditional decrement (`stock: { $gte: quantity }`, `$inc: { stock: -quantity }`) with MongoDB `session` support.
  - [x] `restoreStock`: Atomic stock restoration (`$inc: { stock: quantity }`) with MongoDB `session` support for order cancellations/failures.
  - [x] `adjustStock`: Admin relative stock adjustment (`+` restock / `-` shrinkage) with `minRequiredStock` floor guard to prevent negative inventory.
  - [x] `checkAvailability`: Non-mutating stock verification returning `{ available, availableStock, requestedQuantity }`.
- [x] **HTTP Layer & Validation:**
  - [x] Created `validations/inventory.validators.js` (validating `productId`, optional `variantId`, and non-zero integer `quantityChange`).
  - [x] Created `controllers/inventory.controller.js` (`adjustInventoryStock`).
  - [x] Created `routes/inventory.routes.js` (`PATCH /api/v1/inventory/adjust`) protected by `authMiddleware` + `verifyRole(["admin"])`.
- [x] **Postman Verification:** Verified simple restock (`+10`), simple deduction (`-3`), variable variant restock (`+5`), negative stock rejection (`409 INSUFFICIENT_STOCK`), missing variant ID on variable product (`400`), and zero/string quantity rejection (`400`).

## Next Up: Priority 3 — Shopping Cart System
- [ ] `models/Cart.js` (One cart per user, live price calculation at read/checkout)
- [ ] `services/cart.service.js` (Add/merge items, update quantity, remove item, clear cart)
- [ ] Cart validators, controller, routes, and Postman tests

## Milestone Progress

* [x] **Priority 1:** Authentication, RBAC & Product Catalog (`simple` + `variable` products/variants)
* [x] **Priority 2:** Atomic Inventory Management (`$inc` + `$gte` concurrency-safe stock checks & adjustments)
* [x] **Priority 3:** Shopping Cart System (`2026-11-30`)
  * [x] `models/Cart.js` (`cartItemSchema` + `unique` user index)
  * [x] `services/cart.service.js` (`getCart`, `addItemToCart`, `updateCartItemQuantity`, `removeCartItem`, `clearCart`, `formatCartResponse`)
  * [x] `validations/cart.validators.js`, `controllers/cart.controller.js`, `routes/cart.routes.js`
  * [x] Postman end-to-end verification (7/7 scenarios passing)
* [ ] **Priority 4:** Orders & Checkout (Transactional stock deduction, price snapshots, order history & cancellation) — *Next*

* [x] **Priority 4:** Orders & Checkout (`2026-12-18`)
  * [x] `models/Order.js` (price snapshots, `shippingAddress` subdocument, indexed `user`)
  * [x] `services/order.service.js` (`placeOrder`, `getUserOrders`, `getOrderById`, `cancelOrder`)
  * [x] `validations/order.validators.js`, `controllers/order.controller.js`, `routes/order.routes.js`
  * [x] Integration audit & fixes (`deductStock`/`restoreStock`, `quantity`, `session` propagation)
  * [x] Verified all 7 test scenarios including atomic rollback & duplicate-cancel prevention

  * [x] **Priority 5:** Admin Order Management (`2026-12-23`)
  * [x] `ALLOWED_TRANSITIONS` state machine in `order.service.js`
  * [x] `getAllOrders()` (filterable, paginated, `Promise.all`)
  * [x] `updateOrderStatus()` (optimistic concurrency + `cancelOrder` reuse)
  * [x] `express-validator` rules, controller handlers, and RBAC-protected routes (`/admin/all` above `/:orderId`)
  * [x] Verified all 5 admin test cases (RBAC, filter/pagination, valid transition, invalid transition, admin cancel stock restoration)
* [ ] **Next Up:**
  * [ ] MongoDB Compound Indexing (`{ user: 1, createdAt: -1 }`, `{ orderStatus: 1, createdAt: -1 }`) + `.explain("executionStats")`
  * [ ] Tiered Rate Limiting (`express-rate-limit` for auth, orders, general API)
  * [ ] Cleanup remaining `{ new: true }` → `{ returnDocument: "after" }` warnings

  * [x] **Priority 6:** Performance, Security & Cleanup (`2026-12-30`)
  * [x] MongoDB Compound Indexing on `Order` (`{ user: 1, createdAt: -1 }`, `{ orderStatus: 1, createdAt: -1 }`) + dropped redundant `user_1`
  * [x] Targeted `Variant` index (`{ product: 1 }`) + skipped speculative indexes on `Variant`/`Product`
  * [x] Unified `src/scripts/checkIndexes.js` with `--sync` guard and verified `COLLSCAN`/`SORT` → `IXSCAN`
  * [x] Tiered Rate Limiting (`generalLimiter`, `authLimiter`, `orderLimiter`) via `express-rate-limit`, verified in Postman
  * [x] Cleanup remaining `{ new: true }` → `{ returnDocument: "after" }` across `inventory`, `order`, `product`, and `variant` services

* [x] **Phase 1, Step 1 — Production Hardening (`2026-12-31`)**
  * [x] Fixed `SIGINT` typo and `server = app.listen(...)` in `index.js`; verified 4-line graceful shutdown
  * [x] Mounted unthrottled `/health` (`200`/`503`), fixed `ApiResponse.success`, switched `express-rate-limit` to named export, gated DNS override to `development`
* [x] **Phase 1, Step 2 — Order Idempotency (`2026-12-31`)**
  * [x] Added `IdempotencyKey` model (`{ user: 1, key: 1 }` unique + 24h TTL) and `idempotencyKeyValidator`
  * [x] Implemented canonical payload hashing and atomic completion inside `session.withTransaction`
  * [x] Fixed inverted `variant.isActive` check and field-aware `11000` error handling
  * [x] Passed all 6 scenarios including concurrent race (`409 IDEMPOTENCY_IN_PROGRESS` + `201`)
* [ ] **Phase 1, Step 3 — Focused Integration Tests (Next Session)**