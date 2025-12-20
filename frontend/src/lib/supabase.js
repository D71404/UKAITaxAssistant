import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || '';
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase credentials not configured. Please set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY in your .env.local file.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// API helper functions
export const api = {
  // Auth helpers
  async signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  },

  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  },

  // Profile helpers
  async getProfiles() {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async createProfile(type, businessName) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        user_id: user.id,
        type,
        business_name: businessName,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  // Expense helpers
  async getExpenses(profileId, limit = 20) {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('profile_id', profileId)
      .order('date', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data;
  },

  async createExpense(expense) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('expenses')
      .insert({
        ...expense,
        user_id: user.id,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  // Deadline helpers
  async getDeadlines(profileType) {
    let query = supabase
      .from('deadlines')
      .select('*')
      .gte('due_date', new Date().toISOString().split('T')[0])
      .order('due_date', { ascending: true });

    if (profileType) {
      query = query.or(`profile_type.eq.${profileType},profile_type.eq.both`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  // Ask Accountant (Edge Function)
  async askAccountant(query, profileId) {
    const { data, error } = await supabase.functions.invoke('ask-accountant', {
      body: { query, profile_id: profileId },
    });
    if (error) throw error;
    return data;
  },
};
