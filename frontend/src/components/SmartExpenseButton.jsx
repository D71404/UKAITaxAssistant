import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Plus,
  X,
  Camera,
  Mic,
  MessageSquare,
  Receipt,
  Loader2,
} from 'lucide-react';

const SmartExpenseButton = ({ isInline = false }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleScanReceipt = () => {
    fileInputRef.current?.click();
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    
    try {
      // Log the file for now (backend integration next step)
      console.log('Receipt uploaded:', {
        name: file.name,
        type: file.type,
        size: `${(file.size / 1024).toFixed(2)} KB`,
        lastModified: new Date(file.lastModified).toISOString(),
      });

      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      console.log('Preview URL:', previewUrl);

      // TODO: Upload to Supabase receipts bucket
      // TODO: Trigger Gemini Vision analysis
      
      // Close modal and navigate to chat with context
      setIsOpen(false);
      navigate('/app', { 
        state: { 
          prefillMessage: `I just uploaded a receipt (${file.name}). Please analyze it and help me log this expense.`,
          uploadedFile: file.name 
        } 
      });
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleTellAI = () => {
    setIsOpen(false);
    // Navigate to voice tab and trigger auto-start
    navigate('/app/voice', { state: { autoStart: true } });
    if (onStartVoice) {
      onStartVoice();
    }
  };

  const handleTypeExpense = () => {
    setIsOpen(false);
    navigate('/app', { 
      state: { prefillMessage: 'I want to log an expense: ' } 
    });
  };

  const actions = [
    {
      id: 'scan',
      icon: Camera,
      label: 'Scan Receipt',
      description: 'Take a photo or upload an image',
      color: 'from-emerald-500 to-cyan-500',
      onClick: handleScanReceipt,
    },
    {
      id: 'voice',
      icon: Mic,
      label: 'Tell AI',
      description: 'Speak your expense details',
      color: 'from-red-500 to-pink-500',
      onClick: handleTellAI,
    },
    {
      id: 'type',
      icon: MessageSquare,
      label: 'Type Expense',
      description: 'Chat with your tax advisor',
      color: 'from-purple-500 to-indigo-500',
      onClick: handleTypeExpense,
    },
  ];

  return (
    <>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Bottom Sheet Modal */}
      <div 
        className={`fixed inset-x-0 bottom-0 z-50 transition-transform duration-300 ease-out ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="bg-slate-900 rounded-t-3xl border-t border-slate-700 p-6 pb-24 safe-area-bottom">
          {/* Handle */}
          <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-6" />
          
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
                <Receipt className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Log Expense</h2>
                <p className="text-xs text-slate-400">Choose how to add your expense</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Action Cards */}
          <div className="space-y-3">
            {actions.map((action) => {
              const Icon = action.icon;
              const isScanning = action.id === 'scan' && isUploading;
              
              return (
                <Card 
                  key={action.id}
                  className="bg-slate-800/50 border-slate-700 cursor-pointer hover:border-slate-600 transition-colors"
                  onClick={isScanning ? undefined : action.onClick}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center flex-shrink-0`}>
                      {isScanning ? (
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      ) : (
                        <Icon className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-medium">{action.label}</h3>
                      <p className="text-slate-400 text-sm">{action.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      {/* FAB Button - Integrated in center of nav bar */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className={`${isInline ? 'relative' : 'fixed bottom-20 left-1/2 -translate-x-1/2 z-30'} w-14 h-14 rounded-full shadow-lg transition-all duration-300 ${
          isOpen 
            ? 'bg-slate-700 hover:bg-slate-600 rotate-45' 
            : 'bg-gradient-to-br from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 shadow-emerald-500/30'
        } ${isInline ? '-mt-6' : ''}`}
        data-testid="smart-expense-fab"
      >
        <Plus className="w-7 h-7 text-white transition-transform duration-300" />
      </Button>
    </>
  );
};

export default SmartExpenseButton;
