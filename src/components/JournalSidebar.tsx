import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, MapPin, LogIn, LogOut, Image as ImageIcon } from 'lucide-react';
import { TripStop, User, Photo } from '../types';

interface JournalSidebarProps {
  stops: TripStop[];
  activeIndex: number;
  onNext: () => void;
  onPrev: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  user: User | null;
  photos: Photo[];
  onLogin: () => void;
  onLogout: () => void;
  onProfileClick: () => void;
}

export default function JournalSidebar({ 
  stops, 
  activeIndex, 
  onNext, 
  onPrev, 
  isOpen, 
  setIsOpen,
  user,
  photos,
  onLogin,
  onLogout,
  onProfileClick
}: JournalSidebarProps) {
  const currentStop = stops[activeIndex];

  return (
    <div className="h-full w-full pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl md:shadow-2xl flex flex-col border-r border-slate-100 dark:border-slate-800 overflow-hidden relative">
      <div className="p-4 sm:p-6 pb-2">
        {user ? (
          <div 
            className="flex items-center justify-between mb-4 bg-slate-50 dark:bg-slate-800/50 p-2 sm:p-3 rounded-2xl border border-slate-100 dark:border-slate-700 group cursor-pointer hover:bg-white dark:hover:bg-slate-800 hover:border-blue-100 dark:hover:border-blue-900 transition-all"
            onClick={onProfileClick}
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full border border-white dark:border-slate-700 shadow-sm" referrerPolicy="no-referrer" />
              <div className="flex flex-col overflow-hidden">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider group-hover:text-blue-400 transition-colors">Explorer</span>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate max-w-[120px] sm:max-w-[140px]">{user.name}</span>
              </div>
            </div>
            <div className="p-2 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 transition-colors">
              <ChevronRight size={16} />
            </div>
          </div>
        ) : (
          <button 
            onClick={onLogin}
            className="w-full flex items-center justify-center gap-2 mb-4 bg-blue-600 text-white p-3 sm:p-4 rounded-2xl shadow-lg shadow-blue-200 dark:shadow-blue-900/30 hover:bg-blue-700 transition-all font-bold uppercase tracking-wider text-xs active:scale-95"
          >
            <LogIn size={18} />
            Connect Your Photos
          </button>
        )}

        <div className="flex justify-between items-center mb-1">
          <span className="text-[10px] sm:text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-[0.2em]">
            {currentStop 
              ? `Memory ${String(activeIndex + 1).padStart(2, '0')} of ${String(stops.length).padStart(2, '0')}`
              : 'Welcome to Capsule'}
          </span>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsOpen(false)}
              className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center gap-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors md:hidden"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider">Map</span>
              <ChevronLeft size={14} />
            </button>
            <button 
              onClick={() => setIsOpen(!isOpen)}
              className="hidden md:flex w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft size={16} className={`text-slate-400 dark:text-slate-500 transition-transform ${isOpen ? '' : 'rotate-180'}`} />
            </button>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none mb-1">
          {currentStop ? currentStop.name.split(',')[0] : 'Your Journey'}
        </h1>
        {currentStop && (
          <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap overflow-hidden text-ellipsis">
            {currentStop.date} • {currentStop.name.split(',').slice(1).join(',')}
          </p>
        )}
      </div>

      <AnimatePresence mode="wait">
        {currentStop ? (
          <motion.div
            key={currentStop.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.3 }}
            className="flex-1 flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-6 mt-2 sm:mt-4">
              <div className="relative aspect-video sm:aspect-[4/5] rounded-2xl overflow-hidden shadow-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 group">
                <img 
                  src={currentStop.image} 
                  alt={currentStop.name} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                {user && photos.length > 0 && (
                  <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-white/20 dark:bg-black/20 backdrop-blur-md px-2 py-1 rounded-full flex items-center gap-1 border border-white/30 dark:border-white/10">
                    <ImageIcon size={10} className="text-white" />
                    <span className="text-[9px] font-bold text-white uppercase tracking-tighter">Synced</span>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 bg-black/40 dark:bg-black/60 backdrop-blur-md px-3 py-2 rounded-xl">
                  <p className="text-[10px] sm:text-[11px] text-white/95 dark:text-white/90 italic line-clamp-2">
                    "{currentStop.story.substring(0, 80)}..."
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6 flex-grow overflow-y-auto custom-scrollbar">
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                {currentStop.story}
              </p>

              {user && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                      Your Cloud Memories
                    </h3>
                    <ImageIcon size={12} className="text-blue-200 dark:text-blue-800" />
                  </div>
                  {photos.length > 0 ? (
                    <div className="grid grid-cols-4 sm:grid-cols-3 gap-2 pb-2">
                      {photos.slice(0, 12).map((photo) => (
                        <div 
                          key={photo.id} 
                          className="aspect-square rounded-xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 hover:scale-105 transition-transform cursor-pointer relative group"
                        >
                          <img 
                            src={`${photo.baseUrl}=w200-h200-c`} 
                            alt="User memory" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {!photo.mediaMetadata?.location && (
                            <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-full p-1 backdrop-blur-sm">
                              <MapPin size={8} className="text-white/50" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 text-center border border-dashed border-slate-200 dark:border-slate-700">
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 italic">No photos found in your library yet.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-blue-100 dark:text-blue-800 rounded-full flex items-center justify-center mb-6 text-blue-200">
              <ImageIcon size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Memories Found</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Connect your Google Photos to automatically generate a visual timeline of your travels on the map.
            </p>
            {!user && (
              <button 
                onClick={onLogin}
                className="px-6 py-3 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-200 dark:shadow-blue-900/30 hover:bg-blue-700 transition-all uppercase tracking-widest text-[10px]"
              >
                Get Started
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-4 sm:p-6 pt-0 mt-auto bg-gradient-to-t from-white dark:from-slate-900 via-white/95 dark:via-slate-900/95 to-transparent">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <button
            onClick={onPrev}
            disabled={activeIndex === 0 || stops.length === 0}
            className={`flex items-center justify-center gap-2 h-12 sm:h-14 rounded-2xl font-bold transition-all text-sm ${
              activeIndex === 0 || stops.length === 0
                ? 'bg-slate-50 dark:bg-slate-800 text-slate-300 dark:text-slate-700' 
                : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
            }`}
          >
            <ChevronLeft size={18} />
            Prev
          </button>
          
          <button
            onClick={onNext}
            disabled={activeIndex === stops.length - 1 || stops.length === 0}
            className={`flex items-center justify-center gap-2 h-12 sm:h-14 rounded-2xl font-bold shadow-lg transition-all text-sm ${
              activeIndex === stops.length - 1 || stops.length === 0
                ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-300 dark:text-blue-800 shadow-none' 
                : 'bg-blue-600 text-white shadow-blue-200 dark:shadow-blue-900/30 hover:bg-blue-700 active:scale-95'
            }`}
          >
            Next
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
