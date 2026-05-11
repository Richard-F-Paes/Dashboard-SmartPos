import { TransacaoERP } from '../types/transacao';
import { 
  Printer, 
  X, 
  CheckCircle2, 
  Fuel, 
  CreditCard, 
  Hash, 
  Calendar, 
  Clock,
  User,
  MapPin,
  ShieldCheck
} from 'lucide-react';

interface ResumoImpressaoProps {
  transacao: TransacaoERP;
  onClose: () => void;
}

export function ResumoImpressao({ transacao, onClose }: ResumoImpressaoProps) {
  const handlePrint = async () => {
    try {
      const { supabase } = await import('../lib/supabase');
      await supabase.from('auditoria_acessos').insert({
        sessao_id: transacao.idSessao,
        acao: 'Impressão de Comprovante',
        usuario_email: 'auditor.sistema@lukos.com.br'
      });
    } catch (e) {
      console.error('Erro ao logar impressão:', e);
    }
    window.print();
  };

  const emissor = (transacao.extraInfo as any)?.emissorNome || 'POSTO LUKOS EMBAIXADOR';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-xl rounded-[3rem] shadow-[0_0_50px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col max-h-[95vh] relative print:shadow-none print:border-none print:max-h-none print:static">
        
        {/* Close Button - Hidden on Print */}
        <button 
          onClick={onClose}
          className="absolute right-8 top-8 w-12 h-12 flex items-center justify-center bg-slate-50 text-slate-400 rounded-full hover:bg-slate-100 transition-all print:hidden z-10"
        >
          <X size={24} />
        </button>

        <div className="flex-1 overflow-y-auto p-12 custom-scrollbar print:overflow-visible">
          
          {/* Header Section */}
          <div className="flex flex-col items-center text-center mb-12">
             <div className="w-20 h-20 bg-[#C1FF72] text-black rounded-3xl flex items-center justify-center mb-8 shadow-2xl shadow-[#C1FF72]/20 rotate-3">
                <ShieldCheck size={40} />
             </div>
             
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-2">Comprovante de Auditoria</p>
             <h2 className="text-3xl font-black text-slate-900 tracking-tighter mb-1 uppercase">{emissor}</h2>
             <p className="text-xs font-bold text-slate-500 mb-8 opacity-60 tracking-widest">SISTEMA FORENSE LUKOS • ERP INTEGRADO</p>
             
             <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent mb-10"></div>

             <div className="flex flex-col items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Valor da Operação</span>
                <span className="text-5xl font-black text-slate-900 tracking-tighter">
                   {(transacao.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
             </div>
          </div>

          {/* Details Grid */}
          <div className="space-y-10">
             <div className="grid grid-cols-2 gap-6">
                <div className="bg-slate-50/80 rounded-3xl p-6 border border-slate-100">
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Produto / Bico</p>
                   <div className="flex items-center gap-3">
                      <Fuel size={16} className="text-slate-400" />
                      <span className="text-sm font-black text-slate-900 uppercase">{transacao.extraInfo?.combustivel || 'PRODUTO'}</span>
                   </div>
                   <p className="text-xs font-bold text-slate-500 mt-1">Bico {(transacao.extraInfo as any)?.idAbastecimento || transacao.extraInfo?.bico || '--'}</p>
                </div>
                <div className="bg-slate-50/80 rounded-3xl p-6 border border-slate-100">
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Volume Entregue</p>
                   <div className="flex items-center gap-3">
                      <span className="text-xl font-black text-slate-900 tabular-nums">
                         {parseFloat(transacao.extraInfo?.litros || '0').toFixed(3)}
                      </span>
                      <span className="text-xs font-bold text-slate-400 uppercase">Litros</span>
                   </div>
                </div>
             </div>

             <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 blur-3xl rounded-full -mr-16 -mt-16"></div>
                <div className="flex justify-between items-center mb-6">
                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Dados de Escrituração</p>
                   <div className="px-3 py-1 bg-[#C1FF72] text-black rounded-full text-[8px] font-black uppercase">Sincronizado</div>
                </div>
                
                <div className="space-y-4">
                   <div className="flex justify-between">
                      <span className="text-xs font-bold text-slate-400 uppercase">NSU Financeiro</span>
                      <span className="text-xs font-black font-mono">{transacao.extraInfo?.nsu || '---'}</span>
                   </div>
                   <div className="flex justify-between">
                      <span className="text-xs font-bold text-slate-400 uppercase">Protocolo (nProt)</span>
                      <span className="text-xs font-black font-mono">{(transacao.extraInfo as any)?.nProt || '---'}</span>
                   </div>
                   <div className="pt-4 border-t border-white/10">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-2">Chave de Acesso NFC-e</span>
                      <span className="text-[10px] font-black font-mono text-[#C1FF72] break-all leading-tight">
                         {(transacao.extraInfo as any)?.chave_acesso || '---'}
                      </span>
                   </div>
                </div>
             </div>

             {/* Footer Meta */}
             <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest px-4">
                <div className="flex items-center gap-2">
                   <Calendar size={12} />
                   {new Date(transacao.timestamp).toLocaleDateString('pt-BR')}
                </div>
                <div className="flex items-center gap-2">
                   <Clock size={12} />
                   {new Date(transacao.timestamp).toLocaleTimeString('pt-BR')}
                </div>
                <div className="flex items-center gap-2">
                   <User size={12} />
                   {transacao.extraInfo?.funcionario || 'SISTEMA'}
                </div>
             </div>
          </div>
        </div>

        {/* Footer Actions - Hidden on Print */}
        <div className="p-10 border-t border-slate-100 bg-slate-50/50 flex gap-6 print:hidden">
           <button 
             onClick={onClose}
             className="flex-1 px-8 py-5 bg-white text-slate-500 rounded-3xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all border border-slate-200"
           >
             Fechar Visualização
           </button>
           <button 
             onClick={handlePrint}
             className="flex-1 px-8 py-5 bg-slate-900 text-white rounded-3xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-2xl shadow-slate-400 flex items-center justify-center gap-3"
           >
             <Printer size={18} />
             Confirmar Impressão
           </button>
        </div>

        {/* CSS for printing */}
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            .print-content, .print-content * {
              visibility: visible;
            }
            .print-content {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
