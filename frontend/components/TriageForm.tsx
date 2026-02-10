'use client';

import { useState } from 'react';
import { SYMPTOMS_CHECKLIST, SEVERITY_LABELS, NORMAL_RANGES, CHRONIC_CONDITIONS, MEDICAL_DISCLAIMER } from '../lib/constants';
import { TriageRequest } from '../lib/types';
import { triageAPI } from '../lib/api';
import { AlertCircle, Loader2, Activity } from 'lucide-react';

interface TriageFormProps {
  onSubmit: (data: TriageRequest) => Promise<void>;
  onLoadingChange?: (loading: boolean) => void;
}

export default function TriageForm({ onSubmit, onLoadingChange }: TriageFormProps) {
  const [formData, setFormData] = useState<TriageRequest>({
    chief_complaint: '',
    symptoms: [],
    duration_hours: 1,
    severity_self_reported: 5,
    age: 30,
    chronic_conditions: [],
    medications: '',
    vitals: {}
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    onLoadingChange?.(true);

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Triage submission error:', error);
    } finally {
      setIsLoading(false);
      onLoadingChange?.(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.chief_complaint.trim()) {
      newErrors.chief_complaint = 'Chief complaint is required';
    }

    if (!formData.symptoms.length) {
      newErrors.symptoms = 'Please select at least one symptom';
    }

    if (formData.age < 18 || formData.age > 110) {
      newErrors.age = 'Age must be between 18 and 110 years';
    }

    if (formData.duration_hours < 1 || formData.duration_hours > 168) {
      newErrors.duration_hours = 'Duration must be between 1 hour and 7 days (168 hours)';
    }

    // Validate vitals ranges
    Object.entries(formData.vitals).forEach(([key, value]) => {
      if (value !== undefined && value !== null && typeof value === 'number') {
        const ranges: Record<string, { min: number; max: number }> = {
          heart_rate: { min: 30, max: 200 },
          respiratory_rate: { min: 5, max: 50 },
          systolic_bp: { min: 70, max: 250 },
          diastolic_bp: { min: 40, max: 150 },
          temperature: { min: 35, max: 42 },
          oxygen_saturation: { min: 0.7, max: 1.0 }
        };

        if (ranges[key]) {
          if (value < ranges[key].min || value > ranges[key].max) {
            newErrors[`vitals.${key}`] = `${key} is outside valid range (${ranges[key].min}-${ranges[key].max})`;
          }
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSymptomToggle = (symptom: string) => {
    setFormData(prev => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter(s => s !== symptom)
        : [...prev.symptoms, symptom]
    }));
  };

  const handleConditionToggle = (condition: string) => {
    setFormData(prev => ({
      ...prev,
      chronic_conditions: prev.chronic_conditions.includes(condition)
        ? prev.chronic_conditions.filter(c => c !== condition)
        : [...prev.chronic_conditions, condition]
    }));
  };

  const handleVitalChange = (key: keyof typeof formData.vitals, value: string) => {
    setFormData(prev => ({
      ...prev,
      vitals: {
        ...prev.vitals,
        [key]: value === '' ? undefined : parseFloat(value as string)
      }
    }));
  };

  const SeverityIndicator = ({ value }: { value: number }) => {
    const intensity = (value - 1) / 9; // 0 to 1
    
    return (
      <div className="mt-2 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">
            Severity: {value}/10 ({SEVERITY_LABELS[value]})
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div 
            className="h-2 rounded-full transition-all duration-300 bg-gradient-to-r from-green-400 via-yellow-400 to-red-500"
            style={{ width: `${(value / 10) * 100}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Disclaimer Alert */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-2 mt-1 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-yellow-800">Medical Disclaimer</h3>
            <p className="text-sm text-yellow-700 mt-1">
              This AI system assists with clinical triage but does not replace professional medical evaluation. 
              Call 911 for emergencies.
            </p>
            <button
              type="button"
              onClick={() => setShowDisclaimer(!showDisclaimer)}
              className="text-sm text-yellow-600 hover:text-yellow-800 mt-2 underline"
            >
              {showDisclaimer ? 'Hide' : 'Read'} Full Disclaimer
            </button>
          </div>
        </div>
        
        {showDisclaimer && (
          <div className="mt-4 p-4 bg-white rounded border border-yellow-300">
            <p className="text-xs text-gray-700 whitespace-pre-wrap">{MEDICAL_DISCLAIMER}</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <div className="space-y-8">
          {/* Chief Complaint */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Chief Complaint <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.chief_complaint}
              onChange={(e) => setFormData(prev => ({ ...prev, chief_complaint: e.target.value }))}
              className={`w-full p-4 border ${errors.chief_complaint ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition`}
              placeholder="e.g., Severe chest pain, difficulty breathing"
            />
            {errors.chief_complaint && (
              <p className="mt-2 text-sm text-red-600">{errors.chief_complaint}</p>
            )}
          </div>

          {/* Symptoms Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Symptoms <span className="text-red-500">*</span>
              <span className="text-gray-500 font-normal ml-2">(check all that apply)</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {SYMPTOMS_CHECKLIST.map(symptom => (
                <label key={symptom} className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={formData.symptoms.includes(symptom)}
                    onChange={() => handleSymptomToggle(symptom)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-3 text-sm text-gray-700 capitalize">{symptom}</span>
                </label>
              ))}
            </div>
            {errors.symptoms && (
              <p className="mt-2 text-sm text-red-600">{errors.symptoms}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Duration */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Duration (hours) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="168"
                value={formData.duration_hours}
                onChange={(e) => setFormData(prev => ({ ...prev, duration_hours: parseInt(e.target.value) || 1 }))}
                className={`w-full p-4 border ${errors.duration_hours ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition`}
              />
              {errors.duration_hours && (
                <p className="mt-2 text-sm text-red-600">{errors.duration_hours}</p>
              )}
            </div>

            {/* Age */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Age <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="18"
                max="110"
                value={formData.age}
                onChange={(e) => setFormData(prev => ({ ...prev, age: parseInt(e.target.value) || 30 }))}
                className={`w-full p-4 border ${errors.age ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition`}
              />
              {errors.age && (
                <p className="mt-2 text-sm text-red-600">{errors.age}</p>
              )}
            </div>
          </div>

          {/* Severity Slider */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Self-Reported Severity <span className="text-red-500">*</span>
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={formData.severity_self_reported}
              onChange={(e) => setFormData(prev => ({ ...prev, severity_self_reported: parseInt(e.target.value) }))}
              className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <SeverityIndicator value={formData.severity_self_reported} />
          </div>

          {/* Vital Signs Section */}
          <div>
            <div className="flex items-center mb-4">
              <Activity className="w-5 h-5 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-800">Vital Signs (Optional but Recommended)</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
              {[
                { key: 'heart_rate', label: 'Heart Rate', unit: 'bpm', placeholder: '80' },
                { key: 'respiratory_rate', label: 'Resp. Rate', unit: 'breaths/min', placeholder: '16' },
                { key: 'systolic_bp', label: 'Systolic BP', unit: 'mmHg', placeholder: '120' },
                { key: 'diastolic_bp', label: 'Diastolic BP', unit: 'mmHg', placeholder: '80' },
                { key: 'temperature', label: 'Temperature', unit: '°C', placeholder: '37.0' },
                { key: 'oxygen_saturation', label: 'O2 Saturation', unit: '%', placeholder: '98' }
              ].map(({ key, label, unit, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-medium text-gray-600">
                    {label}
                    <span className="text-gray-500 ml-1">({unit})</span>
                  </label>
                  <input
                    type="number"
                    step={key === 'temperature' || key === 'oxygen_saturation' ? '0.1' : '1'}
                    placeholder={placeholder}
                    value={formData.vitals[key as keyof typeof formData.vitals] || ''}
                    onChange={(e) => handleVitalChange(key as keyof typeof formData.vitals, e.target.value)}
                    className={`mt-1 w-full p-2 text-sm border ${errors[`vitals.${key}`] ? 'border-red-500' : 'border-gray-300'} rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent outline-none transition`}
                  />
                  {errors[`vitals.${key}`] && (
                    <p className="mt-1 text-xs text-red-600">{errors[`vitals.${key}`]}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Chronic Conditions */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Chronic Conditions (Optional)
              <span className="text-gray-500 font-normal ml-2">(check all that apply)</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-32 overflow-y-auto">
              {CHRONIC_CONDITIONS.map(condition => (
                <label key={condition} className="flex items-center p-2 border border-gray-200 rounded hover:bg-gray-50 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={formData.chronic_conditions.includes(condition)}
                    onChange={() => handleConditionToggle(condition)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700 capitalize">{condition}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Medications */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Current Medications (Optional)
            </label>
            <textarea
              rows={2}
              value={formData.medications}
              onChange={(e) => setFormData(prev => ({ ...prev, medications: e.target.value }))}
              className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              placeholder="e.g., Metformin 500mg, Amlodipine 5mg"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || !formData.chief_complaint.trim() || formData.symptoms.length === 0}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-all duration-200 transform hover:scale-[1.02] disabled:cursor-not-allowed disabled:scale-100 flex items-center justify-center gap-3"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Analyzing Clinical Data...</span>
              </>
            ) : (
              <>
                <Activity className="w-5 h-5" />
                <span>Generate AI Risk Assessment</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}