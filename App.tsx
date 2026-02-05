
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { ChatThread, Message, ModelType } from './types';
import { streamChat, generateImage } from './services/geminiService';

const App: React.FC = () => {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [model, setModel] = useState<ModelType>('gemini-3-flash-preview');
  const [isSearchEnabled, setIsSearchEnabled] = useState(false);

  // Initialize from LocalStorage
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

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('astra_threads', JSON.stringify(threads));
  }, [threads]);

  const activeThread = threads.find(t => t.id === activeThreadId) || null;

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
    if (activeThreadId === id) {
      setActiveThreadId(null);
    }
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

    // Add user message immediately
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

    // Pre-allocate AI message
    setThreads(prev => prev.map(t => 
      t.id === currentThreadId ? { ...t, messages: [...t.messages, aiMsg] } : t
    ));

    try {
      // Check for image generation intent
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
                  last.content = "Here is the image you requested.";
                  last.parts = [{ image: imageUrl }];
                  return { ...t, messages: msgs };
                }
                return t;
              }));
              return;
          }
      }

      // Standard Chat Stream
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
          msgs[msgs.length - 1].content = "I encountered an error. Please check your connection or try again.";
          return { ...t, messages: msgs };
        }
        return t;
      }));
    }
  };

  return (
    <div className="flex h-screen bg-black text-white selection:bg-white selection:text-black">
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

export default App;
