/**
 * AI Clinical Triage API Client
 * Handles communication with the backend triage service
 */

import { toast } from 'react-hot-toast';
import { TriageRequest, TriageResponse } from './types';
import { API_CONFIG } from './constants';

class TriageAPI {
  private baseURL: string;
  private timeout: number;

  constructor() {
    this.baseURL = API_CONFIG.baseURL;
    this.timeout = API_CONFIG.timeout;
  }

  /**
   * Submit triage request to backend
   */
  async submitTriage(request: TriageRequest): Promise<TriageResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseURL}${API_CONFIG.endpoints.triage}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(request),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Unknown API error');
      }

      return result.data;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timeout - please try again');
      }
      
      console.error('Triage API Error:', error);
      throw new Error(`Failed to analyze symptoms: ${error.message}`);
    }
  }

  /**
   * Check if backend is healthy
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}${API_CONFIG.endpoints.health}`, {
        method: 'GET',
        timeout: 5000
      });
      
      return response.ok;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  /**
   * Get patient queue
   */
  async getPatientQueue(): Promise<any> {
    try {
      const response = await fetch(`${this.baseURL}${API_CONFIG.endpoints.queue}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Queue fetch error:', error);
      throw error;
    }
  }

  /**
   * Get system metrics
   */
  async getMetrics(): Promise<any> {
    try {
      const response = await fetch(`${this.baseURL}${API_CONFIG.endpoints.metrics}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Metrics fetch error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const triageAPI = new TriageAPI();