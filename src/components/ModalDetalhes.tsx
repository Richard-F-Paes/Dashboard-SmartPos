import { X, Hash, Smartphone, CreditCard, ShieldCheck, FileText, Zap, Building2, Clock } from 'lucide-react';
import type { TransacaoERP } from '../types/transacao';
import { determinarStatus } from '../types/transacao';
import { VirtualReceipt } from './VirtualReceipt';

interface ModalDetalhesProps {
  transacao: TransacaoERP;
  onClose: () => void;
}

export function ModalDetalhes({ transacao, onClose }: ModalDetalhesProps) {
  const status = determinarStatus(transacao.cupom.satXML);
  
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 md:p-8">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-fade-in"
        onClick={onClose}
      />
      
      {/* Modal Container: Dashboard Card Style */}
      <div className="relative w-full max-w-5xl h-full max-h-[800px] bg-[#fdfdfd] rounded-4xl shadow-[0_20px_70px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col animate-scale-up border border-white">
        
        {/* Header - Simpler, like Dashboard */}
        <header className="px-10 py-8 border-b border-gray-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-5">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg ${
              status === 'aprovada' ? 'bg-emerald-500 shadow-emerald-100' : 
              status === 'rejeitada' ? 'bg-rose-500 shadow-rose-100' : 'bg-amber-500 shadow-amber-100'
            }`}>
              {status === 'aprovada' ? <ShieldCheck size={28} /> : status === 'rejeitada' ? <X size={28} /> : <Zap size={28} />}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Detalhes do Cupom</h2>
                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                  status === 'aprovada' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                  status === 'rejeitada' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                }`}>
                  {status === 'aprovada' ? 'Aprovado' : status === 'rejeitada' ? 'Rejeitada' : 'Pendente'}
                </span>
              </div>
              <p className="text-[11px] font-mono font-bold text-slate-400 mt-1 uppercase tracking-widest">SESSÃO: {transacao.idSessao}</p>
            </div>
          </div>
          
          <button 
            onClick={onClose}
            className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-all"
          >
            <X size={20} />
          </button>
        </header>

        {/* Content - Two Column Dashboard Style */}
        <div className="flex-1 overflow-y-auto p-10 bg-[#f9fafb]/50">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            
            {/* Left: Summary Cards */}
            <div className="space-y-6">
               <div className="grid grid-cols-2 gap-4">
                  <DetailCard icone={Building2} label="Unidade Operacional" value={transacao.unidade || 'Lukos Unidade'} />
                  <DetailCard icone={Smartphone} label="Terminal / PDV" value={transacao.extraInfo?.logic_number || 'PDV-01'} />
                  <DetailCard icone={Hash} label="NSU Pagamento" value={transacao.extraInfo?.nsu || 'Não Gerado'} />
                  <DetailCard icone={Clock} label="Horário" value={new Date(transacao.timestamp).toLocaleString()} />
               </div>

               {/* Financial Card */}
               <div className="p-8 rounded-4xl bg-white border border-gray-100 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resumo Financeiro</p>
                    <CreditCard size={16} className="text-slate-300" />
                  </div>
                  <div className="flex items-end justify-between border-b border-slate-50 pb-6 mb-6">
                    <div>
                      <h3 className="text-4xl font-black text-slate-900 tracking-tighter">
                        {(transacao.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tight">
                        {transacao.tEFInf.listHelper[0]?.Rede || 'DIRETO'} • {transacao.cupom.recebimentos.listHelper[0]?.formaPagamento || 'Cartão'}
                      </p>
                    </div>
                    <div className="text-right">
                       <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">CONFIRMADO</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Cupom ID</p>
                      <p className="text-xs font-mono font-bold text-slate-600">{(transacao as any).raw_data?.cupom_id || '---'}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Status Rede</p>
                      <p className="text-xs font-bold text-slate-600">ONLINE</p>
                    </div>
                  </div>
               </div>

               {/* Technical Error/Info if any */}
               {(transacao.extraInfo as any)?.motivoErro && (
                 <div className="p-6 rounded-3xl bg-rose-50 border border-rose-100 mb-6">
                    <div className="flex items-center gap-3 text-rose-600 mb-2">
                      <X size={16} />
                      <span className="text-[11px] font-black uppercase tracking-widest">Motivo da Rejeição</span>
                    </div>
                    <p className="text-xs font-bold text-rose-500">{(transacao.extraInfo as any).motivoErro}</p>
                 </div>
               )}

               {(transacao as any).raw_data?.erro && !(transacao.extraInfo as any)?.motivoErro && (
                 <div className="p-6 rounded-3xl bg-rose-50 border border-rose-100">
                    <div className="flex items-center gap-3 text-rose-600 mb-2">
                      <X size={16} />
                      <span className="text-[11px] font-black uppercase">Falha Detectada</span>
                    </div>
                    <p className="text-xs font-bold text-rose-500">{(transacao as any).raw_data.erro}</p>
                 </div>
               )}
            </div>

            {/* Right: Technical View / Receipt */}
            <div className="space-y-6">
               {/* Timeline style technical log summary */}
               <div className="p-8 rounded-4xl bg-white border border-gray-100 shadow-sm">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-8">Rastreabilidade Técnica</h3>
                  <div className="space-y-6 relative">
                    <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-slate-50" />
                    {(transacao.eventos || []).slice(-5).map((ev, i) => (
                      <div key={i} className="flex gap-4 relative">
                        <div className={`w-3.5 h-3.5 rounded-full border-2 border-white z-10 shrink-0 mt-0.5 ${
                          ev.status === 'erro' ? 'bg-rose-500 shadow-md shadow-rose-200' : 'bg-emerald-500 shadow-md shadow-emerald-200'
                        }`} />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-black text-slate-900 uppercase">{ev.identificacao}</span>
                            <span className="text-[9px] font-mono font-bold text-slate-300">{ev.timestamp}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-medium leading-relaxed truncate max-w-[300px]">{ev.mensagem}</p>
                        </div>
                      </div>
                    ))}
                  </div>
               </div>

               <div className="flex flex-col items-center">
                 <VirtualReceipt transacao={transacao} />
                 <div className="flex gap-3 w-full max-w-[320px] mt-6">
                    <button className="flex-1 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-200">Reimprimir</button>
                    <button className="w-14 h-14 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400"><FileText size={20} /></button>
                 </div>
               </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

function DetailCard({ icone: Icone, label, value }: { icone: any, label: string, value: string }) {
  return (
    <div className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center gap-2 mb-3">
        <Icone size={14} className="text-slate-300" />
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
      </div>
      <p className="text-xs font-black text-slate-900 truncate">{value}</p>
    </div>
  );
}
