import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import ChatTab from '@/components/tabs/ChatTab';
import DeadlinesTab from '@/components/tabs/DeadlinesTab';
import VoiceTab from '@/components/tabs/VoiceTab';
import ProfileTab from '@/components/tabs/ProfileTab';
import SmartExpenseButton from '@/components/SmartExpenseButton';
import { Dock, DockIcon } from '@/components/ui/dock';
import { MessageSquare, Calendar, Mic, User, Plus } from 'lucide-react';

const MainApp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [fabOpen, setFabOpen] = useState(false);
  
  const pathToTab = {
    '/app': 'chat',
    '/app/deadlines': 'deadlines',
    '/app/voice': 'voice',
    '/app/profile': 'profile',
  };

  const currentTab = pathToTab[location.pathname] || 'chat';

  const dockItems = [
    { id: 'chat', icon: MessageSquare, name: 'Chat', path: '/app' },
    { id: 'deadlines', icon: Calendar, name: 'Deadlines', path: '/app/deadlines' },
    { id: 'add', icon: Plus, name: 'Add Expense', isAction: true },
    { id: 'voice', icon: Mic, name: 'Voice', path: '/app/voice' },
    { id: 'profile', icon: User, name: 'Profile', path: '/app/profile' },
  ];

  const handleDockClick = (item) => {
    if (item.isAction) {
      setFabOpen(true);
    } else if (item.path) {
      navigate(item.path);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" data-testid="main-app">
      {/* Main Content */}
      <div className="flex-1 overflow-hidden pb-24">
        <Routes>
          <Route path="/" element={<ChatTab />} />
          <Route path="/deadlines" element={<DeadlinesTab />} />
          <Route path="/voice" element={<VoiceTab />} />
          <Route path="/profile" element={<ProfileTab />} />
        </Routes>
      </div>

      {/* Smart Expense Modal */}
      <SmartExpenseButton isOpen={fabOpen} setIsOpen={setFabOpen} />

      {/* macOS-style Dock - Hidden when expense modal is open */}
      <div className={`transition-all duration-500 ${fabOpen ? 'opacity-0 translate-y-10 pointer-events-none' : 'opacity-100 translate-y-0'}`}>
        <Dock iconSize={48}>
          {dockItems.map((item) => {
            const IconComponent = item.icon;
            
            // Special styling for the center Add button
            if (item.isAction) {
              return (
                <li
                  key={item.id}
                  onClick={() => handleDockClick(item)}
                  className="group/li flex cursor-pointer items-center justify-center mx-2"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#106c46] flex items-center justify-center shadow-lg shadow-[#106c46]/30 hover:shadow-xl hover:shadow-[#106c46]/40 hover:scale-110 transition-all duration-300 group-hover/li:-translate-y-2">
                    <Plus className="w-7 h-7 text-white" />
                  </div>
                  <span className="absolute top-[-40px] left-1/2 -translate-x-1/2 rounded-md border border-gray-200 bg-white p-1 px-2 text-xs whitespace-nowrap text-[#0f0f10] opacity-0 transition-opacity duration-200 group-hover/li:opacity-100 shadow-sm pointer-events-none z-50">
                    {item.name}
                  </span>
                </li>
              );
            }
            
            return (
              <DockIcon
                key={item.id}
                name={item.name}
                onClick={() => handleDockClick(item)}
                isActive={currentTab === item.id}
              >
                <IconComponent className="w-5 h-5" />
              </DockIcon>
            );
          })}
        </Dock>
      </div>
    </div>
  );
};

export default MainApp;
