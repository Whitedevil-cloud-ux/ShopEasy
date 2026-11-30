const { body, param } = require("express-validator");

const cartValidator = [
    body("productId")
    .notEmpty()
    .withMessage("Product ID is required")
    .isMongoId()
    .withMessage("Invalid product ID format"),

    body("variantId")
    .optional({ nullable: true })
    .isMongoId()
    .withMessage("Invalid variant ID format"),

    body("quantity")
    .optional()
    .custom((value) => { 
        if(!Number.isInteger(value) || value < 1)
            throw new Error("Quantity must be a positive integer");
        return true;
    }),
];

const updateCartItemValidator = [
    param("itemId")
    .isMongoId()
    .withMessage("Invalid cart item ID format"),

    body("quantity")
    .notEmpty()
    .withMessage("Quantity is required")
    .custom((value) => {
        if(!Number.isInteger(value) || value < 1)
            throw new Error("Quantity must be a positive integer");

        return true;
    }),
];

const cartItemValidator = [
    param("itemId")
    .isMongoId()
    .withMessage("Invalid cart item ID format"),
];

module.exports = { cartValidator, updateCartItemValidator, cartItemValidator };