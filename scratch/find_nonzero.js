import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://eqpnnkhfwgmrphlnkztw.supabase.co';
const supabaseKey = 'sb_publishable_e8NMjVlhVmx4vHErKMXiLw_2j63l8jv';
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const { data, error } = await supabase
    .from('transacoes')
    .select('id_sessao, valor_total, unidade')
    .gt('valor_total', 0);
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Transactions with value > 0:', data?.length);
    if (data && data.length > 0) {
      console.log('Sample of non-zero transactions:', data.slice(0, 5));
      const total = data.reduce((acc, tx) => acc + (Number(tx.valor_total) || 0), 0);
      console.log('Total value of these transactions:', total);
    }
  }
}

check();
