import { useMemo, useState } from 'react';
import type { TransacaoERP } from '../types/transacao';
import { Users, User, ShoppingBag, Fingerprint } from 'lucide-react';

interface PaginaClientesProps {
  transacoes: TransacaoERP[];
}

export function PaginaClientes({ transacoes }: PaginaClientesProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const clientesAgregados = useMemo(() => {
    const map = new Map<string, { id: string, nome: string, transacoes: number, total: number, ultimaCompra: string, identifid: string, placa?: string, km?: string }>();

    transacoes.forEach(tx => {
      // Tentar achar algum identificador de cliente
      const id = tx.cliente?.cpf || tx.idSessao.slice(0, 8); // Fallback pro ID da sessão se não tiver cliente
      const nome = tx.cliente?.nome || 'Consumidor Final';
      const valor = tx.valorTotal || 0;
      const placa = tx.cliente?.placa;
      const km = tx.cliente?.km;
      
      // Procurar "Identifid" ou algo similar nas mensagens
      let identifid = '-';
      (tx.eventos || []).forEach(ev => {
        if (ev.mensagem.toLowerCase().includes('identifid') || ev.mensagem.toLowerCase().includes('fidelidade')) {
          const match = ev.mensagem.match(/(?:identifid|fidelidade)[:=]\s*(\w+)/i);
          if (match) identifid = match[1];
        }
      });

      if (!map.has(id)) {
        map.set(id, { id, nome, transacoes: 0, total: 0, ultimaCompra: tx.timestamp, identifid, placa, km });
      }

      const item = map.get(id)!;
      item.transacoes += 1;
      item.total += valor;
      if (new Date(tx.timestamp) > new Date(item.ultimaCompra)) {
        item.ultimaCompra = tx.timestamp;
      }
      if (identifid !== '-') item.identifid = identifid;
      if (placa) item.placa = placa;
      if (km) item.km = km;
    });

    return Array.from(map.values());
  }, [transacoes]);

  const clientesFiltrados = useMemo(() => {
    if (!searchTerm) return clientesAgregados;
    const lower = searchTerm.toLowerCase();
    return clientesAgregados.filter(c => 
      c.nome.toLowerCase().includes(lower) || 
      c.id.toLowerCase().includes(lower) || 
      c.identifid.toLowerCase().includes(lower)
    );
  }, [clientesAgregados, searchTerm]);

  if (transacoes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-center bg-gray-50/50 rounded-4xl border border-dashed border-gray-200">
        <Users size={48} className="text-gray-300 mb-4" />
        <h3 className="text-lg font-bold text-gray-900">Nenhum cliente identificado</h3>
        <p className="text-sm text-gray-500">Importe logs para visualizar o comportamento de clientes e frotistas.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white border border-gray-100 p-6 rounded-4xl shadow-sm">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Base de Clientes</p>
          <p className="text-3xl font-black text-gray-900">{clientesAgregados.length}</p>
        </div>
        <div className="bg-white border border-gray-100 p-6 rounded-4xl shadow-sm">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Ticket Médio</p>
          <p className="text-3xl font-black text-gray-900">
            {(clientesAgregados.reduce((acc, c) => acc + c.total, 0) / clientesAgregados.length || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
        <div className="relative w-full max-w-md">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
            <User size={18} />
          </div>
          <input
            type="text"
            className="w-full pl-11 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold text-gray-900 focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all outline-none"
            placeholder="Buscar por nome, CPF ou Identificador..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="border border-gray-100 rounded-4xl overflow-hidden bg-white shadow-sm">
        <table className="table-container">
          <thead>
            <tr>
              <th className="table-header">Cliente</th>
              <th className="table-header">Identifid / Frota</th>
              <th className="table-header">Cupons</th>
              <th className="table-header">Última Operação</th>
              <th className="table-header text-right">Total Acumulado</th>
            </tr>
          </thead>
          <tbody>
            {clientesFiltrados.map((cli, i) => (
              <tr key={i} className="table-row">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-violet-100 text-violet-600 rounded-full flex items-center justify-center">
                      <User size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-900">{cli.nome}</span>
                      <span className="text-[10px] font-mono text-gray-400">{cli.id}</span>
                    </div>
                  </div>
                </td>
                <td className="table-cell">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <Fingerprint size={12} className="text-gray-400" />
                      <span className="font-mono font-bold text-[10px] text-gray-600 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                        {cli.identifid}
                      </span>
                    </div>
                    {cli.placa && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 uppercase">
                          🚗 {cli.placa}
                        </span>
                        {cli.km && <span className="text-[10px] font-bold text-gray-400">{cli.km} KM</span>}
                      </div>
                    )}
                  </div>
                </td>
                <td className="table-cell">
                   <div className="flex items-center gap-1">
                     <ShoppingBag size={14} className="text-gray-300" />
                     <span className="font-medium text-gray-700">{cli.transacoes}</span>
                   </div>
                </td>
                <td className="table-cell text-gray-500 text-sm">
                  {new Date(cli.ultimaCompra).toLocaleString('pt-BR')}
                </td>
                <td className="table-cell text-right font-black text-gray-900 text-lg">
                  {cli.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
