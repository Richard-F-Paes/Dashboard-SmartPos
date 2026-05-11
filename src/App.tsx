import { useState, useMemo, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Sidebar } from './components/Sidebar';
import { ListaTransacoes } from './components/ListaTransacoes';
import { TransactionDetail } from './components/TransactionDetail';
import { DashboardCharts } from './components/DashboardCharts';
import type { TransacaoERP, ItemVenda } from './types/transacao';
import { determinarStatus } from './types/transacao';
import { Toaster, toast } from 'sonner';
import _ from 'lodash';
import { useAuditStore } from './store/useAuditStore';

import { MonitorPDV } from './components/MonitorPDV';
import { PaginaConciliacao } from './components/PaginaConciliacao';
import { safeJsonParse } from './lib/utils';
import { 
  Search, 
  Calendar, 
  Clock, 
  Plus,
  Trash2,
  Sun,
  Moon,
  AlertTriangle,
  Download
} from 'lucide-react';
import Papa from 'papaparse';
import { Stepper } from './components/Stepper';

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const { transacoes, setTransacoes } = useAuditStore();
  const [idTransacaoSelecionada, setIdTransacaoSelecionada] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<string>('pagamentos');
  const [termoPesquisa, setTermoPesquisa] = useState<string>('');
  const [termoPesquisaDebounced, setTermoPesquisaDebounced] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const handler = setTimeout(() => setTermoPesquisaDebounced(termoPesquisa), 300);
    return () => clearTimeout(handler);
  }, [termoPesquisa]);
  const [filtroPosto, setFiltroPosto] = useState<string>('todos');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'aprovadas' | 'falhas'>('todos');
  const [dataFiltro, setDataFiltro] = useState<string>('');
  const [horaInicial, setHoraInicial] = useState<string>('');
  const [horaFinal, setHoraFinal] = useState('23:59');
  const [progressoImport, setProgressoImport] = useState(0);
  const [statusImport, setStatusImport] = useState('');
  const [bloqueioFiscalGlobal, setBloqueioFiscalGlobal] = useState(false);

  const filtroValor = 'todos';
  const filtroBico = 'todos';
  const filtroCombustivel = 'todos';
  const filtroFuncionario = 'todos';

  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      setRuntimeError(event.message + " at " + event.filename + ":" + event.lineno);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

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
          const mappedData: TransacaoERP[] = data.map(tx => {
            const extra = tx.raw_data?.extra || {};
            
            return {
              idSessao: tx.id_sessao,
              timestamp: tx.timestamp,
              valorTotal: tx.valor_total,
              unidade: tx.unidade,
              servidor: tx.servidor || 'SVR-LUKOS',
              dispositivo: tx.dispositivo || 'SmartPOS',
              itens: tx.raw_data?.itens || [],
              cliente: tx.raw_data?.cliente,
              extraInfo: { 
                ...extra,
                combustivel: tx.combustivel || extra.combustivel, 
                bico: tx.bico || extra.bico, 
                litros: tx.litros?.toString() || extra.litros, 
                nsu: tx.nsu || extra.nsu,
                logic_number: tx.logic_number || extra.logic_number || tx.raw_data?.logic_number,
                id_funcionario: tx.id_funcionario || extra.id_funcionario,
                cupom_id: tx.cupom_id || extra.cupom_id,
                merchantCode: tx.merchant_code || extra.merchantCode,
                valor_unitario: tx.raw_data?.valor_unitario || extra.valor_unitario,
                motivoErro: tx.raw_data?.erro || extra.motivoErro
              },
              cupom: {
                satXML: tx.status_fiscal,
                recebimentos: { 
                  listHelper: [{ 
                    valorRecebido: tx.valor_total, 
                    tipo: extra.modalidade || extra.tipoOperacao || 'Venda', 
                    formaPagamento: extra.bandeira || extra.cartao || '---' 
                  }] 
                }
              },
              tEFInf: { 
                listHelper: [{ 
                  NSU: tx.nsu || extra.nsu, 
                  Rede: extra.redeAdquirente || extra.rede || 'REDE', 
                  bandeira: extra.bandeira || extra.cartao || 'Cartão' 
                }] 
              },
              eventos: (tx.eventos_log || []).map((e: any) => ({
                timestamp: e.timestamp,
                status: e.status,
                identificacao: e.tipo,
                mensagem: e.mensagem
              }))
            };
          });
          setTransacoes(mappedData);
        }
      } catch (err) {
        console.error('Falha crítica:', err);
        toast.error("Falha na requisição de dados");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const transacoesFiltradas = useMemo(() => {
    return transacoes.filter(tx => {
      // Filtro de Valor
      if (filtroValor !== 'todos') {
        if (filtroValor === 'com valor' && (tx.valorTotal || 0) === 0) return false;
        if (filtroValor === 'sem valor' && (tx.valorTotal || 0) > 0) return false;
      }

      // Filtro de Data e Hora
      if (!tx.timestamp) return true;
      const txDate = new Date(tx.timestamp);
      if (isNaN(txDate.getTime())) return true; // Ignora se data inválida

      const txHora = txDate.getHours().toString().padStart(2, '0') + ':' + txDate.getMinutes().toString().padStart(2, '0');
      const year = txDate.getFullYear();
      const month = String(txDate.getMonth() + 1).padStart(2, '0');
      const day = String(txDate.getDate()).padStart(2, '0');
      const txDataLocal = `${year}-${month}-${day}`;

      if (dataFiltro && txDataLocal !== dataFiltro) return false;
      if (horaInicial && txHora < horaInicial) return false;
      if (horaFinal && txHora > horaFinal) return false;

      // Filtro de Pesquisa
      if (termoPesquisaDebounced) {
        const search = termoPesquisaDebounced.toLowerCase().trim();
        const nsu = tx.extraInfo?.nsu || tx.tEFInf?.listHelper?.[0]?.NSU || '';
        return (
          tx.idSessao.toLowerCase().includes(search) ||
          nsu.toLowerCase().includes(search) ||
          tx.extraInfo?.combustivel?.toLowerCase().includes(search) ||
          tx.extraInfo?.cupomId?.toLowerCase().includes(search) ||
          tx.extraInfo?.cOO?.toLowerCase().includes(search) ||
          (tx.valorTotal || 0).toString().includes(search)
        );
      }

      // Filtros Avançados
      if (filtroPosto !== 'todos' && tx.unidade !== filtroPosto) return false;

      // Filtro de Status
      const isTxAprovada = tx.cupom?.satXML?.includes('100') || (tx as any).statusAuditoria?.encerradoComSucesso || tx.extraInfo?.nProt;
      if (filtroStatus === 'aprovadas' && !isTxAprovada) return false;
      if (filtroStatus === 'falhas' && isTxAprovada) return false;

      if (filtroBico !== 'todos' && tx.extraInfo?.bico !== filtroBico) return false;
      if (filtroCombustivel !== 'todos' && tx.extraInfo?.combustivel !== filtroCombustivel) return false;
      if (filtroFuncionario !== 'todos' && tx.extraInfo?.funcionario !== filtroFuncionario) return false;

      return true;
    });
  }, [transacoes, filtroStatus, filtroValor, termoPesquisa, dataFiltro, horaInicial, horaFinal, filtroBico, filtroCombustivel, filtroFuncionario, filtroPosto]);

  const transacaoSelecionada = useMemo<TransacaoERP | null>(
    () => transacoes.find(tx => tx.idSessao === idTransacaoSelecionada) ?? null,
    [idTransacaoSelecionada, transacoes]
  );

  // Função para zerar o banco de dados e o estado local
  const handleClearData = async () => {
    setLoading(true);
    try {
      await supabase.from('transacoes').delete().neq('id_sessao', '0');
      await supabase.from('eventos_log').delete().neq('id_sessao', '0');
      
      setTransacoes([]);
      setIdTransacaoSelecionada(null);
      toast.success('Base de dados reiniciada');
    } catch (err) {
      console.error(err);
      toast.error("Erro ao limpar dados");
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = () => {
    if (transacoes.length === 0) {
      toast.error('Nenhum dado para exportar');
      return;
    }

    const data = transacoes.map(tx => {
      const status = determinarStatus(tx.cupom.satXML);
      const estornoRequerido = status === 'rejeitada' && !!tx.extraInfo?.nsu;
      const temDissonanciaId = (tx.extraInfo as any)?.idAutomacaoIntent && (tx.extraInfo as any)?.idAutomacaoFinal && (tx.extraInfo as any)?.idAutomacaoIntent !== (tx.extraInfo as any)?.idAutomacaoFinal;
      
      return {
        Sessao: tx.idSessao,
        Data: tx.timestamp,
        Status: status.toUpperCase(),
        Produto: tx.extraInfo?.combustivel || '---',
        Litros: parseFloat(tx.extraInfo?.litros || '0').toFixed(4),
        Valor: tx.valorTotal,
        NSU: tx.extraInfo?.nsu || '---',
        Referencia: (tx.extraInfo as any)?.referencia || '---',
        Bico: tx.extraInfo?.bico || '---',
        ID_Automacao_Intent: (tx.extraInfo as any)?.idAutomacaoIntent || '---',
        ID_Automacao_Final: (tx.extraInfo as any)?.idAutomacaoFinal || '---',
        Encerrante_Inicial: (tx.extraInfo as any)?.encerranteInicial || '---',
        Encerrante_Final: (tx.extraInfo as any)?.encerranteFinal || '---',
        Alertas: [
          estornoRequerido ? 'ESTORNO REQUERIDO' : '',
          temDissonanciaId ? 'FALHA ROTEAMENTO' : '',
          !tx.extraInfo?.bico ? 'FALHA BICO' : ''
        ].filter(Boolean).join(' | ')
      };
    });

    const csv = Papa.unparse(data);
    const blob = new Blob(["\ufeff" + csv], { type: 'text/csv;charset=utf-8;' }); // BOM for Excel
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `auditoria_forense_lukos_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Relatório Forense exportado com sucesso');
  };

  // Engine de Padrões Forenses (Inspirado em Grok)
  const FORENSIC_PATTERNS = {
    bico: [/Bico:?\s*(\d+)/i, /id_bico":(\d+)/i, /idBico":\s*(\d+)/i, /"bico":\s*(\d+)/i, /\[ABAST\].*Bico\s*(\d+)/i, /nroBico":\s*(\d+)/i, /BICO\s+(\d+)/i],
    combustivel: [/Produto:?\s*([^|{]+)/i, /combustivel":\s*"([^"]+)"/i, /xProd":\s*"([^"]+)"/i, /descricao":\s*"([^"]+)"/i, /BICO\s+--\s+•\s+([^\d\n\r]+)/i, /Combust[ií]vel:?\s*([^|{\r\n]+)/i, /nomeCombustivel":\s*"([^"]+)"/i],
    litros: [/Litros:?\s*(\d+(?:[.,]\d+)?)/i, /Volume:?\s*(\d+(?:[.,]\d+)?)/i, /qCom":\s*(\d+(?:[.,]\d+)?)/i, /litros":\s*(\d+(?:[.,]\d+)?)/i, /•\s*(\d+(?:[.,]\d+)?)\s*L/i],
    nsu: [
      /NSU:?\s*(\d+)/i, 
      /txid=([a-f0-9]+)/i, 
      /TransactionId:?\s*([a-zA-Z0-9]+)/i, 
      /NSU_SITEF:?\s*(\d+)/i, 
      /DOC:?\s*(\d+)/i, 
      /NSU_HOST:?\s*(\d+)/i, 
      /DOC_HOST:?\s*(\d+)/i, 
      /CodRespon:?\s*(\d+)/i, 
      /payment_id":\s*"([^"]+)"/i,
      /NSU_LOCAL":\s*"(\d+)"/i,
      /NSU_TEF":\s*"(\d+)"/i,
      /Nsu":\s*"(\d+)"/i,
      /<nsu>(\d+)<\/nsu>/i,
      /HostNSU":\s*"(\d+)"/i,
      /idTransacao":\s*"(\d+)"/i
    ],
    tid: [/TID:?\s*([a-zA-Z0-9]+)/i, /transactionCode":\s*"([^"]+)"/i, /payment_id":\s*"([^"]+)"/i, /"tid":\s*"([^"]+)"/i],
    autorizacao: [/AUTE?:?\s*(\d+)/i, /AUTO:?\s*(\d+)/i, /Autoriza[çc][ãa]o:?\s*(\d+)/i, /AuthCode:?\s*(\d+)/i, /Authorization:?\s*(\d+)/i, /AUTE_HOST:?\s*(\d+)/i, /CV:?\s*(\d+)/i, /Cod\.? Autoriza[çc][ãa]o:?\s*(\d+)/i],
    merchant: [/MID:?\s*(\d+)/i, /MerchantID:?\s*(\d+)/i, /EC:?\s*(\d+)/i, /Estabelecimento:?\s*(\d+)/i, /merchantCode":\s*"([^"]+)"/i, /merchant_id":\s*"([^"]+)"/i],
    fiscal_id: [
      /CupomIdDepois=(\d+)/i, 
      /CupomIdAntes=(\d+)/i, 
      /CupomId=(\d+)/i, 
      /COO[=:]\s*(\d+)/i, 
      /nNF[=:]\s*(\d+)/i, 
      /id_cupom":\s*(\d+)/i, 
      /Cupom:\s*(\d+)/i, 
      /numero_nota":\s*(\d+)/i,
      /COO:\s*(\d+)/i,
      /Número do Cupom:\s*(\d+)/i,
      /NumCupom":\s*(\d+)/i,
      /extrato":\s*(\d+)/i
    ],
    id_abastecimento: [/^ID\s*(\d+)$/im, /id_abastecimento":\s*(\d+)/i, /ID Abastecimento:\s*(\d+)/i, /\[ABAST\].*ID\s*(\d+)/i],
    cliente: [/CPF:?\s*(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/, /CNPJ:?\s*(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/, /destinatario_cpf":\s*"(\d+)"/i],
    veiculo: [/Placa:?\s*([A-Z]{3}-?\d[A-Z0-9]\d{2})/i, /Placa:?\s*([A-Z]{3}\d{4})/i],
    chave_acesso: [/Chave:?\s*(\d{44})/i, /chaveAcesso":\s*"(\d{44})"/i, /chNFe":\s*"(\d{44})"/i, /infNFe chNFe="(\d{44})"/i],
    ncm: [/NCM:?\s*(\d+)/i, /ncm":\s*"(\d+)"/i],
    cfop: [/CFOP:?\s*(\d+)/i, /cfop":\s*"(\d+)"/i],
    serie: [/Série:?\s*(\d+)/i, /serie":\s*(\d+)/i, /\[SERIE\]\s*(\d+)/i],
    valor_total: [
      /vNF":\s*(\d+(?:[.,]\d+)?)/i, 
      /vTotal":\s*(\d+(?:[.,]\d+)?)/i, 
      /valorTotal":\s*(\d+(?:[.,]\d+)?)/i, 
      /ValorTotal":\s*(\d+(?:[.,]\d+)?)/i,
      /valor":\s*"(\d+(?:[.,]\d+)?)"/i,
      /R\$\s*(\d+(?:[.,]\d+)?)/i,
      /Total[=:]\s*(\d+(?:[.,]\d+)?)/i,
      /vProd":\s*(\d+(?:[.,]\d+)?)/i,
      /amount":\s*(\d+(?:[.,]\d+)?)/i
    ],
    id_automacao: [/id_automacao":\s*(\d+)/i, /idAutomacao":\s*(\d+)/i, /idAutomacao:\s*(\d+)/i, /id_automacao=(\d+)/i, /"id":\s*(\d+)/i],
    encerrante: [/Encerrante:?\s*(\d+(?:[.,]\d+)?)/i, /encerrante":\s*(\d+(?:[.,]\d+)?)/i, /leituraHodometro":\s*(\d+(?:[.,]\d+)?)/i, /"valor":\s*(\d+(?:[.,]\d+)?)/i],
    referencia: [/Referencia:?\s*(\d+)/i, /referencia":\s*"(\d+)"/i, /ref":\s*"(\d+)"/i, /Referencia\s*([0-9]{6})/i],
    protocolo: [/nProt:?\s*(\d+)/i, /protocolo":\s*"(\d+)"/i, /nProt":\s*"(\d+)"/i],
    cstat: [/cStat:?\s*(\d+)/i, /cStat":\s*(\d+)/i]
  };

  const applyPattern = (line: string, patterns: RegExp[]) => {
    for (const p of patterns) {
      const m = line.match(p);
      if (m) return m[1];
    }
    return null;
  };

  // Extração Universal "Fuzzy" para lidar com mudanças no log
  const universalExtract = (line: string) => {
    const extra: Record<string, any> = {};

    // Suporte a Layout FEBRABAN (Posicional)
    if (line.length >= 240) {
      // Valor Total: 198 a 215
      const valorFebraban = line.substring(197, 215).trim();
      if (valorFebraban) extra.valorTotal = (parseFloat(valorFebraban) / 100).toString();
      
      // Data/Hora: 144 a 157
      const dataFebraban = line.substring(143, 157).trim();
      if (dataFebraban) extra.timestamp = dataFebraban;
      
      // ID Transação (NSA): 158 a 163
      const nsaFebraban = line.substring(157, 163).trim();
      if (nsaFebraban) extra.nsa = nsaFebraban;
    }

    const cleanLine = line.replace(/[{}()]/g, ' ');
    const pairs = cleanLine.split(/[|;,]/);
    
    pairs.forEach(p => {
      const parts = p.split(/[=:]/);
      if (parts.length >= 2) {
        const key = parts[0].trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
        const val = parts.slice(1).join(':').trim(); // Handle values with colons
        if (key && val) {
          extra[key] = val;
        }
      }
    });

    // Normalização de Campos Forenses & TransacaoPista & PagSeguro
    const aliases: Record<string, string[]> = {
      valorTotal: ['total_amount', 'amount', 'valor', 'total', 'vprod', 'vtotal', 'valortotal', 'valor_final'],
      nsu: ['nsu', 'payment_id', 'nsu_autorizadora', 'transactioncode', 'txid', 'transactionid', 'nsu_host', 'nsu_sitef', 'nsa'],
      autorizacao: ['auth_code', 'authorization', 'cv', 'codigo_auth', 'authcode', 'cod_autorizacao'],
      tid: ['tid', 'transaction_id', 'transactioncode', 'payment_id'],
      merchant: ['mid', 'merchant_id', 'establishment', 'ec', 'merchantcode'],
      status: ['status', 'result', 'return_code', 'status_interno', 'returncode'],
      bandeira: ['brand', 'card_brand', 'bandeira_cartao', 'cartao', 'cardbrand'],
      gateway: ['gateway', 'adquirente', 'gateway_nome', 'cardbrand'],
      finalCartao: ['card_last_digits', 'final_cartao', 'last4'],
      bico: ['bico', 'nrobico', 'id_bico', 'idbico', 'pump', 'id_abastecimento', 'userreference', 'bico_origem'],
      combustivel: ['produto', 'combustivel', 'xprod', 'descricao', 'descprod'],
      litros: ['litros', 'volume', 'qcom', 'qtd'],
      cupomId: ['cupomid', 'id_cupom', 'idcupom', 'coo', 'nnf', 'numerocupon', 'numeronota', 'transactioncode']
    };

    Object.entries(aliases).forEach(([normalizedKey, potentialFields]) => {
      potentialFields.forEach(f => {
        if (extra[f.toLowerCase()] !== undefined && !extra[normalizedKey]) {
          let val = extra[f.toLowerCase()];
          
          // Trata conversão de centavos para reais (PagSeguro/Cielo)
          if (normalizedKey === 'valorTotal' && parseFloat(val) > 1000 && !val.includes('.') && !val.includes(',')) {
             val = (parseFloat(val) / 100).toString();
          }

          extra[normalizedKey] = val;
        }
      });
    });

    // Se houver data e hora separados (PagSeguro), combina em timestamp
    if (extra.date && extra.time && !extra.timestamp) {
       extra.timestamp = `${extra.date}T${extra.time}`;
    }

    return extra;
  };

  const handleImportLogs = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setLoading(true);
    setProgressoImport(5);
    setStatusImport('Limpando base anterior...');
    setTransacoes([]); 
    setBloqueioFiscalGlobal(false);    
    try {
      await supabase.from('transacoes').delete().neq('id_sessao', '0');
      await supabase.from('eventos_log').delete().neq('id_sessao', '0');

      const globalSessoesMap = new Map<string, {line: string, source: string}[]>();
      const totalFiles = files.length;

      for (let i = 0; i < totalFiles; i++) {
        const file = files[i];
        setStatusImport(`Lendo arquivo ${i + 1}/${totalFiles}...`);
        setProgressoImport(Math.floor(10 + (i / totalFiles) * 20));

        const text = await file.text();
        
        if (file.name.toLowerCase().endsWith('.csv')) {
           const results = Papa.parse(text, { header: true, skipEmptyLines: true });
           results.data.forEach((row: any, idx) => {
              const rowId = row.guid || row.id || row.nsu || `CSV_ROW_${idx}`;
              if (!globalSessoesMap.has(rowId)) globalSessoesMap.set(rowId, []);
              globalSessoesMap.get(rowId)?.push({ line: JSON.stringify(row), source: file.name });
           });
           continue;
        }

        const lines = text.split(/\r?\n/);
        let lastKnownGuid: string | null = null;
        const fileNameAsSession = `LOG_${file.name.toUpperCase().replace(/\W/g, '_')}`;
        
        lines.forEach(line => {
          let trimmed = line.trim();
          if (!trimmed) return;
          
          if (trimmed.includes('<< BLOQUEIO >> NFCe(s) excedeu prazo de envio')) {
            setBloqueioFiscalGlobal(true);
          }

          const guidMatch = trimmed.match(/GuidSessao=\{([A-F0-9\-]+)\}/i) || 
                           trimmed.match(/Sessao:\s*\{([A-F0-9\-]+)\}/i) ||
                           trimmed.match(/([a-f0-9]{8}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{12})/i);
          if (guidMatch) {
            const guid = guidMatch[1] || guidMatch[0];
            lastKnownGuid = guid.replace(/[{}]/g, '').toUpperCase();
          }
          const activeSession = lastKnownGuid || fileNameAsSession;
          if (!globalSessoesMap.has(activeSession)) globalSessoesMap.set(activeSession, []);
          globalSessoesMap.get(activeSession)?.push({ line: trimmed, source: file.name });
        });
      }

      const novasTransacoes: TransacaoERP[] = [];
      const transacoesParaUpsert: any[] = [];
      const eventosParaInserir: any[] = [];
      const totalSessoes = globalSessoesMap.size;
      let sCount = 0;
      
      for (const [guid, sLines] of globalSessoesMap.entries()) {
        sCount++;
        setProgressoImport(Math.floor(30 + (sCount / totalSessoes) * 40));
        setStatusImport(`Analisando sessões (${sCount}/${totalSessoes})...`);

        let valor = 0, firstTimestamp = '', currentGuid = guid;
        let combustivel = '', cupomId = '', bico = '', litros = '', nsu = '', merchantCode = '';
        let bico_local = '', combustivel_local = '', litros_local = '', danfe_gerado_local = false, id_abast_local = '';
        let ncm = '', cfop = '', chave_acesso = '', serie = '', nProt = '', tid = '';
        let xNome = '', emissor_cnpj = '', emissor_endereco = '', modalidade_pagamento = '', bandeira = '';
        let unidade = 'Unidade Larraia', logic_number = 'SmartPOS-01';
        let itensVenda: ItemVenda[] = [];
        let teveBloqueioFiscal = false;
        let idAutomacaoIntent = '', idAutomacaoFinal = '';
        let encerranteInicial = '', encerranteFinal = '';
        let referencia = '';

        sLines.forEach(({ line: l }) => {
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

          const bMatch = applyPattern(l, FORENSIC_PATTERNS.bico);
          if (bMatch && !bico_local) bico_local = bMatch;
          const pMatch = applyPattern(l, FORENSIC_PATTERNS.combustivel);
          if (pMatch && !combustivel_local) combustivel_local = pMatch.trim();
          const ltMatch = applyPattern(l, FORENSIC_PATTERNS.litros);
          if (ltMatch && !litros_local) litros_local = ltMatch;
          const nMatch = applyPattern(l, FORENSIC_PATTERNS.nsu);
          if (nMatch && !nsu) nsu = nMatch;
          const fMatch = applyPattern(l, FORENSIC_PATTERNS.fiscal_id);
          if (fMatch && !cupomId) cupomId = fMatch;
          const idaMatch = applyPattern(l, FORENSIC_PATTERNS.id_abastecimento);
          if (idaMatch && !id_abast_local) id_abast_local = idaMatch;
          
          const vMatch = applyPattern(l, (FORENSIC_PATTERNS as any).valor_total);
          if (vMatch) {
            const parsed = parseFloat(vMatch.replace(',', '.'));
            if (parsed > valor) valor = parsed;
          }

          const protMatch = applyPattern(l, (FORENSIC_PATTERNS as any).protocolo);
          if (protMatch && !nProt) nProt = protMatch;

          const chMatch = applyPattern(l, (FORENSIC_PATTERNS as any).chave_acesso);
          if (chMatch && !chave_acesso) chave_acesso = chMatch;
          const sMatch = applyPattern(l, (FORENSIC_PATTERNS as any).serie);
          if (sMatch && !serie) serie = sMatch;
          const ncmMatch = applyPattern(l, (FORENSIC_PATTERNS as any).ncm);
          if (ncmMatch && !ncm) ncm = ncmMatch;
          const cfopMatch = applyPattern(l, (FORENSIC_PATTERNS as any).cfop);
          if (cfopMatch && !cfop) cfop = cfopMatch;

          const idaMatchFull = applyPattern(l, (FORENSIC_PATTERNS as any).id_automacao);
          if (idaMatchFull) {
            if (!idAutomacaoIntent) idAutomacaoIntent = idaMatchFull;
            idAutomacaoFinal = idaMatchFull;
          }

          const encMatch = applyPattern(l, (FORENSIC_PATTERNS as any).encerrante);
          if (encMatch) {
            if (!encerranteInicial) encerranteInicial = encMatch;
            encerranteFinal = encMatch;
          }
          
          const refMatch = applyPattern(l, (FORENSIC_PATTERNS as any).referencia);
          if (refMatch && !referencia) referencia = refMatch;

          const nProtMatch = applyPattern(l, (FORENSIC_PATTERNS as any).protocolo);
          if (nProtMatch && !cupomId) cupomId = nProtMatch; // Protocolo como fallback de ID fiscal
          
          // Aplica Extração Fuzzy Universal para cobrir mudanças imprevistas
          const fuzzyData = universalExtract(l);
          if (fuzzyData.cupomId && !cupomId) cupomId = fuzzyData.cupomId;
          if (fuzzyData.nsu && !nsu) nsu = fuzzyData.nsu;
          if (fuzzyData.bico && !bico_local) bico_local = fuzzyData.bico;
          if (fuzzyData.combustivel && !combustivel_local) combustivel_local = fuzzyData.combustivel;
          if (fuzzyData.litros && !litros_local) litros_local = fuzzyData.litros;
          if (fuzzyData.valorTotal && valor === 0) valor = parseFloat(fuzzyData.valorTotal.replace(',', '.'));
          if (fuzzyData.timestamp && !firstTimestamp) firstTimestamp = fuzzyData.timestamp;

          if (l.includes('BICO -- •')) {
            const prodMatch = l.match(/BICO -- •\s+([^\d]+)\s+(\d+(?:[.,]\d+)?)\s*L/i);
            if (prodMatch && itensVenda.length === 0) {
              itensVenda.push({
                nome: prodMatch[1].trim(),
                quantidade: parseFloat(prodMatch[2].replace(',', '.')),
                valorUnitario: 0,
                valorTotal: 0
              });
              if (!combustivel_local) combustivel_local = prodMatch[1].trim();
              if (!litros_local) litros_local = prodMatch[2].replace(',', '.');
            }
          }

          if (l.includes('{')) {
            const jsonStart = l.indexOf('{');
            const jsonEnd = l.lastIndexOf('}') + 1;
            if (jsonEnd > jsonStart) {
              const data = safeJsonParse(l.slice(jsonStart, jsonEnd));
              if (data) {
                // Função auxiliar para busca recursiva de chaves
                const findVal = (obj: any, key: string): any => {
                  if (!obj || typeof obj !== 'object') return null;
                  if (obj[key] !== undefined) return obj[key];
                  for (const k in obj) {
                    const res = findVal(obj[k], key);
                    if (res !== null) return res;
                  }
                  return null;
                };

                const val_coo = findVal(data, 'coo') || findVal(data, 'COO') || findVal(data, 'numero_nota') || findVal(data, 'numeroNota') || findVal(data, 'NumCupom') || findVal(data, 'idCupom') || findVal(data, 'Número do Cupom') || findVal(data, 'coo_sat') || findVal(data, 'nCFe');
                if (val_coo && !cupomId) cupomId = val_coo.toString();

                const val_nsu = findVal(data, 'nsu') || findVal(data, 'NSU') || findVal(data, 'nsu_host') || findVal(data, 'nsu_sitef') || 
                                findVal(data, 'NSU_LOCAL') || findVal(data, 'NSU_TEF') || findVal(data, 'HostNSU') || findVal(data, 'idTransacao') ||
                                findVal(data, 'payment_id') || findVal(data, 'transactionId') || findVal(data, 'NSU_SITEF_HOST') ||
                                findVal(data, 'NSU_HOST_LOCAL') || findVal(data, 'nsu_pos') || findVal(data, 'NsuLocal') || findVal(data, 'NsuHost');
                if (val_nsu && !nsu) nsu = val_nsu.toString();

                const val_tid = findVal(data, 'tid') || findVal(data, 'TID') || findVal(data, 'transactionCode') || findVal(data, 'payment_id');
                if (val_tid && !tid) tid = val_tid.toString();

                const val_nProt = findVal(data, 'nProt') || findVal(data, 'protocolo') || findVal(data, 'numero_protocolo') || findVal(data, 'protocol');
                if (val_nProt && !nProt) nProt = val_nProt.toString();

                const val_chave = findVal(data, 'chave_acesso') || findVal(data, 'chaveAcesso') || findVal(data, 'chNFe');
                if (val_chave && !chave_acesso) chave_acesso = val_chave.toString();

                const val_serie = findVal(data, 'serie') || findVal(data, 'serie_nota') || findVal(data, 'nSerie');
                if (val_serie && !serie) serie = val_serie.toString();

                const val_total = findVal(data, 'vNF') || findVal(data, 'vTotal') || findVal(data, 'valorTotal') || findVal(data, 'ValorTotal') || findVal(data, 'total') || findVal(data, 'amount') || findVal(data, 'valor_total') || findVal(data, 'valor');
                if (val_total) {
                  const parsedVal = parseFloat(val_total.toString().replace(',', '.'));
                  if (parsedVal > 0) valor = parsedVal; // Overwrite if we find a real value
                }

                if (data?.sessao) {
                  if (data.sessao.guidSessao) currentGuid = data.sessao.guidSessao.replace(/[{}]/g, '').toUpperCase();
                  if (data.sessao.merchantCode) merchantCode = data.sessao.merchantCode;
                }
                if (data?.abastecimento) {
                  if (data.abastecimento.produto) {
                    const p = data.abastecimento.produto;
                    if (p.descricao) combustivel = p.descricao;
                    if (p.ncm) ncm = p.ncm;
                    if (p.cfop) cfop = p.cfop;
                  }
                  if (data.abastecimento.valores) {
                    const v = data.abastecimento.valores;
                    if (v.valorTotal) valor = v.valorTotal;
                    if (v.litros) litros = v.litros.toString();
                  }
                  if (data.abastecimento.idAbastecimento) id_abast_local = data.abastecimento.idAbastecimento.toString();
                  if (data.abastecimento.bico) {
                    if (data.abastecimento.bico.descricao) bico = data.abastecimento.bico.descricao;
                  }
                }
                
                const val_xNome = findVal(data, 'xNome') || findVal(data, 'razaoSocial') || findVal(data, 'NomeFantasia') || findVal(data, 'MerchantName') || findVal(data, 'xFant');
                if (val_xNome && !xNome) xNome = val_xNome.toString();
                
                const val_cnpj = findVal(data, 'CNPJ') || findVal(data, 'cnpj') || findVal(data, 'Cnpj');
                if (val_cnpj && !emissor_cnpj) emissor_cnpj = val_cnpj.toString();

                const val_lgr = findVal(data, 'xLgr') || findVal(data, 'logradouro');
                const val_nro = findVal(data, 'nro') || findVal(data, 'numero');
                const val_bairro = findVal(data, 'xBairro') || findVal(data, 'bairro');
                if (val_lgr && !emissor_endereco) {
                   emissor_endereco = `${val_lgr}${val_nro ? ', '+val_nro : ''}${val_bairro ? ' - '+val_bairro : ''}`;
                }
                
                // Busca profunda específica para emitente
                if (data?.emit?.xNome) xNome = data.emit.xNome;
                if (data?.emit?.CNPJ) emissor_cnpj = data.emit.CNPJ;
                if (data?.infNFe?.emit?.xNome) xNome = data.infNFe.emit.xNome;

                if (data?.cupom?.idCupom) cupomId = data.cupom.idCupom.toString();
                if (data?.cupom?.numero_nota) cupomId = data.cupom.numero_nota.toString();
                if (data?.cupom?.chave_acesso) chave_acesso = data.cupom.chave_acesso;
                if (data?.cupom?.serie) serie = data.cupom.serie.toString();
                
                if (data?.venda?.itens) {
                  itensVenda = data.venda.itens.map((it: any) => ({
                    nome: it?.xProd || it?.descricao || it?.nome || 'Produto',
                    quantidade: parseFloat(it?.qCom || it?.quantidade || 0),
                    valorUnitario: parseFloat(it?.vUnCom || it?.valorUnitario || 0),
                    valorTotal: parseFloat(it?.vProd || it?.valorTotal || 0)
                  }));
                }

                if (data.recebeCupom?.dadosTEFResumo?.NSU) nsu = data.recebeCupom.dadosTEFResumo.NSU;
                if (data.recebeCupom?.dadosTEFResumo?.Referencia) referencia = data.recebeCupom.dadosTEFResumo.Referencia;

                // Captura de Forma de Pagamento e Bandeira (Dados Soltos)
                const pgto = findVal(data, 'modalidade') || findVal(data, 'tipoOperacao') || findVal(data, 'forma_pagamento');
                const band = findVal(data, 'bandeira') || findVal(data, 'tipoGP') || findVal(data, 'rede');
                if (pgto && !modalidade_pagamento) modalidade_pagamento = pgto.toString();
                if (band && !bandeira) bandeira = band.toString();
                
                // Reforço no ID do Abastecimento
                const idAb = findVal(data, 'idAbastecimento') || findVal(data, 'id_abast') || findVal(data, 'id_automacao');
                if (idAb && !id_abast_local) id_abast_local = idAb.toString();
              }
            }
          }

          // Fallback via Regex para nomes e dados fiscais em XML bruto
          if (!xNome) {
            const xNomeMatch = l.match(/<xNome>([^<]+)<\/xNome>/i) || l.match(/"xNome":\s*"([^"]+)"/i);
            if (xNomeMatch) xNome = xNomeMatch[1];
          }
          if (!emissor_cnpj) {
            const cnpjMatch = l.match(/<CNPJ>([^<]+)<\/CNPJ>/i) || l.match(/"CNPJ":\s*"([^"]+)"/i);
            if (cnpjMatch) emissor_cnpj = cnpjMatch[1];
          }
          if (!emissor_endereco) {
             const logradouro = l.match(/<xLgr>([^<]+)<\/xLgr>/i);
             const numero = l.match(/<nro>([^<]+)<\/nro>/i);
             const bairro = l.match(/<xBairro>([^<]+)<\/xBairro>/i);
             if (logradouro) emissor_endereco = `${logradouro[1]}${numero ? ', '+numero[1] : ''}${bairro ? ' - '+bairro[1] : ''}`;
          }

          // --- FALLBACK DE REGEX (AUDITORIA DE ÚLTIMA INSTÂNCIA) ---
          if (!nsu) {
            const nsuMatch = l.match(/NSU:?\s*(\d+)/i) || l.match(/nsu_pos[:=]\s*"?(\d+)"?/i) || l.match(/NSU_SITEF_HOST[:=]\s*"?(\d+)"?/i);
            if (nsuMatch) nsu = nsuMatch[1];
          }
          if (valor === 0) {
            const valMatch = l.match(/valor[:=]\s*"?(\d+(?:[.,]\d+)?)"?/i) || l.match(/R\$\s*(\d+(?:[.,]\d+)?)/i) || l.match(/vNF[:=]\s*"?(\d+(?:[.,]\d+)?)"?/i);
            if (valMatch) valor = parseFloat(valMatch[1].replace(',', '.'));
          }
          if (!cupomId) {
            const cooMatch = l.match(/COO[:=]\s*"?(\d+)"?/i) || l.match(/NumCupom[:=]\s*"?(\d+)"?/i) || l.match(/id_cupom[:=]\s*"?(\d+)"?/i);
            if (cooMatch) cupomId = cooMatch[1];
          }
          if (!chave_acesso) {
            const chaveMatch = l.match(/\b(\d{44})\b/);
            if (chaveMatch) chave_acesso = chaveMatch[1];
          }
        });

        const hasFiscalSuccess = sLines.some(({ line }) => 
          line.includes('cStat: 100') || 
          line.includes('cStat": 100') || 
          line.includes('nProt') ||
          line.includes('<cStat>100</cStat>') ||
          line.toLowerCase().includes('approved') ||
          line.includes('endToEndId') ||
          line.includes('finalizado com sucesso')
        );

        const statusFinal = hasFiscalSuccess ? 'aprovada' : 
          (sLines.some(({ line }) => line.toLowerCase().includes('erro') || line.toLowerCase().includes('rejeitad')) ? 'rejeitada' : 'pendente');
        
        const finalEvents: any[] = [];
        danfe_gerado_local = false;

        sLines.forEach(({ line: l, source: src }) => {
          const tsMatch = l.match(/(\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2})/) || l.match(/(\d{2}:\d{2}:\d{2})/);
          const timestamp = tsMatch ? tsMatch[0] : '';
          if (l.includes('DANFe PNG gerado com sucesso')) danfe_gerado_local = true;

          finalEvents.push({
            timestamp,
            status: l.toLowerCase().includes('erro') ? 'erro' : 'informativo',
            identificacao: src, // Identificação do Log de Origem
            mensagem: l.length > 500 ? l.slice(0, 500) + '...' : l
          });
        });

        // Fallback: se valor ainda é 0, soma os itens da venda ou busca em fragmentos residuais
        if (valor === 0 && itensVenda.length > 0) {
          valor = itensVenda.reduce((acc, it) => acc + it.valorTotal, 0);
        }

        const finalCombustivel = typeof combustivel === 'object' ? ((combustivel as any).nome || (combustivel as any).descricao || '---') : (combustivel || combustivel_local || '---');

        const transacao: TransacaoERP = {
          idSessao: currentGuid,
          timestamp: firstTimestamp || new Date().toISOString(),
          valorTotal: valor,
          unidade,
          servidor: 'SVR-LUKOS',
          dispositivo: 'SmartPOS',
          itens: itensVenda,
          extraInfo: {
            logic_number, 
            cupomId, 
            bico: bico || bico_local,
            combustivel: finalCombustivel,
            litros: litros || litros_local,
            nsu,
            tid,
            nProt: nProt,
            ncm,
            cfop,
            chave_acesso,
            serie_nota: serie,
            numero_nota: cupomId,
            cOO: cupomId,
            idAbastecimento: id_abast_local,
            danfeGerado: danfe_gerado_local,
            emissorNome: xNome || 'EMISSOR NÃO IDENTIFICADO',
            emissorCNPJ: emissor_cnpj || '---',
            emissorEndereco: emissor_endereco || 'ENDEREÇO NÃO LOCALIZADO NO LOG',
            modalidade_pagamento,
            bandeira,
            merchantCode,
            idAutomacaoIntent,
            idAutomacaoFinal,
            encerranteInicial,
            encerranteFinal,
            referencia
          },
          cupom: {
            satXML: statusFinal === 'aprovada' ? 'cStat=100' : 'cStat=0',
            recebimentos: { listHelper: [] }
          },
          tEFInf: { listHelper: [] },
          eventos: finalEvents,
          statusAuditoria: {
            guid: currentGuid,
            encerradoComSucesso: statusFinal === 'aprovada',
            teveBloqueioFiscal,
            nsu
          }
        };

        novasTransacoes.push(transacao);
      }

      // --- MOTOR DE CORRELAÇÃO E RECONCILIAÇÃO (ILOF) ---
      setStatusImport('Executando Handshake de Reconciliação...');
      setProgressoImport(85);
      
      const pendentesNsu = novasTransacoes.filter(t => (t.extraInfo?.bico && t.extraInfo?.bico !== '---') && !t.extraInfo?.nsu);
      const orfaosNsu = novasTransacoes.filter(t => t.extraInfo?.nsu && (!t.extraInfo?.bico || t.extraInfo?.bico === '---'));
      
      const transacoesReconciliadas = novasTransacoes.filter(t => !pendentesNsu.includes(t) && !orfaosNsu.includes(t));
      
      pendentesNsu.forEach(p => {
        const idAbast = p.extraInfo?.idAbastecimento;
        const refNsu = (p.extraInfo as any)?.referencia || p.extraInfo?.cupomId || p.extraInfo?.cOO;
        const idAut = (p.extraInfo as any)?.idAutomacaoIntent || (p.extraInfo as any)?.idAutomacaoFinal;
        
        // --- VIGAS DE AMARRAÇÃO (JOIN FORENSE) ---
        // Prioridade 1: Referência Direta (NSU ou Referência do Gateway)
        let match = orfaosNsu.find(o => 
          (refNsu && ((o.extraInfo as any)?.referencia === refNsu || o.extraInfo?.nsu === refNsu || o.extraInfo?.cupomId === refNsu))
        );

        // Prioridade 2: ID de Automação ou Abastecimento
        if (!match) {
          match = orfaosNsu.find(o => 
            (idAbast && o.extraInfo?.idAbastecimento === idAbast) || 
            (idAut && ((o.extraInfo as any)?.idAutomacaoIntent === idAut || (o.extraInfo as any)?.idAutomacaoFinal === idAut))
          );
        }

        // Prioridade 3: Janela Temporal (Margem de ±10 minutos) - Fallback de Última Instância
        if (!match) {
          const pTime = new Date(p.timestamp).getTime();
          match = orfaosNsu.find(o => {
            const oTime = new Date(o.timestamp).getTime();
            return Math.abs(pTime - oTime) < 10 * 60 * 1000;
          });
        }

        if (match) {
          // --- RECONCILIADOR DE DADOS (CURA DE PAYLOAD) ---
          // Identifica transações com Sucesso Financeiro (NSU) mas Vácuo Físico (Bico/Litros)
          const bicoRecuperado = p.extraInfo?.bico || match.extraInfo?.bico;
          const litrosRecuperados = p.extraInfo?.litros || match.extraInfo?.litros;

          p.extraInfo = { 
            ...p.extraInfo, 
            nsu: p.extraInfo?.nsu || match.extraInfo?.nsu,
            tid: (p.extraInfo as any)?.tid || (match.extraInfo as any)?.tid,
            bico: bicoRecuperado,
            litros: litrosRecuperados,
            encerranteInicial: (p.extraInfo as any)?.encerranteInicial || (match.extraInfo as any)?.encerranteInicial,
            encerranteFinal: (p.extraInfo as any)?.encerranteFinal || (match.extraInfo as any)?.encerranteFinal
          } as any;
          
          const camposRecuperados = [];
          if (!p.extraInfo?.bico && bicoRecuperado) camposRecuperados.push(`Bico (${bicoRecuperado})`);
          if ((!p.extraInfo?.litros || p.extraInfo?.litros === '0') && litrosRecuperados) camposRecuperados.push(`Litros (${litrosRecuperados}L)`);

          p.eventos = [...p.eventos, {
            timestamp: new Date().toLocaleTimeString(),
            status: 'sucesso',
            identificacao: 'Motor Reconciliação',
            mensagem: `Cura de Payload: Dados físicos recuperados via Handshake de Automação. ${camposRecuperados.length > 0 ? 'Campos restaurados: ' + camposRecuperados.join(', ') : 'Vínculo financeiro-físico estabelecido.'}`
          }];
          
          // Remove do pool de órfãos para evitar duplicidade
          const idx = orfaosNsu.indexOf(match);
          if (idx > -1) orfaosNsu.splice(idx, 1);
        }
        
        transacoesReconciliadas.push(p);
      });
      
      // --- VETO AO VAZIO (AUDITORIA DE INTEGRIDADE) ---
      // Proibir o descarte de registros com Litros > 0 ou rastro de NSU.
      // Se houve vazão física ou intenção financeira, o dado DEVE ser preservado para auditoria.
      orfaosNsu.forEach(o => {
        const temLitros = parseFloat(o.extraInfo?.litros || '0') > 0;
        o.eventos.push({
          timestamp: new Date().toLocaleTimeString(),
          status: 'erro',
          identificacao: 'Auditoria',
          mensagem: temLitros 
            ? 'Veto ao Vazio: Vazão física detectada, mas sem vínculo financeiro. Risco de Perda de Receita.' 
            : 'Vácuo de Payload: Transação bancária sem registro de massa física (Litros).'
        });
        transacoesReconciliadas.push(o);
      });
      
      setTransacoes(transacoesReconciliadas);

      // Prepara dados para o Supabase a partir das transações reconciliadas
      transacoesReconciliadas.forEach(transacao => {
        transacoesParaUpsert.push({
          id_sessao: transacao.idSessao,
          timestamp: transacao.timestamp,
          valor_total: transacao.valorTotal,
          unidade: transacao.unidade,
          status_fiscal: transacao.cupom.satXML,
          combustivel: transacao.extraInfo?.combustivel,
          bico: transacao.extraInfo?.bico,
          litros: transacao.extraInfo?.litros ? parseFloat(transacao.extraInfo.litros) : 0,
          nsu: transacao.extraInfo?.nsu,
          merchant_code: transacao.extraInfo?.merchantCode,
          raw_data: {
            itens: transacao.itens,
            extra: transacao.extraInfo
          }
        });

        transacao.eventos.forEach(ev => {
          eventosParaInserir.push({
            id_sessao: transacao.idSessao,
            timestamp: ev.timestamp || transacao.timestamp,
            status: ev.status,
            tipo: ev.identificacao,
            mensagem: ev.mensagem
          });
        });
      });

      // Envio em lotes para o Supabase (Batching de 500 itens)
      const BATCH_SIZE = 500;
      
      if (transacoesParaUpsert.length > 0) {
        setStatusImport(`Salvando transações no banco...`);
        for (let i = 0; i < transacoesParaUpsert.length; i += BATCH_SIZE) {
          const chunk = transacoesParaUpsert.slice(i, i + BATCH_SIZE).map(tx => ({
            ...tx,
            valor_total: isNaN(tx.valor_total) ? 0 : tx.valor_total,
            litros: isNaN(tx.litros) ? 0 : tx.litros,
            raw_data: tx.raw_data || {}
          }));
          
          const { error } = await supabase.from('transacoes').upsert(chunk, { onConflict: 'id_sessao' });
          if (error) {
            console.error("Erro no lote de transações:", error);
            console.log("Dados que falharam:", chunk);
          }
          setProgressoImport(Math.floor(70 + (i / transacoesParaUpsert.length) * 15));
        }
      }

      if (eventosParaInserir.length > 0) {
        setStatusImport(`Salvando eventos forenses...`);
        for (let i = 0; i < eventosParaInserir.length; i += BATCH_SIZE) {
          const chunk = eventosParaInserir.slice(i, i + BATCH_SIZE).map(ev => ({
            ...ev,
            mensagem: ev.mensagem?.slice(0, 1000) || ''
          }));
          
          // Alguns bancos não permitem upsert sem PK clara em eventos, tentamos insert normal primeiro
          const { error } = await supabase.from('eventos_log').upsert(chunk, { onConflict: 'id_sessao,mensagem' });
          if (error) {
             // Se falhar o upsert por falta de constraint, tentamos insert e ignoramos erros de duplicidade
             await supabase.from('eventos_log').insert(chunk);
          }
          setProgressoImport(Math.floor(85 + (i / eventosParaInserir.length) * 10));
        }
      }

      setTransacoes(prev => [...novasTransacoes, ...prev]);
      toast.success(`${novasTransacoes.length} sessões importadas com sucesso!`);
    } catch (err: any) {
      console.error("ERRO CRÍTICO NA IMPORTAÇÃO:", err);
      const msg = err?.message || "Erro desconhecido";
      toast.error("Falha ao processar logs", {
        description: `Detalhe técnico: ${msg.slice(0, 100)}`
      });
      setRuntimeError(`Falha na Importação: ${msg}`);
    } finally {
      setLoading(false);
      setProgressoImport(0);
      setStatusImport('');
    }
  };

  return (
    <div className={`fixed inset-0 flex font-sans overflow-hidden transition-colors duration-500 antialiased ${
      isDarkMode ? 'bg-[#080808] text-[#888]' : 'bg-[#F1F5F9] text-zinc-600'
    }`}>
      {runtimeError && (
        <div className="fixed inset-0 z-[9999] bg-rose-900 text-white p-10 overflow-auto font-mono text-xs">
          <h1 className="text-2xl font-black mb-4">CRASH DETECTADO: SISTEMA EM MODO DE EMERGÊNCIA</h1>
          <p className="bg-black/20 p-4 rounded-xl border border-white/10 mb-6">{runtimeError}</p>
          <button onClick={() => window.location.reload()} className="bg-white text-rose-900 px-6 py-2 rounded-xl font-bold">RECARREGAR SISTEMA</button>
        </div>
      )}
      {/* Decorative Gradients */}
      {isDarkMode && (
        <>
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#C1FF72]/10 blur-[150px] -mr-64 -mt-64 pointer-events-none rounded-full z-0"></div>
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-600/5 blur-[120px] -ml-32 -mb-32 pointer-events-none rounded-full z-0"></div>
        </>
      )}

      <Sidebar 
        activeTab={abaAtiva} 
        onTabChange={setAbaAtiva} 
        isDarkMode={isDarkMode} 
        failureCount={transacoes.filter(t => !t.extraInfo?.bico).length}
        hasOfflinePos={false}
      />

      <main className="flex-1 flex flex-col relative h-screen overflow-hidden z-10">
        <header className="px-12 py-10 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <h1 className={`text-4xl font-black tracking-tighter transition-colors ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>Auditoria de Logs</h1>
            
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl border transition-all ${
                isDarkMode ? 'bg-[#121212] border-[#1e1e1e]' : 'bg-[#F1F5F9] border-zinc-300 shadow-inner'
              }`}>
                <Search size={18} className={isDarkMode ? 'text-[#555]' : 'text-slate-300'} />
                <input 
                  type="text" 
                  placeholder="Search NSU, Bico..."
                  value={termoPesquisa}
                  onChange={(e) => setTermoPesquisa(e.target.value)}
                  className={`bg-transparent border-none outline-none text-sm font-bold w-64 ${
                    isDarkMode ? 'text-white placeholder-[#333]' : 'text-slate-900 placeholder-slate-300'
                  }`}
                />
              </div>

              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-all ${
                  isDarkMode 
                    ? 'bg-[#121212] border-[#1e1e1e] text-[#555] hover:text-white hover:border-[#333]' 
                    : 'bg-white border-slate-200 text-slate-400 hover:text-slate-900 shadow-sm'
                }`}
              >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>
            </div>
          </div>
          {(() => {
            const approvalRate = (transacoes.filter(t => t.cupom?.satXML?.includes('100')).length / (transacoes.length || 1)) * 100;
            const isWarning = transacoes.length > 0 && approvalRate < 90;
            return (
              <div 
                onClick={() => {
                  if (isWarning) setAbaAtiva('auditoria');
                }}
                className={`mb-10 p-4 rounded-xl flex items-center justify-between border-l-4 shadow-sm transition-all ${
                  isWarning ? 'cursor-pointer hover:scale-[1.01]' : ''
                } ${
                isWarning 
                  ? (isDarkMode ? 'bg-rose-500/10 border-rose-500 text-rose-400' : 'bg-rose-50 border-rose-500 text-rose-700')
                  : (isDarkMode ? 'bg-[#121212] border-[#C1FF72] text-[#888]' : 'bg-slate-50 border-emerald-500 text-slate-700')
              }`}>
                <div className="flex-1">
                  <p className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-80 flex items-center justify-between">
                    {isWarning ? 'Alerta Crítico: Discrepância Fiscal' : 'Status da Auditoria'}
                    {isWarning && <span className="text-[9px] text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded ml-2">VER DETALHES</span>}
                  </p>
                  <p className="text-sm font-medium">
                    Analisadas <span className="font-bold">{transacoes.length}</span> transações. 
                    Aprovação fiscal: <span className={`font-black text-lg ml-1 ${isWarning ? 'text-rose-500 animate-pulse' : (isDarkMode ? 'text-[#C1FF72]' : 'text-emerald-600')}`}>{approvalRate.toFixed(2)}%</span>
                  </p>
                </div>
              </div>
            );
          })()}



          {/* Filters Bar */}
          <div className="flex items-center gap-4 mb-2">
             <div className={`flex items-center gap-1 p-1 rounded-xl border transition-all ${
               isDarkMode ? 'bg-[#121212] border-[#1e1e1e]' : 'bg-white border-slate-200'
             }`}>
                <button 
                  onClick={() => setAbaAtiva('dashboard')}
                  className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                    abaAtiva === 'dashboard' 
                      ? (isDarkMode ? 'bg-white/5 text-white border border-white/5 shadow-xl' : 'bg-slate-100 text-slate-900 shadow-sm border border-slate-200')
                      : (isDarkMode ? 'text-[#555] hover:text-[#888]' : 'text-slate-400 hover:text-slate-600')
                  }`}
                >
                  Auditoria
                </button>
                <button 
                  onClick={() => setAbaAtiva('pos_monitor')}
                  className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                    abaAtiva === 'pos_monitor' 
                      ? (isDarkMode ? 'bg-white/5 text-white border border-white/5 shadow-xl' : 'bg-slate-100 text-slate-900 shadow-sm border border-slate-200')
                      : (isDarkMode ? 'text-[#555] hover:text-[#888]' : 'text-slate-400 hover:text-slate-600')
                  }`}
                >
                  Mercados (PDV)
                </button>
             </div>

             <div className={`h-8 w-px mx-4 ${isDarkMode ? 'bg-[#1e1e1e]' : 'bg-slate-200'}`}></div>

             <div className="flex items-center gap-4">
                <div className={`flex items-center gap-3 border rounded-xl px-4 py-2 transition-all cursor-pointer ${
                  isDarkMode ? 'bg-[#121212] border-[#1e1e1e] hover:border-[#333]' : 'bg-white border-slate-200 hover:border-slate-300'
                }`}>
                   <Calendar size={14} className={isDarkMode ? 'text-[#555]' : 'text-slate-400'} />
                   <input 
                      type="date" 
                      value={dataFiltro}
                      onChange={(e) => setDataFiltro(e.target.value)}
                      className={`bg-transparent border-none text-[10px] font-black focus:ring-0 w-28 cursor-pointer uppercase ${
                        isDarkMode ? 'text-[#888]' : 'text-slate-600'
                      }`}
                    />
                </div>
                
                <div className={`flex items-center gap-3 border rounded-xl px-4 py-2 transition-all cursor-pointer ${
                  isDarkMode ? 'bg-[#121212] border-[#1e1e1e] hover:border-[#333]' : 'bg-white border-slate-200 hover:border-slate-300'
                }`}>
                   <Clock size={14} className={isDarkMode ? 'text-[#555]' : 'text-slate-400'} />
                   <div className="flex items-center gap-1">
                      <input 
                        type="time" 
                        value={horaInicial}
                        onChange={(e) => setHoraInicial(e.target.value)}
                        className={`bg-transparent border-none text-[10px] font-black focus:ring-0 w-16 cursor-pointer ${
                          isDarkMode ? 'text-[#888]' : 'text-slate-600'
                        }`}
                      />
                      <span className={`text-[10px] font-black ${isDarkMode ? 'text-[#333]' : 'text-slate-300'}`}>TO</span>
                      <input 
                        type="time" 
                        value={horaFinal}
                        onChange={(e) => setHoraFinal(e.target.value)}
                        className={`bg-transparent border-none text-[10px] font-black focus:ring-0 w-16 cursor-pointer ${
                          isDarkMode ? 'text-[#888]' : 'text-slate-600'
                        }`}
                      />
                   </div>
                </div>
             </div>

              <div className="ml-auto flex items-center gap-3">
                <button 
                  onClick={handleExportReport}
                  className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2 ${
                    isDarkMode ? 'bg-white/5 border border-white/10 text-white hover:bg-white/10' : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Download size={14} /> Exportar
                </button>
                <label className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-[0_0_20px_rgba(193,255,114,0.3)] active:scale-95 ${
                  isDarkMode ? 'bg-[#C1FF72] text-black hover:bg-[#aef05a]' : 'bg-sky-500 text-white hover:bg-sky-600'
                }`}>
                  Importar
                  <input type="file" multiple className="hidden" onChange={handleImportLogs} />
                </label>
             </div>
          </div>

          {/* Subheader Filters - Dedicated Row for Visibility */}
          <div className="flex items-center justify-between mt-8 px-2">
            <div className={`flex items-center gap-1 p-1 rounded-2xl border ${isDarkMode ? 'bg-[#121212] border-[#1e1e1e]' : 'bg-slate-50 border-slate-200 shadow-inner'}`}>
               <button 
                 onClick={() => setFiltroStatus('todos')}
                 className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                   filtroStatus === 'todos' 
                     ? (isDarkMode ? 'bg-white/10 text-[#C1FF72]' : 'bg-white text-slate-900 shadow-sm border border-slate-100')
                     : 'text-[#555] hover:text-[#888]'
                 }`}
               >
                 Todas as Sessões
               </button>
               <button 
                 onClick={() => setFiltroStatus('aprovadas')}
                 className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                   filtroStatus === 'aprovadas' 
                     ? (isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-500 text-white shadow-sm')
                     : 'text-[#555] hover:text-[#888]'
                 }`}
               >
                 Aprovadas
               </button>
               <button 
                 onClick={() => setFiltroStatus('falhas')}
                 className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                   filtroStatus === 'falhas' 
                     ? (isDarkMode ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-500 text-white shadow-sm')
                     : 'text-[#555] hover:text-[#888]'
                 }`}
               >
                 Falhas
               </button>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={handleClearData}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                  isDarkMode ? 'bg-rose-500/5 border-rose-500/20 text-rose-500 hover:bg-rose-500/10' : 'bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-100'
                }`}
              >
                <Trash2 size={14} /> Limpar Auditoria
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-hidden flex flex-col">
          {loading ? (
            <div className="flex-1 overflow-y-auto px-12 py-10 flex flex-col pb-20 custom-scrollbar">
               <Stepper 
                 currentStep={
                   progressoImport < 20 ? 1 : 
                   progressoImport < 40 ? 2 : 
                   progressoImport < 70 ? 3 : 
                   progressoImport < 95 ? 4 : 5
                 }
                 totalSteps={5}
                 steps={['Importação', 'Mapeamento', 'Análise', 'Sincronia', 'Auditado']}
                 isDarkMode={isDarkMode}
               />
               <div className="mt-20 self-center text-center">
                  <h3 className={`text-xl font-bold mb-4 transition-colors ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}>
                    {statusImport || 'Processando Auditoria Forense...'}
                  </h3>
                  <div className="flex items-center justify-center gap-6">
                     <div className={`w-80 h-1.5 rounded-full overflow-hidden ${
                       isDarkMode ? 'bg-[#1e1e1e]' : 'bg-slate-200'
                     }`}>
                        <div 
                          className={`h-full transition-all duration-500 ${
                            isDarkMode ? 'bg-[#C1FF72] shadow-[0_0_10px_rgba(193,255,114,0.5)]' : 'bg-sky-500'
                          }`} 
                          style={{ width: `${progressoImport}%` }}
                        ></div>
                     </div>
                     <span className={`text-sm font-black font-mono ${
                       isDarkMode ? 'text-[#555]' : 'text-slate-400'
                     }`}>{progressoImport}%</span>
                  </div>
               </div>
            </div>
          ) : transacoes.length > 0 ? (
            <div className="flex-1 overflow-y-auto custom-scrollbar px-12 pb-20 pt-10">
              
              {/* Header inside scrollable */}
              <header className="mb-12">
                <div className="flex items-center justify-between mb-8">
                  <h1 className={`text-4xl font-black tracking-tighter transition-colors ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}>
                    {abaAtiva === 'dashboard' && 'Dashboard'}
                    {abaAtiva === 'auditoria' && 'Logs de Venda'}
                    {abaAtiva === 'aprovadas_completas' && 'Aprovadas (Forense)'}
                    {abaAtiva === 'pos_monitor' && 'Monitor de Venda (PDV)'}
                    {abaAtiva === 'conciliacao' && 'Conciliação Bancária'}
                  </h1>
                    
                    <div className="flex items-center gap-4">
                      <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl border transition-all ${
                        isDarkMode ? 'bg-[#121212] border-[#1e1e1e]' : 'bg-[#F1F5F9] border-zinc-300 shadow-inner'
                      }`}>
                        <Search size={18} className={isDarkMode ? 'text-[#555]' : 'text-slate-300'} />
                        <input 
                          type="text" 
                          placeholder="Search NSU, Bico..."
                          value={termoPesquisa}
                          onChange={(e) => setTermoPesquisa(e.target.value)}
                          className={`bg-transparent border-none outline-none text-sm font-bold w-64 ${
                            isDarkMode ? 'text-white placeholder-[#333]' : 'text-slate-900 placeholder-slate-300'
                          }`}
                        />
                      </div>

                      <button 
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-all ${
                          isDarkMode 
                            ? 'bg-[#121212] border-[#1e1e1e] text-[#555] hover:text-white hover:border-[#333]' 
                            : 'bg-white border-zinc-200 text-slate-400 hover:text-slate-900 shadow-sm'
                        }`}
                      >
                        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                      </button>
                      
                      <label className={`cursor-pointer w-12 h-12 rounded-2xl border flex items-center justify-center transition-all ${
                        isDarkMode 
                          ? 'bg-[#A855F7] border-[#A855F7] text-white hover:bg-[#9333EA]' 
                          : 'bg-sky-500 border-sky-500 text-white hover:bg-sky-600 shadow-sm'
                      }`} title="Importar Logs">
                        <Plus size={20} />
                        <input type="file" className="hidden" accept=".log,.txt,.json" onChange={handleImportLogs} multiple />
                      </label>
                    </div>
                  </div>
                  
                  {bloqueioFiscalGlobal && (
                    <div className="mb-10 p-6 rounded-[2rem] bg-rose-500/10 border-2 border-rose-500/50 flex flex-col gap-2 animate-in slide-in-from-top-4 duration-500">
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-rose-500 flex items-center justify-center text-white shadow-[0_0_20px_rgba(244,63,94,0.5)]">
                            <AlertTriangle size={20} />
                         </div>
                         <div>
                            <h3 className="text-sm font-black text-rose-500 uppercase tracking-widest">Bloqueio Fiscal Sistêmico</h3>
                            <p className="text-xs font-medium text-rose-400 opacity-80">NFC-e excedeu o prazo de envio. A latência de Handshake está degradando a conciliação de bicos.</p>
                         </div>
                      </div>
                      <div className="mt-2 h-1 bg-rose-500/20 rounded-full overflow-hidden">
                         <div className="h-full bg-rose-500 w-1/3 animate-pulse"></div>
                      </div>
                    </div>
                  )}

                  {(() => {
                    const approvalRate = (transacoes.filter(t => t.cupom?.satXML?.includes('100')).length / (transacoes.length || 1)) * 100;
                    const isWarning = transacoes.length > 0 && approvalRate < 90;
                    return (
                      <div 
                        onClick={() => {
                          if (isWarning) setAbaAtiva('auditoria');
                        }}
                        className={`mb-10 p-4 rounded-xl flex items-center justify-between border-l-4 shadow-sm transition-all ${
                          isWarning ? 'cursor-pointer hover:scale-[1.01]' : ''
                        } ${
                        isWarning 
                          ? (isDarkMode ? 'bg-rose-500/10 border-rose-500 text-rose-400' : 'bg-rose-50 border-rose-500 text-rose-700')
                          : (isDarkMode ? 'bg-[#121212] border-[#C1FF72] text-[#888]' : 'bg-slate-50 border-emerald-500 text-slate-700')
                      }`}>
                        <div className="flex-1">
                          <p className="text-[10px] font-black uppercase tracking-widest mb-1 opacity-80 flex items-center justify-between">
                            {isWarning ? 'Alerta Crítico: Discrepância Fiscal' : 'Status da Auditoria'}
                            {isWarning && <span className="text-[9px] text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded ml-2">VER DETALHES</span>}
                          </p>
                          <p className="text-sm font-medium">
                            Analisadas <span className="font-bold">{transacoes.length}</span> transações. 
                            Aprovação fiscal: <span className={`font-black text-lg ml-1 ${isWarning ? 'text-rose-500 animate-pulse' : (isDarkMode ? 'text-[#C1FF72]' : 'text-emerald-600')}`}>{approvalRate.toFixed(2)}%</span>
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </header>

              {abaAtiva === 'pos_monitor' ? (
                <MonitorPDV 
                  transacoes={transacoesFiltradas} 
                  onSelecionarTransacao={(id) => setIdTransacaoSelecionada(id)} 
                  isDarkMode={isDarkMode}
                />
              ) : abaAtiva === 'conciliacao' ? (
                <PaginaConciliacao transacoes={transacoesFiltradas} />
              ) : abaAtiva === 'aprovadas_completas' ? (
                <ListaTransacoes 
                  transacoes={transacoesFiltradas.filter(t => t.statusAuditoria?.encerradoComSucesso && t.extraInfo?.nsu && t.extraInfo?.bico)} 
                  onSelecionarTransacao={(id) => setIdTransacaoSelecionada(id)} 
                  isDarkMode={isDarkMode}
                />
              ) : abaAtiva === 'auditoria' ? (
                <ListaTransacoes 
                  transacoes={transacoesFiltradas} 
                  onSelecionarTransacao={(id) => setIdTransacaoSelecionada(id)} 
                  isDarkMode={isDarkMode}
                />
              ) : (
                <>
                  <DashboardCharts 
                    transacoes={transacoesFiltradas} 
                    dataFiltro={dataFiltro}
                    horaInicial={horaInicial}
                    horaFinal={horaFinal}
                    isDarkMode={isDarkMode}
                  />
                  <ListaTransacoes 
                    transacoes={transacoesFiltradas} 
                    onSelecionarTransacao={(id) => setIdTransacaoSelecionada(id)} 
                    isDarkMode={isDarkMode}
                  />
                </>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-20 text-center">
               <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-8 border transition-all ${
                 isDarkMode ? 'bg-[#121212] border-[#1e1e1e] text-[#333]' : 'bg-white border-slate-200 text-slate-300'
               }`}>
                  <Plus size={32} />
               </div>
               <h3 className={`text-xl font-bold mb-2 transition-colors ${
                 isDarkMode ? 'text-white' : 'text-slate-900'
               }`}>
                 Nenhum log para auditar
               </h3>
               <p className={`text-sm max-w-sm mb-10 transition-colors ${
                 isDarkMode ? 'text-[#555]' : 'text-slate-400'
               }`}>
                 Arraste seus arquivos de log para a interface ou use o botão de importação acima para iniciar.
               </p>
               <label className={`px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all cursor-pointer border ${
                 isDarkMode 
                   ? 'bg-white/5 text-white border-white/10 hover:bg-white/10' 
                   : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
               }`}>
                  Selecionar Arquivos
                  <input type="file" multiple className="hidden" onChange={handleImportLogs} />
               </label>
            </div>
          )}
        </div>

        {transacaoSelecionada && (
          <div className="absolute right-0 top-0 bottom-0 w-[600px] z-[60] bg-[#080808] border-l border-[#1e1e1e] shadow-2xl animate-in slide-in-from-right-full duration-500">
            <TransactionDetail 
              transacao={transacaoSelecionada} 
              onClose={() => setIdTransacaoSelecionada(null)} 
            />
          </div>
        )}
      </main>
      <Toaster theme={isDarkMode ? 'dark' : 'light'} position="top-right" richColors closeButton />
    </div>
  );
}
