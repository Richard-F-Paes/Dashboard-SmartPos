import { createClient } from '@supabase/supabase-js';

// Substitua pelas suas credenciais do Supabase
const supabaseUrl = 'https://eqpnnkhfwgmrphlnkztw.supabase.co';
const supabaseKey = 'sb_publishable_e8NMjVlhVmx4vHErKMXiLw_2j63l8jv';

export const supabase = createClient(supabaseUrl, supabaseKey);
