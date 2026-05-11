import { useState, useMemo, useEffect } from 'react';
import { Fuel, Activity, AlertTriangle } from 'lucide-react';
import type { TransacaoERP } from '../types/transacao';
import { determinarStatus } from '../types/transacao';

interface ListaTransacoesProps {
  transacoes: TransacaoERP[];
  onSelecionarTransacao: (id: string) => void;
  filtroStatus?: string;
  filtroValor?: string;
  termoPesquisa?: string;
  dataFiltro?: string;
  horaInicial?: string;
  horaFinal?: string;
  isDarkMode?: boolean;
}

export function ListaTransacoes({ 
  transacoes, 
  onSelecionarTransacao,
  filtroStatus,
  filtroValor,
  termoPesquisa,
  dataFiltro,
  horaInicial,
  horaFinal,
  isDarkMode = true,
}: ListaTransacoesProps) {
  
  const [currentPage, setCurrentPage] = useState(1);
  const [apenasFalhasBico, setApenasFalhasBico] = useState(false);
  const [apenasErrosCriticos, setApenasErrosCriticos] = useState(false);
  const [filtroPendenteCallback, setFiltroPendenteCallback] = useState(false);
  const [filtroOrfaos, setFiltroOrfaos] = useState(false);
  const itemsPerPage = 12;

  useEffect(() => {
    setCurrentPage(1);
  }, [filtroStatus, filtroValor, termoPesquisa, dataFiltro, horaInicial, horaFinal, apenasFalhasBico, apenasErrosCriticos, filtroPendenteCallback, filtroOrfaos]);

  const filtered = useMemo(() => {
    return transacoes.filter(tx => {
      // Filtro de Status
      if (filtroStatus && filtroStatus !== 'todos') {
        const status = determinarStatus(tx.cupom.satXML);
        if (filtroStatus === 'aprovados' && status !== 'aprovada') return false;
        if (filtroStatus === 'pendentes' && status !== 'pendente') return false;
        if (filtroStatus === 'cancelados' && status !== 'rejeitada') return false;
      }

      // Filtro de Falhas de Bico
      if (apenasFalhasBico && tx.extraInfo?.bico) {
        return false;
      }

      // Filtro de Erros Críticos
      if (apenasErrosCriticos) {
        const litrosVal = parseFloat(tx.extraInfo?.litros || '0');
        const status = determinarStatus(tx.cupom.satXML);
        if (!(litrosVal === 0 && status === 'aprovada')) return false;
      }

      // Filtro de Pendente Callback (Tem valor, sem NSU)
      if (filtroPendenteCallback) {
        if (!(tx.valorTotal && tx.valorTotal > 0 && !tx.extraInfo?.nsu)) return false;
      }

      // Filtro de Órfãos (Tem NSU, sem valor)
      if (filtroOrfaos) {
        if (!(tx.extraInfo?.nsu && (!tx.valorTotal || tx.valorTotal === 0))) return false;
      }

      // Filtro de Valor
      if (filtroValor && filtroValor !== 'todos') {
        if (filtroValor === 'com valor' && (tx.valorTotal || 0) === 0) return false;
        if (filtroValor === 'sem valor' && (tx.valorTotal || 0) > 0) return false;
      }

      // Filtro de Data e Hora
      if (!tx.timestamp) return true;
      const txDate = new Date(tx.timestamp);
      if (isNaN(txDate.getTime())) return true;

      const txDataISO = txDate.toISOString().split('T')[0];
      const txHora = txDate.getHours().toString().padStart(2, '0') + ':' + txDate.getMinutes().toString().padStart(2, '0');

      if (dataFiltro && txDataISO !== dataFiltro) return false;
      if (horaInicial && txHora < horaInicial) return false;
      if (horaFinal && txHora > horaFinal) return false;

      // Filtro de Pesquisa
      if (termoPesquisa) {
        const search = termoPesquisa.toLowerCase().trim();
        const nsu = tx.extraInfo?.nsu || tx.tEFInf?.listHelper?.[0]?.NSU || '';
        return (
          tx.idSessao.toLowerCase().includes(search) ||
          nsu.toLowerCase().includes(search) ||
          tx.extraInfo?.combustivel?.toLowerCase().includes(search) ||
          tx.extraInfo?.cupomId?.toLowerCase().includes(search) ||
          tx.extraInfo?.cOO?.toLowerCase().includes(search)
        );
      }

      return true;
    });
  }, [transacoes, filtroStatus, filtroValor, termoPesquisa, dataFiltro, horaInicial, horaFinal]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const currentItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (filtered.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-32 text-center rounded-[3rem] border border-dashed animate-in fade-in duration-500 ${
        isDarkMode ? 'bg-[#121212] border-[#1e1e1e]' : 'bg-white border-zinc-200 shadow-sm'
      }`}>
        <Activity size={48} className={`${isDarkMode ? 'text-[#333]' : 'text-zinc-200'} mb-6`} />
        <h3 className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>Nenhuma discrepância encontrada para este período</h3>
        <p className={`text-sm max-w-sm ${isDarkMode ? 'text-[#555]' : 'text-zinc-500'}`}>Tente ajustar seus filtros ou remover os termos de busca atuais.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 space-y-4">
      <div className="flex flex-wrap justify-end gap-6">
        <label className="flex items-center gap-2 cursor-pointer group">
          <div className={`relative w-8 h-4 rounded-full transition-colors ${
            apenasErrosCriticos ? 'bg-rose-500' : (isDarkMode ? 'bg-[#333]' : 'bg-slate-300')
          }`}>
            <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
              apenasErrosCriticos ? 'translate-x-4' : 'translate-x-0'
            }`} />
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest ${
            isDarkMode ? 'text-[#888] group-hover:text-white' : 'text-slate-500 group-hover:text-slate-900'
          }`}>
            Somente Erros Críticos
          </span>
          <input 
            type="checkbox" 
            className="hidden" 
            checked={apenasErrosCriticos}
            onChange={(e) => setApenasErrosCriticos(e.target.checked)}
          />
        </label>

        <label className="flex items-center gap-2 cursor-pointer group">
          <div className={`relative w-8 h-4 rounded-full transition-colors ${
            filtroPendenteCallback ? 'bg-amber-500' : (isDarkMode ? 'bg-[#333]' : 'bg-slate-300')
          }`}>
            <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
              filtroPendenteCallback ? 'translate-x-4' : 'translate-x-0'
            }`} />
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest ${
            isDarkMode ? 'text-[#888] group-hover:text-white' : 'text-slate-500 group-hover:text-slate-900'
          }`}>
            Pendente Callback
          </span>
          <input 
            type="checkbox" 
            className="hidden" 
            checked={filtroPendenteCallback}
            onChange={(e) => setFiltroPendenteCallback(e.target.checked)}
          />
        </label>

        <label className="flex items-center gap-2 cursor-pointer group">
          <div className={`relative w-8 h-4 rounded-full transition-colors ${
            filtroOrfaos ? 'bg-rose-500' : (isDarkMode ? 'bg-[#333]' : 'bg-slate-300')
          }`}>
            <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
              filtroOrfaos ? 'translate-x-4' : 'translate-x-0'
            }`} />
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest ${
            isDarkMode ? 'text-[#888] group-hover:text-white' : 'text-slate-500 group-hover:text-slate-900'
          }`}>
            Órfãos
          </span>
          <input 
            type="checkbox" 
            className="hidden" 
            checked={filtroOrfaos}
            onChange={(e) => setFiltroOrfaos(e.target.checked)}
          />
        </label>

        <label className="flex items-center gap-2 cursor-pointer group">
          <div className={`relative w-8 h-4 rounded-full transition-colors ${
            apenasFalhasBico ? 'bg-amber-500' : (isDarkMode ? 'bg-[#333]' : 'bg-slate-300')
          }`}>
            <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
              apenasFalhasBico ? 'translate-x-4' : 'translate-x-0'
            }`} />
          </div>
          <span className={`text-[10px] font-black uppercase tracking-widest ${
            isDarkMode ? 'text-[#888] group-hover:text-white' : 'text-slate-500 group-hover:text-slate-900'
          }`}>
            Mostrar apenas falhas de bico
          </span>
          <input 
            type="checkbox" 
            className="hidden" 
            checked={apenasFalhasBico}
            onChange={(e) => setApenasFalhasBico(e.target.checked)}
          />
        </label>
      </div>
      <div className="flex-1 overflow-visible">
        <table className="w-full text-left border-separate border-spacing-y-0">
          <thead>
            <tr>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>Status</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>Bico / Produto</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>Status Bomba</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>NSU / ID</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>Volume (L)</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>Data / Hora</th>
              <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest border-b text-right ${isDarkMode ? 'text-[#555] border-[#1e1e1e]' : 'text-zinc-400 border-zinc-200'}`}>Valor Total</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDarkMode ? 'divide-[#1e1e1e]' : 'divide-zinc-200'}`}>
            {currentItems.map((tx, idx) => {
              let status = determinarStatus(tx.cupom.satXML) as string;
              if (status === 'pendente' && tx.timestamp) {
                const diffHoras = (new Date().getTime() - new Date(tx.timestamp).getTime()) / (1000 * 60 * 60);
                if (diffHoras > 24) status = 'erro conciliação';
              }
              const isEven = idx % 2 === 0;
              const statusBomba = (tx.extraInfo as any)?.statusBomba || 'Desconhecido';
              
              // State Desync: Banco aprovou (tem NSU), mas sistema rejeitou (volume zero ou erro hardware)
              const estornoRequerido = status === 'rejeitada' && !!tx.extraInfo?.nsu;
              
              const isPendenteCallback = tx.valorTotal && tx.valorTotal > 0 && !tx.extraInfo?.nsu;
              const isOrfao = tx.extraInfo?.nsu && (!tx.valorTotal || tx.valorTotal === 0);
              
              const idIntent = (tx.extraInfo as any)?.idAutomacaoIntent;
              const idFinal = (tx.extraInfo as any)?.idAutomacaoFinal;
              const temDissonanciaId = idIntent && idFinal && idIntent !== idFinal;
              
              const encIni = (tx.extraInfo as any)?.encerranteInicial;
              const encFin = (tx.extraInfo as any)?.encerranteFinal;
              const amnesiaEncerrante = encIni && (encIni.includes('000000.00') || parseFloat(encIni) === 0) && 
                                       encFin && (encFin.includes('000000.00') || parseFloat(encFin) === 0);

              let insetShadow = '';
              if (isOrfao) insetShadow = 'shadow-[inset_4px_0_0_#f43f5e]';
              else if (isPendenteCallback) insetShadow = 'shadow-[inset_4px_0_0_#f59e0b]';
              else if (temDissonanciaId) insetShadow = 'shadow-[inset_4px_0_0_#3b82f6]'; // Azul para roteamento

              return (
                <tr 
                  key={tx.idSessao} 
                  onClick={() => onSelecionarTransacao(tx.idSessao)}
                  className={`group cursor-pointer transition-all ${
                    isDarkMode 
                      ? (isEven ? 'bg-[#0A0A0A]' : 'bg-[#0D0D0D]') + ' hover:bg-white/5' 
                      : (isEven ? 'bg-[#FFFFFF]' : 'bg-[#F1F5F9]/50') + ' hover:bg-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.1)]'
                  }`}
                >
                  <td className={`px-6 py-5 ${insetShadow}`}>
                    <div className="flex flex-col gap-1">
                      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-widest ${
                        status === 'aprovada' 
                          ? (isDarkMode ? 'bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/20' : 'bg-violet-50 text-violet-600 border-violet-100')
                          : (status === 'rejeitada' || status === 'erro conciliação')
                          ? (isDarkMode ? 'bg-rose-500/5 text-rose-500/80 border-rose-500/20 shadow-[0_0_10px_rgba(244,63,94,0.3)]' : 'bg-rose-50 text-rose-600 border-rose-200 shadow-sm')
                          : (isDarkMode ? 'bg-amber-500/5 text-amber-500/80 border-amber-500/10' : 'bg-amber-50 text-amber-600 border-amber-100')
                      }`}>
                        <Activity size={10} />
                        {status}
                      </div>
                      
                      {tx.eventos?.some(e => e.identificacao === 'Motor Reconciliação' || e.identificacao === 'Handshake') && (
                        <div className="text-[7px] font-black text-emerald-500 uppercase tracking-tighter bg-emerald-500/5 px-1 rounded-sm border border-emerald-500/20 w-fit mt-1">
                          RECONCILIADA
                        </div>
                      )}

                      {estornoRequerido && (
                        <div className="flex flex-col gap-0.5 animate-in slide-in-from-left-2 duration-300">
                          <div className="text-[8px] font-black text-rose-500 uppercase tracking-tighter flex items-center gap-1">
                            <AlertTriangle size={8} /> State Desync Detectado
                          </div>
                          <div className="text-[8px] font-black bg-rose-500 text-white px-1.5 py-0.5 rounded-sm uppercase inline-block self-start">
                            Estorno Requerido
                          </div>
                        </div>
                      )}
                      {temDissonanciaId && (
                        <div className="text-[7px] font-black text-blue-500 uppercase tracking-tighter mt-1 bg-blue-500/5 px-1 rounded-sm border border-blue-500/20">
                          Falha de Roteamento (ID {idIntent} != {idFinal})
                        </div>
                      )}
                      {amnesiaEncerrante && (
                        <div className="text-[7px] font-black text-amber-600 uppercase tracking-tighter mt-1 bg-amber-500/5 px-1 rounded-sm border border-amber-500/20">
                          Amnésia de Encerrante
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                       <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
                         isDarkMode 
                           ? 'bg-[#1E1E1E] border-[#333] text-[#A855F7]' 
                           : 'bg-white border-zinc-200 text-zinc-400 group-hover:text-violet-600 shadow-sm'
                       }`}>
                          <Fuel size={14} />
                       </div>
                       <div>
                          {(() => {
                            const produtoRaw = tx.extraInfo?.combustivel || 'Produtos';
                            let produtoNome = produtoRaw;
                            try {
                              if (typeof produtoRaw === 'string' && produtoRaw.trim().startsWith('{')) {
                                const obj = JSON.parse(produtoRaw);
                                produtoNome = obj.name || Object.keys(obj)[0] || produtoRaw;
                              }
                            } catch (e) {}
                            return <p className={`text-xs font-bold uppercase tracking-tight truncate max-w-[150px] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{produtoNome}</p>;
                          })()}
                          {tx.extraInfo?.bico ? (
                            <p className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-[#555]' : 'text-zinc-500'}`}>Bico {tx.extraInfo.bico}</p>
                          ) : (
                            <p className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1 mt-0.5 ${isDarkMode ? 'text-amber-500/80' : 'text-amber-600'}`}>
                              <AlertTriangle size={9} /> Falha de Vínculo Local
                            </p>
                          )}
                          {tx.extraInfo?.cupomId && (
                             <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${isDarkMode ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-purple-50 text-purple-600 border border-purple-200'}`}>
                               Cupom
                             </span>
                          )}
                       </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase ${
                      statusBomba === 'Finalizado' 
                        ? (isDarkMode ? 'text-emerald-500' : 'text-emerald-600')
                        : (isDarkMode ? 'text-rose-500' : 'text-rose-600')
                    }`}>
                      {statusBomba}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-0.5">
                       <span className={`text-[10px] font-mono font-bold tabular-nums ${isDarkMode ? 'text-[#888]' : 'text-zinc-600'}`}>
                         {tx.extraInfo?.nsu || '---'}
                       </span>
                       <span className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-[#333]' : 'text-zinc-400'}`}>
                         ID {tx.extraInfo?.idAbastecimento || '---'} | COO {tx.extraInfo?.cupomId || '---'}
                       </span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    {(() => {
                      const litrosVal = parseFloat(tx.extraInfo?.litros || '0');
                      const volumeZeroFail = litrosVal === 0 && status === 'rejeitada';
                      return (
                        <span className={`text-sm font-bold tabular-nums transition-colors ${
                          volumeZeroFail 
                            ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]' 
                            : (isDarkMode ? 'text-[#888]' : 'text-zinc-500')
                        }`}>
                          {litrosVal.toFixed(4)} L
                        </span>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col">
                       <div className={`flex items-center gap-1.5 text-[11px] font-bold mb-0.5 tabular-nums ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {new Date(tx.timestamp).toLocaleDateString('pt-BR')}
                       </div>
                       <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-[#333]' : 'text-zinc-400'}`}>
                          {new Date(tx.timestamp).toLocaleTimeString('pt-BR')}
                       </div>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <span className={`text-sm font-black tabular-nums transition-colors ${
                      isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}>
                      {(tx.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-10">
        <p className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-[#333]' : 'text-zinc-400'}`}>
          Sessão {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filtered.length)} de {filtered.length}
        </p>
        
        <div className="flex items-center gap-4">
          <button 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            className={`p-3 border rounded-2xl disabled:opacity-20 transition-all active:scale-90 ${
              isDarkMode ? 'bg-[#121212] border-[#1e1e1e] text-[#555] hover:text-white' : 'bg-white border-zinc-200 text-zinc-600 hover:text-zinc-900 shadow-sm'
            }`}
          >
            Anterior
          </button>
          
          <div className="flex gap-2">
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center text-[11px] font-black transition-all ${
                    currentPage === pageNum 
                    ? (isDarkMode ? 'bg-[#A855F7] text-white shadow-xl shadow-[#A855F7]/20' : 'bg-violet-600 text-white shadow-xl shadow-violet-600/20')
                    : (isDarkMode ? 'bg-[#121212] border border-[#1e1e1e] text-[#555] hover:bg-white/5' : 'bg-white border border-zinc-200 text-zinc-400 hover:bg-zinc-50 shadow-sm')
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button 
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            className={`p-3 border rounded-2xl disabled:opacity-20 transition-all active:scale-90 ${
              isDarkMode ? 'bg-[#121212] border-[#1e1e1e] text-[#555] hover:text-white' : 'bg-white border-zinc-200 text-zinc-600 hover:text-zinc-900 shadow-sm'
            }`}
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  );
}
