
import { supabase } from './supabase.js'

export async function testSupabaseConnection() {
  const { data, error } = await supabase
    .from('market_customers')
    .select('*')
    .limit(1)

  if (error) {
    console.error('Supabase connection test failed:', error.message)
    return
  }

  console.log('Supabase connection test succeeded!')
  console.log('Rows returned:', data.length)
}
