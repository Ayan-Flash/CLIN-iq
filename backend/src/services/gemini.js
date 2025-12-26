/**
 * Enhanced Gemini Service
 * Structured reasoning with hallucination prevention and JSON validation
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class GeminiService {
    constructor() {
        this.genAI = null;
        this.model = null;
        this.initialized = false;
    }

    /**
     * Initialize Gemini service with API key
     * @param {string} apiKey - Google Gemini API key
     */
    initialize(apiKey) {
        if (!apiKey) {
            throw new Error('Gemini API key is required');
        }

        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ 
            model: 'gemini-1.5-flash',
            generationConfig: {
                temperature: 0.3, // Lower temperature for more consistent outputs
                topP: 0.8,
                topK: 40,
                maxOutputTokens: 1000
            }
        });
        
        this.initialized = true;
        console.log('[Gemini] Service initialized successfully');
    }

    /**
     * Build structured prompt for Gemini with safety constraints
     * @param {Object} input - Triage input data
     * @returns {string} Formatted prompt
     */
    buildPrompt(input) {
        const { 
            risk_score, 
            risk_level, 
            clinical_data, 
            shap_features, 
            safety_flags 
        } = input;

        return `
You are ClinIQ, an AI clinical decision support assistant. Your role is to provide structured clinical reasoning based on patient data and ML predictions.

STRICT SAFETY CONSTRAINTS (DO NOT VIOLATE):
- NEVER provide medical diagnosis
- NEVER prescribe medication or treatments
- NEVER contradict safety rules or clinical guidelines
- Use ONLY phrases like "suggests", "indicates", "may be associated with"
- If uncertain, recommend professional medical evaluation

PATIENT CLINICAL DATA:
Chief Complaint: ${clinical_data.chief_complaint || 'Not specified'}
Age: ${clinical_data.age} years
Symptoms: ${(clinical_data.symptoms || []).join(', ')}
Self-reported Severity: ${clinical_data.severity_self_reported}/10
Duration: ${clinical_data.duration_hours || 'Unknown'} hours
Chronic Conditions: ${(clinical_data.chronic_conditions || []).join(', ') || 'None'}

VITAL SIGNS:
${this.formatVitalsPrompt(clinical_data.vitals)}

ML MODEL PREDICTION:
Risk Score: ${(risk_score * 100).toFixed(1)}%
Risk Level: ${risk_level}

TOP CLINICAL FACTORS (SHAP Analysis):
${this.formatSHAPPrompt(shap_features)}

SAFETY FLAGS:
${this.formatSafetyFlagsPrompt(safety_flags)}

REQUIRED OUTPUT - Provide a JSON object with this exact structure:

{
  "risk_level_explanation": {
    "summary": "Brief explanation (1-2 sentences) of why this risk level was assigned, citing key factors",
    "confidence_assessment": "Assessment of prediction confidence based on data completeness"
  },
  "top_risk_factors": [
    {
      "factor": "clinical_parameter_name",
      "current_value": "measured_value",
      "normal_range": "expected_range",
      "clinical_significance": "what_this_means_in_plain_language",
      "contributor_weight": 0.35
    }
  ],
  "recommended_actions": [
    "Specific, actionable recommendation based on risk level"
  ],
  "confidence_score": 0.85
}

RESPONSIBILITY STATEMENT:
- This is AI-assisted clinical decision support, not a diagnosis
- Recommendations should guide clinical judgment, not replace it
- When in doubt, recommend professional medical evaluation
- Always maintain patient safety as highest priority

RETURN ONLY VALID JSON. NO EXTRA TEXT.`;
    }

    /**
     * Format vitals for prompt
     */
    formatVitalsPrompt(vitals) {
        if (!vitals) return 'No vitals provided';
        
        return `Heart Rate: ${vitals.heart_rate || 'N/A'} bpm
Respiratory Rate: ${vitals.respiratory_rate || 'N/A'} breaths/min
Blood Pressure: ${vitals.systolic_bp || 'N/A'}/${vitals.diastolic_bp || 'N/A'} mmHg
Temperature: ${vitals.temperature || 'N/A'}°C
Oxygen Saturation: ${vitals.oxygen_saturation ? (vitals.oxygen_saturation * 100).toFixed(1) + '%' : 'N/A'}`;
    }

    /**
     * Format SHAP features for prompt
     */
    formatSHAPPrompt(shapFeatures) {
        if (!shapFeatures || shapFeatures.length === 0) return 'No specific factors identified';
        
        return shapFeatures.map(f => 
            `${f.rank}. ${f.factor}: ${f.current_value} (Normal: ${f.normal_range}) - ${f.clinical_significance}`
        ).join('\n');
    }

    /**
     * Format safety flags for prompt
     */
    formatSafetyFlagsPrompt(safetyFlags) {
        if (!safetyFlags) return 'No safety flags triggered';
        
        const flags = [];
        if (safetyFlags.critical_keywords_detected) {
            flags.push('- CRITICAL KEYWORDS in patient description');
        }
        if (safetyFlags.age_override_applied) {
            flags.push('- ELDERLY OVERRIDE: Patient > 75 years with abnormal vitals');
        }
        if (safetyFlags.keyword_boost_applied) {
            flags.push('- RISK INCREASED due to critical symptom keywords');
        }
        
        return flags.length > 0 ? flags.join('\n') : 'No safety flags triggered';
    }

    /**
     * Generate structured reasoning from Gemini
     * @param {Object} input - Triage input data
     * @returns {Object} Parsed Gemini response with validation
     */
    async generateReasoning(input) {
        if (!this.initialized) {
            throw new Error('Gemini service not initialized');
        }

        try {
            const prompt = this.buildPrompt(input);
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            return this.parseResponse(text);
        } catch (error) {
            console.error('[Gemini] Generation error:', error.message);
            return this.getErrorResponse(error.message);
        }
    }

    /**
     * Parse and validate Gemini response
     * @param {string} text - Raw response text
     * @returns {Object} Parsed and validated response
     */
    parseResponse(text) {
        try {
            // Extract JSON from response
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in response');
            }

            const parsed = JSON.parse(jsonMatch[0]);

            // Validate required structure
            this.validateResponseStructure(parsed);

            // Ensure confidence score is between 0 and 1
            parsed.confidence_score = Math.max(0.0, Math.min(1.0, parseFloat(parsed.confidence_score) || 0.0));

            return parsed;
        } catch (error) {
            console.error('[Gemini] Parse error:', error.message);
            return this.getErrorResponse(error.message);
        }
    }

    /**
     * Validate response structure
     */
    validateResponseStructure(response) {
        const required = ['risk_level_explanation', 'top_risk_factors', 'recommended_actions', 'confidence_score'];
        const missing = required.filter(field => !response[field]);
        
        if (missing.length > 0) {
            throw new Error(`Missing required fields: ${missing.join(', ')}`);
        }

        if (!Array.isArray(response.top_risk_factors)) {
            throw new Error('top_risk_factors must be an array');
        }

        if (!Array.isArray(response.recommended_actions)) {
            throw new Error('recommended_actions must be an array');
        }

        return true;
    }

    /**
     * Get error response when Gemini fails
     */
    getErrorResponse(errorMessage) {
        return {
            risk_level_explanation: {
                summary: 'AI reasoning unavailable due to generation error',
                confidence_assessment: 'Unable to assess confidence - using ML model output only'
            },
            top_risk_factors: [],
            recommended_actions: [
                'Consult with healthcare provider for clinical evaluation',
                'Consider urgent care if symptoms worsen'
            ],
            confidence_score: 0.0,
            error: errorMessage
        };
    }

    /**
     * Check if service is initialized
     */
    isInitialized() {
        return this.initialized;
    }
}

// Create and export singleton instance
const geminiService = new GeminiService();
module.exports = geminiService;