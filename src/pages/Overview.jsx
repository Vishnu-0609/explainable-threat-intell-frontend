import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, AlertTriangle, Shield, Activity, Clock, Zap, Cpu, Search } from 'lucide-react';

const scrollbarStyles = `
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: rgba(71, 85, 105, 0.4);
    border-radius: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: rgba(34, 211, 238, 0.4);
  }
`;

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Overview() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalScans: 0,
    riskDistribution: { critical: 0, high: 0, medium: 0, low: 0 },
    topPatterns: {},
    recentScans: []
  });
  const [threatFeeds, setThreatFeeds] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchFeeds();
    const interval = setInterval(() => {
      fetchStats();
      fetchFeeds();
    }, 15000); // Update every 15s
    return () => clearInterval(interval);
  }, []);

  async function fetchStats() {
    try {
      const response = await fetch(`${API}/api/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  }

  async function fetchFeeds() {
    try {
      const response = await fetch(`${API}/api/feeds`);
      if (response.ok) {
        const data = await response.json();
        setThreatFeeds(data);
      }
    } catch (error) {
      console.error('Error fetching threat feeds:', error);
    }
  }

  const riskMetrics = [
    { label: 'Critical', count: stats.riskDistribution.critical, color: 'text-red-500', bgColor: 'bg-red-500/10' },
    { label: 'High', count: stats.riskDistribution.high, color: 'text-orange-500', bgColor: 'bg-orange-500/10' },
    { label: 'Medium', count: stats.riskDistribution.medium, color: 'text-yellow-500', bgColor: 'bg-yellow-500/10' },
    { label: 'Low', count: stats.riskDistribution.low, color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
  ];

  if (loading && stats.totalScans === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Zap className="w-6 h-6 text-cyan-400 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <style>{scrollbarStyles}</style>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight">Threat Command Center</h1>
          <p className="text-slate-400 mt-2 text-lg">Explainable Threat Intelligence & Real-time SOC Surveillance</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl flex items-center space-x-3">
            <div className="flex -space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
              <div className="w-2 h-2 bg-green-500 rounded-full relative"></div>
            </div>
            <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Live Feed Active</span>
          </div>
          <div className="px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-400 text-xs font-mono">
            SYNC: {lastUpdate.toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Target className="w-24 h-24" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.2em] mb-1">Total Scans</p>
          <p className="text-4xl font-bold text-white leading-none">{stats.totalScans}</p>
          <div className="mt-4 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-cyan-500 w-full opacity-50"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity text-red-500">
            <AlertTriangle className="w-24 h-24" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.2em] mb-1">Critical Hits</p>
          <p className="text-4xl font-bold text-red-500 leading-none">{stats.riskDistribution.critical}</p>
          <div className="mt-4 flex space-x-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full ${i < stats.riskDistribution.critical ? 'bg-red-500' : 'bg-slate-800'}`}></div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity text-cyan-500">
            <Cpu className="w-24 h-24" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.2em] mb-1">AI Engine Health</p>
          <p className="text-4xl font-bold text-cyan-400 leading-none">98.2%</p>
          <p className="text-[10px] text-slate-500 mt-2 font-mono">MISTRAL_STABLE // LLAMA_READY</p>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Shield className="w-24 h-24" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.2em] mb-1">Safe Verdicts</p>
          <p className="text-4xl font-bold text-green-500 leading-none">{stats.riskDistribution.low}</p>
          <p className="text-[10px] text-slate-500 mt-2 font-mono">REPUTATION_STABLE</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent AI Activity Feed */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center space-x-3">
              <span className="p-2 bg-cyan-500/10 rounded-lg"><Zap size={20} className="text-cyan-400" /></span>
              <span>Recent Feed</span>
            </h2>
          </div>

          <div className="h-[750px] overflow-y-auto pr-4 custom-scrollbar">
            <div className="space-y-4">
              {threatFeeds.length > 0 ? (
                threatFeeds.map((feed, idx) => (
                  <div
                    key={idx}
                    onClick={() => navigate('/analyze', { state: { ioc: feed.ioc } })}
                    className="bg-slate-900/40 border border-slate-800 hover:border-cyan-500/40 hover:bg-slate-900 transition-all rounded-2xl p-5 group flex items-start space-x-4 cursor-pointer active:scale-[0.98]"
                  >
                    <div className={`mt-1 p-2 rounded-lg ${feed.risk === 'critical' || feed.risk === 'high' ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                      <Activity size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-white font-mono text-sm truncate font-bold">{feed.ioc}</p>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {feed.source} • {new Date(feed.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 mb-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${feed.risk === 'critical' ? 'bg-red-500/20 text-red-500' : 'bg-slate-800 text-slate-400'}`}>
                          {feed.risk}
                        </span>
                        <span className="text-[11px] text-cyan-500 font-bold uppercase tracking-tighter italic">
                           // {feed.pattern}
                        </span>
                        <span className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-[9px] text-slate-500 font-mono">
                          {feed.type.split('_')[0].toUpperCase()}
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">
                        {feed.summary}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="bg-slate-900/40 border border-slate-800 border-dashed rounded-2xl p-12 text-center">
                  <p className="text-slate-500 font-medium">Connecting to threat intelligence streams...</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Insights */}
        <div className="lg:col-span-4 space-y-8">
          {/* Top Attack Patterns Chart Simulation */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-white font-bold mb-6 flex items-center space-x-2">
              <Activity size={18} className="text-purple-400" />
              <span>Threat Distribution</span>
            </h3>
            <div className="space-y-6">
              {Object.entries(stats.topPatterns).length > 0 ? (
                Object.entries(stats.topPatterns).map(([name, count]) => (
                  <div key={name} className="space-y-2">
                    <div className="flex justify-between items-end">
                      <span className="text-slate-400 text-xs font-bold uppercase truncate pr-4">{name}</span>
                      <span className="text-white font-mono text-xs">{count}</span>
                    </div>
                    <div className="h-1.5 bg-slate-850 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-purple-500"
                        style={{ width: `${(count / stats.totalScans) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-600 text-xs italic text-center py-4">Insufficient data for trending patterns.</p>
              )}
            </div>
          </div>

          {/* Risk Breakdown */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-white font-bold mb-6">Risk Composition</h3>
            <div className="grid grid-cols-2 gap-4">
              {riskMetrics.map(m => (
                <div key={m.label} className={`${m.bgColor} rounded-xl p-4 border border-white/5`}>
                  <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest leading-none mb-2">{m.label}</p>
                  <p className={`text-2xl font-bold ${m.color}`}>{m.count}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
