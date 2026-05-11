import { useMemo } from 'react';
import type { TransacaoERP } from '../types/transacao';
import { AlertTriangle, CheckCircle2, ShieldAlert, CreditCard, Receipt, ArrowRight } from 'lucide-react';

interface PaginaConciliacaoProps {
  transacoes: TransacaoERP[];
}

export function PaginaConciliacao({ transacoes }: PaginaConciliacaoProps) {
  const divergencias = useMemo(() => {
    return transacoes.map(tx => {
      const valorFiscal = tx.valorTotal || 0;
      const valorFinanceiro = parseFloat(tx.extraInfo?.valorRecebido || tx.valorTotal?.toString() || '0');
      const temChave = !!tx.extraInfo?.chaveNFCe || (!!tx.cupom?.satXML && tx.cupom.satXML.length > 20);
      const statusFiscal = tx.cupom?.satXML;
      
      const erros: string[] = [];
      let gravidade: 'low' | 'medium' | 'high' = 'low';

      // 1. Diferença de Valor
      if (Math.abs(valorFiscal - valorFinanceiro) > 0.01) {
        erros.push(`Divergência de Valor: Fiscal (R$ ${valorFiscal.toFixed(2)}) vs TEF (R$ ${valorFinanceiro.toFixed(2)})`);
        gravidade = 'high';
      }

      // 2. Pagamento sem Nota
      if (!temChave && valorFinanceiro > 0) {
        erros.push('Pagamento aprovado no TEF, mas sem Chave NFC-e gerada.');
        if (gravidade !== 'high') gravidade = 'medium';
      }

      // 3. Rejeição SEFAZ com Pagamento
      if (statusFiscal?.includes('Rejeição') || (tx.extraInfo?.cstat_sefaz && tx.extraInfo.cstat_sefaz !== 100)) {
        erros.push(`Nota Rejeitada pela SEFAZ (cStat: ${tx.extraInfo?.cstat_sefaz || '?'}) com pagamento vinculado.`);
        gravidade = 'high';
      }

      return {
        ...tx,
        errosConciliacao: erros,
        gravidade,
        valorFinanceiro,
        valorFiscal
      };
    }).filter(d => d.errosConciliacao.length > 0);
  }, [transacoes]);

  const stats = useMemo(() => {
    return {
      totalDivergencias: divergencias.length,
      altoRisco: divergencias.filter(d => d.gravidade === 'high').length,
      valorEmRisco: divergencias.reduce((acc, d) => acc + d.valorFinanceiro, 0)
    };
  }, [divergencias]);

  if (transacoes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center bg-gray-50/50 rounded-4xl border border-dashed border-gray-200">
        <CheckCircle2 size={48} className="text-emerald-300 mb-4" />
        <h3 className="text-lg font-bold text-gray-900">Tudo em conformidade</h3>
        <p className="text-sm text-gray-500">Importe logs para iniciar o batimento automático de transações.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Stats Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-100 p-6 rounded-4xl shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <AlertTriangle size={20} />
            </div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Divergências Detectadas</p>
          </div>
          <p className="text-3xl font-black text-gray-900">{stats.totalDivergencias}</p>
        </div>

        <div className="bg-rose-50 border border-rose-100 p-6 rounded-4xl shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-rose-500 text-white rounded-xl">
              <ShieldAlert size={20} />
            </div>
            <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest">Alto Risco / Quebra</p>
          </div>
          <p className="text-3xl font-black text-rose-600">{stats.altoRisco}</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-4xl shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-slate-800 text-emerald-400 rounded-xl">
              <CreditCard size={20} />
            </div>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Valor Total em Risco</p>
          </div>
          <p className="text-3xl font-black text-white">
            {stats.valorEmRisco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
        </div>
      </div>

      {/* Lista de Divergências */}
      <div className="bg-white rounded-4xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-gray-50 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Relatório de Inconformidades</h3>
            <p className="text-xs text-slate-400 font-medium">Cruzamento automático entre TEF vs Fiscal</p>
          </div>
          <button className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-[10px] font-black text-slate-600 uppercase hover:bg-slate-50 transition-colors">
            Exportar Laudo Forense
          </button>
        </div>

        <div className="divide-y divide-gray-50">
          {divergencias.length > 0 ? (
            divergencias.map((div, i) => (
              <div key={i} className="p-6 hover:bg-slate-50/50 transition-colors group">
                <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                  {/* Identificação */}
                  <div className="w-full lg:w-64">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`w-2 h-2 rounded-full ${div.gravidade === 'high' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sessão {div.idSessao.slice(0,8)}</span>
                    </div>
                    <p className="font-bold text-slate-900 truncate">{div.unidade}</p>
                    <p className="text-[10px] font-mono text-slate-400">
                      {div.timestamp ? new Date(div.timestamp).toLocaleString('pt-BR') : '---'}
                    </p>
                  </div>

                  {/* Fluxo de Conciliação */}
                  <div className="flex-1 flex items-center justify-center gap-8 py-4 px-6 bg-gray-50 rounded-3xl border border-gray-100">
                    <div className="text-center">
                      <div className="flex items-center gap-2 justify-center text-slate-400 mb-1">
                        <CreditCard size={14} />
                        <span className="text-[9px] font-black uppercase">Financeiro</span>
                      </div>
                      <p className="text-sm font-black text-slate-900">R$ {div.valorFinanceiro.toFixed(2)}</p>
                    </div>
                    
                    <ArrowRight size={16} className="text-slate-300" />

                    <div className="text-center">
                      <div className="flex items-center gap-2 justify-center text-slate-400 mb-1">
                        <Receipt size={14} />
                        <span className="text-[9px] font-black uppercase">Fiscal</span>
                      </div>
                      <p className={`text-sm font-black ${Math.abs(div.valorFiscal - div.valorFinanceiro) > 0.01 ? 'text-rose-500' : 'text-slate-900'}`}>
                        R$ {div.valorFiscal.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Alertas */}
                  <div className="w-full lg:w-80">
                    <div className="space-y-2">
                      {div.errosConciliacao.map((err, idx) => (
                        <div key={idx} className={`p-2 rounded-xl border flex items-start gap-2 ${div.gravidade === 'high' ? 'bg-rose-50/50 border-rose-100 text-rose-700' : 'bg-amber-50/50 border-amber-100 text-amber-700'}`}>
                          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                          <span className="text-[11px] font-bold leading-tight">{err}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-20 text-center">
              <CheckCircle2 size={40} className="text-emerald-500/20 mx-auto mb-4" />
              <p className="text-sm font-bold text-slate-500">Nenhuma divergência encontrada nos dados atuais</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
