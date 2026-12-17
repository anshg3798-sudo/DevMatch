const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
    } catch (error) {
        console.error("Database connection failed", error.name);

        process.exit(1);
    }
};

module.exports = connectDB;