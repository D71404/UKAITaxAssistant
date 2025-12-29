import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || '';
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

// Check if Supabase is properly configured
const isSupabaseConfigured = supabaseUrl && 
  supabaseUrl !== 'your-supabase-url-here' && 
  supabaseUrl.startsWith('http') &&
  supabaseAnonKey && 
  supabaseAnonKey !== 'your-supabase-anon-key-here';

// Only create client if properly configured
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const isConfigured = isSupabaseConfigured;

// API helper functions
export const api = {
  // Auth helpers
  async signUp(email, password) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  },

  async signIn(email, password) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signOut() {
    if (!supabase) throw new Error('Supabase not configured');
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    if (!supabase) return null;
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  },

  // Profile helpers
  async getProfiles() {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async createProfile(type, businessName) {
    if (!supabase) throw new Error('Supabase not configured');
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
    if (!supabase) return [];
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
    if (!supabase) throw new Error('Supabase not configured');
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
    if (!supabase) return [];
    
    let query = supabase
      .from('deadlines')
      .select('*')
      .order('due_date', { ascending: true });

    if (profileType) {
      query = query.or(`profile_type.eq.${profileType},profile_type.eq.both`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  // Ask Accountant (Edge Function)
  async askAccountant(query, profileId) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.functions.invoke('tax-whisper', {
      body: { query, profile_id: profileId },
    });
    if (error) throw error;
    return data;
  },

  // Get Company Filing History (Edge Function)
  async getFilingHistory(companyNumber) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.functions.invoke('search-companies', {
      body: { action: 'filing_history', company_number: companyNumber },
    });
    if (error) throw error;
    return data;
  },

  // Save Chat Message to History
  async saveChatMessage(userId, role, content) {
    if (!supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase
      .from('chat_history')
      .insert([{ user_id: userId, role, content }]);
    if (error) {
      console.error('Failed to save chat:', error);
      // Don't throw - chat saving is non-critical
      return null;
    }
    return data;
  },

  // Process Expense (Edge Function)
  async processExpense(textInput, profileId) {
    if (!supabase) throw new Error('Supabase not configured');
    if (!profileId) throw new Error('User not authenticated');
    const { data, error } = await supabase.functions.invoke('process-expense', {
      body: { text_input: textInput, profile_id: profileId },
    });
    if (error) throw error;
    return data;
  },

  // Get Expenses Summary from Edge Function (with totals & categories)
  async getExpensesSummary(profileId, options = {}) {
    if (!supabase) throw new Error('Supabase not configured');
    if (!profileId) throw new Error('User not authenticated');
    const { data, error } = await supabase.functions.invoke('get-expenses', {
      body: { 
        profile_id: profileId,
        category: options.category,
        date_from: options.dateFrom,
        date_to: options.dateTo,
      },
    });
    if (error) throw error;
    return data;
  },
};
