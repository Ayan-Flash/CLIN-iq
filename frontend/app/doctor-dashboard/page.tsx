'use client';

import { useState } from 'react';
import DoctorQueue from '../../components/DoctorQueue';
import WandBDashboard from '../../components/WandBDashboard';
import { triageAPI } from '../../lib/api';
import Card from '../../components/ui/Card';

export default function DoctorDashboardPage() {
  const [activeTab, setActiveTab] = useState<'queue' | 'analytics'>('queue');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            👨‍⚕️ Doctor Dashboard
          </h1>
          <p className="text-gray-600">
            Real-time patient queue and system analytics
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-1 bg-gray-200 rounded-lg p-1 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('queue')}
              className={`flex-1 sm:flex-none px-6 py-2 rounded-md font-medium transition-all ${
                activeTab === 'queue'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Patient Queue
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex-1 sm:flex-none px-6 py-2 rounded-md font-medium transition-all ${
                activeTab === 'analytics'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              W&B Analytics
            </button>
          </nav>
        </div>

        {/* Content Tabs */}
        <div className="space-y-6">
          {activeTab === 'queue' && (
            <DoctorQueue 
              api={triageAPI}
              refreshInterval={5000}
            />
          )}
          
          {activeTab === 'analytics' && (
            <WandBDashboard 
              api={triageAPI}
              projectName="clinical-triage"
              refreshInterval={10000}
            />
          )}
        </div>

        {/* Quick Stats Bar */}
        <div className="mt-12 bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">System Overview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">High</div>
              <div className="text-sm text-gray-600">Priority Cases</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">Live</div>
              <div className="text-sm text-gray-600">Real-time Updates</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">AI</div>
              <div className="text-sm text-gray-600">ML Enhanced</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">W&B</div>
              <div className="text-sm text-gray-600">Monitoring</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const runtime = 'edge';