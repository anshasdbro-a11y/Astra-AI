import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import { 
  Plus, 
  MessageSquare, 
  Trash2, 
  PanelLeft, 
  Send, 
  Globe, 
  Zap, 
  Cpu, 
  Image as ImageIcon, 
  ExternalLink, 
  ChevronDown, 
  Clock 
} from 'lucide-react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// --- TYPES & INTERFACES ---
type Role = 'user' | 'assistant' | 'system';

interface MessagePart {
  text?: string;
  image?: string;
  searchResult?: {
    uri: string;
    title: string;
  }[];
}

interface Message {
  id: string;
  role: Role;
  content: string;
  parts?: MessagePart[];
  timestamp: number;
}

interface ChatThread {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

type ModelType = 'gemini-3-flash-preview' | 'gemini-3-pro-preview';

// --- AI SERVICES ---
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

async function* streamChat(
  model: ModelType,
  messages: Message[],
  useSearch: boolean = false
) {
  const ai = getAI();
  const now = new Date();
  const dateString = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  const chat = ai.chats.create({
    model: model,
    config: {
      systemInstruction: `You are Astra AI, a cutting-edge artificial intelligence with real-time internet access. 
      CURRENT CONTEXT:
      - Date: ${dateString}
      - Time: ${timeString}
      - Objective: Provide up-to-the-minute information using Google Search grounding for any queries regarding current events, stock prices, weather, or news.
      - Personality: Sophisticated, minimalist, and expert-level. Tone should be direct, helpful, and professional.
      - Constraint: Never use other AI names. You are Astra. For complex reasoning, provide detailed "Thinking" blocks if requested or necessary.`,
      tools: useSearch ? [{ googleSearch: {} }] : undefined,
      thinkingConfig: model === 'gemini-3-pro-preview' ? { thinkingBudget: 4000 } : undefined,
    }
  });

  const lastMessage = messages[messages.length - 1].content;
  const response = await chat.sendMessageStream({ message: lastMessage });

  for await (const chunk of response) {
    const c = chunk as GenerateContentResponse;
    const text = c.text || "";
    const grounding = c.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    yield {
      text,
      grounding: grounding?.map(g => ({
        uri: g.web?.uri || "",
        title: g.web?.title || ""
      })).filter(g => g.uri) || []
    };
  }
}

async function generateImage(prompt: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1"
      }
    }
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}

// --- SUB-COMPONENTS ---

const Sidebar: React.FC<{
  threads: ChatThread[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  toggle: () => void;
}> = ({ threads, activeId, onSelect, onNew, onDelete, isOpen, toggle }) => {
  return (
    <>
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
        flex-shrink-0 bg-neutral-950 border-r border-neutral-900 flex flex-col transition-all duration-300 overflow-hidden z-40 h-full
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
                  ${activeId === thread.id ? 'bg-neutral-800 text-white shadow-lg' : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'}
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
              Astra Core Online
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

const ChatArea: React.FC<{
  activeThread: ChatThread | null;
  model: ModelType;
  setModel: (m: ModelType) => void;
  isSearchEnabled: boolean;
  setIsSearchEnabled: (s: boolean) => void;
  onSend: (text: string) => void;
}> = ({ activeThread, model, setModel, isSearchEnabled, setIsSearchEnabled, onSend }) => {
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
    <div className="flex-1 flex flex-col h-full max-w-4xl mx-auto w-full overflow-hidden">
      <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-neutral-900 bg-black/50 backdrop-blur-md sticky top-0 z-30">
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

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-8 space-y-10 scroll-smooth">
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
            </div>
          </div>
        ) : (
          activeThread.messages.map((msg) => (
            <div key={msg.id} className={`flex animate-message ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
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

      <div className="p-6 bg-gradient-to-t from-black via-black to-transparent flex-shrink-0">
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
            System v3.2 • Secure Real-Time Bridge
          </p>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP ---

const App: React.FC = () => {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [model, setModel] = useState<ModelType>('gemini-3-flash-preview');
  const [isSearchEnabled, setIsSearchEnabled] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('astra_threads');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setThreads(parsed);
        if (parsed.length > 0) setActiveThreadId(parsed[0].id);
      } catch (e) {
        console.error("Failed to load threads", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('astra_threads', JSON.stringify(threads));
  }, [threads]);

  const activeThread = useMemo(() => threads.find(t => t.id === activeThreadId) || null, [threads, activeThreadId]);

  const createNewThread = useCallback(() => {
    const newThread: ChatThread = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      updatedAt: Date.now(),
    };
    setThreads(prev => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
  }, []);

  const deleteThread = useCallback((id: string) => {
    setThreads(prev => prev.filter(t => t.id !== id));
    if (activeThreadId === id) setActiveThreadId(null);
  }, [activeThreadId]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    let currentThreadId = activeThreadId;
    if (!currentThreadId) {
        const newThread: ChatThread = {
          id: Date.now().toString(),
          title: text.slice(0, 30) + (text.length > 30 ? '...' : ''),
          messages: [],
          updatedAt: Date.now(),
        };
        setThreads(prev => [newThread, ...prev]);
        setActiveThreadId(newThread.id);
        currentThreadId = newThread.id;
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setThreads(prev => prev.map(t => {
      if (t.id === currentThreadId) {
        return {
          ...t,
          messages: [...t.messages, userMsg],
          updatedAt: Date.now(),
          title: t.messages.length === 0 ? text.slice(0, 30) : t.title
        };
      }
      return t;
    }));

    const aiMsgId = (Date.now() + 1).toString();
    const aiMsg: Message = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    setThreads(prev => prev.map(t => 
      t.id === currentThreadId ? { ...t, messages: [...t.messages, aiMsg] } : t
    ));

    try {
      const isImageRequest = /generate (an )?image|create (a )?picture|draw/i.test(text);
      let fullContent = "";
      let grounding: any[] = [];

      if (isImageRequest) {
          const imageUrl = await generateImage(text);
          if (imageUrl) {
              setThreads(prev => prev.map(t => {
                if (t.id === currentThreadId) {
                  const msgs = [...t.messages];
                  const last = msgs[msgs.length - 1];
                  last.content = "I have generated the visual for you.";
                  last.parts = [{ image: imageUrl }];
                  return { ...t, messages: msgs };
                }
                return t;
              }));
              return;
          }
      }

      const stream = streamChat(model, [...(activeThread?.messages || []), userMsg], isSearchEnabled);
      for await (const chunk of stream) {
        fullContent += chunk.text;
        grounding = [...grounding, ...chunk.grounding];
        
        setThreads(prev => prev.map(t => {
          if (t.id === currentThreadId) {
            const msgs = [...t.messages];
            const last = msgs[msgs.length - 1];
            last.content = fullContent;
            if (grounding.length > 0) {
              last.parts = [{ searchResult: Array.from(new Set(grounding.map(g => JSON.stringify(g)))).map(s => JSON.parse(s)) }];
            }
            return { ...t, messages: msgs };
          }
          return t;
        }));
      }
    } catch (error) {
      console.error("Stream error:", error);
      setThreads(prev => prev.map(t => {
        if (t.id === currentThreadId) {
          const msgs = [...t.messages];
          msgs[msgs.length - 1].content = "I've encountered a connection interruption. Please try again.";
          return { ...t, messages: msgs };
        }
        return t;
      }));
    }
  };

  return (
    <div className="flex h-screen bg-black text-white selection:bg-white selection:text-black font-['Inter']">
      <Sidebar 
        threads={threads} 
        activeId={activeThreadId} 
        onSelect={setActiveThreadId} 
        onNew={createNewThread} 
        onDelete={deleteThread}
        isOpen={isSidebarOpen}
        toggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />
      
      <main className="flex-1 flex flex-col relative h-full overflow-hidden">
        <ChatArea 
          activeThread={activeThread} 
          model={model} 
          setModel={setModel}
          isSearchEnabled={isSearchEnabled}
          setIsSearchEnabled={setIsSearchEnabled}
          onSend={handleSendMessage}
        />
      </main>
    </div>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}