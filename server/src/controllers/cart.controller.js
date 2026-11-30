const cartService = require("../services/cart.service");
const logger = require("../utils/logger");

const getCart = async(req, res, next) => {
    try {
        const userId = req.user.id || req.user._id || req.user.userId;
        const cart = await cartService.getCart({
            userId,
        })

        logger.info("Cart retrieved successfully", {
            requestId: req.requestId,
            userId: userId.toString(),
        });
        
        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Retrieved cart items successfully",
            data: {
                cart,
            },
        });
    } catch (error) {
        next(error);
    }
};

const addItemToCart = async(req, res, next) => {
    try {
        const userId = req.user.userId;
        const { productId, variantId, quantity } = req.body;

        const cart = await cartService.addItemToCart({
            userId, 
            productId,
            variantId,
            quantity,
        });

        logger.info("Item added to cart", {
            requestId: req.requestId,
            userId: userId.toString(),
            productId,
            variantId: variantId || null,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Item added to cart successfully",
            data: cart,
        });
    } catch (error) {
        next(error);
    }
};

const updateCartItem = async(req, res, next) => {
    try {
        const userId = req.user.userId;
        const { itemId } = req.params;
        const { quantity } = req.body;

        const cart = await cartService.updateCartItemQuantity({
            userId,
            itemId,
            quantity,
        });

        logger.info("Cart item quantity updated", {
            requestId: req.requestId,
            userId: userId.toString(),
            itemId,
            quantity,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Cart item updated successfully",
            data: cart,
        });
    } catch (error) {
        next(error);
    }
};

const removeCartItem = async(req, res, next) => {
    try {
        const userId = req.user.userId;
        const { itemId } = req.params;

        const cart = await cartService.removeCartItem({
            userId,
            itemId,
        });

        logger.info("Cart item removed", {
            requestId: req.requestId,
            userId: userId.toString(),
            itemId,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Cart item removed successfully",
            data: cart,
        });
    } catch (error) {
        next(error);
    }
};

const clearCart = async(req, res, next) => {
    try {
        const userId = req.user.userId;
        const cart = await cartService.clearCart({ userId });

        logger.info("Cart cleared", {
            requestId: req.requestId,
            userId: userId.toString(),
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Cart cleared successfully",
            data: cart,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getCart, addItemToCart, updateCartItem, removeCartItem, clearCart };