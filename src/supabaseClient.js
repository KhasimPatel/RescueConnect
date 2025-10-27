import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ccjpxnyviuadshpouiwums.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ99.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjanB4bnl2aXVhZHNocG91aXd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcwNzI1NjksImV4cCI6MjA3MjY0ODU2OX0.U83fTPEI9uAbfTj0-kJd3N_kFN3N2jPKz8Sy_ZOmRR0'

export const supabase = createClient(supabaseUrl, supabaseKey)