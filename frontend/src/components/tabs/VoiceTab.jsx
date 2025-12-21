import React, { useState, useCallback, useEffect } from 'react';
import { useConversation } from '@elevenlabs/react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Mic,
  Volume2,
  Phone,
  PhoneOff,
  Loader2,
  AlertCircle,
  PoundSterling,
  Building2,
} from 'lucide-react';

const VoiceTab = () => {
  const [voiceFailed, setVoiceFailed] = useState(false);
  const [microphoneError, setMicrophoneError] = useState('');
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // ElevenLabs Agent ID
  const agentId = process.env.REACT_APP_ELEVENLABS_AGENT_ID;

  // Fetch user profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', user.id)
            .single();
          
          if (data && !error) {
            setProfile(data);
            console.log('Profile loaded for voice:', data.business_name);
          }
        }
      } catch (err) {
        console.error('Error loading profile for voice:', err);
      } finally {
        setProfileLoading(false);
      }
    };
    
    loadProfile();
  }, []);

  // ElevenLabs Conversation Hook
  const conversation = useConversation({
    onConnect: () => {
      console.log('Voice connected');
      setMicrophoneError('');
    },
    onDisconnect: () => {
      console.log('Voice disconnected');
    },
    onMessage: (message) => {
      console.log('Voice message:', message);
    },
    onError: (error) => {
      console.error('Voice error:', error);
      setMicrophoneError(error.message || 'Voice connection error');
    },
  });

  const { status, isSpeaking } = conversation;
  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';

  // Helper to get VAT period description
  const getVatPeriodDescription = (staggerGroup) => {
    const periods = {
      'group1': 'March, June, September, December',
      'group2': 'April, July, October, January',
      'group3': 'May, August, November, February',
    };
    return staggerGroup ? periods[staggerGroup] || 'Unknown' : 'N/A';
  };

  // Start voice session with profile context
  const startVoiceSession = useCallback(async () => {
    if (!agentId) {
      setMicrophoneError('Voice assistant not configured');
      setVoiceFailed(true);
      return;
    }

    setVoiceFailed(false);
    setMicrophoneError('');

    try {
      // Check for microphone support
      if (!navigator.mediaDevices?.getUserMedia) {
        setVoiceFailed(true);
        setMicrophoneError('Your browser does not support audio input');
        return;
      }

      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Build dynamic variables from profile data
      const dynamicVariables = {
        company_name: profile?.business_name || 'your company',
        company_number: profile?.company_number || 'not registered',
        sic_code: profile?.sic_codes?.join(', ') || profile?.primary_sic_code || 'general business',
        vat_status: profile?.is_vat_registered ? 'VAT Registered' : 'Not VAT Registered',
        vat_period: profile?.is_vat_registered ? getVatPeriodDescription(profile?.vat_stagger_group) : 'N/A',
        incorporation_date: profile?.incorporation_date || 'unknown',
        has_employees: profile?.has_paye ? 'Yes, has PAYE employees' : 'No employees (director only)',
        accounts_due: profile?.accounts_next_due || 'unknown',
        confirmation_due: profile?.confirmation_statement_next_due || 'unknown',
        company_status: profile?.company_status || 'unknown',
      };

      console.log('Starting voice session with context:', dynamicVariables);
      
      // Start ElevenLabs session with dynamic variables
      await conversation.startSession({ 
        agentId,
        dynamicVariables,
      });
    } catch (error) {
      console.error('Voice error:', error);
      setVoiceFailed(true);
      if (error.name === 'NotAllowedError') {
        setMicrophoneError('Microphone access denied. Please enable it in your browser settings.');
      } else if (error.name === 'NotFoundError') {
        setMicrophoneError('No microphone found. Please connect a microphone.');
      } else {
        setMicrophoneError(error.message || 'Could not start voice session');
      }
    }
  }, [agentId, conversation, profile]);

  const endVoiceSession = useCallback(async () => {
    try {
      await conversation.endSession();
    } catch (error) {
      console.error('End session error:', error);
    }
  }, [conversation]);

  return (
    <div className="flex flex-col h-full bg-white" data-testid="voice-tab">
      {/* Header - Teal Gradient */}
      <div className="bg-gradient-to-br from-teal-400 via-teal-500 to-teal-600 p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Mic className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">AI Voice Assistant</h1>
            <p className="text-sm text-white/80">Talk to your UK tax advisor</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gray-50">
        {/* Voice Status Display */}
        <div className="text-center mb-8">
          {isConnected ? (
            <>
              <div className={`w-32 h-32 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center mx-auto mb-6 shadow-lg ${isSpeaking ? 'animate-pulse' : ''}`}>
                {isSpeaking ? (
                  <Volume2 className="w-16 h-16 text-white animate-bounce" />
                ) : (
                  <Mic className="w-16 h-16 text-white" />
                )}
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {isSpeaking ? 'Assistant Speaking...' : 'Listening...'}
              </h2>
              <p className="text-gray-500">
                {isSpeaking ? 'Please wait for the response' : 'Speak now to ask your question'}
              </p>
            </>
          ) : (
            <>
              <div className="w-32 h-32 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-6 border-2 border-slate-700">
                <PoundSterling className="w-16 h-16 text-slate-500" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Voice Assistant</h2>
              <p className="text-slate-400 mb-4">
                Get instant answers about UK taxes, HMRC rules, and deadlines
              </p>
            </>
          )}
        </div>

        {/* Error Message */}
        {microphoneError && (
          <Card className="bg-red-500/10 border-red-500/30 mb-6 max-w-sm">
            <CardContent className="p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-400 text-sm font-medium">Microphone Error</p>
                <p className="text-red-300/80 text-xs mt-1">{microphoneError}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Profile Context Badge */}
        {!isConnected && !profileLoading && profile && (
          <Card className="bg-emerald-500/10 border-emerald-500/30 mb-6 max-w-sm">
            <CardContent className="p-3 flex items-center gap-3">
              <Building2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-emerald-400 text-xs font-medium">Personalized for</p>
                <p className="text-white text-sm truncate">{profile.business_name}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Action Button */}
        <Button
          onClick={isConnected ? endVoiceSession : startVoiceSession}
          disabled={isConnecting}
          size="lg"
          className={`rounded-full h-20 w-20 ${
            isConnected
              ? 'bg-red-500 hover:bg-red-600'
              : 'bg-gradient-to-br from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600'
          }`}
          data-testid="voice-action-button"
        >
          {isConnecting ? (
            <Loader2 className="w-10 h-10 animate-spin" />
          ) : isConnected ? (
            <PhoneOff className="w-10 h-10" />
          ) : (
            <Phone className="w-10 h-10" />
          )}
        </Button>

        <p className="text-slate-500 text-sm mt-4">
          {isConnecting
            ? 'Connecting...'
            : isConnected
            ? 'Tap to end call'
            : 'Tap to start voice call'}
        </p>

        {/* Example Questions */}
        {!isConnected && !isConnecting && (
          <div className="mt-8 w-full max-w-sm">
            <p className="text-slate-500 text-xs uppercase tracking-wide mb-3 text-center">
              Try asking about
            </p>
            <div className="space-y-2">
              {[
                'Corporation tax deadlines',
                'Claiming business expenses',
                'VAT registration thresholds',
                'Self-assessment filing dates',
              ].map((example) => (
                <Card
                  key={example}
                  className="bg-slate-800/50 border-slate-700"
                >
                  <CardContent className="p-3">
                    <p className="text-slate-300 text-sm">&ldquo;{example}&rdquo;</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceTab;
