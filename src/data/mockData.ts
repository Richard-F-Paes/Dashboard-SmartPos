import type { TransacaoERP, Servidor } from '../types/transacao';

// ==========================================
// Dados reais capturados dos logs do sistema
// ==========================================

export const SERVIDORES_MOCK: Servidor[] = [
  {
    id: 'srv-106',
    nome: 'PDV-Caixa-106',
    ip: '192.168.1.106',
    status: 'online',
    totalTransacoes: 128,
    ultimaAtividade: new Date().toISOString(),
  },
  {
    id: 'srv-107',
    nome: 'PDV-Caixa-107',
    ip: '192.168.1.107',
    status: 'online',
    totalTransacoes: 85,
    ultimaAtividade: new Date().toISOString(),
  },
  {
    id: 'srv-pos',
    nome: 'SmartPOS-Lukos',
    ip: '192.168.1.150',
    status: 'online',
    totalTransacoes: 42,
    ultimaAtividade: new Date().toISOString(),
  },
];

const gerarXMLSAT = (cStat: string, chaveAcesso: string) => `<?xml version="1.0" encoding="UTF-8"?>
<CFe>
  <infCFe versao="0.07" Id="${chaveAcesso}">
    <ide>
      <cUF>35</cUF>
      <cNF>00079499</cNF>
      <mod>59</mod>
      <nSerieSAT>000123456</nSerieSAT>
      <nCFe>000123</nCFe>
      <dEmi>20260504</dEmi>
      <hEmi>055059</hEmi>
    </ide>
    <emit>
      <CNPJ>10257070000183</CNPJ>
      <xNome>LUKOS SYSTEMS LTDA</xNome>
      <IE>123456789012</IE>
    </emit>
    <dest></dest>
    <total>
      <vCFe>19.42</vCFe>
    </total>
  </infCFe>
  <cStat>${cStat}</cStat>
  <xMotivo>${cStat === '100' ? 'CFe autorizado com sucesso' : 'Pendente'}</xMotivo>
</CFe>`;

export const TRANSACOES_MOCK: TransacaoERP[] = [
  {
    idSessao: '{1FDC6E6A-2FAC-445E-909F-0B30714129BC}',
    timestamp: '2026-05-04T05:50:59Z',
    servidor: 'srv-106',
    unidade: 'Vitrine Comércio Varejista',
    dispositivo: 'SmartPOS Lukos',
    cliente: { nome: 'Richard Documents', cpf: '123.456.789-00', placa: 'ABC-1234' },
    itens: [
      { id: '1', nome: 'GASOLINA ADITIVADA', quantidade: 3.53, valorUnitario: 5.50, valorTotal: 19.42, bico: '01' }
    ],
    eventos: [
      { timestamp: '05:50:37', status: 'informativo', identificacao: 'ABC-1234', mensagem: '[RedeCard] [SESSAO] Iniciando processamento' },
      { timestamp: '05:50:50', status: 'sucesso', identificacao: 'ABC-1234', mensagem: '[PAGTO] TEF recebido com sucesso NSU: 794999' },
      { timestamp: '05:50:59', status: 'sucesso', identificacao: '', mensagem: 'CFe autorizado com sucesso' },
    ],
    valorTotal: 19.42,
    cupom: {
      satXML: gerarXMLSAT('100', 'CFe35260510257070000183590001234560001239876543'),
      recebimentos: {
        listHelper: [
          { tipo: 'CARTAO_DEBITO', valorRecebido: 19.42, formaPagamento: 'Cartão' },
        ],
      },
    },
    tEFInf: {
      listHelper: [
        {
          NSU: '794999',
          Rede: 'REDE',
          bandeira: 'MASTERCARD',
        },
      ],
    },
    extraInfo: {
      combustivel: 'GASOLINA ADITIVADA',
      litros: '3.53',
      bico: '01'
    }
  },
];
