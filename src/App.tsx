/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { APIProvider } from '@vis.gl/react-google-maps';
import MapContainer from './components/MapContainer';
import JournalSidebar from './components/JournalSidebar';
import { TripData, User, Photo } from './types';

// Access API Key from environment (injected via Vite config define)
const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';
const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

export default function App() {
  const [trip, setTrip] = useState<TripData | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    // Check auth status
    const checkAuthAndLoad = async () => {
      try {
        const tripRes = await fetch('/api/trip');
        const userRes = await fetch('/api/auth/me');
        
        if (tripRes.ok) {
          const tripData = await tripRes.json();
          if (tripData && Array.isArray(tripData.stops)) {
            setTrip(tripData);
          }
        }

        if (userRes.ok) {
          const { user: userData } = await userRes.json();
          setUser(userData);
          if (userData) {
            fetchPhotos();
          }
        }
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndLoad();
  }, []);

  const fetchPhotos = async () => {
    try {
      const res = await fetch('/api/photos');
      if (res.ok) {
        const data = await res.json();
        setPhotos(data.mediaItems || []);
      }
    } catch (err) {
      console.error('Error fetching photos:', err);
    }
  };

  useEffect(() => {
    const handleAuthMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 5000);
        
        fetch('/api/auth/me')
          .then(res => res.json())
          .then(({ user: userData }) => {
            setUser(userData);
            if (userData) {
              fetchPhotos();
              setProfileOpen(true); // Automatically show profile on login
            }
            // Refresh trip with real data
            fetch('/api/trip').then(r => r.json()).then(setTrip);
          });
      }
    };
    window.addEventListener('message', handleAuthMessage);
    return () => window.removeEventListener('message', handleAuthMessage);
  }, []);

  const handleLogin = async () => {
    try {
      const res = await fetch('/api/auth/url');
      const { url } = await res.json();
      window.open(url, 'google_auth', 'width=600,height=700');
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setPhotos([]);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleNext = () => {
    if (trip && activeIndex < trip.stops.length - 1) {
      setActiveIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (activeIndex > 0) {
      setActiveIndex(prev => prev - 1);
    }
  };

  if (!hasValidKey) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f0f2f5] font-sans p-6 text-center overflow-hidden relative">
        <div className="absolute inset-0 opacity-40 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-emerald-50/50 pointer-events-none"></div>
        
        <div className="max-w-md bg-white/95 backdrop-blur p-10 rounded-[32px] shadow-2xl border border-white/50 relative z-10">
          <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200 flex items-center justify-center mx-auto mb-8">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z"/></svg>
          </div>
          <h2 className="text-3xl font-black mb-4 text-slate-900 tracking-tight leading-none">Map Key Missing</h2>
          <p className="mb-8 text-slate-500 font-medium">Add your Google Maps API key to start the "Geometric Balance" journey.</p>
          <div className="space-y-4 text-left bg-slate-50 p-6 rounded-2xl border border-slate-100">
            <p className="font-bold text-[11px] uppercase tracking-widest text-blue-600">Setup Guide:</p>
            <ol className="list-decimal list-inside space-y-3 text-sm text-slate-700 font-medium">
              <li>Get a key from <a href="https://console.cloud.google.com/google/maps-apis/start" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Cloud Console</a></li>
              <li>Open <strong>Settings</strong> ⚙️ in AI Studio</li>
              <li>Go to <strong>Secrets</strong></li>
              <li>Add <code>GOOGLE_MAPS_PLATFORM_KEY</code></li>
            </ol>
          </div>
          <p className="mt-8 text-[10px] text-slate-400 font-bold uppercase tracking-widest">App reloads automatically after save</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f0f2f5]">
        <div className="flex flex-col items-center">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-4 border-blue-600/20 rounded-2xl"></div>
            <div className="absolute inset-0 border-4 border-t-blue-600 rounded-2xl animate-spin"></div>
          </div>
          <p className="mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] animate-pulse">Initializing Journey...</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Failed to load journey data.</p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={API_KEY} version="weekly">
      <div className="flex flex-col md:flex-row h-screen w-full bg-slate-50 dark:bg-slate-950 font-sans overflow-hidden transition-colors duration-500">
        <AnimatePresence>
          {sidebarOpen && (
            <motion.aside 
              initial={{ x: -420, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -420, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 z-[110] md:relative md:z-0 w-full max-w-[380px] md:max-w-[420px] h-full"
            >
              <JournalSidebar 
                stops={trip.stops} 
                activeIndex={activeIndex} 
                onNext={handleNext}
                onPrev={handlePrev}
                isOpen={sidebarOpen}
                setIsOpen={setSidebarOpen}
                user={user}
                photos={photos}
                onLogin={handleLogin}
                onLogout={handleLogout}
                onProfileClick={() => setProfileOpen(true)}
              />
            </motion.aside>
          )}
        </AnimatePresence>

        <main className="flex-1 relative h-full z-0 overflow-hidden">
          <MapContainer stops={trip.stops} photos={photos} activeIndex={activeIndex} darkMode={darkMode} />
          
          {/* Floating Controls Overlay */}
          <div className="absolute inset-0 pointer-events-none p-4 md:p-6 flex flex-col justify-between z-[120]">
            <div className="flex justify-between items-start w-full">
              <div className="flex gap-3 pointer-events-auto">
                {!sidebarOpen && (
                  <button 
                    onClick={() => setSidebarOpen(true)}
                    className="w-12 h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 dark:border-slate-700/50 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16"/></svg>
                  </button>
                )}
              <div className="flex gap-2 pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-1 rounded-2xl shadow-xl border border-white/50 dark:border-slate-700/50">
                <button 
                  onClick={() => setDarkMode(false)}
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${!darkMode ? 'bg-amber-100 text-amber-600 shadow-sm' : 'text-slate-400 hover:bg-slate-50'}`}
                  title="Light Mode"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707m12.728 12.728L12 12"></path>
                  </svg>
                </button>
                <button 
                  onClick={() => setDarkMode(true)}
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${darkMode ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  title="Dark Mode"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path>
                  </svg>
                </button>
              </div>
              </div>

              <div className="flex flex-col items-end gap-3 pointer-events-none">
                <div className="h-10 sm:h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-4 sm:px-6 flex items-center rounded-2xl shadow-xl border border-white/50 dark:border-slate-700/50 pointer-events-auto">
                  <span className="text-[10px] sm:text-xs font-black text-slate-800 dark:text-slate-100 tracking-[0.15em] uppercase whitespace-nowrap">
                    {trip.title}
                  </span>
                </div>
                
                {user ? (
                  <button 
                    onClick={() => setProfileOpen(true)}
                    className="w-10 h-10 sm:w-12 sm:h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 dark:border-slate-700/50 p-1 pointer-events-auto hover:scale-105 active:scale-95 transition-all relative group"
                  >
                    <img 
                      src={user.picture} 
                      alt={user.name} 
                      className="w-full h-full rounded-xl object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute -top-1 -right-1 w-3 h-3 sm:w-4 sm:h-4 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
                  </button>
                ) : (
                  <button 
                    onClick={handleLogin}
                    className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-600 text-white flex items-center justify-center rounded-2xl shadow-xl shadow-blue-200 pointer-events-auto hover:bg-blue-700 active:scale-95 transition-all group"
                  >
                    <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Global UI Overlays */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div 
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              className="fixed top-8 left-1/2 -translate-x-1/2 z-[250] w-[90vw] sm:w-auto px-6 py-4 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-blue-100 flex items-center gap-4"
            >
              <div className="w-10 h-10 bg-green-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-green-100 shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-green-600 uppercase tracking-[0.2em]">Verified</span>
                <span className="text-sm font-bold text-slate-900">Google Photos Linked!</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {profileOpen && user && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setProfileOpen(false)}
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[300] pointer-events-auto"
              />
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white dark:bg-slate-900 z-[310] pointer-events-auto shadow-2xl flex flex-col"
              >
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                  <div className="p-8 pt-12 flex flex-col items-center text-center">
                    <div className="relative mb-6">
                      <img 
                        src={user.picture} 
                        alt={user.name} 
                        className="w-28 h-28 rounded-[40px] border-4 border-white dark:border-slate-800 shadow-2xl ring-1 ring-slate-100 dark:ring-slate-800 transition-transform duration-500 hover:rotate-3"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute -bottom-2 -right-2 bg-blue-600 w-12 h-12 rounded-2xl border-4 border-white dark:border-slate-800 flex items-center justify-center shadow-lg">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </div>
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none mb-2">{user.name}</h2>
                    <p className="text-slate-500 dark:text-slate-400 font-medium text-sm mb-10">{user.email}</p>
                    
                    <div className="grid grid-cols-2 gap-4 w-full mb-8">
                      <div className="bg-blue-600 dark:bg-blue-600 p-6 rounded-[2rem] text-left shadow-xl shadow-blue-100 dark:shadow-blue-900/20">
                        <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center text-white mb-4">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                        </div>
                        <span className="block text-[10px] font-black text-blue-100 uppercase tracking-widest mb-1">Total Memories</span>
                        <span className="text-3xl font-black text-white leading-none">{photos.length}</span>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/80 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-700 text-left">
                        <div className="w-10 h-10 bg-white dark:bg-slate-700 rounded-2xl flex items-center justify-center text-slate-500 dark:text-slate-300 mb-4 shadow-sm">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                        </div>
                        <span className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Cities Visited</span>
                        <span className="text-3xl font-black text-slate-900 dark:text-white leading-none">{trip.stops.length}</span>
                      </div>
                    </div>

                    <div className="w-full text-left space-y-6">
                      <div>
                        <h3 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4">Memory Categories</h3>
                        <div className="grid grid-cols-1 gap-3">
                          {trip.stops.slice(0, 3).map((stop, idx) => {
                            // Mock grouping photos by stop location/proximity logic if we had more photos
                            return (
                              <div key={idx} className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-3xl border border-slate-100 dark:border-slate-700/50 hover:bg-white dark:hover:bg-slate-800 transition-all cursor-pointer group">
                                <div className="w-12 h-12 rounded-2xl overflow-hidden shadow-md group-hover:scale-110 transition-transform">
                                  <img src={stop.image} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1">
                                  <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-tight">{stop.name.split(',')[0]}</h4>
                                  <p className="text-[10px] text-slate-500 font-medium">Discovering {stop.name.split(',')[1] || 'Scenic Views'}</p>
                                </div>
                                <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 bg-blue-50/50 dark:bg-blue-900/10 p-5 rounded-[2rem] border border-blue-100/50 dark:border-blue-900/30">
                        <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm transition-colors">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"/></svg>
                        </div>
                        <div className="text-left">
                          <p className="text-xs font-black text-blue-900 dark:text-blue-100 uppercase tracking-[0.1em]">Cloud Sync Active</p>
                          <p className="text-[10px] text-blue-600/80 dark:text-blue-400 font-medium">Your journey is backed up securely.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-8 mt-auto border-t border-slate-50 dark:border-slate-800">
                  <button 
                    onClick={async () => {
                      await handleLogout();
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-3 p-5 rounded-3xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-all font-bold text-sm tracking-tight active:scale-95"
                  >
                    Disconnect Profile
                  </button>
                  <button 
                    onClick={() => setProfileOpen(false)}
                    className="w-full mt-4 p-4 text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    Close Panel
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </APIProvider>
  );
}
