/**
 * Enhanced Express Server
 * Main backend server with full AI Clinical Triage API endpoints
 */

const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const triageController = require('./controllers/triage');

const app = express();
const PORT = config.PORT;

// Middleware
app.use(cors());
app.use(express.json());

// Global error handler
app.use((err, req, res, next) => {
    console.error(`[Error] ${req.method} ${req.path}:`, err.message);
    res.status(500).json({
        success: false,
        error: 'Internal Server Error',
        details: err.message
    });
});

// API Routes
app.post('/api/triage', triageController.submitTriage);
app.get('/api/health', triageController.healthCheck);
app.get('/api/queue', triageController.getPatientQueue);
app.get('/api/metrics', triageController.getMetrics);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'AI Clinical Triage Assistant API',
        version: '2.0.0',
        status: 'operational',
        endpoints: {
            triage: 'POST /api/triage',
            health: 'GET /api/health',
            queue: 'GET /api/queue',
            metrics: 'GET /api/metrics'
        }
    });
});

// Handle 404s
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Not Found',
        details: `Route ${req.method} ${req.originalUrl} not found`
    });
});

// Initialize services and start server
async function startServer() {
    try {
        // Validate environment
        config.validateEnv();
        
        // Initialize all services
        await triageController.initializeServices(config.GEMINI_API_KEY, config.WANDB_API_KEY);
        
        // Start HTTP server
        app.listen(PORT, () => {
            console.log('╔═══════════════════════════════════════════════════════════╗');
            console.log('║  🏥 AI CLINICAL TRIAGE ASSISTANT - BACKEND SERVER        ║');
            console.log('╚═══════════════════════════════════════════════════════════╝');
            console.log('');
            console.log(`✅ Server running on http://localhost:${PORT}`);
            console.log(`📊 Environment: ${config.NODE_ENV}`);
            console.log(`🤖 Gemini AI: ${config.GEMINI_API_KEY ? 'Enabled' : 'Disabled'}`);
            console.log(`📈 W&B Logging: ${config.WANDB_API_KEY ? 'Enabled' : 'Disabled'}`);
            console.log('');
            console.log('📡 Available API Endpoints:');
            console.log(`   POST   http://localhost:${PORT}/api/triage`);
            console.log(`   GET    http://localhost:${PORT}/api/health`);
            console.log(`   GET    http://localhost:${PORT}/api/queue`);
            console.log(`   GET    http://localhost:${PORT}/api/metrics`);
            console.log('');
            console.log('🚀 System ready for clinical predictions');
            console.log('═══════════════════════════════════════════════════════════');
        });

    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        console.error('💡 Please check:');
        console.error('   1. Environment variables (.env file)');
        console.error('   2. Backend dependencies (npm install)');
        console.error('   3. Model files (npm run train if needed)');
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
    console.log('🛑 SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 SIGINT received, shutting down gracefully');
    process.exit(0);
});

// Start the server if this file is run directly
if (require.main === module) {
    startServer();
}

module.exports = app;