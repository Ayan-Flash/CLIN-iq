'use client';

import { useState, useEffect } from 'react';
import { TriageAPI, triageAPI } from '../lib/api';
import Badge from './ui/Badge';
import { AlertTriangle, Activity, Clock, Filter } from 'lucide-react';

interface QueueItem {
  prediction_id: string;
  patient_id: string;
  chief_complaint: string;
  age: number;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  heart_rate: number;
  respiratory_rate: number;
  timestamp: string;
}

interface DoctorQueueProps {
  api: TriageAPI;
  refreshInterval?: number;
}

export default function DoctorQueue({ api, refreshInterval = 5000 }: DoctorQueueProps) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [filteredQueue, setFilteredQueue] = useState<QueueItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<QueueItem | null>(null);

  const fetchQueue = async () => {
    try {
      const data = await api.getPatientQueue();
      const sortedQueue = data.queue.sort((a: QueueItem, b: QueueItem) => {
        const riskOrder = { 'HIGH': 0, 'MEDIUM': 1, 'LOW': 2 };
        return riskOrder[a.risk_level] - riskOrder[b.risk_level];
      });
      
      setQueue(sortedQueue);
      applyFilter(sortedQueue, filter);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch queue');
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = (queueData: QueueItem[], currentFilter: string) => {
    if (currentFilter === 'ALL') {
      setFilteredQueue(queueData);
    } else {
      setFilteredQueue(queueData.filter(item => item.risk_level === currentFilter));
    }
  };

  useEffect(() => {
    fetchQueue();
    const interval = setInterval(fetchQueue, refreshInterval);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    applyFilter(queue, filter);
  }, [filter, queue]);

  const handleFilterChange = (newFilter: 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW') => {
    setFilter(newFilter);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="w-8 h-8 animate-spin text-blue-600 mr-3" />
        <span className="text-gray-600">Loading patient queue...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <AlertTriangle className="w-5 h-5 text-red-600 mr-2 inline" />
        <span className="text-red-800">{error}</span>
        <button 
          onClick={fetchQueue} 
          className="ml-4 text-red-600 hover:text-red-800 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Filters */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Activity className="w-6 h-6 mr-2 text-blue-600" />
              Patient Queue
            </h2>
            <p className="text-gray-600 mt-1">
              {queue.length} total patients • {queue.filter(p => p.risk_level === 'HIGH').length} high risk
            </p>
          </div>
          
          <div className="mt-4 sm:mt-0 flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((riskFilter) => (
              <button
                key={riskFilter}
                onClick={() => handleFilterChange(riskFilter)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  filter === riskFilter
                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                    : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                } border`}
              >
                {riskFilter}
              </button>
            ))}
          </div>
        </div>

        {/* Queue Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Patient ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Risk Level
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Chief Complaint
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Age
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Heart Rate
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resp. Rate
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredQueue.map((patient) => (
                <tr 
                  key={patient.prediction_id}
                  onClick={() => setSelectedPatient(patient)}
                  className="hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    {patient.patient_id.substring(0, 12)}...
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={patient.risk_level}>
                      {patient.risk_level}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-xs truncate">
                    {patient.chief_complaint}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {patient.age}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {patient.heart_rate} bpm
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {patient.respiratory_rate}/min
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {new Date(patient.timestamp).toLocaleTimeString()}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredQueue.length === 0 && (
          <div className="text-center py-12">
            <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No patients match the current filter</p>
          </div>
        )}
      </div>

      {/* Patient Detail Modal (simplified) */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Patient #{selectedPatient.patient_id.substring(0, 12)}
            </h3>
            <div className="space-y-3 mb-6">
              <div>
                <span className="font-medium text-gray-700">Chief Complaint: </span>
                <span className="text-gray-900">{selectedPatient.chief_complaint}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Age: </span>
                <span className="text-gray-900">{selectedPatient.age}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Risk Level: </span>
                <Badge variant={selectedPatient.risk_level}>
                  {selectedPatient.risk_level}
                </Badge>
              </div>
              <div>
                <span className="font-medium text-gray-700">Heart Rate: </span>
                <span className="text-gray-900">{selectedPatient.heart_rate} bpm</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Respiratory Rate: </span>
                <span className="text-gray-900">{selectedPatient.respiratory_rate}/min</span>
              </div>
            </div>
            <button
              onClick={() => setSelectedPatient(null)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}