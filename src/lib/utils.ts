/**
 * Parseia JSON de forma segura, removendo ruídos de baixo nível (C++)
 * e prevenindo quebras no React.
 */
export function safeJsonParse(jsonStr: string): any {
  if (!jsonStr) return null;
  
  try {
    let raw = jsonStr;
    
    // Tenta decodificar se estiver URL encoded (comum em requests.log)
    if (raw.includes('%22') || raw.includes('%7B')) {
       try { raw = decodeURIComponent(raw); } catch(e) {}
    }

    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}') + 1;
    
    if (start !== -1 && end > start) {
      return JSON.parse(raw.slice(start, end));
    }
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

/**
 * Extrai rigorosamente o conteúdo XML entre tags nfeProc
 */
export function extractXml(log: string): string {
  const start = log.indexOf('<');
  const end = log.lastIndexOf('>') + 1;
  if (start !== -1 && end > start) {
    return log.slice(start, end);
  }
  return '';
}

/**
 * Formata moedas para o padrão brasileiro
 */
export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};
