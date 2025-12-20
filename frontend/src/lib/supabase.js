import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || '';
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase credentials not configured. Please set REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY in your .env.local file.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Type definitions for our database
export interface Profile {
  id: string;
  user_id: string;
  type: 'personal' | 'business';
  business_name?: string;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  profile_id: string;
  amount: number;
  category: string;
  date: string;
  description?: string;
  tax_deductible_status: boolean;
  receipt_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Deadline {
  id: string;
  title: string;
  due_date: string;
  profile_type: 'personal' | 'business' | 'both';
  description?: string;
  hmrc_reference?: string;
}

export interface AskAccountantResponse {
  answer: string;
  profile_type: string;
  sources: string[];
  upcoming_deadlines: Deadline[];
}

// API helper functions
export const api = {
  // Auth helpers
  async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  },

  async signIn(email: string, password: string) {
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
    return data as Profile[];
  },

  async createProfile(type: 'personal' | 'business', businessName?: string) {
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
    return data as Profile;
  },

  // Expense helpers
  async getExpenses(profileId: string, limit = 20) {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('profile_id', profileId)
      .order('date', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data as Expense[];
  },

  async createExpense(expense: Omit<Expense, 'id' | 'user_id' | 'created_at' | 'updated_at'>) {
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
    return data as Expense;
  },

  // Deadline helpers
  async getDeadlines(profileType?: 'personal' | 'business') {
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
    return data as Deadline[];
  },

  // Ask Accountant (Edge Function)
  async askAccountant(query: string, profileId: string): Promise<AskAccountantResponse> {
    const { data, error } = await supabase.functions.invoke('ask-accountant', {
      body: { query, profile_id: profileId },
    });
    if (error) throw error;
    return data as AskAccountantResponse;
  },
};
