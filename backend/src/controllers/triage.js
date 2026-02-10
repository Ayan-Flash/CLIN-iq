/**
 * Enhanced Triage Controller
 * Main API endpoint handling complete inference pipeline
 */

const { v4: uuidv4 } = require('uuid');
const mlService = require('../services/ml');
const geminiService = require('../services/gemini');
const safetyRules = require('../middleware/safetyRules');
const wandbLogger = require('../services/wandb');

class TriageController {
    constructor() {
        this.predictionsToday = 0;
        this.highRiskCount = 0;
        this.latencyHistory = [];
    }

    /**
     * Main triage submission endpoint
     */
    async submitTriage(req, res) {
        const startTime = Date.now();
        const predictionId = uuidv4();
        
        // Step 1: Validate input
        const validationResult = this.validateInput(req.body);
        if (!validationResult.valid) {
            return res.status(400).json({
                success: false,
                error: 'Validation Error',
                details: validationResult.errors
            });
        }

        try {
            // Step 2: Extract and normalize data
            const {
                chief_complaint,
                symptoms = [],
                duration_hours,
                severity_self_reported,
                age,
                chronic_conditions = [],
                medications = '',
                vitals = {}
            } = req.body;

            // Step 3: ML prediction
            const mlRiskScore = mlService.predict(vitals);
            const mlRiskLevel = safetyRules.categorizeRisk(mlRiskScore);

            // Step 4: Safety rules check
            const safetyCheck = safetyRules.checkSafety({
                chief_complaint,
                symptoms,
                age,
                vitals
            }, mlRiskScore);

            // Step 5: Generate SHAP explanations
            const shapExplanations = mlService.explainPrediction(vitals, safetyCheck.final_risk_score);
            const topShapFeature = shapExplanations.length > 0 ? shapExplanations[0].factor : 'none';

            // Step 6: Generate Gemini reasoning if service is available
            let geminiResult;
            let geminiConfidence = 0.0;
            
            try {
                if (geminiService.isInitialized()) {
                    geminiResult = await geminiService.generateReasoning({
                        risk_score: safetyCheck.final_risk_score,
                        risk_level: safetyCheck.final_risk_level,
                        clinical_data: {
                            chief_complaint,
                            symptoms,
                            duration_hours,
                            age,
                            severity_self_reported,
                            chronic_conditions,
                            medications,
                            vitals
                        },
                        shap_features: shapExplanations,
                        safety_flags: safetyCheck.flags
                    });
                    geminiConfidence = geminiResult.confidence_score || 0.0;
                } else {
                    // Fallback response when Gemini is not available
                    geminiResult = {
                        risk_level_explanation: {
                            summary: 'AI reasoning service temporarily unavailable. Risk assessment based on clinical parameters.',
                            confidence_assessment: 'Confidence limited without enhanced AI analysis'
                        },
                        top_risk_factors: shapExplanations.map(f => ({
                            factor: f.factor,
                            current_value: f.current_value,
                            normal_range: f.normal_range,
                            clinical_significance: f.clinical_significance,
                            contributor_weight: f.impact_percentage / 100
                        })),
                        recommended_actions: this.getDefaultRecommendations(safetyCheck.final_risk_level),
                        confidence_score: 0.0
                    };
                }
            } catch (error) {
                console.error('[Triage] Gemini generation failed:', error.message);
                geminiResult = {
                    risk_level_explanation: {
                        summary: 'Enhanced AI analysis temporarily unavailable',
                        confidence_assessment: 'Proceeding with ML-based assessment'
                    },
                    top_risk_factors: shapExplanations.map(f => ({
                        factor: f.factor,
                        current_value: f.current_value,
                        normal_range: f.normal_range,
                        clinical_significance: f.clinical_significance,
                        contributor_weight: f.impact_percentage / 100
                    })),
                    recommended_actions: this.getDefaultRecommendations(safetyCheck.final_risk_level),
                    confidence_score: 0.0
                };
            }

            // Step 7: Log to W&B (non-blocking)
            const apiLatency = Date.now() - startTime;
            this.logPredictionData({
                prediction_id: predictionId,
                timestamp: new Date().toISOString(),
                patient_id: `patient_${uuidv4().substring(0, 8)}`,
                chief_complaint,
                age,
                vitals,
                ml_risk_score,
                ml_risk_level: mlRiskLevel,
                final_risk_score: safetyCheck.final_risk_score,
                final_risk_level: safetyCheck.final_risk_level,
                gemini_risk_score: safetyCheck.final_risk_score,
                gemini_risk_level: safetyCheck.final_risk_level,
                gemini_confidence: geminiConfidence,
                gemini_recommendations: geminiResult.recommended_actions,
                shap_explanations: shapExplanations,
                safety_flags: safetyCheck.flags,
                api_latency_ms: apiLatency,
                top_shap_feature: topShapFeature,
                severity_self_reported
            });

            // Step 8: Build final response
            const triageResponse = {
                prediction_id: predictionId,
                timestamp: new Date().toISOString(),
                risk_level: safetyCheck.final_risk_level,
                risk_score: safetyCheck.final_risk_score,
                confidence: geminiConfidence,
                explanation: {
                    summary: geminiResult.risk_level_explanation.summary,
                    top_risk_factors: geminiResult.top_risk_factors.map((factor, index) => ({
                        rank: index + 1,
                        factor: factor.factor,
                        current_value: factor.current_value,
                        normal_range: factor.normal_range,
                        clinical_significance: factor.clinical_significance,
                        impact_percentage: Math.round((factor.contributor_weight || 0) * 100)
                    }))
                },
                recommended_actions: geminiResult.recommended_actions,
                safety_notes: safetyCheck.safety_notes,
                disclaimer: 'This is an AI-assisted clinical decision support tool. It is not a substitute for professional medical evaluation, diagnosis, or treatment. Always consult qualified healthcare providers for medical decisions.',
                system_info: {
                    model_version: mlService.getVersion(),
                    ml_metrics: mlService.getMetrics(),
                    gemini_available: geminiService.isInitialized(),
                    wandb_logging_enabled: wandbLogger.isEnabled()
                }
            };

            // Update metrics
            this.predictionsToday++;
            if (safetyCheck.final_risk_level === 'HIGH') {
                this.highRiskCount++;
            }
            this.latencyHistory.push(apiLatency);
            if (this.latencyHistory.length > 100) {
                this.latencyHistory.shift();
            }

            res.json({
                success: true,
                data: triageResponse
            });

        } catch (error) {
            console.error('[Triage] Unexpected error:', error);
            res.status(500).json({
                success: false,
                error: 'Internal Server Error',
                details: error.message
            });
        }
    }

    /**
     * Health check endpoint
     */
    healthCheck(req, res) {
        res.json({
            status: 'healthy',
            timestamp: new Date().toISOString(),
            services: {
                ml_model: mlService.isReady(),
                gemini: geminiService.isInitialized(),
                wandb: wandbLogger.isEnabled()
            },
            uptime: process.uptime()
        });
    }

    /**
     * Get patient queue (mock implementation)
     */
    getPatientQueue(req, res) {
        const mockQueue = [
            {
                prediction_id: uuidv4(),
                patient_id: 'patient_emergency_1',
                chief_complaint: 'Chest pain and difficulty breathing',
                age: 68,
                risk_level: 'HIGH',
                heart_rate: 125,
                respiratory_rate: 28,
                timestamp: new Date(Date.now() - 300000).toISOString()
            },
            {
                prediction_id: uuidv4(),
                patient_id: 'patient_urgent_2',
                chief_complaint: 'Severe abdominal pain',
                age: 45,
                risk_level: 'HIGH',
                heart_rate: 110,
                respiratory_rate: 22,
                timestamp: new Date(Date.now() - 600000).toISOString()
            },
            {
                prediction_id: uuidv4(),
                patient_id: 'patient_moderate_3',
                chief_complaint: 'Fever and cough',
                age: 32,
                risk_level: 'MEDIUM',
                heart_rate: 95,
                respiratory_rate: 18,
                timestamp: new Date(Date.now() - 900000).toISOString()
            },
            {
                prediction_id: uuidv4(),
                patient_id: 'patient_routine_4',
                chief_complaint: 'Mild headache',
                age: 25,
                risk_level: 'LOW',
                heart_rate: 72,
                respiratory_rate: 16,
                timestamp: new Date(Date.now() - 1200000).toISOString()
            }
        ];

        // Sort by risk level priority
        const riskOrder = { 'HIGH': 0, 'MEDIUM': 1, 'LOW': 2 };
        const sortedQueue = mockQueue.sort((a, b) => riskOrder[a.risk_level] - riskOrder[b.risk_level]);

        res.json({
            success: true,
            data: {
                queue: sortedQueue,
                total_patients: sortedQueue.length,
                high_risk_count: sortedQueue.filter(p => p.risk_level === 'HIGH').length
            }
        });
    }

    /**
     * Get system metrics
     */
    getMetrics(req, res) {
        const avgLatency = this.latencyHistory.length > 0 
            ? Math.round(this.latencyHistory.reduce((a, b) => a + b, 0) / this.latencyHistory.length)
            : 0;

        res.json({
            success: true,
            data: {
                predictions_today: this.predictionsToday,
                high_risk_count: this.highRiskCount,
                model_version: mlService.getVersion(),
                avg_latency_ms: avgLatency,
                uptime_seconds: Math.floor(process.uptime()),
                ml_metrics: mlService.getMetrics()
            }
        });
    }

    /**
     * Initialize all services
     */
    async initializeServices(geminiApiKey, wandbApiKey) {
        try {
            // Initialize ML service
            mlService.initialize();

            // Initialize Gemini service
            if (geminiApiKey) {
                geminiService.initialize(geminiApiKey);
            } else {
                console.warn('Gemini API key not provided. Gemini reasoning will be disabled.');
            }

            // Initialize W&B logger
            const wandbConfig = require('../config/env');
            if (wandbApiKey) {
                wandbLogger.initialize(wandbApiKey, wandbConfig.WANDB_PROJECT, wandbConfig.WANDB_ENTITY);
            }

            console.log('✅ [TriageController] All services initialized');
        } catch (error) {
            console.error('❌ [TriageController] Service initialization failed:', error.message);
            throw error;
        }
    }

    /**
     * Validate input data
     */
    validateInput(data) {
        const errors = [];

        // Check required fields
        if (!data.chief_complaint || typeof data.chief_complaint !== 'string') {
            errors.push('chief_complaint is required and must be a string');
        }

        if (!data.age || typeof data.age !== 'number' || data.age < 18 || data.age > 110) {
            errors.push('age is required and must be a number between 18 and 110');
        }

        if (!data.vitals || typeof data.vitals !== 'object') {
            errors.push('vitals are required and must be an object');
        }

        // Validate vitals ranges
        const vitals = data.vitals;
        if (vitals) {
            if (vitals.heart_rate && (vitals.heart_rate < 30 || vitals.heart_rate > 200)) {
                errors.push('heart_rate must be between 30 and 200 bpm');
            }
            if (vitals.respiratory_rate && (vitals.respiratory_rate < 5 || vitals.respiratory_rate > 50)) {
                errors.push('respiratory_rate must be between 5 and 50 breaths/min');
            }
            if (vitals.systolic_bp && (vitals.systolic_bp < 70 || vitals.systolic_bp > 250)) {
                errors.push('systolic_bp must be between 70 and 250 mmHg');
            }
            if (vitals.temperature && (vitals.temperature < 35 || vitals.temperature > 42)) {
                errors.push('temperature must be between 35 and 42°C');
            }
            if (vitals.oxygen_saturation && (vitals.oxygen_saturation < 0.7 || vitals.oxygen_saturation > 1.0)) {
                errors.push('oxygen_saturation must be between 0.7 and 1.0');
            }
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Non-blocking logging to W&B
     */
    logPredictionData(data) {
        if (wandbLogger.isEnabled()) {
            wandbLogger.logPrediction(data);
        }
    }

    /**
     * Get default recommendations based on risk level
     */
    getDefaultRecommendations(riskLevel) {
        const recommendations = {
            'HIGH': [
                'Seek immediate emergency medical care',
                'Call emergency services if symptoms worsen',
                'Do not drive yourself to the hospital'
            ],
            'MEDIUM': [
                'Schedule urgent appointment within 24-48 hours',
                'Monitor symptoms closely',
                'Go to urgent care if condition worsens'
            ],
            'LOW': [
                'Schedule routine follow-up if symptoms persist',
                'Home monitoring and self-care appropriate',
                'Seek medical attention if symptoms worsen'
            ]
        };
        
        return recommendations[riskLevel] || recommendations['LOW'];
    }
}

// Create and export singleton instance
const triageController = new TriageController();
module.exports = triageController;