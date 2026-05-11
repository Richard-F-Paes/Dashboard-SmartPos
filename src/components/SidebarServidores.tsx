import type { Servidor } from '../types/transacao';
import { Wifi, WifiOff, AlertTriangle, Server, Clock, Activity } from 'lucide-react';

// ==========================================
// Componente: Sidebar de Servidores
// ==========================================

interface SidebarServidoresProps {
  servidores: Servidor[];
  servidorSelecionado: string | null;
  onSelecionarServidor: (id: string | null) => void;
}

const STATUS_CONFIG = {
  online: {
    label: 'Online',
    cor: 'bg-emerald-500',
    textCor: 'text-emerald-600',
    bgCor: 'bg-emerald-50',
    Icone: Wifi,
  },
  alerta: {
    label: 'Alerta',
    cor: 'bg-amber-400',
    textCor: 'text-amber-600',
    bgCor: 'bg-amber-50',
    Icone: AlertTriangle,
  },
  offline: {
    label: 'Offline',
    cor: 'bg-slate-300',
    textCor: 'text-slate-400',
    bgCor: 'bg-slate-50',
    Icone: WifiOff,
  },
} as const;

function formatarTempoRelativo(isoString: string): string {
  const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diff < 60) return `${diff}s atrás`;
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  return `${Math.floor(diff / 3600)}h atrás`;
}

export function SidebarServidores({
  servidores,
  servidorSelecionado,
  onSelecionarServidor,
}: SidebarServidoresProps) {
  const totalOnline = servidores.filter(s => s.status === 'online').length;

  return (
    <aside className="w-full flex flex-col h-full bg-white/50">
      {/* Header Sidebar */}
      <div className="px-6 py-8 border-b border-slate-100">
        <div className="flex items-center gap-3.5 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-violet-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-xl shadow-violet-200">
            <Server className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 leading-tight tracking-tighter">Lukos</h1>
            <p className="text-[10px] font-black text-violet-600 uppercase tracking-[0.2em]">Log Systems</p>
          </div>
        </div>

        {/* Status geral */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm shadow-slate-100">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Unidades Online</p>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-black text-slate-900 tabular-nums leading-none">{totalOnline}</span>
            <span className="text-sm text-slate-400 font-bold mb-0.5">/ {servidores.length}</span>
            <div className="ml-auto flex gap-1.5 mb-1.5">
              {[...Array(servidores.length)].map((_, i) => (
                <div key={i} className={`w-1.5 h-4 rounded-full transition-all duration-500 ${i < totalOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-slate-200'}`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin py-6 px-4 space-y-8">
        {/* Seção Principal */}
        <div>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-5 px-2">Visão Geral</p>
          <button
            onClick={() => onSelecionarServidor(null)}
            className={`w-full flex items-center justify-between px-5 py-3.5 rounded-2xl mb-1 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-violet-100 ${
              servidorSelecionado === null
                ? 'bg-violet-600 text-white shadow-xl shadow-violet-200'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <Server size={18} className={servidorSelecionado === null ? 'text-white' : 'text-slate-400'} />
              <span className="text-xs font-black uppercase tracking-widest">Global Network</span>
            </div>
            {servidorSelecionado === null && <div className="w-2 h-2 bg-white rounded-full animate-pulse shadow-[0_0_8px_white]" />}
          </button>
        </div>

        {/* Unidades POS */}
        <div>
          <div className="flex items-center justify-between mb-5 px-2">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">PDV Units</p>
            <span className="text-[9px] font-black text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-100">LIVE</span>
          </div>
          <div className="space-y-3">
            {servidores.map((srv) => {
              const config = STATUS_CONFIG[srv.status];
              const selecionado = servidorSelecionado === srv.id;

              return (
                <button
                  key={srv.id}
                  onClick={() => onSelecionarServidor(selecionado ? null : srv.id)}
                  className={`w-full text-left p-5 rounded-2xl transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-violet-100 group border ${
                    selecionado
                      ? 'bg-slate-900 border-slate-900 text-white shadow-2xl scale-[1.02]'
                      : 'bg-white border-slate-100 hover:border-violet-200 hover:bg-slate-50/50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="relative">
                        <div className={`w-3 h-3 rounded-full ${config.cor} ring-4 ${selecionado ? 'ring-white/10' : 'ring-slate-100'}`} />
                        {srv.status === 'online' && (
                          <div className={`absolute inset-0 w-3 h-3 rounded-full ${config.cor} animate-ping opacity-40`} />
                        )}
                      </div>
                      <span className="text-xs font-black tracking-tight">{srv.nome}</span>
                    </div>
                    {srv.id === 'srv-107' && (
                      <span className="bg-rose-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full shadow-sm animate-pulse">
                        ERROR
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-[10px] font-mono font-bold ${selecionado ? 'text-slate-400' : 'text-slate-400'}`}>
                      {srv.ip}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Activity size={10} className={selecionado ? 'text-violet-400' : 'text-violet-600'} />
                      <span className={`text-[10px] font-black ${selecionado ? 'text-violet-300' : 'text-violet-600'}`}>
                        {srv.totalTransacoes} TX
                      </span>
                    </div>
                  </div>

                  {/* Barra de Carga Premium */}
                  <div className={`h-1.5 w-full rounded-full overflow-hidden mb-4 ${selecionado ? 'bg-white/10' : 'bg-slate-100'}`}>
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${selecionado ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]' : 'bg-violet-600'}`} 
                      style={{ width: `${Math.random() * 60 + 20}%` }} 
                    />
                  </div>

                  <div className={`flex items-center justify-between ${selecionado ? 'text-slate-500' : 'text-slate-400'}`}>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3 h-3" />
                      <span className="text-[10px] font-bold">{formatarTempoRelativo(srv.ultimaAtividade)}</span>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-widest">
                      SECURED
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Footer */}
      <div className="px-6 py-6 border-t border-slate-100">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">v1.2.0 · Lukos Systems</p>
      </div>
    </aside>
  );
}
