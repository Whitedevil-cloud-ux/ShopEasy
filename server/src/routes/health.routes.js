const express = require("express");
const mongoose = require("mongoose");
const ApiResponse = require("../utils/ApiResponse");

const router = express.Router();

const DB_STATES = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
};

router.get("/", (req, res) => {
    const readyState = mongoose.connection.readyState;
    const isHealthy = readyState === 1;
    const statusCode = isHealthy ? 200 : 503;

    return res.status(statusCode).json(
        new ApiResponse(
            statusCode,
            isHealthy ? "ShopEasy API is running" : "ShopEasy API is degraded",
            {
                database: DB_STATES[readyState] || "unknown",
                uptimeSeconds: Math.floor(process.uptime()),
                timeStamp: new Date().toISOString(),
            }
        )
    );
});


module.exports = router;