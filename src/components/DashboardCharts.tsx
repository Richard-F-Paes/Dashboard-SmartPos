import { useMemo } from 'react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { AlertCircle, Terminal, CheckCircle, Zap } from 'lucide-react';
import { TransacaoERP } from '../types/transacao';

interface DashboardChartsProps {
  transacoes: TransacaoERP[];
  dataFiltro?: string;
  horaInicial?: string;
  horaFinal?: string;
  isDarkMode?: boolean;
}

export function DashboardCharts({ 
  transacoes, 
  dataFiltro, 
  horaInicial, 
  horaFinal,
  isDarkMode: _isDarkMode = true 
}: DashboardChartsProps) {
  
  const filteredTransacoes = useMemo(() => {
    return transacoes.filter(tx => {
      if (!tx.timestamp) return false;
      const txDate = new Date(tx.timestamp);
      if (isNaN(txDate.getTime())) return false;

      const txDataISO = txDate.toISOString().split('T')[0];
      const txHora = txDate.getHours().toString().padStart(2, '0') + ':' + txDate.getMinutes().toString().padStart(2, '0');

      if (dataFiltro && txDataISO !== dataFiltro) return false;
      if (horaInicial && txHora < horaInicial) return false;
      if (horaFinal && txHora > horaFinal) return false;
      return true;
    });
  }, [transacoes, dataFiltro, horaInicial, horaFinal]);

  // 1. Vendas por Hora
  const hourlyData = useMemo(() => {
    const hours: Record<string, { hour: string, total: number, count: number }> = {};
    for (let i = 0; i < 24; i++) {
      const h = i.toString().padStart(2, '0') + ':00';
      hours[h] = { hour: h, total: 0, count: 0 };
    }

    filteredTransacoes.forEach(tx => {
      const date = new Date(tx.timestamp);
      const h = date.getHours().toString().padStart(2, '0') + ':00';
      if (hours[h]) {
        hours[h].total += tx.valorTotal || 0;
        hours[h].count += 1;
      }
    });

    return Object.values(hours);
  }, [filteredTransacoes]);

  // 2. Mix de Produtos (Combustíveis)
  const productData = useMemo(() => {
    const products: Record<string, number> = {};
    filteredTransacoes.forEach(tx => {
      const prod = tx.extraInfo?.combustivel || 'Outros';
      products[prod] = (products[prod] || 0) + (tx.valorTotal || 0);
    });
    return Object.entries(products)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredTransacoes]);

  // 3. Pagamentos por Modalidade
  const modalityData = useMemo(() => {
    const modalities: Record<string, number> = {};
    filteredTransacoes.forEach(tx => {
      const mod = tx.extraInfo?.modalidade_pagamento || tx.extraInfo?.modalidade || 'Outros';
      modalities[mod] = (modalities[mod] || 0) + (tx.valorTotal || 0);
    });
    return Object.entries(modalities)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTransacoes]);

  // 4. Performance por Frentista
  const frentistaData = useMemo(() => {
    const frentistas: Record<string, number> = {};
    filteredTransacoes.forEach(tx => {
      const func = tx.extraInfo?.funcionario || 'Sistema';
      frentistas[func] = (frentistas[func] || 0) + (tx.valorTotal || 0);
    });
    return Object.entries(frentistas)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [filteredTransacoes]);

  // 3. Performance por Unidade
  // unitData removido por não estar em uso direto no template (ou apenas para suprimir erro se for usado depois)
  
  // 4. Integridade de Transações (Lógica Forense SEFAZ)
  const integrityData = useMemo(() => {
    const aprovadas = filteredTransacoes.filter((tx: TransacaoERP) => 
      tx.cupom.satXML?.includes('100') || 
      (tx.extraInfo as any)?.referencia || 
      (tx.extraInfo as any)?.nProt
    ).length;
    
    const rejeitadas = filteredTransacoes.filter((tx: TransacaoERP) => 
      (tx.cupom.satXML?.includes('error') || 
      (tx.cupom.satXML?.includes('cStat') && !tx.cupom.satXML?.includes('100'))) &&
      !((tx.extraInfo as any)?.nProt)
    ).length;
    
    return [
      { name: 'Aprovadas / Conciliadas', value: aprovadas, color: '#10b981' },
      { name: 'Falhas Reais', value: rejeitadas, color: '#f43f5e' }
    ];
  }, [filteredTransacoes]);

  // 4.5 Taxa de Reconciliação Forense
  const forensicHealth = useMemo(() => {
    const total = filteredTransacoes.length;
    if (total === 0) return 0;
    const reconciliadas = filteredTransacoes.filter(tx => 
      tx.eventos?.some(e => e.identificacao === 'Motor Reconciliação' || e.identificacao === 'Handshake')
    ).length;
    return (reconciliadas / total) * 100;
  }, [filteredTransacoes]);

  // 5. Incidentes Críticos
  const incidentes = useMemo(() => {
    return filteredTransacoes
      .filter((tx: TransacaoERP) => tx.statusAuditoria?.teveBloqueioFiscal || tx.eventos?.some((e) => e.status === 'erro'))
      .map((tx: TransacaoERP) => ({
        ...tx,
        erroPrincipal: tx.statusAuditoria?.teveBloqueioFiscal ? 'Bloqueio Fiscal detectado' : tx.eventos?.find((e) => e.status === 'erro')?.mensagem || 'Erro de processamento'
      }))
      .slice(0, 4);
  }, [filteredTransacoes]);

  const COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#3b82f6', '#ef4444'];

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Vendas por Hora */}
        <div className="lg:col-span-2 bg-white p-8 rounded-4xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Fluxo de Vendas</h3>
              <p className="text-xs text-slate-400 font-medium">Volume financeiro capturado por hora</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-violet-50 rounded-lg">
              <div className="w-2 h-2 bg-violet-600 rounded-full animate-pulse" />
              <span className="text-[10px] font-black text-violet-600 uppercase">Hoje</span>
            </div>
          </div>
          
          <div className="h-[300px] w-full bg-gradient-to-b from-zinc-50/50 to-zinc-100/50 rounded-2xl p-4 border border-zinc-100/50">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#52525b', fontWeight: 'bold'}} interval={2} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#52525b', fontWeight: 'bold'}} tickFormatter={(v) => `R$ ${v}`} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }} />
                <Area type="monotone" dataKey="total" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mix de Combustíveis */}
        <div className="bg-white p-8 rounded-4xl border border-gray-100 shadow-sm flex flex-col">
          <div className="mb-8">
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Mix de Produtos</h3>
            <p className="text-xs text-slate-400 font-medium">Distribuição por combustível</p>
          </div>
          
          <div className="flex-1 flex flex-col justify-center">
            <div className="h-[200px] w-full relative">
              {productData.some((p: any) => p.value > 0) ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={productData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                        {productData.map((_entry: { name: string, value: number }, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <Zap size={24} className="text-violet-600 mb-1" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total</span>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 bg-zinc-50/50 rounded-2xl border border-zinc-200 border-dashed">
                  <Zap size={28} className="text-zinc-300 mb-3" />
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-relaxed">Aguardando dados<br/>de abastecimento</span>
                </div>
              )}
            </div>
            
            {productData.some((p: any) => p.value > 0) && (
              <div className="mt-6 space-y-3">
                {productData.slice(0, 4).map((item: any, i: number) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-[11px] font-bold text-slate-600 truncate max-w-[120px]">{item.name}</span>
                    </div>
                    <span className="text-[11px] font-black text-slate-900">
                      {((item.value / (productData.reduce((a: number, b: any) => a + (b.value || 0), 0) || 1)) * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Forensic Health Bar */}
      <div className="bg-white p-6 rounded-4xl border border-gray-100 shadow-sm overflow-hidden relative group">
         <div className="flex items-center justify-between mb-4">
            <div>
               <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Saúde da Reconciliação</h3>
               <p className="text-[10px] text-slate-400 font-bold uppercase">Eficiência do Motor de Join Multi-Arquivo</p>
            </div>
            <span className="text-xl font-black text-violet-600">{forensicHealth.toFixed(1)}%</span>
         </div>
         <div className="w-full h-3 bg-slate-50 rounded-full border border-slate-100 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 transition-all duration-1000 ease-out"
              style={{ width: `${forensicHealth}%` }}
            />
         </div>
         <div className="flex justify-between mt-2">
            <span className="text-[8px] font-black text-slate-300 uppercase">Fragmentação Máxima</span>
            <span className="text-[8px] font-black text-emerald-500 uppercase">Integridade Forense</span>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pagamentos por Modalidade */}
        <div className="bg-white p-8 rounded-4xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 tracking-tight mb-2">Pagamentos</h3>
          <p className="text-xs text-slate-400 font-medium mb-6">Volume por modalidade</p>
          
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={modalityData} innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                  {modalityData.map((_entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 space-y-2">
            {modalityData.map((m, i) => (
              <div key={i} className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-500 uppercase">{m.name}</span>
                <span className="font-black text-slate-900">{m.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Performance de Equipe */}
        <div className="bg-white p-8 rounded-4xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 tracking-tight mb-2">Equipe de Pista</h3>
          <p className="text-xs text-slate-400 font-medium mb-6">Performance por frentista</p>
          
          <div className="space-y-4">
            {frentistaData.map((f, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-slate-700">{f.name}</span>
                  <span className="text-slate-900">{f.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-violet-500 rounded-full" 
                    style={{ width: `${(f.value / (frentistaData[0]?.value || 1)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Integridade */}
        <div className="bg-white p-8 rounded-4xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 tracking-tight mb-2">Integridade SEFAZ</h3>
          <p className="text-xs text-slate-400 font-medium mb-6">Status de aprovação fiscal</p>
          
          <div className="h-[180px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={integrityData} innerRadius={50} outerRadius={70} paddingAngle={10} dataKey="value">
                  {integrityData.map((_entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={integrityData[index].color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6">
            {integrityData.map((d: any, i: number) => (
              <div key={i} className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">{d.name}</p>
                <p className="text-lg font-black" style={{ color: d.color }}>{d.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-900 p-8 rounded-4xl shadow-2xl shadow-slate-200 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <AlertCircle size={120} className="text-rose-500" />
        </div>
        
        <div className="flex items-center justify-between mb-8 relative z-10">
          <div>
            <h3 className="text-lg font-black text-white tracking-tight">Incidentes de Auditoria</h3>
            <p className="text-xs text-slate-400 font-medium">Alertas críticos detectados nos logs</p>
          </div>
          <div className="px-3 py-1 bg-rose-500/20 border border-rose-500/30 rounded-lg flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping" />
            <span className="text-[10px] font-black text-rose-400 uppercase">Atenção Requerida</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
          {incidentes.length > 0 ? (
            incidentes.map((tx: any, i: number) => (
              <div key={i} className="flex items-start gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors cursor-pointer group">
                <div className="w-10 h-10 bg-rose-500/10 rounded-xl flex items-center justify-center text-rose-500 shrink-0">
                  <Terminal size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-black text-rose-400 uppercase tracking-widest truncate max-w-[100px]">{tx.unidade}</span>
                    <span className="text-[10px] font-mono text-slate-500">{tx.timestamp.split('T')[1].slice(0, 5)}</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-200 truncate group-hover:whitespace-normal">
                    {tx.erroPrincipal}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 py-10 text-center">
              <CheckCircle size={40} className="text-emerald-500/20 mx-auto mb-4" />
              <p className="text-sm font-bold text-slate-500">Nenhum incidente crítico detectado</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
