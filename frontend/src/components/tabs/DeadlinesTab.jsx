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
} from 'lucide-react';

// Helper: Calculate next VAT deadline based on stagger group
function getNextVatDeadline(staggerGroup) {
  if (!staggerGroup) return null;
  
  const today = new Date();
  const currentYear = today.getFullYear();
  
  let quarterEndMonths = [];
  const staggerLower = staggerGroup.toLowerCase();
  
  if (staggerLower.includes('march') || staggerLower.includes('group1') || staggerLower === '1') {
    quarterEndMonths = [2, 5, 8, 11];
  } else if (staggerLower.includes('april') || staggerLower.includes('group2') || staggerLower === '2') {
    quarterEndMonths = [3, 6, 9, 0];
  } else if (staggerLower.includes('may') || staggerLower.includes('group3') || staggerLower === '3') {
    quarterEndMonths = [4, 7, 10, 1];
  } else {
    quarterEndMonths = [2, 5, 8, 11];
  }
  
  let nextQuarterEnd = null;
  let deadlineYear = currentYear;
  
  for (const month of quarterEndMonths) {
    const quarterEnd = new Date(currentYear, month + 1, 0);
    if (quarterEnd >= today) {
      nextQuarterEnd = quarterEnd;
      break;
    }
  }
  
  if (!nextQuarterEnd) {
    const firstQuarterMonth = quarterEndMonths[0];
    nextQuarterEnd = new Date(currentYear + 1, firstQuarterMonth + 1, 0);
    deadlineYear = currentYear + 1;
  }
  
  const deadlineMonth = nextQuarterEnd.getMonth() + 1;
  const deadlineDate = new Date(
    deadlineMonth > 11 ? deadlineYear + 1 : deadlineYear,
    deadlineMonth % 12,
    7
  );
  
  return deadlineDate;
}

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
  if (days < 0) return 'overdue';
  if (days === 0) return 'today';
  if (days <= 30) return 'soon';
  return 'ontrack';
}

// Helper: Format date nicely (DD/MM/YYYY)
function formatDateShort(dateInput) {
  if (!dateInput) return null;
  const date = new Date(dateInput);
  return date.toLocaleDateString('en-GB');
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
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-gray-200" />
        <div className="flex-1 space-y-3">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-200 rounded w-1/2" />
        </div>
      </div>
    </CardContent>
  </Card>
);

// Deadline card component
const DeadlineCard = ({ icon: Icon, title, description, dueDate, status, reference }) => {
  const days = getDaysUntil(dueDate);
  
  const statusStyles = {
    overdue: {
      border: 'border-l-4 border-l-red-500',
      badge: 'bg-red-100 text-red-700',
      icon: 'bg-red-100 text-red-600',
      label: days === null ? 'Overdue' : `${Math.abs(days)} days overdue`,
      cardBg: 'bg-red-50/50',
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
      badge: 'bg-teal-100 text-teal-700',
      icon: 'bg-teal-100 text-teal-600',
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
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-gray-900 font-semibold text-base">{title}</h3>
                <p className="text-gray-500 text-sm mt-0.5">{description}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${style.badge}`}>
                {status === 'overdue' && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                {status === 'today' && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                {status === 'soon' && <Clock className="w-3 h-3 inline mr-1" />}
                {status === 'ontrack' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                {style.label}
              </span>
            </div>
            
            {dueDate && (
              <div className="mt-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-gray-700 text-sm font-medium">{formatDate(dueDate)}</span>
              </div>
            )}
            
            {reference && (
              <div className="mt-2">
                <span className="inline-block px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-500">
                  {reference}
                </span>
              </div>
            )}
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
            <div className="animate-pulse flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-gray-200" />
              <div className="h-3 bg-gray-200 rounded w-full" />
            </div>
            <div className="animate-pulse flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-gray-200" />
              <div className="h-3 bg-gray-200 rounded w-3/4" />
            </div>
            <div className="animate-pulse flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-gray-200" />
              <div className="h-3 bg-gray-200 rounded w-5/6" />
            </div>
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
          <History className="w-5 h-5 text-teal-600" />
          <h3 className="text-gray-900 font-semibold">Recent Activity</h3>
          <span className="text-xs text-gray-400 ml-auto">Companies House</span>
        </div>
        <div className="space-y-3">
          {filings.slice(0, 5).map((filing, index) => (
            <div key={index} className="flex items-start gap-3 text-sm">
              <div className="w-2 h-2 rounded-full bg-teal-500 mt-1.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-gray-500">{formatDateShort(filing.date)}</span>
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

const DeadlinesTab = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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
        setError('Could not load profile data');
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

  // Build deadline cards from profile data
  const buildDeadlineCards = () => {
    if (!profile) return [];
    
    const cards = [];
    
    // 1. Annual Accounts
    if (profile.accounts_next_due) {
      const days = getDaysUntil(profile.accounts_next_due);
      cards.push({
        id: 'annual-accounts',
        icon: FileText,
        title: 'Annual Accounts',
        description: `File with Companies House for ${profile.business_name || 'your company'}`,
        dueDate: profile.accounts_next_due,
        status: getDeadlineStatus(days),
        reference: 'Companies House',
      });
    }
    
    // 2. Confirmation Statement
    if (profile.confirmation_statement_next_due) {
      const days = getDaysUntil(profile.confirmation_statement_next_due);
      cards.push({
        id: 'confirmation-statement',
        icon: Building2,
        title: 'Confirmation Statement',
        description: 'Annual company information check',
        dueDate: profile.confirmation_statement_next_due,
        status: getDeadlineStatus(days),
        reference: 'Companies House',
      });
    }
    
    // 3. VAT Return - only if VAT registered
    if (profile.is_vat_registered && profile.vat_stagger_group) {
      const vatDeadline = getNextVatDeadline(profile.vat_stagger_group);
      const days = getDaysUntil(vatDeadline);
      cards.push({
        id: 'vat-return',
        icon: Receipt,
        title: 'VAT Return',
        description: `Quarterly return (${profile.vat_stagger_group} stagger)`,
        dueDate: vatDeadline,
        status: getDeadlineStatus(days),
        reference: 'HMRC VAT',
      });
    }
    
    // Sort by due date
    cards.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
    
    return cards;
  };

  const deadlineCards = buildDeadlineCards();
  
  // Count by status
  const statusCounts = deadlineCards.reduce((acc, card) => {
    acc[card.status] = (acc[card.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full bg-white" data-testid="deadlines-tab">
      {/* Header */}
      <div className="bg-gradient-to-br from-teal-500 via-teal-600 to-teal-700 p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Calendar className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Smart Dashboard</h1>
              <p className="text-sm text-white/80">Your upcoming deadlines</p>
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

        {/* Status Summary */}
        {!loading && deadlineCards.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {(statusCounts.overdue > 0 || statusCounts.today > 0) && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-500 text-white">
                🔴 {(statusCounts.overdue || 0) + (statusCounts.today || 0)} Urgent
              </span>
            )}
            {statusCounts.soon > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-orange-400 text-white">
                🟠 {statusCounts.soon} Due Soon
              </span>
            )}
            {statusCounts.ontrack > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/20 text-white">
                🟢 {statusCounts.ontrack} On Track
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {loading ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Loader2 className="w-4 h-4 text-teal-500 animate-spin" />
              <span className="text-gray-500 text-sm">Syncing with HMRC...</span>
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
              className="text-teal-600 text-sm font-medium hover:underline"
            >
              Try again
            </button>
          </div>
        ) : deadlineCards.length === 0 ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <RefreshCw className="w-4 h-4 text-teal-500 animate-spin" />
              <span className="text-gray-500 text-sm">Syncing with HMRC...</span>
            </div>
            <SkeletonCard />
            <SkeletonCard />
            
            <div className="mt-6 p-4 bg-teal-50 rounded-xl border border-teal-200">
              <p className="text-teal-700 text-sm">
                <strong>No deadline data found.</strong> Complete onboarding to sync your company filing dates from Companies House.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Upcoming Deadlines */}
            {deadlineCards.map((card) => (
              <DeadlineCard
                key={card.id}
                icon={card.icon}
                title={card.title}
                description={card.description}
                dueDate={card.dueDate}
                status={card.status}
                reference={card.reference}
              />
            ))}
            
            {/* Recent Activity - Filing History */}
            <div className="mt-6">
              <RecentActivityCard 
                filings={filingHistory} 
                loading={loadingFilings} 
              />
            </div>
            
            {/* Info footer */}
            <div className="mt-4 p-4 bg-gray-100 rounded-xl">
              <p className="text-gray-500 text-xs">
                💡 Deadlines are calculated from your company profile. VAT deadlines are estimated based on your stagger group.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeadlinesTab;
