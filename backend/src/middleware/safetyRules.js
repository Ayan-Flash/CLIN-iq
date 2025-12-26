/**
 * Enhanced Safety Rules Layer
 * Comprehensive safety checking with risk score boosting and detailed flag tracking
 */

class SafetyRules {
    constructor() {
        // Critical keywords that trigger immediate risk boost
        this.CRITICAL_KEYWORDS = [
            'chest pain',
            'chest discomfort',
            'chest tightness',
            'heart attack',
            'myocardial infarction',
            'cardiac arrest',
            'stroke',
            'cva',
            'unconscious',
            'lost consciousness',
            'passed out',
            'fainted',
            'not breathing',
            'difficulty breathing',
            'shortness of breath',
            'dyspnea',
            'severe bleeding',
            'hemorrhage',
            'suicide',
            'suicidal',
            'overdose',
            'od',
            'blue lips',
            'cyanosis',
            'seizure',
            'convulsion',
            'severe headache',
            'thunderclap headache',
            'worst headache',
            'paralysis',
            'weakness on one side',
            'slurred speech',
            'confusion',
            'altered mental status',
            'severely confused',
            'severe allergic reaction',
            'anaphylaxis',
            'trouble swallowing',
            'choking',
            'severe abdominal pain',
            'abdominal pain',
            'severe trauma',
            'major injury',
            'burn',
            'poisoning',
            'carbon monoxide',
            'high fever',
            'fever 104',
            'fever 40'
        ];

        // Normal clinical ranges for vitals
        this.NORMAL_VITALS = {
            heart_rate: { min: 60, max: 100 },
            respiratory_rate: { min: 12, max: 20 },
            systolic_bp: { min: 90, max: 140 },
            diastolic_bp: { min: 60, max: 90 },
            temperature: { min: 36.0, max: 38.0 },
            oxygen_saturation: { min: 0.95, max: 1.0 }
        };
    }

    /**
     * Check safety rules and calculate final risk score with boosts
     * @param {Object} triageData - Full triage data
     * @param {number} mlRiskScore - ML model risk score (0-1)
     * @returns {Object} Safety check result with flags and final risk score
     */
    checkSafety(triageData, mlRiskScore) {
        const flags = {
            critical_keywords_detected: false,
            age_override_applied: false,
            keyword_boost_applied: false,
            abnormal_vitals_over_75: false,
            detected_keywords: [],
            safety_violations: []
        };

        let finalRiskScore = mlRiskScore;
        let riskBoosts = [];

        // Extract data from triage request
        const { chief_complaint, symptoms = [], age, vitals } = triageData;
        const allText = [
            chief_complaint,
            ...(Array.isArray(symptoms) ? symptoms : [symptoms]),
            ''
        ].join(' ').toLowerCase();

        // Check 1: Critical keyword detection
        const keywordResult = this.checkCriticalKeywords(allText);
        if (keywordResult.keywords.length > 0) {
            flags.critical_keywords_detected = true;
            flags.keyword_boost_applied = true;
            flags.detected_keywords = keywordResult.keywords;
            
            // Apply +0.25 risk boost for critical keywords
            const keywordBoost = 0.25;
            finalRiskScore = Math.min(1.0, finalRiskScore + keywordBoost);
            riskBoosts.push(`+${keywordBoost} for critical keywords: ${keywordResult.keywords.join(', ')}`);
        }

        // Check 2: Age override logic (age > 75 + abnormal vitals)
        const ageResult = this.checkAgeOverride(age, vitals);
        if (ageResult.override_applied) {
            flags.age_override_applied = true;
            flags.abnormal_vitals_over_75 = ageResult.abnormal_vitals;
            
            // Apply +0.15 risk boost for elderly with abnormal vitals
            const ageBoost = 0.15;
            finalRiskScore = Math.min(1.0, finalRiskScore + ageBoost);
            riskBoosts.push(`+${ageBoost} for age > 75 with abnormal vitals`);
            flags.safety_violations.push('age_override: Age > 75 with abnormal vitals');
        }

        // Check 3: Severely abnormal vitals (regardless of age)
        const vitalResult = this.checkAbnormalVitals(vitals);
        if (vitalResult.severely_abnormal) {
            const vitalBoost = 0.10;
            finalRiskScore = Math.min(1.0, finalRiskScore + vitalBoost);
            riskBoosts.push(`+${vitalBoost} for severely abnormal vitals`);
            flags.safety_violations.push(vitalResult.violations);
        }

        // Safety notes for response
        let safetyNotes = [];
        if (flags.critical_keywords_detected) {
            safetyNotes.push('⚠️ CRITICAL SYMPTOMS DETECTED: Immediate medical evaluation recommended');
        }
        if (flags.age_override_applied) {
            safetyNotes.push('⚠️ ELDERLY PATIENT OVERRIDE: Age > 75 with concerning vital signs');
        }
        if (vitalResult.severely_abnormal) {
            safetyNotes.push('⚠️ SEVERELY ABNORMAL VITALS: Values outside safe ranges detected');
        }

        const finalRiskLevel = this.categorizeRisk(finalRiskScore);

        return {
            final_risk_score: finalRiskScore,
            final_risk_level: finalRiskLevel,
            original_ml_score: mlRiskScore,
            risk_boosts: riskBoosts,
            flags: flags,
            safety_notes: safetyNotes,
            requires_immediate_attention: finalRiskLevel === 'HIGH' || flags.critical_keywords_detected
        };
    }

    /**
     * Check for critical keywords in text
     * @param {string} text - Text to check
     * @returns {Object} Keyword detection result
     */
    checkCriticalKeywords(text) {
        const detectedKeywords = [];
        
        if (!text || typeof text !== 'string') {
            return { keywords: detectedKeywords };
        }

        this.CRITICAL_KEYWORDS.forEach(keyword => {
            if (text.includes(keyword.toLowerCase())) {
                detectedKeywords.push(keyword);
            }
        });

        return {
            keywords: detectedKeywords,
            boost_amount: detectedKeywords.length > 0 ? 0.25 : 0
        };
    }

    /**
     * Check age override condition (age > 75 + abnormal vitals)
     * @param {number} age - Patient age
     * @param {Object} vitals - Vital signs
     * @returns {Object} Age override result
     */
    checkAgeOverride(age, vitals) {
        const result = {
            override_applied: false,
            abnormal_vitals: false,
            abnormal_count: 0
        };

        if (age <= 75) {
            return result;
        }

        // Check if vitals are abnormal
        if (!vitals) {
            return result;
        }

        const abnormalVitals = this.getAbnormalVitalsCount(vitals);
        result.abnormal_count = abnormalVitals.count;

        if (abnormalVitals.count >= 2) {
            result.override_applied = true;
            result.abnormal_vitals = true;
        }

        return result;
    }

    /**
     * Count abnormal vitals
     * @param {Object} vitals - Vital signs
     * @returns {Object} Abnormal vitals count and details
     */
    getAbnormalVitalsCount(vitals) {
        const abnormal = [];
        let count = 0;

        if (vitals.heart_rate && this.isVitalAbnormal('heart_rate', vitals.heart_rate)) {
            count++;
            abnormal.push(`heart_rate: ${vitals.heart_rate}`);
        }

        if (vitals.respiratory_rate && this.isVitalAbnormal('respiratory_rate', vitals.respiratory_rate)) {
            count++;
            abnormal.push(`respiratory_rate: ${vitals.respiratory_rate}`);
        }

        if (vitals.systolic_bp && this.isVitalAbnormal('systolic_bp', vitals.systolic_bp)) {
            count++;
            abnormal.push(`systolic_bp: ${vitals.systolic_bp}`);
        }

        if (vitals.temperature && this.isVitalAbnormal('temperature', vitals.temperature)) {
            count++;
            abnormal.push(`temperature: ${vitals.temperature}`);
        }

        if (vitals.oxygen_saturation && this.isVitalAbnormal('oxygen_saturation', vitals.oxygen_saturation)) {
            count++;
            abnormal.push(`oxygen_saturation: ${vitals.oxygen_saturation}`);
        }

        return { count, abnormal };
    }

    /**
     * Check if individual vital is abnormal
     */
    isVitalAbnormal(vitalName, value) {
        const range = this.NORMAL_VITALS[vitalName];
        if (!range) return false;

        if (vitalName === 'oxygen_saturation') {
            return value < range.min;
        }
        
        return value < range.min || value > range.max;
    }

    /**
     * Check for severely abnormal vitals
     */
    checkAbnormalVitals(vitals) {
        const result = {
            severely_abnormal: false,
            violations: []
        };

        if (!vitals) {
            return result;
        }

        // Check for critically abnormal values
        const criticalThresholds = {
            heart_rate: { high: 140, low: 40 },
            respiratory_rate: { high: 30, low: 8 },
            systolic_bp: { high: 200, low: 80 },
            temperature: { high: 40, low: 35 },
            oxygen_saturation: { low: 0.88 }
        };

        Object.entries(criticalThresholds).forEach(([vital, thresholds]) => {
            const value = vitals[vital];
            if (value === undefined || value === null) return;

            if (thresholds.low !== undefined && value < thresholds.low) {
                result.violations.push(`${vital}_critical_low`);
                result.severely_abnormal = true;
            }
            
            if (thresholds.high !== undefined && value > thresholds.high) {
                result.violations.push(`${vital}_critical_high`);
                result.severely_abnormal = true;
            }
        });

        return result;
    }

    /**
     * Categorize risk score into HIGH/MEDIUM/LOW
     * @param {number} score - Risk score (0-1)
     * @returns {string} Risk level
     */
    categorizeRisk(score) {
        if (score > 0.7) return 'HIGH';
        if (score > 0.4) return 'MEDIUM';
        return 'LOW';
    }
}

// Create and export singleton instance
const safetyRules = new SafetyRules();
module.exports = safetyRules;