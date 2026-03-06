
import React, { useState, useRef, useEffect } from 'react';
import { Report, ReportType, UserRole } from '../types';
import { Star, Shield, Lock, Globe, ExternalLink, MoreVertical, Edit2, Trash2, Share2, Info } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../App';

interface ReportCardProps {
  report: Report;
  onToggleFavorite: (id: string) => void;
}

export const ReportCard: React.FC<ReportCardProps> = ({ report, onToggleFavorite }) => {
  const { config, currentUser } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const isEmbedded = report.type === ReportType.EMBEDDED;
  const isAdmin = currentUser.role === UserRole.ADMIN;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShare = () => {
    const url = report.publicUrl || `${window.location.origin}/#/visualizar/${report.id}`;
    navigator.clipboard.writeText(url);
    alert('Link copiado para a área de transferência!');
    setShowMenu(false);
  };

  return (
    <div className="group relative bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 hover:shadow-2xl transition-all duration-300 flex flex-col h-full hover:-translate-y-1">
      <div className="relative h-48 overflow-hidden">
        <img 
          src={report.thumbnailUrl} 
          alt={report.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
           <p className="text-xs text-slate-200 line-clamp-3 mb-4 leading-relaxed">{report.description}</p>
           <Link 
             to={`/visualizar/${report.id}`}
             className="w-full py-3 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all transform translate-y-2 group-hover:translate-y-0"
             style={{ backgroundColor: config.primaryColor }}
           >
             Abrir Relatório <ExternalLink className="w-3.5 h-3.5" />
           </Link>
        </div>
        
        <div className="absolute top-4 left-4 flex gap-2">
          {isEmbedded ? (
            <span className="px-2 py-1 bg-emerald-500/90 text-white text-[9px] font-bold rounded-lg flex items-center gap-1 backdrop-blur-md">
              <Lock className="w-2.5 h-2.5" /> SEGURO
            </span>
          ) : (
            <span className="px-2 py-1 bg-amber-500/90 text-white text-[9px] font-bold rounded-lg flex items-center gap-1 backdrop-blur-md">
              <Globe className="w-2.5 h-2.5" /> PÚBLICO
            </span>
          )}
          {report.riskLevel === 'ALTO' && (
            <span className="px-2 py-1 bg-rose-500/90 text-white text-[9px] font-bold rounded-lg flex items-center gap-1 backdrop-blur-md">
              <Shield className="w-2.5 h-2.5" /> CONFIDENCIAL
            </span>
          )}
        </div>

        <button 
          onClick={() => onToggleFavorite(report.id)}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md transition-colors z-10"
        >
          <Star className={`w-4 h-4 ${report.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-3 relative">
          <h3 className="font-bold text-slate-900 dark:text-white truncate text-md leading-tight group-hover:text-indigo-500 transition-colors" style={ {color: 'inherit'} }>
            {report.name}
          </h3>
          <div className="relative" ref={menuRef}>
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                <div className="p-2 space-y-1">
                  <button 
                    onClick={() => { navigate(`/visualizar/${report.id}`); setShowMenu(false); }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors"
                  >
                    <Info className="w-4 h-4" /> Ver Detalhes
                  </button>
                  <button 
                    onClick={handleShare}
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors"
                  >
                    <Share2 className="w-4 h-4" /> Compartilhar
                  </button>
                  <button 
                    onClick={() => { onToggleFavorite(report.id); setShowMenu(false); }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors"
                  >
                    <Star className={`w-4 h-4 ${report.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} /> {report.isFavorite ? 'Remover Favorito' : 'Adicionar Favorito'}
                  </button>
                  
                  {isAdmin && (
                    <>
                      <div className="h-px bg-slate-100 dark:bg-slate-700 my-1 mx-2" />
                      <button 
                        onClick={() => { navigate('/admin'); setShowMenu(false); }}
                        className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-colors"
                      >
                        <Edit2 className="w-4 h-4" /> Editar (Admin)
                      </button>
                      <button 
                        onClick={() => { alert('Para excluir, utilize o Painel de Administração.'); setShowMenu(false); }}
                        className="w-full flex items-center gap-3 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-colors"
                      >
                        <Trash2 className="w-4 h-4" /> Excluir
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2 mt-auto pt-4">
          {report.tags.slice(0, 3).map(tag => (
            <span 
              key={tag} 
              className="px-3 py-1 bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[10px] font-black rounded-lg uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-indigo-500 hover:text-white hover:border-indigo-500 transition-all cursor-default"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
