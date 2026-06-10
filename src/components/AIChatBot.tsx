import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Sparkles, Send, X, Bot, ArrowRight, CornerDownLeft } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AIChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '¡Hola! Bienvenido a **Sinergix Premium**. ⚜️\n\nSoy tu sumiller tecnológico y asistente de ventas. ¿En qué puedo guiarte hoy? Puedo ayudarte a **comparar gadgets**, encontrar los **accesorios de su ecosistema** ideales o recomendarte productos según tu perfil de uso.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Handle message sending
  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: Message = { role: 'user', content: textToSend };
    const updatedMessages = [...messages, userMessage];
    
    setMessages(updatedMessages);
    setInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages })
      });

      if (!response.ok) {
        throw new Error('Error en la comunicación con el servidor');
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response || 'Disculpa, ocurrió un retraso en mis procesadores. Inténtalo de nuevo.'
      }]);
    } catch (error) {
      console.error('Chat AI request failed:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'No logré conectarme con la central inteligente de Sinergix. Revisa tu conexión o pídele al administrador que verifique el estado del servidor.'
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  // Quick reply prompt buttons
  const STARTER_PROMPTS = [
    { label: '🖥️ Monitor UltraWide', text: 'Recomiéndame el mejor monitor y sus accesorios compatibles.' },
    { label: '🎧 Auriculares ANC', text: '¿Qué complementos disponen para los Auriculares Active ANC?' },
    { label: '⌨️ Teclado Mecánico', text: 'Compara el Teclado Mecánico con otros complementos de mi escritorio.' },
    { label: '💼 Mochila e Hidratación', text: 'Sugiéreme un kit inteligente combinando mochila y botella inteligente.' }
  ];

  // Helper parser to render bold strings and itemized bullet points beautifully
  const renderFormattedText = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content: React.ReactNode = line;
      const trimmed = line.trim();

      // Bullet points detect
      const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
      if (isBullet) {
        const cleanText = trimmed.substring(2);
        content = (
          <li className="ml-4 list-disc text-[11.5px] leading-relaxed my-1 text-slate-700 font-sans">
            {parseBoldText(cleanText)}
          </li>
        );
      } else {
        content = (
          <p className="text-[11.5px] leading-relaxed my-1.5 text-slate-700 font-sans">
            {parseBoldText(line)}
          </p>
        );
      }

      return <React.Fragment key={idx}>{content}</React.Fragment>;
    });
  };

  const parseBoldText = (text: string): React.ReactNode[] => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-extrabold text-slate-900 border-b border-indigo-100/50">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <>
      {/* Absolute floating launcher bubble */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 35, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 35, scale: 0.92 }}
              transition={{ type: 'spring', damping: 20, stiffness: 260 }}
              className="mb-4 w-[360px] max-w-[calc(100vw-32px)] h-[500px] bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-150/80 shadow-2xl overflow-hidden flex flex-col"
              id="ai-assistant-panel"
            >
              {/* Header */}
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between shadow-md relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 opacity-60 z-0" />
                
                <div className="flex items-center gap-2.5 z-10">
                  <div className="h-9 w-9 bg-indigo-500/20 border border-indigo-400/30 rounded-xl flex items-center justify-center text-indigo-300">
                    <Sparkles className="h-4.5 w-4.5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs tracking-wide font-display flex items-center gap-1">
                      Sinergix AI <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1 hover:scale-105 transition-all py-0.5 rounded-sm font-mono border border-emerald-500/20">LIVE</span>
                    </h4>
                    <p className="text-[10px] text-slate-400">Guía y Soporte de Venta Técnica</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer z-10 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Chat Bubble List (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                {messages.map((msg, index) => {
                  const isAssistant = msg.role === 'assistant';
                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={index}
                      className={`flex gap-2.5 ${isAssistant ? 'justify-start' : 'justify-end'}`}
                    >
                      {isAssistant && (
                        <div className="h-7 w-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-650 shrink-0 shadow-3xs">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      
                      <div className={`max-w-[80%] rounded-2xl p-3.5 shadow-3xs ${
                        isAssistant
                        ? 'bg-white border border-slate-100 rounded-tl-sm text-slate-800'
                        : 'bg-indigo-600 text-white rounded-tr-sm text-slate-50'
                      }`}>
                        {isAssistant ? (
                          renderFormattedText(msg.content)
                        ) : (
                          <p className="text-[11.5px] leading-relaxed font-sans">{msg.content}</p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {/* Blinking typing indicator */}
                {isTyping && (
                  <div className="flex gap-2.5 justify-start">
                    <div className="h-7 w-7 rounded-lg bg-indigo-550 border border-indigo-100 flex items-center justify-center text-indigo-650 shrink-0 shadow-3xs">
                      <Sparkles className="h-4 w-4 animate-spin text-indigo-600" />
                    </div>
                    <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-sm p-3 shadow-3xs flex items-center gap-1.5 self-center">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-605 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-605 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-605 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}
                
                <div ref={chatEndRef} />
              </div>

              {/* Quick Starters Panel */}
              {messages.length === 1 && !isTyping && (
                <div className="px-4 py-3 border-t border-slate-105 bg-white space-y-1.5">
                  <p className="text-[9.5px] text-slate-400 font-extrabold uppercase tracking-wider font-mono">Preguntas Frecuentes de Compra</p>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_PROMPTS.map((prompt, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSend(prompt.text)}
                        className="text-left py-1.5 px-3 bg-slate-50/50 hover:bg-indigo-50 hover:text-indigo-750 border border-slate-150 hover:border-indigo-150 rounded-xl text-[10.5px] text-slate-700 transition-all font-medium flex items-center justify-between group cursor-pointer"
                      >
                        <span>{prompt.label}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400 group-hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input Area */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (input.trim() && !isTyping) handleSend(input);
                }}
                className="p-3 border-t border-slate-201 bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={isTyping}
                  placeholder="Escribe tu duda técnica aquí..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl outline-hidden font-sans transition-all disabled:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="h-8.5 w-8.5 bg-indigo-600 disabled:bg-slate-100 text-white disabled:text-slate-400 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-sm hover:bg-indigo-750 hover:scale-105 active:scale-95"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toggle bubble button */}
        <motion.button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          className="h-13 w-13 bg-slate-900 border border-slate-800 text-white rounded-full flex items-center justify-center shadow-xl hover:shadow-indigo-900/10 cursor-pointer relative"
          id="ai-chat-toggle-btn"
        >
          <Sparkles className="h-5.5 w-5.5 text-indigo-400 animate-pulse" />
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border border-white"></span>
          </span>
        </motion.button>
      </div>
    </>
  );
}
