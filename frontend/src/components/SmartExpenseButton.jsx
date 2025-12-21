import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  X,
  Camera,
  Mic,
  MessageSquare,
  Receipt,
  Loader2,
} from 'lucide-react';

const SmartExpenseButton = ({ isOpen = false, setIsOpen }) => {
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = React.useState(false);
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
    // Navigate to voice tab
    navigate('/app/voice', { state: { autoStart: true } });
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
      bgColor: 'bg-[#066c3a]',
      onClick: handleScanReceipt,
    },
    {
      id: 'voice',
      icon: Mic,
      label: 'Tell AI',
      description: 'Speak your expense details',
      bgColor: 'bg-[#1e6fb8]',
      onClick: handleTellAI,
    },
    {
      id: 'type',
      icon: MessageSquare,
      label: 'Type Expense',
      description: 'Chat with your tax advisor',
      bgColor: 'bg-[#1e6fb8]',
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
        <div className="bg-white rounded-t-3xl border-t border-gray-200 p-6 pb-24 safe-area-bottom shadow-2xl">
          {/* Handle */}
          <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mb-6" />
          
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500 flex items-center justify-center">
                <Receipt className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Log Expense</h2>
                <p className="text-xs text-gray-500">Choose how to add your expense</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-gray-600"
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
                  className="bg-gray-50 border-gray-200 cursor-pointer hover:border-teal-300 hover:bg-teal-50 transition-colors"
                  onClick={isScanning ? undefined : action.onClick}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl ${action.bgColor} flex items-center justify-center flex-shrink-0`}>
                      {isScanning ? (
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      ) : (
                        <Icon className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-gray-900 font-medium">{action.label}</h3>
                      <p className="text-gray-500 text-sm">{action.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

export default SmartExpenseButton;
