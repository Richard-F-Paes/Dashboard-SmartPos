import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function inspect() {
  const { data, error } = await supabase.from('transacoes').select('*').limit(5);
  if (error) {
    console.error('Erro ao buscar dados:', error);
    return;
  }
  console.log('--- AMOSTRA DE DADOS ---');
  data.forEach(tx => {
    console.log(`ID: ${tx.id_sessao} | Valor: ${tx.valor_total} | Status Fiscal: ${tx.status_fiscal}`);
  });
}

inspect();
