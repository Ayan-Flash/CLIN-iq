/**
 * Weights & Biases Logging Service
 * Non-blocking async logging of prediction data for ML monitoring
 */

const { v4: uuidv4 } = require('uuid');

class WandBLogger {
    constructor() {
        this.enabled = false;
        this.project = null;
        this.entity = null;
        this.apiKey = null;
        this.runId = null;
    }

    /**
     * Initialize W&B logging service
     * @param {string} apiKey - W&B API key
     * @param {string} project - Project name
     * @param {string} entity - Entity/team name
     */
    initialize(apiKey, project = 'clinical-triage', entity = null) {
        if (!apiKey) {
            console.warn('[W&B] API key not provided. Logging disabled.');
            this.enabled = false;
            return false;
        }

        this.apiKey = apiKey;
        this.project = project;
        this.entity = entity;
        this.enabled = true;
        this.runId = `triagerun_${Date.now()}_${uuidv4().substring(0, 8)}`;

        console.log('[W&B] Logging initialized:', {
            project: this.project,
            entity: this.entity,
            runId: this.runId
        });

        return true;
    }

    /**
     * Log prediction data to W&B (non-blocking)
     * @param {Object} data - Prediction data to log
     */
    logPrediction(data) {
        if (!this.enabled || !this.apiKey) {
            return;
        }

        // Use setImmediate for non-blocking async logging
        setImmediate(() => {
            try {
                this._logToWandB(data);
            } catch (error) {
                console.error('[W&B] Logging error:', error.message);
            }
        });
    }

    /**
     * Internal method to format and log data (simulated API call)
     * @param {Object} data - Raw prediction data
     */
    _logToWandB(data) {
        const logData = this._formatLogData(data);
        
        // Simulate W&B API integration
        // In production, this would use the official wandb SDK
        const timestamp = new Date().toISOString();
        
        console.log(`[W&B] [${timestamp}] Logged prediction:`, {
            patient_id: logData.patient_id,
            risk_level: logData.risk_level,
            ml_risk_score: logData.ml_risk_score.toFixed(3),
            final_risk_score: logData.final_risk_score.toFixed(3),
            confidence: logData.gemini_confidence,
            top_feature: logData.top_shap_feature,
            safety_flags: Object.keys(logData.safety_flags).filter(k => logData.safety_flags[k]).length
        });

        // Log to console as JSON for debugging/monitoring
        // In production, this would be sent to W&B servers
        if (process.env.NODE_ENV === 'development') {
            console.log('[W&B] Full log data:', JSON.stringify(logData, null, 2));
        }
    }

    /**
     * Format raw prediction data for W&B logging
     */
    _formatLogData(data) {
        return {
            patient_id: data.patient_id || `anon_${uuidv4().substring(0, 12)}`,
            timestamp: data.timestamp || new Date().toISOString(),
            
            // Risk scores
            ml_risk_score: parseFloat(data.ml_risk_score) || 0.0,
            gemini_risk_score: parseFloat(data.gemini_risk_score) || 0.0,
            final_risk_score: parseFloat(data.final_risk_score) || 0.0,
            
            // Risk categorization
            ml_risk_level: this._categorizeRisk(data.ml_risk_score),
            final_risk_level: data.final_risk_level || 'LOW',
            gemini_risk_level: data.gemini_risk_level || 'LOW',
            
            // SHAP/feature importance
            top_shap_feature: data.top_shap_feature || 'unknown',
            shap_features: Array.isArray(data.shap_explanations) ? 
                data.shap_explanations.map(f => ({
                    factor: f.factor,
                    impact_percentage: f.impact_percentage,
                    current_value: f.current_value
                })) : [],
            
            // Clinical inputs
            chief_complaint_category: this.categorizeComplaint(data.chief_complaint || ''),
            age_group: this._categorizeAge(data.age || 0),
            severity: parseInt(data.severity_self_reported) || 0,
            
            // Safety flags
            safety_flags: {
                critical_keywords_detected: !!data.safety_flags?.critical_keywords_detected,
                age_override_applied: !!data.safety_flags?.age_override_applied,
                keyword_boost_applied: !!data.safety_flags?.keyword_boost_applied,
                abnormal_vitals_over_75: !!data.safety_flags?.abnormal_vitals_over_75
            },
            
            // Individual vitals
            vitals: {
                age: parseInt(data.age) || 0,
                heart_rate: parseInt(data.vitals?.heart_rate) || 0,
                respiratory_rate: parseInt(data.vitals?.respiratory_rate) || 0,
                systolic_bp: parseInt(data.vitals?.systolic_bp) || 0,
                diastolic_bp: parseInt(data.vitals?.diastolic_bp) || 0,
                temperature: parseFloat(data.vitals?.temperature) || 0.0,
                oxygen_saturation: parseFloat(data.vitals?.oxygen_saturation) || 0.0
            },
            
            // Gemini output
            gemini_confidence: parseFloat(data.gemini_confidence) || 0.0,
            gemini_recommendations_count: Array.isArray(data.gemini_recommendations) ? 
                data.gemini_recommendations.length : 0,
            
            // System performance
            api_latency_ms: parseInt(data.api_latency_ms) || 0,
            timestamp_epoch: Date.now()
        };
    }

    /**
     * Categorize age into groups for logging
     */
    _categorizeAge(age) {
        if (age >= 75) return 'elderly';
        if (age >= 65) return 'senior';
        if (age >= 45) return 'middle_age';
        if (age >= 25) return 'young_adult';
        return 'young';
    }

    /**
     * Categorize risk score into levels
     */
    _categorizeRisk(score) {
        const risk = parseFloat(score) || 0.0;
        if (risk > 0.7) return 'HIGH';
        if (risk > 0.4) return 'MEDIUM';
        return 'LOW';
    }

    /**
     * Categorize chief complaint into medical categories
     */
    categorizeComplaint(complaint) {
        const complaintStr = (complaint || '').toLowerCase().trim();
        
        if (!complaintStr) return 'unspecified';
        
        const categories = {
            'cardiac': ['chest pain', 'heart', 'chest', 'palpitations', 'angina', 'cardiac'],
            'respiratory': ['breathing', 'shortness of breath', 'cough', 'respiratory', 'asthma', 'pneumonia'],
            'neurological': ['headache', 'dizzy', 'stroke', 'neurological', 'seizure', 'confusion'],
            'gastrointestinal': ['stomach', 'abdominal', 'nausea', 'vomiting', 'diarrhea', 'gi'],
            'musculoskeletal': ['pain', 'muscle', 'joint', 'back', 'fracture', 'injury'],
            'infectious': ['fever', 'infection', 'flu', 'covid', 'sepsis', 'temperature'],
            'psychiatric': ['anxiety', 'depression', 'mental', 'suicidal', 'psychiatric'],
            'dermatological': ['rash', 'skin', 'itching', 'lesion', 'wound']
        };
        
        for (const [category, keywords] of Object.entries(categories)) {
            if (keywords.some(keyword => complaintStr.includes(keyword))) {
                return category;
            }
        }
        
        return 'general';
    }

    /**
     * Enable/disable logging
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        console.log(`[W&B] Logging ${enabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * Check if logging is enabled
     */
    isEnabled() {
        return this.enabled;
    }

    /**
     * Get run information for tracking
     */
    getRunInfo() {
        return {
            enabled: this.enabled,
            project: this.project,
            entity: this.entity,
            runId: this.runId
        };
    }
}

// Create and export singleton instance
const wandbLogger = new WandBLogger();
module.exports = wandbLogger;