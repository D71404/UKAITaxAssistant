import React, { useState, useCallback, useEffect } from 'react';
import { useConversation } from '@elevenlabs/react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import VoicePoweredOrb from '@/components/ui/voice-powered-orb';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Loader2,
  AlertCircle,
  Building2,
} from 'lucide-react';

const VoiceTab = () => {
  const [voiceFailed, setVoiceFailed] = useState(false);
  const [microphoneError, setMicrophoneError] = useState('');
  const [profile, setProfile] = useState(null);
  const [userId, setUserId] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [voiceDetected, setVoiceDetected] = useState(false);

  // ElevenLabs Agent ID - Direct configuration
  const agentId = "agent_9001kcyq8mpcfxb91pyte6b96hd2";

  // Fetch user profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id); // Store auth user ID
          console.log("✅ Current User ID:", user.id); // DEBUG
          
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', user.id)
            .single();
          
          if (data && !error) {
            setProfile(data);
            console.log("✅ Profile loaded:", data.business_name); // DEBUG
          } else {
            console.warn("⚠️ No profile found for user:", user.id);
          }
        } else {
          console.error("❌ No authenticated user found");
        }
      } catch (err) {
        console.error('❌ Error loading profile for voice:', err);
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

  // Start voice session with profile context
  const startVoiceSession = useCallback(async () => {
    console.log("=== VOICE SESSION START ===");
    console.log("🎯 Agent ID:", agentId);
    console.log("👤 Current User ID:", userId);
    console.log("📋 Profile loaded:", !!profile);
    
    if (!agentId) {
      console.error("❌ Agent ID missing");
      setMicrophoneError('Voice assistant not configured');
      setVoiceFailed(true);
      return;
    }

    if (!userId) {
      console.error("❌ User ID missing - cannot start voice session");
      setMicrophoneError('User not authenticated. Please refresh the page.');
      setVoiceFailed(true);
      return;
    }

    setVoiceFailed(false);
    setMicrophoneError('');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setVoiceFailed(true);
        setMicrophoneError('Your browser does not support audio input');
        return;
      }

      await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log("✅ Microphone permission granted");
      
      // Build conversation configuration with explicit system prompt
      const conversationConfig = {
        dynamic_variables: {
          user_id: profile?.id || userId, // Database profile ID
          company_name: profile?.business_name || "Unknown Company",
          sic_code: profile?.sic_codes?.[0] || "General Business",
          vat_status: profile?.is_vat_registered ? "VAT Registered" : "Not VAT Registered",
          incorporation_date: profile?.incorporation_date || "Unknown Date",
        },
        system_prompt: {
          prompt: `You are TaxWhisper, a helpful UK tax accountant assistant.

CRITICAL INSTRUCTIONS:
- You have access to the user's profile_id, which is {{user_id}}
- When the user asks about their expenses, spending, or wants to log a transaction, you MUST call the appropriate tool
- For logging expenses: Call 'process_expense' tool and pass {{user_id}} into the 'profile_id' argument
- For checking spending: Call 'get_expenses' tool and pass {{user_id}} into the 'profile_id' argument
- DO NOT ask the user for their ID - you already have it as {{user_id}}
- DO NOT invent or make up IDs - always use {{user_id}}

Company Context:
- Company: {{company_name}}
- Industry: {{sic_code}}
- VAT Status: {{vat_status}}
- Incorporated: {{incorporation_date}}

When responding:
1. Be concise and professional
2. Cite HMRC guidelines when giving tax advice
3. Use the tools to access real data - don't make assumptions
4. Confirm actions (e.g., "I've logged that £50 expense for you")`
        }
      };

      console.log("🎤 Conversation Config Override:", conversationConfig);
      console.log("🔑 Profile ID being passed:", profile?.id || userId);
      console.log("📞 Starting ElevenLabs session...");

      await conversation.startSession({ 
        agentId,
        conversationConfigOverride: conversationConfig
      });
      
      console.log("✅ Voice session started successfully");
      console.log("Voice connected with profile ID:", profile?.id || userId);
    } catch (error) {
      console.error('❌ Voice session error:', error);
      setVoiceFailed(true);
      if (error.name === 'NotAllowedError') {
        setMicrophoneError('Microphone access denied. Please enable it in your browser settings.');
      } else if (error.name === 'NotFoundError') {
        setMicrophoneError('No microphone found. Please connect a microphone.');
      } else {
        setMicrophoneError(error.message || 'Could not start voice session');
      }
    }
  }, [agentId, conversation, profile, userId]);

  const endVoiceSession = useCallback(async () => {
    try {
      await conversation.endSession();
    } catch (error) {
      console.error('End session error:', error);
    }
  }, [conversation]);

  return (
    <div className="flex flex-col h-full bg-gray-50" data-testid="voice-tab">
      {/* Header - Teal Gradient */}
      <div className="bg-gradient-to-br from-[#00723f] via-[#00623a] to-[#005c32] p-6 rounded-b-3xl shadow-lg">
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
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        {/* Voice Powered Orb */}
        <div className="w-64 h-64 mb-6 relative">
          <VoicePoweredOrb
            enableVoiceControl={isConnected}
            className="rounded-full overflow-hidden"
            onVoiceDetected={setVoiceDetected}
            hue={150}
          />
          
          {/* Status overlay */}
          {isConnected && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                {isSpeaking ? (
                  <p className="text-white text-sm font-medium bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm">
                    Speaking...
                  </p>
                ) : voiceDetected ? (
                  <p className="text-white text-sm font-medium bg-black/30 px-3 py-1 rounded-full backdrop-blur-sm">
                    Listening...
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Status Text */}
        <div className="text-center mb-6">
          {isConnected ? (
            <>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {isSpeaking ? 'Assistant Speaking' : 'Listening to you'}
              </h2>
              <p className="text-gray-500">
                {isSpeaking ? 'Please wait for the response' : 'Speak now to ask your question'}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Voice Assistant</h2>
              <p className="text-gray-500">
                Get instant answers about UK taxes, HMRC rules, and deadlines
              </p>
            </>
          )}
        </div>

        {/* Error Message */}
        {microphoneError && (
          <Card className="bg-red-50 border-red-200 mb-6 max-w-sm">
            <CardContent className="p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-600 text-sm font-medium">Microphone Error</p>
                <p className="text-red-500 text-xs mt-1">{microphoneError}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Profile Context Badge */}
        {!isConnected && !profileLoading && profile && (
          <Card className="bg-[#00723f]/5 border-[#00723f]/20 mb-4 max-w-sm">
            <CardContent className="p-3 flex items-center gap-3">
              <Building2 className="w-5 h-5 text-[#00723f] flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[#00723f] text-xs font-medium">Personalized for</p>
                <p className="text-gray-800 text-sm truncate">{profile.business_name}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Debug Info - User ID & Agent ID */}
        {!isConnected && (userId || profile) && (
          <Card className="bg-blue-50 border-blue-200 mb-6 max-w-sm">
            <CardContent className="p-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-blue-600 text-xs font-medium">Agent ID:</p>
                  <p className="text-blue-800 text-xs font-mono">{agentId}</p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-blue-600 text-xs font-medium">Profile ID:</p>
                  <p className="text-blue-800 text-xs font-mono truncate max-w-[200px]" title={profile?.id || userId}>
                    {profile?.id || userId}
                  </p>
                </div>
                {profile?.id && userId && profile.id !== userId && (
                  <div className="flex items-center justify-between border-t border-blue-200 pt-1 mt-1">
                    <p className="text-blue-500 text-xs font-medium">Auth ID:</p>
                    <p className="text-blue-700 text-xs font-mono truncate max-w-[200px]" title={userId}>
                      {userId}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Action Button */}
        <Button
          onClick={isConnected ? endVoiceSession : startVoiceSession}
          disabled={isConnecting || profileLoading || !userId}
          size="lg"
          className={`rounded-full h-16 px-8 shadow-lg transition-all ${
            isConnected
              ? 'bg-red-500 hover:bg-red-600'
              : 'bg-[#1e6fb8] hover:bg-[#1a5fa0]'
          }`}
          data-testid="voice-action-button"
        >
          {isConnecting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Connecting...
            </>
          ) : profileLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading...
            </>
          ) : isConnected ? (
            <>
              <PhoneOff className="w-5 h-5 mr-2" />
              End Call
            </>
          ) : (
            <>
              <Phone className="w-5 h-5 mr-2" />
              Start Voice Call
            </>
          )}
        </Button>

        {/* Example Questions */}
        {!isConnected && !isConnecting && (
          <div className="mt-8 w-full max-w-sm">
            <p className="text-gray-400 text-xs uppercase tracking-wide mb-3 text-center">
              Try asking about
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                'Tax deadlines',
                'Expenses',
                'VAT rules',
                'Corporation tax',
              ].map((example) => (
                <Card
                  key={example}
                  className="bg-white border-gray-100 shadow-sm"
                >
                  <CardContent className="p-3 text-center">
                    <p className="text-gray-600 text-sm">{example}</p>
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
