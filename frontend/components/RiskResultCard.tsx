'use client';

import { TriageResponse } from '../lib/types';
import { RISK_ICONS, RISK_COLORS } from '../lib/constants';
import { AlertTriangle, AlertOctagon, CheckCircle2, Clock, Activity, Heart, Shield, TrendingUp, Calendar, Phone, Check, Building } from 'lucide-react';

interface RiskResultCardProps {
  response: TriageResponse;
  onReset: () => void;
}

export default function RiskResultCard({ response, onReset }: RiskResultCardProps) {
  const getRiskBadgeClasses = (level: string) => {
    switch (level) {
      case 'HIGH':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'LOW':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getCTAButton = () => {
    const commonClasses = "flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all duration-200 transform hover:scale-[1.02]";
    
    switch (response.risk_level) {
      case 'HIGH':
        return (
          <div className="space-y-3">
            <button className={`${commonClasses} bg-red-600 hover:bg-red-700 text-white`}>
              <Phone className="w-5 h-5" />
              Call 911 Emergency
            </button>
            <button className={`${commonClasses} bg-orange-600 hover:bg-orange-700 text-white`}>
              <Building className="w-5 h-5" />
              Go to Emergency Room
            </button>
          </div>
        );
      case 'MEDIUM':
        return (
          <button className={`${commonClasses} bg-yellow-600 hover:bg-yellow-700 text-white`}>
            <Calendar className="w-5 h-5" />
            Schedule Urgent Care Visit
          </button>
        );
      case 'LOW':
        return (
          <button className={`${commonClasses} bg-green-600 hover:bg-green-700 text-white`}>
            <Calendar className="w-5 h-5" />
            Schedule Routine Appointment
          </button>
        );
      default:
        return null;
    }
  };

  const RiskScoreGauge = ({ score }: { score: number }) => {
    const percentage = Math.round(score * 100);
    const circumference = 2 * Math.PI * 45; // r=45
    const strokeLength = (percentage / 100) * circumference;
    
    return (
      <div className="relative w-32 h-32 mx-auto">
        <svg className="w-32 h-32 transform -rotate-90">
          <circle
            cx="64"
            cy="64"
            r="45"
            stroke="#e5e7eb"
            strokeWidth="12"
            fill="none"
          />
          <circle
            cx="64"
            cy="64"
            r="45"
            stroke={response.risk_level === 'HIGH' ? '#ef4444' : response.risk_level === 'MEDIUM' ? '#eab308' : '#22c55e'}
            strokeWidth="12"
            fill="none"
            strokeDasharray={`${strokeLength} ${circumference}`}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${
            response.risk_level === 'HIGH' ? 'text-red-600' : 
            response.risk_level === 'MEDIUM' ? 'text-yellow-600' : 
            'text-green-600'
          }`}>
            {percentage}%
          </span>
          <span className="text-xs text-gray-500">Risk Score</span>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Risk Level Badge */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="text-4xl">
              {RISK_ICONS[response.risk_level]}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Risk Assessment Result</h2>
              <p className="text-sm text-gray-500">
                Prediction ID: {response.prediction_id} • {new Date(response.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-semibold border ${getRiskBadgeClasses(response.risk_level)}`}>
            {response.risk_level} RISK
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Risk Gauge */}
          <div className="col-span-1">
            <RiskScoreGauge score={response.risk_score} />
            
            {/* Confidence Score */}
            <div className="mt-6 text-center">
              <div className="flex items-center justify-center space-x-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-700">AI Confidence</span>
              </div>
              <div className="mt-1">
                <span className="text-lg font-semibold text-blue-600">
                  {Math.round(response.confidence * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className="col-span-2 space-y-6">
            {/* Summary */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Clinical Summary</h3>
              <p className="text-gray-700 leading-relaxed p-4 bg-gray-50 rounded-lg">
                {response.explanation.summary}
              </p>
            </div>

            {/* Top Risk Factors */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Contributing Factors</h3>
              <div className="space-y-4">
                {response.explanation.top_risk_factors.map((factor, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          factor.rank === 1 ? 'bg-red-100 text-red-700' :
                          factor.rank === 2 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          #{factor.rank}
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 capitalize">
                            {factor.factor.replace(/_/g, ' ')}
                          </h4>
                          <p className="text-sm text-gray-500">
                            Current: {factor.current_value} • Normal: {factor.normal_range}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-medium text-gray-600">
                        {factor.impact_percentage}% impact
                      </span>
                    </div>
                    
                    {/* Impact Bar */}
                    <div className="mb-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full transition-all duration-1000 ease-out"
                          style={{ width: `${factor.impact_percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Clinical Significance */}
                    <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded">
                      <strong>Clinical Significance:</strong> {factor.clinical_significance}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Actions */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
        <div className="flex items-center space-x-3 mb-6">
          <Shield className="w-6 h-6 text-blue-600" />
          <h3 className="text-xl font-semibold text-gray-900">Recommended Actions</h3>
        </div>
        
        <ul className="space-y-3 mb-8">
          {response.recommended_actions.map((action, index) => (
            <li key={index} className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <span className="text-gray-700">{action}</span>
            </li>
          ))}
        </ul>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          {getCTAButton()}
          <button
            onClick={onReset}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200"
          >
            <Activity className="w-5 h-5" />
            New Assessment
          </button>
        </div>
      </div>

      {/* Safety Notes (if any) */}
      {response.safety_notes && response.safety_notes.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-6">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-orange-600 mt-1 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-semibold text-orange-900 mb-2">Safety Alert</h3>
              <div className="space-y-2">
                {response.safety_notes.map((note, index) => (
                  <p key={index} className="text-orange-800">{note}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Medical Disclaimer */}
      <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-6">
        <div className="flex items-start">
          <AlertOctagon className="w-6 h-6 text-red-600 mr-3 mt-1 flex-shrink-0" />
          <div>
            <h3 className="text-lg font-semibold text-red-900 mb-2">⚠️ Medical Disclaimer</h3>
            <p className="text-sm text-red-800 leading-relaxed">
              {response.disclaimer}
            </p>
          </div>
        </div>
      </div>

      {/* System Info */}
      <div className="text-xs text-gray-500 bg-gray-50 p-4 rounded-lg">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <span className="font-semibold">Model Version:</span> {response.system_info.model_version}
          </div>
          <div>
            <span className="font-semibold">ML Accuracy:</span> {response.system_info.ml_metrics ? (response.system_info.ml_metrics.accuracy * 100).toFixed(1) : 'N/A'}%
          </div>
          <div>
            <span className="font-semibold">Gemini AI:</span> {response.system_info.gemini_available ? 'Enabled' : 'Disabled'}
          </div>
          <div>
            <span className="font-semibold">W&B Logging:</span> {response.system_info.wandb_logging_enabled ? 'Enabled' : 'Disabled'}
          </div>
        </div>
      </div>
    </div>
  );
}