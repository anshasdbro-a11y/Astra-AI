
import React from 'react';
import { Plus, MessageSquare, Trash2, PanelLeft, Search } from 'lucide-react';
import { ChatThread } from '../types';

interface SidebarProps {
  threads: ChatThread[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  toggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  threads, activeId, onSelect, onNew, onDelete, isOpen, toggle 
}) => {
  return (
    <>
      {/* Mobile Backdrop */}
      {!isOpen && (
         <button 
           onClick={toggle}
           className="fixed top-4 left-4 z-50 p-2 bg-black border border-neutral-800 rounded-md md:hidden"
         >
           <PanelLeft size={20} />
         </button>
      )}

      <aside className={`
        ${isOpen ? 'w-64' : 'w-0'} 
        flex-shrink-0 bg-neutral-950 border-r border-neutral-900 flex flex-col transition-all duration-300 overflow-hidden z-40
      `}>
        <div className="p-4 flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-xl font-bold tracking-tighter">ASTRA AI</h1>
            <button onClick={toggle} className="p-1 hover:bg-neutral-800 rounded">
              <PanelLeft size={18} />
            </button>
          </div>

          <button 
            onClick={onNew}
            className="flex items-center gap-2 w-full p-3 border border-neutral-800 rounded-lg hover:bg-neutral-900 transition-colors text-sm font-medium"
          >
            <Plus size={16} />
            New Chat
          </button>

          <div className="flex-1 overflow-y-auto space-y-1 mt-4">
            {threads.length === 0 && (
              <p className="text-xs text-neutral-500 text-center mt-10">No recent conversations</p>
            )}
            {threads.map(thread => (
              <div 
                key={thread.id}
                className={`
                  group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all
                  ${activeId === thread.id ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'}
                `}
                onClick={() => onSelect(thread.id)}
              >
                <MessageSquare size={14} className="flex-shrink-0" />
                <span className="text-sm truncate flex-1">{thread.title}</span>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDelete(thread.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-neutral-900">
            <div className="flex items-center gap-2 p-2 text-xs text-neutral-500">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              System Online
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
