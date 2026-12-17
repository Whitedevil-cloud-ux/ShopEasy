const { body, param, query } = require("express-validator");
const { placeOrder } = require("../services/order.service");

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

module.exports = { placeOrderValidator, orderIdValidator, getOrdersQueryValidator, };