const { body, param, query, header } = require("express-validator");
const { placeOrder } = require("../services/order.service");

const idempotencyKeyValidator = [
    header("idempotency-key")
        .optional()
        .isString()
        .withMessage("Idempotency-key must be a string")
        .trim()
        .notEmpty()
        .withMessage("Idempotency-Key header cannot be empty")
        .isLength({ min: 1, max: 128 })
        .withMessage("Idempotency-Key must be between 1 and 128 characters")
        .matches(/^[A-Za-z0-9._:-]+$/)
        .withMessage("Idempotency-Key may only contain letters, numbers, dots, underscores, colons, and hypens"),
];

const placeOrderValidator = [
    body("shippingAddress")
        .isObject()
        .withMessage("Shipping address is required"),

    body("shippingAddress.fullName")
        .trim()
        .notEmpty()
        .withMessage("Full name is required"),

    body("shippingAddress.phone")
        .trim()
        .notEmpty()
        .withMessage("Phone number is required"),

    body("shippingAddress.street")
        .trim()
        .notEmpty()
        .withMessage("Street address is required"),

    body("shippingAddress.city")
        .trim()
        .notEmpty()
        .withMessage("City is required"),

    body("shippingAddress.postalCode")
        .trim()
        .notEmpty()
        .withMessage("Postal code is required"),

    body("shippingAddress.country")
        .trim()
        .notEmpty()
        .withMessage("Country is required"),

    body("paymentMethod")
        .optional()
        .isIn(["cod", "card", "upi"])
        .withMessage("Payment method must be one of: cod, card, upi"),
];

const orderIdValidator = [
    param("orderId")
        .isMongoId()
        .withMessage("Invalid order ID format")
];

const getOrdersQueryValidator = [
    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be a positive integer")
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 50 })
        .withMessage("Limit must be an integer between 1 and 50")
        .toInt(),
];

const ALLOWED_ORDER_STATUSES = [
    "pending",
    "confirmed",
    "shipped",
    "delivered",
    "cancelled",
];

const getAllOrdersQuerySchema = [
    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be a positive integer"),
    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100"),
    query("orderStatus")
        .optional()
        .isIn(ALLOWED_ORDER_STATUSES)
        .withMessage(`orderStatus must be one of: ${ALLOWED_ORDER_STATUSES.join(", ")}`),
];

const updateOrderStatusSchema = [
    body("orderStatus")
        .notEmpty()
        .withMessage("orderStatus is required")
        .isIn(ALLOWED_ORDER_STATUSES)
        .withMessage(`orderStatus must be one of: ${ALLOWED_ORDER_STATUSES.join(", ")}`),
];

module.exports = { idempotencyKeyValidator, placeOrderValidator, orderIdValidator, getOrdersQueryValidator, getAllOrdersQuerySchema, updateOrderStatusSchema };