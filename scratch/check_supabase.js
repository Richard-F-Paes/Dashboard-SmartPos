import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://eqpnnkhfwgmrphlnkztw.supabase.co';
const supabaseKey = 'sb_publishable_e8NMjVlhVmx4vHErKMXiLw_2j63l8jv';
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const { data: transacoes, error } = await supabase
    .from('transacoes')
    .select('*')
    .limit(10);
  
  if (error) {
    console.error('Error fetching data:', error);
  } else {
    console.log('Sample transactions:', JSON.stringify(transacoes, null, 2));
    const total = transacoes.reduce((acc, tx) => acc + (Number(tx.valor_total) || 0), 0);
    console.log('Total value in sample:', total);
  }

  const { count } = await supabase
    .from('transacoes')
    .select('*', { count: 'exact', head: true });
  console.log('Total transaction count:', count);
}

check();
