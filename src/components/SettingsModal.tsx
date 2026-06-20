import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  LogOut, 
  User, 
  Volume2, 
  VolumeX, 
  Shield, 
  Coins, 
  Mail, 
  Check, 
  Sparkles, 
  Info,
  Gamepad2,
  Cpu,
  Zap,
  Activity,
  Award,
  CircleDot,
  Server,
  Sliders,
  SlidersHorizontal,
  Bell,
  Eye,
  Lock,
  Compass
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
  const [activeTab, setActiveTab] = useState<"PROFILE" | "PREFERENCES" | "CALIBRATION">("PROFILE");
  
  // Interactive mock settings state to provide high fidelity feedback to the player
  const [graphicsQuality, setGraphicsQuality] = useState<"ULTRA" | "HIGH" | "LOW">("ULTRA");
  const [lagComp, setLagComp] = useState(true);
  const [fpsMeter, setFpsMeter] = useState(false);
  const [autoClaim, setAutoClaim] = useState(true);
  const [serverRegion, setServerRegion] = useState("IN-MUMBAI-1");
  const [latencyOffset, setLatencyOffset] = useState<number>(0);
  const [synthesizerPitch, setSynthesizerPitch] = useState<"BASS" | "BELL" | "DIGITAL">("BELL");
  const [rumbleStrength, setRumbleStrength] = useState<"HIGH" | "MEDIUM" | "OFF">("MEDIUM");
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-[#0b0c16] w-full max-w-lg border border-[#1e203c] rounded-3xl overflow-hidden glow-purple relative"
        >
          {/* Header */}
          <div className="p-5 border-b border-[#1e203c] flex items-center justify-between bg-[#101222]/80">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-brand-purple/10 text-brand-purple rounded-xl border border-brand-purple/25 animate-pulse">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white tracking-tight">Arena Account Profile</h3>
                <span className="text-[10px] text-brand-purple font-mono uppercase tracking-wider font-extrabold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                  Live Tournaments Profile • Active
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1 px-2.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/10 hover:bg-slate-800 border border-slate-700/50 cursor-pointer transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sub Header Tab bar */}
          <div className="flex border-b border-[#111327] bg-[#07080f] p-1.5 gap-1 shadow-inner">
            <button
              onClick={() => setActiveTab("PROFILE")}
              className={`flex-1 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all uppercase font-mono ${
                activeTab === "PROFILE"
                  ? "bg-brand-purple text-white shadow-md shadow-brand-purple/10 border border-brand-purple/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Profile Overview
            </button>
            <button
              onClick={() => setActiveTab("PREFERENCES")}
              className={`flex-1 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all uppercase font-mono ${
                activeTab === "PREFERENCES"
                  ? "bg-brand-purple text-white shadow-md shadow-brand-purple/10 border border-brand-purple/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Preferences
            </button>
            <button
              onClick={() => setActiveTab("CALIBRATION")}
              className={`flex-1 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all uppercase font-mono ${
                activeTab === "CALIBRATION"
                  ? "bg-brand-purple text-white shadow-md shadow-brand-purple/10 border border-brand-purple/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Calibration
            </button>
          </div>

          {/* Body Content */}
          <div className="p-5 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-4">
            {activeTab === "PROFILE" && (
              <div className="space-y-4">
                {/* Profile detail card */}
                <div className="flex flex-col items-center bg-[#101222]/80 border border-[#1e203c] rounded-2xl p-5 text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 opacity-5">
                    <Sparkles className="w-24 h-24 text-brand-purple" />
                  </div>

                  <div className="relative group mb-3">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-purple to-brand-accent rounded-full blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-tilt"></div>
                    <img
                      src={photoURL}
                      alt={displayName}
                      className="relative w-16 h-16 rounded-full border-2 border-brand-purple shrink-0 object-cover"
                    />
                  </div>

                  <h4 className="font-extrabold text-white text-lg font-sans tracking-tight">{displayName}</h4>
                  
                  <div className="flex items-center gap-1 text-xs text-[#71739c] font-mono mt-1">
                    <Mail className="w-3.5 h-3.5 text-[#8b5cf6]/70" />
                    <span>{email || "madduripremson@gmail.com"}</span>
                  </div>

                  {/* Info list */}
                  <div className="w-full grid grid-cols-2 gap-2.5 mt-5 pt-4 border-t border-[#1e203c]">
                    <div className="bg-[#07080f] rounded-xl p-3 text-left border border-[#14162e]">
                      <span className="block text-[9px] text-[#71739c] font-mono uppercase font-bold tracking-wider mb-1">Available Wallet</span>
                      <div className="flex items-center gap-1 text-emerald-400">
                        <Coins className="w-4 h-4" />
                        <span className="font-mono font-black text-sm">₹{walletBalance.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                    <div className="bg-[#07080f] rounded-xl p-3 text-left border border-[#14162e]">
                      <span className="block text-[9px] text-[#71739c] font-mono uppercase font-bold tracking-wider mb-1">Status Class</span>
                      <div className="flex items-center gap-1.5 text-brand-purple">
                        <Gamepad2 className="w-4 h-4" />
                        <span className="font-mono font-black text-sm">PRO GRINDER</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Stats Section for Elite look */}
                <div className="bg-[#101222]/80 border border-[#1e203c] rounded-2xl p-4 space-y-3">
                  <h5 className="text-[10px] text-slate-400 font-mono tracking-widest uppercase font-bold flex items-center gap-1.5 border-b border-[#1c1e38] pb-2">
                    <Award className="w-3.5 h-3.5 text-yellow-500" /> Leaderboard Credentials
                  </h5>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-[#07080f] rounded-xl p-2.5 text-center border border-[#14162e]">
                      <span className="block text-[9px] text-[#71739c] font-mono">GLOBAL RANK</span>
                      <span className="font-mono text-white text-sm font-black">#218</span>
                    </div>
                    <div className="bg-[#07080f] rounded-xl p-2.5 text-center border border-[#14162e]">
                      <span className="block text-[9px] text-[#71739c] font-mono">CONTESTS</span>
                      <span className="font-mono text-white text-sm font-black">42</span>
                    </div>
                    <div className="bg-[#07080f] rounded-xl p-2.5 text-center border border-[#14162e]">
                      <span className="block text-[9px] text-[#71739c] font-mono">WIN PROBABILITY</span>
                      <span className="font-mono text-emerald-400 text-sm font-black">61.4%</span>
                    </div>
                  </div>
                </div>

                {/* Matchmaking Platform Region Info Box */}
                <div className="bg-[#101222]/85 border border-[#1a1c38] p-4 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs text-white font-semibold">Active Match Region</span>
                    </div>
                    <span className="text-[10px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-lg font-mono">
                      CONNECTIVITY: OPTIMAL
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => setServerRegion("IN-MUMBAI-1")}
                      className={`p-2 rounded-xl text-left border text-xs transition-all ${
                        serverRegion === "IN-MUMBAI-1" 
                          ? "bg-brand-purple/10 border-brand-purple text-white font-semibold" 
                          : "bg-[#07080f] border-slate-800 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <h6 className="font-bold text-[10px] uppercase font-mono">Mumbai Edge (Default)</h6>
                      <p className="text-[9px] text-slate-500 font-mono mt-0.5">Ping: 17ms ~ 22ms</p>
                    </button>
                    <button 
                      onClick={() => setServerRegion("IN-BANGALORE-2")}
                      className={`p-2 rounded-xl text-left border text-xs transition-all ${
                        serverRegion === "IN-BANGALORE-2" 
                          ? "bg-brand-purple/10 border-brand-purple text-white font-semibold" 
                          : "bg-[#07080f] border-slate-800 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <h6 className="font-bold text-[10px] uppercase font-mono">Bangalore South</h6>
                      <p className="text-[9px] text-slate-500 font-mono mt-0.5">Ping: 26ms ~ 31ms</p>
                    </button>
                  </div>
                </div>

                <div className="bg-brand-purple/5 border border-brand-purple/15 p-3.5 rounded-2xl flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-brand-purple shrink-0 mt-0.5 animate-pulse" />
                  <p className="text-[11px] text-[#71739c] leading-normal font-mono">
                    Session secured under SSL TLS 1.3 encryption protocols. Funds transactions handled with RBI compliant payment gateways.
                  </p>
                </div>
              </div>
            )}

            {activeTab === "PREFERENCES" && (
              <div className="space-y-4">
                <div className="bg-[#101222]/80 border border-[#1e203c] rounded-2xl p-4 space-y-4">
                  
                  {/* Sound Toggle */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-300">
                        {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">Audio Synthesizer</h4>
                        <p className="text-[10px] text-[#71739c]">Circle matching tick & error buzz feedback</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSoundEnabled(!soundEnabled)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        soundEnabled ? "bg-brand-purple" : "bg-[#1d1f3d]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          soundEnabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Pitch Audio Frequency Customizer */}
                  {soundEnabled && (
                    <div className="pl-12 space-y-2 border-l border-[#1c1e38] py-1">
                      <span className="block text-[9px] text-[#71739c] font-mono uppercase font-bold tracking-wider">AUDIO SYNTH FREQUENCY</span>
                      <div className="grid grid-cols-3 gap-1 bg-[#07080f] p-1 rounded-lg border border-[#14162e]">
                        {(["BASS", "BELL", "DIGITAL"] as const).map((pitch) => (
                          <button
                            key={pitch}
                            onClick={() => setSynthesizerPitch(pitch)}
                            className={`py-1 text-[9px] font-mono rounded-md transition-all ${
                              synthesizerPitch === pitch
                                ? "bg-brand-purple/20 border border-brand-purple/40 text-brand-purple font-extrabold"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {pitch === "BASS" && "80Hz (Bass)"}
                            {pitch === "BELL" && "440Hz (Bell)"}
                            {pitch === "DIGITAL" && "880Hz (Beep)"}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Graphics quality slider/selector */}
                  <div className="border-t border-[#1a1c38] pt-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-400">
                          <Cpu className="w-4 h-4 text-brand-purple" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-white">Rendering Quality</h4>
                          <p className="text-[10px] text-[#71739c]">Sets ring outline stroke anti-aliasing strength</p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1 bg-[#07080f] p-1 rounded-xl border border-[#14162e]">
                      {(["ULTRA", "HIGH", "LOW"] as const).map((level) => (
                        <button
                          key={level}
                          onClick={() => setGraphicsQuality(level)}
                          className={`py-1 text-[9px] font-mono rounded-lg transition-all ${
                            graphicsQuality === level
                              ? "bg-brand-purple text-white font-extrabold shadow shadow-brand-purple/20"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Match screen rumbling controller */}
                  <div className="border-t border-[#1a1c38] pt-4 space-y-2">
                    <div className="flex items-center justify-between font-sans">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-400">
                          <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-white">Screen Match Shake</h4>
                          <p className="text-[10px] text-[#71739c]">Active camera shake intensity on alignments</p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1 bg-[#07080f] p-1 rounded-xl border border-[#14162e]">
                      {(["HIGH", "MEDIUM", "OFF"] as const).map((strength) => (
                        <button
                          key={strength}
                          onClick={() => setRumbleStrength(strength)}
                          className={`py-1 text-[9px] font-mono rounded-lg transition-all ${
                            rumbleStrength === strength
                              ? "bg-brand-purple text-white font-extrabold"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {strength}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2-Factor Authentication Secure Opt-in */}
                  <div className="flex items-center justify-between border-t border-[#1a1c38] pt-4 font-sans">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-400">
                        <Lock className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">2FA Payout Security</h4>
                        <p className="text-[10px] text-[#71739c]">Ask OTP trigger validation before transfer wins</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setTwoFactorAuth(!twoFactorAuth)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        twoFactorAuth ? "bg-brand-purple" : "bg-[#1d1f3d]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          twoFactorAuth ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Auto Claim prize money */}
                  <div className="flex items-center justify-between border-t border-[#1a1c38] pt-4 font-sans">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-400">
                        <CircleDot className="w-4 h-4 text-brand-purple" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">Auto-Claim Rewards</h4>
                        <p className="text-[10px] text-[#71739c]">Payout instantly straight to account ledger</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setAutoClaim(!autoClaim)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        autoClaim ? "bg-brand-purple" : "bg-[#1d1f3d]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          autoClaim ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "CALIBRATION" && (
              <div className="space-y-4">
                <div className="bg-[#101222]/80 border border-[#1e203c] rounded-2xl p-4 space-y-4">
                  <div className="flex items-start gap-2.5 bg-brand-purple/5 p-3 rounded-xl border border-brand-purple/10">
                    <Sliders className="w-4 h-4 text-brand-purple shrink-0 mt-0.5" />
                    <p className="text-[10px] text-slate-400 leading-normal font-mono">
                      Calibrate click delay alignment to tune network state inputs. Recommended for custom high-hz displays.
                    </p>
                  </div>

                  {/* Sensitivity & Timing Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-white font-semibold">Match Delay Bias Offset</span>
                      <span className="text-brand-purple font-bold font-mono">{latencyOffset > 0 ? `+${latencyOffset}ms` : `${latencyOffset}ms`}</span>
                    </div>
                    <input 
                      type="range" 
                      min="-50" 
                      max="50" 
                      step="5"
                      value={latencyOffset}
                      onChange={(e) => setLatencyOffset(Number(e.target.value))}
                      className="w-full accent-brand-purple cursor-pointer h-1.5 bg-[#07080f] rounded-lg appearance-none"
                    />
                    <div className="flex justify-between text-[9px] text-[#71739c] font-mono">
                      <span>-50ms (FASTER TICK)</span>
                      <span>0ms (REF)</span>
                      <span>+50ms (SLOWER)</span>
                    </div>
                  </div>

                  {/* System Delta latency controller */}
                  <div className="flex items-center justify-between border-t border-[#1a1c38] pt-4 font-sans">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-400">
                        <Zap className="w-4 h-4 text-yellow-500" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">Lag Compensation Engine</h4>
                        <p className="text-[10px] text-[#71739c]">Align matches locally using delta-ticks</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setLagComp(!lagComp)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        lagComp ? "bg-brand-purple" : "bg-[#1d1f3d]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          lagComp ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Live FPS Telemetry */}
                  <div className="flex items-center justify-between border-t border-[#1a1c38] pt-4 font-sans">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#07080f] border border-[#14162e] rounded-xl text-slate-400">
                        <Activity className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-xs text-white">FPS Diagnostics OSD</h4>
                        <p className="text-[10px] text-[#71739c]">Display performance stats inside arena overlay</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setFpsMeter(!fpsMeter)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        fpsMeter ? "bg-brand-purple" : "bg-[#1d1f3d]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          fpsMeter ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Logout button placed strictly at the very end of active screen/tab content inside Settings */}
            <div className="pt-4 border-t border-[#1e203c]">
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-400 border border-rose-500/20 transition-all duration-200 active:scale-98 cursor-pointer text-xs"
              >
                <LogOut className="w-4 h-4" />
                Logout Account Profile
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
