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
      console.log('Receipt uploaded:', {
        name: file.name,
        type: file.type,
        size: `${(file.size / 1024).toFixed(2)} KB`,
        lastModified: new Date(file.lastModified).toISOString(),
      });

      const previewUrl = URL.createObjectURL(file);
      console.log('Preview URL:', previewUrl);
      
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
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleTellAI = () => {
    setIsOpen(false);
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
      bgColor: 'bg-[#106c46]',
      onClick: handleScanReceipt,
    },
    {
      id: 'voice',
      icon: Mic,
      label: 'Tell AI',
      description: 'Speak your expense details',
      bgColor: 'bg-[#106c46]',
      onClick: handleTellAI,
    },
    {
      id: 'type',
      icon: MessageSquare,
      label: 'Type Expense',
      description: 'Chat with your tax advisor',
      bgColor: 'bg-[#106c46]',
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

      {/* Full Screen Overlay */}
      <div 
        className={`fixed inset-0 z-50 transition-all duration-500 ease-out ${
          isOpen 
            ? 'opacity-100 pointer-events-auto' 
            : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop with blur */}
        <div 
          className={`absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity duration-500 ${
            isOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsOpen(false)}
        />

        {/* Content Container */}
        <div 
          className={`absolute inset-x-0 bottom-0 transition-all duration-500 ease-out ${
            isOpen 
              ? 'translate-y-0 opacity-100' 
              : 'translate-y-full opacity-0'
          }`}
        >
          {/* Main Card */}
          <div className="bg-white rounded-t-[2rem] p-6 pb-10 shadow-2xl">
            {/* Handle */}
            <div 
              className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-8 cursor-pointer hover:bg-gray-400 transition-colors"
              onClick={() => setIsOpen(false)}
            />
            
            {/* Header with animation */}
            <div 
              className={`flex items-center justify-between mb-8 transition-all duration-500 delay-100 ${
                isOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#106c46] flex items-center justify-center shadow-lg shadow-[#106c46]/30">
                  <Receipt className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-[#0f0f10]">Log Expense</h2>
                  <p className="text-sm text-gray-500">Choose how to add your expense</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full w-10 h-10"
              >
                <X className="w-6 h-6" />
              </Button>
            </div>

            {/* Action Cards with staggered animation */}
            <div className="space-y-4">
              {actions.map((action, index) => {
                const Icon = action.icon;
                const isScanning = action.id === 'scan' && isUploading;
                
                return (
                  <Card 
                    key={action.id}
                    className={`bg-gray-50 border-gray-200 cursor-pointer hover:border-[#106c46]/50 hover:bg-[#106c46]/5 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${
                      isOpen 
                        ? 'translate-y-0 opacity-100' 
                        : 'translate-y-8 opacity-0'
                    }`}
                    style={{ 
                      transitionDelay: isOpen ? `${150 + index * 75}ms` : '0ms',
                    }}
                    onClick={isScanning ? undefined : action.onClick}
                  >
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl ${action.bgColor} flex items-center justify-center flex-shrink-0 shadow-md`}>
                        {isScanning ? (
                          <Loader2 className="w-7 h-7 text-white animate-spin" />
                        ) : (
                          <Icon className="w-7 h-7 text-white" />
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-[#0f0f10] font-semibold text-lg">{action.label}</h3>
                        <p className="text-gray-500 text-sm">{action.description}</p>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                        <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Cancel Button */}
            <button
              onClick={() => setIsOpen(false)}
              className={`w-full mt-6 py-4 text-gray-500 font-medium hover:text-gray-700 transition-all duration-500 ${
                isOpen 
                  ? 'translate-y-0 opacity-100' 
                  : 'translate-y-4 opacity-0'
              }`}
              style={{ transitionDelay: isOpen ? '375ms' : '0ms' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SmartExpenseButton;
