import { 
  X, Link, Copy, Database, ShieldAlert, Zap, Info, FileCode, Printer, MapPin, CreditCard, Receipt, Building2, Landmark, Hash
} from 'lucide-react';
import { useState } from 'react';
import type { TransacaoERP } from '../types/transacao';
import { toast } from 'sonner';

interface TransactionDetailProps {
  transacao: TransacaoERP | null;
  onClose?: () => void;
}

export function TransactionDetail({ transacao, onClose }: TransactionDetailProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'danfe' | 'xml'>('info');

  if (!transacao) return null;

  const isAprovada = 
    transacao.cupom?.satXML?.includes('100') || 
    (transacao as any).statusAuditoria?.encerradoComSucesso || 
    transacao.extraInfo?.nProt;
  
  return (
    <div className="flex flex-col h-full bg-[#080808] text-white overflow-hidden shadow-2xl border-l border-white/5 animate-in slide-in-from-right duration-300">
      
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-violet-600 via-[#C1FF72] to-sky-500 z-30"></div>

      <header className="px-8 py-8 flex items-center justify-between bg-[#0A0A0A]/80 backdrop-blur-md border-b border-white/5 sticky top-0 z-20">
         <div className="flex flex-col">
            <h2 className="text-xl font-black tracking-tight uppercase flex items-center gap-2">
               Auditoria Forense <div className={`w-2 h-2 rounded-full ${isAprovada ? 'bg-[#C1FF72] animate-pulse' : 'bg-rose-500'}`}></div>
            </h2>
            <p className="text-[9px] font-bold text-[#555] uppercase tracking-widest mt-1">Sessão: {transacao.idSessao.slice(0, 20)}...</p>
         </div>
         <button 
           onClick={onClose}
           className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 text-[#555] hover:text-white transition-all border border-white/5"
         >
           <X size={18} />
         </button>
      </header>

      <div className="px-8 pt-4 flex gap-6 bg-[#080808] border-b border-white/5">
         <TabButton active={activeTab === 'info'} label="DADOS" onClick={() => setActiveTab('info')} color="text-[#C1FF72]" borderColor="bg-[#C1FF72]" />
         <TabButton active={activeTab === 'danfe'} label="DANFE VISUAL" onClick={() => setActiveTab('danfe')} color="text-sky-400" borderColor="bg-sky-400" />
         <TabButton active={activeTab === 'xml'} label="RASTRO XML" onClick={() => setActiveTab('xml')} color="text-violet-400" borderColor="bg-violet-500" />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#080808]">
         {activeTab === 'info' && <InfoContent transacao={transacao} />}
         {activeTab === 'danfe' && <DanfeVisual transacao={transacao} />}
         {activeTab === 'xml' && <XmlContent transacao={transacao} />}
      </div>

      <footer className="p-8 bg-[#0D0D0D] border-t border-white/5 flex gap-4">
         <button 
           onClick={() => window.print()}
           className="flex-1 py-4 bg-[#C1FF72] text-black rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-[#aef05a] transition-all shadow-xl shadow-[#C1FF72]/10 flex items-center justify-center gap-2"
         >
           <Printer size={16} /> Imprimir Nota
         </button>
      </footer>
    </div>
  );
}

function InfoContent({ transacao }: { transacao: TransacaoERP }) {
  const isAprovada = transacao.cupom?.satXML?.includes('100') || transacao.extraInfo?.nProt;
  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-500">
       
       {/* Card de Identificação EC & Emissor - AUTO POSTO LARRAIA */}
       <div className="p-8 bg-gradient-to-br from-white/10 to-transparent rounded-[2.5rem] border border-white/10 shadow-2xl">
          <div className="flex items-center gap-4 mb-6">
             <div className="w-14 h-14 bg-[#C1FF72] rounded-2xl flex items-center justify-center text-black rotate-3">
                <MapPin size={28} />
             </div>
             <div>
                <p className="text-[10px] font-black text-[#C1FF72] uppercase tracking-[0.3em] mb-1">Unidade Emissora</p>
                <h4 className="text-xl font-black text-white uppercase tracking-tight leading-none">
                   {(transacao.extraInfo as any)?.emissorNome || 'AUTO POSTO LARRAIA LTDA'}
                </h4>
             </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
             <div>
                <p className="text-[8px] font-black text-[#555] uppercase tracking-widest mb-1">COO / Cupom</p>
                <p className="text-sm font-black text-white font-mono">#{transacao.extraInfo?.cOO || transacao.extraInfo?.cupomId || '---'}</p>
             </div>
             <div>
                <p className="text-[8px] font-black text-[#555] uppercase tracking-widest mb-1">ID Abastecimento</p>
                <p className="text-sm font-black text-[#C1FF72] font-mono">{(transacao.extraInfo as any)?.idAbastecimento || '---'}</p>
             </div>
          </div>
       </div>

       {/* Dados Fiscais Larraia */}
       <div className="px-8 py-6 bg-white/5 rounded-3xl border border-white/5">
          <div className="flex items-center gap-2 mb-4">
             <Landmark size={14} className="text-sky-400" />
             <span className="text-[10px] font-black uppercase text-[#555] tracking-widest">Cadastro do Emissor</span>
          </div>
          <div className="space-y-3">
             <div className="flex justify-between">
                <span className="text-[10px] font-bold text-[#444]">CNPJ</span>
                <span className="text-xs font-bold">{(transacao.extraInfo as any)?.emissorCNPJ || '55.560.239/0001-08'}</span>
             </div>
             <div className="flex justify-between gap-4">
                <span className="text-[10px] font-bold text-[#444] shrink-0">ENDEREÇO</span>
                <span className="text-[10px] font-bold text-right text-[#888]">{(transacao.extraInfo as any)?.emissorEndereco || 'ESTRADA DO CAMPO LIMPO, 1819 - CAMPO LIMPO, SAO PAULO/SP'}</span>
             </div>
          </div>
       </div>

       {/* Central Value Card */}
       <div className="bg-[#121212] border border-white/5 rounded-[3rem] p-10 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-[#C1FF72]"></div>
          <p className="text-[9px] font-black text-[#555] uppercase tracking-[0.4em] mb-3">Valor Consolidado</p>
          <h3 className="text-6xl font-black text-white tracking-tighter">
             {(transacao.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </h3>
       </div>

       <div className="grid grid-cols-2 gap-4">
          <PillarBox icon={<Database size={18}/>} label="NSU HOST" value={transacao.extraInfo?.nsu || '---'} subValue="Autorizadora" color="sky" />
          <PillarBox icon={<Building2 size={18}/>} label="EC / MERCHANT" value={transacao.extraInfo?.merchantCode || '---'} subValue="SiTef / Site" color="emerald" />
       </div>

       {/* Detalhes Técnicos */}
       <div className="bg-[#0D0D0D] border border-white/5 rounded-[3rem] p-10 space-y-6">
          <h4 className="text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-2 mb-4">
             <ShieldAlert size={14} className="text-[#C1FF72]" /> Rastro de Log
          </h4>
          <div className="space-y-5">
             <InfoRow label="Bico de Vazão" value={`BICO ${transacao.extraInfo?.bico || '--'}`} color="text-sky-400" />
             <InfoRow label="Bandeira Cartão" value={(transacao.extraInfo as any)?.bandeira || 'Não Identificada'} color="text-violet-400" />
             <InfoRow label="Chave NFC-e" value={(transacao.extraInfo as any)?.chave_acesso || '---'} color="text-[#C1FF72] font-mono text-[9px]" />
             <InfoRow label="Protocolo SEFAZ" value={(transacao.extraInfo as any)?.nProt || '---'} color="text-white font-mono" />
             <InfoRow label="Volume Final" value={`${parseFloat(transacao.extraInfo?.litros || '0').toFixed(3)} Litros`} />
             <InfoRow label="Status" value={isAprovada ? 'CONCLUÍDO' : 'PENDENTE'} color={isAprovada ? 'text-emerald-400' : 'text-rose-500'} />
          </div>
       </div>
    </div>
  );
}

function DanfeVisual({ transacao }: { transacao: TransacaoERP }) {
  const emissor = (transacao.extraInfo as any)?.emissorNome || 'AUTO POSTO LARRAIA LTDA';
  const cnpj = (transacao.extraInfo as any)?.emissorCNPJ || '55.560.239/0001-08';
  const endereco = (transacao.extraInfo as any)?.emissorEndereco || 'ESTRADA DO CAMPO LIMPO, 1819 - CAMPO LIMPO, SAO PAULO/SP';
  const chave = (transacao.extraInfo as any)?.chave_acesso || '35260520459425000170650020001063211075130222';
  
  return (
    <div className="p-8 animate-in zoom-in-95 duration-300">
       <div className="bg-white text-black rounded-sm shadow-2xl p-8 font-mono text-[10px] space-y-4 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-black/[0.02] to-transparent"></div>
          
          <div className="text-center space-y-1 border-b border-black/10 pb-4">
             <h3 className="font-bold text-[12px] uppercase leading-tight">{emissor}</h3>
             <p className="font-bold">CNPJ: {cnpj}</p>
             <p className="text-[8px] uppercase">{endereco}</p>
          </div>

          <div className="text-center font-bold py-2 border-b border-black/10 uppercase">
             Extrato de Venda - NFC-e
          </div>

          <table className="w-full text-left">
             <thead>
                <tr className="border-b border-black/10">
                   <th className="py-1">ITEM</th>
                   <th className="py-1 text-right">QTD</th>
                   <th className="py-1 text-right">TOTAL</th>
                </tr>
             </thead>
             <tbody>
                <tr>
                   <td className="py-1 uppercase">{transacao.extraInfo?.combustivel || 'GASOLINA'}</td>
                   <td className="py-1 text-right">{parseFloat(transacao.extraInfo?.litros || '0').toFixed(3)}</td>
                   <td className="py-1 text-right">{(transacao.valorTotal || 0).toLocaleString('pt-BR')}</td>
                </tr>
             </tbody>
          </table>

          <div className="border-t border-black/10 pt-4 space-y-1">
             <div className="flex justify-between font-bold text-sm">
                <span>TOTAL R$</span>
                <span>{(transacao.valorTotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
             </div>
             <div className="flex justify-between">
                <span>PAGAMENTO</span>
                <span>{(transacao.extraInfo as any)?.modalidade_pagamento || 'CARTÃO'}</span>
             </div>
             <div className="flex justify-between">
                <span>BANDEIRA</span>
                <span>{(transacao.extraInfo as any)?.bandeira || '---'}</span>
             </div>
          </div>

          <div className="border-t border-black/10 pt-4 text-[8px] space-y-2">
             <p className="font-bold uppercase">Consulte pela Chave:</p>
             <p className="break-all font-mono text-[9px]">{chave.replace(/(.{4})/g, '$1 ')}</p>
             <p className="text-center pt-2">Protocolo: {(transacao.extraInfo as any)?.nProt || '---'}</p>
             <p className="text-center pt-2 font-bold uppercase">ID Abast: {(transacao.extraInfo as any)?.idAbastecimento || '---'}</p>
             <p className="text-center italic opacity-50">LUKOS FORENSE V2.4</p>
          </div>
       </div>
    </div>
  );
}

function XmlContent({ transacao }: { transacao: TransacaoERP }) {
  return (
    <div className="p-8 animate-in fade-in duration-500">
       <pre className="bg-[#0D0D0D] border border-white/5 rounded-2xl p-6 font-mono text-[10px] leading-relaxed text-[#555] overflow-x-auto whitespace-pre custom-scrollbar">
          {generateSafeXML(transacao)}
       </pre>
    </div>
  );
}

function TabButton({ active, label, onClick, color, borderColor }: any) {
  return (
    <button onClick={onClick} className={`pb-4 text-[9px] font-black uppercase tracking-[0.2em] transition-all relative ${active ? color : 'text-[#444] hover:text-white'}`}>
      {label}
      {active && <div className={`absolute bottom-0 left-0 right-0 h-0.5 ${borderColor} rounded-t-full shadow-[0_0_10px_rgba(193,255,114,0.3)]`}></div>}
    </button>
  );
}

function PillarBox({ icon, label, value, subValue, color }: any) {
  const colors: any = { sky: 'text-sky-400 bg-sky-400/5 border-sky-400/10', emerald: 'text-emerald-400 bg-emerald-400/5 border-emerald-400/10' };
  return (
    <div className={`p-6 rounded-3xl border ${colors[color]} flex flex-col items-center text-center`}>
       <div className="mb-4">{icon}</div>
       <p className="text-[8px] font-black text-[#555] uppercase tracking-widest mb-1">{label}</p>
       <p className="text-xs font-bold text-white mb-1 uppercase truncate w-full">{value}</p>
       <p className="text-[9px] font-bold text-[#555] uppercase">{subValue}</p>
    </div>
  );
}

function InfoRow({ label, value, color = "text-white" }: any) {
  return (
    <div className="flex justify-between items-center border-b border-white/5 pb-4 last:border-0 last:pb-0">
       <span className="text-[10px] font-bold text-[#555] uppercase tracking-wider">{label}</span>
       <span className={`text-[10px] font-bold text-right ${color} max-w-[180px] truncate`}>{value}</span>
    </div>
  );
}

function generateSafeXML(tx: TransacaoERP) {
  try {
    const chave = (tx.extraInfo as any)?.chave_acesso || '35260520459425000170650020001063211075130222';
    const emissor = (tx.extraInfo as any)?.emissorNome || 'AUTO POSTO LARRAIA LTDA';
    return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc versao="4.00">
  <NFe>
    <infNFe Id="NFe${chave}">
      <emit><xNome>${emissor}</xNome></emit>
      <det>
        <prod>
          <xProd>${tx.extraInfo?.combustivel || 'PRODUTO'}</xProd>
          <qCom>${parseFloat(tx.extraInfo?.litros || '0').toFixed(4)}</qCom>
          <vProd>${(tx.valorTotal || 0).toFixed(2)}</vProd>
        </prod>
      </det>
    </infNFe>
  </NFe>
  <protNFe>
    <infProt>
      <nProt>${(tx.extraInfo as any)?.nProt || '---'}</nProt>
      <cStat>100</cStat>
    </infProt>
  </protNFe>
</nfeProc>`;
  } catch (e) { return 'XML RAW Indisponível'; }
}
