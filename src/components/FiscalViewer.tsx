import { FileText, User, Building } from 'lucide-react';
import { XMLParser } from 'fast-xml-parser';

interface FiscalViewerProps {
  xmlRaw: string;
}

export function FiscalViewer({ xmlRaw }: FiscalViewerProps) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
  let data: any = null;
  
  try {
    data = parser.parse(xmlRaw);
  } catch (e) {
    return (
      <div className="p-8 text-center bg-rose-50 rounded-3xl border border-rose-100">
        <p className="text-sm font-bold text-rose-600">Erro ao processar XML Fiscal</p>
      </div>
    );
  }

  // NFC-e / NF-e structures vary (nfeProc, CFe, etc)
  const nfe = data?.nfeProc?.NFe || data?.NFe || data?.CFe;
  const infNFe = nfe?.infNFe || nfe?.infCFe;

  if (!infNFe) {
    return (
      <div className="p-8 text-center bg-amber-50 rounded-3xl border border-amber-100">
        <p className="text-sm font-bold text-amber-600">Estrutura XML não reconhecida ou incompleta</p>
      </div>
    );
  }

  const emit = infNFe.emit;
  const dest = infNFe.dest;
  const total = infNFe.total?.ICMSTot || infNFe.total;
  const itens = Array.isArray(infNFe.det) ? infNFe.det : [infNFe.det].filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-6 bg-slate-50 rounded-4xl border border-slate-100">
          <div className="flex items-center gap-2 mb-4 text-violet-600">
            <Building size={16} />
            <h4 className="text-[10px] font-black uppercase tracking-widest">Emitente</h4>
          </div>
          <p className="text-xs font-black text-slate-900 mb-1">{emit?.xNome || emit?.xFant}</p>
          <p className="text-[10px] font-mono text-slate-500">CNPJ: {emit?.CNPJ}</p>
          <p className="text-[10px] text-slate-400 mt-2">{emit?.enderEmit?.xLgr}, {emit?.enderEmit?.nro}</p>
        </div>

        <div className="p-6 bg-slate-50 rounded-4xl border border-slate-100">
          <div className="flex items-center gap-2 mb-4 text-blue-600">
            <User size={16} />
            <h4 className="text-[10px] font-black uppercase tracking-widest">Destinatário</h4>
          </div>
          <p className="text-xs font-black text-slate-900 mb-1">{dest?.xNome || 'Consumidor Final'}</p>
          <p className="text-[10px] font-mono text-slate-500">CPF/CNPJ: {dest?.CPF || dest?.CNPJ || 'Não Identificado'}</p>
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-4xl border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50">
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Item</th>
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Qtd</th>
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Un</th>
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {itens.map((it: any, idx: number) => (
              <tr key={idx} className="hover:bg-slate-50/30 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-[11px] font-bold text-slate-900">{it.prod?.xProd}</p>
                  <p className="text-[9px] text-slate-400 font-mono">Cód: {it.prod?.cProd} | NCM: {it.prod?.NCM}</p>
                </td>
                <td className="px-6 py-4 text-[11px] font-bold text-slate-600">{it.prod?.qCom || it.prod?.qTrib}</td>
                <td className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase">{it.prod?.uCom || it.prod?.uTrib}</td>
                <td className="px-6 py-4 text-[11px] font-black text-slate-900 text-right">
                  {parseFloat(it.prod?.vProd || it.prod?.vItem || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="p-8 bg-black rounded-4xl text-white shadow-2xl shadow-slate-200">
        <div className="flex justify-between items-center mb-6">
          <h4 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Resumo de Impostos e Totais</h4>
          <FileText size={18} className="opacity-40" />
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <p className="text-[9px] font-black opacity-40 uppercase tracking-widest mb-1">Base ICMS</p>
            <p className="text-sm font-bold">R$ {total?.vBC || '0,00'}</p>
          </div>
          <div>
            <p className="text-[9px] font-black opacity-40 uppercase tracking-widest mb-1">Valor ICMS</p>
            <p className="text-sm font-bold text-emerald-400">R$ {total?.vICMS || '0,00'}</p>
          </div>
          <div>
            <p className="text-[9px] font-black opacity-40 uppercase tracking-widest mb-1">Produtos</p>
            <p className="text-sm font-bold">R$ {total?.vProd || '0,00'}</p>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-black opacity-40 uppercase tracking-widest mb-1">Valor Total</p>
            <p className="text-2xl font-black text-emerald-400">R$ {total?.vNF || total?.vCFe || '0,00'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
