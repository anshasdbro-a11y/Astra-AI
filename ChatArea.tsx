
import React, { useState, useRef, useEffect } from 'react';
import { Send, Globe, Zap, Cpu, Image as ImageIcon, ExternalLink, ChevronDown, Clock } from 'lucide-react';
import { ChatThread, ModelType } from '../types';

interface ChatAreaProps {
  activeThread: ChatThread | null;
  model: ModelType;
  setModel: (m: ModelType) => void;
  isSearchEnabled: boolean;
  setIsSearchEnabled: (s: boolean) => void;
  onSend: (text: string) => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ 
  activeThread, model, setModel, isSearchEnabled, setIsSearchEnabled, onSend 
}) => {
  const [input, setInput] = useState('');
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeThread?.messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSend(input);
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const timeStr = currentTime.toLocaleTimeString('en-US', { hour12: false });
  const dateStr = currentTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div className="flex-1 flex flex-col h-full max-w-4xl mx-auto w-full">
      {/* Header */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-neutral-900 bg-black/50 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-6">
          <div className="relative">
            <button 
              onClick={() => setShowModelMenu(!showModelMenu)}
              className="flex items-center gap-2 text-sm font-semibold hover:text-neutral-300 transition-colors"
            >
              {model === 'gemini-3-flash-preview' ? 'Astra Flash' : 'Astra Pro'}
              <ChevronDown size={14} />
            </button>
            {showModelMenu && (
              <div className="absolute top-10 left-0 w-48 bg-neutral-950 border border-neutral-800 rounded-xl shadow-2xl z-50 p-1">
                <button 
                  onClick={() => { setModel('gemini-3-flash-preview'); setShowModelMenu(false); }}
                  className="w-full text-left p-3 hover:bg-neutral-900 rounded-lg flex items-center gap-3 transition-colors"
                >
                  <Zap size={16} />
                  <div className="text-sm">
                    <div className="font-medium">Astra Flash</div>
                    <div className="text-xs text-neutral-500">Fast & Efficient</div>
                  </div>
                </button>
                <button 
                  onClick={() => { setModel('gemini-3-pro-preview'); setShowModelMenu(false); }}
                  className="w-full text-left p-3 hover:bg-neutral-900 rounded-lg flex items-center gap-3 transition-colors"
                >
                  <Cpu size={16} />
                  <div className="text-sm">
                    <div className="font-medium">Astra Pro</div>
                    <div className="text-xs text-neutral-500">Deep Reasoning</div>
                  </div>
                </button>
              </div>
            )}
          </div>
          
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-neutral-900/50 border border-neutral-800 rounded-md">
            <Clock size={12} className="text-neutral-500" />
            <span className="text-[10px] font-mono text-neutral-400 tabular-nums">
              {dateStr} {timeStr}
            </span>
          </div>
        </div>

        <button 
          onClick={() => setIsSearchEnabled(!isSearchEnabled)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${isSearchEnabled ? 'bg-white text-black' : 'border border-neutral-800 text-neutral-400 hover:border-neutral-600'}`}
        >
          <Globe size={14} />
          {isSearchEnabled ? 'Search Active' : 'Enable Search'}
        </button>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-8 space-y-10">
        {(!activeThread || activeThread.messages.length === 0) ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-2 shadow-[0_0_30px_rgba(255,255,255,0.2)]">
                <Zap className="text-black" size={32} />
            </div>
            <div>
                <h2 className="text-3xl font-bold tracking-tight mb-2">Astra Intelligence</h2>
                <p className="text-neutral-500 max-w-sm mx-auto">Updated in real-time. Connected to the global web. Conscious of the present.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg mt-8">
               <button onClick={() => { setIsSearchEnabled(true); onSend("What is the latest news right now?"); }} className="p-4 border border-neutral-800 rounded-2xl hover:border-neutral-600 text-left transition-all group">
                  <div className="font-semibold text-sm mb-1 group-hover:text-white transition-colors">Global News</div>
                  <div className="text-xs text-neutral-500">Real-time headlines from the web</div>
               </button>
               <button onClick={() => { setIsSearchEnabled(true); onSend("Check the current stock prices for top tech companies"); }} className="p-4 border border-neutral-800 rounded-2xl hover:border-neutral-600 text-left transition-all group">
                  <div className="font-semibold text-sm mb-1 group-hover:text-white transition-colors">Live Markets</div>
                  <div className="text-xs text-neutral-500">Updated financial data & analysis</div>
               </button>
               <button onClick={() => onSend("Summarize the most important tech events of today")} className="p-4 border border-neutral-800 rounded-2xl hover:border-neutral-600 text-left transition-all group">
                  <div className="font-semibold text-sm mb-1 group-hover:text-white transition-colors">Tech Pulse</div>
                  <div className="text-xs text-neutral-500">Daily technology breakthroughs</div>
               </button>
               <button onClick={() => onSend("Generate a high-tech minimalist poster for a new AI startup")} className="p-4 border border-neutral-800 rounded-2xl hover:border-neutral-600 text-left transition-all group">
                  <div className="font-semibold text-sm mb-1 group-hover:text-white transition-colors">Creative Gen</div>
                  <div className="text-xs text-neutral-500">Instant image & design generation</div>
               </button>
            </div>
          </div>
        ) : (
          activeThread.messages.map((msg, i) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start animate-in fade-in slide-in-from-bottom-2 duration-300'}`}>
              <div className={`max-w-[85%] ${msg.role === 'user' ? 'bg-neutral-900/80 p-4 rounded-2xl border border-neutral-800' : ''}`}>
                <div className="text-sm font-semibold mb-2 flex items-center gap-2">
                  {msg.role === 'assistant' && <div className="w-6 h-6 bg-white rounded flex items-center justify-center text-black font-bold text-[10px]">A</div>}
                  {msg.role === 'user' ? 'You' : 'Astra AI'}
                  <span className="text-[10px] text-neutral-600 font-normal ml-auto">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="text-neutral-200 leading-relaxed whitespace-pre-wrap selection:bg-neutral-700">
                  {msg.content}
                </div>
                {msg.parts?.map((part, idx) => (
                  <div key={idx} className="mt-4 space-y-4">
                    {part.image && (
                      <div className="rounded-2xl overflow-hidden border border-neutral-800 group relative shadow-2xl">
                        <img src={part.image} alt="Generated" className="w-full h-auto max-h-[512px] object-cover" />
                        <a 
                          href={part.image} 
                          download="astra-generation.png"
                          className="absolute top-2 right-2 p-2 bg-black/50 backdrop-blur opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"
                        >
                           <ExternalLink size={16} />
                        </a>
                      </div>
                    )}
                    {part.searchResult && part.searchResult.length > 0 && (
                      <div className="space-y-2 mt-4">
                        <div className="text-[10px] uppercase tracking-widest text-neutral-500 font-bold mb-1 flex items-center gap-2">
                           <div className="w-1 h-1 bg-neutral-500 rounded-full"></div>
                           Verified Sources
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {part.searchResult.map((res, ridx) => (
                            <a 
                              key={ridx} 
                              href={res.uri} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-xs px-3 py-1.5 bg-neutral-900/50 border border-neutral-800 rounded-full hover:border-neutral-500 hover:bg-neutral-800 transition-all flex items-center gap-2"
                            >
                              <Globe size={12} className="text-neutral-500" />
                              <span className="truncate max-w-[150px]">{res.title}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 bg-gradient-to-t from-black via-black to-transparent">
        <form onSubmit={handleSubmit} className="relative group max-w-3xl mx-auto">
          <div className="absolute left-4 bottom-4 flex items-center gap-2">
             <button type="button" className="p-2 text-neutral-500 hover:text-neutral-300 transition-colors">
                <ImageIcon size={20} />
             </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search the web, generate images, or think deep..."
            rows={1}
            className="w-full bg-neutral-900/50 border border-neutral-800 rounded-3xl py-4 pl-14 pr-16 focus:outline-none focus:border-neutral-600 focus:bg-neutral-900 transition-all resize-none min-h-[56px] max-h-48 overflow-y-auto shadow-2xl"
            style={{ height: 'auto' }}
          />
          <button 
            type="submit"
            disabled={!input.trim()}
            className="absolute right-3 bottom-3 p-2 bg-white text-black rounded-full disabled:opacity-30 disabled:hover:scale-100 hover:scale-105 active:scale-95 transition-all shadow-lg"
          >
            <Send size={20} />
          </button>
        </form>
        <div className="flex justify-center items-center gap-4 mt-4">
          <p className="text-[10px] text-neutral-600 uppercase tracking-[0.2em] font-medium">
            System v3.0 • Continuous Real-Time Updates
          </p>
        </div>
      </div>
    </div>
  );
};
