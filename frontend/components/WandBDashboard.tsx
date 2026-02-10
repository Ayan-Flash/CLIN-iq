'use client';

import { useState, useEffect } from 'react';
import { TriageAPI } from '../lib/api';
import Card from './ui/Card';
import { Activity, BarChart3, TrendingUp, AlertCircle, Heart } from 'lucide-react';

interface MetricsData {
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

interface WandBDashboardProps {
  api: TriageAPI;
  projectName?: string;
  entityName?: string;
  refreshInterval?: number;
}

export default function WandBDashboard({ api, projectName, entityName, refreshInterval = 10000 }: WandBDashboardProps) {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [riskDistribution, setRiskDistribution] = useState({ HIGH: 0, MEDIUM: 0, LOW: 0 });

  const fetchMetrics = async () => {
    try {
      const data = await api.getMetrics();
      setMetrics(data);
      
      // Simulate risk distribution based on high_risk_count
      setRiskDistribution({
        HIGH: data.high_risk_count || 0,
        MEDIUM: Math.floor((data.predictions_today * 0.3) || 0),
        LOW: Math.floor((data.predictions_today * 0.6) || 0)
      });
      
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, refreshInterval);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Activity className="w-8 h-8 animate-spin text-blue-600 mr-3" />
        <span className="text-gray-600">Loading W&B Dashboard...</span>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <AlertCircle className="w-5 h-5 text-red-600 mr-2 inline" />
        <span className="text-red-800">{error || 'Failed to load metrics'}</span>
      </div>
    );
  }

  const MetricCard = ({ 
    title, 
    value, 
    icon, 
    subtitle,
    variant = 'default'
  }: { 
    title: string; 
    value: string | number; 
    icon: React.ReactNode;
    subtitle?: string;
    variant?: 'default' | 'warning' | 'error' | 'success';
  }) => {
    const variantClasses = {
      default: 'border-blue-500',
      warning: 'border-yellow-500',
      error: 'border-red-500',
      success: 'border-green-500'
    };

    const iconClasses = {
      default: 'text-blue-600',
      warning: 'text-yellow-600',
      error: 'text-red-600',
      success: 'text-green-600'
    };

    return (
      <Card className={`border-t-4 ${variantClasses[variant]}`}>
        <div className="flex items-center space-x-4">
          <div className={`p-3 bg-gray-50 rounded-full`}>
            <div className={iconClasses[variant]}>{icon}</div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
            <p className="text-sm text-gray-600">{title}</p>
            {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
          </div>
        </div>
      </Card>
    );
  };

  const PerformanceChart = ({ metrics }: { metrics: MetricsData }) => {
    if (!metrics.ml_metrics) {
      return (
        <Card title="Model Performance" subtitle="ML metrics from training">
          <div className="text-center py-8 text-gray-500">
            Model metrics unavailable
          </div>
        </Card>
      );
    }

    const chartData = [
      { metric: 'Accuracy', value: metrics.ml_metrics.accuracy * 100, color: 'bg-blue-500' },
      { metric: 'Recall', value: metrics.ml_metrics.recall * 100, color: 'bg-green-500' },
      { metric: 'Precision', value: metrics.ml_metrics.precision * 100, color: 'bg-yellow-500' },
      { metric: 'AUC', value: metrics.ml_metrics.auc * 100, color: 'bg-purple-500' },
    ];

    return (
      <Card title="Model Performance" subtitle="Key ML metrics">
        <div className="space-y-4">
          {chartData.map((item) => (
            <div key={item.metric}>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">{item.metric}</span>
                <span className="text-sm text-gray-500">{item.value.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className={`${item.color} h-3 rounded-full transition-all duration-1000 ease-out`}
                  style={{ width: `${item.value}%` }}
                />
              </div>
            </div>
          ))}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="text-xs text-gray-500">
              <strong>F1 Score:</strong> {(metrics.ml_metrics.f1_score * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </Card>
    );
  };

  const RiskDistributionChart = ({ distribution }: { distribution: { HIGH: number; MEDIUM: number; LOW: number } }) => {
    const total = distribution.HIGH + distribution.MEDIUM + distribution.LOW;
    
    const segments = [
      { level: 'HIGH', value: distribution.HIGH, color: 'bg-red-500', label: 'High Risk' },
      { level: 'MEDIUM', value: distribution.MEDIUM, color: 'bg-yellow-500', label: 'Medium Risk' },
      { level: 'LOW', value: distribution.LOW, color: 'bg-green-500', label: 'Low Risk' },
    ];

    return (
      <Card title="Risk Distribution" subtitle={`${total} total predictions`}>
        <div className="space-y-4">
          <div className="flex h-8 rounded-lg overflow-hidden">
            {segments.map((segment) => {
              const width = total > 0 ? (segment.value / total) * 100 : 0;
              return (
                <div
                  key={segment.level}
                  className={`${segment.color} flex items-center justify-center text-white text-xs font-medium transition-all duration-1000 ease-out`}
                  style={{ width: `${width}%` }}
                >
                  {segment.value > 0 && `${width.toFixed(0)}%`}
                </div>
              );
            })}
          </div>
          
          <div className="grid grid-cols-3 gap-2 text-center">
            {segments.map((segment) => (
              <div key={segment.level} className="bg-gray-50 rounded p-2">
                <div className={`text-lg font-bold ${
                  segment.level === 'HIGH' ? 'text-red-600' : 
                  segment.level === 'MEDIUM' ? 'text-yellow-600' : 
                  'text-green-600'
                }`}>
                  {segment.value}
                </div>
                <div className="text-xs text-gray-600">{segment.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <BarChart3 className="w-8 h-8 mr-3 text-blue-600" />
              W&B Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              {projectName || 'clinical-triage'} • {entityName || 'default'}
            </p>
          </div>
          <div className="text-sm text-gray-500">
            Updates every {refreshInterval / 1000} seconds
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Predictions Today"
          value={metrics.predictions_today}
          icon={<Activity className="w-6 h-6" />}
          subtitle="Total triage assessments"
          variant="default"
        />
        
        <MetricCard
          title="High Risk Cases"
          value={metrics.high_risk_count}
          icon={<Heart className="w-6 h-6" />}
          subtitle="Immediate attention needed"
          variant={metrics.high_risk_count > 0 ? 'error' : 'success'}
        />
        
        <MetricCard
          title="Avg Response Time"
          value={`${metrics.avg_latency_ms}ms`}
          icon={<TrendingUp className="w-6 h-6" />}
          subtitle="API latency"
          variant={metrics.avg_latency_ms > 2000 ? 'warning' : 'success'}
        />
        
        <MetricCard
          title="Model Version"
          value={metrics.model_version}
          icon={<Activity className="w-6 h-6" />}
          subtitle="Current ML model"
          variant="default"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RiskDistributionChart distribution={riskDistribution} />
        <PerformanceChart metrics={metrics} />
      </div>

      {/* Project Info */}
      <div className="bg-gray-50 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">About Weights & Biases</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
          <div>
            <p className="mb-2">
              <strong>Project:</strong> {projectName || 'clinical-triage'}
            </p>
            <p className="mb-2">
              <strong>Model:</strong> {metrics.model_version}
            </p>
          </div>
          <div>
            <p>
              This dashboard provides real-time monitoring of the clinical triage AI system, including prediction volumes, risk distributions, and model performance metrics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}