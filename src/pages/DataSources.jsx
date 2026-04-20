import { useEffect, useState } from 'react';
import { Database, CheckCircle, XCircle, Clock, Info } from 'lucide-react';

export default function DataSources() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSources();
  }, []);

  async function loadSources() {
    try {
      setLoading(true);
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${baseUrl}/api/sources`);
      if (response.ok) {
        const data = await response.json();
        setSources(data);
      } else {
        console.error('Failed to fetch sources');
      }
    } catch (error) {
      console.error('Error loading sources:', error);
    } finally {
      setLoading(false);
    }
  }

  const getTypeColor = (type) => {
    const colors = {
      threat_intelligence: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
      sigma_rule: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
      behavioral_analysis: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
      reputation_database: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
      malware_repository: 'bg-green-500/10 border-green-500/20 text-green-400',
      ai_analysis: 'bg-pink-500/10 border-pink-500/20 text-pink-400',
    };
    return colors[type] || 'bg-slate-500/10 border-slate-500/20 text-slate-400';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  const activeCount = sources.filter((s) => s.active).length;
  // Evidence records are distributed across scans; for now we'll focus on source status
  const totalEvidence = sources.length; // Placeholder or remove card

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Data Sources & Evidence</h1>
        <p className="text-slate-400 mt-1">Transparency into threat intelligence sources and detection mechanisms</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Active Sources</p>
              <p className="text-4xl font-bold text-cyan-400 mt-2">{activeCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-cyan-500/10">
              <CheckCircle className="w-6 h-6 text-cyan-400" />
            </div>
          </div>
        </div>

        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Sources</p>
              <p className="text-4xl font-bold text-purple-400 mt-2">{sources.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-purple-500/10">
              <Database className="w-6 h-6 text-purple-400" />
            </div>
          </div>
        </div>

        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Evidence Records</p>
              <p className="text-4xl font-bold text-orange-400 mt-2">{totalEvidence}</p>
            </div>
            <div className="p-3 rounded-lg bg-orange-500/10">
              <Clock className="w-6 h-6 text-orange-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Database className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">Intelligence Sources</h2>
        </div>

        {sources.length === 0 ? (
          <div className="text-center py-12">
            <Database className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500">No data sources configured</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sources.map((source) => (
              <div
                key={source.id}
                className="bg-slate-950 border border-slate-800 rounded-lg p-5 hover:border-cyan-500/30 transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h3 className="text-white font-semibold">{source.name}</h3>
                      {source.active ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-slate-600" />
                      )}
                    </div>
                    <span
                      className={`inline-block px-2 py-1 rounded text-xs font-medium border ${getTypeColor(
                        source.type
                      )}`}
                    >
                      {source.type.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                </div>

                <p className="text-slate-400 text-sm mt-3 leading-relaxed border-t border-slate-800/50 pt-3">
                  {source.description}
                </p>

                <div className="flex items-center justify-between text-xs mt-4 pt-3 border-t border-slate-800/50">
                  <span className="text-slate-500">Status</span>
                  <span
                    className={`font-semibold uppercase tracking-wider ${source.active ? 'text-green-400' : 'text-slate-600'
                      }`}
                  >
                    {source.active ? 'Operational' : 'Disconnected'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4">Source Types Breakdown</h3>
        <div className="space-y-3">
          {Array.from(new Set(sources.map((s) => s.type))).map((type) => {
            const typeCount = sources.filter((s) => s.type === type).length;
            const percentage = (typeCount / sources.length) * 100;
            return (
              <div key={type}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium border px-2 py-1 rounded ${getTypeColor(type)}`}>
                    {type.replace(/_/g, ' ').toUpperCase()}
                  </span>
                  <span className="text-slate-400 text-sm">{typeCount} sources</span>
                </div>
                <div className="h-2 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4">Why Transparency Matters</h3>
        <div className="space-y-3 text-slate-300">
          <p className="flex items-start space-x-2">
            <CheckCircle className="w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-white">Explainability:</strong> Understanding which sources contributed to threat classification helps security teams validate and trust detections.
            </span>
          </p>
          <p className="flex items-start space-x-2">
            <CheckCircle className="w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-white">Reproducibility:</strong> Clear evidence trails enable incident responders to recreate and verify threat assessments.
            </span>
          </p>
          <p className="flex items-start space-x-2">
            <CheckCircle className="w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-white">Accountability:</strong> Tracking data sources ensures quality control and helps identify gaps in intelligence coverage.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
