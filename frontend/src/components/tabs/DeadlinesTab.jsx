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
      let generalDeadlines = [];
      try {
        generalDeadlines = await api.getDeadlines();
      } catch (err) {
        console.log('Could not fetch deadlines from database, using defaults');
      }
      
      // If no deadlines from database, use default UK tax deadlines
      if (!generalDeadlines || generalDeadlines.length === 0) {
        const today = new Date();
        const currentYear = today.getFullYear();
        const nextYear = currentYear + 1;
        
        generalDeadlines = [
          {
            id: 'sa-online',
            title: 'Self Assessment Tax Return (Online)',
            due_date: `${nextYear}-01-31`,
            profile_type: 'personal',
            description: `Deadline for submitting your online Self Assessment tax return and paying any tax owed for the ${currentYear - 1}-${String(currentYear).slice(-2)} tax year.`,
            hmrc_reference: 'SA100',
          },
          {
            id: 'vat-q1',
            title: 'VAT Return Q1',
            due_date: `${nextYear}-05-07`,
            profile_type: 'business',
            description: `Quarterly VAT return deadline. Submit and pay VAT for January-March ${nextYear} quarter.`,
            hmrc_reference: 'VAT100',
          },
          {
            id: 'corp-tax',
            title: 'Corporation Tax Payment',
            due_date: `${nextYear}-04-01`,
            profile_type: 'business',
            description: 'Corporation Tax payment deadline. Payment due 9 months and 1 day after accounting period ends.',
            hmrc_reference: 'CT600',
          },
          {
            id: 'paye-monthly',
            title: 'PAYE Monthly Payment',
            due_date: `${nextYear}-01-22`,
            profile_type: 'business',
            description: `Monthly PAYE payment deadline if paying electronically. Pay PAYE tax and National Insurance for December ${currentYear}.`,
            hmrc_reference: 'PAYE',
          },
          {
            id: 'sa-payment',
            title: 'Payment on Account (1st)',
            due_date: `${nextYear}-01-31`,
            profile_type: 'personal',
            description: `First payment on account for the ${currentYear}-${String(nextYear).slice(-2)} tax year.`,
            hmrc_reference: 'SA100',
          },
          {
            id: 'sa-payment-2',
            title: 'Payment on Account (2nd)',
            due_date: `${nextYear}-07-31`,
            profile_type: 'personal',
            description: `Second payment on account for the ${currentYear}-${String(nextYear).slice(-2)} tax year.`,
            hmrc_reference: 'SA100',
          },
        ];
      }
      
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
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">No deadlines found</p>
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
                  className={`border-gray-100 shadow-sm ${
                    isPast ? 'opacity-60 bg-gray-50' : 'bg-white'
                  } ${isCompanySpecific && !isPast ? 'border-l-4 border-l-[#066c3a]' : ''}`}
                  data-testid={`deadline-${deadline.id}`}
                >
                  <CardContent className="p-4">
                    {/* Company-specific badge */}
                    {isCompanySpecific && !isPast && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <Building2 className="w-3 h-3 text-[#066c3a]" />
                        <span className="text-[#066c3a] text-xs font-medium">Your Company</span>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {isPast ? (
                            <CheckCircle2 className="w-4 h-4 text-gray-400" />
                          ) : days < 14 ? (
                            <AlertCircle className="w-4 h-4 text-red-500" />
                          ) : (
                            <Clock className={`w-4 h-4 ${isCompanySpecific ? 'text-[#066c3a]' : 'text-teal-500'}`} />
                          )}
                          <h3 className="text-gray-800 font-medium">{deadline.title}</h3>
                        </div>
                        <p className="text-gray-500 text-sm">
                          {new Date(deadline.due_date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </p>
                        {deadline.description && (
                          <p className="text-gray-400 text-xs mt-2">{deadline.description}</p>
                        )}
                      </div>
                      <Badge className={`${statusColor} border-0`}>
                        {isPast ? 'Passed' : `${days}d`}
                      </Badge>
                    </div>
                    {deadline.hmrc_reference && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <Badge variant="outline" className="text-xs text-gray-500 border-gray-200">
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
