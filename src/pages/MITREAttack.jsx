import { useEffect, useState } from 'react';
import { Grid3x3, TrendingUp, Download, Layers } from 'lucide-react';

const TACTICS = [
  'Reconnaissance',
  'Resource Development',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
];

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function MITREAttack() {
  const [techniques, setTechniques] = useState([]);
  const [tactics, setTactics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTactic, setSelectedTactic] = useState(null);
  const [exportingHeatmap, setExportingHeatmap] = useState(false);

  const exportNavigatorLayer = async () => {
    setExportingHeatmap(true);
    try {
      const res = await fetch(`${API}/api/mitre/heatmap`);
      if (!res.ok) throw new Error('Failed to fetch heatmap');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data.layer, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attack-layer-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed:', e);
    } finally {
      setExportingHeatmap(false);
    }
  };

  useEffect(() => {
    loadTechniques();
  }, []);

  async function loadTechniques() {
    try {
      setLoading(true);
      const [techResponse, tacticResponse] = await Promise.all([
        fetch(`${API}/api/mitre`),
        fetch(`${API}/api/mitre/tactics`)
      ]);

      if (techResponse.ok) {
        const dbTechniques = await techResponse.json();
        if (dbTechniques && dbTechniques.length > 0) {
          setTechniques(dbTechniques.sort((a, b) => b.detection_count - a.detection_count));
        }
      }

      if (tacticResponse.ok) {
        const dbTactics = await tacticResponse.json();
        if (dbTactics && dbTactics.length > 0) {
          setTactics(dbTactics);
        } else {
          // Fallback to extraction from techniques if tactics endpoint is empty
          const extractedTactics = Array.from(new Set(techniques.map(t => t.tactic))).filter(Boolean);
          setTactics(extractedTactics.map(t => ({ name: t, detection_count: 0 })));
        }
      } else {
        // Fallback to hardcoded TACTICS for UI structure if API fails
        setTactics(TACTICS.map(t => ({ name: t, detection_count: 0 })));
      }

    } catch (error) {
      console.error('Error loading data:', error);
      // setTechniques([...sampleData.techniques].sort((a, b) => b.detection_count - a.detection_count));
      // setTactics(TACTICS.map(t => ({ name: t, detection_count: 0 })));
    } finally {
      setLoading(false);
    }
  }

  const getTechniquesByTactic = (tacticName) => {
    return techniques.filter((t) =>
      t.tactic?.toLowerCase().includes(tacticName.toLowerCase().trim())
    );
  };

  const getHeatColor = (count) => {
    if (count === 0) return 'bg-slate-800 border-slate-700 text-slate-600';
    if (count < 5) return 'bg-blue-500/20 border-blue-500/40 text-blue-300';
    if (count < 10) return 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300';
    if (count < 20) return 'bg-yellow-500/20 border-yellow-500/40 text-yellow-300';
    if (count < 30) return 'bg-orange-500/20 border-orange-500/40 text-orange-300';
    return 'bg-red-500/20 border-red-500/40 text-red-300';
  };

  const filteredTechniques = selectedTactic
    ? techniques.filter((t) => t.tactic?.toLowerCase().includes(selectedTactic.toLowerCase().trim()))
    : techniques;

  const maxCount = Math.max(...techniques.map((t) => t.detection_count), 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">MITRE ATT&CK Visualization</h1>
          <p className="text-slate-400 mt-1">Tactical coverage and technique detection heatmap</p>
        </div>
        <div className="flex gap-2">
          <a
            href="https://mitre-attack.github.io/attack-navigator/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-2 px-4 py-2 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 text-sm transition-all"
          >
            <Layers className="w-4 h-4" />
            <span>Open Navigator</span>
          </a>
          <button
            onClick={exportNavigatorLayer}
            disabled={exportingHeatmap || techniques.length === 0}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>{exportingHeatmap ? 'Exporting...' : 'Export ATT\u0026CK Layer'}</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Grid3x3 className="w-5 h-5 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">Tactics Matrix</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {tactics.map((tactic) => {
            const tacticName = typeof tactic === 'string' ? tactic : tactic.name;
            const tacticTechniques = getTechniquesByTactic(tacticName);
            const totalDetections = tactic.detection_count || tacticTechniques.reduce((sum, t) => sum + t.detection_count, 0);
            return (
              <button
                key={tacticName}
                onClick={() => setSelectedTactic(selectedTactic === tacticName ? null : tacticName)}
                className={`p-4 rounded-lg border transition-all hover:scale-105 ${selectedTactic === tacticName
                  ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                  : getHeatColor(totalDetections)
                  }`}
              >
                <div className="text-2xl font-bold mb-1">{totalDetections}</div>
                <div className="text-xs font-medium break-words">{tacticName}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>Click a tactic to filter techniques</span>
          <div className="flex items-center space-x-2">
            <span>Heat:</span>
            <div className="w-3 h-3 rounded bg-slate-800"></div>
            <span>0</span>
            <div className="w-3 h-3 rounded bg-blue-500/20"></div>
            <span>Low</span>
            <div className="w-3 h-3 rounded bg-yellow-500/20"></div>
            <span>Med</span>
            <div className="w-3 h-3 rounded bg-red-500/20"></div>
            <span>High</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">
              {selectedTactic ? `${selectedTactic} Techniques` : 'All Techniques'}
            </h2>
          </div>
          {selectedTactic && (
            <button
              onClick={() => setSelectedTactic(null)}
              className="text-sm text-cyan-400 hover:text-cyan-300"
            >
              Clear filter
            </button>
          )}
        </div>

        {filteredTechniques.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500">No techniques detected yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTechniques.map((technique) => (
              <div
                key={technique.id}
                className="bg-slate-950 border border-slate-800 rounded-lg p-4 hover:border-cyan-500/30 transition-all"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <span className="text-cyan-400 font-mono font-semibold">{technique.id}</span>
                      <span className="px-2 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded text-xs">
                        {technique.tactic}
                      </span>
                    </div>
                    <h3 className="text-white font-medium mt-2">{technique.name}</h3>
                  </div>
                  <div className="flex flex-col items-end ml-4">
                    <div className="text-2xl font-bold text-cyan-400">
                      {technique.detection_count}
                    </div>
                    <div className="text-xs text-slate-500">detections</div>
                  </div>
                </div>
                <p className="text-slate-400 text-sm mt-2">{technique.description}</p>
                <div className="mt-3">
                  <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                      style={{
                        width: `${(technique.detection_count / maxCount) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4">Detection Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
            <div className="text-3xl font-bold text-cyan-400">{techniques.length}</div>
            <div className="text-sm text-slate-400 mt-1">Unique Techniques</div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
            <div className="text-3xl font-bold text-cyan-400">
              {techniques.reduce((sum, t) => sum + t.detection_count, 0)}
            </div>
            <div className="text-sm text-slate-400 mt-1">Total Detections</div>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
            <div className="text-3xl font-bold text-cyan-400">
              {new Set(techniques.map((t) => t.tactic)).size}
            </div>
            <div className="text-sm text-slate-400 mt-1">Tactics Covered</div>
          </div>
        </div>
      </div>
    </div>
  );
}
