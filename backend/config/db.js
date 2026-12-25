const mongoose = require('mongoose');

const RETRY_MS = 15000;

/**
 * Connect to MongoDB and keep retrying on failure.
 * The server stays up (instead of crashing in a restart loop), so the
 * frontend gets a clear "database unavailable" message rather than a
 * network error.
 */
const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        console.error('[DB] MONGO_URI is not set. Add it to your environment variables.');
        return;
    }
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
        console.log(`[DB] MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`[DB] Connection failed: ${error.message}. Retrying in ${RETRY_MS / 1000}s...`);
        setTimeout(connectDB, RETRY_MS);
    }
};

mongoose.connection.on('disconnected', () => console.warn('[DB] MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('[DB] MongoDB reconnected'));

const isDBConnected = () => mongoose.connection.readyState === 1;

module.exports = connectDB;
module.exports.isDBConnected = isDBConnected;
