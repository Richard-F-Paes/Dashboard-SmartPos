import { useMemo } from 'react';
import type { TransacaoERP } from '../types/transacao';
import { Fuel, Hash, TrendingUp, TrendingDown, Clock, Calendar, CreditCard, MapPin } from 'lucide-react';

interface MonitorPDVProps {
  transacoes: TransacaoERP[];
  onSelecionarTransacao: (id: string) => void;
  isDarkMode?: boolean;
}

export function MonitorPDV({ transacoes, onSelecionarTransacao, isDarkMode = true }: MonitorPDVProps) {
  const sortedTransacoes = useMemo(() => {
    return [...transacoes].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [transacoes]);

  if (transacoes.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-32 text-center rounded-[3rem] border border-dashed animate-in fade-in duration-500 ${
        isDarkMode ? 'bg-[#121212] border-[#1e1e1e]' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <Hash size={48} className={`${isDarkMode ? 'text-[#333]' : 'text-slate-200'} mb-6`} />
        <h3 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Nenhum dado encontrado</h3>
        <p className={`text-sm max-w-sm ${isDarkMode ? 'text-[#555]' : 'text-slate-400'}`}>Ajuste seus filtros ou importe novos logs.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 px-12 pb-12">
      <div className="flex-1 overflow-auto custom-scrollbar pr-2">
        <table className="w-full text-left border-separate border-spacing-y-0">
          <thead className={`sticky top-0 z-10 ${isDarkMode ? 'bg-[#080808]' : 'bg-slate-50'}`}>
            <tr>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Posto / Emissor</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Bico / Abs</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Valor Total</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Pagamento</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Status</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Vol (L)</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>Data / Hora</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b text-right ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-slate-400 border-slate-200'}`}>COO / NSU</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDarkMode ? 'divide-[#1e1e1e]' : 'divide-slate-100'}`}>
            {sortedTransacoes.map((tx, idx) => {
              const isAprovada = tx.cupom.satXML?.includes('100') || (tx as any).statusAuditoria?.encerradoComSucesso || tx.extraInfo?.nProt;
              const isEven = idx % 2 === 0;
              
              return (
                <tr 
                  key={tx.idSessao} 
                  onClick={() => onSelecionarTransacao(tx.idSessao)}
                  className={`group cursor-pointer transition-all ${
                    isDarkMode 
                      ? (isEven ? 'bg-[#0A0A0A]' : 'bg-[#0D0D0D]') + ' hover:bg-white/5' 
                      : (isEven ? 'bg-[#FFFFFF]' : 'bg-slate-50/50') + ' hover:bg-slate-100/50'
                  }`}
                >
                  <td className="px-6 py-6">
                    <div className="flex items-center gap-3">
                       <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${isDarkMode ? 'border-white/5 text-[#555]' : 'border-slate-100 text-slate-300'}`}>
                          <MapPin size={14} />
                       </div>
                       <div>
                          <p className={`text-[10px] font-black uppercase truncate max-w-[150px] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                             {(tx.extraInfo as any)?.emissorNome || 'POSTO LUKOS'}
                          </p>
                          <p className={`text-[8px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-[#333]' : 'text-slate-400'}`}>Unidade {tx.unidade.slice(0, 10)}</p>
                       </div>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex flex-col">
                       <div className="flex items-center gap-2">
                          <Fuel size={12} className={isAprovada ? 'text-[#C1FF72]' : 'text-rose-500'} />
                          <span className={`text-[10px] font-black uppercase ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{tx.extraInfo?.combustivel?.slice(0, 10) || 'PROD'}</span>
                       </div>
                       <span className={`text-[9px] font-bold font-mono ${isDarkMode ? 'text-[#555]' : 'text-slate-400'}`}>ID: {(tx.extraInfo as any)?.idAbastecimento || '--'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <span className={`text-xs font-bold font-mono tabular-nums ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {(tx.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex flex-col">
                       <span className={`text-[10px] font-black uppercase tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {(tx.extraInfo as any)?.modalidade_pagamento || 'CARTÃO'}
                       </span>
                       <span className={`text-[8px] font-bold text-[#555] uppercase`}>
                          {(tx.extraInfo as any)?.bandeira || '---'}
                       </span>
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[8px] font-black uppercase tracking-widest ${
                      isAprovada 
                        ? (isDarkMode ? 'bg-[#C1FF72]/5 text-[#C1FF72]/80 border-[#C1FF72]/10' : 'bg-emerald-50 text-emerald-600/80 border-emerald-100')
                        : (isDarkMode ? 'bg-rose-500/5 text-rose-500/80 border-rose-500/10' : 'bg-rose-50 text-rose-600/80 border-rose-100')
                    }`}>
                      {isAprovada ? 'Aprovado' : 'Falha'}
                    </div>
                  </td>
                  <td className="px-6 py-6">
                    <span className={`text-[10px] font-bold tabular-nums ${isDarkMode ? 'text-[#888]' : 'text-slate-500'}`}>
                      {parseFloat(tx.extraInfo?.litros || '0').toFixed(3)} L
                    </span>
                  </td>
                  <td className="px-6 py-6">
                    <div className="flex flex-col">
                       <div className={`flex items-center gap-1 text-[10px] font-bold mb-0.5 tabular-nums ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {new Date(tx.timestamp).toLocaleDateString('pt-BR')}
                       </div>
                       <div className={`flex items-center gap-1 text-[9px] font-black uppercase tracking-widest tabular-nums ${isDarkMode ? 'text-[#555]' : 'text-slate-400'}`}>
                          {new Date(tx.timestamp).toLocaleTimeString('pt-BR')}
                       </div>
                    </div>
                  </td>
                  <td className="px-6 py-6 text-right">
                    <div className="flex flex-col">
                       <span className={`text-[10px] font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>#{tx.extraInfo?.cOO || '---'}</span>
                       <span className={`text-[8px] font-mono font-bold ${isDarkMode ? 'text-[#333]' : 'text-slate-400'}`}>{tx.extraInfo?.nsu || '---'}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
