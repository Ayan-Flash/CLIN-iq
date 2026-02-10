/**
 * Clinical Constants and Configuration
 */

export const SYMPTOMS_CHECKLIST = [
    'chest pain',
    'shortness of breath',
    'fever',
    'severe headache',
    'dizziness',
    'nausea',
    'confusion',
    'sweating',
    'weakness',
    'cough',
    'palpitations',
    'chest tightness',
    'difficulty breathing',
    'abdominal pain',
    'vomiting',
    'fainting',
    'numbness',
    'vision changes'
];

export const CHRONIC_CONDITIONS = [
    'diabetes',
    'hypertension',
    'asthma',
    'copd',
    'heart disease',
    'kidney disease',
    'cancer',
    'stroke',
    'seizure disorder',
    'depression',
    'anxiety',
    'autoimmune disease',
    'thyroid disease'
];

export const MEDICATIONS_LIST = [
    'metoprolol',
    'lisinopril',
    'aspirin',
    'metformin',
    'atorvastatin',
    'amlodipine',
    'levothyroxine',
    'prednisone',
    'albuterol',
    'insulin',
    'furosemide',
    'warfarin'
];

export const NORMAL_RANGES = {
    heart_rate: { min: 60, max: 100, unit: 'bpm' },
    respiratory_rate: { min: 12, max: 20, unit: 'breaths/min' },
    systolic_bp: { min: 90, max: 140, unit: 'mmHg' },
    diastolic_bp: { min: 60, max: 90, unit: 'mmHg' },
    temperature: { min: 36.0, max: 38.0, unit: '°C' },
    oxygen_saturation: { min: 95, max: 100, unit: '%' }
};

export const RISK_COLORS = {
    HIGH: 'red',
    MEDIUM: 'yellow',
    LOW: 'green'
};

export const RISK_ICONS = {
    HIGH: '🔴',
    MEDIUM: '⚠️',
    LOW: '✅'
};

export const SEVERITY_LABELS: { [key: number]: string } = {
    1: 'Mild',
    2: 'Mild',
    3: 'Mild-Moderate',
    4: 'Mild-Moderate',
    5: 'Moderate',
    6: 'Moderate-Severe',
    7: 'Moderate-Severe',
    8: 'Severe',
    9: 'Severe',
    10: 'Severe'
};

export const MEDICAL_DISCLAIMER = `
**IMPORTANT MEDICAL DISCLAIMER**

This AI Clinical Triage Assistant is a decision support tool designed to assist healthcare professionals and provide general health information to patients. It is NOT a substitute for:

• Professional medical evaluation, diagnosis, or treatment
• Emergency medical services (call 911 immediately for emergencies)
• Clinical judgment of qualified healthcare providers

**Always seek immediate medical attention if you experience:**
- Chest pain or pressure
- Difficulty breathing or shortness of breath
- Severe bleeding
- Loss of consciousness
- Signs of stroke (facial droop, arm weakness, speech difficulties)
- Severe allergic reactions

The predictions and recommendations provided are based on statistical analysis and pattern recognition. Individual patient assessment may reveal additional factors that affect risk stratification.

**By using this system, you acknowledge that:**
1. This is an AI-assisted tool, not a medical diagnosis
2. Final medical decisions should be made by qualified healthcare professionals
3. In emergencies, contact emergency services immediately
4. The system developers are not liable for medical decisions based on these predictions
`;

export const API_CONFIG = {
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
    endpoints: {
        triage: '/api/triage',
        health: '/api/health',
        queue: '/api/queue',
        metrics: '/api/metrics'
    },
    timeout: 30000
};