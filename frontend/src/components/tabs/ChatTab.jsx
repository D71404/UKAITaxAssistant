import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useConversation } from '@elevenlabs/react';
import { supabase, api } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  PoundSterling,
  Mic,
  Send,
  Volume2,
  PhoneOff,
  Loader2,
  MessageSquare,
  Paperclip,
} from 'lucide-react';

const ChatTab = () => {
  const location = useLocation();
  const fileInputRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [voiceFailed, setVoiceFailed] = useState(false);
  const [microphoneError, setMicrophoneError] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);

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
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMessage = inputText.trim();
    setInputText('');
    addMessage('user', userMessage);
    setIsLoading(true);

    // Clear uploaded file reference after sending
    if (uploadedFile) {
      setUploadedFile(null);
    }

    try {
      // Call the Edge Function
      const response = await api.askAccountant(userMessage, 'demo-profile-id');
      addMessage('assistant', response.answer);
    } catch (error) {
      console.error('Chat error:', error);
      addMessage('assistant', 'Sorry, I encountered an error. Please try again.');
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
      <div className="bg-gradient-to-br from-teal-400 via-teal-500 to-teal-600 p-6 pb-8 rounded-b-3xl shadow-lg">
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
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-100 to-teal-200 flex items-center justify-center mb-6">
              <MessageSquare className="w-10 h-10 text-teal-600" />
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
                  className="w-full justify-start text-left border-gray-200 text-gray-700 hover:bg-teal-50 hover:border-teal-300 rounded-xl"
                  onClick={() => setInputText(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-[#1e6fb8] text-white rounded-br-md'
                    : 'bg-white text-gray-800 rounded-bl-md border border-gray-100'
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
                <span className="text-gray-500 text-sm">Thinking...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Voice Status */}
      {isConnected && (
        <div className="px-4 py-2 bg-teal-50 border-t border-teal-100">
          <div className="flex items-center justify-center gap-2">
            <Volume2 className={`w-4 h-4 text-teal-600 ${isSpeaking ? 'animate-bounce' : ''}`} />
            <span className="text-teal-600 text-sm font-medium">Listening... Speak now</span>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-white border-t border-gray-100 p-4 safe-area-bottom">
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Uploaded file indicator */}
        {uploadedFile && (
          <div className="flex items-center gap-2 mb-2 px-2">
            <Paperclip className="w-4 h-4 text-teal-500" />
            <span className="text-teal-600 text-xs truncate">{uploadedFile.name}</span>
            <button 
              onClick={() => setUploadedFile(null)}
              className="text-gray-400 hover:text-gray-600 text-xs"
            >
              ✕
            </button>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          {/* Voice Button */}
          <Button
            type="button"
            onClick={toggleVoice}
            disabled={isConnecting}
            size="icon"
            className={`rounded-full h-12 w-12 flex-shrink-0 ${
              isConnected
                ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
            data-testid="voice-button"
          >
            {isConnecting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isConnected ? (
              <PhoneOff className="w-5 h-5 text-white" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </Button>

          {/* Paperclip Upload Button */}
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            size="icon"
            className="rounded-full h-12 w-12 flex-shrink-0 bg-gray-100 hover:bg-gray-200 text-gray-600"
            data-testid="upload-button"
          >
            <Paperclip className="w-5 h-5" />
          </Button>

          {/* Text Input */}
          <div className="flex-1 relative">
            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type a message..."
              className="bg-gray-100 border-gray-200 text-gray-800 rounded-full pr-12 py-6 focus:border-teal-300 focus:ring-teal-200"
              disabled={isLoading || isConnected}
              data-testid="chat-input"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!inputText.trim() || isLoading || isConnected}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-[#1e6fb8] hover:bg-[#1a5fa0]"
              data-testid="send-button"
            >
              <Send className="w-4 h-4 text-white" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatTab;
