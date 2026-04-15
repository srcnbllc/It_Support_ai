import React, { useState, useEffect } from 'react';
import { Ticket, CheckCircle, Clock, AlertTriangle, User, RefreshCw } from 'lucide-react';

const API = '/admin';

function statusBadge(status) {
  if (!status || status === 'Open') return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
  if (status === 'Resolved') return 'bg-green-500/10 text-green-400 border border-green-500/20';
  return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
}

function statusIcon(status) {
  if (!status || status === 'Open') return <Clock size={12}/>;
  if (status === 'Resolved') return <CheckCircle size={12}/>;
  return <AlertTriangle size={12}/>;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/tickets`);
      if (res.ok) setTickets(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, []);

  const handleResolve = async (id) => {
    try {
      const res = await fetch(`${API}/tickets/${id}/resolve`, { method: 'POST' });
      if (res.ok) fetchTickets();
    } catch(e) { console.error(e); }
  };

  const filtered = filter === 'all' ? tickets : tickets.filter(t => (filter === 'open' ? !t.status || t.status === 'Open' : t.status === 'Resolved'));
  const openCount = tickets.filter(t => !t.status || t.status === 'Open').length;
  const resolvedCount = tickets.filter(t => t.status === 'Resolved').length;

  return (
    <div className="p-8 space-y-6 animate-fade">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-outfit">Destek Biletleri</h1>
          <p className="text-slate-400 text-sm mt-1">Yapay Zeka tarafından oluşturulan ve yönetilen BT talepleri</p>
        </div>
        <button onClick={fetchTickets} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''}/>
          <span>Yenile</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-4 rounded-2xl border border-white/5 flex items-center space-x-3">
          <div className="bg-blue-500/10 text-blue-400 p-3 rounded-xl"><Ticket size={20}/></div>
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-500 font-bold">Toplam</p>
            <p className="text-2xl font-bold text-white">{tickets.length}</p>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-white/5 flex items-center space-x-3">
          <div className="bg-yellow-500/10 text-yellow-400 p-3 rounded-xl"><Clock size={20}/></div>
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-500 font-bold">Açık</p>
            <p className="text-2xl font-bold text-white">{openCount}</p>
          </div>
        </div>
        <div className="glass-panel p-4 rounded-2xl border border-white/5 flex items-center space-x-3">
          <div className="bg-green-500/10 text-green-400 p-3 rounded-xl"><CheckCircle size={20}/></div>
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-500 font-bold">Çözüldü</p>
            <p className="text-2xl font-bold text-white">{resolvedCount}</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2">
        {[['all', 'Tümü'], ['open', 'Açık'], ['resolved', 'Çözüldü']].map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${filter === key ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Ticket List */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-widest font-bold">
            <tr>
              <th className="px-6 py-4">Bilet ID</th>
              <th className="px-6 py-4">Kullanıcı</th>
              <th className="px-6 py-4">Konu</th>
              <th className="px-6 py-4">Tarih</th>
              <th className="px-6 py-4">Durum</th>
              <th className="px-6 py-4 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">Yükleniyor...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">Bu filtre için bilet bulunamadı.</td></tr>
            ) : filtered.map((ticket, i) => (
              <tr key={i} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-mono text-xs text-slate-400">#{ticket.id || i}</td>
                <td className="px-6 py-4 text-sm flex items-center space-x-2 text-slate-300">
                  <User size={13} className="text-slate-500"/>
                  <span>{ticket.userId || '—'}</span>
                </td>
                <td className="px-6 py-4 text-sm text-white max-w-xs truncate">{ticket.summary || ticket.message || '—'}</td>
                <td className="px-6 py-4 text-xs text-slate-400">{formatDate(ticket.createdAt || ticket.timestamp)}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-md text-[10px] font-bold uppercase ${statusBadge(ticket.status)}`}>
                    {statusIcon(ticket.status)}<span>{ticket.status || 'Open'}</span>
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  {(!ticket.status || ticket.status === 'Open') && (
                    <button onClick={() => handleResolve(ticket.id || i)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 font-bold transition-all border border-green-500/20">
                      Çözüldü
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
