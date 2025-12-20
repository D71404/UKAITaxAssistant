import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useConversation } from '@elevenlabs/react';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  AlertCircle,
  Clock,
  Receipt,
  Building2,
  User,
  Calendar,
  PoundSterling,
  CheckCircle2,
  XCircle,
  Send,
  Mic,
  MicOff,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  Loader2,
  Volume2,
  Phone,
  PhoneOff,
} from 'lucide-react';
import { api, isConfigured } from '@/lib/supabase';

// Demo data for when Supabase isn't configured
const DEMO_DEADLINES = [
  {
    id: '1',
    title: 'Self Assessment Tax Return (Online)',
    due_date: '2026-01-31',
    profile_type: 'personal',
    description: 'Submit your Self Assessment tax return online for 2024-25 tax year.',
    hmrc_reference: 'SA100',
  },
  {
    id: '5',
    title: 'Payment on Account (1st)',
    due_date: '2026-01-31',
    profile_type: 'personal',
    description: 'First payment on account for 2025-26 tax year.',
    hmrc_reference: 'SA302',
  },
  {
    id: '6',
    title: 'Payment on Account (2nd)',
    due_date: '2026-07-31',
    profile_type: 'personal',
    description: 'Second payment on account for 2025-26 tax year.',
    hmrc_reference: 'SA302',
  },
  {
    id: '2',
    title: 'VAT Return Q4 2025',
    due_date: '2026-02-07',
    profile_type: 'business',
    description: 'Quarterly VAT return for October-December 2025.',
    hmrc_reference: 'VAT100',
  },
  {
    id: '3',
    title: 'Corporation Tax Payment',
    due_date: '2026-04-01',
    profile_type: 'business',
    description: 'Corporation Tax payment deadline.',
    hmrc_reference: 'CT600',
  },
  {
    id: '4',
    title: 'PAYE Monthly Payment',
    due_date: '2026-01-22',
    profile_type: 'business',
    description: 'Monthly PAYE payment deadline if paying electronically.',
    hmrc_reference: 'PAYE',
  },
];

const DEMO_EXPENSES = [
  {
    id: '1',
    amount: 49.99,
    category: 'Office Supplies',
    date: '2024-12-01',
    description: 'Printer ink cartridges',
    tax_deductible_status: true,
  },
  {
    id: '2',
    amount: 120.0,
    category: 'Software',
    date: '2024-12-05',
    description: 'Accounting software subscription',
    tax_deductible_status: true,
  },
  {
    id: '3',
    amount: 85.5,
    category: 'Travel',
    date: '2024-12-10',
    description: 'Train to client meeting',
    tax_deductible_status: true,
  },
  {
    id: '4',
    amount: 250.0,
    category: 'Equipment',
    date: '2024-12-15',
    description: 'External monitor',
    tax_deductible_status: true,
  },
  {
    id: '5',
    amount: 35.0,
    category: 'Meals',
    date: '2024-12-18',
    description: 'Client lunch - entertainment',
    tax_deductible_status: false,
  },
];

const TaxDashboard = () => {
  // State management
  const [profileType, setProfileType] = useState('personal');
  const [deadlines, setDeadlines] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chatQuery, setChatQuery] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatResponse, setChatResponse] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [demoReason, setDemoReason] = useState(''); // 'not_configured' or 'tables_empty'
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [agentResponse, setAgentResponse] = useState('');

  // ElevenLabs Agent ID from environment
  const agentId = process.env.REACT_APP_ELEVENLABS_AGENT_ID;

  // ElevenLabs Conversation Hook
  const conversation = useConversation({
    onConnect: () => {
      console.log('🎙️ Voice session connected');
      setVoiceTranscript('');
      setAgentResponse('');
    },
    onDisconnect: () => {
      console.log('🎙️ Voice session disconnected');
    },
    onMessage: (message) => {
      console.log('📨 Message received:', message);
      // Handle different message types
      if (message.type === 'user_transcript') {
        setVoiceTranscript(message.message || '');
      } else if (message.type === 'agent_response') {
        setAgentResponse(message.message || '');
        // Update chat response with voice response
        setChatResponse({
          answer: message.message,
          sources: [], // Voice responses don't include sources directly
        });
      }
    },
    onError: (error) => {
      console.error('🎙️ Voice error:', error);
    },
  });

  const { status, isSpeaking } = conversation;
  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';

  // Start voice session
  const startVoiceSession = useCallback(async () => {
    if (!agentId) {
      alert('ElevenLabs Agent ID not configured. Please set REACT_APP_ELEVENLABS_AGENT_ID in your .env.local file.');
      return;
    }

    try {
      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Start the conversation with the agent
      await conversation.startSession({
        agentId: agentId,
        // Pass context about the current profile type
        dynamicVariables: {
          profile_type: profileType,
          user_context: `User is viewing ${profileType} tax dashboard`,
        },
      });
    } catch (error) {
      console.error('Failed to start voice session:', error);
      if (error.name === 'NotAllowedError') {
        alert('Microphone access denied. Please allow microphone access to use voice features.');
      } else {
        alert(`Failed to start voice session: ${error.message}`);
      }
    }
  }, [agentId, conversation, profileType]);

  // End voice session
  const endVoiceSession = useCallback(async () => {
    try {
      await conversation.endSession();
    } catch (error) {
      console.error('Failed to end voice session:', error);
    }
  }, [conversation]);

  // Toggle voice session
  const toggleVoiceSession = useCallback(() => {
    if (isConnected) {
      endVoiceSession();
    } else {
      startVoiceSession();
    }
  }, [isConnected, startVoiceSession, endVoiceSession]);

  // Load data on mount and profile type change
  useEffect(() => {
    loadData();
  }, [profileType]);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if Supabase is configured
      if (!isConfigured) {
        // Use demo data - filter and sort by date
        setIsDemo(true);
        setDemoReason('not_configured');
        const filteredDeadlines = DEMO_DEADLINES
          .filter((d) => d.profile_type === profileType || d.profile_type === 'both')
          .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
        setDeadlines(filteredDeadlines);
        setExpenses(DEMO_EXPENSES);
        setLoading(false);
        return;
      }

      // Fetch real data from Supabase
      const [deadlinesData, expensesData] = await Promise.all([
        api.getDeadlines(profileType),
        // For expenses, we'd need a profile ID - using empty for demo
        Promise.resolve([]),
      ]);

      // Use demo data if Supabase tables are empty (not yet seeded)
      const filteredDemoDeadlines = DEMO_DEADLINES
        .filter((d) => d.profile_type === profileType || d.profile_type === 'both')
        .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
      
      const usingDemoData = deadlinesData.length === 0;
      setDeadlines(deadlinesData.length > 0 ? deadlinesData : filteredDemoDeadlines);
      setExpenses(expensesData.length > 0 ? expensesData : DEMO_EXPENSES);
      setIsDemo(usingDemoData);
      setDemoReason(usingDemoData ? 'tables_empty' : '');
    } catch (err) {
      console.error('Error loading data:', err);
      // Fallback to demo data on error
      setIsDemo(true);
      setDemoReason('error');
      const filteredDeadlines = DEMO_DEADLINES
        .filter((d) => d.profile_type === profileType || d.profile_type === 'both')
        .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
      setDeadlines(filteredDeadlines);
      setExpenses(DEMO_EXPENSES);
    } finally {
      setLoading(false);
    }
  };

  // Calculate next deadline
  const nextDeadline = useMemo(() => {
    if (deadlines.length === 0) return null;
    return deadlines[0];
  }, [deadlines]);

  // Calculate days until deadline
  const daysUntilDeadline = useMemo(() => {
    if (!nextDeadline) return null;
    const today = new Date();
    const deadline = new Date(nextDeadline.due_date);
    const diffTime = deadline.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, [nextDeadline]);

  // Calculate expense totals
  const expenseTotals = useMemo(() => {
    const deductible = expenses
      .filter((e) => e.tax_deductible_status)
      .reduce((sum, e) => sum + e.amount, 0);
    const nonDeductible = expenses
      .filter((e) => !e.tax_deductible_status)
      .reduce((sum, e) => sum + e.amount, 0);
    return { deductible, nonDeductible, total: deductible + nonDeductible };
  }, [expenses]);

  // Handle profile type toggle
  const handleProfileToggle = (checked) => {
    setProfileType(checked ? 'business' : 'personal');
  };

  // Handle chat submission
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatQuery.trim()) return;

    setChatLoading(true);
    setChatResponse(null);

    try {
      // In demo mode, return a mock response
      if (isDemo) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setChatResponse({
          answer:
            profileType === 'business'
              ? 'According to BIM45000, office equipment used wholly for business purposes is generally tax deductible. Keep detailed records of purchases and ensure items are used primarily for business. For your Corporation Tax return, remember the deadline is typically 12 months after your accounting period ends.'
              : 'According to BIM37000, if you work from home regularly, you can claim a proportion of household costs. HMRC allows a simplified flat rate of £6 per week without detailed records. Your Self Assessment deadline for the 2023-24 tax year is 31st January 2025.',
          sources: profileType === 'business' ? ['BIM45000', 'CTM04000'] : ['BIM37000', 'SA100'],
        });
      } else {
        // Call the actual Edge Function
        const response = await api.askAccountant(chatQuery, 'demo-profile-id');
        setChatResponse(response);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setChatResponse({
        answer: 'Sorry, I encountered an error processing your question. Please try again.',
        sources: [],
      });
    } finally {
      setChatLoading(false);
      setChatQuery('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" data-testid="tax-dashboard">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                <PoundSterling className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">TaxWhisper</h1>
                <p className="text-xs text-slate-400">Your UK Voice Accountant</p>
              </div>
            </div>

            {/* Profile Toggle */}
            <div className="flex items-center gap-4" data-testid="profile-toggle">
              <div className="flex items-center gap-2">
                <User className={`w-4 h-4 ${profileType === 'personal' ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className={`text-sm ${profileType === 'personal' ? 'text-white' : 'text-slate-500'}`}>
                  Personal
                </span>
              </div>
              <Switch
                checked={profileType === 'business'}
                onCheckedChange={handleProfileToggle}
                className="data-[state=checked]:bg-cyan-500"
                data-testid="profile-switch"
              />
              <div className="flex items-center gap-2">
                <span className={`text-sm ${profileType === 'business' ? 'text-white' : 'text-slate-500'}`}>
                  Business
                </span>
                <Building2 className={`w-4 h-4 ${profileType === 'business' ? 'text-cyan-400' : 'text-slate-500'}`} />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Demo Banner */}
      {isDemo && (
        <div className="bg-amber-500/10 border-b border-amber-500/20">
          <div className="container mx-auto px-4 py-2">
            <p className="text-amber-400 text-sm text-center">
              {demoReason === 'not_configured' && (
                <>📊 Demo Mode - Configure Supabase credentials in .env.local for live data</>
              )}
              {demoReason === 'tables_empty' && (
                <>📊 Using sample data - Run the SQL seed script in Supabase to populate your deadlines</>
              )}
              {demoReason === 'error' && (
                <>⚠️ Could not load data from Supabase - Showing sample data</>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
          </div>
        ) : (
          <>
            {/* Voice Interaction Hero Section */}
            <div className="mb-8">
              <Card 
                className={`border-2 transition-all duration-300 ${
                  isConnected 
                    ? 'bg-gradient-to-br from-red-900/50 to-red-800/30 border-red-500/50 shadow-lg shadow-red-500/20' 
                    : 'bg-gradient-to-br from-purple-900/30 to-indigo-900/30 border-purple-500/30 hover:border-purple-400/50'
                }`}
                data-testid="voice-interaction-card"
              >
                <CardContent className="p-8">
                  <div className="flex flex-col items-center text-center space-y-6">
                    {/* Voice Status Indicator */}
                    <div className={`relative ${isConnected ? 'animate-pulse' : ''}`}>
                      <div 
                        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
                          isConnected 
                            ? 'bg-red-500/30 ring-4 ring-red-500/50' 
                            : 'bg-purple-500/20 hover:bg-purple-500/30'
                        }`}
                      >
                        {isConnected ? (
                          <Volume2 className={`w-12 h-12 text-red-400 ${isSpeaking ? 'animate-bounce' : ''}`} />
                        ) : (
                          <Mic className="w-12 h-12 text-purple-400" />
                        )}
                      </div>
                      {isConnected && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500"></span>
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h2 className="text-2xl font-bold text-white mb-2">
                        {isConnected ? 'TaxWhisper is Listening...' : 'Speak to TaxWhisper'}
                      </h2>
                      <p className="text-slate-400 max-w-md">
                        {isConnected 
                          ? 'Ask your tax question now. I\'m here to help with HMRC guidance.'
                          : `Get instant voice advice on ${profileType === 'business' ? 'Corporation Tax, VAT, and business expenses' : 'Self Assessment, Income Tax, and personal allowances'}.`
                        }
                      </p>
                    </div>

                    {/* Main Voice Button */}
                    <Button
                      onClick={toggleVoiceSession}
                      disabled={isConnecting}
                      size="lg"
                      className={`text-lg px-8 py-6 rounded-full transition-all duration-300 ${
                        isConnected 
                          ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30 animate-pulse' 
                          : 'bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white shadow-lg shadow-purple-500/30'
                      }`}
                      data-testid="voice-button"
                    >
                      {isConnecting ? (
                        <>
                          <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                          Connecting...
                        </>
                      ) : isConnected ? (
                        <>
                          <PhoneOff className="w-6 h-6 mr-3" />
                          End Session
                        </>
                      ) : (
                        <>
                          <Mic className="w-6 h-6 mr-3" />
                          🎙️ Speak to TaxWhisper
                        </>
                      )}
                    </Button>

                    {/* Voice Transcript Display */}
                    {isConnected && (voiceTranscript || agentResponse) && (
                      <div className="w-full max-w-2xl space-y-3 mt-4">
                        {voiceTranscript && (
                          <div className="p-4 rounded-lg bg-slate-700/50 border border-slate-600">
                            <p className="text-xs text-slate-500 mb-1">You said:</p>
                            <p className="text-white">{voiceTranscript}</p>
                          </div>
                        )}
                        {agentResponse && (
                          <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/30">
                            <p className="text-xs text-purple-400 mb-1">TaxWhisper:</p>
                            <p className="text-slate-300">{agentResponse}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* No Agent ID Warning */}
                    {!agentId && (
                      <p className="text-amber-400 text-sm">
                        ⚠️ Voice features require REACT_APP_ELEVENLABS_AGENT_ID in .env.local
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Deadline & Expenses */}
              <div className="lg:col-span-2 space-y-6">
                {/* Countdown Card */}
                <Card
                  className={`border-0 shadow-xl ${
                    daysUntilDeadline !== null && daysUntilDeadline < 30
                      ? 'bg-gradient-to-br from-red-900/50 to-red-800/30'
                      : 'bg-gradient-to-br from-slate-800/80 to-slate-700/50'
                  }`}
                  data-testid="deadline-countdown-card"
                >
                  <CardContent className="p-6">
                    {nextDeadline ? (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                              daysUntilDeadline !== null && daysUntilDeadline < 30
                                ? 'bg-red-500/20'
                                : 'bg-emerald-500/20'
                            }`}
                          >
                            {daysUntilDeadline !== null && daysUntilDeadline < 30 ? (
                              <AlertCircle className="w-8 h-8 text-red-400" />
                            ) : (
                              <Calendar className="w-8 h-8 text-emerald-400" />
                            )}
                          </div>
                          <div>
                            <p className="text-slate-400 text-sm">Next Deadline</p>
                            <h3 className="text-white font-semibold text-lg">{nextDeadline.title}</h3>
                            <p className="text-slate-400 text-sm">
                              {new Date(nextDeadline.due_date).toLocaleDateString('en-GB', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            className={`text-5xl font-bold ${
                              daysUntilDeadline !== null && daysUntilDeadline < 30 ? 'text-red-400' : 'text-emerald-400'
                            }`}
                            data-testid="days-countdown"
                          >
                            {daysUntilDeadline}
                          </div>
                          <p className="text-slate-400 text-sm">days remaining</p>
                          {nextDeadline.hmrc_reference && (
                            <Badge variant="outline" className="mt-2 text-slate-400 border-slate-600">
                              {nextDeadline.hmrc_reference}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                        <p className="text-slate-300">No upcoming deadlines</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Recent Expenses */}
                <Card className="bg-slate-800/50 border-slate-700" data-testid="expenses-card">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-white flex items-center gap-2">
                          <Receipt className="w-5 h-5 text-emerald-400" />
                          Recent Expenses
                        </CardTitle>
                        <CardDescription>Track your tax-deductible spending</CardDescription>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-white">£{expenseTotals.total.toFixed(2)}</p>
                        <p className="text-xs text-emerald-400">£{expenseTotals.deductible.toFixed(2)} deductible</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {expenses.slice(0, 5).map((expense) => (
                        <div
                          key={expense.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-slate-700/30 hover:bg-slate-700/50 transition-colors"
                          data-testid={`expense-item-${expense.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                expense.tax_deductible_status ? 'bg-emerald-500/20' : 'bg-red-500/20'
                              }`}
                            >
                              {expense.tax_deductible_status ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-400" />
                              )}
                            </div>
                            <div>
                              <p className="text-white font-medium">{expense.description}</p>
                              <p className="text-slate-400 text-sm">
                                {expense.category} •{' '}
                                {new Date(expense.date).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-white font-semibold">£{expense.amount.toFixed(2)}</p>
                            <Badge
                              data-testid={`deductibility-badge-${expense.id}`}
                              className={`text-xs ${
                                expense.tax_deductible_status
                                  ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                                  : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                              }`}
                            >
                              {expense.tax_deductible_status ? 'Deductible' : 'Non-Deductible'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                    {expenses.length > 5 && (
                      <Button variant="ghost" className="w-full mt-4 text-slate-400 hover:text-white">
                        View All Expenses
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* All Deadlines */}
                <Card className="bg-slate-800/50 border-slate-700" data-testid="all-deadlines-card">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Clock className="w-5 h-5 text-cyan-400" />
                      Upcoming Deadlines
                    </CardTitle>
                    <CardDescription>
                      {profileType === 'business' ? 'Business' : 'Personal'} tax filing dates
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {deadlines.map((deadline) => {
                        const daysLeft = Math.ceil(
                          (new Date(deadline.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                        );
                        return (
                          <div
                            key={deadline.id}
                            className="flex items-center justify-between p-3 rounded-lg bg-slate-700/30"
                            data-testid={`deadline-item-${deadline.id}`}
                          >
                            <div>
                              <p className="text-white font-medium">{deadline.title}</p>
                              <p className="text-slate-400 text-sm">
                                {new Date(deadline.due_date).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                            <Badge
                              className={`${
                                daysLeft < 30
                                  ? 'bg-red-500/20 text-red-400'
                                  : daysLeft < 90
                                  ? 'bg-amber-500/20 text-amber-400'
                                  : 'bg-emerald-500/20 text-emerald-400'
                              }`}
                            >
                              {daysLeft} days
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Text Chat & Summary */}
              <div className="space-y-6">
                {/* Text Chat (Secondary) */}
                <Card className="bg-slate-800/50 border-slate-700 h-fit" data-testid="ai-chat-card">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-purple-400" />
                      Type a Question
                    </CardTitle>
                    <CardDescription>Prefer typing? Ask here instead</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleChatSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <div className="relative">
                          <Input
                            id="chat-input"
                            data-testid="chat-input"
                            value={chatQuery}
                            onChange={(e) => setChatQuery(e.target.value)}
                            placeholder={`Ask about ${profileType} tax...`}
                            className="bg-slate-700/50 border-slate-600 text-white pr-10 focus:border-emerald-400"
                            disabled={chatLoading}
                          />
                          <Mic className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        </div>
                      </div>
                      <Button
                        type="submit"
                        className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600"
                        disabled={chatLoading || !chatQuery.trim()}
                        data-testid="chat-submit-button"
                      >
                        {chatLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Thinking...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Ask Question
                          </>
                        )}
                      </Button>
                    </form>

                    {/* Chat Response */}
                    {chatResponse && (
                      <div className="mt-4 p-4 rounded-lg bg-slate-700/30 border border-slate-600" data-testid="chat-response">
                        <p className="text-slate-300 text-sm leading-relaxed">{chatResponse.answer}</p>
                        {chatResponse.sources && chatResponse.sources.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {chatResponse.sources.map((source, i) => (
                              <Badge key={i} variant="outline" className="text-xs text-cyan-400 border-cyan-400/30">
                                {source}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quick Questions */}
                    <div className="mt-4 space-y-2">
                      <p className="text-xs text-slate-500">Quick questions:</p>
                      <div className="flex flex-wrap gap-2">
                        {(profileType === 'business'
                          ? ['VAT threshold?', 'Corporation Tax rates?', 'Allowable expenses?']
                          : ['Self Assessment deadline?', 'Work from home relief?', 'CGT allowance?']
                        ).map((q) => (
                          <Button
                            key={q}
                            variant="outline"
                            size="sm"
                            className="text-xs border-slate-600 text-slate-400 hover:text-white hover:border-emerald-400"
                            onClick={() => setChatQuery(q)}
                            disabled={chatLoading}
                          >
                            {q}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Summary Stats */}
                <Card className="bg-gradient-to-br from-emerald-900/30 to-cyan-900/30 border-slate-700">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <TrendingUp className="w-5 h-5 text-emerald-400" />
                      <h3 className="text-white font-semibold">Tax Summary</h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Profile Type</span>
                        <Badge className={profileType === 'business' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-emerald-500/20 text-emerald-400'}>
                          {profileType === 'business' ? 'Business' : 'Personal'}
                        </Badge>
                      </div>
                      <Separator className="bg-slate-700" />
                      <div className="flex justify-between">
                        <span className="text-slate-400">Deductible</span>
                        <span className="text-emerald-400 font-semibold">£{expenseTotals.deductible.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Non-Deductible</span>
                        <span className="text-red-400 font-semibold">£{expenseTotals.nonDeductible.toFixed(2)}</span>
                      </div>
                      <Separator className="bg-slate-700" />
                      <div className="flex justify-between">
                        <span className="text-slate-400">Next Deadline</span>
                        <span className="text-white font-semibold">
                          {daysUntilDeadline !== null ? `${daysUntilDeadline} days` : 'None'}
                        </span>
                      </div>
                      <Separator className="bg-slate-700" />
                      <div className="flex justify-between">
                        <span className="text-slate-400">Voice Status</span>
                        <Badge className={isConnected ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-slate-500/20 text-slate-400'}>
                          {isConnected ? '🎙️ Active' : '⏸️ Idle'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700 mt-12">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-slate-500 text-sm">
            TaxWhisper - Powered by ElevenLabs + Google Cloud + Supabase | Hackathon Project 2025
          </p>
        </div>
      </footer>
    </div>
  );
};

export default TaxDashboard;
