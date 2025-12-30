import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useConversation } from '@elevenlabs/react';
import { supabase, api } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import RuixenPromptBox from '@/components/ui/ruixen-prompt-box';
import {
  PoundSterling,
  Volume2,
  Loader2,
  MessageSquare,
} from 'lucide-react';

const ChatTab = () => {
  const location = useLocation();
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [voiceFailed, setVoiceFailed] = useState(false);
  const [microphoneError, setMicrophoneError] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [userId, setUserId] = useState(null);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch current user and chat history on mount
  useEffect(() => {
    const fetchUserAndHistory = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
          
          // Fetch chat history
          const { data: history, error } = await supabase
            .from('chat_history')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true });

          if (error) {
            console.error('Error fetching chat history:', error);
          } else if (history && history.length > 0) {
            // Map database format to UI format
            const loadedMessages = history.map((msg) => ({
              role: msg.role, // 'user' or 'assistant'
              content: msg.content,
              timestamp: new Date(msg.created_at),
            }));
            setMessages(loadedMessages);
          }
        }
      } catch (error) {
        console.error('Error loading user/history:', error);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    fetchUserAndHistory();
  }, []);

  // Handle prefilled message from navigation state
  useEffect(() => {
    if (location.state?.prefillMessage) {
      setInputText(location.state.prefillMessage);
      // Clear the state so it doesn't persist on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // ElevenLabs Agent ID
  const agentId = process.env.REACT_APP_ELEVENLABS_AGENT_ID;

  // ElevenLabs Conversation Hook
  const conversation = useConversation({
    onConnect: () => {
      console.log('Voice connected');
    },
    onDisconnect: () => {
      console.log('Voice disconnected');
    },
    onMessage: (message) => {
      if (message.type === 'user_transcript' && message.message) {
        addMessage('user', message.message);
      } else if (message.type === 'agent_response' && message.message) {
        addMessage('assistant', message.message);
      }
    },
    onError: (error) => {
      console.error('Voice error:', error);
    },
  });

  const { status, isSpeaking } = conversation;
  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';

  const addMessage = (role, content) => {
    setMessages((prev) => [...prev, { role, content, timestamp: new Date() }]);
  };

  // Start voice session
  const startVoiceSession = useCallback(async () => {
    if (!agentId) {
      alert('Voice not configured');
      return;
    }

    setVoiceFailed(false);
    setMicrophoneError('');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setVoiceFailed(true);
        setMicrophoneError('Browser does not support audio');
        return;
      }

      await navigator.mediaDevices.getUserMedia({ audio: true });
      await conversation.startSession({ agentId });
    } catch (error) {
      console.error('Voice error:', error);
      setVoiceFailed(true);
      setMicrophoneError(error.message || 'Could not access microphone');
    }
  }, [agentId, conversation]);

  const endVoiceSession = useCallback(async () => {
    try {
      await conversation.endSession();
    } catch (error) {
      console.error('End session error:', error);
    }
  }, [conversation]);

  const toggleVoice = () => {
    if (isConnected) {
      endVoiceSession();
    } else {
      startVoiceSession();
    }
  };

  // Send text message
  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage = inputText.trim();
    
    setInputText('');
    addMessage('user', userMessage);
    setIsLoading(true);

    // Save user message to chat history
    if (userId) {
      api.saveChatMessage(userId, 'user', userMessage);
    }

    // Check if message contains expense (amount mentioned)
    const expenseMatch = userMessage.match(/[£$]\s*(\d+(?:\.\d{2})?)|(\d+(?:\.\d{2})?)\s*(?:pounds?|quid)/i);
    
    // Clear uploaded file reference after sending
    if (uploadedFile) {
      setUploadedFile(null);
    }

    try {
      // If expense detected, process it first
      if (expenseMatch && userId) {
        try {
          const expenseResult = await api.processExpense(userMessage, userId);
          console.log('💰 Expense logged:', expenseResult);
        } catch (expenseError) {
          console.error('Expense logging failed:', expenseError);
        }
      }

      // Call the Edge Function for AI response
      const response = await api.askAccountant(userMessage, userId || 'demo-profile-id');
      const assistantMessage = response.answer;
      
      addMessage('assistant', assistantMessage);

      // Save assistant message to chat history
      if (userId) {
        api.saveChatMessage(userId, 'assistant', assistantMessage);
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = 'Sorry, I encountered an error. Please try again.';
      addMessage('assistant', errorMessage);
      
      // Save error message to chat history
      if (userId) {
        api.saveChatMessage(userId, 'assistant', errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle file upload
  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('File uploaded in chat:', {
      name: file.name,
      type: file.type,
      size: `${(file.size / 1024).toFixed(2)} KB`,
    });

    setUploadedFile(file);
    setInputText(`I've uploaded a receipt (${file.name}). Please analyze it and help me log this expense.`);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full bg-white" data-testid="chat-tab">
      {/* Header - Teal Gradient */}
      <div className="bg-gradient-to-br from-[#00723f] via-[#005c32] to-[#004d2a] p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <PoundSterling className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">TaxWhisper</h1>
              <p className="text-sm text-white/80">Your UK Tax Advisor</p>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {isLoadingHistory ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-[#00723f] mb-2" />
            <p className="text-gray-500 text-sm">Loading chat history...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-100 to-teal-200 flex items-center justify-center mb-6 border border-[#00723f]/20">
              <MessageSquare className="w-10 h-10 text-[#00723f]" />
            </div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">How can I help?</h2>
            <p className="text-gray-500 mb-6">Ask me anything about UK taxes, HMRC rules, or deadlines.</p>
            
            {/* Quick Actions */}
            <div className="space-y-2 w-full max-w-xs">
              {[
                'What are my tax deadlines?',
                'How do I claim expenses?',
                'VAT registration rules?',
              ].map((q) => (
                <Button
                  key={q}
                  variant="outline"
                  className="w-full justify-start text-left border-gray-200 text-gray-700 hover:bg-[#00723f]/5 hover:border-[#00723f]/30 hover:text-[#005c32] rounded-xl bg-white"
                  onClick={() => setInputText(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-[#00723f] to-emerald-500 text-white rounded-br-md'
                      : 'bg-white text-gray-800 rounded-bl-md border border-gray-200'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
              </div>
            ))}
            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </>
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm border border-gray-200">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#00723f]" />
                <span className="text-gray-500 text-sm">Thinking...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Voice Status */}
      {isConnected && (
        <div className="px-4 py-2 bg-[#00723f]/5 border-t border-teal-100">
          <div className="flex items-center justify-center gap-2">
            <Volume2 className={`w-4 h-4 text-[#00723f] ${isSpeaking ? 'animate-bounce' : ''}`} />
            <span className="text-[#00723f] text-sm font-medium">Listening... Speak now</span>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Ruixen Style Input Area */}
      <div className="bg-white border-t border-gray-200 safe-area-bottom">
        <RuixenPromptBox
          value={inputText}
          onChange={setInputText}
          onSend={handleSendMessage}
          isLoading={isLoading}
          disabled={isConnected}
          placeholder="Ask about UK taxes, deadlines, expenses..."
          onVoiceToggle={toggleVoice}
          isVoiceConnected={isConnected}
          isVoiceConnecting={isConnecting}
          onFileUpload={handleFileUpload}
          uploadedFile={uploadedFile}
          onClearFile={() => setUploadedFile(null)}
          fileInputRef={fileInputRef}
        />
      </div>
    </div>
  );
};

export default ChatTab;
