const crypto = require("crypto");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const inventoryService = require("./inventory.service");
const constants = require("constants");

const generateOrderNumber = () => {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = crypto.randomBytes(2).toString("hex").toUpperCase();
    return `ORD-${datePart}-${randomPart}`;
};

const placeOrder = async({ userId, shippingAddress, paymentMethod = "cod" }) => {
    if(!mongoose.Types.ObjectId.isValid(userId)) {
        const error = new Error("Invalid user ID format");
        error.statusCode = 400;
        error.code = "INVALID_USER_ID";

        throw error;
    }

    const session = await mongoose.startSession();
    let createdOrder;

    try {
        await session.withTransaction(async () => {
            const cart = await Cart.findOne({ user: userId })
                .populate("items.product", "name price type isActive")
                .populate("items.variant", "sku attributes price stock isActive")
                .session(session);

            if(!cart || cart.items.length === 0) {
                const error = new Error("Cart is empty");
                error.statusCode = 400;
                error.code = "CART_EMPTY";

                throw error;
            }

            const orderItems = [];
            let totalItems = 0;
            let subtotal = 0;

            for(const item of cart.items) {
                const product = item.product;
                const variant = item.variant;

                if(!product  || product.isActive === false) {
                    const error = new Error("One or more products in your cart are no longer available");
                    error.statusCode = 409;
                    error.code = "VARIANT_UNAVAILABLE";

                    throw error;
                }

                // <-- CHANGED: added missing variant availability check for variable products
                if(product.type === "variable" && (!variant.isActive === false)) {
                    const error = new Error(`A selected variant for "${product.name}" is no longer available`);
                    error.statusCode = 409;
                    error.code = "VARIANT_UNAVAILABLE";

                    throw error;
                }

                // <-- CHANGED: switched from adjustStock({ adjustment: -qty })
                await inventoryService.deductStock({
                    productId: product._id,
                    variantId: variant ? variant._id : undefined,
                    quantity: item.quantity,
                    session,
                });

                const unitPrice = variant ? variant.price : product.price;
                const itemTotal = unitPrice * item.quantity;

                orderItems.push({ 
                    product: product._id,
                    variant: variant ? variant._id : null,
                    name: product.name,
                    sku: variant ? variant.sku : null,
                    unitPrice,
                    quantity: item.quantity,
                    itemTotal,
                });

                totalItems += item.quantity;
                subtotal += itemTotal;
            }

            const shippingFee = 0;
            const totalAmount = subtotal + shippingFee;

            const [order] = await Order.create(
                [
                    {
                        orderNumber: generateOrderNumber(),
                        user: userId,
                        items: orderItems,
                        shippingAddress,
                        paymentMethod,
                        paymentStatus: "pending",
                        orderStatus: "pending",
                        totalItems,
                        subtotal,
                        shippingFee,
                        totalAmount,
                    },
                ],
                { session }
            );

            cart.items = [];
            await cart.save({ session });

            createdOrder = order;
        });

        return createdOrder;
    }finally { 
        await session.endSession();
    }
};

const getUserOrders = async ({ userId, page = 1, limit = 10 }) => {
    if(!mongoose.Types.ObjectId.isValid(userId)) {
        const error = new Error("Invalid user Id format");
        error.statusCode = 400;
        error.code = "INVALID_USER_ID";

        throw error;
    }

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
        Order.find({ user: userId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Order.countDocuments({ user: userId }),
    ]);

    return {
        orders,
        pagination: {
            total, 
            page, // <-- CHANGED: added missing page field
            limit,
            totalPages: Math.ceil(total/limit),
        },
    };
};

const getOrderById = async({ orderId, userId, isAdmin = false }) => {
    if(!mongoose.Types.ObjectId.isValid(orderId)) {
        const error = new Error("Invalid order ID format");
        error.statusCode = 400;
        error.code = "INVALID_ORDER_ID";

        throw error;
    }

    const order = await Order.findById(orderId);

    if(!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        error.code = "ORDER_NOT_FOUND";

        throw error;
    }

    if(!isAdmin && order.user.toString() !== userId.toString()) {
        const error = new Error("You do not have permission to view this order");
        error.statusCode  = 403;
        error.code = "FORBIDDEN";

        throw error;
    }

    return order;
};

const cancelOrder = async ({ orderId, userId, isAdmin = false }) => {
    if(!mongoose.Types.ObjectId.isValid(orderId)) {
        const error = new Error("Invalid format of orderId");
        error.statusCode = 400;
        error.code = "INVALID_ORDER_ID";

        throw error;
    }

    const session = await mongoose.startSession();
    let cancelledOrder;

    try {
        await session.withTransaction(async () => {
            // <-- CHANGED: fetch & atomically transition status only if still cancellable
            const existingOrder = await Order.findById(orderId).session(session);

            if(!existingOrder) {
                const error = new Error("Order not found");
                error.statusCode = 404;
                error.code = "ORDER_NOT_FOUND";

                throw error;
            }

            if(!isAdmin && existingOrder.user.toString() !== userId.toString()) {
                const error = new Error("You do not have permission to cancel this order");
                error.statusCode = 403;
                error.code = "FORBIDDEN";

                throw error;
            }

            const order = await Order.findOneAndUpdate(
                {
                    _id: orderId,
                    orderStatus: { $in: ["pending", "confirmed"] },
                },
                {
                    $set: { orderStatus: "cancelled"},
                },
                {
                    returnDocument: "after",
                    session,
                }
            );

            if(!order) {
                const error = new Error(`Order cannot be cancelled while status is "${existingOrder.orderStatus}"`);
                error.statusCode = 409;
                error.code = "ORDER_CANNOT_BE_CANCELLED";

                throw error;
            }

            // <-- CHANGED: switched from adjustStock({ adjustment }) to restoreStock({ quantity, session })
            for(const item of order.items) {
                await inventoryService.restoreStock({
                    productId: item.product,
                    variantId: item.variant ? item.variant : undefined,
                    quantity: item.quantity,
                    session,
                });
            }

            cancelledOrder = order;
        });
        return cancelledOrder;
    }finally {
        await session.endSession();
    }
};

const getAllOrders = async ({ page = 1, limit = 10, orderStatus }) => {
    const filter = {};

    if(orderStatus) {
        filter.orderStatus = orderStatus;
    }

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
        Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Order.countDocuments(filter),
    ]);

    return {
        orders, 
        pagination: {
            total, 
            page, 
            limit, 
            totalPages: Math.ceil(total / limit),
        },
    };
}

const ALLOWED_TRANSITIONS = {
        pending: ["confirmed", "cancelled"],
        confirmed: ["shipped", "cancelled"],
        shipped: ["delivered"],
        delivered: [],
        cancelled: [],
};

const updateOrderStatus = async ({ orderId, newStatus, adminUserId }) => {
    if(!mongoose.Types.ObjectId.isValid(orderId)) {
        const error = new Error("Invalid order ID format");
        error.statusCode = 400;
        error.code = "INVALID_ORDER_ID";

        throw error;
    }

    const order = await Order.findById(orderId);

    if(!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        error.code = "ORDER_NOT_FOUND";

        throw error;
    }

    const allowedNext = ALLOWED_TRANSITIONS[order.orderStatus] || [];
    if(!allowedNext.includes(newStatus)) {
        const error = new Error(`Cannot transition order from "${order.orderStatus}" to "${newStatus}"`);
        error.statusCode = 409;
        error.code = "INVALID_STATUS_TRANSITION";
        
        throw error;
    }

    if(newStatus === "cancelled") {
        return cancelOrder({ 
            orderId, 
            userId: adminUserId, 
            isAdmin: true 
        });
    }

    const updatedOrder = await Order.findOneAndUpdate(
        {
            _id: orderId,
            orderStatus: order.orderStatus,
        },
        {
            $set: { orderStatus: newStatus },
        },
        {
            returnDocument: "after",
        }
    );

    if(!updatedOrder) {
        const error = new Error("Order status was updated concurrently by another request. Please retry.");
        error.statusCode = 409;
        error.code = "CONCURRENT_STATUS_CHANGE";

        throw error;
    }

    return updatedOrder;
};

module.exports = { placeOrder, getUserOrders, getOrderById, cancelOrder, getAllOrders, updateOrderStatus };