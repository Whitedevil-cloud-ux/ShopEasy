const express = require("express");

const authMiddleware = require("../middleware/auth.middleware");
const { cartValidator, updateCartItemValidator, cartItemValidator } = require("../validations/cart.validators");
const cartController = require("../controllers/cart.controller");
const validate = require("../middleware/validation.middleware");

const router = express.Router();

router.use(authMiddleware);

router.get("/", cartController.getCart);
router.post("/items", cartValidator, validate, cartController.addItemToCart);
router.patch("/items/:itemId", updateCartItemValidator, validate, cartController.updateCartItem);
router.delete("/items/:itemId", cartItemValidator, validate, cartController.removeCartItem);
router.delete("/", cartController.clearCart);

module.exports = router;