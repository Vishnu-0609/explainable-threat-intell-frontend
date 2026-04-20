import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, AlertTriangle, Info, ChevronDown, ChevronRight, CheckCircle, XCircle } from 'lucide-react';
import RuleDisplay from '../components/RuleDisplay';
import sampleData from '../data/sample-data.json';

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

export default function IOCAnalysis() {
  const [iocInput, setIocInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('detection');
  const [expandedImports, setExpandedImports] = useState({});
  const location = useLocation();

  useEffect(() => {
    if (location.state?.ioc) {
      setIocInput(location.state.ioc);
      // We can't call analyzeIOC directly here because iocInput state update is async
      // but we can trigger it in a separate effect or just use the data directly
    }
  }, [location.state]);

  // Separate effect to trigger analysis when iocInput is set from state
  useEffect(() => {
    if (location.state?.ioc && iocInput === location.state.ioc) {
      analyzeIOC();
    }
  }, [iocInput]);

  const toggleImport = (dll) => {
    setExpandedImports(prev => ({
      ...prev,
      [dll]: !prev[dll]
    }));
  };

  async function analyzeIOC() {
    if (!iocInput.trim()) return;

    setLoading(true);
    setError(null);
    setData(null);
    setActiveTab('detection');

    try {
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${baseUrl}/api/analyze?ioc=${encodeURIComponent(iocInput.trim())}`);

      if (!response.ok) {
        throw new Error('Failed to fetch data from analysis server');
      }

      const result = await response.json();

      // Normalize response if needed or use directly if backend matches schema
      // Backend returns { ioc, behaviors, techniques, countermeasures, evidence }

      setData({
        ...result
      });

    } catch (err) {
      console.error('Error analyzing IOC:', err);
      setError('Failed to analyze IOC. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  }

  const getRiskColor = (risk) => {
    const colors = {
      critical: 'from-red-600 to-red-700',
      high: 'from-orange-600 to-orange-700',
      medium: 'from-yellow-600 to-yellow-700',
      low: 'from-blue-600 to-blue-700',
      unknown: 'from-slate-600 to-slate-700'
    };
    return colors[risk] || colors.low;
  };

  const getDetectionCount = () => {
    if (!data) return { detected: 0, total: 0 };
    // Try to find VT evidence for accurate counts
    const vtEvidence = data.evidence.find(e => e.source_name === 'VirusTotal');
    if (vtEvidence && vtEvidence.evidence_data) {
      return { detected: vtEvidence.evidence_data.detections, total: vtEvidence.evidence_data.total };
    }
    // Fallback based on risk/confidence if no direct counts
    return { detected: Math.ceil((data.ioc.confidence / 100) * 80), total: 80 };
  };

  return (
    <div className="space-y-6">
      <style>{scrollbarStyles}</style>
      <div>
        <h1 className="text-3xl font-bold text-white">IOC Analysis</h1>
        <p className="text-slate-400 mt-1">Analyze indicators of compromise with real-time Threat Intelligence</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex space-x-3">
          <div className="flex-1">
            <input
              type="text"
              value={iocInput}
              onChange={(e) => setIocInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && analyzeIOC()}
              placeholder="Enter IP, domain, hash, or URL to analyze..."
              className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
          </div>
          <button
            onClick={analyzeIOC}
            disabled={loading || !iocInput.trim()}
            className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-all flex items-center space-x-2"
          >
            <Search className="w-5 h-5" />
            <span>{loading ? 'Analyzing...' : 'Analyze'}</span>
          </button>
        </div>
        <p className="text-slate-500 text-sm mt-3">
          Try example: <button onClick={() => setIocInput('1.1.1.1')} className="text-cyan-400 hover:underline">1.1.1.1</button>
        </p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 px-6 py-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="flex items-center space-x-6">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    {/* Background Circle */}
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="12"
                        fill="transparent"
                        className="text-slate-900"
                      />
                      {/* Progress Circle */}
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="currentColor"
                        strokeWidth="12"
                        fill="transparent"
                        strokeDasharray={2 * Math.PI * 56}
                        strokeDashoffset={2 * Math.PI * 56 * (1 - (getDetectionCount().detected / Math.max(getDetectionCount().total, 1)))}
                        strokeLinecap="round"
                        className={`${data.ioc.risk_level === 'critical' || data.ioc.risk_level === 'high' ? 'text-red-500' :
                          data.ioc.risk_level === 'medium' ? 'text-orange-500' : 'text-green-500'} transition-all duration-1000 ease-out`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className={`text-4xl font-bold ${data.ioc.risk_level === 'critical' || data.ioc.risk_level === 'high' ? 'text-red-500' :
                        data.ioc.risk_level === 'medium' ? 'text-orange-500' : 'text-white'}`}>
                        {getDetectionCount().detected}
                      </span>
                      <span className="text-sm text-slate-400">/ {getDetectionCount().total}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm uppercase tracking-wide">Risk Level</p>
                    <p className="text-3xl font-bold text-white capitalize mt-1">{data.ioc.risk_level}</p>
                    <p className="text-slate-400 text-sm mt-2">Confidence: {data.ioc.confidence}%</p>
                  </div>
                </div>

                <div>
                  <p className="text-slate-400 text-sm uppercase tracking-wide mb-3">Indicator</p>
                  <p className="text-white font-mono text-base break-all">{data.ioc.value}</p>
                  <div className="flex items-center space-x-2 mt-3">
                    <span className="px-2 py-1 bg-slate-800 text-slate-300 rounded text-xs uppercase font-medium">{data.ioc.type}</span>
                    <span className={`px-2 py-1 rounded text-xs uppercase font-medium ${data.ioc.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'
                      }`}>{data.ioc.status}</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="space-y-2">
                    <div>
                      <p className="text-slate-400 text-xs">First Seen</p>
                      <p className="text-white text-sm">{new Date(data.ioc.first_seen).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Last Seen</p>
                      <p className="text-white text-sm">{new Date(data.ioc.last_seen).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-b border-slate-800">
              <div className="flex overflow-x-auto">
                {(['detection', 'details', 'relations', 'behavior', 'community']).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-6 py-3 uppercase text-sm font-semibold transition-all border-b-2 ${activeTab === tab
                      ? 'text-cyan-400 border-cyan-400'
                      : 'text-slate-400 border-transparent hover:text-slate-300'
                      }`}
                  >
                    {tab}
                    {tab === 'community' && data.evidence.length > 0 && (
                      <span className="ml-2 inline-block text-cyan-400">{data.evidence.length}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-6 py-6">
              {activeTab === 'detection' && (
                <div className="space-y-6">
                  {/* Explainable Threat Intelligence Engine Dashboard */}
                  <div className="relative overflow-hidden bg-slate-900/60 border border-cyan-500/30 rounded-2xl p-8 group shadow-2xl">
                    {/* Animated Background Decor */}
                    <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-cyan-500/5 rounded-full blur-[100px] group-hover:bg-cyan-500/10 transition-all duration-1000"></div>
                    <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 bg-purple-500/5 rounded-full blur-[80px] group-hover:bg-purple-500/10 transition-all duration-1000"></div>

                    <div className="relative z-10">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                        <div className="flex items-center space-x-4">
                          <div className="bg-cyan-500/10 p-4 rounded-xl border border-cyan-500/20 shadow-inner">
                            <span className="text-3xl">🧠</span>
                          </div>
                          <div>
                            <h2 className="text-white text-xl font-bold tracking-tight">Explainable Threat Intelligence</h2>
                            <div className="flex items-center mt-1 space-x-3">
                              <span className="text-cyan-400 text-xs font-bold uppercase tracking-widest leading-none">AI Insight Generation</span>
                              {/* <span className="px-2 py-0.5 bg-cyan-500/10 text-cyan-400 text-[10px] font-bold rounded border border-cyan-500/20 uppercase">
                                {data.ioc.ai_source || 'Heuristic Engine'}
                              </span> */}
                            </div>
                          </div>
                        </div>
                        {data.ioc.attack_pattern && (
                          <div className="bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-lg">
                            <p className="text-red-400 text-[10px] uppercase font-bold tracking-wider mb-0.5">Identified Pattern</p>
                            <p className="text-white font-mono text-sm font-semibold">{data.ioc.attack_pattern}</p>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        {/* Executive Summary & Reasoning */}
                        <div className="lg:col-span-12 space-y-6">
                          {/* <div>
                            <h4 className="text-slate-400 text-[11px] uppercase font-black tracking-[0.2em] mb-3 flex items-center">
                              <span className="w-1 h-3 bg-cyan-500 mr-2 rounded-full"></span>
                              Executive Threat Briefing
                            </h4>
                            <p className="text-white text-xl font-medium leading-relaxed italic border-l-2 border-slate-800 pl-6 py-2">
                              "{data.ioc.explainability}"
                            </p>
                          </div> */}

                          {data.ioc.reasoning && (
                            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5">
                              <h4 className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Detection Reasoning</h4>
                              <p className="text-slate-300 text-sm leading-relaxed">{data.ioc.reasoning}</p>
                            </div>
                          )}
                        </div>

                        {/* Defensive Countermeasures */}
                        <div className="lg:col-span-12">
                          <h4 className="text-slate-400 text-[11px] uppercase font-black tracking-[0.2em] mb-4 flex items-center">
                            <span className="w-1 h-3 bg-green-500 mr-2 rounded-full"></span>
                            Recommended Countermeasures
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {data.countermeasures.map((ca, idx) => (
                              <div key={idx} className="bg-slate-950/80 border border-green-500/10 hover:border-green-500/30 transition-all rounded-xl p-4 flex items-start space-x-3 group/item">
                                <div className="p-1.5 bg-green-500/10 rounded-lg text-green-400 group-hover/item:bg-green-500/20 transition-colors">
                                  <CheckCircle size={16} />
                                </div>
                                <div>
                                  <p className="text-white text-sm font-bold mb-1">{ca.name}</p>
                                  <p className="text-slate-400 text-xs leading-normal">{ca.detail}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Automated Detection Rules (Differentiator) */}
                  <RuleDisplay rules={data.detection_rules} />

                  {/* CVE Vulnerabilities (Verified Sources Only) */}
                  {data.cves && data.cves.length > 0 && (
                    <div className="relative overflow-hidden bg-slate-900/60 border border-amber-500/20 rounded-2xl p-6">
                      <div className="absolute top-0 right-0 -mr-8 -mt-8 w-40 h-40 bg-amber-500/5 rounded-full blur-[80px]"></div>
                      <div className="relative z-10">
                        <div className="flex items-center space-x-3 mb-5">
                          <div className="bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                            <span className="text-xl">🛡️</span>
                          </div>
                          <div>
                            <h3 className="text-white font-bold text-lg">Associated Vulnerabilities</h3>
                            <p className="text-amber-400/70 text-xs uppercase tracking-widest font-bold mt-0.5">
                              {data.cves.length} CVE{data.cves.length > 1 ? 's' : ''} · NVD Validated · Extracted from Verified Sources Only
                            </p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {data.cves.map((cve, idx) => {
                            const severityColors = {
                              CRITICAL: { bg: 'bg-red-500/15', border: 'border-red-500/30', text: 'text-red-400', badge: 'bg-red-500/20 text-red-300 border-red-500/30' },
                              HIGH:     { bg: 'bg-orange-500/15', border: 'border-orange-500/30', text: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
                              MEDIUM:   { bg: 'bg-yellow-500/15', border: 'border-yellow-500/30', text: 'text-yellow-400', badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
                              LOW:      { bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30' }
                            };
                            const sc = severityColors[cve.severity] || severityColors.MEDIUM;

                            return (
                              <div key={idx} className={`${sc.bg} border ${sc.border} rounded-xl p-5 transition-all hover:scale-[1.005]`}>
                                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-3">
                                  <div className="flex items-center space-x-3">
                                    <a
                                      href={`https://nvd.nist.gov/vuln/detail/${cve.id}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`font-mono font-bold text-base ${sc.text} hover:underline`}
                                    >
                                      {cve.id}
                                    </a>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border ${sc.badge}`}>
                                      {cve.severity}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-3">
                                    {cve.cvssScore && (
                                      <div className="flex items-center space-x-2">
                                        <span className="text-slate-500 text-xs">CVSS</span>
                                        <span className={`font-mono font-bold text-lg ${sc.text}`}>
                                          {cve.cvssScore}
                                        </span>
                                        <span className="text-slate-600 text-xs">/10</span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <p className="text-slate-300 text-sm leading-relaxed mb-3 line-clamp-3">
                                  {cve.description}
                                </p>

                                <div className="flex flex-wrap gap-4 text-xs mb-3">
                                  {cve.exploitabilityScore && (
                                    <div>
                                      <span className="text-slate-500">Exploitability: </span>
                                      <span className="text-white font-mono font-semibold">{cve.exploitabilityScore}</span>
                                    </div>
                                  )}
                                  {cve.impactScore && (
                                    <div>
                                      <span className="text-slate-500">Impact: </span>
                                      <span className="text-white font-mono font-semibold">{cve.impactScore}</span>
                                    </div>
                                  )}
                                  {cve.published && (
                                    <div>
                                      <span className="text-slate-500">Published: </span>
                                      <span className="text-slate-300">{new Date(cve.published).toLocaleDateString()}</span>
                                    </div>
                                  )}
                                </div>

                                {cve.weaknesses && cve.weaknesses.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 mb-3">
                                    {cve.weaknesses.map((w, wi) => (
                                      <span key={wi} className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                                        {w}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                  <div className="flex items-center space-x-1 text-[10px] text-slate-500">
                                    <span className="font-bold uppercase tracking-wider">Found in:</span>
                                    {cve.sources?.map((s, si) => (
                                      <span key={si} className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                                        {s.length > 35 ? s.substring(0, 32) + '...' : s}
                                      </span>
                                    ))}
                                  </div>
                                  <a
                                    href={`https://nvd.nist.gov/vuln/detail/${cve.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                                  >
                                    <span>View on NVD</span>
                                    <ChevronRight className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-white font-semibold">Full Engine Analysis ({data.vendor_analysis?.length || 0})</h3>
                      {/* Search/Filter could go here */}
                    </div>
                    <div className="bg-slate-950 rounded-lg overflow-hidden max-h-[500px] overflow-y-auto custom-scrollbar">
                      <table className="w-full">
                        <thead className="bg-slate-900 sticky top-0 z-10">
                          <tr>
                            <th className="px-4 py-3 text-left text-slate-400 font-medium text-sm">Vendor</th>
                            <th className="px-4 py-3 text-right text-slate-400 font-medium text-sm">Result</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {data.vendor_analysis ? (
                            data.vendor_analysis.map((vendor, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/50 transition-colors">
                                <td className="px-4 py-3 text-slate-300">{vendor.name}</td>
                                <td className="px-4 py-3 text-right">
                                  <span className={`text-sm font-medium ${vendor.category === 'malicious' ? 'text-red-400' : 'text-slate-500'}`}>
                                    {vendor.category === 'malicious' ? (
                                      <>
                                        <AlertTriangle className="w-4 h-4 inline mr-2" />
                                        {vendor.result || 'Malicious'}
                                      </>
                                    ) : (
                                      <span className="text-slate-500">{vendor.result || 'Clean'}</span>
                                    )}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr><td colSpan="2" className="p-4 text-center text-slate-500">No detailed vendor analysis available.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'details' && (
                <div className="space-y-8">

                  {/* Universal Threat Intelligence Feeds */}
                  {(data.details?.sources?.abuseipdb || data.details?.sources?.threatfox || data.details?.sources?.otx) && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Threat Intelligence Sources</h3>
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                        {/* AbuseIPDB Card */}
                        {data.details.sources.abuseipdb && (
                          <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                              <AlertTriangle className="w-24 h-24 text-cyan-500" />
                            </div>
                            <div className="relative z-10">
                              <div className="flex items-center space-x-2 mb-4">
                                <span className="px-2 py-1 bg-cyan-500/10 text-cyan-400 text-xs font-bold uppercase rounded border border-cyan-500/20">AbuseIPDB</span>
                                {data.details.sources.abuseipdb.abuseConfidenceScore > 50 && (
                                  <span className="px-2 py-1 bg-red-500/10 text-red-400 text-xs font-bold uppercase rounded border border-red-500/20">High Risk</span>
                                )}
                              </div>

                              <div className="space-y-3">
                                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                  <span className="text-slate-400 text-sm">Confidence Score</span>
                                  <span className={`text-lg font-bold ${data.details.sources.abuseipdb.abuseConfidenceScore > 50 ? 'text-red-400' : 'text-green-400'}`}>
                                    {data.details.sources.abuseipdb.abuseConfidenceScore}%
                                  </span>
                                </div>
                                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                  <span className="text-slate-400 text-sm">Total Reports</span>
                                  <span className="text-white font-mono">{data.details.sources.abuseipdb.totalReports}</span>
                                </div>
                                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                  <span className="text-slate-400 text-sm">ISP</span>
                                  <span className="text-white font-mono text-right truncate max-w-[200px]">{data.details.sources.abuseipdb.isp}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="text-slate-400 text-sm">Country</span>
                                  <span className="text-white font-mono">{data.details.sources.abuseipdb.countryCode}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ThreatFox Card */}
                        {data.details.sources.threatfox && data.details.sources.threatfox.length > 0 && (
                          <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                              <AlertTriangle className="w-24 h-24 text-orange-500" />
                            </div>
                            <div className="relative z-10">
                              <div className="flex items-center space-x-2 mb-4">
                                <span className="px-2 py-1 bg-orange-500/10 text-orange-400 text-xs font-bold uppercase rounded border border-orange-500/20">ThreatFox</span>
                                <span className="px-2 py-1 bg-red-500/10 text-red-400 text-xs font-bold uppercase rounded border border-red-500/20">Malware</span>
                              </div>

                              <div className="space-y-4">
                                {data.details.sources.threatfox.slice(0, 1).map((hit, idx) => (
                                  <div key={idx} className="space-y-2">
                                    <div>
                                      <p className="text-slate-500 text-xs uppercase tracking-wide">Identified Malware</p>
                                      <p className="text-white font-bold text-lg">{hit.malware_printable}</p>
                                    </div>
                                    <div>
                                      <p className="text-slate-500 text-xs uppercase tracking-wide">Threat Type</p>
                                      <p className="text-slate-300 font-mono text-sm">{hit.threat_type}</p>
                                    </div>
                                    {hit.tags && (
                                      <div className="flex flex-wrap gap-2 mt-2">
                                        {hit.tags.map((tag, tIdx) => (
                                          <span key={tIdx} className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded">{tag}</span>
                                        ))}
                                      </div>
                                    )}
                                    <div className="pt-2">
                                      <a href={hit.reference_link} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-400 hover:underline flex items-center">
                                        View Report <ChevronRight className="w-3 h-3 ml-1" />
                                      </a>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* AlienVault OTX Card */}
                        {data.details.sources.otx && data.details.sources.otx.pulse_info && (
                          <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                              <Info className="w-24 h-24 text-green-500" />
                            </div>
                            <div className="relative z-10">
                              <div className="flex items-center space-x-2 mb-4">
                                <span className="px-2 py-1 bg-green-500/10 text-green-400 text-xs font-bold uppercase rounded border border-green-500/20">AlienVault OTX</span>
                                {data.details.sources.otx.pulse_info.count > 0 && (
                                  <span className="px-2 py-1 bg-slate-800 text-slate-300 text-xs font-bold uppercase rounded border border-slate-700">{data.details.sources.otx.pulse_info.count} Pulses</span>
                                )}
                              </div>

                              <div className="space-y-3">
                                {data.details.sources.otx.pulse_info.pulses?.slice(0, 3).map((pulse, pIdx) => (
                                  <div key={pIdx} className="border-b border-slate-800 last:border-0 pb-2 last:pb-0">
                                    <p className="text-white font-medium text-sm truncate" title={pulse.name}>{pulse.name}</p>
                                    <div className="flex justify-between mt-1 text-xs text-slate-500">
                                      <span>{new Date(pulse.created).toLocaleDateString()}</span>
                                      <span>{pulse.subscriber_count} subscribers</span>
                                    </div>
                                  </div>
                                ))}
                                {data.details.sources.otx.pulse_info.count === 0 && (
                                  <p className="text-slate-500 text-sm">No specific pulses found for this indicator.</p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                      </div>
                    </div>
                  )}

                  {/* Popularity Ranks (Domain) */}
                  {data.details?.popularity_ranks && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Popularity Ranks</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-900 text-slate-400 font-medium">
                            <tr>
                              <th className="px-4 py-3">Rank</th>
                              <th className="px-4 py-3">Position</th>
                              <th className="px-4 py-3">Ingestion Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {Object.entries(data.details.popularity_ranks).map(([source, info], idx) => (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="px-4 py-2 text-slate-300 capitalize">{source.replace(/_/g, ' ')}</td>
                                <td className="px-4 py-2 text-white font-mono">{info.rank}</td>
                                <td className="px-4 py-2 text-slate-500 font-mono text-xs">{info.timestamp ? new Date(info.timestamp * 1000).toISOString().replace('T', ' ').split('.')[0] + ' UTC' : 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* DNS Records (Domain) */}
                  {data.details?.last_dns_records && data.details.last_dns_records.length > 0 && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Last DNS Records</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-900 text-slate-400 font-medium">
                            <tr>
                              <th className="px-4 py-3">Record Type</th>
                              <th className="px-4 py-3">TTL</th>
                              <th className="px-4 py-3">Value</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {data.details.last_dns_records.map((rec, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="px-4 py-2 text-cyan-400 font-mono">{rec.type}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{rec.ttl}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono break-all">{rec.value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* HTTPS Certificate (Domain) */}
                  {data.details?.last_https_certificate && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Last HTTPS Certificate</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-4">
                        {/* JARM */}
                        {data.details.jarm && (
                          <div>
                            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-1">JARM Fingerprint</h4>
                            <p className="text-white font-mono text-sm break-all">{data.details.jarm}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Subject</h4>
                            <div className="space-y-1">
                              <p className="text-white text-sm"><span className="text-slate-500">CN:</span> {data.details.last_https_certificate.subject?.CN}</p>
                              <p className="text-white text-sm"><span className="text-slate-500">O:</span> {data.details.last_https_certificate.subject?.O}</p>
                            </div>
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Issuer</h4>
                            <div className="space-y-1">
                              <p className="text-white text-sm"><span className="text-slate-500">CN:</span> {data.details.last_https_certificate.issuer?.CN}</p>
                              <p className="text-white text-sm"><span className="text-slate-500">O:</span> {data.details.last_https_certificate.issuer?.O}</p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Validity</h4>
                          <div className="flex space-x-6 text-sm">
                            <div>
                              <span className="text-slate-500 block text-xs">Not Before</span>
                              <span className="text-white font-mono">{data.details.last_https_certificate.validity?.not_before}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-xs">Not After</span>
                              <span className="text-white font-mono">{data.details.last_https_certificate.validity?.not_after}</span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Serial Number</h4>
                          <p className="text-white font-mono text-sm">{data.details.last_https_certificate.serial_number}</p>
                        </div>

                        <div>
                          <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Thumbprint (SHA-256)</h4>
                          <p className="text-white font-mono text-sm break-all">{data.details.last_https_certificate.thumbprint_sha256}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Whois/RDAP (Domain) */}
                  {(data.details?.whois || data.details?.whois_date) && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Registration Data (Whois)</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                        {data.details.whois_date && (
                          <div className="mb-4 text-sm">
                            <span className="text-slate-400 uppercase tracking-wide mr-2">Last Updated:</span>
                            <span className="text-white font-mono">{new Date(data.details.whois_date * 1000).toUTCString()}</span>
                          </div>
                        )}
                        <pre className="text-xs text-slate-400 font-mono overflow-x-auto whitespace-pre-wrap max-h-[300px] overflow-y-auto custom-scrollbar">
                          {data.details.whois}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Categories */}
                  {data.details?.categories && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg flex items-center space-x-2">
                        <Info className="w-5 h-5 text-cyan-400" />
                        <span>Categories</span>
                      </h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {Object.entries(data.details.categories).map(([vendor, category], idx) => (
                            <div key={idx} className="flex justify-between border-b border-slate-800 pb-2 last:border-0 last:pb-0">
                              <span className="text-slate-400 text-sm font-medium">{vendor}</span>
                              <span className="text-white text-sm text-right">{category}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* HTTP Response */}
                  {data.details?.http_response && Object.keys(data.details.http_response).length > 0 && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg flex items-center space-x-2">
                        <Info className="w-5 h-5 text-cyan-400" />
                        <span>HTTP Response</span>
                      </h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-6">
                        <div>
                          <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">Final URL</p>
                          <p className="text-white font-mono break-all text-sm">{data.details.http_response.final_url || 'N/A'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">Serving IP Address</p>
                            <p className="text-white font-mono text-sm">{data.details.http_response.serving_ip_address || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">Status Code</p>
                            <p className="text-white font-mono text-sm">{data.details.http_response.status_code || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">Body Length</p>
                            <p className="text-white font-mono text-sm">{data.details.http_response.body_length ? (data.details.http_response.body_length / 1024).toFixed(2) + ' KB' : 'N/A'}</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">Body SHA-256</p>
                          <p className="text-white font-mono break-all text-sm">{data.details.http_response.body_sha256 || 'N/A'}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* HTTP Headers */}
                  {data.details?.http_headers && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Headers</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-sm">
                          <tbody className="divide-y divide-slate-800">
                            {Object.entries(data.details.http_headers).map(([key, value]) => (
                              <tr key={key} className="hover:bg-slate-900/50">
                                <td className="px-4 py-3 text-slate-400 font-medium capitalize w-1/3">{key}</td>
                                <td className="px-4 py-3 text-white font-mono break-all">{value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* HTML Info */}
                  {data.details?.html_info && (data.details.html_info.title || data.details.html_info.meta_tags) && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">HTML Info</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-6">
                        {data.details.html_info.title && (
                          <div>
                            <p className="text-slate-500 text-xs uppercase tracking-wide mb-1">Title</p>
                            <p className="text-white font-medium">{data.details.html_info.title}</p>
                          </div>
                        )}
                        {data.details.html_info.meta_tags && Object.keys(data.details.html_info.meta_tags).length > 0 && (
                          <div>
                            <p className="text-slate-500 text-xs uppercase tracking-wide mb-2">Meta Tags</p>
                            <div className="space-y-2">
                              {Object.entries(data.details.html_info.meta_tags).map(([key, value], idx) => (
                                <div key={idx} className="flex justify-between border-b border-slate-800/50 last:border-0 pb-1">
                                  <span className="text-slate-400 font-mono text-xs">{key}</span>
                                  <span className="text-slate-200 font-mono text-xs break-all text-right pl-4">{typeof value === 'object' ? JSON.stringify(value) : value}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Redirection Chain */}
                  {data.details?.redirection_chain && data.details.redirection_chain.length > 0 && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Redirection Chain</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-5">
                        <div className="relative">
                          {data.details.redirection_chain.map((url, idx) => (
                            <div key={idx} className="flex items-start mb-4 last:mb-0 relative">
                              <div className="flex flex-col items-center mr-4">
                                <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500 text-cyan-400 flex items-center justify-center text-xs font-bold z-10">
                                  {idx + 1}
                                </div>
                                {idx !== data.details.redirection_chain.length - 1 && (
                                  <div className="w-0.5 h-full bg-cyan-500/20 absolute top-6 -bottom-4"></div>
                                )}
                              </div>
                              <div className="flex-1 pt-0.5">
                                <p className="text-white font-mono break-all text-sm">{url}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}


                  {data.details?.pe_info?.import_list && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Imports</h3>
                      <div className="space-y-2">
                        {data.details.pe_info.import_list.map((lib, idx) => (
                          <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                            <button
                              onClick={() => toggleImport(lib.library_name)}
                              className="w-full flex items-center px-4 py-3 hover:bg-slate-900/50 transition-colors text-left"
                            >
                              {expandedImports[lib.library_name] ?
                                <ChevronDown className="w-4 h-4 text-slate-400 mr-2" /> :
                                <ChevronRight className="w-4 h-4 text-slate-400 mr-2" />
                              }
                              <span className="text-slate-200 font-mono text-sm">{lib.library_name}</span>
                              <span className="ml-auto text-xs text-slate-500">{lib.imported_functions?.length || 0} functions</span>
                            </button>
                            {expandedImports[lib.library_name] && (
                              <div className="px-4 pb-4 pl-10">
                                <ul className="space-y-1 text-slate-400 text-xs font-mono">
                                  {lib.imported_functions?.map((func, fIdx) => (
                                    <li key={fIdx}>{func}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Exports Section */}
                  {data.details?.pe_info?.exports && data.details.pe_info.exports.length > 0 && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Exports</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                        <ul className="space-y-1 text-slate-300 text-sm font-mono">
                          {data.details.pe_info.exports.map((exp, idx) => (
                            <li key={idx}>{exp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Signature Info */}
                  {data.details?.signature_info && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Signature Info</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                        <div className="p-4 border-b border-slate-800">
                          <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Signature Verification</h4>
                          <div className={`flex items-center space-x-2 ${data.details.signature_info['internal name'] ? 'text-green-400' : 'text-slate-400'}`}>
                            {/* Simple check, usually signature_info has 'verified' or similar boolean, using generic logic here if unavailable */}
                            {data.details.signature_info.verified ? (
                              <>
                                <CheckCircle className="w-5 h-5" />
                                <span>File is signed</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-5 h-5 text-orange-400" />
                                <span className="text-orange-400">File is not signed</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="p-4">
                          <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">File Version Information</h4>
                          <table className="w-full text-sm">
                            <tbody className="divide-y divide-slate-800/50">
                              {Object.entries(data.details.signature_info).map(([key, value], idx) => {
                                if (key === 'verified') return null; // Skip verified bool as shown above
                                return (
                                  <tr key={idx}>
                                    <td className="py-2 text-slate-300 w-1/3 capitalize">{key.replace(/_/g, ' ')}</td>
                                    <td className="py-2 text-white font-mono">{typeof value === 'object' ? JSON.stringify(value) : value}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PE Info */}
                  {data.details?.pe_info && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Portable Executable Info</h3>


                      <div className="bg-slate-950 border border-slate-800 rounded-lg mb-6 p-4">
                        <h4 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">Header</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-slate-500 block">Target Machine</span>
                            <span className="text-white font-mono">{data.details.pe_info.machine_type || 'x64'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Entry Point</span>
                            <span className="text-white font-mono">{data.details.pe_info.entry_point}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Compilation Timestamp</span>
                            <span className="text-white font-mono">{data.details.pe_info.timestamp ? new Date(data.details.pe_info.timestamp * 1000).toUTCString() : 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Contained Sections</span>
                            <span className="text-white font-mono">{data.details.pe_info.sections?.length || 0}</span>
                          </div>
                        </div>
                      </div>

                      {/* Sections */}
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-900 text-slate-400 font-medium">
                            <tr>
                              <th className="px-4 py-3">Name</th>
                              <th className="px-4 py-3">Virtual Address</th>
                              <th className="px-4 py-3">Virtual Size</th>
                              <th className="px-4 py-3">Raw Size</th>
                              <th className="px-4 py-3">Entropy</th>
                              <th className="px-4 py-3">MD5</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {data.details.pe_info.sections?.map((sec, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="px-4 py-2 text-cyan-400 font-mono">{sec.name}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{sec.virtual_address}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{sec.virtual_size}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{sec.raw_size}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{sec.entropy?.toFixed(2)}</td>
                                <td className="px-4 py-2 text-slate-500 font-mono text-xs">{sec.md5}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Basic Properties */}
                  <div>
                    <h3 className="text-white font-semibold mb-4 text-lg flex items-center space-x-2">
                      <Info className="w-5 h-5 text-cyan-400" />
                      <span>Basic Properties</span>
                    </h3>
                    <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <tbody className="divide-y divide-slate-800">
                          {/* {data.details?.basic_properties && Object.entries(data.details.basic_properties).map(([key, value]) => {
                            if (!value) return null;
                            return (
                              <tr key={key} className="hover:bg-slate-900/50">
                                <td className="px-4 py-3 text-slate-400 font-medium capitalize w-1/3">
                                  {key.replace(/_/g, ' ').replace('md5', 'MD5').replace('sha1', 'SHA-1').replace('sha256', 'SHA-256')}
                                </td>
                                <td className="px-4 py-3 text-white font-mono break-all">{value}</td>
                              </tr>
                            );
                          })}
                          {!data.details?.basic_properties && (
                            <tr><td className="p-4 text-slate-500">No basic properties available.</td></tr>
                          )} */}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* History */}
                  {data.details?.history && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">History</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                        <table className="w-full text-sm">
                          <tbody className="divide-y divide-slate-800">
                            {Object.entries(data.details.history).map(([key, value]) => (
                              <tr key={key} className="hover:bg-slate-900/50">
                                <td className="px-4 py-3 text-slate-400 font-medium capitalize w-1/3">{key.replace(/_/g, ' ')}</td>
                                <td className="px-4 py-3 text-white font-mono">
                                  {value ? new Date(value * 1000).toUTCString() : 'N/A'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Names */}
                  {data.details?.names && data.details.names.length > 0 && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Names</h3>
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                        <ul className="space-y-1 text-slate-300 text-sm font-mono">
                          {data.details.names.slice(0, 10).map((name, idx) => (
                            <li key={idx}>{name}</li>
                          ))}
                          {data.details.names.length > 10 && (
                            <li className="text-slate-500 italic">...and {data.details.names.length - 10} more</li>
                          )}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Resources */}
                  {data.details?.pe_info?.resource_details && (
                    <div>
                      <h3 className="text-white font-semibold mb-4 text-lg">Resources</h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        {/* By Type */}
                        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Contained Resources By Type</h4>
                          <div className="space-y-2">
                            {Object.entries(data.details.pe_info.resource_details.reduce((acc, curr) => {
                              acc[curr.type] = (acc[curr.type] || 0) + 1;
                              return acc;
                            }, {})).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
                              <div key={type} className="flex justify-between text-sm">
                                <span className="text-slate-300">{type}</span>
                                <span className="text-white font-mono">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* By Language */}
                        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Contained Resources By Language</h4>
                          <div className="space-y-2">
                            {Object.entries(data.details.pe_info.resource_details.reduce((acc, curr) => {
                              const lang = curr.lang || 'NEUTRAL';
                              acc[lang] = (acc[lang] || 0) + 1;
                              return acc;
                            }, {})).sort((a, b) => b[1] - a[1]).map(([lang, count]) => (
                              <div key={lang} className="flex justify-between text-sm">
                                <span className="text-slate-300">{lang}</span>
                                <span className="text-white font-mono">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Resource List */}
                      <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-900 text-slate-400 font-medium">
                            <tr>
                              <th className="px-4 py-3">SHA-256</th>
                              <th className="px-4 py-3">File Type</th>
                              <th className="px-4 py-3">Type</th>
                              <th className="px-4 py-3">Language</th>
                              <th className="px-4 py-3">Entropy</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {data.details.pe_info.resource_details.slice(0, 20).map((res, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="px-4 py-2 text-cyan-400 font-mono text-xs truncate max-w-[150px]" title={res.sha256}>{res.sha256}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{res.file_type || 'unknown'}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{res.type}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{res.lang || 'NEUTRAL'}</td>
                                <td className="px-4 py-2 text-slate-300 font-mono">{res.entropy?.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {activeTab === 'relations' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-white font-semibold mb-4">Related Techniques</h3>
                    <div className="space-y-3">
                      {data.techniques.map((technique, idx) => (
                        <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-4 hover:border-cyan-500/30 transition-all">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <span className="text-cyan-400 font-mono font-semibold">{technique.id}</span>
                              <h4 className="text-white font-medium mt-1">{technique.name}</h4>
                            </div>
                            <div className="flex flex-col items-end space-y-2">
                              <span className="px-2 py-1 bg-slate-800/50 text-slate-300 rounded text-xs">{technique.tactic}</span>
                              <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${technique.source === 'AI Inferred'
                                ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                : 'bg-green-500/10 text-green-400 border-green-500/20'
                                }`}>
                                {technique.source === 'AI Inferred' ? 'AI INFERRED' : 'SANDBOX VERIFIED'}
                              </span>
                            </div>
                          </div>
                          <p className="text-slate-400 text-sm">{technique.description}</p>
                        </div>
                      ))}
                      {data.techniques.length === 0 && <p className="text-slate-500">No techniques found</p>}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'behavior' && (
                <div className="space-y-6">
                  {/* MITRE ATT&CK Matrix */}
                  {data.techniques && data.techniques.length > 0 && (
                    <div className="mb-8">
                      <h3 className="text-white font-semibold mb-4 text-lg flex items-center">
                        <span className="w-2 h-6 bg-red-500 rounded mr-3"></span>
                        MITRE ATT&CK™ Matrix
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {data.techniques.map((tech, idx) => (
                          <div key={idx} className="bg-slate-950 border border-slate-800 hover:border-red-500/50 transition-colors rounded-lg p-4 group">
                            <div className="flex justify-between items-start mb-2">
                              <span className="px-2 py-1 bg-red-500/10 text-red-400 text-xs font-bold rounded border border-red-500/20">{tech.id}</span>
                              <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${tech.source === 'AI Inferred'
                                ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                : 'bg-green-500/10 text-green-400 border-green-500/20'
                                }`}>
                                {tech.source === 'AI Inferred' ? 'AI INFERRED' : 'SANDBOX VERIFIED'}
                              </span>
                            </div>
                            <h4 className="text-white font-medium mb-1 group-hover:text-red-400 transition-colors">{tech.name}</h4>
                            <p className="text-slate-400 text-xs leading-relaxed">{tech.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <h3 className="text-white font-semibold mb-4">Observed Behaviors</h3>
                  <div className="space-y-4">
                    {data.behaviors.map((behavior, idx) => (
                      <div key={idx} className="flex space-x-4">
                        <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                          <div className="w-2 h-2 bg-cyan-400 rounded-full"></div>
                        </div>
                        <div className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-4">
                          <p className="text-white">{behavior.description}</p>
                          <p className="text-slate-500 text-sm mt-2">{new Date(behavior.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                    {data.behaviors.length === 0 && <p className="text-slate-500">No specific behaviors recorded from this analysis.</p>}
                  </div>

                </div>
              )}

              {activeTab === 'community' && (
                <div className="space-y-6">
                  <h3 className="text-white font-semibold">Evidence Sources</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.evidence.map((source, idx) => (
                      <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                        <p className="text-slate-400 text-xs uppercase tracking-wide mb-2">Source</p>
                        <p className="text-white font-medium">{source.source_name}</p>
                        <div className="flex items-center space-x-2 mt-3">
                          <span className="px-2 py-1 bg-slate-800/50 text-slate-300 rounded text-xs uppercase font-medium">{source.evidence_type}</span>
                          <span className="text-slate-500 text-xs">{new Date(source.timestamp).toLocaleDateString()}</span>
                        </div>
                        {source.evidence_data && (
                          <pre className="mt-2 text-xs text-slate-500 overflow-x-auto">
                            {JSON.stringify(source.evidence_data, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))}
                    {data.evidence.length === 0 && <p className="text-slate-500">No evidence sources</p>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
