const dns = require("dns");
// dns.setServers(["8.8.8.8"]);

const mongoose = require("mongoose");
const config = require("../config/config");
const logger = require("../utils/logger");

// Local dev workaround for ISP SRV lookup issues; avoid overriding DNS in production
if(config.server.environment === "development") {
    dns.setServers(["8.8.8.8"]);
}

const connectDB = async() => {
    try{
        const connection = await mongoose.connect(config.database.mongoURI);
        
        logger.info("MongoDB Connected");
        logger.info(`Database Host: ${connection.connection.host}`);
        logger.info(`Database Name: ${connection.connection.name}`);
    }catch (error) {
        logger.error("MongoDB connection failed", {
            error: error.message,
            stack: error.stack,
        });

        throw error;
    }
};

const disconnectDB = async() => {
    if (mongoose.connection.readyState === 0) {
        return;
    }
    
    try {
        await mongoose.connection.close();

        logger.info("MongoDB connection closed");
    }catch(error){
        logger.error("MongoDB shutdown failed", {
            error: error.message,
            stack: error.stack,
        });

        throw error;
    }
};

module.exports = { connectDB, disconnectDB };