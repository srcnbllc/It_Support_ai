import React, { useState, useEffect, useRef } from 'react';
import { Send, Sparkles, User, Bot, Loader2, Info, Paperclip, Eraser, History, ThumbsUp, ThumbsDown } from 'lucide-react';

export default function Chat() {
    const [messages, setMessages] = useState([
        { role: 'assistant', text: 'Merhaba! Ben Boğaziçi AI Asistanı. Size BT destek, zimmet sorgulama, dökümanlar veya kurumsal süreçler hakkında nasıl yardımcı olabilirim?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const messagesEndRef = useRef(null);
    const fileRef = useRef(null);
    const userId = 'LDAP-101'; // In production, this would come from auth

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // 1. Sayfa yüklendiğinde geçmişi getir (Persistence)
    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await fetch(`/api/chat/history/${userId}`);
                if (res.ok) {
                    const history = await res.json();
                    if (history.length > 0) {
                        setMessages(history);
                    }
                }
            } catch (e) { console.error("History fetch error:", e); }
        };
        fetchHistory();
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = async (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        
        if (!input.trim() || isLoading) return;

        const userMsg = input.trim();
        setInput('');
        
        // Optimistik güncelleme
        setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setIsLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    message: userMsg,
                    userId: userId
                })
            });

            if (!response.ok) throw new Error('Sunucu hatası');
            const data = await response.json();
            
            setMessages(prev => [...prev, { 
                role: 'assistant', 
                text: data.reply,
                category: data.category,
                confidence: data.confidence
            }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'assistant', text: 'Üzgünüm, şu an bağlantı kuramıyorum. Lütfen daha sonra tekrar deneyin.', isError: true }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileUpload = async (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        
        setIsUploading(true);
        const fileName = files[0].name;
        
        // Optimistik kullanıcı mesajı (Yükleniyor)
        setMessages(prev => [...prev, { role: 'user', text: `📎 Belge Yükleniyor: ${fileName}` }]);

        const formData = new FormData();
        for (let i=0; i<files.length; i++) {
           formData.append('docs', files[i]);
        }

        try {
            const res = await fetch('/admin/upload-docs', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (res.ok) {
                setMessages(prev => [...prev, { 
                    role: 'assistant', 
                    text: `✅ **${fileName}** başarıyla sisteme yüklendi.\nSürekli RAG Tarayıcısı belgeyi şu anda kendi zihnine okuyup indeksliyor. Birkaç saniye içinde bu belge hakkında sorular sorabilirsiniz.`,
                    category: 'Sistem - RAG Okuma'
                }]);
            } else {
                throw new Error(data.error || 'Yükleme başarısız');
            }
        } catch (err) {
            setMessages(prev => [...prev, { role: 'assistant', text: `⚠️ Belge yüklenemedi: ${err.message}`, isError: true }]);
        } finally {
            setIsUploading(false);
            if (fileRef.current) fileRef.current.value = null;
        }
    };

    const handleFeedback = async (msg, type) => {
        try {
            const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type,
                    query: messages.find((m, i) => messages.indexOf(msg) > 0 && messages[messages.indexOf(msg)-1].role === 'user')?.text || '',
                    response: msg.text,
                    timestamp: new Date().toISOString()
                })
            });
            if (res.ok) {
                // Update message state locally to show "Voted" or similar if needed
                alert(type === 'like' ? 'Geri bildiriminiz için teşekkürler! (Öğrenildi)' : 'Geri bildiriminiz kaydedildi. (İncelenecek)');
            }
        } catch (e) {
            console.error("Feedback error:", e);
        }
    };

    return (
        <div className="flex flex-col h-screen bg-[#0f172a]" onClick={(e) => e.stopPropagation()}>
            {/* Chat Header */}
            <header className="p-6 border-b border-white/10 flex justify-between items-center bg-[#1e293b]/50 backdrop-blur-xl">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/40">
                        <Sparkles className="text-white" size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white font-outfit tracking-tight">Akıllı Asistan</h2>
                        <div className="flex items-center gap-2">
                             <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></span>
                             <span className="text-xs text-slate-300 font-bold uppercase tracking-[0.2em]">Sistem Çevrimiçi</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => setMessages([{ role: 'assistant', text: 'Sohbet geçmişi temizlendi. Nasıl yardımcı olabilirim?' }])}
                        className="p-3 text-white hover:bg-red-500/20 rounded-xl transition-all border border-white/5"
                        title="Sohbeti Temizle"
                    >
                        <Eraser size={20} />
                    </button>
                    <div className="w-px h-8 bg-white/10"></div>
                    <div className="flex items-center gap-3 px-4 py-2 bg-blue-600/10 border border-blue-500/30 rounded-2xl">
                        <User size={18} className="text-blue-400" />
                        <span className="text-sm font-black text-white tracking-wide">Ahmet Yılmaz</span>
                    </div>
                </div>
            </header>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8 scroll-smooth">
                <div className="max-w-5xl mx-auto space-y-8">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade`}>
                            <div className={`flex gap-5 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${
                                    msg.role === 'user' ? 'bg-blue-600 shadow-blue-500/20' : 'bg-[#1e293b] border border-white/10'
                                }`}>
                                    {msg.role === 'user' ? <User size={20} className="text-white" /> : <Bot size={20} className="text-blue-400" />}
                                </div>
                                <div className={`p-5 rounded-3xl text-base font-medium leading-relaxed shadow-2xl ${
                                    msg.role === 'user' 
                                    ? 'bg-blue-600 text-white rounded-tr-none' 
                                    : 'bg-[#1e293b] border border-white/10 text-slate-100 rounded-tl-none'
                                } ${msg.isError ? 'border-red-500/50 bg-red-500/5 text-red-400' : ''}`}>
                                    <div className="whitespace-pre-wrap">
                                        {typeof msg.text === 'object' ? (
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-2 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] mb-2 font-outfit">
                                                    ✨ OTOMATİK SENTEZLENEN YANIT TASLAĞI
                                                </div>
                                                <div className="p-4 bg-black/30 rounded-2xl border border-white/5 font-mono text-[11px] text-slate-400 overflow-x-auto">
                                                    {JSON.stringify(msg.text, null, 2)}
                                                </div>
                                                {msg.text.solution && (
                                                    <div className="text-sm text-slate-200 mt-2 p-4 bg-blue-500/5 rounded-2xl border border-blue-500/10">
                                                        {msg.text.solution}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            msg.text || ""
                                        )}
                                    </div>
                                    
                                    {msg.role === 'assistant' && !msg.isError && (
                                        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/5">
                                            <button 
                                                onClick={() => handleFeedback(msg, 'like')}
                                                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-green-400 transition-colors"
                                            >
                                                <ThumbsUp size={14} /> Faydalı
                                            </button>
                                            <button 
                                                onClick={() => handleFeedback(msg, 'dislike')}
                                                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-red-400 transition-colors"
                                            >
                                                <ThumbsDown size={14} /> Eksik/Hatalı
                                            </button>
                                        </div>
                                    )}

                                    {msg.category && (
                                        <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Kategori: {msg.category}</span>
                                            {msg.confidence && (
                                                <div className="flex items-center gap-2">
                                                    <div className="w-12 h-1 bg-slate-800 rounded-full overflow-hidden">
                                                        <div className="h-full bg-blue-500" style={{width: `${msg.confidence * 100}%`}}></div>
                                                    </div>
                                                    <span className="text-[10px] font-black text-blue-400 uppercase">%{Math.round(msg.confidence * 100)} Güven</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="flex gap-5 max-w-[85%]">
                                <div className="w-10 h-10 rounded-xl bg-[#1e293b] border border-white/10 flex items-center justify-center shrink-0 shadow-lg">
                                    <Loader2 className="animate-spin text-blue-400" size={20} />
                                </div>
                                <div className="p-5 rounded-3xl bg-[#1e293b] border border-white/10 text-slate-400 rounded-tl-none flex items-center gap-3">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                                    <span className="text-sm font-bold ml-2">Asistan Yanıt Veriyor...</span>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Input Area */}
            <div className="p-8 bg-[#1e293b]/50 backdrop-blur-xl border-t border-white/10">
                <input 
                    type="file" 
                    ref={fileRef} 
                    onChange={handleFileUpload} 
                    className="hidden" 
                    accept=".pdf,.doc,.docx,.txt,.csv,.xlsx" 
                />
                
                <form 
                    onSubmit={handleSend} 
                    className="max-w-5xl mx-auto relative group"
                    autoComplete="off"
                >
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 flex gap-2">
                        <button 
                             type="button" 
                             onClick={() => fileRef.current?.click()} 
                             disabled={isUploading}
                             className={`p-2.5 transition-all rounded-xl ${isUploading ? 'text-slate-600' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                            {isUploading ? <Loader2 size={22} className="animate-spin" /> : <Paperclip size={22} />}
                        </button>
                    </div>
                    <input 
                        type="text" 
                        value={input}
                        onKeyDown={(e) => { 
                            if (e.key === 'Enter') { 
                                e.stopPropagation(); 
                            }
                        }}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Kurumsal destek için bir mesaj yazın..."
                        className="w-full bg-[#0f172a] border-2 border-white/10 text-white font-bold rounded-[24px] py-5 pl-16 pr-20 focus:outline-none focus:border-blue-500 shadow-2xl transition-all placeholder:text-slate-500 text-lg"
                    />
                    <button 
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className={`absolute right-4 top-1/2 -translate-y-1/2 p-3.5 rounded-2xl transition-all ${
                            input.trim() && !isLoading 
                            ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/40 hover:scale-105 active:scale-95' 
                            : 'bg-slate-800 text-slate-500'
                        }`}
                    >
                        {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                    </button>
                </form>
                <div className="flex justify-center items-center gap-8 mt-6">
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.4em]">Boğaziçi Yönetim · Enterprise AI Hub</p>
                    <div className="h-px w-12 bg-white/5"></div>
                    <div className="flex items-center gap-2 opacity-40">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                        <span className="text-[9px] text-white font-bold uppercase tracking-widest">Sürüm 2.4.0</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
