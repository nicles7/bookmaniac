import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://keudyufinpfgjwebquuo.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtldWR5dWZpbnBmZ2p3ZWJxdXVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1MzcxNzUsImV4cCI6MjA4MTExMzE3NX0.WoOIHeEVOeuXXimj39knXWnvpXs53qur89pZ3KRT--c';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);