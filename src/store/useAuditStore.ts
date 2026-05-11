import { create } from 'zustand';
import { TransacaoERP } from '../types/transacao';

interface AuditState {
  transacoes: TransacaoERP[];
  setTransacoes: (update: TransacaoERP[] | ((prev: TransacaoERP[]) => TransacaoERP[])) => void;
  updateTransacao: (idSessao: string, data: Partial<TransacaoERP>) => void;
  getAprovadasCompletas: () => TransacaoERP[];
}

export const useAuditStore = create<AuditState>((set, get) => ({
  transacoes: [],
  setTransacoes: (update) => set((state) => ({
    transacoes: typeof update === 'function' ? update(state.transacoes) : update
  })),
  updateTransacao: (idSessao, data) => set((state) => ({
    transacoes: state.transacoes.map((t) => 
      t.idSessao === idSessao ? { ...t, ...data } : t
    )
  })),
  getAprovadasCompletas: () => {
    return get().transacoes.filter(t => 
      t.statusAuditoria?.encerradoComSucesso && 
      t.extraInfo?.nsu && 
      t.extraInfo?.bico && 
      t.extraInfo?.litros &&
      t.extraInfo?.litros !== '0'
    );
  }
}));
