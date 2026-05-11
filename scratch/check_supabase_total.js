import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://eqpnnkhfwgmrphlnkztw.supabase.co';
const supabaseKey = 'sb_publishable_e8NMjVlhVmx4vHErKMXiLw_2j63l8jv';
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  let totalValue = 0;
  let countWithValue = 0;
  let pageSize = 1000;
  let start = 0;

  while (true) {
    const { data, error } = await supabase
      .from('transacoes')
      .select('valor_total')
      .range(start, start + pageSize - 1);
    
    if (error) {
      console.error('Error:', error);
      break;
    }
    if (!data || data.length === 0) break;

    data.forEach(tx => {
      const v = Number(tx.valor_total) || 0;
      totalValue += v;
      if (v > 0) countWithValue++;
    });

    start += pageSize;
    if (data.length < pageSize) break;
  }

  console.log('Total Transactions:', start - pageSize + 0); // approximation
  console.log('Total Value:', totalValue);
  console.log('Transactions with value > 0:', countWithValue);
}

check();
