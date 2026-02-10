'use client';

import { useEffect, useState } from 'react';

interface GaugeChartProps {
  value: number; // 0-1 risk score
  className?: string;
}

export default function GaugeChart({ value, className = '' }: GaugeChartProps) {
  const [animatedValue, setAnimatedValue] = useState(0);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedValue(value);
    }, 100);
    return () => clearTimeout(timer);
  }, [value]);

  const percentage = Math.round(animatedValue * 100);
  const circumference = 2 * Math.PI * 45; // radius = 45
  const strokeLength = (percentage / 100) * circumference;
  
  const getColor = () => {
    if (animatedValue > 0.7) return '#ef4444'; // red
    if (animatedValue > 0.4) return '#eab308'; // yellow
    return '#22c55e'; // green
  };

  return (
    <div className={`w-32 h-32 mx-auto relative ${className}`}>
      <svg className="w-32 h-32 transform -rotate-90">
        {/* Background track */}
        <circle
          cx="64"
          cy="64"
          r="45"
          stroke="#e5e7eb"
          strokeWidth="12"
          fill="none"
        />
        {/* Progress track */}
        <circle
          cx="64"
          cy="64"
          r="45"
          stroke={getColor()}
          strokeWidth="12"
          fill="none"
          strokeDasharray={`${strokeLength} ${circumference}`}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${
          animatedValue > 0.7 ? 'text-red-600' : 
          animatedValue > 0.4 ? 'text-yellow-600' : 
          'text-green-600'
        }`}>
          {percentage}%
        </span>
        <span className="text-xs text-gray-500">Risk</span>
      </div>
    </div>
  );
}