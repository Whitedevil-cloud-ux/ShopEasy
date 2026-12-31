const config = require("./config/config"); // runs dotenv + Zod validation before loading app
const app = require("./app");
const { connectDB, disconnectDB } = require("./database/mongodb");
const logger = require("./utils/logger");

const PORT = config.server.port;
const SHUTDOWN_TIMEOUT_MS = 10_000;

let server = null;
let isShuttingDown = false;

const startServer = async () => {
    try {
        await connectDB();
        server = app.listen(PORT, () => {
            logger.info(`Server is running on port: ${PORT} (${config.server.environment})`);
        });
    } catch (error) {
        logger.error("failed to start server", {
            error: error.message,
            stack: error.stack,
        });

        process.exit(1);
    }
};

const closeResources = async (exitCode, forceExitTimer) => {
    try {
        await disconnectDB();
        clearTimeout(forceExitTimer);
        logger.info("Graceful shutdown completed");
        process.exit(exitCode);
    } catch (error) {
        clearTimeout(forceExitTimer);
        logger.error("Error during graceful shutdown", {
            error: error.message,
            stack: error.stack,
        });
        process.exit(1);
    }
};

const shutdown = async (signal, exitCode = 0) => {
    if(isShuttingDown) return;
    isShuttingDown = true;

    logger.info(`Received ${signal}. Starting graceful shutdown...`);

    const forceExitTimer = setTimeout(() => {
        logger.error(`Graceful shutdown timed out after ${SHUTDOWN_TIMEOUT_MS}ms. Forcing exit.`);
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExitTimer.unref();

    if(!server) {
        await closeResources(exitCode, forceExitTimer);
        return;
    }

    let finalExitCode = exitCode;
    server.close(async (err) => {
        if(err) {
            logger.error("Error closing HTTP server", {
                error: err.message,
                stack: err.stack,
            });
            finalExitCode = 1;
        }else {
            logger.info("HTTP server closed");
        }
        await closeResources(finalExitCode, forceExitTimer);
    });
};

process.on("SIGINT", () => {
    shutdown("SIGINT", 0);
});

process.on("SIGTERM", () => {
    shutdown("SIGTERM", 0);
});

process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled Promise Rejection", {
        error: reason instanceof Error ? reason.message : String(reason),
        stack: reason instanceof Error ? reason.stack : undefined,
    });
    shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (error) => {
    logger.error("Uncaught Exception", {
        error: error.message,
        stack: error.stack,
    });
    shutdown("uncaughtException", 1);
});

startServer();