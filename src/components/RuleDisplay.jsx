import { Check, Copy, Terminal, Shield } from 'lucide-react';
import { useState } from 'react';

export default function RuleDisplay({ rules }) {
    const [copiedIndex, setCopiedIndex] = useState(null);

    if (!rules || rules.length === 0) return null;

    const copyToClipboard = (text, index) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    return (
        <div className="space-y-6 mt-6">
            <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-cyan-400" />
                <h2 className="text-lg font-semibold text-white">Actionable Detection Rules</h2>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {rules.map((rule, index) => (
                    <div key={index} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2 bg-slate-800/50 border-b border-slate-800">
                            <div className="flex items-center space-x-2">
                                <Terminal className="w-4 h-4 text-cyan-400" />
                                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                                    {rule.type} Rule
                                </span>
                                <span className="text-xs text-slate-400">|</span>
                                <span className="text-xs text-slate-300 font-medium">{rule.title}</span>
                            </div>
                            <button
                                onClick={() => copyToClipboard(rule.content, index)}
                                className="p-1.5 hover:bg-slate-700 rounded-lg transition-all group"
                                title="Copy to clipboard"
                            >
                                {copiedIndex === index ? (
                                    <Check className="w-4 h-4 text-green-400" />
                                ) : (
                                    <Copy className="w-4 h-4 text-slate-400 group-hover:text-white" />
                                )}
                            </button>
                        </div>
                        <div className="p-4">
                            <pre className="text-[13px] font-mono text-slate-300 overflow-x-auto custom-scrollbar leading-relaxed">
                                <code>{rule.content}</code>
                            </pre>
                        </div>
                    </div>
                ))}
            </div>

            {/* <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-lg p-3">
                <p className="text-xs text-slate-400 leading-relaxed italic text-center">
                    These rules are auto-generated based on the specific behavior and MITRE techniques identified during analysis.
                </p>
            </div> */}
        </div>
    );
}
