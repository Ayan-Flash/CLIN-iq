/**
 * TypeScript Type Definitions for AI Clinical Triage System
 */

export interface Vitals {
    heart_rate: number;
    respiratory_rate: number;
    systolic_bp: number;
    diastolic_bp: number;
    temperature: number;
    oxygen_saturation: number;
}

export interface TriageRequest {
    chief_complaint: string;
    symptoms: string[];
    duration_hours: number;
    severity_self_reported: number;
    age: number;
    chronic_conditions: string[];
    medications?: string;
    vitals: Partial<Vitals>;
}

export interface RiskFactor {
    rank: number;
    factor: string;
    current_value: string | number;
    normal_range: string;
    clinical_significance: string;
    impact_percentage: number;
}

export interface TriageResponse {
    prediction_id: string;
    timestamp: string;
    risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
    risk_score: number;
    confidence: number;
    explanation: {
        summary: string;
        top_risk_factors: RiskFactor[];
    };
    recommended_actions: string[];
    safety_notes: string[];
    disclaimer: string;
    system_info: {
        model_version: string;
        ml_metrics: {
            accuracy: number;
            recall: number;
            precision: number;
            f1_score: number;
            auc: number;
        } | null;
        gemini_available: boolean;
        wandb_logging_enabled: boolean;
    };
}

export interface PatientQueueItem {
    prediction_id: string;
    patient_id: string;
    chief_complaint: string;
    age: number;
    risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
    heart_rate: number;
    respiratory_rate: number;
    timestamp: string;
}

export interface PatientQueueResponse {
    queue: PatientQueueItem[];
    total_patients: number;
    high_risk_count: number;
}

export interface SystemMetrics {
    predictions_today: number;
    high_risk_count: number;
    model_version: string;
    avg_latency_ms: number;
    ml_metrics: {
        accuracy: number;
        recall: number;
        precision: number;
        f1_score: number;
        auc: number;
    } | null;
}