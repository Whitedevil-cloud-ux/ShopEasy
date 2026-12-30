require("dotenv").config();
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Variant = require("../models/Variants");

const shouldSync = process.argv.includes("--sync");

const printPlan = (label, plan) => {
    const winning = plan.queryPlanner.winningPlan;
    const input = winning.inputStage;
    console.log(`--- ${label} ---`);
    console.log("Winning stage:", winning.stage);
    console.log("Input stage:", input?.stage);
    console.log("Index used:", input?.indexName || "NONE");
    console.log("Docs examined:", plan.executionStats.totalDocsExamined);
    console.log("Keys examined:", plan.executionStats.totalKeysExamined);
    console.log();
};

const checkOrderIndexes = async () => {
    if (shouldSync) {
        await Order.syncIndexes();
    }

    const indexes = await Order.collection.indexes();
    console.log("Active Order indexes:", indexes.map((idx) => idx.name));
    console.log();

    const sampleOrder = await Order.findOne();
    if (!sampleOrder) {
        console.log("No orders found in DB.\n");
        return;
    }

    const [userPlan, adminCancelledPlan, adminPendingPlan] = await Promise.all([
        Order.find({ user: sampleOrder.user }).sort({ createdAt: -1 }).explain("executionStats"),
        Order.find({ orderStatus: "cancelled" }).sort({ createdAt: -1 }).explain("executionStats"),
        Order.find({ orderStatus: "pending" }).sort({ createdAt: -1 }).explain("executionStats"),
    ]);

    printPlan("Order: getUserOrders Plan", userPlan);
    printPlan("Order: getAllOrders (cancelled) Plan", adminCancelledPlan);
    printPlan("Order: getAllOrders (pending) Plan", adminPendingPlan);
};

const checkVariantIndexes = async () => {
    if (shouldSync) {
        await Variant.syncIndexes();
    }

    const indexes = await Variant.collection.indexes();
    console.log("Active Variant indexes:", indexes.map((idx) => idx.name));
    console.log();

    const sampleVariant = await Variant.findOne();
    if (!sampleVariant) {
        console.log("No variants found in DB.\n");
        return;
    }

    const variantPlan = await Variant.find({ product: sampleVariant.product }).explain("executionStats");
    printPlan("Variant: findByProduct Plan", variantPlan);
};

const run = async () => {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error("Missing MONGO_URI / MONGODB_URI in .env");
    }

    await mongoose.connect(mongoUri);
    console.log(shouldSync ? "Mode: SYNC + EXPLAIN\n" : "Mode: EXPLAIN ONLY\n");

    await checkOrderIndexes();
    await checkVariantIndexes();

    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error(err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
});