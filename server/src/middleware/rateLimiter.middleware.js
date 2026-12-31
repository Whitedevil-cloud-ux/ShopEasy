const { rateLimit } = require("express-rate-limit");

const createLimiter = ({
    windowMs,
    limit,
    message,
    code = "RATE_LIMIT_EXCEEDED",
    keyGenerator,
    skipSuccessfulRequests = false,
}) => 
    rateLimit({
        windowMs,
        limit, // v7+ option (older v6 used `max`)
        standardHeaders: true, // sends RateLimit-* headers
        legacyHeaders: false, // omits deprecated X-RateLimit-* headers
        skipSuccessfulRequests,
        ...(keyGenerator ? { keyGenerator }: {}),
        handler: (req, res, next, options) => {
            const error = new Error(message);
            error.statusCode = options.statusCode; // 429
            error.code = code;
            
            return next(error);
        },
    });

// 1. General API tier (lenient, IP-based)
const generalLimiter = createLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 100,
    message: "Too many requests from this IP. Please try again later.",
});

// 2. Auth tier (strict, IP-based)
const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: "Too many authentication attempts. Please try again after 15 minutes",
    code: "AUTH_RATE_LIMIT_EXCEEDED",
});

// 3. Order checkout tier (mount After authMiddleware so req.user is populated)
const orderLimiter = createLimiter({
    windowMs: 60 * 1000, // 1 minute
    limit: 5, 
    message: "Too many order requests. Please wait a minute before trying again.",
    code: "ORDER_RATE_LIMIT_EXCEEDED",
    keyGenerator: (req) => String(req.user.userId || req.user.id || req.user._id),
});

module.exports = { generalLimiter, authLimiter, orderLimiter };