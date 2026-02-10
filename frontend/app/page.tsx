'use client';

import { useState } from 'react';
import TriageForm from '../components/TriageForm';
import RiskResultCard from '../components/RiskResultCard';
import { triageAPI } from '../lib/api';
import { TriageRequest, TriageResponse } from '../lib/types';

export default function PatientTriagePage() {
  const [showResult, setShowResult] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: TriageRequest) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await triageAPI.submitTriage(data);
      setTriageResult(result);
      setShowResult(true);
      
      // Scroll to results
      setTimeout(() => {
        document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze symptoms');
      setShowResult(false);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setShowResult(false);
    setTriageResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-red-800 mb-2">Error</h2>
          <p className="text-red-700">{error}</p>
          <button 
            onClick={handleReset}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🏥 AI Clinical Triage Assistant
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Advanced AI-powered clinical decision support system for enhanced patient triage
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-8">
          {!showResult && (
            <TriageForm 
              onSubmit={handleSubmit}
              onLoadingChange={setLoading}
            />
          )}

          {showResult && triageResult && (
            <div id="results">
              <RiskResultCard 
                response={triageResult}
                onReset={handleReset}
              />
            </div>
          )}

          {loading && (
            <div className="flex justify-center items-center h-64">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gray-600">Processing clinical data...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}