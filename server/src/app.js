const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const apiRoutes = require("./routes");
const notFound = require("./middleware/notFound.middleware");
const errorHandler = require("./middleware/error.middleware");
const requestId = require("./middleware/requestId.middleware");
const requestLogger = require("./middleware/requestLogger.middleware");
const { generalLimiter, authLimiter } = require("./middleware/rateLimiter.middleware");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const productRoutes = require("./routes/product.routes");
const variantRoutes = require("./routes/variant.routes");
const inventoryRoutes = require("./routes/inventory.routes");
const cartRoutes = require("./routes/cart.routes");
const orderRoutes = require("./routes/order.routes");

const app = express();

// Enable only when deployed behind a trusted reverse proxy (e.g., Nginx, Render, Cloudflare)
if(process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(helmet());

// Request tracking
app.use(requestId);
app.use(requestLogger);

// Rate limiting (after request tracking so 429s get logged with requestId)
app.use("/api/v1", generalLimiter);
app.use("/api/v1/auth", authLimiter);

// Routes
app.use("/api/v1", apiRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/variants", variantRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/orders", orderRoutes);

// 404 middleware
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;