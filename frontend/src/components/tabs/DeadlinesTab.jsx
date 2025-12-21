import React, { useState, useEffect } from 'react';
import { supabase, api } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import {
  Calendar,
  FileText,
  Building2,
  Receipt,
  AlertTriangle,
  Clock,
  CheckCircle,
  Loader2,
  RefreshCw,
  History,
  Banknote,
  Users,
} from 'lucide-react';

// Helper: Get days until a date
function getDaysUntil(date) {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Helper: Get status based on days until deadline
function getDeadlineStatus(days) {
  if (days === null) return 'unknown';
  if (days < 0) return 'passed';
  if (days === 0) return 'today';
  if (days <= 30) return 'soon';
  return 'ontrack';
}

// Helper: Format date long
function formatDate(dateInput) {
  if (!dateInput) return null;
  const date = new Date(dateInput);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Skeleton loader component
const SkeletonCard = () => (
  <Card className="border-gray-200 bg-white animate-pulse">
    <CardContent className="p-5">
      <div className="space-y-3">
        <div className="h-5 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="flex justify-between">
          <div className="h-6 bg-gray-200 rounded w-16" />
          <div className="h-6 bg-gray-200 rounded w-12" />
        </div>
      </div>
    </CardContent>
  </Card>
);

// Deadline card component
const DeadlineCard = ({ icon: Icon, title, description, dueDate, status, reference }) => {
  const days = getDaysUntil(dueDate);
  
  const statusStyles = {
    passed: {
      border: 'border-l-4 border-l-gray-400',
      badge: 'bg-gray-100 text-gray-600',
      icon: 'bg-gray-100 text-gray-500',
      label: 'Passed',
      cardBg: 'bg-gray-50/50',
    },
    today: {
      border: 'border-l-4 border-l-red-500',
      badge: 'bg-red-100 text-red-700',
      icon: 'bg-red-100 text-red-600',
      label: 'Due Today',
      cardBg: 'bg-white',
    },
    soon: {
      border: 'border-l-4 border-l-orange-400',
      badge: 'bg-orange-100 text-orange-700',
      icon: 'bg-orange-100 text-orange-600',
      label: `${days} days`,
      cardBg: 'bg-white',
    },
    ontrack: {
      border: 'border-l-4 border-l-teal-500',
      badge: 'bg-[#00723f]/10 text-[#005c32]',
      icon: 'bg-[#00723f]/10 text-[#00723f]',
      label: `${days} days`,
      cardBg: 'bg-white',
    },
    unknown: {
      border: 'border-l-4 border-l-gray-300',
      badge: 'bg-gray-100 text-gray-600',
      icon: 'bg-gray-100 text-gray-500',
      label: 'Syncing...',
      cardBg: 'bg-white',
    },
  };
  
  const style = statusStyles[status] || statusStyles.unknown;
  
  return (
    <Card className={`border-gray-200 shadow-sm ${style.border} ${style.cardBg}`}>
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl ${style.icon} flex items-center justify-center flex-shrink-0`}>
            <Icon className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-gray-900 font-semibold text-base mb-1">{title}</h3>
            
            {dueDate && (
              <p className="text-gray-700 text-sm font-medium mb-2">{formatDate(dueDate)}</p>
            )}
            
            {description && (
              <p className="text-gray-500 text-sm mb-3">{description}</p>
            )}
            
            <div className="flex items-center justify-between">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${style.badge}`}>
                {status === 'passed' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                {status === 'today' && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                {status === 'soon' && <Clock className="w-3 h-3 inline mr-1" />}
                {status === 'ontrack' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                {style.label}
              </span>
              
              {reference && (
                <span className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-500 font-mono">
                  {reference}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Recent Activity Card (Filing History)
const RecentActivityCard = ({ filings, loading }) => {
  if (loading) {
    return (
      <Card className="border-gray-200 bg-white">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-gray-500" />
            <h3 className="text-gray-900 font-semibold">Recent Activity</h3>
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-gray-200" />
                <div className="h-3 bg-gray-200 rounded w-full" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!filings || filings.length === 0) {
    return null;
  }

  return (
    <Card className="border-gray-200 bg-white shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5 text-[#00723f]" />
          <h3 className="text-gray-900 font-semibold">Recent Activity</h3>
          <span className="text-xs text-gray-400 ml-auto">Companies House</span>
        </div>
        <div className="space-y-3">
          {filings.slice(0, 5).map((filing, index) => (
            <div key={index} className="flex items-start gap-3 text-sm">
              <div className="w-2 h-2 rounded-full bg-[#00723f] mt-1.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-gray-500">
                  {new Date(filing.date).toLocaleDateString('en-GB')}
                </span>
                <span className="text-gray-400 mx-2">—</span>
                <span className="text-gray-700">{filing.description}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Generate HMRC deadlines based on current date
function generateHMRCDeadlines(profile) {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  
  // Determine tax year context
  const taxYearStart = currentMonth >= 3 ? currentYear : currentYear - 1;
  const taxYearEnd = taxYearStart + 1;
  const prevTaxYearStart = taxYearStart - 1;
  const prevTaxYearEnd = taxYearStart;
  
  const deadlines = [];
  
  // Self Assessment Paper - October 31
  deadlines.push({
    id: 'sa-paper',
    icon: FileText,
    title: 'Self Assessment Tax Return (Paper)',
    dueDate: `${currentYear}-10-31`,
    description: `Deadline for submitting your paper Self Assessment tax return for the ${prevTaxYearStart}-${String(prevTaxYearEnd).slice(-2)} tax year.`,
    reference: 'SA100',
  });
  
  // Self Assessment Online - January 31
  deadlines.push({
    id: 'sa-online',
    icon: FileText,
    title: 'Self Assessment Tax Return (Online)',
    dueDate: `${taxYearEnd}-01-31`,
    description: `Deadline for submitting your online Self Assessment tax return and paying any tax owed for the ${prevTaxYearStart}-${String(prevTaxYearEnd).slice(-2)} tax year.`,
    reference: 'SA100',
  });
  
  // PAYE Monthly - 22nd of each month
  const payeMonth = currentMonth === 0 ? 12 : currentMonth;
  const payeYear = currentMonth === 0 ? currentYear : currentYear;
  const payeMonthName = new Date(payeYear, payeMonth - 1, 1).toLocaleDateString('en-GB', { month: 'long' });
  deadlines.push({
    id: 'paye-monthly',
    icon: Users,
    title: 'PAYE Monthly Payment',
    dueDate: `${payeYear}-${String(payeMonth + 1).padStart(2, '0')}-22`,
    description: `Monthly PAYE payment deadline if paying electronically. Pay PAYE tax and National Insurance for ${payeMonthName} ${payeYear}.`,
    reference: 'PAYE',
  });
  
  // Companies House Annual Accounts (from profile or generic)
  if (profile?.accounts_next_due) {
    deadlines.push({
      id: 'ch-accounts',
      icon: Building2,
      title: 'Companies House Annual Accounts',
      dueDate: profile.accounts_next_due,
      description: `Annual accounts filing deadline for ${profile.business_name || 'your company'}. Must be filed within 9 months of your accounting reference date.`,
      reference: 'AA01',
    });
  } else {
    deadlines.push({
      id: 'ch-accounts',
      icon: Building2,
      title: 'Companies House Annual Accounts',
      dueDate: `${currentYear}-03-31`,
      description: 'Annual accounts filing deadline for Companies House. Must be filed within 9 months of your accounting reference date.',
      reference: 'AA01',
    });
  }
  
  // Corporation Tax - April 1
  deadlines.push({
    id: 'corp-tax',
    icon: Banknote,
    title: 'Corporation Tax Payment',
    dueDate: `${taxYearEnd}-04-01`,
    description: `Corporation Tax payment deadline for companies with financial year ending 30 June ${prevTaxYearEnd}. Payment due 9 months and 1 day after accounting period ends.`,
    reference: 'CT600',
  });
  
  // VAT Return Q1 - May 7 (if VAT registered)
  if (profile?.is_vat_registered || !profile) {
    deadlines.push({
      id: 'vat-q1',
      icon: Receipt,
      title: `VAT Return Q1 ${taxYearEnd}`,
      dueDate: `${taxYearEnd}-05-07`,
      description: `Quarterly VAT return deadline. Submit and pay VAT for January-March ${taxYearEnd} quarter.`,
      reference: 'VAT100',
    });
  }
  
  // Confirmation Statement (from profile)
  if (profile?.confirmation_statement_next_due) {
    deadlines.push({
      id: 'ch-confirmation',
      icon: Building2,
      title: 'Confirmation Statement',
      dueDate: profile.confirmation_statement_next_due,
      description: `Submit confirmation statement for ${profile.business_name || 'your company'} to Companies House.`,
      reference: 'CS01',
    });
  }
  
  // Add status to each deadline
  return deadlines.map(d => ({
    ...d,
    status: getDeadlineStatus(getDaysUntil(d.dueDate)),
  }));
}

const DeadlinesTab = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all', 'upcoming', 'past'
  const [filingHistory, setFilingHistory] = useState([]);
  const [loadingFilings, setLoadingFilings] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  // Fetch filing history when profile loads
  useEffect(() => {
    if (profile?.company_number) {
      loadFilingHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.company_number]);

  const loadFilingHistory = async () => {
    if (!profile?.company_number) return;
    
    setLoadingFilings(true);
    try {
      const data = await api.getFilingHistory(profile.company_number);
      if (data?.items) {
        setFilingHistory(data.items);
      }
    } catch (err) {
      console.error('Error loading filing history:', err);
    } finally {
      setLoadingFilings(false);
    }
  };

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setError('Please sign in to view your deadlines');
        setLoading(false);
        return;
      }
      
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (profileError) {
        console.error('Profile fetch error:', profileError);
        // Still show generic deadlines even without profile
        setProfile(null);
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.error('Error loading profile:', err);
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  // Build all deadlines
  const allDeadlines = generateHMRCDeadlines(profile);
  
  // Sort by date
  allDeadlines.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  
  // Filter deadlines
  const filteredDeadlines = allDeadlines.filter((d) => {
    const days = getDaysUntil(d.dueDate);
    if (filter === 'upcoming') return days >= 0;
    if (filter === 'past') return days < 0;
    return true;
  });
  
  // Count by status
  const statusCounts = allDeadlines.reduce((acc, d) => {
    acc[d.status] = (acc[d.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full bg-white" data-testid="deadlines-tab">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#00723f] via-[#005c32] to-[#004d2a] p-6 pb-6 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Calendar className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Tax Deadlines</h1>
              <p className="text-sm text-white/80">Stay on track with HMRC</p>
            </div>
          </div>
          <button
            onClick={() => { loadProfile(); }}
            disabled={loading}
            className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
          >
            <RefreshCw className={`w-5 h-5 text-white ${loading ? 'animate-spin' : ''}`} />
          </button>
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
                  ? 'bg-white text-[#00723f]'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50 pb-32">
        {loading ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Loader2 className="w-4 h-4 text-[#00723f] animate-spin" />
              <span className="text-gray-500 text-sm">Loading deadlines...</span>
            </div>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center mb-4">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <p className="text-gray-700 font-medium mb-2">{error}</p>
            <button
              onClick={loadProfile}
              className="text-[#00723f] text-sm font-medium hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredDeadlines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">
              {filter === 'past' ? 'No past deadlines' : filter === 'upcoming' ? 'No upcoming deadlines' : 'No deadlines found'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Deadline Cards */}
            {filteredDeadlines.map((deadline) => (
              <DeadlineCard
                key={deadline.id}
                icon={deadline.icon}
                title={deadline.title}
                description={deadline.description}
                dueDate={deadline.dueDate}
                status={deadline.status}
                reference={deadline.reference}
              />
            ))}
            
            {/* Recent Activity - only show on 'all' or 'past' tab */}
            {(filter === 'all' || filter === 'past') && profile?.company_number && (
              <div className="mt-6">
                <RecentActivityCard 
                  filings={filingHistory} 
                  loading={loadingFilings} 
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeadlinesTab;
