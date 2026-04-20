import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Globe, AlertTriangle, MapPin, RefreshCw, Crosshair, Shield } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const RISK_COLORS = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.15)', glow: '0 0 16px rgba(239,68,68,0.6)' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.15)', glow: '0 0 14px rgba(249,115,22,0.5)' },
  medium:   { color: '#eab308', bg: 'rgba(234,179,8,0.15)',  glow: '0 0 12px rgba(234,179,8,0.4)' },
  low:      { color: '#22c55e', bg: 'rgba(34,197,94,0.15)',  glow: '0 0 10px rgba(34,197,94,0.3)' },
  unknown:  { color: '#6b7280', bg: 'rgba(107,114,128,0.15)', glow: 'none' }
};

const RISK_RADIUS = { critical: 14, high: 11, medium: 9, low: 7, unknown: 7 };

/* Helper: Pan to fit all markers */
function FitBounds({ markers }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length === 0) return;
    const bounds = markers.map(m => [m.lat, m.lon]);
    if (bounds.length === 1) {
      map.setView(bounds[0], 5);
    } else {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 6 });
    }
  }, [markers, map]);
  return null;
}

export default function GeoMap() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all | critical | high | medium | low
  const [selectedMarker, setSelectedMarker] = useState(null);

  useEffect(() => {
    fetchGeo();
  }, []);

  async function fetchGeo() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/api/geo`);
      if (!res.ok) throw new Error('Failed to fetch geolocation data');
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const markers = data?.markers || [];
  const filteredMarkers = filter === 'all'
    ? markers
    : markers.filter(m => m.risk === filter);

  const stats = data?.stats || { total: 0, countries: 0, critical: 0, high: 0 };

  // Country breakdown
  const countryBreakdown = {};
  markers.forEach(m => {
    if (!countryBreakdown[m.country]) {
      countryBreakdown[m.country] = { count: 0, code: m.countryCode, critical: 0, high: 0 };
    }
    countryBreakdown[m.country].count++;
    if (m.risk === 'critical') countryBreakdown[m.country].critical++;
    if (m.risk === 'high') countryBreakdown[m.country].high++;
  });
  const topCountries = Object.entries(countryBreakdown)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 8);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="relative inline-block">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400"></div>
            <Globe className="w-7 h-7 text-cyan-400 absolute inset-0 m-auto animate-pulse" />
          </div>
          <p className="text-slate-400 mt-4 text-sm">Geolocating threat IPs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <Globe className="w-8 h-8 text-cyan-400" />
            <span>Threat Geolocation Map</span>
          </h1>
          <p className="text-slate-400 mt-1">Geographic distribution of flagged IP addresses across your threat scans</p>
        </div>
        <button
          onClick={fetchGeo}
          className="flex items-center space-x-2 px-4 py-2 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-cyan-500 text-sm transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
            <MapPin className="w-16 h-16" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.15em] mb-1">Tracked IPs</p>
          <p className="text-3xl font-bold text-cyan-400">{stats.total}</p>
        </div>
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity">
            <Globe className="w-16 h-16" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.15em] mb-1">Countries</p>
          <p className="text-3xl font-bold text-purple-400">{stats.countries}</p>
        </div>
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-red-500/20 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity text-red-500">
            <AlertTriangle className="w-16 h-16" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.15em] mb-1">Critical</p>
          <p className="text-3xl font-bold text-red-500">{stats.critical}</p>
        </div>
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-orange-500/20 rounded-2xl p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 opacity-5 group-hover:opacity-10 transition-opacity text-orange-500">
            <Shield className="w-16 h-16" />
          </div>
          <p className="text-slate-500 text-xs font-black uppercase tracking-[0.15em] mb-1">High Risk</p>
          <p className="text-3xl font-bold text-orange-500">{stats.high}</p>
        </div>
      </div>

      {/* Filter buttons */}
      <div className="flex items-center space-x-2 flex-wrap gap-y-2">
        <span className="text-slate-500 text-xs font-bold uppercase tracking-wider mr-2">Filter:</span>
        {['all', 'critical', 'high', 'medium', 'low'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition-all border ${
              filter === f
                ? f === 'all'
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                  : `border-transparent text-white`
                : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-slate-300'
            }`}
            style={filter === f && f !== 'all' ? { backgroundColor: RISK_COLORS[f]?.bg, borderColor: RISK_COLORS[f]?.color + '60' } : {}}
          >
            {f === 'all' ? `All (${markers.length})` : `${f} (${markers.filter(m => m.risk === f).length})`}
          </button>
        ))}
      </div>

      {/* Map + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Map */}
        <div className="lg:col-span-8">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden" style={{ height: 560 }}>
            {filteredMarkers.length === 0 && !loading ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <Globe className="w-16 h-16 mb-4 opacity-20" />
                <p className="font-semibold">No geolocated IPs found</p>
                <p className="text-sm mt-1">Analyze some IP addresses first, then they'll appear here</p>
              </div>
            ) : (
              <MapContainer
                center={[20, 0]}
                zoom={2}
                scrollWheelZoom={true}
                style={{ height: '100%', width: '100%', background: '#0f172a' }}
                zoomControl={true}
              >
                <TileLayer
                  attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />
                <FitBounds markers={filteredMarkers} />
                {filteredMarkers.map((m, idx) => {
                  const rc = RISK_COLORS[m.risk] || RISK_COLORS.unknown;
                  return (
                    <CircleMarker
                      key={`${m.ip}-${idx}`}
                      center={[m.lat, m.lon]}
                      radius={RISK_RADIUS[m.risk] || 7}
                      pathOptions={{
                        fillColor: rc.color,
                        fillOpacity: 0.7,
                        color: rc.color,
                        weight: 2,
                        opacity: 0.9
                      }}
                      eventHandlers={{
                        click: () => setSelectedMarker(m)
                      }}
                    >
                      <Popup>
                        <div style={{ fontFamily: 'Inter, system-ui, sans-serif', minWidth: 200 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <span style={{
                              display: 'inline-block', padding: '2px 8px', borderRadius: 6,
                              backgroundColor: rc.bg, color: rc.color, fontSize: 11, fontWeight: 700,
                              textTransform: 'uppercase', letterSpacing: '0.05em'
                            }}>
                              {m.risk}
                            </span>
                            <span style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 13 }}>{m.ip}</span>
                          </div>
                          <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>
                            <div><strong style={{ color: '#94a3b8' }}>Location:</strong> {m.city}, {m.region}, {m.country}</div>
                            <div><strong style={{ color: '#94a3b8' }}>ISP:</strong> {m.isp}</div>
                            <div><strong style={{ color: '#94a3b8' }}>Pattern:</strong> {m.pattern}</div>
                            <div><strong style={{ color: '#94a3b8' }}>Techniques:</strong> {m.techniqueCount} MITRE ATT&CK</div>
                          </div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  );
                })}
              </MapContainer>
            )}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between mt-3 px-2">
            <div className="flex items-center space-x-4 text-xs text-slate-500">
              <span className="font-semibold uppercase tracking-wider">Threat Level:</span>
              {Object.entries(RISK_COLORS).filter(([k]) => k !== 'unknown').map(([risk, rc]) => (
                <span key={risk} className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: rc.color }}></span>
                  <span className="capitalize">{risk}</span>
                </span>
              ))}
            </div>
            <span className="text-xs text-slate-600">{filteredMarkers.length} marker(s) shown</span>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          {/* Selected marker detail */}
          {selectedMarker && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 opacity-5">
                <Crosshair className="w-full h-full" />
              </div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-white font-bold text-sm">Selected Threat</span>
                  <button onClick={() => setSelectedMarker(null)} className="text-slate-500 hover:text-white text-lg">×</button>
                </div>

                <div className="bg-slate-950 rounded-xl p-3 mb-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">IP Address</p>
                  <p className="text-white font-mono font-semibold">{selectedMarker.ip}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-slate-950 rounded-lg p-2.5">
                    <p className="text-[10px] text-slate-500 uppercase mb-0.5">Risk</p>
                    <p className="font-bold text-sm uppercase" style={{ color: RISK_COLORS[selectedMarker.risk]?.color }}>
                      {selectedMarker.risk}
                    </p>
                  </div>
                  <div className="bg-slate-950 rounded-lg p-2.5">
                    <p className="text-[10px] text-slate-500 uppercase mb-0.5">Techniques</p>
                    <p className="font-bold text-sm text-cyan-400">{selectedMarker.techniqueCount}</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-500">Location</span>
                    <span className="text-slate-300 text-right">{selectedMarker.city}, {selectedMarker.country}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-500">ISP</span>
                    <span className="text-slate-300 text-right truncate max-w-[160px]">{selectedMarker.isp}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-500">Organization</span>
                    <span className="text-slate-300 text-right truncate max-w-[160px]">{selectedMarker.org}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-slate-500">AS</span>
                    <span className="text-slate-300 text-right truncate max-w-[160px]">{selectedMarker.as}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pattern</span>
                    <span className="text-cyan-400 font-semibold">{selectedMarker.pattern}</span>
                  </div>
                </div>

                {selectedMarker.summary && (
                  <div className="mt-3 bg-slate-950 rounded-lg p-3">
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">AI Summary</p>
                    <p className="text-slate-400 text-xs leading-relaxed line-clamp-4">{selectedMarker.summary}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Country Breakdown */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-white font-bold mb-4 flex items-center space-x-2">
              <Globe className="w-4 h-4 text-purple-400" />
              <span>Top Countries</span>
            </h3>
            {topCountries.length === 0 ? (
              <p className="text-slate-600 text-xs text-center py-4 italic">No data</p>
            ) : (
              <div className="space-y-3">
                {topCountries.map(([country, info]) => (
                  <div key={country} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg leading-none">{getFlagEmoji(info.code)}</span>
                        <span className="text-slate-300 text-sm font-medium">{country}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {info.critical > 0 && <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-bold">{info.critical} crit</span>}
                        <span className="text-white font-mono text-xs font-bold">{info.count}</span>
                      </div>
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 transition-all"
                        style={{ width: `${(info.count / topCountries[0][1].count) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent threats list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-white font-bold mb-3 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span>High-Risk IPs</span>
            </h3>
            <div className="space-y-2 max-h-[240px] overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(71,85,105,0.4) transparent' }}>
              {markers
                .filter(m => m.risk === 'critical' || m.risk === 'high')
                .slice(0, 10)
                .map((m, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedMarker(m)}
                    className="w-full flex items-center justify-between bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/30 rounded-lg px-3 py-2.5 transition-all text-left"
                  >
                    <div>
                      <p className="text-white font-mono text-xs font-semibold">{m.ip}</p>
                      <p className="text-slate-500 text-[10px]">{m.city}, {m.countryCode}</p>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: RISK_COLORS[m.risk]?.bg,
                        color: RISK_COLORS[m.risk]?.color
                      }}
                    >
                      {m.risk}
                    </span>
                  </button>
                ))}
              {markers.filter(m => m.risk === 'critical' || m.risk === 'high').length === 0 && (
                <p className="text-slate-600 text-xs text-center py-4 italic">No high-risk IPs geolocated yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Convert country code to flag emoji */
function getFlagEmoji(countryCode) {
  if (!countryCode || countryCode.length !== 2) return '🏴';
  const codePoints = countryCode.toUpperCase().split('').map(c => 127397 + c.charCodeAt());
  return String.fromCodePoint(...codePoints);
}
