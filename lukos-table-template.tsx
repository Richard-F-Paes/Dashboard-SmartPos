/**
 * LUKOS PREMIUM TABLE TEMPLATE
 * 
 * INSTRUÇÕES:
 * 1. Requer 'lucide-react' para os ícones.
 * 2. Totalmente baseado em Tailwind CSS (classes inline para portabilidade).
 * 3. Inclui o Popover de filtragem no cabeçalho "Horário".
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronUp, 
  ChevronDown, 
  Calendar, 
  Clock, 
  X, 
  MoreHorizontal 
} from 'lucide-react';

// Tipagem básica para o template
interface TableItem {
  id: string;
  unidade: string;
  sessao: string;
  horario: string;
  terminal: string;
  produto: string;
  bico?: string;
  rede: string;
  pagamento: string;
  nsu: string;
  status: 'aprovada' | 'pendente' | 'rejeitada' | 'pendencia_fiscal';
  total: number;
}

export function LukosPremiumTable() {
  const [showTimePicker, setShowTimePicker] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Exemplo de dados para o layout
  const mockData: TableItem[] = [
    { 
      id: '1', unidade: 'Unidade Lukos', sessao: '5C28BDC2-7CF...', horario: '21:38:35', 
      terminal: 'SmartPOS-01', produto: 'GASOLINA ADIT', bico: '01', 
      rede: 'REDE', pagamento: 'Cartão', nsu: '795055', status: 'pendente', total: 0 
    },
    // Adicione mais itens para testar o scroll...
  ];

  // Fechar popover ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowTimePicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="w-full bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden font-sans">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-white/50">
            <th className="px-6 py-4 text-center w-12 border-b border-gray-100">
              <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black" />
            </th>
            
            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
              Cupom / Unidade
            </th>

            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 relative cursor-pointer group"
                onClick={() => setShowTimePicker(!showTimePicker)}>
              <div className="flex items-center gap-2">
                Horário
                <Clock size={12} className="text-gray-300 group-hover:text-black transition-colors" />
              </div>

              {/* Popover de Filtro de Tempo */}
              {showTimePicker && (
                <div 
                  ref={popoverRef}
                  className="absolute top-full left-0 mt-2 p-5 bg-white border border-gray-100 shadow-2xl rounded-3xl z-50 min-w-[280px] normal-case tracking-normal"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-black text-gray-900">Período do Log</h4>
                    <button onClick={() => setShowTimePicker(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                      <X size={16} className="text-gray-400" />
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div className="relative">
                      <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-violet-500" />
                      <input type="date" className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-violet-500/20" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="time" className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold outline-none" />
                      <input type="time" className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold outline-none" />
                    </div>
                    <button className="w-full py-2 bg-black text-white rounded-xl text-xs font-bold shadow-lg shadow-black/20 hover:bg-gray-800 transition-all">
                      Aplicar
                    </button>
                  </div>
                </div>
              )}
            </th>

            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Terminal</th>
            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Produto / Bico</th>
            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Cartão / Rede</th>
            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">NSU</th>
            <th className="px-6 py-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Status</th>
            <th className="px-6 py-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Total</th>
          </tr>
        </thead>
        
        <tbody className="divide-y divide-gray-50">
          {mockData.map((item) => (
            <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
              <td className="px-6 py-4 text-center">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-200 text-black focus:ring-black" />
              </td>
              
              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-gray-900">{item.unidade}</span>
                  <span className="text-[10px] text-gray-400 font-mono tracking-tighter">SESSÃO: {item.sessao}</span>
                </div>
              </td>

              <td className="px-6 py-4">
                <span className="text-[11px] font-black text-gray-500 font-mono tracking-tight">{item.horario}</span>
              </td>

              <td className="px-6 py-4">
                <span className="inline-block px-2 py-1 bg-gray-50 border border-gray-100 rounded text-[9px] font-bold text-gray-400 font-mono">
                  {item.terminal}
                </span>
              </td>

              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="text-[11px] font-black text-slate-700 uppercase">{item.produto}</span>
                  {item.bico && <span className="text-[9px] text-gray-400 font-bold">BICO #{item.bico}</span>}
                </div>
              </td>

              <td className="px-6 py-4">
                <div className="flex flex-col">
                  <span className="text-[11px] font-black text-slate-800 tracking-tight">{item.rede}</span>
                  <span className="text-[9px] text-gray-400 font-bold">{item.pagamento}</span>
                </div>
              </td>

              <td className="px-6 py-4">
                <span className="text-[11px] font-black text-gray-900 font-mono tracking-widest">{item.nsu}</span>
              </td>

              <td className="px-6 py-4">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black border ${
                  item.status === 'aprovada' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                  item.status === 'pendente' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                  'bg-rose-50 text-rose-700 border-rose-100'
                }`}>
                  {item.status.toUpperCase()}
                </span>
              </td>

              <td className="px-6 py-4 text-right">
                <span className="text-sm font-black text-gray-900">
                  {item.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {/* Rodapé da Tabela (Opcional) */}
      <div className="px-8 py-4 bg-gray-50/50 border-t border-gray-50 flex items-center justify-between">
        <span className="text-[10px] font-bold text-gray-400 uppercase">Mostrando {mockData.length} resultados</span>
        <div className="flex gap-2">
          <button className="p-1 hover:bg-gray-100 rounded-lg transition-colors"><MoreHorizontal size={16} className="text-gray-400" /></button>
        </div>
      </div>
    </div>
  );
}
