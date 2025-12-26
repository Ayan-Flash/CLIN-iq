/**
 * Environment Configuration Management
 */

const dotenv = require('dotenv');

// Load environment variables from .env file
dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const WANDB_API_KEY = process.env.WANDB_API_KEY;
const WANDB_PROJECT = process.env.WANDB_PROJECT || 'clinical-triage';
const WANDB_ENTITY = process.env.WANDB_ENTITY || null;
const PORT = parseInt(process.env.PORT) || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Validate required environment variables
function validateEnv() {
    const required = ['GEMINI_API_KEY'];
    const missing = [];
    
    required.forEach(varName => {
        if (!process.env[varName]) {
            missing.push(varName);
        }
    });
    
    if (missing.length > 0) {
        console.warn(`⚠️  Missing environment variables: ${missing.join(', ')}`);
        console.warn('   Please check backend/.env.example and create a .env file');
    }
    
    if (!WANDB_API_KEY) {
        console.warn('⚠️  WANDB_API_KEY not set - W&B logging will be disabled');
    }
    
    return missing.length === 0;
}

module.exports = {
    GEMINI_API_KEY,
    WANDB_API_KEY,
    WANDB_PROJECT,
    WANDB_ENTITY,
    PORT,
    NODE_ENV,
    validateEnv
};