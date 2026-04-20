import { useState, useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NODE_COLORS = {
    ip: '#ef4444',
    domain: '#f97316',
    file: '#a855f7',
    certificate: '#3b82f6',
    unknown: '#6b7280'
};

const NODE_ICONS = { ip: '⬡', domain: '◉', file: '▣', certificate: '⬡' };
const RISK_GLOW = { critical: '#ef4444', high: '#f97316', medium: '#eab308', low: '#22c55e', unknown: '#6b7280' };

export default function InfraPivot() {
    const svgRef = useRef(null);
    const [ioc, setIoc] = useState('');
    const [type, setType] = useState('auto');
    const [loading, setLoading] = useState(false);
    const [graphData, setGraphData] = useState(null);
    const [selectedNode, setSelectedNode] = useState(null);
    const [error, setError] = useState('');
    const [expandedNodes, setExpandedNodes] = useState(new Set());

    const runPivot = useCallback(async (targetIoc, targetType) => {
        if (!targetIoc.trim()) return;
        setLoading(true);
        setError('');
        try {
            const t = targetType === 'auto'
                ? targetIoc.match(/^(\d{1,3}\.){3}\d{1,3}$/) ? 'ip' : 'domain'
                : targetType;
            const res = await fetch(`${API}/api/pivot?ioc=${encodeURIComponent(targetIoc)}&type=${t}`);
            if (!res.ok) throw new Error('Pivot request failed');
            const data = await res.json();
            setGraphData(data);
            setSelectedNode(null);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const expandNode = useCallback(async (node) => {
        if (expandedNodes.has(node.id) || node.type === 'file' || node.type === 'certificate') return;
        setExpandedNodes(prev => new Set([...prev, node.id]));
        setLoading(true);
        try {
            const res = await fetch(`${API}/api/pivot?ioc=${encodeURIComponent(node.id)}&type=${node.type}`);
            if (!res.ok) return;
            const newData = await res.json();
            setGraphData(prev => {
                if (!prev) return newData;
                const existingIds = new Set(prev.nodes.map(n => n.id));
                const existingEdges = new Set(prev.edges.map(e => `${e.from}-${e.to}`));
                const newNodes = newData.nodes.filter(n => !existingIds.has(n.id));
                const newEdges = newData.edges.filter(e => !existingEdges.has(`${e.from}-${e.to}`));
                return {
                    ...prev,
                    nodes: [...prev.nodes, ...newNodes],
                    edges: [...prev.edges, ...newEdges],
                    stats: {
                        ...prev.stats,
                        total_nodes: prev.nodes.length + newNodes.length
                    }
                };
            });
        } catch (_) {} finally {
            setLoading(false);
        }
    }, [expandedNodes]);

    // D3 Force Graph
    useEffect(() => {
        if (!graphData || !svgRef.current) return;
        const { nodes: rawNodes, edges: rawEdges } = graphData;

        const width = svgRef.current.clientWidth || 900;
        const height = svgRef.current.clientHeight || 600;

        d3.select(svgRef.current).selectAll('*').remove();
        const svg = d3.select(svgRef.current)
            .attr('width', width)
            .attr('height', height);

        // Defs for glows
        const defs = svg.append('defs');
        Object.entries(RISK_GLOW).forEach(([risk, color]) => {
            const filter = defs.append('filter').attr('id', `glow-${risk}`);
            filter.append('feGaussianBlur').attr('stdDeviation', 4).attr('result', 'blur');
            const merge = filter.append('feMerge');
            merge.append('feMergeNode').attr('in', 'blur');
            merge.append('feMergeNode').attr('in', 'SourceGraphic');
        });

        // Arrow markers
        defs.append('marker')
            .attr('id', 'arrow')
            .attr('viewBox', '0 -5 10 10')
            .attr('refX', 22).attr('refY', 0)
            .attr('markerWidth', 6).attr('markerHeight', 6)
            .attr('orient', 'auto')
            .append('path').attr('d', 'M0,-5L10,0L0,5').attr('fill', '#475569');

        const g = svg.append('g');

        // Zoom + pan
        svg.call(d3.zoom().scaleExtent([0.2, 3]).on('zoom', (event) => {
            g.attr('transform', event.transform);
        }));

        const nodes = rawNodes.map(n => ({ ...n }));
        const nodeMap = new Map(nodes.map(n => [n.id, n]));

        const links = rawEdges
            .filter(e => nodeMap.has(e.from) && nodeMap.has(e.to))
            .map(e => ({ source: e.from, target: e.to, relation: e.relation }));

        const sim = d3.forceSimulation(nodes)
            .force('link', d3.forceLink(links).id(d => d.id).distance(120))
            .force('charge', d3.forceManyBody().strength(-400))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide(35));

        // Edge labels
        const edgeLabel = g.append('g').selectAll('text')
            .data(links).join('text')
            .attr('font-size', 9)
            .attr('fill', '#94a3b8')
            .attr('text-anchor', 'middle')
            .text(d => d.relation.replace(/_/g, ' '));

        // Edges
        const link = g.append('g').selectAll('line')
            .data(links).join('line')
            .attr('stroke', '#334155')
            .attr('stroke-width', 1.5)
            .attr('marker-end', 'url(#arrow)');

        // Node groups
        const node = g.append('g').selectAll('g')
            .data(nodes).join('g')
            .attr('cursor', d => (d.type === 'ip' || d.type === 'domain') ? 'pointer' : 'default')
            .call(d3.drag()
                .on('start', (event, d) => { if (!event.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
                .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
                .on('end', (event, d) => { if (!event.active) sim.alphaTarget(0); d.fx = null; d.fy = null; })
            )
            .on('click', (event, d) => {
                event.stopPropagation();
                setSelectedNode(d);
            })
            .on('dblclick', (event, d) => {
                event.stopPropagation();
                expandNode(d);
            });

        // Outer ring for root
        node.filter(d => d.is_root)
            .append('circle')
            .attr('r', 26)
            .attr('fill', 'none')
            .attr('stroke', '#60a5fa')
            .attr('stroke-width', 2)
            .attr('stroke-dasharray', '4 2');

        node.append('circle')
            .attr('r', d => d.is_root ? 22 : 16)
            .attr('fill', d => NODE_COLORS[d.type] || NODE_COLORS.unknown)
            .attr('fill-opacity', 0.85)
            .attr('filter', d => `url(#glow-${d.risk || 'unknown'})`)
            .attr('stroke', d => d.is_root ? '#60a5fa' : '#1e293b')
            .attr('stroke-width', 2);

        node.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '0.35em')
            .attr('font-size', d => d.is_root ? 14 : 10)
            .attr('fill', 'white')
            .attr('pointer-events', 'none')
            .text(d => NODE_ICONS[d.type] || '?');

        node.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', d => d.is_root ? 36 : 28)
            .attr('font-size', 9)
            .attr('fill', '#cbd5e1')
            .attr('pointer-events', 'none')
            .text(d => d.label);

        sim.on('tick', () => {
            link.attr('x1', d => d.source.x).attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
            node.attr('transform', d => `translate(${d.x},${d.y})`);
            edgeLabel
                .attr('x', d => (d.source.x + d.target.x) / 2)
                .attr('y', d => (d.source.y + d.target.y) / 2);
        });

        return () => sim.stop();
    }, [graphData, expandNode]);

    const RISK_BADGE = { critical: 'bg-red-900 text-red-300', high: 'bg-orange-900 text-orange-300', medium: 'bg-yellow-900 text-yellow-300', low: 'bg-green-900 text-green-300', unknown: 'bg-gray-700 text-gray-300' };

    return (
        <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)', fontFamily: 'Inter, sans-serif', color: '#e2e8f0', padding: '24px' }}>
            {/* Header */}
            <div style={{ marginBottom: 24 }}>
                <h1 style={{ fontSize: 28, fontWeight: 700, background: 'linear-gradient(90deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 6 }}>
                    🕸️ Infrastructure Pivot Engine
                </h1>
                <p style={{ color: '#94a3b8', fontSize: 14 }}>
                    Discover related malicious infrastructure from a single IOC — DNS resolutions, shared SSL certificates, communicating malware files.
                </p>
            </div>

            {/* Input */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
                <input
                    value={ioc}
                    onChange={e => setIoc(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && runPivot(ioc, type)}
                    placeholder="Enter IP or domain (e.g. 91.92.241.5)"
                    style={{ flex: 1, minWidth: 280, padding: '12px 16px', borderRadius: 12, border: '1px solid #334155', background: '#1e293b', color: '#f1f5f9', fontSize: 14 }}
                />
                <select
                    value={type}
                    onChange={e => setType(e.target.value)}
                    style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid #334155', background: '#1e293b', color: '#f1f5f9', fontSize: 14 }}
                >
                    <option value="auto">Auto-detect</option>
                    <option value="ip">IP Address</option>
                    <option value="domain">Domain</option>
                </select>
                <button
                    onClick={() => runPivot(ioc, type)}
                    disabled={loading || !ioc.trim()}
                    style={{ padding: '12px 28px', borderRadius: 12, border: 'none', background: loading ? '#334155' : 'linear-gradient(90deg, #3b82f6, #8b5cf6)', color: 'white', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14 }}
                >
                    {loading ? '⟳ Pivoting...' : '⚡ Pivot'}
                </button>
            </div>

            {error && <div style={{ padding: '12px 16px', borderRadius: 10, background: '#450a0a', border: '1px solid #7f1d1d', color: '#fca5a5', marginBottom: 16 }}>{error}</div>}

            {/* Stats bar */}
            {graphData && (
                <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                    {[
                        { label: 'Total Nodes', value: graphData.stats.total_nodes, color: '#60a5fa' },
                        { label: '🔴 IPs', value: graphData.stats.ips, color: '#ef4444' },
                        { label: '🟠 Domains', value: graphData.stats.domains, color: '#f97316' },
                        { label: '🟣 Files', value: graphData.stats.files, color: '#a855f7' },
                        { label: '🔵 Certs', value: graphData.stats.certificates, color: '#3b82f6' },
                        { label: '🚨 Malicious', value: graphData.stats.malicious_nodes, color: '#ef4444' },
                    ].map(s => (
                        <div key={s.label} style={{ padding: '8px 16px', borderRadius: 10, background: '#1e293b', border: '1px solid #334155', textAlign: 'center' }}>
                            <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{s.label}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Main layout */}
            <div style={{ display: 'flex', gap: 16, height: 600 }}>
                {/* Graph */}
                <div style={{ flex: 1, borderRadius: 16, border: '1px solid #1e3a5f', background: '#0f172a', position: 'relative', overflow: 'hidden' }}>
                    {!graphData && !loading && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#334155' }}>
                            <div style={{ fontSize: 64, marginBottom: 12 }}>🕸️</div>
                            <div style={{ fontSize: 16, fontWeight: 600 }}>Enter an IOC to start pivoting</div>
                            <div style={{ fontSize: 13, marginTop: 6, color: '#1e3a5f' }}>Double-click any node to expand its infrastructure</div>
                        </div>
                    )}
                    {loading && !graphData && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: 40, marginBottom: 12, animation: 'spin 1s linear infinite' }}>⟳</div>
                                <div style={{ color: '#60a5fa' }}>Discovering infrastructure...</div>
                            </div>
                        </div>
                    )}
                    <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />

                    {/* Legend */}
                    {graphData && (
                        <div style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(15,23,42,0.9)', borderRadius: 10, padding: '8px 12px', fontSize: 11, display: 'flex', gap: 12 }}>
                            {Object.entries(NODE_COLORS).filter(([k]) => k !== 'unknown').map(([type, color]) => (
                                <span key={type} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }} />
                                    <span style={{ color: '#94a3b8', textTransform: 'capitalize' }}>{type}</span>
                                </span>
                            ))}
                            <span style={{ color: '#475569' }}>| Scroll to zoom · Drag to pan · Double-click to expand</span>
                        </div>
                    )}
                </div>

                {/* Side Panel */}
                {selectedNode && (
                    <div style={{ width: 300, borderRadius: 16, border: '1px solid #1e293b', background: '#0f172a', padding: 20, overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                            <span style={{ fontWeight: 700, color: '#e2e8f0' }}>Node Details</span>
                            <button onClick={() => setSelectedNode(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 18 }}>×</button>
                        </div>

                        <div style={{ background: '#1e293b', borderRadius: 10, padding: 14, marginBottom: 12 }}>
                            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Indicator</div>
                            <div style={{ wordBreak: 'break-all', fontSize: 13, color: '#f1f5f9', fontFamily: 'monospace' }}>{selectedNode.full_label || selectedNode.id}</div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                            <div style={{ background: '#1e293b', borderRadius: 8, padding: 10 }}>
                                <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>TYPE</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: NODE_COLORS[selectedNode.type] || '#94a3b8', textTransform: 'uppercase' }}>{selectedNode.type}</div>
                            </div>
                            <div style={{ background: '#1e293b', borderRadius: 8, padding: 10 }}>
                                <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>RISK</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: RISK_GLOW[selectedNode.risk] || '#94a3b8', textTransform: 'uppercase' }}>{selectedNode.risk}</div>
                            </div>
                        </div>

                        {selectedNode.detections > 0 && (
                            <div style={{ background: '#1e293b', borderRadius: 8, padding: 10, marginBottom: 10 }}>
                                <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>DETECTIONS</div>
                                <div style={{ fontSize: 14, fontWeight: 700, color: '#ef4444' }}>{selectedNode.detections} <span style={{ color: '#64748b', fontSize: 11 }}>/ {selectedNode.total_engines} engines</span></div>
                            </div>
                        )}

                        {selectedNode.family && (
                            <div style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.3)', borderRadius: 8, padding: 10, marginBottom: 10 }}>
                                <div style={{ fontSize: 10, color: '#c4b5fd', marginBottom: 4 }}>MALWARE FAMILY</div>
                                <div style={{ fontSize: 13, color: '#e9d5ff', fontWeight: 600 }}>{selectedNode.family}</div>
                            </div>
                        )}

                        {selectedNode.issuer && (
                            <div style={{ background: '#1e293b', borderRadius: 8, padding: 10, marginBottom: 10 }}>
                                <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>CERT ISSUER</div>
                                <div style={{ fontSize: 12, color: '#94a3b8' }}>{selectedNode.issuer}</div>
                            </div>
                        )}

                        {selectedNode.shared_cert && (
                            <div style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 8, padding: 10, marginBottom: 10 }}>
                                <div style={{ fontSize: 11, color: '#93c5fd' }}>⚠️ Shares SSL certificate with root infrastructure — likely same threat actor</div>
                            </div>
                        )}

                        {(selectedNode.type === 'ip' || selectedNode.type === 'domain') && !expandedNodes.has(selectedNode.id) && (
                            <button
                                onClick={() => expandNode(selectedNode)}
                                style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px solid #3b82f6', background: 'rgba(59,130,246,0.1)', color: '#60a5fa', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
                            >
                                🔍 Expand This Node
                            </button>
                        )}
                        {expandedNodes.has(selectedNode.id) && (
                            <div style={{ textAlign: 'center', fontSize: 12, color: '#22c55e', padding: 8 }}>✓ Already expanded</div>
                        )}
                    </div>
                )}
            </div>

            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
