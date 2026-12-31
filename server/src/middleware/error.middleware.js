const logger = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
  if(err.code === 11000) {
    err.statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    if(field === "sku") {
      err.message = "SKU already exists";
    } else if(field === "email") {
      err.message = "Email already exists";
    } else if(field === "orderNumber") {
      err.message = "Order number conflict, please retry";
    } else if(field === "key") {
      err.message = "Duplicate idempotency key";
    } else {
      err.message = "Duplicate value already exists";
    }
  }
  const statusCode = err.statusCode || 500;

  if(err.retryAfter) {
    res.set("Retry-After", String(err.retryAfter));
  }

  logger.error("Request failed", {
    requestId: req.requestId,
    method: req.method,
    url: req.originalUrl,
    statusCode,
    error: err.message,
    stack: err.stack,
  });

  return res.status(err.statusCode || 500).json({
    success: false,
    statusCode,
    ...(typeof err.code === "string" && statusCode !== 500 ? { code: err.code } : {}),
    message: statusCode == 500 ? "Internal server error" : err.message,
  });
};

module.exports = errorHandler;