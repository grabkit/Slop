import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  LogOut, 
  User, 
  Volume2, 
  VolumeX, 
  Coins, 
  Mail, 
  HelpCircle, 
  Info, 
  ShieldCheck, 
  FileText, 
  ChevronRight, 
  ArrowLeft,
  Shield
} from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  displayName: string;
  photoURL: string;
  email: string;
  walletBalance: number;
  soundEnabled: boolean;
  setSoundEnabled: (val: boolean) => void;
  onLogout: () => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  displayName,
  photoURL,
  email,
  walletBalance,
  soundEnabled,
  setSoundEnabled,
  onLogout,
}: SettingsModalProps) {
  const [subView, setSubView] = useState<"NONE" | "HELP" | "ABOUT" | "PRIVACY" | "TERMS">("NONE");

  if (!isOpen) return null;

  const handleClose = () => {
    setSubView("NONE");
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-[#0b0c16] w-full max-w-md border border-[#1e203c] rounded-3xl overflow-hidden shadow-2xl relative"
        >
          {/* Header */}
          <div className="p-5 border-b border-[#1e203c] flex items-center justify-between bg-[#101222]/80">
            <div className="flex items-center gap-2.5">
              {subView !== "NONE" ? (
                <button
                  onClick={() => setSubView("NONE")}
                  className="p-1.5 rounded-lg text-indigo-400 hover:text-white bg-indigo-500/10 hover:bg-brand-purple border border-indigo-500/20 cursor-pointer transition-all flex items-center gap-1 text-[11px] font-mono font-bold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-brand-purple/10 text-brand-purple rounded-xl border border-brand-purple/25">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white tracking-tight text-sm">Arena Account Profile</h3>
                    <span className="text-[9px] text-[#71739c] font-mono uppercase tracking-wider font-extrabold flex items-center gap-1 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                      Live Tournaments Active
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            <button
              onClick={handleClose}
              className="p-1 px-2.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/15 hover:bg-slate-800 border border-slate-700/50 cursor-pointer transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 overflow-y-auto max-h-[70vh] custom-scrollbar space-y-4">
            {subView === "NONE" ? (
              <div className="space-y-5 animate-in fade-in duration-200">
                
                {/* Profile detail card */}
                <div className="flex flex-col items-center bg-[#101222]/80 border border-[#1e203c] rounded-2xl p-5 text-center relative overflow-hidden">
                  <div className="relative mb-3">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-purple to-indigo-500 rounded-full blur opacity-50"></div>
                    <img
                      src={photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"}
                      alt={displayName}
                      className="relative w-16 h-16 rounded-full border-2 border-brand-purple shrink-0 object-cover"
                    />
                  </div>

                  <h4 className="font-bold text-white text-base font-sans tracking-tight">{displayName}</h4>
                  
                  <div className="flex items-center gap-1.5 text-[11px] text-[#71739c] font-mono mt-1 bg-[#0b0c16] px-3 py-1 rounded-full border border-slate-800/50">
                    <Mail className="w-3 h-3 text-indigo-400" />
                    <span>{email || "guest@sloparena.com"}</span>
                  </div>

                  {/* Available Balance Row */}
                  <div className="w-full mt-4 pt-3 border-t border-[#1e203c] flex items-center justify-between">
                    <span className="text-[10px] text-[#71739c] font-mono uppercase font-bold tracking-wider">Available Wallet</span>
                    <div className="flex items-center gap-1 text-emerald-400 bg-emerald-950/20 px-3 py-1 rounded-full border border-emerald-500/20">
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono font-black text-xs">₹{walletBalance.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                {/* Simplified Lists stacked One-by-One */}
                <div className="space-y-2">
                  <span className="text-[9px] text-[#71739c] font-mono uppercase tracking-wider font-extrabold px-1">Game Options</span>
                  
                  <div className="bg-[#101222]/60 border border-[#1e203c] rounded-2xl divide-y divide-[#1c1e3a] overflow-hidden">
                    {/* Audio Synthesizer */}
                    <div className="p-3.5 flex items-center justify-between hover:bg-[#101222]/90 transition">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#1e203c] rounded-lg text-slate-300">
                          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-white">Audio Synthesizer</h4>
                          <p className="text-[9px] text-[#71739c] font-mono mt-0.5">Sound Match FX Feedback</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          soundEnabled ? "bg-brand-purple" : "bg-[#1d1f3d]"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            soundEnabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>

                    {/* Help Option */}
                    <button
                      onClick={() => setSubView("HELP")}
                      className="w-full p-3.5 flex items-center justify-between hover:bg-[#101222]/90 active:bg-slate-800/20 text-left transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#1e203c] rounded-lg text-indigo-400">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-slate-200">Help & How to Play</h4>
                          <p className="text-[9px] text-[#71739c] font-mono mt-0.5">Rules of matching and multipliers</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#71739c]" />
                    </button>

                    {/* About Option */}
                    <button
                      onClick={() => setSubView("ABOUT")}
                      className="w-full p-3.5 flex items-center justify-between hover:bg-[#101222]/90 active:bg-slate-800/20 text-left transition relative"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#1e203c] rounded-lg text-rose-400">
                          <Info className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-slate-200">About Arena</h4>
                          <p className="text-[9px] text-[#71739c] font-mono mt-0.5">Contest system and architecture</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#71739c]" />
                    </button>

                    {/* Privacy Policy */}
                    <button
                      onClick={() => setSubView("PRIVACY")}
                      className="w-full p-3.5 flex items-center justify-between hover:bg-[#101222]/90 active:bg-slate-800/20 text-left transition relative"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#1e203c] rounded-lg text-emerald-400">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-slate-200">Privacy Policy</h4>
                          <p className="text-[9px] text-[#71739c] font-mono mt-0.5">Identity securement and encryption</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#71739c]" />
                    </button>

                    {/* Terms & Conditions */}
                    <button
                      onClick={() => setSubView("TERMS")}
                      className="w-full p-3.5 flex items-center justify-between hover:bg-[#101222]/90 active:bg-slate-800/20 text-left transition relative"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#1e203c] rounded-lg text-amber-400">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-slate-200">Terms & Conditions</h4>
                          <p className="text-[9px] text-[#71739c] font-mono mt-0.5">Rules & regulatory age constraints</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#71739c]" />
                    </button>
                  </div>
                </div>

                {/* Trust Signer */}
                <div className="bg-[#101222]/40 border border-[#1e203c]/60 p-3 rounded-xl flex items-start gap-2">
                  <Shield className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-[#71739c] leading-normal font-mono">
                    Transactions are safe and completely SSL-secured; verified under RBI guidelines.
                  </p>
                </div>

                {/* Logout option at the bottom */}
                <div className="pt-2 border-t border-[#1e203c]/80">
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-400 border border-rose-500/20 transition-all duration-200 cursor-pointer text-xs"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout Account
                  </button>
                </div>

              </div>
            ) : (
              /* Collapsible/Detail Inner Sub-Views */
              <div className="space-y-4 font-mono select-text text-left animate-in fade-in slide-in-from-bottom-2 duration-200">
                {subView === "HELP" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs pb-1 border-b border-[#1c1e3a]">
                      <HelpCircle className="w-4 h-4" />
                      HOW TO PLAY SLOP ARENA
                    </div>
                    <div className="text-slate-300 text-xs leading-relaxed space-y-3 font-sans">
                      <p>
                        <strong>1. Wallet Setup:</strong> Add funds to your game wallet via the secure Razorpay payment drawer.
                      </p>
                      <p>
                        <strong>2. Enter Prediction:</strong> Submit your prediction bet during the active <span className="text-indigo-400 font-bold font-mono">BETTING PHASE</span>. This licenses you to join the bracket.
                      </p>
                      <p>
                        <strong>3. Rapid Tapping:</strong> As soon as the match starts, tap the click sphere aggressively! Each click increments your alignment match count.
                      </p>
                      <p>
                        <strong>4. Top 50% Win Rules:</strong> The bracket keeps ranks of all players in real-time. If you finish in the top 50% of the scores when the countdown timer hits zero, <span className="text-emerald-400 font-bold">you immediately double (2.0x) your wager amount!</span> Players in the lower 50% are eliminated and get 0x.
                      </p>
                      <p className="text-[11px] text-[#71739c]">
                        Winnings are finalized on the game block ledger immediately and loaded in INR currency.
                      </p>
                    </div>
                  </div>
                )}

                {subView === "ABOUT" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-rose-400 font-bold text-xs pb-1 border-b border-[#1c1e3a]">
                      <Info className="w-4 h-4" />
                      ABOUT THE APPLICATION
                    </div>
                    <div className="text-slate-300 text-xs leading-relaxed space-y-3 font-sans">
                      <p>
                        <strong>Arena v2.5.0 (Beta)</strong>
                      </p>
                      <p>
                        Arena is a real-time, ultra-low latency multiplayer competitive clicker game built on responsive server-side Node pools and real-time state listeners.
                      </p>
                      <p>
                        Designed with modern UX conventions, featuring dual memory-persistence sync fallbacks, fluid spring micro-interactions, robust audio synthesizer generators, and live bot bracket fill engines to guarantee full-force tourneys 24 hours a day.
                      </p>
                    </div>
                  </div>
                )}

                {subView === "PRIVACY" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs pb-1 border-b border-[#1c1e3a]">
                      <ShieldCheck className="w-4 h-4" />
                      PRIVACY POLICY
                    </div>
                    <div className="text-slate-300 text-xs leading-relaxed space-y-3 font-sans">
                      <p>
                        We hold your information to absolute secure standards:
                      </p>
                      <ul className="list-disc pl-5 space-y-2 text-slate-400 text-[11px]">
                        <li>Your social account name, email, and photoURL are verified using safe OAuth and stored locally to present your player ranking card inside multiplayer screens.</li>
                        <li>All financial ledger records, transaction sequences, and balance increments are handled with SSL-encrypted backends and are never exposed dynamically in browser client consoles.</li>
                        <li>We do not sell, track, trade, or distribute your identity or activities to third-party advertising companies.</li>
                      </ul>
                    </div>
                  </div>
                )}

                {subView === "TERMS" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-amber-400 font-bold text-xs pb-1 border-b border-[#1c1e3a]">
                      <FileText className="w-4 h-4" />
                      TERMS & CONDITIONS
                    </div>
                    <div className="text-slate-300 text-xs leading-relaxed space-y-3 font-sans">
                      <p>
                        Please read the following guidelines very carefully:
                      </p>
                      <ul className="list-disc pl-5 space-y-2 text-slate-400 text-[11px]">
                        <li>You must be at least 18 years of age to participate in active cash-pool matches. If you reside in jurisdictions restricting financial prediction games, you are forbidden to deposit coins.</li>
                        <li>Wagers submitted in active tournament rooms represent final transactions on the matching server engine and cannot be cancelled or adjusted during the match run.</li>
                        <li>In case of network disconnections, your currently active match count is maintained locally and uploaded, but absolute server ticks run authoritatively to prevent packet injections or macro hacks.</li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Sub View Back button */}
                <div className="pt-3 border-t border-[#1e203c]/60">
                  <button
                    onClick={() => setSubView("NONE")}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl font-bold bg-[#101222] hover:bg-slate-800 text-indigo-400 border border-indigo-500/10 hover:border-indigo-500/30 transition-all text-xs"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Profile List
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
