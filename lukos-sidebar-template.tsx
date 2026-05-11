/**
 * LUKOS PREMIUM SIDEBAR TEMPLATE
 * 
 * INSTRUÇÕES:
 * 1. Certifique-se de ter a biblioteca 'lucide-react' instalada (npm install lucide-react).
 * 2. Este componente usa Tailwind CSS.
 * 3. Se quiser usar as classes customizadas (sidebar-item), adicione o bloco CSS abaixo no seu index.css.
 * 
 * CSS NECESSÁRIO (Opcional se usar classes inline):
 * .sidebar-item { @apply flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer; }
 * .sidebar-item-active { @apply bg-black text-white shadow-lg shadow-black/10; }
 * .sidebar-item-inactive { @apply text-gray-500 hover:bg-gray-100 hover:text-black; }
 */

import React from 'react';
import { 
  LayoutDashboard, 
  BarChart3, 
  Lightbulb, 
  ShoppingBag, 
  Package, 
  Users, 
  ShieldCheck, 
  Bell, 
  MessageSquare, 
  Settings, 
  Moon 
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function LukosSidebar({ activeTab, onTabChange }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { id: 'analytics', label: 'Métricas', icon: BarChart3 },
    { id: 'insights', label: 'Sugestões', icon: Lightbulb },
    { id: 'pagamentos', label: 'Cupons', icon: ShoppingBag, badge: '14' },
    { id: 'products', label: 'Produtos', icon: Package, hasSub: true },
    { id: 'customer', label: 'Clientes', icon: Users, badge: '23' },
    { id: 'campaign', label: 'Auditoria', icon: ShieldCheck, badge: '1' },
  ];

  const generalItems = [
    { id: 'notifications', label: 'Notificações', icon: Bell },
    { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <aside className="w-64 h-full bg-[#f9fafb] border-r border-gray-100 flex flex-col p-6 overflow-y-auto font-sans">
      {/* Brand Logo */}
      <div className="mb-10 px-2">
        <h1 className="text-xl font-black tracking-tighter text-gray-900 flex items-center gap-2">
          LUKOS<span className="text-violet-600">.</span>
        </h1>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => (
          <div key={item.id}>
            <button
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                activeTab === item.id 
                  ? 'bg-black text-white shadow-lg shadow-black/10' 
                  : 'text-gray-500 hover:bg-gray-100 hover:text-black'
              }`}
            >
              <item.icon size={20} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                  activeTab === item.id ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-600'
                }`}>
                  {item.badge}
                </span>
              )}
              {item.hasSub && <span className="text-gray-400 text-[10px] font-bold">99+</span>}
            </button>
            
            {/* Exemplo de Submenu para Produtos */}
            {item.id === 'products' && activeTab === 'products' && (
              <div className="ml-10 mt-2 space-y-2 pb-4 animate-fade-in">
                {['Loja Virtual', 'PDV', 'Estoque', 'Financeiro'].map(sub => (
                  <p key={sub} className="text-xs text-gray-400 hover:text-black cursor-pointer font-medium transition-colors">
                    {sub}
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Footer Section */}
      <div className="mt-10 pt-6 border-t border-gray-100 space-y-1">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 px-4">Geral</p>
        
        {generalItems.map((item) => (
          <button
            key={item.id}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-black transition-all"
          >
            <item.icon size={20} />
            <span className="flex-1 text-left">{item.label}</span>
          </button>
        ))}
        
        {/* Dark Mode Switcher Card */}
        <div className="flex items-center justify-between px-4 py-3 mt-4 bg-gray-50 rounded-2xl border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white rounded-lg shadow-sm">
              <Moon size={16} className="text-gray-500" />
            </div>
            <span className="text-xs font-bold text-gray-600">Modo Escuro</span>
          </div>
          <div className="w-10 h-5 bg-gray-200 rounded-full relative cursor-pointer hover:bg-gray-300 transition-colors">
            <div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-all shadow-sm"></div>
          </div>
        </div>
      </div>
    </aside>
  );
}
