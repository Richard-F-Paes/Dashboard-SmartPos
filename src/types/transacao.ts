// ==========================================
// Tipos de dados para transações ERP/POS
// ==========================================

export interface SessaoStatus {
  guid?: string;
  tefRecebido?: boolean;
  nsu?: string | null;
  cupomSalvo?: boolean;
  cupomId?: string | null;
  encerradoComSucesso?: boolean;
  teveBloqueioFiscal?: boolean;
}

export interface RecebimentoItem {
  tipo: string;
  valorRecebido: number;
  formaPagamento?: string; // Adicionado para suportar bandeiras
  descricao?: string;
}

export interface EventoSessao {
  timestamp: string;
  status: 'informativo' | 'sucesso' | 'erro' | 'alerta' | string; // Permitir string para evitar quebras
  identificacao?: string;
  abastecimento?: string;
  mensagem: string;
}

export interface TEFItem {
  NSU: string;
  Rede: string;
  bandeira?: string;
  tipoTransacao?: string;
  nomePortador?: string;
  numeroCartao?: string;
  codigoAutorizacao?: string;
}

export interface CupomFiscal {
  satXML: string;
  numeroSerie?: string;
  chaveAcesso?: string;
  dataEmissao?: string;
}

export interface ClienteTransacao {
  nome?: string;
  cpf?: string;
  placa?: string;
  km?: string;
}

export interface ItemVenda {
  id?: string;
  nome: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  bico?: string;
}

export interface TransacaoERP {
  idSessao: string;
  timestamp: string;
  valorTotal: number;
  unidade: string;
  servidor: string;
  dispositivo: string;
  cliente?: ClienteTransacao;
  itens: ItemVenda[];
  extraInfo?: {
    combustivel?: string;
    bico?: string;
    id_bico?: string;
    litros?: string;
    nsu?: string;
    nsuRede?: string;
    idIntegracao?: string;
    natureza?: string;
    cupomId?: string;
    horarioAbastecimento?: string;
    dataCupom?: string;
    cOO?: string;
    idAbastecimento?: string;
    valor_unitario?: string;
    funcionario?: string;
    id_funcionario?: string;
    merchantCode?: string;
    idCaixa?: string;
    codigoANP?: string;
    // Dados do Posto
    nomeEmpresarial?: string;
    nomeFantasia?: string;
    cnpj?: string;
    cidade?: string;
    uf?: string;
    endereco?: string;
    // Dados Fiscais
    serieNFCe?: string;
    modeloNFCe?: string;
    chaveNFCe?: string;
    ipSessao?: string;
    cartao?: string;
    aute?: string;
    cv?: string;
    redeAdquirente?: string;
    motivoErro?: string;
    ncm?: string;
    cfop?: string;
    numeroBomba?: string;
    numeroTanque?: string;
    destinatario_nome?: string;
    destinatario_cpf?: string;
    modalidade?: string;
    modalidade_pagamento?: string;
    cstat_sefaz?: number;
    valorRecebido?: string;
    chave_acesso?: string;
    serie_nota?: string;
    numero_nota?: string;
    protocolo_autorizacao?: string;
    logic_number?: string;
    transactionId?: string;
    emitente_cnpj?: string;
    destinatario_email?: string;
    danfeGerado?: boolean;
    codigoProduto?: string;
    bandeira?: string;
    tipoOperacao?: string;
    parcelas?: number;
    parcelador?: string;
    tipoGP?: string;
    tipoCupom?: string;
    tag_infCpl?: string;
    // Pista PDV Specific (TransacaoPista)
    gateway_nome?: string;
    nsu_autorizadora?: string;
    codigo_auth?: string;
    bandeira_cartao?: string;
    final_cartao?: string;
    timestamp_venda?: string;
    status_interno?: "APROVADO" | "CANCELADO" | string;
    errosEncontrados?: Array<{
      rota: string;
      status: number;
      mensagem: string;
      impactoProvavel?: string;
    }>;
    statusSessao?: {
      rota?: string;
      status?: number;
      body?: string;
    };
    evidencias?: {
      nsuGerado?: boolean;
      tefRecebido?: boolean;
      valorRecebidoRegistrado?: boolean;
      cupomSalvoBD?: boolean;
      cupomFinalizado?: boolean;
      erroPagamentoEncontrado?: boolean;
      erroEncontradoPosPagamento?: boolean;
    };
    // Auditoria de Automação (Dissonância de ID)
    idAutomacaoIntent?: string;
    idAutomacaoFinal?: string;
    encerranteInicial?: string;
    encerranteFinal?: string;
    nozzleIndex?: string;
    referencia?: string;
    nProt?: string;
    tid?: string;
  };
  statusAuditoria?: SessaoStatus;
  cupom: {
    satXML?: string;
    recebimentos: {
      listHelper: Array<{
        valorRecebido: number;
        tipo: string;
        formaPagamento: string;
      }>;
    };
  };
  tEFInf: {
    listHelper: Array<{
      NSU: string;
      Rede: string;
      bandeira: string;
    }>;
  };
  eventos: Array<{
    timestamp: string;
    status: string;
    identificacao: string;
    mensagem: string;
    abastecimento?: string;
  }>;
}

export interface Servidor {
  id: string;
  nome: string;
  ip: string;
  status: 'online' | 'offline' | 'alerta';
  totalTransacoes: number;
  ultimaAtividade: string;
}

// Extrair cStat do XML SAT
export function extrairCStat(satXML: string | null | undefined): string | null {
  if (!satXML) return null;
  const match = satXML.match(/<cStat>(\d+)<\/cStat>/);
  if (match) return match[1];
  const simpleMatch = satXML.match(/cStat=(\d+)/);
  return simpleMatch ? simpleMatch[1] : null;
}

// Calcular valor total dos recebimentos
export function calcularValorTotal(listHelper: RecebimentoItem[]): number {
  return listHelper.reduce((acc, item) => acc + item.valorRecebido, 0);
}

// Determinar status fiscal da transação
export type StatusFiscal = 'aprovada' | 'pendente' | 'rejeitada' | 'pendencia_fiscal';

export function determinarStatus(satXML: string | null | undefined): StatusFiscal {
  if (!satXML) return 'pendente';
  
  const lowerXML = satXML.toLowerCase();
  const cStat = extrairCStat(satXML);
  
  // Soberania de Sucesso: Prova Fiscal ou Financeira Consolidada
  if (cStat === '100' || 
      lowerXML.includes('aprovada') || 
      lowerXML.includes('sucesso') || 
      lowerXML.includes('approved') || 
      satXML.includes('nProt') ||
      satXML.includes('endToEndId')) {
    return 'aprovada';
  }
  
  if (lowerXML.includes('bloqueio') || lowerXML.includes('pendencia')) {
    return 'pendencia_fiscal';
  }
  
  if (lowerXML.includes('erro') || lowerXML.includes('rejeitad') || lowerXML.includes('cancelad') || lowerXML.includes('falha')) {
    return 'rejeitada';
  }
  
  return 'pendente';
}
