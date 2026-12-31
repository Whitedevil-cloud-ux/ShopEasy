const express = require("express");

const authMiddleware = require("../middleware/auth.middleware");
const validate = require("../middleware/validation.middleware");
const orderController = require("../controllers/order.controller");
const { idempotencyKeyValidator, placeOrderValidator, orderIdValidator, getOrdersQueryValidator, getAllOrdersQuerySchema, updateOrderStatusSchema } = require("../validations/order.validators");
const verifyRole = require("../middleware/role.middleware");

const { orderLimiter } = require("../middleware/rateLimiter.middleware");

const router = express.Router();

router.use(authMiddleware);

router.get("/admin/all", authMiddleware, verifyRole(["admin"]), getAllOrdersQuerySchema, validate, orderController.getAllOrders);

router.post("/", orderLimiter, idempotencyKeyValidator, placeOrderValidator, validate, orderController.placeOrder);
router.get("/", getOrdersQueryValidator, validate, orderController.getUserOrders);
router.get("/:orderId", orderIdValidator, validate, orderController.getOrderById);
router.patch("/:orderId/cancel", orderIdValidator, validate, orderController.cancelOrder);

router.patch("/:orderId/status", authMiddleware, verifyRole(["admin"]), orderIdValidator, updateOrderStatusSchema, validate, orderController.updateOrderStatus);

module.exports = router;