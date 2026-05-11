import { useMemo, useState } from 'react';
import type { TransacaoERP } from '../types/transacao';
import { Package, Fuel, Zap, Search } from 'lucide-react';

interface PaginaProdutosProps {
  transacoes: TransacaoERP[];
}

export function PaginaProdutos({ transacoes }: PaginaProdutosProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const produtosAgregados = useMemo(() => {
    const map = new Map<string, { nome: string, bicos: Set<string>, volume: number, receita: number, transacoes: number }>();

    transacoes.forEach(tx => {
      const nome = tx.extraInfo?.combustivel || 'Produtos Diversos';
      const bico = tx.extraInfo?.bico || '-';
      const litros = parseFloat(tx.extraInfo?.litros || '0');
      const valor = tx.valorTotal || 0;

      if (!map.has(nome)) {
        map.set(nome, { nome, bicos: new Set(), volume: 0, receita: 0, transacoes: 0 });
      }

      const item = map.get(nome)!;
      item.bicos.add(bico);
      item.volume += litros;
      item.receita += valor;
      item.transacoes += 1;
    });

    return Array.from(map.values());
  }, [transacoes]);

  const produtosFiltrados = useMemo(() => {
    if (!searchTerm) return produtosAgregados;
    const lower = searchTerm.toLowerCase();
    return produtosAgregados.filter(p => 
      p.nome.toLowerCase().includes(lower) || 
      Array.from(p.bicos).some(b => b.includes(lower))
    );
  }, [produtosAgregados, searchTerm]);

  if (transacoes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center bg-gray-50/50 rounded-4xl border border-dashed border-gray-200">
        <Package size={48} className="text-gray-300 mb-4" />
        <h3 className="text-lg font-bold text-gray-900">Nenhum produto identificado</h3>
        <p className="text-sm text-gray-500">Importe logs para visualizar o catálogo de produtos e bicos.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
        <div className="relative w-full max-w-md">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            className="w-full pl-11 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold text-gray-900 focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all outline-none"
            placeholder="Buscar por produto, combustível ou número do bico..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {produtosFiltrados.map((prod, i) => (
          <div key={i} className="stat-card bg-white border border-gray-100 p-6 rounded-4xl shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center">
                <Fuel size={24} />
              </div>
              <div>
                <h4 className="text-lg font-bold text-gray-900">{prod.nome}</h4>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{prod.transacoes} Movimentações</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Volume Total</p>
                <p className="text-xl font-black text-gray-900">{prod.volume.toLocaleString('pt-BR')} <span className="text-xs text-gray-400">L</span></p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-700">
                <p className="text-[9px] font-black opacity-60 uppercase tracking-widest mb-1">Receita</p>
                <p className="text-xl font-black">{prod.receita.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-2">
              <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mr-2">Bicos:</span>
              {Array.from(prod.bicos).filter(b => b !== '-').map(bico => (
                <span key={bico} className="px-3 py-1 bg-white border border-gray-100 rounded-full text-[10px] font-black text-violet-600 shadow-sm">
                  #{bico}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-4xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-50">
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">PRODUTO / COMBUSTÍVEL</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">NOZZLES (BICOS)</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">TRANSAÇÕES</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">VOLUME (L)</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">RECEITA TOTAL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {produtosFiltrados.map((p, idx) => (
                <tr key={idx} className="hover:bg-slate-50/30 transition-all group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:text-violet-600 transition-colors">
                        <Zap size={18} />
                      </div>
                      <div>
                        <span className="text-sm font-black text-slate-900 block">{p.nome}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <div className="flex flex-wrap justify-center gap-1">
                      {Array.from(p.bicos).filter(b => b !== '-').map(b => (
                        <span key={b} className="text-[10px] font-mono font-bold text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                          #{b}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-center text-sm font-bold text-slate-600">
                    {p.transacoes}
                  </td>
                  <td className="px-8 py-6 text-center text-sm font-black text-slate-900">
                    {p.volume.toFixed(2)} L
                  </td>
                  <td className="px-8 py-6 text-right text-sm font-black text-slate-900">
                    {p.receita.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
