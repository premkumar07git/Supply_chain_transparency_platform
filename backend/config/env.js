// Environment configuration
// Load and validate environment variables

require('dotenv').config();

const env = {
    // Server configuration
    PORT: process.env.PORT || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',

    // Database configuration
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://premsrm07_db_user:lYaA9LaYfZiSioSg@cluster0.loqhtjb.mongodb.net/supplychain?retryWrites=true&w=majority&appName=Cluster0',
    

    // JWT configuration
    JWT_SECRET: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

    // Frontend URL for CORS
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
};

// Validate required environment variables in production
if (env.NODE_ENV === 'production') {
    const requiredEnvVars = ['MONGODB_URI', 'JWT_SECRET'];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
        console.error(`❌ Missing required environment variables: ${missingVars.join(', ')}`);
        process.exit(1);
    }
}

module.exports = env;
