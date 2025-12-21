import React, { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { MessageSquare, Calendar, User, Mic, Plus } from "lucide-react";

function DockItem({ mouseX, icon: Icon, label, onClick, isActive }) {
  const ref = useRef(null);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const widthSync = useTransform(distance, [-150, 0, 150], [40, 80, 40]);
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 150, damping: 12 });

  return (
    <motion.div
      ref={ref}
      style={{ width }}
      className="aspect-square w-10 rounded-full bg-gray-800/80 border border-gray-700 flex items-center justify-center cursor-pointer hover:bg-gray-700 transition-colors relative group"
      onClick={onClick}
    >
      <Icon className={`w-5 h-5 ${isActive ? "text-teal-400" : "text-gray-400"}`} />
      <span className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-900 text-xs text-white rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
        {label}
      </span>
      {isActive && (
        <div className="absolute -bottom-2 w-1 h-1 bg-teal-400 rounded-full" />
      )}
    </motion.div>
  );
}

export function Dock({ activeTab, onTabChange, onOpenExpense }) {
  const mouseX = useMotionValue(Infinity);

  return (
    <div 
      className="fixed bottom-4 left-1/2 -translate-x-1/2 px-4 pb-3 pt-2 rounded-2xl bg-gray-900/40 backdrop-blur-md border border-gray-800/50 flex items-end gap-3 z-50"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
    >
      <DockItem mouseX={mouseX} icon={MessageSquare} label="Chat" isActive={activeTab === 'chat'} onClick={() => onTabChange('chat')} />
      <DockItem mouseX={mouseX} icon={Calendar} label="Deadlines" isActive={activeTab === 'deadlines'} onClick={() => onTabChange('deadlines')} />
      
      <div className="mx-2 mb-1">
        <button onClick={onOpenExpense} className="w-14 h-14 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center shadow-lg hover:scale-105 transition-transform group">
          <Plus className="w-8 h-8 text-white group-hover:rotate-90 transition-transform duration-300" />
        </button>
      </div>

      <DockItem mouseX={mouseX} icon={Mic} label="Voice" isActive={activeTab === 'voice'} onClick={() => onTabChange('voice')} />
      <DockItem mouseX={mouseX} icon={User} label="Profile" isActive={activeTab === 'profile'} onClick={() => onTabChange('profile')} />
    </div>
  );
}
export default Dock;
