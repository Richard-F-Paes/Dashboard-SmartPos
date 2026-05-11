const fs = require('fs');
const path = require('path');

const LOGS_DIR = 'c:/Users/Richard/.gemini/antigravity/scratch/erp-log-dashboard/Logs';

function applyPattern(line, patterns) {
    for (const p of patterns) {
        const m = line.match(p);
        if (m) return m[1] || m[0];
    }
    return null;
}

const PATTERNS = {
    nsu: [/NSU:?\s*(\d+)/i, /nsu":\s*"(\d+)"/i, /"nsu":\s*(\d+)/i],
    valor: [/valor":\s*"(\d+(?:[.,]\d+)?)"/i, /R\$\s*(\d+(?:[.,]\d+)?)/i, /vNF":\s*(\d+(?:[.,]\d+)?)/i],
    bico: [/bico":\s*"([^"]+)"/i, /Bico:\s*(\d+)/i, /BICO -- •\s+([^\d]+)/i],
    idAutomacao: [/idAutomacao":\s*(\d+)/i, /id_automacao":\s*(\d+)/i, /id_automacao=(\d+)/i]
};

async function testReconciliation() {
    console.log('--- DIAGNÓSTICO DE RECONCILIAÇÃO ---');
    
    const requestsLog = fs.readFileSync(path.join(LOGS_DIR, 'requests.log'), 'utf-8');
    const guidLog = fs.readFileSync(path.join(LOGS_DIR, '{51CB6503-734D-4CB4-8905-ABDF9BE24FEA}.log'), 'utf-8');
    
    const rLines = requestsLog.split('\n');
    const gLines = guidLog.split('\n');
    
    console.log(`Lendo requests.log (${rLines.length} linhas)`);
    console.log(`Lendo {51CB6503...}.log (${gLines.length} linhas)`);
    
    const physicalData = {
        bico: applyPattern(guidLog, PATTERNS.bico),
        idAutomacao: applyPattern(guidLog, PATTERNS.idAutomacao)
    };
    
    console.log('\nDados Físicos Extraídos do GUID Log:');
    console.log(JSON.stringify(physicalData, null, 2));
    
    const financeEntries = [];
    rLines.forEach(l => {
        if (l.includes('approved') || l.includes('NSU')) {
            const entry = {
                nsu: applyPattern(l, PATTERNS.nsu),
                valor: applyPattern(l, PATTERNS.valor),
                idAutomacao: applyPattern(l, PATTERNS.idAutomacao)
            };
            if (entry.nsu || entry.idAutomacao) financeEntries.push(entry);
        }
    });
    
    console.log(`\nEntradas Financeiras Encontradas no requests.log: ${financeEntries.length}`);
    
    const matches = financeEntries.filter(f => f.idAutomacao === physicalData.idAutomacao && f.idAutomacao !== null);
    
    console.log('\nResultado do Join (Handshake idAutomacao):');
    if (matches.length > 0) {
        matches.forEach(m => {
            console.log(`✅ MATCH ENCONTRADO!`);
            console.log(`   NSU: ${m.nsu}`);
            console.log(`   Valor: ${m.valor}`);
            console.log(`   Bico (Healed): ${physicalData.bico}`);
            console.log(`   ID Automação: ${m.idAutomacao}`);
        });
    } else {
        console.log('❌ Nenhum match encontrado via ID de Automação.');
    }
}

testReconciliation();
