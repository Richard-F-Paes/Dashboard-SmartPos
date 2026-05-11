import { Zap } from 'lucide-react';
import type { TransacaoERP } from '../types/transacao';

interface VirtualReceiptProps {
  transacao: TransacaoERP;
}

export function VirtualReceipt({ transacao }: VirtualReceiptProps) {
  const valorTotal = transacao.valorTotal || transacao.cupom.recebimentos.listHelper.reduce((acc, r) => acc + r.valorRecebido, 0);
  const tef = transacao.tEFInf.listHelper[0];

  return (
    <div className="relative group perspective-1000">
      {/* Background Glow */}
      <div className="absolute -inset-4 bg-linear-to-br from-violet-600/5 to-indigo-600/5 rounded-4xl blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
      
      {/* Ticket Body */}
      <div className="relative w-80 bg-white rounded-4xl shadow-2xl shadow-slate-200 overflow-hidden border border-slate-100">
        {/* Serrated Top Aesthetic */}
        <div className="h-4 bg-slate-50 flex items-center justify-around px-2">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full bg-white -mt-2 shadow-inner" />
          ))}
        </div>

        <div className="p-8">
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-linear-to-br from-violet-600 to-indigo-700 rounded-2xl flex items-center justify-center mb-4 shadow-xl shadow-violet-100">
              <Zap className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Lukos Secure Pay</h3>
            <div className="h-px w-12 bg-slate-100 my-4" />
          </div>

          {/* Main Data */}
          <div className="space-y-6 mb-8">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ID da Transação</span>
              <span className="text-[10px] font-mono font-bold text-slate-900 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">#{transacao.idSessao.slice(-8).toUpperCase()}</span>
            </div>
            
            <div className="flex justify-between items-end border-b border-dashed border-slate-100 pb-6">
              <div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-1">Valor Final</span>
                <span className="text-3xl font-black text-slate-900 tracking-tighter">
                  {valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">APROVADO</span>
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-y-6 gap-x-4 mb-10">
            <ReceiptItem label="Estabelecimento" value={transacao.unidade || 'Lukos Hub'} />
            <ReceiptItem label="Operador" value={transacao.dispositivo || 'Sistema'} />
            <ReceiptItem label="Rede" value={tef?.Rede || 'Direto'} />
            <ReceiptItem label="Cartão" value={tef?.bandeira || 'Digital'} />
          </div>

          {/* QR Code Mock */}
          <div className="flex flex-col items-center">
            <div className="w-24 h-24 bg-white p-2 rounded-2xl shadow-xl border border-slate-100 hover:scale-105 transition-transform cursor-help">
              <div className="w-full h-full bg-slate-50 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-200">
                <span className="text-[10px] font-bold text-slate-300">QR-PAY</span>
              </div>
            </div>
            <p className="text-[8px] font-black text-slate-300 uppercase tracking-[0.5em] mt-6">Autenticação Verificada</p>
          </div>
        </div>

        {/* Serrated Base */}
        <div className="h-4 bg-slate-50 flex items-center justify-around px-2">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full bg-white -mb-2 shadow-inner" />
          ))}
        </div>
      </div>
    </div>
  );
}

function ReceiptItem({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">{label}</span>
      <span className="text-[10px] font-bold text-slate-900 truncate block">{value}</span>
    </div>
  );
}
