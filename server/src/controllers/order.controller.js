const orderService = require("../services/order.service");
const logger = require("../utils/logger");

const placeOrder = async (req, res, next) => {
    try {
        const userId = req.user.id || req.user._id || req.user.userId;
        const { shippingAddress, paymentMethod } = req.body;
        const idempotencyKey = req.get("Idempotency-Key")?.trim() || null;

        const { order, responseStatus, isReplay } = await orderService.placeOrder({
            userId,
            shippingAddress,
            paymentMethod,
            idempotencyKey,
        });

        if(isReplay) {
            res.set("Idempotency-Replayed", "true");
            logger.info("Order request replayed idempotent"), {
                requestId: req.requestId,
                userId: userId.toString(),
                orderId: order._id.toString(),
                orderNumber: order.orderNumber,
            };

            return res.status(responseStatus).json({
                success: true,
                statusCode: responseStatus,
                message: "Order already processed (idempotent replay)",
                data: order,
            });
        }

        logger.info("Order placed successfully", {
            requestId: req.requestId,
            userId: userId.toString(),
            orderId: order._id.toString(),
            orderNumber: order.orderNumber,
        });

        return res.status(responseStatus).json({
            success: true,
            statusCode: responseStatus,
            message: "Order placed successfully",
            data: order,
        });
    }catch(error) {
        next(error);
    }
};

const getUserOrders = async(req, res, next) => {
    try{
        const userId = req.user.id || req.user._id || req.user.userId;
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const result = await orderService.getUserOrders({ userId, page, limit });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Orders retrieved successfully",
            data: result,
        });
    }catch(error) {
        next(error);
    }
};

const getOrderById = async(req, res, next) => {
    try{
        const userId = req.user.id || req.user._id || req.user.userId;
        const { orderId } = req.params;
        const isAdmin = req.user.role === "admin";

        const order = await orderService.getOrderById({
            orderId,
            userId,
            isAdmin,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Order retrieved successfully",
            data: order,
        });
    }catch(error){
        next(error);
    }
};

const cancelOrder = async(req, res, next) => {
    try{
        const userId = req.userId || req.user._id || req.user.userId;
        const { orderId } = req.params;
        const isAdmin = req.user.role === "admin";

        const order = await orderService.cancelOrder({
            orderId,
            userId,
            isAdmin,
        });

        logger.info("Order cancelled successfully", {
            requestId: req.requestId,
            userId: userId.toString(),
            orderId: order._id.toString(),
            orderNumber: order.orderNumber,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Order cancelled and stock restored successfully",
            data: order,
        });
    }catch(error){
        next(error);
    }
};

const getAllOrders = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const { orderStatus } = req.query;

        const result = await orderService.getAllOrders({
            page,
            limit,
            orderStatus,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Orders fetched successfully",
            data: result,
        });
    } catch (error) {
        return next(error);
    }
};

const updateOrderStatus = async (req, res, next) => {
    try {
        const { orderId } = req.params;
        const { orderStatus: newStatus } = req.body;
        const adminUserId = req.user.userId || req.userId || req.user._id;

        const updatedOrder = await orderService.updateOrderStatus({
            orderId,
            newStatus,
            adminUserId,
        });

        logger.info("Order status updated by admin", {
            requestId: req.requestId,
            adminUserId: adminUserId.toString(),
            orderId,
            newStatus,
        });

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Order status updated successfully",
            data: updatedOrder,
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { placeOrder, getUserOrders, getOrderById, cancelOrder, getAllOrders, updateOrderStatus };