import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ExternalLink, RefreshCw, Volume2, VolumeX, ShieldAlert, Check } from 'lucide-react';
import sampleData from '../data/sample-data.json';

const ALERT_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [blockedIocs, setBlockedIocs] = useState(new Set());
  const [lastAlertId, setLastAlertId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadAlerts();
    fetchRules();
    const interval = setInterval(loadAlerts, 10000); // More frequent for "real-time"
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (soundEnabled && alerts.length > 0) {
      const mostRecent = alerts[0];
      if (lastAlertId && mostRecent.id !== lastAlertId) {
        if (mostRecent.risk_level === 'critical' || mostRecent.risk_level === 'high') {
          const audio = new Audio(ALERT_SOUND_URL);
          audio.play().catch(e => console.log('Audio play blocked by browser'));
        }
      }
      setLastAlertId(mostRecent.id);
    }
  }, [alerts, soundEnabled]);

  async function fetchRules() {
    try {
      const response = await fetch(`${API}/api/rules`);
      if (response.ok) {
        const rules = await response.json();
        setBlockedIocs(new Set(rules.map(r => r.ioc)));
      }
    } catch (error) {
      console.error('Error fetching rules:', error);
    }
  }

  async function handleBlock(e, alert) {
    e.stopPropagation();
    try {
      const response = await fetch(`${API}/api/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ioc: alert.ioc_value,
          type: 'auto-blocked',
          action: 'block',
          reason: `Instant mitigation from Alerts page: ${alert.behavior}`
        })
      });

      if (response.ok) {
        setBlockedIocs(prev => new Set([...prev, alert.ioc_value]));
      }
    } catch (error) {
      console.error('Error blocking IOC:', error);
    }
  }

  async function loadAlerts() {
    try {
      setLoading(true);
      const response = await fetch(`${API}/api/alerts`);
      if (response.ok) {
        const data = await response.json();
        setAlerts(data);
      } else {
        // Fallback to sample data for local testing if API fails
        const formattedAlerts = sampleData.alerts
          .map((alert) => {
            const ioc = sampleData.iocs.find((i) => i.id === alert.ioc_id);
            return {
              id: alert.id,
              ioc_id: alert.ioc_id,
              behavior: alert.behavior,
              risk_level: alert.risk_level,
              detected_at: alert.detected_at,
              ioc_value: ioc?.value || 'Unknown',
            };
          });
        setAlerts(formattedAlerts);
      }
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  }

  const getRiskColor = (risk) => {
    const colors = {
      critical: 'bg-red-500/10 border-red-500/30 text-red-400',
      high: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
      medium: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
      low: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    };
    return colors[risk] || colors.low;
  };

  const getRiskBadgeColor = (risk) => {
    const colors = {
      critical: 'bg-red-500/20 text-red-300 border-red-500/30',
      high: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
      medium: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
      low: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    };
    return colors[risk] || colors.low;
  };

  const getTimeAgo = (timestamp) => {
    const seconds = Math.floor((new Date().getTime() - new Date(timestamp).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Real-time Alerts</h1>
          <p className="text-slate-400 mt-1">Live threat detection and behavioral analysis</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border transition-all flex items-center space-x-2 ${soundEnabled
              ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400'
              : 'bg-slate-900 border-slate-700 text-slate-500'
              }`}
            title={soundEnabled ? "Disable Alert Sound" : "Enable Alert Sound"}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            onClick={loadAlerts}
            className="px-4 py-2 bg-slate-900 border border-slate-700 hover:border-cyan-500 text-white rounded-lg transition-all flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Bell className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">
              Active Alerts ({alerts.length})
            </h2>
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse ml-2"></div>
          </div>
        </div>

        {alerts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Bell className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500">No alerts detected</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-950">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                    IOC
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Behavior
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Risk
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {alerts.map((alert) => (
                  <tr
                    key={alert.id}
                    className={`hover:bg-slate-800/50 transition-all cursor-pointer ${getRiskColor(alert.risk_level)}`}
                    onClick={() => navigate('/analyze', { state: { ioc: alert.ioc_value } })}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-slate-300">{getTimeAgo(alert.detected_at)}</div>
                      <div className="text-xs text-slate-500">
                        {new Date(alert.detected_at).toLocaleTimeString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-mono text-white">{alert.ioc_value}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-300">{alert.behavior}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium border ${getRiskBadgeColor(
                          alert.risk_level
                        )}`}
                      >
                        {alert.risk_level.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/analyze', { state: { ioc: alert.ioc_value } });
                          }}
                          className="text-cyan-400 hover:text-cyan-300 transition-colors flex items-center space-x-1"
                        >
                          <span className="text-sm">Analyze</span>
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleBlock(e, alert)}
                          disabled={blockedIocs.has(alert.ioc_value)}
                          className={`flex items-center space-x-1 px-2 py-1 rounded transition-all ${blockedIocs.has(alert.ioc_value)
                            ? 'text-green-400 cursor-default'
                            : 'text-red-400 hover:bg-red-500/10'
                            }`}
                        >
                          {blockedIocs.has(alert.ioc_value) ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span className="text-xs font-semibold">Blocked</span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-4 h-4" />
                              <span className="text-xs font-semibold">Block</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-3">Alert Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['critical', 'high', 'medium', 'low'].map((level) => {
            const count = alerts.filter((a) => a.risk_level === level).length;
            return (
              <div key={level} className={`p-4 rounded-lg border ${getRiskColor(level)}`}>
                <p className="text-2xl font-bold">{count}</p>
                <p className="text-sm capitalize mt-1">{level}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
