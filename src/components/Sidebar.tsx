import { useState } from 'react';
import { 
  LayoutDashboard, 
  Wallet, 
  TrendingUp, 
  ArrowLeftRight, 
  Settings,
  Circle,
  Menu,
  Fuel,
  AlertTriangle,
  Tags,
  CheckCircle
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isDarkMode?: boolean;
  failureCount?: number;
  hasOfflinePos?: boolean;
}

export function Sidebar({ activeTab, onTabChange, isDarkMode = true, failureCount = 0, hasOfflinePos = false }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const operacionais = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos_monitor', label: 'Monitor de Venda (PDV)', icon: ArrowLeftRight, dot: hasOfflinePos ? 'amber' : 'emerald' },
    { id: 'status_bombas', label: 'Status das Bombas', icon: Fuel },
  ];

  const auditoria = [
    { id: 'auditoria', label: 'Logs de Venda', icon: Wallet, badge: failureCount },
    { id: 'aprovadas_completas', label: 'Aprovadas (Forense)', icon: CheckCircle },
    { id: 'cupons', label: 'Cupons / Fidelidade', icon: Tags },
    { id: 'conciliacao', label: 'Conciliação Bancária', icon: TrendingUp },
    { id: 'divergencias', label: 'Divergências (0.000 L)', icon: AlertTriangle },
  ];

  const renderNavGroup = (title: string, items: any[]) => (
    <div className="mb-8">
      {isExpanded && <p className={`px-4 text-[10px] font-black uppercase tracking-widest mb-3 ${isDarkMode ? 'text-[#333]' : 'text-slate-400'}`}>{title}</p>}
      <div className="space-y-1.5">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`w-full flex items-center justify-between transition-all duration-300 relative overflow-hidden group ${
              isExpanded ? 'px-4 py-3 gap-4 rounded-xl' : 'px-0 justify-center h-14 w-14 mx-auto gap-0 rounded-2xl'
            } ${
              activeTab === item.id 
                ? (isDarkMode ? 'bg-white/5 text-white shadow-lg border border-white/5' : 'bg-slate-100 text-slate-900 shadow-sm border border-slate-200')
                : (isDarkMode ? 'text-[#555] hover:text-white hover:bg-white/5' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-50')
            }`}
          >
            {activeTab === item.id && (
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-violet-500 rounded-r-md"></div>
            )}
            <div className="flex items-center gap-4 flex-1">
              <div className="relative">
                <item.icon size={20} className={`${activeTab === item.id ? (isDarkMode ? 'text-violet-400' : 'text-violet-600') : ''} transition-colors group-hover:text-violet-500`} />
                {item.dot && (
                  <div className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 ${isDarkMode ? 'border-[#080808]' : 'border-white'} ${
                    item.dot === 'amber' ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}></div>
                )}
              </div>
              {isExpanded && (
                <span className={`text-sm font-bold tracking-tight ${
                  activeTab === item.id 
                    ? (isDarkMode ? 'text-white' : 'text-slate-900') 
                    : (isDarkMode ? 'text-[#888]' : 'text-slate-500')
                }`}>
                  {item.label}
                </span>
              )}
            </div>
            {item.badge !== undefined && item.badge > 0 && isExpanded && (
              <div className="w-5 h-5 bg-rose-500 rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.3)]">
                <span className="text-[10px] font-black text-white">{item.badge}</span>
              </div>
            )}
            {item.badge !== undefined && item.badge > 0 && !isExpanded && (
              <div className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full shadow-[0_0_10px_rgba(244,63,94,0.3)]"></div>
            )}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <aside className={`${isExpanded ? 'w-[280px]' : 'w-[80px]'} h-full transition-all duration-500 ease-in-out relative z-40 flex flex-col py-8 ${
      isDarkMode ? 'bg-[#080808] border-r border-[#1e1e1e]' : 'bg-white border-r border-slate-200'
    }`}>
      
      {/* Header / Logo */}
      <div className={`mb-12 flex items-center px-8 gap-4 transition-all duration-300`}>
         <div className="w-8 h-8 bg-[#C1FF72] rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(193,255,114,0.3)]">
            <Circle size={18} className="text-black fill-black" />
         </div>
         {isExpanded && (
           <h1 className={`text-xl font-bold tracking-tight transition-colors ${
             isDarkMode ? 'text-white' : 'text-slate-900'
           }`}>
             Lukos Forensic
           </h1>
         )}
         <button 
           onClick={() => setIsExpanded(!isExpanded)}
           className={`ml-auto transition-colors ${
             isDarkMode ? 'text-[#555] hover:text-white' : 'text-slate-400 hover:text-slate-600'
           }`}
         >
           <Menu size={20} />
         </button>
      </div>

      {/* Main Nav */}
      <nav className={`flex-1 overflow-y-auto px-4 custom-scrollbar`}>
        {renderNavGroup('Operacional', operacionais)}
        {renderNavGroup('Auditoria', auditoria)}
      </nav>

      {/* Bottom Footer */}
      <div className={`mt-auto pt-8 border-t px-4 ${isDarkMode ? 'border-[#1e1e1e]' : 'border-slate-100'}`}>
         <button
            className={`w-full flex items-center transition-all duration-300 ${isExpanded ? 'px-4 py-3.5 gap-4 rounded-xl' : 'px-0 justify-center h-14 w-14 mx-auto gap-0 rounded-2xl'} ${
              isDarkMode ? 'text-[#555] hover:text-white hover:bg-white/5' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Settings size={22} />
            {isExpanded && <span className={`text-sm font-bold ${isDarkMode ? 'text-[#888]' : 'text-slate-500'}`}>Settings</span>}
          </button>
      </div>
    </aside>
  );
}
