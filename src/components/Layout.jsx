import { Link, useLocation } from 'react-router-dom';
import { Shield, Home, Search, Bell, Grid3x3, Database, Network, Globe } from 'lucide-react';

export default function Layout({ children }) {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Home, label: 'Overview' },
    { path: '/analyze', icon: Search, label: 'IOC Analysis' },
    { path: '/pivot', icon: Network, label: 'Infra Pivot' },
    { path: '/geomap', icon: Globe, label: 'Geo Map' },
    { path: '/alerts', icon: Bell, label: 'Alerts' },
    { path: '/mitre', icon: Grid3x3, label: 'MITRE ATT&CK' },
    { path: '/sources', icon: Database, label: 'Data Sources' },
  ];


  return (
    <div className="min-h-screen bg-slate-950">
      <nav className="bg-slate-900 border-b border-slate-800 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <Shield className="w-8 h-8 text-cyan-400" strokeWidth={2} />
              <div>
                <h1 className="text-xl font-bold text-white">Explainable</h1>
                <p className="text-xs text-slate-400">Threat Intelligence</p>
              </div>
            </div>
            <div className="flex space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${isActive
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
