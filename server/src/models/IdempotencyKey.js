const mongoose = require("mongoose");

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const idempotencyKeySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        key: {
            type: String,
            required: true,
            trim: true,
            maxlength: 128,
        },
        requestHash: {
            type: String,
            required: true,
        },
        status: {
            type: String,
            enum: ["processing", "completed"],
            default: "processing",
        },
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            default: null,
        },
        responseStatus: {
            type: Number,
            default: 201,
        },
        responseData: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
        expiresAt: {
            type: Date,
            required: true,
            default: () => new Date(Date.now() + IDEMPOTENCY_TTL_MS),
        },
    },
    { timestamps: true }
);

// Unique per user so two different users can safely send the same key string
idempotencyKeySchema.index({ user: 1, key: 1 }, { unique: true });

// TTL cleanup (MongoDB's background monitor sweeps roughly once per minute)
idempotencyKeySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const IdempotencyKey = mongoose.model("IdempotencyKey", idempotencyKeySchema);

module.exports = IdempotencyKey;