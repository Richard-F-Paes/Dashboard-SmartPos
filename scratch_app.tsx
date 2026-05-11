import { useState, useMemo, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Sidebar } from './components/Sidebar';
import { ListaTransacoes } from './components/ListaTransacoes';
import { TransactionDetail } from './components/TransactionDetail';
import { DashboardCharts } from './components/DashboardCharts';
import type { TransacaoERP, ClienteTransacao, ItemVenda } from './types/transacao';
import { determinarStatus } from './types/transacao';
import { Toaster, toast } from 'sonner';
import { PaginaProdutos } from './components/PaginaProdutos';
import { PaginaClientes } from './components/PaginaClientes';
import { safeJsonParse, extractXml } from './lib/utils';
import { 
  Search, 
  Calendar, 
  Clock, 
  Plus,
  Download,
  Trash2,
  LayoutGrid,
  Info,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { XMLParser } from 'fast-xml-parser';

export default function App() {
  const [transacoes, setTransacoes] = useState<TransacaoERP[]>([]);
  const [idTransacaoSelecionada, setIdTransacaoSelecionada] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<string>('pagamentos');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [filtroValor, setFiltroValor] = useState<string>('todos');
  const [termoPesquisa, setTermoPesquisa] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [dataFiltro, setDataFiltro] = useState<string>('');
  const [horaInicial, setHoraInicial] = useState('00:00');
  const [horaFinal, setHoraFinal] = useState('23:59');
  const [progressoImport, setProgressoImport] = useState(0);
  const [statusImport, setStatusImport] = useState('');

  // Carregar dados do Supabase ao iniciar
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('transacoes')
          .select(`
            *,
            eventos_log (*)
          `)
          .order('timestamp', { ascending: false });

        if (error) {
          console.error('Erro Supabase:', error);
          toast.error("Erro ao conectar com o banco de dados", {
            description: error.message
          });
          return;
        }

        if (data) {
          const mappedData: TransacaoERP[] = data.map(tx => ({
            idSessao: tx.id_sessao,
            timestamp: tx.timestamp,
            valorTotal: tx.valor_total,
            unidade: tx.unidade,
            servidor: tx.servidor,
            dispositivo: tx.dispositivo,
            itens: tx.raw_data?.itens || [],
            cliente: tx.raw_data?.cliente,
            extraInfo: { 
              combustivel: tx.combustivel, 
              bico: tx.bico, 
              litros: tx.litros, 
              nsu: tx.nsu,
              logic_number: tx.raw_data?.logic_number,
              id_combustivel: tx.raw_data?.id_combustivel,
              valor_unitario: tx.raw_data?.valor_unitario,
              motivoErro: tx.raw_data?.erro
            },
            cupom: {
              satXML: tx.status_fiscal,
              recebimentos: { listHelper: [{ valorRecebido: tx.valor_total, tipo: tx.modalidade, formaPagamento: tx.bandeira }] }
            },
            tEFInf: { listHelper: [{ NSU: tx.nsu, Rede: tx.rede, bandeira: tx.bandeira || 'CartÃ£o' }] },
            eventos: (tx.eventos_log || []).map((e: any) => ({
              timestamp: e.timestamp,
              status: e.status,
              identificacao: e.tipo,
              mensagem: e.mensagem
            }))
          }));
          setTransacoes(mappedData);
          if (mappedData.length > 0) {
            toast.success(`${mappedData.length} transaÃ§Ãµes carregadas`);
          }
        }
      } catch (err) {
        console.error('Falha crÃ­tica:', err);
        toast.error("Falha na requisiÃ§Ã£o de dados");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);


  const transacaoSelecionada = useMemo<TransacaoERP | null>(
    () => transacoes.find(tx => tx.idSessao === idTransacaoSelecionada) ?? null,
    [idTransacaoSelecionada, transacoes]
  );

  const stats = useMemo(() => {
    const total = transacoes.reduce((acc, tx) => acc + (tx.valorTotal || 0), 0);
    const aprovados = transacoes.filter(tx => determinarStatus(tx.cupom.satXML) === 'aprovada').length;
    const recusados = transacoes.filter(tx => {
      const s = determinarStatus(tx.cupom.satXML);
      return s === 'rejeitada' || s === 'pendencia_fiscal';
    }).length;
    return { total, count: transacoes.length, aprovados, recusados };
  }, [transacoes]);

  // FunÃ§Ã£o para zerar o banco de dados e o estado local
  const handleClearData = async () => {
    setLoading(true);
    try {
      // Deleta todos os registros no Supabase
      const { error: errorTx } = await supabase.from('transacoes').delete().neq('id_sessao', '0');
      const { error: errorEv } = await supabase.from('eventos_log').delete().neq('id_sessao', '0');
      
      if (errorTx || errorEv) throw new Error('Erro ao limpar banco');
      
      setTransacoes([]);
      setIdTransacaoSelecionada(null);
      toast.success("Dados zerados com sucesso");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao limpar dados");
    } finally {
      setLoading(false);
    }
  };

  const handleImportLogs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setLoading(true);
    setProgressoImport(5);
    setStatusImport('Limpando base anterior...');
    setTransacoes([]); 
    
    try {
      await supabase.from('transacoes').delete().neq('id_sessao', '0');
      await supabase.from('eventos_log').delete().neq('id_sessao', '0');

      const globalSessoesMap = new Map<string, string[]>();
      const totalFiles = files.length;

      // 1. Agrupamento AssÃ­ncrono por GuidSessao
      for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        setStatusImport(`Lendo arquivo ${i + 1}/${totalFiles}...`);
        setProgressoImport(Math.floor(10 + (i / totalFiles) * 20));

        const text = await file.text();
        const lines = text.split(/\r?\n/);
        
        lines.forEach(line => {
          let trimmed = line.trim();
          if (!trimmed) return;

          // Identidade: GuidSessao={...}
          const guidMatch = trimmed.match(/GuidSessao=\{([A-F0-9\-]+)\}/i) || 
                           trimmed.match(/[a-f0-9]{8}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{12}/i);
          
          if (guidMatch) {
            const guid = guidMatch[1] || guidMatch[0];
            const clean = guid.replace(/[{}]/g, '').toUpperCase();
            if (!globalSessoesMap.has(clean)) globalSessoesMap.set(clean, []);
            globalSessoesMap.get(clean)?.push(trimmed);
          }
        });
      }

      const novasTransacoes: TransacaoERP[] = [];
      const transacoesParaUpsert: any[] = [];
      const eventosParaInserir: any[] = [];
      const totalSessoes = globalSessoesMap.size;
      let sCount = 0;

      const xmlParser = new XMLParser({ ignoreAttributes: true });

      // 2. Processamento das SessÃµes (Viga Mestra)
      for (const [guid, sLines] of globalSessoesMap.entries()) {
        sCount++;
        setProgressoImport(Math.floor(30 + (sCount / totalSessoes) * 40));
        setStatusImport(`Analisando sessÃµes (${sCount}/${totalSessoes})...`);

        let valor = 0, nsu = '', firstTimestamp = '', bico = '', litros = '', combustivel = '';
        let tefRecebido = false, cupomSalvo = false, cupomId = '', teveBloqueioFiscal = false;
        let unidade = 'Unidade Lukos', logic_number = 'SmartPOS-01';
        let cliente: ClienteTransacao | undefined;
        let itensVenda: ItemVenda[] = [];

        sLines.forEach(l => {
          // Timestamp (Busca exaustiva em todas as linhas da sessÃ£o)
          const tsMatch = l.match(/(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2})/) || 
                          l.match(/(\d{2}\/\d{2}\/\d{4}[T\s]\d{2}:\d{2}:\d{2})/);
          if (tsMatch && !firstTimestamp) {
            let ts = tsMatch[0].replace(' ', 'T');
            if (ts.includes('/')) {
              const [d, m, y] = ts.split('T')[0].split('/');
              ts = `${y}-${m}-${d}T${ts.split('T')[1]}`;
            }
            firstTimestamp = ts;
          }

          // 1. O Nodo de Cliente (JSON subsequente)
          if (l.includes('[CLIENTE] Verificando CPF/Celular |')) {
            const jsonStart = l.indexOf('{');
            if (jsonStart !== -1) {
              const data = safeJsonParse(l.slice(jsonStart));
              if (data) {
                cliente = {
                  cpf: data.cpf,
                  nome: data.nome,
                  placa: data.placa,
                  km: data.km
                };
              }
            }
          }

          // atoms: AprovaÃ§Ã£o Financeira (TEF)
          if (l.includes('[PAGTO] TEF recebido')) {
            tefRecebido = true;
            const nsuMatch = l.match(/NSU:\s*(\d+)/i);
            if (nsuMatch) nsu = nsuMatch[1];
          }

          // atoms: Integridade do Banco
          if (l.includes('Cupom Salvo no BD')) {
            cupomSalvo = true;
            const cupomIdMatch = l.match(/CupomIdDepois=(\d+)/i);
            if (cupomIdMatch) cupomId = cupomIdMatch[1];
          }

          // atoms: Ruptura Fiscal
          if (l.includes('<< BLOQUEIO >> NFCe(s) excedeu prazo de envio: 9')) {
            teveBloqueioFiscal = true;
          }

          // 3. O Nodo de Produto (XML Fiscal / Fast-XML-Parser)
          if (l.includes('<nfeProc') || l.includes('<det')) {
            const xmlFrag = extractXml(l) || (l.includes('<det') ? l.slice(l.indexOf('<det')) : null);
            if (xmlFrag) {
              try {
                const xmlData = xmlParser.parse(xmlFrag);
                const nfe = xmlData?.nfeProc?.NFe || xmlData?.NFe;
                if (nfe?.infNFe?.emit?.xNome) unidade = nfe.infNFe.emit.xNome;
                const dets = nfe?.infNFe?.det;
                if (dets) {
                  const detList = Array.isArray(dets) ? dets : [dets];
                  detList.forEach((d: any) => {
                    const p = d.prod;
                    if (p) {
                      itensVenda.push({
                        id: p.cProd?.toString(),
                        nome: p.xProd,
                        quantidade: parseFloat(p.qCom),
                        valorUnitario: parseFloat(p.vUnCom),
                        valorTotal: parseFloat(p.vProd),
                        bico: bico
                      });
                    }
                  });
                }
              } catch(e) {}
            }
          }
        });

        if (valor === 0 && itensVenda.length > 0) {
          valor = itensVenda.reduce((acc, item) => acc + (item.valorTotal || 0), 0);
        }

        type StatusFiscal = 'pendente' | 'aprovada' | 'pendencia_fiscal' | 'rejeitada';
        let statusFinal: StatusFiscal = 'pendente';
        if (tefRecebido && cupomId) {
          statusFinal = teveBloqueioFiscal ? 'pendencia_fiscal' : 'aprovada';
        } else if (teveBloqueioFiscal) {
          statusFinal = 'pendencia_fiscal';
        } else if (sLines.some(l => l.toLowerCase().includes('erro') || l.toLowerCase().includes('exception'))) {
          statusFinal = 'rejeitada';
        }

        const milestoneEvents: any[] = [];
        sLines.forEach(l => {
          const timestamp = l.match(/(\d{2}:\d{2}:\d{2})/)?.[0] || '';
          if (l.includes('GuidSessao') && !milestoneEvents.some(e => e.identificacao === 'Smartphone')) {
            milestoneEvents.push({ timestamp, status: 'sucesso', identificacao: 'Smartphone', mensagem: 'SessÃ£o Iniciada: GUID gerado pelo SDK' });
          } else if (l.includes('[CLIENTE] Verificando CPF')) {
            milestoneEvents.push({ timestamp, status: 'informativo', identificacao: 'User', mensagem: 'IdentificaÃ§Ã£o de Cliente processada' });
          } else if (l.includes('[CUPOM] Produto adicionado')) {
            const prod = l.split('|').pop()?.trim();
            milestoneEvents.push({ timestamp, status: 'informativo', identificacao: 'Fuel', mensagem: `Produto Adicionado: ${prod}` });
          } else if ((l.includes('[PAGTO] TEF recebido') || l.includes('[PIX] Pagamento aprovado')) && !milestoneEvents.some(e => e.identificacao === 'CreditCard')) {
            const nsuMatch = l.match(/NSU:\s*(\d+)/i) || l.match(/txid=([a-f0-9]+)/i);
            milestoneEvents.push({ 
              timestamp, 
              status: 'sucesso', 
              identificacao: 'CreditCard', 
              mensagem: `AprovaÃ§Ã£o Financeira ${nsuMatch ? `(ID: ${nsuMatch[1]})` : ''}` 
            });
          } else if (l.includes('Cupom Salvo no BD') && !milestoneEvents.some(e => e.identificacao === 'Database')) {
            const idMatch = l.match(/CupomIdDepois=(\d+)/i);
            milestoneEvents.push({ 
              timestamp, 
              status: 'sucesso', 
              identificacao: 'Database', 
              mensagem: `Registro no Banco ${idMatch ? `(ID Cupom: ${idMatch[1]})` : ''}` 
            });
          } else if (l.includes('Cupom finalizado com sucesso')) {
            milestoneEvents.push({ timestamp, status: 'sucesso', identificacao: 'CheckCircle', mensagem: 'SessÃ£o Finalizada com Sucesso' });
          }
        });

        const finalEvents = milestoneEvents.length > 0 ? milestoneEvents : sLines.slice(0, 10).map(line => ({
          timestamp: line.match(/(\d{2}:\d{2}:\d{2})/)?.[0] || '',
          status: line.toLowerCase().includes('erro') ? 'erro' : 'informativo',
          identificacao: 'Log',
          mensagem: line.slice(0, 200)
        }));

        const finalTimestamp = firstTimestamp || '1970-01-01T00:00:00Z'; 
        const novaTx: TransacaoERP = {
          idSessao: guid, 
          timestamp: finalTimestamp, 
          valorTotal: valor, 
          unidade, 
          servidor: 'LUKOS-SRV', 
          dispositivo: logic_number,
          cliente,
          itens: itensVenda,
          extraInfo: { combustivel, bico, litros, nsu, logic_number },
          statusAuditoria: {
            guid, tefRecebido, nsu, cupomSalvo, cupomId, teveBloqueioFiscal,
            encerradoComSucesso: statusFinal === 'aprovada'
          },
          cupom: { 
            satXML: statusFinal === 'aprovada' ? 'cStat=100' : (statusFinal === 'pendencia_fiscal' ? 'error: BLOQUEIO FISCAL' : 'cStat=0'), 
            recebimentos: { listHelper: [{ valorRecebido: valor, tipo: 'Venda', formaPagamento: 'CartÃ£o' }] } 
          },
          tEFInf: { listHelper: [{ NSU: nsu, Rede: 'REDE', bandeira: 'CartÃ£o' }] },
          eventos: finalEvents
        };

        novasTransacoes.push(novaTx);
        transacoesParaUpsert.push({
          id_sessao: guid, 
          timestamp: finalTimestamp, 
          valor_total: valor, 
          unidade, 
          nsu, 
          bico, 
          combustivel, 
          litros: parseFloat(litros) || 0,
          status_fiscal: novaTx.cupom.satXML,
          raw_data: { logic_number, teve_bloqueio: teveBloqueioFiscal, cupom_id: cupomId, cliente }
        });

        finalEvents.forEach(e => {
          eventosParaInserir.push({
            id_sessao: guid,
            timestamp: e.timestamp,
            tipo: e.identificacao,
            status: e.status,
            mensagem: e.mensagem
          });
        });
      }

      if (transacoesParaUpsert.length > 0) {
        console.log('Tentando salvar no Supabase...');
        const { error } = await supabase.from('transacoes').upsert(transacoesParaUpsert);
        if (error) {
          console.warn('Operando em Modo Offline:', error);
          toast.warning("Modo Local: Dados nÃ£o salvos na nuvem.");
        }
        
        if (eventosParaInserir.length > 0 && !error) {
          await supabase.from('eventos_log').insert(eventosParaInserir);
        }
      }

      setTransacoes(novasTransacoes); 
      toast.success(`ImportaÃ§Ã£o ConcluÃ­da`, { description: `${novasTransacoes.length} sessÃµes carregadas localmente.` });
    } catch (err) {
      console.error(err);
      toast.error("Falha na ImportaÃ§Ã£o", { description: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-white font-sans">
      <Sidebar activeTab={abaAtiva} onTabChange={setAbaAtiva} />
      
      <main className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* Header */}
        <header className="px-8 py-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 capitalize">
            {abaAtiva === 'pagamentos' ? 'Cupons' : 
             abaAtiva === 'products' ? 'Produtos & Bicos' : 
             abaAtiva === 'customer' ? 'Clientes' : 
             abaAtiva === 'dashboard' ? 'Painel' : abaAtiva}
          </h1>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Pesquisar" 
                className="pl-10 pr-12 py-2 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black/5 w-64"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 border border-gray-200 px-1 rounded-md font-mono">âŒ˜F</span>
            </div>
            
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 p-1 rounded-xl">
               <div className="relative group">
                 <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-violet-500 transition-colors" />
                 <input 
                   type="date" 
                   value={dataFiltro}
                   onChange={(e) => setDataFiltro(e.target.value)}
                   className="pl-9 pr-3 py-1.5 bg-transparent border-none text-xs font-bold focus:ring-0 w-32 cursor-pointer"
                 />
               </div>
               <div className="h-4 w-[1px] bg-gray-200" />
               <div className="flex items-center px-2 gap-1">
                 <Clock size={14} className="text-gray-400" />
                 <input 
                   type="time" 
                   value={horaInicial}
                   onChange={(e) => setHoraInicial(e.target.value)}
                   className="bg-transparent border-none text-[10px] font-black focus:ring-0 p-0 w-12"
                 />
                 <span className="text-[10px] text-gray-300">atÃ©</span>
                 <input 
                   type="time" 
                   value={horaFinal}
                   onChange={(e) => setHoraFinal(e.target.value)}
                   className="bg-transparent border-none text-[10px] font-black focus:ring-0 p-0 w-12"
                 />
               </div>
            </div>
            
            <button 
              onClick={handleClearData}
              className="p-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-2xl hover:bg-rose-100 transition-all shadow-sm active:scale-95"
              title="Limpar todos os dados"
            >
              <Trash2 size={20} />
            </button>

            <label className="flex items-center gap-2 px-8 py-3 bg-[#86efac]/30 text-green-700 border border-[#86efac]/50 rounded-2xl text-sm font-bold hover:bg-[#86efac]/40 transition-all cursor-pointer shadow-xl shadow-green-100/10 active:scale-95">
              <Plus size={18} />
              <span>Importar Pasta</span>
              <input 
                type="file" 
                multiple 
                //@ts-ignore
                webkitdirectory="" 
                directory="" 
                className="hidden" 
                onChange={handleImportLogs} 
              />
            </label>
            <label className="flex items-center gap-2 px-8 py-3 bg-violet-600 text-white rounded-2xl text-sm font-bold hover:bg-violet-700 transition-all cursor-pointer shadow-xl shadow-violet-600/20 active:scale-95">
              <Plus size={18} />
              <span>Importar Arquivos</span>
              <input type="file" multiple className="hidden" onChange={handleImportLogs} accept=".log,.txt" />
            </label>
            
            <button 
              onClick={() => {
                const csv = [
                  ['Data/Hora', 'Unidade', 'NSU', 'NSU Rede', 'NSU/AUTE', 'ID Cupom', 'Valor', 'Status', 'Motivo Erro'].join(','),
                  ...transacoes.map(tx => [
                    tx.timestamp,
                    `"${tx.unidade}"`,
                    tx.tEFInf.listHelper[0]?.NSU || '---',
                    tx.extraInfo?.nsuRede || '---',
                    tx.extraInfo?.cupomId || '---',
                    tx.valorTotal,
                    tx.cupom.satXML?.includes('100') ? 'Aprovado' : 'Pendente/Cancelado'
                  ].join(','))
                ].join('\n');
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `auditoria_lukos_${new Date().toISOString().slice(0,10)}.csv`;
                a.click();
              }}
              className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-100 rounded-2xl text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all shadow-sm active:scale-95"
            >
              <Download size={18} className="text-gray-400" />
              <span>Exportar CSV</span>
            </button>
            
            <button className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
              <LayoutGrid size={20} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-8 pb-10 space-y-8">
          {abaAtiva === 'products' ? (
            <PaginaProdutos transacoes={transacoes} />
          ) : abaAtiva === 'customer' ? (
            <PaginaClientes transacoes={transacoes} />
          ) : (
            <>
              {/* Stat Cards */}
              <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <StatCard 
                  title="Volume Total" 
                  value={stats.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} 
                  change="4.7%" 
                  positive={true} 
                />
                <StatCard 
                  title="Aprovados" 
                  value={stats.aprovados.toLocaleString('pt-BR')} 
                  change="Aprovadas" 
                  positive={true} 
                  colorClass="bg-emerald-50 text-emerald-600 border-emerald-100"
                />
                <StatCard 
                  title="Recusados" 
                  value={stats.recusados.toLocaleString('pt-BR')} 
                  change="Recusadas" 
                  positive={false} 
                  colorClass="bg-rose-50 text-rose-600 border-rose-100"
                />
                <StatCard 
                  title="Total de Cupons" 
                  value={stats.count.toLocaleString('pt-BR')} 
                  change="1.2%" 
                  positive={true} 
                />
              </section>

              {/* Table Container */}
              <section className="space-y-6">
                {/* Table Filters */}
                <div className="flex items-center justify-between">
                  <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                    <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-2xl border border-gray-100">
                      {['Todos', 'Pendentes', 'Aprovados', 'Cancelados'].map(tab => (
                        <button
                          key={tab}
                          onClick={() => setFiltroStatus(tab.toLowerCase())}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                            filtroStatus === tab.toLowerCase() ? 'bg-violet-600 text-white shadow-md' : 'text-gray-500 hover:text-black'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                    
                    <div className="h-6 w-[1px] bg-gray-200 hidden md:block" />

                    <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-2xl border border-gray-100">
                      {['Todos', 'Com Valor', 'Sem Valor'].map(tab => (
                        <button
                          key={tab}
                          onClick={() => setFiltroValor(tab.toLowerCase())}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                            filtroValor === tab.toLowerCase() ? 'bg-black text-white shadow-md' : 'text-gray-500 hover:text-black'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input 
                      type="text"
                      placeholder="Pesquisar por NSU, Posto ou Cupom..."
                      value={termoPesquisa}
                      onChange={(e) => setTermoPesquisa(e.target.value)}
                      className="pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-black/5 w-64 transition-all"
                    />
                  </div>
                  <button className="p-2 text-gray-400 hover:text-black">
                    <span className="text-xl font-bold">...</span>
                  </button>
                </div>

                  {/* Main Table Area / Analytics View */}
                  <div className="border border-gray-100 rounded-3xl overflow-hidden bg-white shadow-sm min-h-[400px] flex flex-col">
                    {transacaoSelecionada ? (
                      <TransactionDetail 
                        transacao={transacaoSelecionada} 
                        onClose={() => setIdTransacaoSelecionada(null)} 
                      />
                    ) : (
                      <>
                        {transacoes.length > 0 ? (
                          <>
                            {loading ? (
                              <div className="flex-1 flex flex-col items-center justify-center p-20 text-center">
                                <div className="relative w-32 h-32 mb-8">
                                  <div className="absolute inset-0 border-4 border-violet-100 rounded-full" />
                                  <div 
                                    className="absolute inset-0 border-4 border-violet-600 rounded-full transition-all duration-500 ease-out" 
                                    style={{ 
                                      clipPath: `inset(0 0 0 0)`,
                                      strokeDasharray: '400',
                                      strokeDashoffset: (400 - (400 * progressoImport) / 100).toString(),
                                      transform: 'rotate(-90deg)',
                                      borderTopColor: 'transparent',
                                      borderLeftColor: 'transparent',
                                      borderBottomColor: 'transparent'
                                    }} 
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                                    <span className="text-2xl font-black text-slate-900">{progressoImport}%</span>
                                  </div>
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-2">{statusImport || 'Processando Logs...'}</h3>
                                <div className="w-64 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-violet-600 transition-all duration-500" 
                                    style={{ width: `${progressoImport}%` }} 
                                  />
                                </div>
                              </div>
                            ) : (
                              <>
                                {abaAtiva === 'pagamentos' ? (
                                  <ListaTransacoes 
                                    transacoes={transacoes}
                                    transacaoSelecionada={idTransacaoSelecionada}
                                    onSelecionarTransacao={setIdTransacaoSelecionada}
                                    filtroStatus={filtroStatus}
                                    filtroValor={filtroValor}
                                    termoPesquisa={termoPesquisa}
                                    dataFiltro={dataFiltro}
                                    setDataFiltro={setDataFiltro}
                                    horaInicial={horaInicial}
                                    setHoraInicial={setHoraInicial}
                                    horaFinal={horaFinal}
                                    setHoraFinal={setHoraFinal}
                                  />
                                ) : (
                                  <div className="p-8 bg-gray-50/30 flex-1">
                                    <DashboardCharts 
                                      transacoes={transacoes} 
                                      dataFiltro={dataFiltro}
                                      horaInicial={horaInicial}
                                      horaFinal={horaFinal}
                                    />
                                  </div>
                                )}
                              </>
                            )}
                            
                            {/* Pagination (Mock) */}
                            <div className="px-8 py-6 border-t border-gray-50 flex items-center justify-center gap-4 mt-auto">
                              <button className="text-gray-400">{'<'}</button>
                              <button className="w-8 h-8 bg-green-400 text-white rounded-lg text-sm font-bold shadow-lg shadow-green-100">1</button>
                              <button className="text-gray-500 text-sm font-medium">2</button>
                              <button className="text-gray-500 text-sm font-medium">3</button>
                              <button className="text-gray-500 text-sm font-medium">4</button>
                              <span className="text-gray-400">...</span>
                              <button className="text-gray-500 text-sm font-medium">13</button>
                              <button className="text-gray-400">{'>'}</button>
                            </div>
                          </>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center p-20 text-center">
                            <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mb-6 border border-gray-100">
                              <Download size={32} className="text-gray-300" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Nenhum dado importado</h3>
                            <p className="text-sm text-gray-500 max-w-xs leading-relaxed mb-8">
                              Importe os arquivos de log do sistema para comeÃ§ar a auditar as transaÃ§Ãµes e monitorar o status do PDV.
                            </p>
                            <div className="flex gap-4">
                              <label className="flex items-center gap-2 px-10 py-5 bg-[#75f0a3] text-emerald-900 rounded-[2.5rem] font-black cursor-pointer transition-all shadow-xl shadow-emerald-100 group active:scale-95">
                                <Plus size={24} />
                                <span>Importar Pasta</span>
                                <input type="file" multiple //@ts-ignore 
                                webkitdirectory="" directory="" className="hidden" onChange={handleImportLogs} />
                              </label>
                              <label className="flex items-center gap-2 px-10 py-5 bg-violet-600 text-white rounded-[2.5rem] font-black cursor-pointer transition-all shadow-xl shadow-violet-600/20 group active:scale-95">
                                <Plus size={24} />
                                <span>Importar Arquivos</span>
                                <input type="file" multiple className="hidden" onChange={handleImportLogs} accept=".log,.txt" />
                              </label>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </section>
              </>
            )}
          </div>
      </main>
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

function StatCard({ title, value, change, positive, colorClass }: { title: string, value: string, change: string, positive: boolean, colorClass?: string }) {
  return (
    <div className={`stat-card group ${colorClass || ''}`}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium opacity-70">{title}</p>
        <Info size={16} className="opacity-30 group-hover:opacity-70 transition-opacity" />
      </div>
      <div className="flex items-end justify-between">
        <p className="text-3xl font-black tracking-tighter">{value}</p>
        <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-black ${
          positive ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
        }`}>
          {positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          <span>{change}</span>
        </div>
      </div>
    </div>
  );
}

