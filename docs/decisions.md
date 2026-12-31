## ADR-002

### Decision

Use a centralized configuration module instead of accessing `process.env` directly.

### Rationale

- Cleaner code
- Easier testing
- Better maintainability
- Single source of truth
- Simplifies environment management

### Status

Accepted

## ADR-003

### Decision

Use Winston as the centralized logging library for application and HTTP request logs.

### Alternatives Considered

- console.log
- Morgan + Winston
- Winston only

### Decision

Winston only.

### Rationale

Using one logging system provides:

- Consistent log format
- Centralized configuration
- Structured JSON logging
- Easier CloudWatch integration
- Fewer dependencies

### Status

Accepted

## ADR-005

### Decision

Implement graceful shutdown handling for the HTTP server and MongoDB connection.

### Why

ShopEasy will eventually run in Docker and AWS infrastructure where processes can receive SIGTERM during deployments and container replacement.

### Consequences

The application now:

- Handles SIGINT and SIGTERM.
- Stops accepting new HTTP requests.
- Allows active requests to finish.
- Closes MongoDB connections.
- Exits cleanly.

### Status

Accepted

## 2026-08-12 — Authentication Architecture Decisions

### JWT Payload
Decision:
JWT payload will contain the user's MongoDB `_id` and `role`.

```js
{
    userId,
    role
}


### Add this to `decisions.md`

```md
## Architecture Decisions — Authentication & User Management

### 1. JWT-based authentication

Decision:

Use JWT for API authentication.

Reason:

- Stateless authentication
- Suitable for REST APIs
- Easy integration with protected routes
- User identity can be extracted from the token

---

### 2. Authentication middleware

Decision:

JWT verification is handled through middleware rather than individual controllers.

Reason:

Keeps authentication logic centralized and reusable.

---

### 3. Role-based authorization

Decision:

Authorization is handled separately from authentication.

Reason:

A valid JWT only proves the user's identity. Route access must additionally depend on the user's role.

---

### 4. Controller-Service separation

Decision:

Business logic belongs in services rather than controllers.

Reason:

- Controllers remain thin
- Business logic becomes reusable
- Easier testing
- Cleaner architecture

---

### 5. Password hashing through Mongoose middleware

Decision:

Hash passwords automatically through the User model's `pre("save")` hook.

Reason:

Prevents password hashing logic from being duplicated across services.

---

### 6. Password field excluded by default

Decision:

Keep the User password field configured with:

```js
select: false

Date: 22/08/2026

## Product & Category Schema Decisions

### Product

The Product model will contain:

* `name` — required string
* `description` — required string
* `price` — required non-negative integer
* `category` — reference to the Category model using ObjectId
* `variants` — array of embedded Variant subdocuments

### Variant

Each Product variant will contain:

* `sku` — required string
* `color` — required string
* `size` — optional string
* `quantity` — required non-negative integer

### Why variants are embedded

Variants are directly associated with their Product and contain inventory-specific information such as SKU and quantity.

Therefore, variants are represented as embedded subdocuments:

```js
variants: [variantSchema]
```

### Why Category is a separate model

Category is an independent entity that can be shared by many Products.

Products therefore reference Category using:

```js
category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
}
```

### Category

The Category model will contain:

* `name` — required
* `description` — optional
* `slug` — required and unique

### Slug generation

The client/seller will not be responsible for generating the slug.

The backend will generate the slug from the category name during category creation.

Example:

```text
Men's Clothing → mens-clothing
```

Category creation/business logic belongs in the Service layer.

### Price design

Product price will be stored as an integer representing the base product price.

Taxes, delivery fees, discounts and other transaction-specific amounts will be calculated later at the cart/order level rather than stored in the Product model.

### SKU design

SKU belongs to the Variant rather than the Product because each variant represents a distinct inventory item.

SKU uniqueness will be handled as part of the product/inventory implementation rather than blindly treating `unique: true` as ordinary validation.

### Current relationship design

```text
Category
   ↑
   │ ObjectId reference
   │
Product
   │
   └── variants[]
          ├── sku
          ├── color
          ├── size
          └── quantity
```
## 2026-08-25 — Product Creation API Decisions

### Decision 1 — Product creation is admin-only

```Product creation currently requires:

- text
JWT authentication
        ↓
Admin role authorization
```

## 2026-08-27

---

This one is important because we've made several actual architectural decisions today.

Add:

```md
## Product Management Decisions

### Product Authorization

Product creation, update, and deletion are restricted to users with the `admin` role.

Current policy:

- User → cannot manage product data
- Admin → can create, update, and delete products

The authorization middleware is kept separate from authentication.

### Product Update Uses PATCH

Product updates use:

`PATCH /api/v1/products/:id`

rather than requiring the complete product object.

Reason:

An administrator may want to change only one field, such as price, without resending the complete product.

### Partial Update Strategy

Only fields explicitly supplied by the administrator are included in the update operation.

`undefined` fields are ignored.

This prevents unspecified fields from being overwritten.

### Empty PATCH Requests

A PATCH request containing no updateable fields returns:

- HTTP 400
- `NO_FIELD_UPDATED`

Reason:

An update request should contain at least one actual change.

### Product ID Validation

Product IDs are explicitly checked with Mongoose ObjectId validation before database operations.

Invalid format:

- HTTP 400
- `INVALID_FORMAT`

A correctly formatted ID that does not correspond to an existing product returns:

- HTTP 404
- `PRODUCT_NOT_FOUND`

### Category Integrity

When a category is supplied during product creation or update:

1. The category ID format is validated.
2. The category document is checked for existence.

This prevents products from referencing a category that does not exist.

### Product Deletion

Product deletion returns the deleted product document after successful deletion.

A missing product returns 404 rather than silently succeeding.

### Product API Testing

Product CRUD endpoints were tested through Postman for both successful and failure scenarios before considering the feature complete.

## 2026-09-10

ShopEasy supports two product types: simple and variable. Simple products own price and stock at the Product level, while variable products delegate price and stock to their separate Variant documents. Product-level price/stock are rejected for variable products rather than silently ignored.

## 2026-09-11

## Variant Architecture Decisions

### Variant as a Separate Collection

Decision:
Store Variants in a separate MongoDB collection.

Reason:
A Variant represents an individual purchasable configuration and has its own SKU, price and stock.

Variant references Product through:

product: ObjectId

---

### Variant Belongs Only to Variable Products

Decision:
A Variant may only be created for a Product whose type is `variable`.

Reason:
Simple Products have their own Product-level price and stock and do not require purchasable configurations.

Attempting to create a Variant for a simple Product returns:

400 Bad Request

---

### SKU Is Globally Unique

Decision:
SKU must be unique across ShopEasy.

Reason:
SKU is an inventory/business identifier rather than merely a Product-specific identifier.

MongoDB enforces the uniqueness constraint.

Duplicate SKU:

409 Conflict

---

### Variant Combination Must Be Unique Per Product

Decision:
Two Variants belonging to the same Product cannot have the same attribute combination.

Reason:
Two Variants representing the same purchasable configuration would be redundant even if their SKUs are different.

Example:

Variant A:
Color = Blue
Size = M

Variant B:
Size = M
Color = Blue

These represent the same combination.

---

### Attribute Order Is Not Significant

Decision:
Attribute order does not determine Variant identity.

Reason:
`Color + Size` and `Size + Color` describe the same configuration.

Implementation:
- normalize attributes
- sort by attribute name
- generate deterministic variation key

---

### Case and Whitespace Are Not Significant for Comparison

Decision:
Attribute names and string values are normalized using trimming and lowercase conversion before comparison.

Reason:
Values such as:

" Blue "
"BLUE"
"blue"

should not create separate Variant combinations.

---

### Variation Key Is Generated Rather Than Stored

Decision:
Generate the variation key in the service when checking for duplicate combinations rather than storing it as a required Variant field.

Reason:
The key is currently an implementation detail used for comparison rather than part of the external Variant data model.

The key is generated using:

JSON.stringify(normalizedAndSortedAttributes)

---

### Duplicate Variation Uses 409 Conflict

Decision:
A duplicate attribute combination returns:

409 Conflict

with:

DUPLICATE_VARIATION

Reason:
The request is valid in structure but conflicts with an existing Variant combination.

---

### Variable Product Must Eventually Have at Least One Variant

Decision:
A variable Product must not ultimately exist without at least one Variant.

Current status:
Not yet implemented.

Reason:
Product and Variant are separate MongoDB documents. Enforcing this invariant requires careful handling of the Product + Variant creation lifecycle and potentially a transaction.

This decision will be implemented in the next stage rather than using an incomplete workaround.

---

## 2026-09-20 — Product + Variant Transaction Decisions

### Variable Product Creation Must Be Atomic

Decision:

Variable Product creation and creation of its initial Variants must happen inside the same MongoDB transaction.

Reason:

A variable Product must have at least one Variant.

Because Product and Variant are stored in separate MongoDB collections, creating the Product first and the Variants afterward could otherwise leave an incomplete Product if Variant creation fails.

Therefore:

Product creation
+
Initial Variant creation(s)
↓
Same transaction

Either all operations succeed or all operations are rolled back.

---

### Product Service Owns the Transaction

Decision:

The Product service is responsible for starting, committing, aborting, and ending the transaction during Product creation.

Reason:

Creating the Product is the parent operation that determines whether Variant creation is required.

The Product service therefore controls the complete lifecycle:

```text
Start Session
    ↓
Start Transaction
    ↓
Create Product
    ↓
Create initial Variants
    ↓
Commit

```
# If any operation fails: 
Error
 ↓
Abort Transaction
 ↓
Rollback Product + Variants
 ↓
End Session


---

## 3. `decisions.md`

Add this at the end:

```md
---

## 2026-10-01 — Variant Update Decisions

### Variant Product Relationship Is Immutable

Decision:

A Variant cannot be moved to another Product through the Variant update endpoint.

Reason:

A Variant represents a specific purchasable configuration belonging to a particular Product.

Allowing the Product reference to change could create duplicate combinations in another Product and introduce additional inventory consistency problems.

Therefore, the Variant update endpoint does not accept `product` as an updateable field.

---

### Variant Update Uses PATCH

Decision:

Variant updates use:

```text
PATCH /api/v1/variants/:id
```

## 2026-10-30 — Variant Retrieval API Decisions

### Decision 1 — Use a Nested Product Route

**Decision**

Retrieve a Product's Variants through:

`GET /api/v1/products/:productId/variants`

**Reason**

Variants belong to a Product. A nested route makes this relationship explicit and allows clients to request the Variants associated with a particular Product.

### Decision 2 — Keep Variant Retrieval Logic in the Service Layer

**Decision**

The controller delegates retrieval to `variantService.getProductVariants()`.

**Reason**

- Keeps controllers focused on HTTP request and response handling.
- Keeps database operations and business logic in the service layer.
- Improves maintainability and separation of concerns.

### Decision 3 — Verify Product Existence Before Retrieving Variants

**Decision**

The service checks whether the Product exists before querying the Variant collection.

**Reason**

A Product ID may be valid in format but may not reference an existing Product.

**Expected behavior**

- Invalid Product ID format: `400 Bad Request`.
- Valid ID for a nonexistent Product: `404 Not Found`.
- Existing Product: retrieve its Variants.

### Decision 4 — Return an Empty Array When a Product Has No Variants

**Decision**

An existing Product without Variants returns `200 OK` with an empty array.

**Reason**

The Product exists, and the query completed successfully. An empty result does not mean the Product itself is missing.

### Decision 5 — Allow Authenticated Users to Read Variants

**Decision**

The endpoint requires authentication but does not require the admin role.

**Reason**

Reading product information is permitted for ordinary authenticated users. Administrative privileges remain necessary for restricted Variant mutations.

### Decision 6 — Validate the Product ID at the Route Level

**Decision**

Use the reusable `productIdValidator` before the controller executes.

**Reason**

- Rejects malformed IDs early.
- Separates input validation from business logic.
- Keeps route behavior consistent with other Product endpoints.

### Status

**Accepted and implemented.**

## 2026-11-17 — Delete Variant Business Rules

### Decision 1: Only Admins Can Delete Variants

Variant deletion is restricted to authenticated admin users.

**Reason:**
Deleting product variants changes the product catalogue and inventory structure. Normal users should not have permission to perform this operation.

### Decision 2: A Variable Product Must Have at Least One Variant

The system must not allow deletion of the last remaining Variant belonging to a variable Product.

**Implementation:**
- Count the other variants belonging to the same Product.
- Exclude the current Variant using MongoDB's `$ne` operator.
- If no other variants exist, reject the deletion with `409 Conflict`.

**Reason:**
A variable Product must have at least one purchasable option.

### Decision 3: Product ID Is Retrieved From the Variant

The Product ID is obtained from the existing Variant document instead of accepting it separately from the client.

**Reason:**
Each Variant already contains a reference to its parent Product. Using this relationship avoids relying on potentially incorrect client-supplied Product IDs.

### Decision 4: Use `findByIdAndDelete()` for Variant Deletion

The system uses Mongoose's `findByIdAndDelete()` method.

**Reason:**
It deletes the Variant using its ID and returns the deleted document, allowing the API to include it in the success response.

### Decision 5: Product Deletion Is a Separate Operation

Deleting the last Variant must not automatically delete its parent Product.

If an admin wants to remove the complete Product, that must be handled through a separate Product deletion operation.

**Reason:**
Variant deletion and Product deletion are separate administrative operations with different business consequences.

### Future Improvement: Concurrent Variant Deletion

The current last-variant validation can be affected by simultaneous deletion requests.

Additional concurrency safeguards must be implemented to ensure that a variable Product cannot end up without variants due to concurrent operations.

### Decision: Transactional Cascade Deletion of Products (2026-11-19)

**Decision:** Use MongoDB transactions to implement Product cascade deletion.

**Chosen approach:**
When an admin deletes a Product, all associated Variants are deleted first, followed by the Product, within the same MongoDB transaction.

**Reasoning:**
- A Product and its Variants are related database records.
- Deleting the Product without deleting its Variants could leave orphaned Variant documents.
- Independent deletion operations could leave inconsistent data if one operation succeeds and another fails.
- A transaction ensures atomicity and protects database consistency.

**Alternatives considered:**
- Delete the Product without deleting Variants — rejected because it leaves orphaned records.
- Delete Variants and Product independently — rejected because partial failure could cause inconsistency.

**Implementation details:**
- Use one MongoDB session for all transactional operations.
- Commit only after all deletion operations succeed.
- Abort on failure.
- Close the session in `finally`.

**Trade-off:** Transactions add some implementation complexity but provide stronger consistency guarantees.

**Status:** Implemented and tested, including a simulated transaction failure.

---

## Enforce Single Source of Truth for Variable Product Pricing & Stock
**Date:** 21 November 2026  
**Context:** While `variable` products were blocked from having top-level `price` and `stock` during creation, `PATCH /api/v1/products/:id` and the Mongoose schema previously allowed a top-level `price` to be added later, creating conflicting price sources between a Product and its Variants.  
**Decision:**
1. Reject any `PATCH` request attempting to set `price` on a `variable` product with HTTP `400` (`VARIABLE_PRODUCT_PRICE_NOT_ALLOWED`) in `product.service.js`.
2. Enforce a `pre("validate")` guard in `models/Product.js` so `variable` products can never store top-level `price` or `stock` at the schema level.  
**Consequence:** Pricing and stock for `variable` products remain strictly owned by their `Variant` documents across all creation and update paths.

**Date:** 23 November 2026
## ADR-006: Dedicated Inventory Service (`inventory.service.js`)
- **Context:** Stock updates are needed across multiple modules (Admin manual restocks, Shopping Cart availability checks, Order checkout deductions, and Order cancellation restorations).
- **Decision:** Centralized all inventory logic into `services/inventory.service.js` rather than embedding stock mutations inside `product.service.js` or controllers.
- **Consequences:** Single source of truth for stock ownership (`Product` vs. `Variant`) and variant-product ownership verification; reusable across future Cart, Order, and Payment workflows.

## ADR-007: Atomic Conditional `$inc` Over Read-Then-Write
- **Context:** Concurrent checkout requests on low-stock items can cause a race condition where two requests read `stock: 1` simultaneously and both decrement stock, resulting in `-1` inventory.
- **Decision:** Used MongoDB atomic `findOneAndUpdate` with a conditional filter (`{ _id, stock: { $gte: quantity } }`) combined with `$inc`.
- **Consequences:** Eliminates race conditions and guarantees stock can never drop below `0` at the database level without requiring pessimistic locks.

## ADR-008: Relative Delta Adjustments (`quantityChange`) Over Absolute Overwrites
- **Context:** If an admin overwrites stock with an absolute number (`$set: { stock: 20 }`) at the exact moment a customer places an order, the customer's deduction is overwritten (Lost Update Problem).
- **Decision:** Implemented `adjustStock` using relative integer deltas (`+10` or `-3`) via `$inc`, using `minRequiredStock = quantityChange < 0 ? Math.abs(quantityChange) : 0` to guard negative adjustments.
- **Consequences:** Concurrent customer orders and admin warehouse updates commute accurately without losing stock counts.

## ADR-009: Caller-Managed MongoDB Transactions for Stock Operations
- **Context:** `deductStock` and `restoreStock` will be invoked inside multi-document Order transactions.
- **Decision:** Accepted an optional `session` parameter in `deductStock` and `restoreStock` instead of starting internal sessions inside the inventory helpers.
- **Consequences:** Allows the orchestrating service (`order.service.js`) to wrap order creation/cancellation and multiple item stock mutations inside a single atomic transaction.

## ADR-003: Single-Cart-Per-User with Dynamic Pricing & Subdocument Line Items
* **Date:** 2026-11-30
* **Status:** Accepted & Implemented
* **Context:** Users need a persistent shopping cart supporting both `simple` products and `variable` product variants without duplicating price logic or serving outdated prices.
* **Decision:**
  1. Enforce a `1:1` relationship between `User` and `Cart` via `unique: true` on `cartSchema.user`.
  2. Use a nested `cartItemSchema` so each item receives a distinct subdocument `_id` for `PATCH /api/v1/cart/items/:itemId` and `DELETE /api/v1/cart/items/:itemId`.
  3. Omit `price` from `Cart`; calculate live `unitPrice` and `subtotal` dynamically in `formatCartResponse()` while filtering out deleted or inactive (`isActive === false`) products/variants.
  4. Merge duplicate `(product, variant)` additions into the existing cart row and verify total merged quantity against `inventoryService.checkAvailability()`.
* **Consequences:** Cart reads always reflect current catalog pricing and availability; checkout (`Priority 4`) will snapshot these live prices onto the `Order` document.

## ADR-004: Atomic Checkout & Idempotent Order Cancellation via MongoDB Transactions
* **Date:** 2026-12-18
* **Status:** Accepted & Verified
* **Decision:**
  1. `order.service.js` must use `inventoryService.deductStock()` and `inventoryService.restoreStock()` with `quantity` and `session` propagation (never `adjustStock()`).
  2. Cancellation performs a conditional state transition (`orderStatus: { $in: ["pending", "confirmed"] }` → `"cancelled"`) inside the transaction before restoring stock.
  3. Cancelled orders are retained (never deleted) to preserve audit trail and prevent duplicate cancellations.

  ## ADR-005: Order Lifecycle State Machine & Admin Order Management
* **Date:** 2026-12-23
* **Status:** Accepted & Verified
* **Context:** Admins need to list all orders and progress them through fulfillment without allowing illegal state jumps, concurrent overwrites, or skipped stock restoration.
* **Decision:**
  1. Enforce transitions in `order.service.js` via an `ALLOWED_TRANSITIONS` adjacency-list map (`pending → confirmed → shipped → delivered`; `cancelled` allowed only from `pending`/`confirmed`).
  2. Use optimistic concurrency control (`{ _id: orderId, orderStatus: order.orderStatus }`) with `{ returnDocument: "after" }` in `findOneAndUpdate()`.
  3. Delegate admin cancellations to `cancelOrder({ isAdmin: true })` so stock restoration always runs inside the existing MongoDB transaction.
  4. Protect admin endpoints with `verifyRole(["admin"])` and mount `/admin/all` above `/:orderId`.
* **Consequences:** Prevents invalid state corruption and lost updates while reusing tested cancellation logic.

## ADR-006: Targeted Indexing Strategy (ESR Rule & DML Trade-Offs)
* **Date:** 2026-12-30
* **Status:** Accepted & Verified
* **Context:** Order listings ran blocking in-memory `SORT` / `COLLSCAN` stages, and variant lookups by product ran `COLLSCAN`. Preemptively indexing every field would add storage and write overhead.
* **Decision:**
  1. Add `{ user: 1, createdAt: -1 }` and `{ orderStatus: 1, createdAt: -1 }` on `Order`, removing the redundant standalone `user_1` index via `syncIndexes()`.
  2. Add `{ product: 1 }` on `Variant` only; skip non-existent fields (`isActive`), hot write fields (`stock`), multikey `attributes`, and unverified `Product` compound indexes.
  3. Keep `src/scripts/checkIndexes.js` read-only by default and gate `syncIndexes()` behind `--sync` instead of running it on every server boot.
* **Consequences:** All measured order and variant queries now use `IXSCAN` without in-memory `SORT` while keeping write overhead minimal. Unfiltered admin listing (`GET /api/v1/orders/admin/all` without `orderStatus`) can receive `{ createdAt: -1 }` later if it becomes a hot path.

## ADR-007: Tiered Rate Limiting with User-Keyed Checkout Protection
* **Date:** 2026-12-30
* **Status:** Accepted & Verified
* **Context:** Different endpoints carry different abuse profiles—auth routes face credential stuffing, checkout routes face rapid lock contention, and general APIs need basic scraping/retry-loop protection.
* **Decision:**
  1. Implement `generalLimiter` (`100 / 15 min` IP on `/api/v1`), `authLimiter` (`10 / 15 min` IP on `/api/v1/auth`), and `orderLimiter` (`5 / 1 min` per authenticated user on `POST /api/v1/orders`).
  2. Mount `generalLimiter` and `authLimiter` after `requestId` and `requestLogger` so `429` responses remain traceable in logs, and mount `orderLimiter` after `authMiddleware` and before request validators.
  3. Enable `trust proxy` only when `NODE_ENV === "production"`.
* **Consequences:** Protects sensitive routes with consistent JSON `429` responses without throttling shared-IP users during checkout. Horizontal scaling later requires swapping `MemoryStore` for a shared store like Redis.

### Order Idempotency Strategy (`2026-12-31`)
* **Optional header, strict when provided:** Clients may omit `Idempotency-Key`, while sent headers are validated (1–128 chars, restricted charset).
* **Per-user unique index + 24h TTL:** Scoped by `{ user: 1, key: 1 }` so different users can reuse the same key safely; documents expire automatically via MongoDB TTL.
* **Canonical payload hashing:** `stableStringify` + SHA-256 ensures reordered JSON keys match while changed values return `422 IDEMPOTENCY_KEY_REUSED`.
* **Transactional completion (not middleware):** Marking the key `completed` inside `order.service.js`'s `session.withTransaction` keeps stock deduction, order creation, cart clearing, and idempotency state atomic. Failed `"processing"` locks are deleted in `catch` so retries work after fixing the issue.