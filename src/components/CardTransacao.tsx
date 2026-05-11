import type { TransacaoERP } from '../types/transacao';
import { calcularValorTotal, determinarStatus, extrairCStat } from '../types/transacao';
import { CheckCircle2, Clock, XCircle, CreditCard, Banknote, Smartphone, AlertCircle } from 'lucide-react';

// ==========================================
// Componente: Card individual de transação
// ==========================================

interface CardTransacaoProps {
  transacao: TransacaoERP;
  selecionado: boolean;
  onClick: () => void;
  isDarkMode?: boolean;
}

const STATUS_BADGE = {
  aprovada: {
    label: 'Aprovada',
    className: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    Icone: CheckCircle2,
    iconCor: 'text-emerald-500',
  },
  pendente: {
    label: 'Pendente',
    className: 'bg-amber-50 text-amber-700 border border-amber-200',
    Icone: Clock,
    iconCor: 'text-amber-500',
  },
  rejeitada: {
    label: 'Rejeitada',
    className: 'bg-red-50 text-red-700 border border-red-200',
    Icone: XCircle,
    iconCor: 'text-red-500',
  },
  pendencia_fiscal: {
    label: 'Pendência Fiscal',
    className: 'bg-rose-50 text-rose-700 border border-rose-200',
    Icone: AlertCircle,
    iconCor: 'text-rose-500',
  },
} as const;

function getTipoIcone(tipo: string) {
  if (tipo.includes('CARTAO') || tipo.includes('CREDITO') || tipo.includes('DEBITO')) {
    return <CreditCard className="w-3 h-3" />;
  }
  if (tipo.includes('PIX')) {
    return <Smartphone className="w-3 h-3" />;
  }
  return <Banknote className="w-3 h-3" />;
}

function formatarHora(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function CardTransacao({ transacao, selecionado, onClick, isDarkMode = true }: CardTransacaoProps) {
  const status = determinarStatus(transacao.cupom?.satXML);
  const badge = STATUS_BADGE[status];
  const { Icone: BadgeIcone } = badge;
  const valorTotal = transacao.valorTotal || calcularValorTotal(
    transacao.cupom?.recebimentos?.listHelper?.filter(r => r.valorRecebido > 0) || []
  );
  const cStat = extrairCStat(transacao.cupom?.satXML);
  const primeiroPagamento = transacao.cupom?.recebimentos?.listHelper?.[0];
  const tef = transacao.tEFInf?.listHelper?.[0];
  const primeiroAbastecimento = transacao.eventos?.find(e => e.abastecimento)?.abastecimento;

  return (
    <article
      role="button"
      tabIndex={0}
      id={`card-transacao-${transacao.idSessao}`}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick()}
      aria-selected={selecionado}
      className={`
        w-full text-left px-5 py-5 rounded-3xl cursor-pointer
        transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-violet-50
        ${selecionado
          ? (isDarkMode ? 'bg-white/10 border-white/10 scale-[1.02] z-10' : 'bg-white border-slate-200 shadow-lg scale-[1.02] z-10')
          : (isDarkMode ? 'bg-[#121212] border-[#1e1e1e] hover:border-[#333] hover:translate-y-[-2px]' : 'bg-white border-slate-100 hover:border-slate-200 shadow-sm hover:translate-y-[-2px]')
        }
      `}
    >
      {/* Linha 1: ID + Hora + Unidade */}
      <div className="flex items-start justify-between mb-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <div className={`w-2 h-2 rounded-full ${status === 'aprovada' ? 'bg-emerald-500' : status === 'rejeitada' ? 'bg-rose-500' : 'bg-amber-500'} shadow-[0_0_8px_currentColor]`} />
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] truncate ${selecionado ? (isDarkMode ? 'text-white' : 'text-slate-900') : (isDarkMode ? 'text-slate-400' : 'text-slate-400')}`}>
              {transacao.unidade || 'Unidade Lukos'}
            </p>
          </div>
          <p className={`text-xs font-mono font-bold truncate mt-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            {transacao.idSessao}
          </p>
        </div>
        <span className={`text-[11px] font-mono font-bold shrink-0 ml-3 ${isDarkMode ? 'text-[#C1FF72]' : 'text-emerald-600'}`}>
          {formatarHora(transacao.timestamp)}
        </span>
      </div>

      {/* Linha 2: Valor + Badge */}
      <div className="flex items-end justify-between mb-5">
        <div>
          <p className={`text-[9px] font-black uppercase tracking-[0.2em] mb-1 ${isDarkMode ? 'text-[#555]' : 'text-slate-400'}`}>Transaction Value</p>
          <span className={`text-2xl font-black tracking-tighter ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            {formatarMoeda(valorTotal)}
          </span>
        </div>
        <span className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
          isDarkMode 
            ? 'bg-[#121212] border-[#1e1e1e] text-white' 
            : 'bg-slate-50 border-slate-100 text-slate-600'
        }`}>
          <BadgeIcone className="w-3 h-3" />
          {badge.label}
          {cStat && <span className="opacity-40">·{cStat}</span>}
        </span>
      </div>

      {/* Linha 3: Abastecimento / Identificação */}
      {(primeiroAbastecimento || tef) && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between transition-colors ${
          isDarkMode ? 'bg-[#080808] border-[#1e1e1e]' : 'bg-slate-50 border-slate-100'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-1.5 rounded-lg ${isDarkMode ? 'bg-[#121212] text-white' : 'bg-white text-slate-400 border border-slate-100'}`}>
              {getTipoIcone(primeiroPagamento?.tipo || 'CARTAO')}
            </div>
            <span className={`text-[11px] font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              {primeiroAbastecimento || (tef ? `${tef.bandeira} · ${tef.Rede}` : 'Venda de Balcão')}
            </span>
          </div>
          {tef?.NSU && (
            <span className={`text-[10px] font-mono font-bold ${isDarkMode ? 'text-[#C1FF72]' : 'text-emerald-600'}`}>
              #{tef.NSU}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
