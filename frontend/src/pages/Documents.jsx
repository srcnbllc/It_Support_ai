import React, { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, FileText, RefreshCw, CheckCircle, Loader, AlertCircle, HardDrive, FolderOpen, X, Download, Edit2, Save } from 'lucide-react';

const API = '/admin';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [ragStatus, setRagStatus] = useState({ isProcessing: false, message: 'Hazır', processedFiles: 0, totalFiles: 0, currentFile: null });
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [showSystemModal, setShowSystemModal] = useState(false);
  const [systemFiles, setSystemFiles] = useState([]);
  const [loadingSystemFiles, setLoadingSystemFiles] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editFile, setEditFile] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const fileInputRef = useRef(null);
  const pollRef = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchDocuments = async () => {
    try {
      const res = await fetch(`${API}/documents`);
      if (res.ok) setDocuments(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchSystemFiles = async () => {
    setLoadingSystemFiles(true);
    try {
      const res = await fetch(`${API}/system/downloads`);
      if (res.ok) setSystemFiles(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoadingSystemFiles(false); }
  };

  const fetchRagStatus = async () => {
    try {
      const res = await fetch(`${API}/rag-status`);
      if (res.ok) {
        const data = await res.json();
        setRagStatus(data);
        if (!data.isProcessing && pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
          fetchDocuments(); // refresh list after processing
        }
      }
    } catch (e) { /* silent */ }
  };

  const startPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(fetchRagStatus, 2000);
  };

  useEffect(() => {
    fetchDocuments();
    fetchRagStatus();
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const handleUpload = async (files) => {
    if (!files || files.length === 0) return;
    const allowed = Array.from(files).filter(f => f.name.match(/\.(pdf|docx|txt|xlsx|xls|csv)$/i));
    if (allowed.length === 0) return showToast('Desteklenen formatlar: PDF, DOCX, TXT, XLSX, XLS, CSV', 'error');

    setUploading(true);
    const formData = new FormData();
    allowed.forEach(f => formData.append('docs', f));

    try {
      const res = await fetch(`${API}/upload-docs`, { method: 'POST', body: formData });
      const data = await res.json();
      if (res.status === 202 || res.ok) {
        showToast(`${allowed.length} dosya alındı. Yapay Zeka arka planda indeksleniyor...`);
        fetchDocuments();
        startPolling();
      } else {
        showToast(data.error || 'Yükleme başarısız.', 'error');
      }
    } catch (e) {
      showToast('Sunucu bağlantı hatası.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleImport = async (fileName) => {
    try {
      const res = await fetch(`${API}/system/import-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        fetchDocuments();
        startPolling();
        setSystemFiles(prev => prev.filter(f => f.name !== fileName));
      } else {
        showToast(data.error || 'Hata oluştu.', 'error');
      }
    } catch (e) { showToast('Bağlantı hatası.', 'error'); }
  };

  const handleDelete = async (name) => {
    if (!window.confirm(`"${name}" silinsin mi?`)) return;
    try {
      const res = await fetch(`${API}/documents/${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (res.ok) { showToast('Dosya silindi.'); fetchDocuments(); }
      else showToast('Silme işlemi başarısız.', 'error');
    } catch (e) { showToast('Hata oluştu.', 'error'); }
  };

  const handleEdit = async (name) => {
    try {
      const res = await fetch(`${API}/document/content/${encodeURIComponent(name)}`);
      const data = await res.json();
      if (res.ok) {
        setEditContent(data.content);
        setEditFile(name);
        setEditModal(true);
      } else {
        showToast(data.error || 'Dosya okunamadı.', 'error');
      }
    } catch (e) { showToast('Bağlantı hatası.', 'error'); }
  };

  const handleSaveEdit = async () => {
    setSavingEdit(true);
    try {
      const res = await fetch(`${API}/document/content/${encodeURIComponent(editFile)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message);
        setEditModal(false);
        fetchDocuments();
      } else {
        showToast(data.error || 'Kaydedilemedi.', 'error');
      }
    } catch (e) { showToast('Bağlantı hatası.', 'error'); }
    finally { setSavingEdit(false); }
  };

  const openSystemImport = () => {
    fetchSystemFiles();
    setShowSystemModal(true);
  };

  const progress = ragStatus.totalFiles > 0 ? Math.round((ragStatus.processedFiles / ragStatus.totalFiles) * 100) : 0;

  return (
    <div className="p-8 space-y-6 animate-fade">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-bold shadow-2xl border flex items-center space-x-2 transition-all
          ${toast.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-green-500/10 border-green-500/30 text-green-300'}`}>
          {toast.type === 'error' ? <AlertCircle size={16}/> : <CheckCircle size={16}/>}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* System Import Modal */}
      {showSystemModal && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-3xl rounded-2xl border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <FolderOpen size={20} className="text-blue-400" />
                <h2 className="text-xl font-bold font-outfit text-white">İndirilenler Klasörü</h2>
              </div>
              <button onClick={() => setShowSystemModal(false)} className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10"><X size={18}/></button>
            </div>
            
            <p className="text-xs text-slate-500 bg-slate-800/50 p-2 rounded-lg border border-white/5">
              İpucu: Sadece desteklenen formatlar (.pdf, .docx, .xlsx, .csv, .txt) içe aktarılabilir.
            </p>

            <div className="bg-slate-900/50 rounded-xl overflow-hidden border border-white/5 max-h-96 overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800 text-slate-400 text-[10px] uppercase font-bold sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Dosya Adı</th>
                    <th className="px-4 py-3">Boyut</th>
                    <th className="px-4 py-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {loadingSystemFiles ? (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-500">Klasör taranıyor...</td></tr>
                  ) : systemFiles.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-500">Klasörde dosya bulunamadı.</td></tr>
                  ) : systemFiles.map((file, i) => (
                    <tr key={i} className={`hover:bg-white/5 transition-colors ${!file.isSupported ? 'opacity-40' : ''}`}>
                      <td className="px-4 py-3 flex items-center space-x-2 truncate max-w-[280px]">
                        <FileText size={14} className={file.isSupported ? 'text-blue-400' : 'text-slate-500'} shrink-0 />
                        <span className={file.isSupported ? 'text-slate-200' : 'text-slate-500'}>{file.name}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono">{formatBytes(file.size)}</td>
                      <td className="px-4 py-3 text-right">
                        {file.isSupported ? (
                          <button 
                            onClick={() => handleImport(file.name)}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all shadow-lg shadow-blue-500/20"
                          >
                            İçe Aktar
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-600 font-bold px-2 py-1 italic">Desteklenmiyor</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-4xl rounded-2xl border border-white/10 p-6 space-y-4 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Edit2 size={20} className="text-blue-400" />
                <h2 className="text-xl font-bold font-outfit text-white">Düzenle: {editFile}</h2>
              </div>
              <button onClick={() => setEditModal(false)} className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10"><X size={18}/></button>
            </div>
            
            <p className="text-xs text-slate-500 bg-slate-800/50 p-2 rounded-lg border border-white/5">
              Not: Excel (.xlsx) ve CSV dosyaları metin/virgülle ayrılmış (CSV) formatında gösterilmektedir. Değişiklikleriniz aynı formatta kaydedilecektir. Word (.docx) belgeleri düz metin olarak kaydedilir.
            </p>

            <textarea 
              value={editContent} 
              onChange={e => setEditContent(e.target.value)}
              className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-sm font-mono text-slate-300 outline-none resize-none focus:border-blue-500 transition-all min-h-[400px]"
            />
            
            <div className="flex justify-end pt-2">
              <button 
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all shadow-lg shadow-blue-500/20"
              >
                {savingEdit ? <Loader size={16} className="animate-spin"/> : <Save size={16}/>}
                <span>{savingEdit ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold font-outfit">Döküman Yönetimi</h1>
          <p className="text-slate-400 text-sm mt-1">Kurumsal Bilgi Bankası (RAG) — PDF, Word, Excel, CSV</p>
        </div>
        <div className="flex space-x-3">
          <button onClick={openSystemImport} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all border border-white/5">
            <FolderOpen size={16}/>
            <span>Sistemden İçe Aktar</span>
          </button>
          <button onClick={fetchDocuments} className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-bold flex items-center space-x-2 transition-all">
            <RefreshCw size={16}/>
            <span>Yenile</span>
          </button>
        </div>
      </div>

      {/* RAG Status Bar */}
      {(ragStatus.isProcessing || (ragStatus.totalFiles > 0 && ragStatus.processedFiles < ragStatus.totalFiles)) && (
        <div className="glass-panel p-4 rounded-2xl border border-blue-500/20 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2 text-blue-400">
              {ragStatus.isProcessing ? <Loader size={14} className="animate-spin"/> : <CheckCircle size={14}/>}
              <span className="font-bold">{ragStatus.isProcessing ? 'Yapay Zeka Okuyor...' : 'İndeksleme Tamamlandı'}</span>
            </div>
            <span className="text-slate-400 font-mono text-xs">{ragStatus.isProcessing ? `${progress}%` : '✓'}</span>
          </div>
          {ragStatus.isProcessing && (
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-blue-400 h-full transition-all duration-500" style={{ width: `${progress}%` }}/>
            </div>
          )}
          <p className="text-xs text-slate-400 font-mono">{ragStatus.message}</p>
        </div>
      )}

      {/* Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleUpload(e.dataTransfer.files); }}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed rounded-2xl p-10 text-center transition-all space-y-3
          ${dragOver ? 'border-blue-500 bg-blue-500/10' : 'border-slate-700 hover:border-blue-500/50 hover:bg-slate-800/50'}`}
      >
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,.txt,.xlsx,.xls,.csv" className="hidden" onChange={(e) => handleUpload(e.target.files)}/>
        <div className="flex justify-center">
          {uploading ? <Loader size={40} className="text-blue-400 animate-spin"/> : <Upload size={40} className="text-slate-500"/>}
        </div>
        <p className="text-slate-300 font-bold">{uploading ? 'Yükleniyor...' : 'Dosyaları Buraya Sürükleyin veya Tıklayın'}</p>
        <p className="text-slate-500 text-sm">PDF, Word, Excel, CSV, Metin — Çoklu dosya desteği mevcut</p>
      </div>

      {/* Document List */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
        <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
          <h3 className="font-bold text-white flex items-center space-x-2">
            <HardDrive size={16} className="text-blue-400"/>
            <span>Kurumsal Bilgi Bankası</span>
          </h3>
          <span className="text-xs text-slate-500 font-mono bg-slate-800 px-2 py-1 rounded-lg">{documents.length} kayıtlı belge</span>
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-widest font-bold">
            <tr>
              <th className="px-6 py-4">Döküman</th>
              <th className="px-6 py-4">Boyut</th>
              <th className="px-6 py-4">Son İşlem</th>
              <th className="px-6 py-4 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {documents.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Henüz belge işlenmedi.</td></tr>
            ) : documents.map((doc, i) => (
              <tr key={i} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 text-sm font-medium flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center">
                    <FileText size={14} className="text-blue-400"/>
                  </div>
                  <span className="text-slate-200">{doc.name}</span>
                </td>
                <td className="px-6 py-4 text-sm text-slate-400 font-mono">{formatBytes(doc.size)}</td>
                <td className="px-6 py-4 text-sm text-slate-400">{formatDate(doc.updatedAt)}</td>
                <td className="px-6 py-4 text-right whitespace-nowrap">
                  {doc.name.match(/\.(txt|csv|xlsx|xls|docx)$/i) && (
                    <button onClick={() => handleEdit(doc.name)} className="text-slate-500 hover:text-blue-400 transition-colors p-2 rounded-lg hover:bg-blue-400/10 mr-1">
                      <Edit2 size={16}/>
                    </button>
                  )}
                  <button onClick={() => handleDelete(doc.name)} className="text-slate-500 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-red-400/10">
                    <Trash2 size={16}/>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
