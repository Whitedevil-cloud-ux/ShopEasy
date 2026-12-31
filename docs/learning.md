# API Response Standardization

## What?

A reusable wrapper that ensures every successful API returns the same JSON structure.

## Why?

- Consistent API design
- Easier frontend development
- Better documentation
- Simpler testing

## Standard Format

{
  success,
  statusCode,
  message,
  data
}

# ApiError

## What?

A custom error class extending JavaScript's built-in `Error`.

## Why?

- Standardized errors
- Easier debugging
- Cleaner controllers
- Centralized error handling

## Benefits

- Every API returns the same error format.
- Logging happens in one place.
- Business logic stays focused on business rules.

## What is morgan? 
- It is an HTTP request logger middleware specifically built for Node.js.
- Its only job: To automatically intercept incoming HTTP requests to your express server and log details about them (e.g., the HTTP method, the URL route, the status code, and how long the response took).
- Example output: GET /api/v1/health 200 4.192 ms - 74

## What is winston?
- It is a highly versatile, general-purpose loggin library for Node.js.
- Its job: to log anything happening in your application - not just HTTP requests. This includes database connection errors, background job statuses, business logic events, and debugging information.
- Key feature: It supports transports, meaning you can tell Winston to save "Error" logs to a file, send "Critical" logs to a monitoring service (like Datadog or AWS CloudWatch), and print "info" logs to your local console. 

# API Versioning

## What?

API versioning allows different versions of an API to coexist.

## Why?

It prevents breaking existing clients when introducing incompatible API changes.

## Example

/api/v1/products

/api/v2/products

## Key Takeaway

API versioning is particularly useful when APIs have external consumers or need backward compatibility.

# Async Handler

## What?

A higher-order function that wraps asynchronous Express handlers and forwards rejected promises to the error middleware.

## Why?

Without it, controllers often contain repetitive try/catch blocks.

## Flow

Request
→ Controller
→ Promise rejection
→ next(error)
→ Global Error Middleware
→ Response

## Key Takeaway

Keep business logic separate from repetitive error-handling boilerplate.

# Request ID

## What?

A unique identifier associated with an HTTP request.

## Why?

It allows developers to trace a request through logs and distributed services.

## Example

Request:

GET /api/v1/orders

Request ID:

8f72a1c4-...

## Production Use

Request IDs become especially useful with:

- Microservices
- Load balancers
- Reverse proxies
- CloudWatch
- Distributed tracing

## Key Takeaway

A request ID connects application events belonging to the same request.

# HTTP Request Logging

## What?

HTTP request logging records information about incoming HTTP requests and their resulting responses.

## Why?

It helps with:

- Debugging
- Performance analysis
- Security investigations
- Production monitoring
- Request tracing

## Information Captured

- Request ID
- HTTP method
- URL
- Status code
- Response time
- IP address
- User-Agent

## Why Structured Logs?

JSON logs can be easily parsed, searched, filtered, and processed by systems such as AWS CloudWatch.

## Key Takeaway

Application logs should be structured and useful for diagnosing real production problems.

# Graceful Shutdown

## What?

Graceful shutdown is the controlled termination of an application where active resources are cleaned up before the process exits.

## Why?

Applications running in production environments may receive termination signals during:

- Docker container replacement
- EC2 deployments
- CI/CD deployments
- Server restarts
- Application updates

## Important Signals

### SIGINT

Commonly generated when a process is interrupted manually, such as Ctrl+C.

### SIGTERM

A standard termination signal commonly used by process managers, containers, and orchestration systems.

## Shutdown Flow

SIGTERM / SIGINT
→ Stop accepting new requests
→ Finish active requests
→ Close MongoDB
→ Exit

## Key Takeaway

Production applications should cleanly release resources before terminating.

## 2026-08-12 — Authentication & JWT

### Learned
- JWT authentication flow from login to protected routes.
- `jwt.sign()` creates a JWT using a payload and `JWT_SECRET`.
- JWT payload currently contains:
  - `userId`
  - `role`
- `jwt.verify()` validates the token signature and expiration and returns the decoded payload.
- `Authorization` header uses the format:
  `Bearer <token>`
- `req.headers.authorization` is used to access the Authorization header.
- `access.split(" ")[1]` extracts the JWT from the Bearer token.
- `req.user = decoded` makes authenticated user information available to downstream controllers.
- Mongoose `select: false` can hide sensitive fields such as passwords by default.
- `.select("+password")` explicitly includes the password only when authentication requires it.
- Authentication business logic belongs in the service layer, while controllers handle HTTP requests/responses.
- Authentication middleware should protect routes that require an already-authenticated user; login itself should not use JWT middleware.
- `express-validator` validates request data before it reaches the controller.

### Debugging Learned
- A registration request failed because `confirmPassword` was required by the validator but missing from the Postman request.
- Login initially failed because `password` was configured with `select: false` in the User model.
- Fixed the login query using:
  `User.findOne({ email }).select("+password")`
- Verified registration, login, JWT creation, JWT verification, and a protected `/me` endpoint through Postman.

### Important Mental Model
Register:
Request → Validation → Controller → Service → Database

Login:
Request → Validation → Controller → Service → Password Verification → JWT Creation → Response

Protected Request:
Request + Bearer JWT → Auth Middleware → JWT Verification → `req.user` → Controller

## Authentication & User Management — Lessons Learned

### JWT Authentication

Learned how JWT authentication works across the request lifecycle:

1. User logs in
2. Server verifies credentials
3. Server generates JWT
4. Client sends JWT using `Authorization: Bearer <token>`
5. Authentication middleware verifies the token
6. User information is attached to `req.user`
7. Protected controllers/services use the authenticated user ID

### Role-Based Authorization

Learned that authentication and authorization are different:

- Authentication → "Who are you?"
- Authorization → "Are you allowed to do this?"

Implemented role-based access using the authenticated user's role.

### Express Validator

Learned how to create reusable validation rules.

Important concepts:

- `body()`
- `.notEmpty()`
- `.isLength()`
- `.matches()`
- `.custom()`
- `validationResult()`

### Custom Validation

`custom()` is useful when validation depends on another field.

Example:

```js
.custom((confirmPassword, { req }) => {
    if (confirmPassword !== req.body.newPassword) {
        throw new Error("Passwords do not match");
    }

    return true;
})

Date: 22/08/2026

## Product & Category Schema Session

### 1. Embedded Subdocuments

Learned how to use a separate Mongoose schema as an embedded subdocument.

```js
variants: [variantSchema]
```

This means a Product can contain multiple variants, and every variant follows the rules defined by `variantSchema`.

Example structure:

```text
Product
└── variants[]
      ├── sku
      ├── color
      ├── size
      └── quantity
```

### 2. Custom Mongoose Validation

Learned the difference between `validate`, `validator`, and `message`.

```js
validate: {
    validator: Number.isInteger,
    message: "Product price must be an integer",
}
```

* `validate` defines a custom validation rule.
* `validator` is the function that performs the actual check.
* `message` is returned when the validation fails.

Also learned that a function can be passed to Mongoose without calling it immediately:

```js
Number.isInteger
```

rather than:

```js
Number.isInteger()
```

### 3. Integer Validation

Product price and variant quantity must contain whole numbers.

Examples:

```text
999    → valid
0      → valid
999.5  → invalid
```

`Number.isInteger()` was used for this validation.

### 4. `unique` vs Validation

Learned that:

```js
unique: true
```

is not a normal Mongoose validation rule.

It is related to creating a unique database index.

This is different from rules such as:

```text
required
min
max
minLength
maxLength
validate
```

### 5. Embedded Documents vs References

Learned the difference between embedding and referencing.

Variants are embedded:

```js
variants: [variantSchema]
```

because variants belong directly to a Product.

Categories are referenced:

```js
category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
}
```

because a Category is an independent document that can be associated with many Products.

### 6. Category References

The Product now stores the Category's MongoDB ObjectId instead of storing the category name directly.

Conceptually:

```text
Product.category
      ↓
Category._id
```

This creates a one-to-many relationship:

```text
Category
 ├── Product
 ├── Product
 └── Product
```

### 7. SKU

Learned that SKU means **Stock Keeping Unit**.

A SKU identifies a specific inventory variant rather than just the general product.

Example:

```text
Classic T-Shirt
├── TSH-RED-M
├── TSH-RED-L
└── TSH-BLU-M
```

SKU uniqueness will be handled properly when the inventory/product creation logic is implemented.

### 8. Backend Slug Generation

Learned that a category slug should be generated by the backend rather than requiring the seller/client to provide it.

Example:

```text
Men's Clothing
        ↓
mens-clothing
```

The Category Service will be responsible for the category creation workflow, while the actual slug transformation may eventually be extracted into a reusable utility.

### 9. Schema Validation Testing

Created a temporary Product validation test without saving the document to MongoDB.

Tested:

```text
price: 999.5
→ validation failed
```

Then:

```text
price: 999
→ validation passed
```

This confirmed that the custom integer validation is working correctly.

## 2026-08-25 — Product Creation API

### What I learned

#### Controller vs Service
- The controller handles the HTTP request and response.
- The service contains the business logic.
- The controller calls the service instead of directly performing business logic.

#### Validation vs Business Logic
- Request validation checks whether the input has the correct structure and format.
- The service checks business/data conditions.
- Example:
  - `isMongoId()` checks whether the category value has a valid MongoDB ObjectId format.
  - `Category.findById()` checks whether that category actually exists.

#### Middleware order
The Product creation request follows:

POST /api/v1/products
→ authMiddleware
→ verifyRole(["admin"])
→ productValidator
→ validation middleware
→ controller
→ service
→ MongoDB

- Authentication must run before role authorization because the role middleware uses `req.user`.
- Validation happens before the controller so invalid requests don't reach the business logic.

#### Service function design
- Used one object as the argument to `createProduct()` instead of multiple positional arguments.
- This makes the service easier to extend when more product fields are added later.

#### HTTP status codes
- `201` → resource successfully created
- `400` → invalid request data
- `401` → authentication missing/invalid
- `403` → authenticated but not authorized
- `404` → referenced category does not exist

### Understanding
I am increasingly able to build new modules by studying the existing ShopEasy patterns and adapting them. Sometimes I need time to understand the code, but I understand the purpose and flow after working through it.

## 2026-08-27 

### What I learned
- I've learned about mongoose.Types.ObjectId.isValid(), it's used to check whether the id passed is of valid format or not
- req.params.id it's use to fetch the id from the url(uniform resource locator)

```md
## Product Management — Key Learnings

### Service vs Controller Responsibilities

The controller handles HTTP-related responsibilities:

- reading request parameters/body
- calling the service
- returning the HTTP response
- passing errors to `next(error)`

The service handles business logic and database operations.

Example flow:

Request
→ Route
→ Middleware
→ Controller
→ Service
→ Model/Database
→ Response

### Validation vs Business Logic

Validation/middleware checks whether the input itself is valid.

Examples:
- required fields
- string length
- integer price
- valid MongoDB ID format

The service checks business/data conditions.

Example:

A category ID can have a valid MongoDB format but still not exist in the database.

Therefore:

Valid format ≠ existing database record.

### MongoDB ObjectId Validation

Learned to distinguish:

```js
mongoose.Types.ObjectId.isValid(productId)

## Product Management — Concepts Learned

### Controller-Service-Model Flow

Implemented the complete request flow:

Request
→ Route
→ Middleware
→ Controller
→ Service
→ Model
→ MongoDB
→ Response

Controllers handle HTTP concerns while services contain business logic and database operations.

### Partial Updates with PATCH

Learned that PATCH is appropriate when only selected fields need to be changed.

For example:

```json
{
  "price": 1500
}
```

## 2026-09-10

- Conditional validation based on another request field.
- Difference between request validation and Mongoose validation.
- Why express-validator custom validators need to explicitly succeed with return true.
- Controller/service data flow when adding new fields.

## 2026-09-11

## Variant Management — Concepts Learned

### Separate Product and Variant Models

A Variant is stored in a separate MongoDB collection rather than being embedded inside the Product document.

The Variant contains a reference to the Product:

Product
→ Variant

This allows each purchasable configuration to exist as its own document.

---

### Product Type and Business Rules

ShopEasy supports:

- simple Product
- variable Product

Simple Products use Product-level price and stock.

Variable Products use Variant-level price and stock.

A Variant can only belong to a variable Product.

---

### Mongoose Mixed Type

Variant attributes use flexible values.

An attribute value can be:

- string
- number
- boolean

Mongoose `Schema.Types.Mixed` is useful when a field intentionally supports multiple data types.

Additional validation is required because Mixed does not provide strict type enforcement by itself.

---

### Array Validation

The Variant `attributes` field is an array of attribute objects.

The model validates that:

- at least one attribute exists
- attribute names are unique within the Variant

This demonstrates the difference between validating a field's basic type and validating a business rule involving multiple array elements.

---

### Normalization

Attribute names are normalized using:

trim → lowercase

String attribute values are normalized using:

trim → lowercase

Normalization allows logically equivalent values to be compared consistently.

Example:

" Blue "
"blue"
"BLUE"

are treated as the same value for duplicate-combination checking.

---

### Deterministic Variation Key

A variation key is generated to compare Variant combinations.

Process:

1. Normalize attributes.
2. Sort attributes by attribute name.
3. Convert the normalized array using `JSON.stringify()`.

Sorting is important because attribute order should not affect the identity of a Variant combination.

Example:

Color = Blue, Size = M

and:

Size = M, Color = Blue

represent the same combination.

---

### Array.prototype.some()

`.some()` is useful when checking whether at least one existing Variant satisfies a condition.

Concept:

existingVariants
→ check each Variant
→ if one variation key matches
→ duplicateVariant = true

This is different from `.map()`, which transforms every element.

---

### Business Conflict vs Database Conflict

ShopEasy has two different duplicate cases:

Duplicate SKU:
- enforced by MongoDB unique constraint
- returns 409 Conflict

Duplicate attribute combination:
- detected by application/service business logic
- returns 409 Conflict

Both represent conflicts, but they are detected at different layers.

---

### Error Semantics

Variant-related errors follow the project's established HTTP conventions:

400:
Invalid request or incompatible Product type

404:
Product does not exist

409:
Resource conflicts with an existing resource

---

### Important Architectural Lesson

A variable Product requiring at least one Variant cannot be solved simply by making a Variant field required on the Product model because Product and Variant are separate documents.

This creates a lifecycle/transaction problem:

Product creation
→ Variant creation

If both must succeed together, atomicity becomes important.

This will be addressed in the next implementation stage.

---

## 2026-09-20 — Product + Variant Transactions

### MongoDB Transactions

Learned why MongoDB transactions are needed when creating related documents that must succeed or fail together.

For a variable Product:

Product creation
→ Variant creation
→ Commit transaction

If any Variant creation fails:

Product creation
→ Variant creation fails
→ Abort transaction
→ Product is rolled back

This prevents partially-created Products.

---

### Mongoose Sessions

Learned that MongoDB transactions in Mongoose use a session.

The session must be passed to database operations that should participate in the transaction.

Example:

```js
const session = await mongoose.startSession();

session.startTransaction();

await Product.create(
    [{ ... }],
    { session }
);

await Variant.create(
    [{ ... }],
    { session }
);

await session.commitTransaction();

```

## Transaction Lifecycle

Start Session
      ↓
Start Transaction
      ↓
Validate required database references
      ↓
Create Product
      ↓
Create Variants
      ↓
Commit Transaction

# If an error occurs: 

Error
 ↓
Abort Transaction
 ↓
Rollback all changes
 ↓
End Session

---

## 2026-10-01 — Variant Update

### PATCH and Partial Updates

Learned how PATCH can be used to update only the fields supplied by the client.

For example:

```json
{
    "stock": 35
}

```

## 2026-10-30 — Retrieving Product Variants

### Learned

#### 1. Nested Resource Routes

Endpoint:

`GET /api/v1/products/:productId/variants`

This endpoint retrieves Variants belonging to a particular Product.

The route expresses the relationship between the two resources: Product and Variant.

#### 2. Controller-Service Separation

The controller receives the request and passes the Product ID to the service.

The service handles database queries and business rules.

Flow:

Request
→ Route
→ Authentication
→ Validation
→ Controller
→ Service
→ Product Model
→ Variant Model
→ Response

#### 3. Checking Resource Existence

A valid MongoDB ObjectId does not guarantee that a Product exists.

The service first checks whether the Product exists using `Product.findById(productId)`.

If it does not exist, the service throws a `404 Not Found` error with the code `PRODUCT_NOT_FOUND`.

#### 4. Retrieving Related Documents

The service uses:

`Variant.find({ product: productId })`

This query retrieves all Variant documents whose `product` field references the requested Product.

Because `find()` returns an array, the result can contain multiple Variants or no Variants.

#### 5. Empty Arrays and HTTP Status Codes

If a Product exists but has no Variants, the endpoint returns `200 OK` with an empty array.

This is different from `404 Not Found`, which indicates that the requested Product does not exist.

#### 6. Authentication and Authorization

Authentication verifies the user's identity.

Authorization determines whether that user is allowed to perform an operation.

The endpoint requires authentication but does not require the admin role because reading Variants is permitted for ordinary authenticated users.

#### 7. Validation Before Controller Execution

`productIdValidator` validates the `productId` path parameter.

The validation middleware rejects malformed IDs with `400 Bad Request` before the controller executes.

### Debugging Learned

- A malformed MongoDB ObjectId should be rejected during request validation.
- A valid ID that does not match an existing Product should produce a not-found error.
- A logger must reference variables that actually exist in the current scope.
- When a service returns an array, logging should use the Product ID or other relevant request metadata rather than assuming a single Variant object exists.

### Important Mental Model

**Valid ID ≠ Existing Resource**

A request can contain a correctly formatted ObjectId that does not correspond to any document in MongoDB.

Therefore, format validation and database existence checks serve different purposes.

## 2026-11-17 — Learning: Delete Product Variant API

### 1. Mongoose `findById()`

Learned how to retrieve a Variant using its MongoDB document ID.

```javascript
const existingVariant = await Variant.findById(variantId);
```

The method returns the matching document or `null` if it doesn't exist.

### 2. Understanding Document Relationships

Learned how to retrieve the associated Product ID directly from the Variant document.

```javascript
const productId = existingVariant.product;
```

This avoids unnecessarily depending on a Product ID supplied by the client.

### 3. Mongoose `countDocuments()`

Learned that `countDocuments()` is more suitable than `find()` when only the number of matching documents is required.

```javascript
const remainingVariants = await Variant.countDocuments({
    product: productId,
    _id: { $ne: variantId }
});
```

### 4. MongoDB `$ne` Operator

Learned that `$ne` means "not equal".

It allows us to exclude the current Variant while counting the other variants belonging to the same Product.

### 5. Mongoose `findByIdAndDelete()`

Learned how to delete a document using its ID and receive the deleted document in return.

```javascript
const deletedVariant = await Variant.findByIdAndDelete(variantId);
```

### 6. HTTP 409 Conflict

Learned when to use `409 Conflict` for a business-rule violation.

ShopEasy prevents deleting the last remaining Variant of a variable Product.

### 7. Authentication vs Authorization

Understood the difference between:

- Authentication: Verifying whether the user is logged in.
- Authorization: Verifying whether the authenticated user has permission to perform an operation.

Only admins can delete Variants.

### 8. Asynchronous Operations

Learned why `await` is necessary when calling asynchronous Mongoose operations to obtain their resolved results.

### 9. Important Engineering Consideration

Identified a possible race condition when multiple Variant deletion requests execute simultaneously.

The last-variant protection needs additional concurrency safeguards before being considered production-safe.

### Learning: MongoDB Transactions and Cascade Deletion (2026-11-19)

**1. MongoDB Sessions**
- A session provides the context for database operations participating in a transaction.
- Mongoose creates a session using `mongoose.startSession()`.
- The same session must be passed to all operations belonging to the transaction.
- `session.endSession()` releases the session.

**2. MongoDB Transactions**
- `session.startTransaction()` starts a transaction.
- `session.commitTransaction()` commits successful operations.
- `session.abortTransaction()` aborts the transaction and rolls back its changes.
- `session.inTransaction()` checks whether a transaction is active.

**3. Atomicity**
Atomicity means all operations in a transaction succeed together or none of their changes are committed.

In ShopEasy:
- Delete all associated Variants.
- Delete the parent Product.
- Commit both operations together.
- If Product deletion fails after Variant deletion, abort the transaction to preserve the original database state.

**4. Mongoose Queries**
- `Variant.deleteMany({ product: productId }, { session })` deletes all Variants associated with a Product within the transaction.
- `Product.findByIdAndDelete(productId, { session })` deletes the Product within the same transaction.
- `deleteMany()` can successfully delete zero documents when no matching Variants exist.

**5. Important distinction**
Deleting an individual Variant has a business rule preventing deletion of the last Variant of a variable Product. Deleting the entire Product is different: all associated Variants can be deleted as part of the cascade operation.

**Key takeaway:** Transactions protect database consistency when multiple related operations must succeed or fail together.

---

## Product–Variant Consistency & Defense in Depth (21 November 2026)
- **Validator vs. Service Layer Responsibilities:** Request validators (`express-validator`) only inspect incoming request payloads (`req.body`, `req.params`) and cannot query MongoDB. Business rules that depend on existing database state (such as checking `product.type` before allowing a `price` update) must live in the service layer.
- **Defense in Depth Across Layers:** Enforcing domain rules across three layers—validator (HTTP input), service (business logic), and Mongoose schema hooks (`pre("validate")`)—ensures data integrity even if internal scripts or future services bypass HTTP routes.
- **Mongoose `pre("validate")` & `this.invalidate()`:** Synchronous `pre("validate")` hooks run on document creation/saving (`this` refers to the document) and allow marking specific fields invalid with `this.invalidate(field, message)`.
- **Mongoose Update Validators:** `findByIdAndUpdate` does not run schema validators unless `{ runValidators: true }` is explicitly passed in the options object.

**Date:** 23 November 2026

## Priority 2: Inventory Management — Key Learnings

1. **Race Conditions & Atomic Operations (`$inc` + `$gte`):**
   - Learned why a traditional `findById()` -> `if (stock >= qty)` -> `save()` flow fails under concurrent traffic and how MongoDB's single-document atomic `findOneAndUpdate` solves both race conditions and negative stock in one query.
2. **Lost Update Problem (`$inc` vs. `$set`):**
   - Understood why admin inventory adjustments should apply relative deltas (`+10` / `-3`) instead of overwriting absolute stock numbers while live orders are occurring.
3. **Composable Transaction Sessions:**
   - Learned that low-level service helpers (`deductStock`, `restoreStock`) should accept a `session` parameter from the caller rather than calling `mongoose.startSession()` themselves, so multiple operations can share one rollback boundary.
4. **Mongoose Query Signatures & Type Checks:**
   - Reinforced the difference between `findByIdAndUpdate(id, update, options)` (takes an ID directly) and `findOneAndUpdate(filter, update, options)` (takes a filter object).
   - Practiced strict runtime type validation (`!Number.isInteger(value) || value === 0`) to prevent string-coerced numbers or zero-delta requests from slipping past HTTP body parsing.

   ## 2026-11-30 — Shopping Cart Architecture, Subdocuments & Live Pricing

### Key Concepts Learned
* **Mongoose Subdocument Schemas (`cartItemSchema`):** Defining line items as a dedicated `new mongoose.Schema({...})` instead of a plain inline object instructs Mongoose to generate a unique `_id` per cart row. This enables one-line lookups and deletions using `cart.items.id(itemId)` and `item.deleteOne()`.
* **Dynamic Read-Time Pricing:** Storing only product/variant references and quantities in the `Cart` collection—and computing `unitPrice`, `itemTotal`, and `subtotal` at read-time via `.populate()`—prevents stale prices when catalog items are updated or deactivated.
* **ObjectId Validation Safety:** Always validate IDs with `mongoose.Types.ObjectId.isValid(id)` *before* running database queries (`findById` / `findOne`), and avoid invoking `mongoose.Types.ObjectId(id)` without `new` (which throws a `TypeError`).
* **JWT User ID Resolution:** Standardizing `const userId = req.user.id || req.user._id || req.user.userId` in controllers prevents `undefined` ID errors across different JWT payload/document shapes.

## 2026-12-18 — Transactional Order/Inventory Integration & Rollback Verification

### Bugs Found & Fixed
* **`order.service.js` calling `adjustStock()` instead of `deductStock()`/`restoreStock()`:** `adjustStock()` did not accept a MongoDB `session`, so writes ran outside the checkout transaction and could not roll back.
* **Parameter mismatch (`adjustment` vs `quantity`):** `deductStock()` and `restoreStock()` expect positive integer `quantity`, not `adjustment`.
* **Missing variant availability check:** Added check in `placeOrder()` for missing/inactive variants on `variable` products.
* **Pagination typo:** Restored missing `page` field in `getUserOrders()`.
* **Controller typo:** Fixed `userId.troString()` → `userId.toString()` in `cancelOrder()`.
* **Inventory error message cleanup:** Replaced `"insufficient funds in the stock"` with `"Insufficient stock available"` and standardized error code to `INSUFFICIENT_STOCK`.

### Key Concepts Verified
* **ACID Atomicity with `session.withTransaction()`:** Verified via Test 6—when item #2 failed with `409 INSUFFICIENT_STOCK`, item #1's stock deduction rolled back (`27 → 27`) and the cart remained intact.
* **Idempotent Cancellation:** Using `findOneAndUpdate({ _id: orderId, orderStatus: { $in: ["pending", "confirmed"] } }, { $set: { orderStatus: "cancelled" } }, { new: true, session })` prevents duplicate cancellation and double stock restoration.
* **Soft State Transitions:** Cancelled orders stay in the `orders` collection (`orderStatus: "cancelled"`) for audit trail, receipts, and duplicate-cancel protection.

## 2026-12-23 — Admin Order Management & Lifecycle State Machine

### What We Built
* `GET /api/v1/orders/admin/all` — Admin-only, paginated listing of all orders with optional `orderStatus` filter.
* `PATCH /api/v1/orders/:orderId/status` — Admin-only endpoint to transition an order's status along a strict lifecycle.
* `ALLOWED_TRANSITIONS` state machine (`pending → confirmed → shipped → delivered`, with `cancelled` allowed from `pending`/`confirmed`, and `delivered`/`cancelled` as terminal states).
* Updated validators (`express-validator`), controller handlers, and admin-protected routes.

### Why It Matters (Interview Concepts)
* **Finite State Machine (FSM) at the Service Layer:** Expressing `ALLOWED_TRANSITIONS` as an adjacency-list map gives $O(1)$ lookup (`ALLOWED_TRANSITIONS[current]?.includes(next)`) and prevents invalid jumps like `confirmed → delivered` or `cancelled → confirmed` regardless of client/UI behavior.
* **Optimistic Concurrency Control:** Updating with `Order.findOneAndUpdate({ _id: orderId, orderStatus: order.orderStatus }, { $set: { orderStatus: newStatus } }, { returnDocument: "after" })` prevents two admins from silently overwriting each other's concurrent status changes.
* **Parallel Queries with `Promise.all`:** Running `Order.find()` and `Order.countDocuments()` concurrently in `getAllOrders()` cuts round-trip latency compared to awaiting them sequentially.
* **DRY Transactional Reuse:** Delegating `newStatus === "cancelled"` to `cancelOrder({ orderId, userId: adminUserId, isAdmin: true })` keeps atomic stock restoration in one single place.
* **Express Route Ordering:** Static routes (`/admin/all`) must be mounted **before** parameterized routes (`/:orderId`), otherwise Express treats `"admin"` as an `:orderId` param.

### Bugs Found & Fixed
* **Service layer:** Added missing `orderStatus` parameter, `skip` calculation, `totalPages`, `const` instead of `var`, and `await Promise.all([...])` in `getAllOrders()`; used strict equality (`===`) in `updateOrderStatus()`.
* **Routes/Validators:** Switched from Joi-style `validateQuery`/`validate(schema)` to the repo's `express-validator` middleware pattern, removed duplicate `authMiddleware` (already applied via `router.use(authMiddleware)`), and moved `/admin/all` above `/:orderId`.
* **Controller:** Fixed `TypeError: Cannot read properties of undefined (reading 'toString')` in `updateOrderStatus()` caused by reading the wrong property on `req.user` (`req.user._id` was `undefined`).
* **Test data cleanup:** Cleared the leftover out-of-stock item (`Classic T-Shirt Blue M`, `stock: 0`) from Test 6 before placing a fresh `pending` order.

### Verification Summary (All 5 Passed)
* **Test 1:** Non-admin blocked from `GET /api/v1/orders/admin/all` (`403 Forbidden`).
* **Test 2:** Admin listing with `?orderStatus=pending&page=1&limit=10` (`200 OK` + pagination metadata).
* **Test 3:** Valid transition `pending → confirmed` (`200 OK`).
* **Test 4:** Invalid transition `confirmed → delivered` blocked (`409 Conflict`, `INVALID_STATUS_TRANSITION`).
* **Test 5:** Admin cancel `confirmed → cancelled` succeeded (`200 OK`) and restored stock.

## 2026-12-30 — MongoDB Indexing, Tiered Rate Limiting & Mongoose Cleanup

### What We Built
* **MongoDB Indexing (`Order` & `Variant`):**
  * Added compound indexes `{ user: 1, createdAt: -1 }` and `{ orderStatus: 1, createdAt: -1 }` on `Order`, and dropped the redundant standalone `user_1` index.
  * Added `{ product: 1 }` on `Variant` to accelerate product-to-variant lookups.
  * Unified diagnostics in `server/src/scripts/checkIndexes.js` with a read-only default mode and an explicit `--sync` flag for `syncIndexes()`. Fixed `.env` loading via `path.resolve(__dirname, "../../.env")` so the script works from any directory.
* **Tiered Rate Limiting (`express-rate-limit`):**
  * Created `server/src/middleware/rateLimiter.middleware.js` with a shared `createLimiter()` helper using `standardHeaders: true`, `legacyHeaders: false`, and `limit` (v7+ syntax), forwarding `429` errors into the global `errorHandler`.
  * `generalLimiter`: `/api/v1` — `100` req / `15 min`, IP-based (`RATE_LIMIT_EXCEEDED`).
  * `authLimiter`: `/api/v1/auth` — `10` req / `15 min`, IP-based (`AUTH_RATE_LIMIT_EXCEEDED`).
  * `orderLimiter`: `POST /api/v1/orders` (mounted after `authMiddleware`, before `placeOrderValidator`) — `5` req / `1 min`, keyed by user ID (`ORDER_RATE_LIMIT_EXCEEDED`).
  * Added production-only `app.set("trust proxy", 1)` in `src/app.js` (to avoid grouping all users under a proxy IP without opening `X-Forwarded-For` spoofing when directly exposed).
* **Mongoose Deprecation Cleanup:**
  * Replaced all 9 `new: true` options with `returnDocument: "after"` across `inventory.service.js` (6), `order.service.js` (1), `product.service.js` (1), and `variant.service.js` (1). Left `learning.md` untouched to preserve historical notes.

### Why It Matters (Interview Concepts)
* **ESR Rule (Equality → Sort → Range):** Ordering `Order` indexes as `{ user: 1, createdAt: -1 }` and `{ orderStatus: 1, createdAt: -1 }` matches both the equality filter and descending sort, avoiding a blocking in-memory `SORT` stage.
* **Left-Prefix Rule:** Because `{ user: 1, createdAt: -1 }` starts with `user`, keeping a separate `user_1` index adds unnecessary write and memory overhead. `syncIndexes()` removes obsolete indexes that Mongoose's default dev `autoIndex` does not drop.
* **Restrained Indexing (Avoiding DML Overhead):** We intentionally skipped `{ product: 1, isActive: 1 }` (`isActive` does not exist on `variantSchema`), `{ product: 1, stock: 1 }` (`stock` is updated on every checkout/cancellation), a multikey `attributes` index, and `{ type: 1, isActive: 1 }` on `Product` until real catalog query/sort patterns justify them.
* **Per-User vs. Per-IP Rate Limiting:** Keying `orderLimiter` by `req.user` prevents one heavy user on shared Wi-Fi or carrier NAT from blocking other legitimate shoppers behind the same IP.
* **Scaling Limitation (`MemoryStore`):** Default `express-rate-limit` counters live in process memory, reset on restart, and aren't shared across multiple instances. In a horizontally scaled deployment, swap in a shared store such as Redis (`rate-limit-redis`).

### Before vs. After Benchmark (`checkIndexes.js`)
| Query | Before | After | Index Used | Docs Examined | Keys Examined |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Order: getUserOrders` | `SORT` → `FETCH` | `FETCH` → `IXSCAN` | `user_1_createdAt_-1` | `3 → 3` | `3 → 3` |
| `Order: getAllOrders (cancelled)` | `SORT` → `COLLSCAN` | `FETCH` → `IXSCAN` | `orderStatus_1_createdAt_-1` | `3 → 3` | `0 → 3` |
| `Order: getAllOrders (pending)` | — | `FETCH` → `IXSCAN` | `orderStatus_1_createdAt_-1` | `0` | `0` |
| `Variant: findByProduct` | `COLLSCAN` | `FETCH` → `IXSCAN` | `product_1` | `7 → 1` | `0 → 1` |

### Verification Summary
* `checkIndexes.js` confirmed active `Order` indexes `['_id_', 'orderNumber_1', 'user_1_createdAt_-1', 'orderStatus_1_createdAt_-1']` and `Variant` indexes `['_id_', 'sku_1', 'product_1']`.
* Verified `orderLimiter` (`RateLimit-Limit: 5`, countdown to `0`, then `429`), `authLimiter`, and `generalLimiter` in Postman.
* Replaced all 9 `new: true` occurrences in `server/src/services/` with `returnDocument: "after"`.

### Graceful Shutdown & Transactional Idempotency
* Debugged silent exits on `Ctrl+C` (`"SIGNINT"` typo) and skipped `HTTP server closed` logs (unassigned `server` reference in `startServer()`).
* Learned why completing idempotency records inside the DB transaction avoids the crash gap of monkey-patching `res.json()` in middleware.
* Saw atomic duplicate-key protection (`11000`) work under real concurrency: one request won the lock (`201`) while the simultaneous request received `409 IDEMPOTENCY_IN_PROGRESS` with `Retry-After: 2`.