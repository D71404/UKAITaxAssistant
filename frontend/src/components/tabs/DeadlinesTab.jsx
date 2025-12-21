import React, { useState, useEffect } from 'react';
import { supabase, api } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  Building2,
} from 'lucide-react';

const DeadlinesTab = () => {
  const [deadlines, setDeadlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'upcoming', 'past'

  useEffect(() => {
    loadDeadlines();
  }, []);

  const loadDeadlines = async () => {
    try {
      // Fetch general HMRC deadlines
      const generalDeadlines = await api.getDeadlines();
      
      // Fetch user's profile for company-specific deadlines
      const { data: { user } } = await supabase.auth.getUser();
      let companyDeadlines = [];
      
      if (user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('business_name, accounts_next_due, confirmation_statement_next_due')
          .eq('user_id', user.id)
          .single();
        
        if (profile && !error) {
          // Add company-specific deadlines from profile
          if (profile.accounts_next_due) {
            companyDeadlines.push({
              id: 'company-accounts',
              title: 'Annual Accounts Filing',
              due_date: profile.accounts_next_due,
              description: `File annual accounts for ${profile.business_name || 'your company'} with Companies House`,
              profile_type: 'business',
              hmrc_reference: 'Companies House',
              isCompanySpecific: true,
            });
          }
          
          if (profile.confirmation_statement_next_due) {
            companyDeadlines.push({
              id: 'company-confirmation',
              title: 'Confirmation Statement',
              due_date: profile.confirmation_statement_next_due,
              description: `Submit confirmation statement for ${profile.business_name || 'your company'} to Companies House`,
              profile_type: 'business',
              hmrc_reference: 'Companies House',
              isCompanySpecific: true,
            });
          }
        }
      }
      
      // Combine and sort all deadlines by date
      const allDeadlines = [...companyDeadlines, ...(generalDeadlines || [])];
      allDeadlines.sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
      
      setDeadlines(allDeadlines);
    } catch (err) {
      console.error('Error loading deadlines:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDaysUntil = (dateStr) => {
    const today = new Date();
    const deadline = new Date(dateStr);
    const diffTime = deadline.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getStatusColor = (days) => {
    if (days < 0) return 'text-slate-500 bg-slate-500/20';
    if (days < 14) return 'text-red-400 bg-red-500/20';
    if (days < 30) return 'text-amber-400 bg-amber-500/20';
    return 'text-emerald-400 bg-emerald-500/20';
  };

  const filteredDeadlines = deadlines.filter((d) => {
    const days = getDaysUntil(d.due_date);
    if (filter === 'upcoming') return days >= 0;
    if (filter === 'past') return days < 0;
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-white" data-testid="deadlines-tab">
      {/* Header - Teal Gradient */}
      <div className="bg-gradient-to-br from-teal-400 via-teal-500 to-teal-600 p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Calendar className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Tax Deadlines</h1>
            <p className="text-sm text-white/80">Stay on track with HMRC</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                filter === f.id
                  ? 'bg-white text-teal-600'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
          </div>
        ) : filteredDeadlines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-slate-500" />
            </div>
            <p className="text-slate-400">No deadlines found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDeadlines.map((deadline) => {
              const days = getDaysUntil(deadline.due_date);
              const statusColor = getStatusColor(days);
              const isPast = days < 0;
              const isCompanySpecific = deadline.isCompanySpecific;

              return (
                <Card
                  key={deadline.id}
                  className={`border-slate-700 ${
                    isPast ? 'opacity-60 bg-slate-800/50' : ''
                  } ${isCompanySpecific ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-slate-800/50'}`}
                  data-testid={`deadline-${deadline.id}`}
                >
                  <CardContent className="p-4">
                    {/* Company-specific badge */}
                    {isCompanySpecific && !isPast && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <Building2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 text-xs font-medium">Your Company</span>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {isPast ? (
                            <CheckCircle2 className="w-4 h-4 text-slate-500" />
                          ) : days < 14 ? (
                            <AlertCircle className="w-4 h-4 text-red-400" />
                          ) : (
                            <Clock className={`w-4 h-4 ${isCompanySpecific ? 'text-emerald-400' : 'text-cyan-400'}`} />
                          )}
                          <h3 className="text-white font-medium">{deadline.title}</h3>
                        </div>
                        <p className="text-slate-400 text-sm">
                          {new Date(deadline.due_date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </p>
                        {deadline.description && (
                          <p className="text-slate-500 text-xs mt-2">{deadline.description}</p>
                        )}
                      </div>
                      <Badge className={`${statusColor} border-0`}>
                        {isPast ? 'Passed' : `${days}d`}
                      </Badge>
                    </div>
                    {deadline.hmrc_reference && (
                      <div className="mt-3 pt-3 border-t border-slate-700">
                        <Badge variant="outline" className="text-xs text-slate-400 border-slate-600">
                          {deadline.hmrc_reference}
                        </Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeadlinesTab;
