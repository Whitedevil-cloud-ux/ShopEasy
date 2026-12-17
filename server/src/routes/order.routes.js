const express = require("express");

const authMiddleware = require("../middleware/auth.middleware");
const validate = require("../middleware/validation.middleware");
const orderController = require("../controllers/order.controller");
const { placeOrderValidator, orderIdValidator, getOrdersQueryValidator } = require("../validations/order.validators");
const { placeOrder } = require("../services/order.service");

const router = express.Router();

router.use(authMiddleware);

router.post("/", placeOrderValidator, validate, orderController.placeOrder);
router.get("/", getOrdersQueryValidator, validate, orderController.getUserOrders);
router.get("/:orderId", orderIdValidator, validate, orderController.getOrderById);
router.patch("/:orderId/cancel", orderIdValidator, validate, orderController.cancelOrder);

module.exports = router;