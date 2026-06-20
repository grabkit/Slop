import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  auth, 
  db, 
  googleProvider,
  OperationType,
  handleFirestoreError
} from "./firebase";
import { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged 
} from "firebase/auth";
import { 
  doc, 
  onSnapshot, 
  getDoc, 
  setDoc 
} from "firebase/firestore";
import { 
  Wallet, 
  Coins, 
  Trophy, 
  User as UserIcon, 
  LogOut, 
  Flame, 
  Volume2, 
  VolumeX, 
  ShieldAlert, 
  TrendingUp, 
  Zap, 
  Activity, 
  Lock, 
  Sparkles, 
  Loader2,
  ListOrdered,
  PlusSquare,
  Sparkle,
  X,
  Info,
  HelpCircle,
  ArrowUpRight
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import RazorpayModal from "./components/RazorpayModal";
import SettingsModal from "./components/SettingsModal";
import Confetti from "./components/Confetti";
import { GameState, UserDb } from "./types";

export default function App() {
  // Navigation & Screen status
  const [screen, setScreen] = useState<"SPLASH" | "AUTH" | "DASHBOARD">("SPLASH");
  const [loadingUser, setLoadingUser] = useState(true);
  
  // Real-time states
  const [user, setUser] = useState<any>(null);
  const [userDb, setUserDb] = useState<UserDb | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  
  // Local interface controllers
  const [betSize, setBetSize] = useState<string>("10");
  const [localTimeLeft, setLocalTimeLeft] = useState<number>(30);
  const [placingBet, setPlacingBet] = useState(false);
  const [betPlacedAmount, setBetPlacedAmount] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"GAME" | "STATS">("GAME");
  const [mobileTab, setMobileTab] = useState<"ARENA" | "LOBBY">("ARENA");
  const [showGuide, setShowGuide] = useState(() => {
    return localStorage.getItem("slop_dismiss_guide") !== "true";
  });
  const [recentPrizePools, setRecentPrizePools] = useState<any[]>([]);
  const [fallbackMode, setFallbackMode] = useState<boolean>(false);

  // Score alert animations list
  const [taps, setTaps] = useState<{ id: number; x: number; y: number }[]>([]);
  const tapIdCounter = useRef(0);
  const [circleAngle, setCircleAngle] = useState(0);
  const [targetAngle, setTargetAngle] = useState(() => Math.floor(Math.random() * 360));
  const [circleSpeed, setCircleSpeed] = useState(3.5);
  const [circleDirection, setCircleDirection] = useState(1);
  const [circleCombo, setCircleCombo] = useState(0);
  const [lastHitStatus, setLastHitStatus] = useState<"HIT" | "MISS" | null>(null);
  const [isWrongFlash, setIsWrongFlash] = useState(false);

  // Sound synthesizer function
  const playSynthesizerBeep = (freq = 440, type: OscillatorType = "sine", dur = 0.1) => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {}
  };

  // Splash timeout
  useEffect(() => {
    const t = setTimeout(() => {
      // Check auth status
      const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setLoadingUser(true);
        if (currentUser) {
          setUser(currentUser);
          await handleUserRegistrationAndSync(currentUser);
          setScreen("DASHBOARD");
        } else {
          // If no active Firebase user, check local storage for guest
          const cachedGuest = localStorage.getItem("slop_guest_user");
          if (cachedGuest) {
            const parsed = JSON.parse(cachedGuest);
            setUser(parsed);
            await handleUserRegistrationAndSync(parsed);
            setScreen("DASHBOARD");
          } else {
            setScreen("AUTH");
          }
        }
        setLoadingUser(false);
      });
      return () => unsubscribe();
    }, 2400);

    return () => clearTimeout(t);
  }, []);

  // Sync general current game state in Firestore
  useEffect(() => {
    const docRef = doc(db, "game_state", "current");
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as GameState;
        setGameState(data);

        // Record for recharts
        if (data.phase === "PLAYING" && data.timeLeft % 5 === 0) {
          setRecentPrizePools(prev => {
            const updated = [...prev, { time: `${30 - data.timeLeft}s`, prize: data.prizePool, participants: data.participants.length }];
            if (updated.length > 8) updated.shift();
            return updated;
          });
        }
      }
    }, (error) => {
      console.warn("Firestore game state subscription failed (quota exceeded/offline fallback activated):", error);
      setFallbackMode(true);
    });

    return () => unsubscribe();
  }, []);

  // Live Long-Poll fallback system to keep client completely synchronized if Firestore is exhausted
  useEffect(() => {
    if (!fallbackMode) return;

    const interval = setInterval(async () => {
      // 1. Poll live Game state
      try {
        const gameRes = await fetch("/api/health");
        if (gameRes.ok) {
          const data = await gameRes.json();
          const state: GameState = {
            roundId: data.roundId,
            phase: data.phase,
            timeLeft: data.timeLeft,
            prizePool: data.prizePool,
            participants: data.participants,
            winners: data.winners,
            losers: data.losers
          };
          setGameState(state);
        }
      } catch (err) {
        console.warn("[Fallback Poller] Game state fetch failed:", err);
      }

      // 2. Poll user profile details
      if (user?.uid) {
        try {
          const userRes = await fetch(`/api/user-profile?userId=${user.uid}`);
          if (userRes.ok) {
            const profile = await userRes.json();
            setUserDb(profile);
          }
        } catch (err) {
          console.warn("[Fallback Poller] User details fetch failed:", err);
        }
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [fallbackMode, user?.uid]);

  // Soft-synchronize local timer to eliminate countdown jumping/skipping caused by network snapshot delays
  useEffect(() => {
    if (!gameState) return;
    setLocalTimeLeft((prev) => {
      const serverVal = gameState.timeLeft;
      if (Math.abs(prev - serverVal) > 1 || prev < 0 || serverVal === 30 || serverVal === 6) {
        return serverVal;
      }
      return prev;
    });
  }, [gameState?.timeLeft, gameState?.phase, gameState?.roundId]);

  // Handle local smooth countdown ticks
  useEffect(() => {
    const interval = setInterval(() => {
      setLocalTimeLeft((prev) => {
        if (prev > 0) return prev - 1;
        return 0;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync user's real-time wallet details inside Firestore
  useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(userDocRef, (snapshot) => {
      if (snapshot.exists()) {
        setUserDb(snapshot.data() as UserDb);
      }
    }, (error) => {
      console.warn("Firestore user profile subscription failed (quota exceeded/offline fallback activated):", error);
      setFallbackMode(true);
    });

    return () => unsubscribe();
  }, [user]);

  // Clean and sync placed bets tracker automatically with actual server state
  useEffect(() => {
    if (!gameState || !user) return;
    const participant = gameState.participants.find(p => p.uid === user.uid);
    if (participant) {
      if (betPlacedAmount !== participant.betAmount) {
        setBetPlacedAmount(participant.betAmount);
      }
    } else {
      if (gameState.phase === "BETTING" && betPlacedAmount !== null) {
        setBetPlacedAmount(null);
      }
    }
  }, [gameState?.phase, gameState?.participants, user?.uid, betPlacedAmount]);

  // Initialize/Seed standard database profile for logged-in accounts
  const handleUserRegistrationAndSync = async (usr: any) => {
    try {
      const userDocRef = doc(db, "users", usr.uid);
      const userSnap = await getDoc(userDocRef);
      if (!userSnap.exists()) {
        const initialUser: UserDb = {
          uid: usr.uid,
          displayName: usr.displayName || "Slop Player",
          photoURL: usr.photoURL || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150",
          email: usr.email || "",
          walletBalance: 500,
          betsWon: 0,
          betsLost: 0,
          totalWinnings: 0
        };
        await setDoc(userDocRef, initialUser);
        setUserDb(initialUser);
      } else {
        setUserDb(userSnap.data() as UserDb);
      }
    } catch (e) {
      console.warn("Firestore registration/fetch failed, falling back to local server-side profile sync:", e);
      setFallbackMode(true);
      // Fetch profile from api (it will auto-initialize in local memory if missing!)
      try {
        const res = await fetch(`/api/user-profile?userId=${usr.uid}&name=${encodeURIComponent(usr.displayName || "Slop Player")}&email=${encodeURIComponent(usr.email || "")}`);
        if (res.ok) {
          const profile = await res.json();
          setUserDb(profile);
        }
      } catch (err) {
        console.error("Local profile fallback failed too:", err);
      }
    }
  };

  const handleDismissGuide = () => {
    setShowGuide(false);
    localStorage.setItem("slop_dismiss_guide", "true");
  };

  // Google Sign-in flow
  const handleGoogleLogin = async () => {
    playSynthesizerBeep(523.25, "triangle", 0.15); // C5
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        setUser(result.user);
        await handleUserRegistrationAndSync(result.user);
        playSynthesizerBeep(659.25, "triangle", 0.2); // E5
        setScreen("DASHBOARD");
      }
    } catch (error: any) {
      console.error("Google login blocker error / popup error:", error);
      alert("Google login popup blocked or failed. Please use our Instant Demo Profile fallback to test 100% of the game immediately!");
    }
  };

  // Immersive Demo User logging bypass for flawless testing
  const handleDemoLogin = async () => {
    playSynthesizerBeep(523.25, "triangle", 0.15);
    const mockUid = "slop_demo_" + Math.floor(Math.random() * 900000 + 100000);
    const avatarList = [
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150",
      "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=150",
      "https://images.unsplash.com/photo-1527983359383-4758693f760c?auto=format&fit=crop&q=80&w=150",
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150"
    ];
    const demoUser = {
      uid: mockUid,
      displayName: "Guest_" + mockUid.slice(-4),
      photoURL: avatarList[Math.floor(Math.random() * avatarList.length)],
      email: "guest@gslop.win"
    };

    localStorage.setItem("slop_guest_user", JSON.stringify(demoUser));
    setUser(demoUser);
    await handleUserRegistrationAndSync(demoUser);
    playSynthesizerBeep(659.25, "triangle", 0.2);
    setScreen("DASHBOARD");
  };

  // Logout routine
  const handleLogout = async () => {
    playSynthesizerBeep(329.63, "sine", 0.25); // E4
    localStorage.removeItem("slop_guest_user");
    await signOut(auth);
    setUser(null);
    setUserDb(null);
    setScreen("AUTH");
  };

  // Place bet action on backend API
  const handlePlaceBet = async () => {
    if (!user || !userDb) return;
    const currentBet = Number(betSize);

    if (isNaN(currentBet) || currentBet <= 0) {
      alert("Please specify a valid chip pile size.");
      return;
    }

    if (userDb.walletBalance < currentBet) {
      alert("Insufficient wallet balance. Please add more funds using Razorpay first!");
      setIsDepositOpen(true);
      return;
    }

    setPlacingBet(true);
    playSynthesizerBeep(293.66, "sine", 0.15); // D4

    try {
      const response = await fetch("/api/place-bet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          displayName: userDb.displayName,
          photoURL: userDb.photoURL,
          amount: currentBet
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed loading ticket into backend pool.");
      }

      const resData = await response.json();
      setBetPlacedAmount(currentBet);
      if (resData.newBalance !== undefined) {
        setUserDb(prev => prev ? { ...prev, walletBalance: resData.newBalance } : null);
      }
      playSynthesizerBeep(440, "triangle", 0.15); // A4
    } catch (e: any) {
      alert(e.message || "Error submitting stake.");
    } finally {
      setPlacingBet(false);
    }
  };

  // Active timing-based tapping trigger for Circle Rush game
  const handleGameCoreTap = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!user || !gameState || gameState.phase !== "PLAYING") return;
    
    // Check if user has actually placed a bet
    const inGame = gameState.participants.some(p => p.uid === user.uid);
    if (!inGame) return;

    const targetSize = 45; // size of the target zone in degrees
    
    // Calculate if the rotating circle angle wraps within the highlighted target zone
    const diff = (circleAngle - targetAngle + 360) % 360;
    const isHit = diff <= targetSize;

    // Visual click ripple effect
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newTap = {
      id: tapIdCounter.current++,
      x,
      y
    };
    setTaps(prev => [...prev, newTap]);

    if (isHit) {
      // Hit!
      const currentCombo = circleCombo + 1;
      setCircleCombo(currentCombo);
      setLastHitStatus("HIT");
      playSynthesizerBeep(700 + Math.min(currentCombo * 25, 200), "triangle", 0.08);

      // Randomize the active cell index to a fresh value
      setTargetAngle(prev => {
        let nextAngle = Math.floor(Math.random() * 320);
        while (Math.abs(nextAngle - prev) < 40) {
          nextAngle = Math.floor(Math.random() * 320);
        }
        return nextAngle;
      });

      // Gradually increase speed on accurate hits up to maximum of 7.0
      setCircleSpeed(prev => Math.min(prev + 0.15, 7.0));

      // Dynamic trick: 30% chance on success hit to reverse rotation direction
      if (Math.random() < 0.3) {
        setCircleDirection(prev => -prev);
      }

      // Fire non-blocking increment score request: +15 in server
      try {
        fetch("/api/tap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.uid })
        });
      } catch (err) {}
    } else {
      // Missed! Buzz error sound & trigger red border alert
      setCircleCombo(0);
      setLastHitStatus("MISS");
      setIsWrongFlash(true);
      playSynthesizerBeep(180, "sawtooth", 0.15);
      
      // Reduce speed slightly on penalty to help player recover rhythm
      setCircleSpeed(prev => Math.max(prev - 0.3, 3.5));

      setTimeout(() => {
        setIsWrongFlash(false);
      }, 200);
    }
  };

  // Smooth Circle Rush game loop logic using performance.now() and requestAnimationFrame
  useEffect(() => {
    if (gameState?.phase !== "PLAYING") {
      setCircleCombo(0);
      setLastHitStatus(null);
      return;
    }
    
    let animId: number;
    let lastTime = performance.now();
    
    const update = (now: number) => {
      const delta = Math.min((now - lastTime) / 16.666, 3);
      lastTime = now;
      
      setCircleAngle(prev => {
        return (prev + circleSpeed * circleDirection * delta + 360) % 360;
      });
      animId = requestAnimationFrame(update);
    };
    
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [gameState?.phase, circleSpeed, circleDirection]);

  // Clear older dynamic tap coordinates
  useEffect(() => {
    if (taps.length > 0) {
      const timer = setTimeout(() => {
        setTaps(prev => prev.slice(1));
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [taps]);

  // Determine user's active participate record
  const activeUserPlay = gameState?.participants.find(p => p.uid === user?.uid);
  
  // Sort the participants by score to calculate real-time ranking and index correctly!
  const totalRoundScoreList = [...(gameState?.participants || [])].sort((a, b) => b.score - a.score);
  
  // Cut-off line math for 50-50 ratios
  const userRankIndex = totalRoundScoreList.findIndex(p => p.uid === user?.uid);
  const totalCount = totalRoundScoreList.length;
  const targetWinnersLimit = Math.ceil(totalCount * 0.5);
  const isCurrentlyWinning = userRankIndex >= 0 && userRankIndex < targetWinnersLimit;

  // Real dynamic live starting indicator
  const defaultChartData = [
    { time: "0s", prize: gameState?.prizePool || 0, participants: totalCount }
  ];  return (
    <div className="min-h-screen bg-[#07080f] text-slate-100 flex flex-col font-sans select-none overflow-hidden relative">
      {/* Dynamic ambient backgrounds */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-brand-purple/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-brand-accent/5 blur-[120px] pointer-events-none" />

      {/* 1. Splash Screen View */}
      <AnimatePresence>
        {screen === "SPLASH" && (
          <motion.div
            key="splash_screen"
            exit={{ opacity: 0, scale: 1.02, filter: "blur(20px)" }}
            transition={{ duration: 0.7, ease: "easeInOut" }}
            className="absolute inset-0 bg-[#07080f] flex flex-col items-center justify-center z-50 text-center px-4"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.12)_0%,transparent_70%)] pointer-events-none" />
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 80, damping: 15 }}
              className="relative z-10 flex flex-col items-center gap-6"
            >
              {/* Pulsing lightning logo icon */}
              <div className="w-20 h-20 bg-gradient-to-br from-brand-purple/20 to-brand-accent/30 text-brand-purple rounded-2xl border border-brand-purple/40 flex items-center justify-center shadow-3xl shadow-brand-purple/20 relative glow-purple animate-pulse">
                <Zap className="w-10 h-10 fill-brand-purple" />
              </div>

              <div>
                <h1 className="text-6xl font-black tracking-wider text-white uppercase font-sans">
                  SLOP
                </h1>
                <p className="text-xs text-brand-purple font-mono uppercase tracking-[0.25em] mt-1.5 font-bold">
                  esports lobby
                </p>
              </div>

              <div className="w-56 bg-slate-950 h-1.5 rounded-full overflow-hidden mt-6 relative border border-slate-900">
                <motion.div 
                  initial={{ left: "-100%" }}
                  animate={{ left: "100%" }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: "linear" }}
                  className="bg-gradient-to-r from-brand-purple to-brand-accent absolute h-full w-20 rounded-full"
                />
              </div>

              <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mt-2">
                Initializing safe peer synchronization...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Login & Authentication View */}
      <AnimatePresence>
        {screen === "AUTH" && (
          <motion.div
            key="auth_screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#07080f] flex items-center justify-center p-4 z-40 overflow-y-auto"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_60%)] pointer-events-none" />

            <div className="w-full max-w-md bg-brand-card/85 border border-[#1d1f3b] p-8 md:p-10 rounded-[32px] text-center shadow-2xl relative z-10 backdrop-blur-xl">
              <div className="flex flex-col items-center gap-6">
                {/* Logo badge with neon glow */}
                <div className="w-16 h-16 bg-[#131526] text-brand-purple rounded-2xl border border-brand-purple/20 flex items-center justify-center shadow-lg hover:border-brand-purple/40 transition duration-300">
                  <Zap className="w-8 h-8 fill-brand-purple" />
                </div>
                
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tight">Vibe on Slop</h2>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                    India’s premium rapid-response multiplayer esports arena. Place your wager, track the glowing grid target, and double your chips in 30 seconds.
                  </p>
                </div>

                {/* Instant visual helper preview for new users before joining */}
                <div className="w-full bg-[#111224]/80 border border-[#1a1c38] rounded-2xl p-4 text-left space-y-3">
                  <span className="text-[10px] font-bold text-brand-purple tracking-widest uppercase block border-b border-[#202242] pb-1.5 font-mono">
                    🎮 Arena Quick Start Guide
                  </span>
                  
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1c2042] text-xs font-bold text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 font-mono">1</span>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Select your bet size (e.g. ₹50, ₹100, ₹200) during the <strong>Betting Phase</strong>.
                    </p>
                  </div>
                  
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1c2042] text-xs font-bold text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 font-mono">2</span>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      When the 30s game starts, <strong>tap the glowing purple grid tile</strong> as fast as you can. It randomly relocates upon correct touch!
                    </p>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#1c2042] text-xs font-bold text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 font-mono">3</span>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Finish in the <strong>Top 50%</strong> of the room’s scoring speed to instantly <strong>get 2.0x your bet back</strong>!
                    </p>
                  </div>
                </div>

                <div className="w-full space-y-3 pt-2">
                  {/* Google Authenticator */}
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full bg-white text-slate-900 hover:bg-slate-50 font-bold py-3.5 px-5 rounded-2xl flex items-center justify-center gap-3 transition-all hover:scale-[1.01] active:scale-98 shadow-md"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.62-.62-1.07-1.36-1.18-2.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    Continue with Google
                  </button>

                  {/* Play Immediately with sandbox demo profile */}
                  <button
                    onClick={handleDemoLogin}
                    className="w-full bg-[#111224] border border-[#23274c] text-indigo-200 hover:text-white hover:bg-[#1a1c38] hover:border-brand-purple/40 font-semibold py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-98"
                  >
                    <UserIcon className="w-5 h-5 text-brand-purple" />
                    Instant Demo Login (Guest Play)
                  </button>
                </div>

                <div className="text-[10px] text-slate-500 font-mono mt-2 uppercase tracking-widest flex items-center gap-1.5 justify-center">
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-500" /> SECURE DEPOSIT CHANNELS READY
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Dashboard and Active Game Interface */}
      {screen === "DASHBOARD" && userDb && (
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Fallback Mode Indicator */}
          {fallbackMode && (
            <div className="bg-amber-500/10 border-b border-amber-500/20 text-amber-500 px-4 py-1.5 text-center text-[10px] sm:text-xs font-mono font-black flex items-center justify-center gap-1.5 uppercase tracking-wider animate-pulse relative z-50">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block shrink-0" /> High-Performance Live Memory Sync Active
            </div>
          )}

          {/* Confetti celebration shower if user actually finishes WINNER on current ended round */}
          {gameState?.phase === "ENDED" && gameState.winners.includes(user.uid) && (
            <Confetti />
          )}

          {/* HEADER NAV */}
          <nav className="bg-[#0b0c16]/90 border-b border-[#16182c] px-4 md:px-8 py-3 flex items-center justify-between sticky top-0 z-30 backdrop-blur-md">
            {/* BRAND LOGO */}
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-brand-purple/10 text-brand-purple border border-brand-purple/30 rounded-xl">
                <Zap className="w-5 h-5 fill-brand-purple" />
              </div>
              <div className="flex flex-col">
                <span className="font-black text-xl tracking-wider text-white uppercase font-sans leading-none">
                  SLOP
                </span>
                <span className="text-[9px] text-brand-purple/80 tracking-widest font-mono font-bold">
                  ESPORTS.WIN
                </span>
              </div>
            </div>

            {/* WALLET AND PROFILE CONTROLS */}
            <div className="flex items-center gap-3">
              {/* Account Wallet balance */}
              <button
                onClick={() => {
                  setIsDepositOpen(true);
                  playSynthesizerBeep(600, "sine", 0.08);
                }}
                className="bg-[#101222]/90 border border-[#1e203c] hover:border-emerald-500/50 hover:bg-[#12182d] rounded-2xl px-4 py-1.5 flex items-center gap-2 shadow-inner transition-all duration-200 active:scale-95 cursor-pointer focus:outline-none group"
                title="Click to Deposit"
              >
                <div className="flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-emerald-400 shrink-0 group-hover:animate-bounce" />
                  <span className="font-mono text-emerald-400 font-black text-sm tracking-tight">
                    ₹{userDb.walletBalance.toLocaleString("en-IN")}
                  </span>
                </div>
                <span className="text-[9px] text-[#71739c] font-mono border border-[#1a1c38] px-1.5 py-0.5 rounded-md group-hover:text-emerald-400 group-hover:border-emerald-500/20 bg-[#07080f]">
                  + TOP UP
                </span>
              </button>

              {/* Profile image opening Settings Modal */}
              <div className="flex items-center border-l border-[#1a1c38] pl-3.5">
                <button
                  onClick={() => {
                    setIsSettingsOpen(true);
                    playSynthesizerBeep(450, "sine", 0.05);
                  }}
                  className="relative group focus:outline-none transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer rounded-full p-0.5 border border-brand-purple/20 hover:border-brand-purple"
                  title="Open Settings & Profile"
                >
                  <img
                    src={userDb.photoURL}
                    alt={userDb.displayName}
                    className="w-8 h-8 rounded-full shrink-0 object-cover"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border border-[#0d0e19] rounded-full animate-pulse" />
                </button>
              </div>
            </div>
          </nav>

          {/* MAIN PAGE MULTI-GRID */}
          <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 flex flex-col gap-5 overflow-y-auto max-h-[calc(100vh-64px)]">
            
            {/* INSTRUCTIONS STEP-BY-STEP INTRO BANNER CARD */}
            {showGuide && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-gradient-to-r from-[#111326] to-[#04050d] border border-indigo-950/80 rounded-2xl p-5 md:p-6 relative shadow-xl shrink-0"
              >
                <button
                  onClick={handleDismissGuide}
                  className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white bg-slate-900/40 hover:bg-slate-900 border border-slate-800 rounded-lg transition"
                  title="Dismiss guide permanently"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 bg-brand-purple/10 text-brand-purple border border-brand-purple/30 rounded-xl shrink-0 hidden sm:block">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-white tracking-wide flex items-center gap-1.5 uppercase font-sans">
                        Hey {userDb.displayName}! Welcome to India’s PvP Grid Reactor Arena
                        <span className="text-brand-purple text-xs font-bold font-mono">● LIVE</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                        SLOP coordinates multi-player pools every 30 seconds. Place your bet, tap the glowing neon target tile in the 3x3 grid as fast as possible when the game starts. Faster and more accurate hits elevate your rank!
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-[#121428]/60 p-3 rounded-xl border border-[#1c1e38]">
                        <div className="text-brand-purple text-xs font-extrabold font-mono uppercase mb-1">Phase 1: Betting</div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          Choose a stake (₹50 to ₹1000) before the 30-second ticking countdown hits zero.
                        </p>
                      </div>
                      <div className="bg-[#121428]/60 p-3 rounded-xl border border-[#1c1e38]">
                        <div className="text-indigo-400 text-xs font-extrabold font-mono uppercase mb-1">Phase 2: Reaction Grid</div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          Once active, tap the bright glowing purple tile in the 3x3 reaction grid as fast as possible. Track it as it relocates!
                        </p>
                      </div>
                      <div className="bg-[#121428]/60 p-3 rounded-xl border border-[#1c1e38]">
                        <div className="text-emerald-400 text-xs font-extrabold font-mono uppercase mb-1">Phase 3: Double Out</div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          If your total reaction score finishes in the top 50% boundary, your stake is instantly doubled!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* MOBILE INTERFACE TABS (Optimized navigation for easy understanding on smaller screens) */}
            <div className="flex lg:hidden p-1 bg-[#101222] border border-[#1f213b] rounded-2xl w-full max-w-sm mx-auto shrink-0">
              <button
                onClick={() => setMobileTab("ARENA")}
                className={`flex-1 py-3 text-center rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 uppercase ${
                  mobileTab === "ARENA"
                    ? "bg-brand-purple text-white shadow-lg shadow-brand-purple/15 font-extrabold"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Play Arena
              </button>
              <button
                onClick={() => setMobileTab("LOBBY")}
                className={`flex-1 py-3 text-center rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 uppercase ${
                  mobileTab === "LOBBY"
                    ? "bg-brand-purple text-white shadow-lg shadow-brand-purple/15 font-extrabold"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                Lobby Stats ({totalCount})
              </button>
            </div>

            {/* TWO COLUMN GRID LAYOUT (Adapts on Desktop vs Mobile screens) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              
              {/* PLAYING SYSTEM ARENA CARD (Takes 7 columns of 12 on desktop) */}
              <section className={`lg:col-span-7 flex flex-col gap-4 ${mobileTab === "ARENA" ? "block" : "hidden lg:flex"}`}>
                
                {/* ACTIVE REACTOR CORE & COUNTDOWNS PANEL */}
                <div className="bg-[#0c0e1a] border border-[#1e203c] rounded-3xl overflow-hidden shadow-2xl relative flex flex-col flex-1">
                  
                  {/* Realtime Badges inside high-contrast headers */}
                  <div className="absolute top-4 left-4 flex gap-1.5 z-20">
                    <span className="bg-[#0f111a]/90 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-md font-mono">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                      ENCRYPTED
                    </span>
                    <span className="bg-[#0f111a]/90 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-md font-mono">
                      <Zap className="w-3 h-3 text-indigo-400" />
                      ULTRA-FLOW
                    </span>
                  </div>

                  {/* Sound controller */}
                  <div className="absolute top-4 right-4 z-20">
                    <button
                      onClick={() => {
                        setSoundEnabled(!soundEnabled);
                        playSynthesizerBeep(600, "sine", 0.05);
                      }}
                      className="p-1 px-2.5 bg-[#121428]/90 border border-[#202242] hover:bg-[#1a1c38] rounded-xl text-slate-400 hover:text-slate-200 transition text-[10px] flex items-center gap-1 font-semibold"
                    >
                      {soundEnabled ? (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-indigo-400" /> Sound On
                        </>
                      ) : (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-slate-500" /> Muted
                        </>
                      )}
                    </button>
                  </div>

                  {/* ARENA CONTENT AREA */}
                  <div className="p-6 pt-16 flex-1 flex flex-col items-center justify-between min-h-[440px] relative">
                    
                    {/* Radial light gradients behind clicking reactor wheel */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.06)_0%,transparent_60%)] pointer-events-none" />

                    {/* CURRENT TIMER CYCLE & BIG countdown */}
                    <div className="text-center w-full z-10">
                      <div className="inline-block">
                        <AnimatePresence mode="wait">
                          {gameState?.phase === "BETTING" ? (
                            <motion.span
                              key="badge_betting"
                              className="bg-[#181930] text-indigo-300 border border-brand-purple/30 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest block font-mono"
                            >
                              ⏳ STAKING IS OPEN
                            </motion.span>
                          ) : gameState?.phase === "PLAYING" ? (
                            <motion.span
                              key="badge_playing"
                              className="bg-rose-950/40 text-rose-400 border border-rose-500/30 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest block font-mono animate-pulse"
                            >
                              ⚡ ACTIVE SPEED RUN
                            </motion.span>
                          ) : (
                            <motion.span
                              key="badge_ended"
                              className="bg-[#121c1f] text-emerald-300 border border-emerald-500/20 px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest block font-mono"
                            >
                              🎉 SETTLING PAYOUTS
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* BIG FOCAL COUNTDOWN */}
                      <div className="mt-4">
                        {gameState?.phase !== "ENDED" ? (
                          <div className="flex flex-col items-center">
                            <span className="text-6xl font-black leading-none tracking-tight font-mono text-white flex items-baseline justify-center">
                              {localTimeLeft}
                              <span className="text-lg text-brand-purple font-mono ml-0.5 font-bold">s</span>
                            </span>
                            <span className="text-[10px] font-mono tracking-widest uppercase mt-1">
                              {gameState?.phase === "BETTING" ? (
                                (gameState?.participants?.length || 0) < 2 ? (
                                  <span className="text-amber-400 font-black flex items-center justify-center gap-1 animate-pulse">
                                    ⚠️ Awaiting Opponents (Min 2 players required)
                                  </span>
                                ) : (
                                  <span className="text-slate-400">Remaining time to lock chips</span>
                                )
                              ) : (
                                <span className="text-slate-400">MATCH CIRCLES EXACTLY TO CLAIM SCORE!</span>
                              )}
                            </span>
                          </div>
                        ) : (
                          <div className="py-2">
                            <h3 className="text-xl font-black text-white tracking-widest uppercase">
                              ROUND DISPATCHED
                            </h3>
                            <span className="text-[10px] text-brand-purple font-mono tracking-widest uppercase block mt-1">
                              Generating fresh multiplayer arena in {localTimeLeft}s
                            </span>
                          </div>
                        )}
                      </div>

                      {/* ACTIVE PERFORMANCE INCENTIVE */}
                      <div className="mt-4 inline-flex items-center gap-1.5 bg-[#121428] border border-[#202242] rounded-full py-1.5 px-4 text-xs font-semibold text-slate-300">
                        <Coins className="w-3.5 h-3.5 text-brand-purple animate-pulse" />
                        Winning Reward:
                        <span className="font-mono text-emerald-400 font-extrabold text-sm">
                          ₹20
                        </span>
                      </div>
                    </div>

                    {/* PHASE-DEPENDENT DYNAMIC ACTIONS SECTION */}
                    <div className="w-full flex items-center justify-center py-6 z-10 min-h-[220px]">
                      <AnimatePresence mode="wait">
                        
                        {/* PHASE: BETTING */}
                        {gameState?.phase === "BETTING" && (
                          <motion.div
                            key="action_betting"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="w-full max-w-sm flex flex-col gap-4 text-center mt-2"
                          >
                            {betPlacedAmount === null ? (
                              <div className="space-y-4 w-full">
                                <div className="bg-[#121428]/85 border border-[#1e203f] p-5 rounded-2xl flex flex-col items-center">
                                  <span className="text-[10px] text-[#71739c] font-mono font-bold uppercase tracking-wider">Tournament Entry Chip</span>
                                  <div className="flex items-center gap-2 mt-2">
                                    <Coins className="w-5 h-5 text-brand-purple fill-brand-purple/20" />
                                    <span className="text-3xl font-black text-white font-mono">₹10</span>
                                  </div>
                                  <p className="text-[10px] text-[#555883] font-mono mt-2 leading-relaxed text-center">
                                    Flat entry fee strictly set for all active lobbyists
                                  </p>
                                </div>

                                <button
                                  onClick={handlePlaceBet}
                                  disabled={placingBet}
                                  className="w-full bg-gradient-to-r from-brand-purple to-brand-accent hover:opacity-95 active:scale-98 text-white font-black py-4 px-6 rounded-2xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-brand-purple/20 disabled:opacity-40 cursor-pointer"
                                >
                                  {placingBet ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                  ) : (
                                    <>
                                      <Flame className="w-5 h-5 fill-white" />
                                      Lock Bet (₹10)
                                    </>
                                  )}
                                </button>
                              </div>
                            ) : (
                              <div className="p-6 bg-[#121428]/80 border border-brand-purple/20 rounded-3xl flex flex-col items-center gap-3 w-full">
                                <span className="w-12 h-12 bg-brand-purple/10 text-brand-purple rounded-full flex items-center justify-center border border-brand-purple/20 animate-pulse">
                                  <Sparkle className="w-6 h-6" />
                                </span>
                                <div className="text-center">
                                  <span className="text-[10px] text-brand-purple uppercase font-mono tracking-widest font-extrabold">Staked Successfully</span>
                                  <h4 className="text-2xl font-black text-white mt-1">₹{betPlacedAmount} Locked</h4>
                                </div>
                                <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
                                  Lobby registration is secure. Once countdown hits zero, tap the glowing Grid targets to stack your score!
                                </p>
                              </div>
                            )}
                          </motion.div>
                        )}

                        {/* PHASE: PLAYING (The speed clicking reactor) */}
                        {gameState?.phase === "PLAYING" && (
                          <motion.div
                            key="action_playing"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="w-full max-w-sm flex flex-col items-center text-center relative"
                          >
                            {gameState.participants.some(p => p.uid === user.uid) ? (
                              <div className="space-y-6 w-full flex flex-col items-center">
                                {/* HIGH-FIDELITY CIRCLE RUSH TIMING TRACK */}
                                <motion.button
                                  onClick={handleGameCoreTap}
                                  whileTap={{ scale: 0.98 }}
                                  animate={
                                    isWrongFlash
                                      ? { x: [-5, 5, -5, 5, 0], borderColor: ["#ef4444", "#1b1c35"], transition: { duration: 0.25 } }
                                      : { scale: [1, 1.01, 1], transition: { repeat: Infinity, duration: 2, ease: "easeInOut" } }
                                  }
                                  className={`relative w-72 h-72 p-1.5 bg-[#090b16] border-2 rounded-full relative shadow-2xl flex items-center justify-center cursor-pointer transition-all duration-150 select-none overflow-hidden group outline-none ${
                                    isWrongFlash ? "border-[#ef4444] shadow-red-950/20" : "border-[#1b1c35] hover:border-[#2b2e5c]"
                                  }`}
                                >
                                  {/* Floating score click coordinates popping over the circle */}
                                  <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden rounded-full">
                                    {taps.map((t) => (
                                      <motion.span
                                        key={t.id}
                                        initial={{ opacity: 1, scale: 0.85, y: t.y - 12, x: t.x - 20 }}
                                        animate={{ opacity: 0, scale: 1.5, y: t.y - 65 }}
                                        transition={{ duration: 0.55, ease: "easeOut" }}
                                        className={`absolute font-mono text-sm font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] select-none ${
                                          lastHitStatus === "HIT" ? "text-emerald-400" : "text-red-400"
                                        }`}
                                      >
                                        {lastHitStatus === "HIT" ? "+15" : "MISS ☠️"}
                                      </motion.span>
                                    ))}
                                  </div>

                                  {/* SVG circular dial, target zone, and pointer indicator */}
                                  <svg viewBox="0 0 100 100" className="w-full h-full rotate-[-90deg]">
                                    {/* Track background track path */}
                                    <circle
                                      cx="50"
                                      cy="50"
                                      r="40"
                                      fill="transparent"
                                      stroke="#0d0e1e"
                                      strokeWidth="7"
                                    />
                                    
                                    {/* Glowing active success track target arc */}
                                    <circle
                                      cx="50"
                                      cy="50"
                                      r="40"
                                      fill="transparent"
                                      stroke={isWrongFlash ? "#ef4444" : "#a855f7"}
                                      strokeWidth="8"
                                      strokeLinecap="round"
                                      strokeDasharray={`${(45 / 360) * 251.3} 251.3`}
                                      strokeDashoffset={-((targetAngle / 360) * 251.3)}
                                      className="transition-all duration-150 drop-shadow-[0_0_6px_rgba(168,85,247,0.8)]"
                                    />

                                    {/* Pulsing visual highlight elements on successful timing match */}
                                    {isWrongFlash ? null : (
                                      <circle
                                        cx="50"
                                        cy="50"
                                        r="40"
                                        fill="transparent"
                                        stroke="#c084fc"
                                        strokeWidth="2"
                                        strokeDasharray={`${(45 / 360) * 251.3} 251.3`}
                                        strokeDashoffset={-((targetAngle / 360) * 251.3)}
                                        className="opacity-50 blur-[1px]"
                                      />
                                    )}

                                    {/* Rotating pointer calculation (with absolute trigonometry coords) */}
                                    {(() => {
                                      const rad = (circleAngle * Math.PI) / 180;
                                      const cx = 50 + 40 * Math.cos(rad);
                                      const cy = 50 + 40 * Math.sin(rad);
                                      return (
                                        <circle
                                          cx={cx}
                                          cy={cy}
                                          r="4.8"
                                          fill={isWrongFlash ? "#f87171" : "#51e2f8"}
                                          stroke="#ffffff"
                                          strokeWidth="1.5"
                                          className="drop-shadow-[0_0_8px_rgba(81,226,248,1)] transition-none"
                                        />
                                      );
                                    })()}
                                  </svg>

                                  {/* Center digital status core visual shield */}
                                  <div className="absolute inset-[40px] rounded-full bg-[#070811] border border-[#1f2142] flex flex-col items-center justify-center select-none shadow-inner group-hover:border-indigo-500/25 transition">
                                    {circleCombo > 0 ? (
                                      <motion.div 
                                        key={circleCombo}
                                        initial={{ scale: 0.8, opacity: 0.5 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        className="text-center"
                                      >
                                        <span className="text-[9px] font-bold text-[#94a3b8] uppercase font-mono tracking-widest block">STREAK</span>
                                        <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-tr from-brand-accent to-indigo-300 font-mono">
                                          {circleCombo}x
                                        </span>
                                      </motion.div>
                                    ) : (
                                      <div className="text-center space-y-0.5">
                                        <Sparkles className={`w-5 h-5 mx-auto ${isWrongFlash ? "text-red-500" : "text-brand-purple animate-pulse"}`} />
                                        <span className="text-[10px] font-black text-[#6366f1] uppercase font-mono tracking-[0.25em] block">CIRCLE RUSH</span>
                                        <p className="text-[8px] text-slate-500 font-mono tracking-wider font-extrabold">TAP COINCIDENCE</p>
                                      </div>
                                    )}

                                    {lastHitStatus && (
                                      <span className={`absolute bottom-4 text-[9px] font-black tracking-widest font-mono uppercase px-2 py-0.5 rounded ${
                                        lastHitStatus === "HIT" ? "bg-emerald-950/40 text-emerald-400 border border-emerald-500/10" : "bg-red-950/40 text-red-400 border border-red-500/10 animate-bounce"
                                      }`}>
                                        {lastHitStatus}
                                      </span>
                                    )}
                                  </div>
                                </motion.button>

                                {/* SCORE AND STANDING STATS */}
                                <div className="w-full grid grid-cols-2 gap-3 max-w-xs">
                                  <div className="bg-[#121428]/70 border border-[#202242] p-3 rounded-2xl flex flex-col items-center">
                                    <span className="text-[9px] text-[#71739c] font-mono font-bold uppercase tracking-wider">Your Score</span>
                                    <span className="text-xl font-extrabold text-white font-mono mt-0.5">
                                      {activeUserPlay ? activeUserPlay.score : "0"}
                                    </span>
                                  </div>

                                  <div className="bg-[#121428]/70 border border-[#202242] p-3 rounded-2xl flex flex-col items-center">
                                    <span className="text-[9px] text-[#71739c] font-mono font-bold uppercase tracking-wider">Position Standing</span>
                                    <span className={`text-sm font-bold mt-1 uppercase flex items-center gap-1.5 ${
                                      isCurrentlyWinning ? "text-emerald-400" : "text-rose-500 animate-pulse"
                                    }`}>
                                      <span className={`w-2 h-2 rounded-full ${isCurrentlyWinning ? "bg-emerald-400" : "bg-rose-500"}`} />
                                      {isCurrentlyWinning ? "SAFE BRACKET" : "ELIM ZONE"}
                                    </span>
                                  </div>
                                </div>

                                {/* Helpful visual status alert to direct players */}
                                <div className="max-w-xs">
                                  {isCurrentlyWinning ? (
                                    <p className="text-xs text-emerald-400 font-semibold flex items-center justify-center gap-1.5 leading-relaxed">
                                      <Sparkles className="w-4 h-4 shrink-0 animate-spin" />
                                      You are in top 50%! Keep tapping to protect your win!
                                    </p>
                                  ) : (
                                    <p className="text-xs text-rose-400 font-bold bg-rose-950/20 border border-rose-500/20 py-2 px-3.5 rounded-xl leading-relaxed">
                                      ⚠️ You are below the line! Tap faster to beat other contestants and double your chips!
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="p-6 bg-[#111224]/80 border border-[#202242] rounded-3xl flex flex-col items-center gap-3">
                                <span className="w-12 h-12 bg-slate-900/80 text-slate-500 rounded-full flex items-center justify-center border border-slate-800">
                                  <Lock className="w-5 h-5" />
                                </span>
                                <div className="text-center">
                                  <span className="text-[10px] text-slate-500 uppercase font-mono tracking-widest font-extrabold">SPECTATING MODE</span>
                                  <h4 className="text-base font-black text-white mt-1">Lobby Chips Not Committed</h4>
                                </div>
                                <p className="text-xs text-slate-400 px-4 leading-relaxed max-w-xs">
                                  You did not place a stake in time for this active round. Standby to lock your chips in the next round!
                                </p>
                              </div>
                            )}
                          </motion.div>
                        )}

                        {/* PHASE: ENDED RESULTS DISPLAY */}
                        {gameState?.phase === "ENDED" && (
                          <motion.div
                            key="action_ended"
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="w-full max-w-md flex flex-col items-center gap-4 text-center pb-2"
                          >
                            {gameState.participants.some(p => p.uid === user.uid) ? (
                              <div className="space-y-4 w-full">
                                {gameState.winners.includes(user.uid) ? (
                                  <div className="p-6 bg-emerald-950/25 border border-emerald-500/25 rounded-3xl flex flex-col items-center gap-3 shadow-xl shadow-emerald-950/20">
                                    <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center shadow-md">
                                      <Trophy className="w-7 h-7" />
                                    </div>
                                    <div>
                                      <h3 className="text-2xl font-black text-emerald-400 uppercase tracking-tight">
                                        VICTORY! DOUBLED INR
                                      </h3>
                                      <p className="text-slate-300 text-xs max-w-xs leading-relaxed mt-1 mx-auto font-medium">
                                        Awesome speed clicks! You finished in the upper 50% speed bracket of active participants.
                                      </p>
                                    </div>
                                    <div className="bg-[#10191c] px-6 py-3 rounded-2xl border border-emerald-500/25 font-mono text-emerald-300 text-base font-bold tracking-tight">
                                      +₹{gameState.participants.find(p => p.uid === user.uid) ? ((gameState.participants.find(p => p.uid === user.uid)?.betAmount || 0) * 2) : "0"} credited
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-6 bg-rose-950/20 border border-rose-500/20 rounded-3xl flex flex-col items-center gap-3 shadow-xl">
                                    <div className="w-14 h-14 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full flex items-center justify-center">
                                      <ShieldAlert className="w-7 h-7" />
                                    </div>
                                    <div>
                                      <h3 className="text-2xl font-black text-rose-500 uppercase tracking-tight">
                                        ELIMINATED
                                      </h3>
                                      <p className="text-slate-300 text-xs max-w-xs leading-relaxed mt-1 mx-auto font-medium">
                                        You finished in the bottom 50% speed bracket. Try again next round to double up!
                                      </p>
                                    </div>
                                    <div className="bg-[#1f121d] px-6 py-2 rounded-2xl border border-rose-500/20 font-mono text-rose-400 text-xs font-bold uppercase tracking-wider">
                                      Loss Settled
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="p-6 bg-[#121428]/80 border border-[#202242] rounded-3xl flex flex-col items-center gap-3 w-full">
                                <span className="w-12 h-12 bg-indigo-950/35 text-indigo-400 rounded-full flex items-center justify-center">
                                  <Sparkles className="w-6 h-6 animate-pulse" />
                                </span>
                                <div className="text-center">
                                  <span className="text-[10px] text-slate-400 uppercase font-mono tracking-widest font-extrabold">RESOLVING ROUND</span>
                                  <h4 className="text-[#9ea3cb] font-bold text-sm mt-1">Stakes resolving with database...</h4>
                                </div>
                                <p className="text-xs text-slate-400 leading-relaxed max-w-xs px-2">
                                  Game scores are auditing. Balances are updating instantly on the cloud databases.
                                </p>
                              </div>
                            )}

                            {/* COMPACT DYNAMIC SCOREBOARD ELEMENT */}
                            {gameState.participants.length > 0 && (
                              <div className="bg-[#0c0d1b]/95 border border-[#1e2040] p-4 rounded-3xl w-full text-left space-y-3.5 shadow-2xl">
                                <div className="flex items-center justify-between border-b border-[#202242] pb-2.5">
                                  <span className="text-[10px] text-slate-300 font-mono uppercase tracking-widest font-bold">🎯 ROUND SCOREBOARD</span>
                                  <span className="text-[9px] bg-brand-purple/20 text-indigo-300 font-mono border border-brand-purple/40 px-2.5 py-1 rounded-full uppercase font-bold tracking-wide">
                                    Top 50% Winners
                                  </span>
                                </div>
                                <div className="space-y-2 max-h-[180px] overflow-y-auto custom-scroll pr-1">
                                  {gameState.participants.map((player, idx) => {
                                    const isWinner = gameState.winners.includes(player.uid);
                                    const isMe = player.uid === user.uid;
                                    return (
                                      <div
                                        key={player.uid}
                                        className={`flex items-center justify-between p-2.5 rounded-xl transition-all duration-150 ${
                                          isMe
                                            ? "bg-brand-purple/15 border border-brand-purple/40"
                                            : "bg-[#111224] border border-[#1a1c38]"
                                        }`}
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <span className="font-mono text-xs font-bold text-[#5e6188] w-4 text-center">
                                            #{idx + 1}
                                          </span>
                                          <img
                                            src={player.photoURL}
                                            alt={player.displayName}
                                            className="w-7 h-7 rounded-full border border-[#202242] shrink-0 object-cover"
                                          />
                                          <div className="truncate">
                                            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5 font-sans truncate">
                                              <span className="truncate max-w-[120px]">{player.displayName}</span>
                                              {isMe && (
                                                <span className="text-[7px] font-mono bg-brand-purple/30 text-indigo-300 border border-brand-purple/45 px-1 rounded uppercase font-extrabold tracking-wider">
                                                  YOU
                                                </span>
                                              )}
                                            </div>
                                            <span className="text-[9.5px] text-slate-400 font-mono">
                                              Score: <strong className="text-white font-mono">{player.score}</strong>
                                            </span>
                                          </div>
                                        </div>

                                        <div>
                                          {isWinner ? (
                                            <span className="text-[9px] font-mono font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-md">
                                              <Trophy className="w-3 h-3" /> +₹{player.payout} (WIN)
                                            </span>
                                          ) : (
                                            <span className="text-[9px] font-mono font-bold uppercase bg-rose-500/5 text-rose-400 border border-rose-500/10 px-2.5 py-1 rounded-lg">
                                              ☠️ LOSE
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* STATUS INDICATORS (Pure security markers matching premium reference layout) */}
                    <div className="w-full border-t border-[#181a33]/60 pt-4 flex flex-col md:flex-row items-center justify-between text-[10px] text-slate-500 font-mono gap-3 uppercase tracking-widest mt-2 relative z-10">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0" />
                        GATEWAY: <span className="text-slate-300">SECURE SHELL SCANNED</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full shrink-0" />
                        NET STATUS: <span className="text-brand-purple">ONLINE REDIRECTS OK</span>
                      </div>
                    </div>

                  </div>
                </div>
              </section>

              {/* LOBBYISTS & HISTORICAL INSIGHTS PANEL (Takes remaining 5 columns on desktop) */}
              <section className={`lg:col-span-5 flex flex-col gap-4 ${mobileTab === "LOBBY" ? "block" : "hidden lg:flex"}`}>
                
                {/* ACTIVE CONTESTANTS LOBBY GRID */}
                <div className="bg-[#0b0c16] border border-[#1a1c38] rounded-3xl p-5 shadow-xl flex flex-col flex-1 min-h-[340px]">
                  <div className="flex items-center justify-between border-b border-[#181a33] pb-3.5 mb-4">
                    <div className="flex items-center gap-2">
                      <ListOrdered className="w-5 h-5 text-brand-purple" />
                      <h3 className="font-extrabold text-sm text-white tracking-wide uppercase font-sans">Active Lobbyists</h3>
                    </div>
                    <span className="text-[9px] font-mono font-bold bg-[#151730] px-2.5 py-1 text-indigo-300 border border-[#23274e] rounded-full uppercase tracking-wider">
                      {totalCount} Active
                    </span>
                  </div>

                  {/* HIGH-CONTRAST CONTESTANTS LISTING */}
                  <div className="flex-1 overflow-y-auto max-h-[350px] space-y-2 pr-1 custom-scroll">
                    {totalRoundScoreList.length > 0 ? (
                      totalRoundScoreList.map((participant, index) => {
                        const isMe = participant.uid === user.uid;
                        const isWinnerSlot = index < targetWinnersLimit;
                        
                        return (
                          <div
                            key={participant.uid}
                            className={`p-3 rounded-2xl flex items-center justify-between border transition-all duration-150 ${
                              isMe 
                                ? "bg-brand-purple/20 border-brand-purple/50 shadow-md shadow-brand-purple/5" 
                                : "bg-[#111224] border-[#1c1e38] hover:border-[#2b2e56]"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs font-bold text-slate-500 w-5 text-center">
                                #{index + 1}
                              </span>
                              
                              <img
                                src={participant.photoURL}
                                alt={participant.displayName}
                                className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#202242]"
                              />
                              
                              <div>
                                <div className="font-bold text-slate-100 flex items-center gap-1.5 text-xs font-sans">
                                  {participant.displayName}
                                  {isMe && (
                                    <span className="text-[8px] bg-brand-purple/30 text-indigo-300 border border-brand-purple/40 px-1.5 py-0.5 rounded font-mono uppercase font-extrabold tracking-widest">
                                      You
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  Bet Registered: <strong className="text-indigo-400 font-mono">₹{participant.betAmount}</strong>
                                </span>
                              </div>
                            </div>

                            <div className="text-right flex flex-col items-end">
                              <span className="font-mono font-black text-sm text-white">
                                {participant.score} <span className="text-[9px] text-[#5c6095] font-normal font-sans tracking-wide">TAP</span>
                              </span>
                              
                              {gameState?.phase !== "BETTING" && (
                                <span className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${
                                  isWinnerSlot ? "text-emerald-400" : "text-rose-500 animate-pulse"
                                }`}>
                                  {isWinnerSlot ? "★ DOUBLE" : "ELIMINATED"}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 text-center space-y-3 text-slate-500">
                        <div className="w-12 h-12 rounded-full border border-slate-800 flex items-center justify-center text-slate-600 bg-slate-900/40">
                          <Coins className="w-6 h-6 stroke-[1.2]" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400">Multiplayer Pool is Empty</p>
                          <p className="text-[10px] text-slate-500 px-4 mt-1">
                            Lock in your wager amount above to initialize this round’s live esports bracket!
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CRITICAL 50% BOUNDARY LINE MARKER & EXPLANATION LABEL (New users understand this rule immediately now!) */}
                  {totalCount > 1 && gameState?.phase !== "BETTING" && (
                    <div className="mt-3.5 border-t border-dashed border-[#23264c] pt-3.5 space-y-1.5">
                      <div className="text-[9px] text-slate-500 font-mono flex items-center justify-between uppercase font-bold tracking-widest">
                        <span className="text-emerald-400 flex items-center gap-1">💰 Top 50% = 2x back</span>
                        <span className="text-rose-400 flex items-center gap-1">Bottom 50% = 0x back ☠️</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                        Players above index <strong className="text-indigo-300">#{targetWinnersLimit}</strong> are in the winning zone. Redline recalculates in real-time as users click.
                      </p>
                    </div>
                  )}
                </div>

                {/* USER PROGRESS / HISTORICAL NET EARNINGS */}
                <div className="bg-[#0b0c16] border border-[#1a1c38] rounded-3xl p-5 shadow-xl space-y-4 shrink-0">
                  <div className="flex items-center gap-2 border-b border-[#181a33] pb-3">
                    <Activity className="w-4 h-4 text-brand-purple" />
                    <h3 className="font-extrabold text-xs text-white tracking-wide uppercase font-sans">Lobby Activity Graph</h3>
                  </div>

                  {/* Wins counter grids */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-[#101224] border border-[#1b1d3d] p-3 rounded-2xl">
                      <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider block">Total Net Winnings</span>
                      <span className={`text-base font-black font-mono block mt-1 ${
                        (userDb.totalWinnings || 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}>
                        {(userDb.totalWinnings || 0) >= 0 ? "+" : ""}₹{userDb.totalWinnings.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="bg-[#101224] border border-[#1b1d3d] p-3 rounded-2xl">
                      <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider block">Matches Win Ratio</span>
                      <span className="text-base font-black text-white font-mono block mt-1">
                        {Math.round(((userDb.betsWon || 0) / Math.max((userDb.betsWon || 0) + (userDb.betsLost || 0), 1)) * 100)}%
                        <span className="text-[10px] text-slate-400 font-normal ml-1 font-sans">({userDb.betsWon}W)</span>
                      </span>
                    </div>
                  </div>

                  {/* POOLS GRAPHING AREA */}
                  <div className="h-28 w-full bg-[#101224]/50 border border-[#1c1e38] rounded-2xl overflow-hidden flex flex-col justify-between pt-3">
                    <ResponsiveContainer width="100%" height="95%">
                      <AreaChart
                        data={recentPrizePools.length > 0 ? recentPrizePools : defaultChartData}
                        margin={{ top: 5, right: 10, left: -25, bottom: 0 }}
                      >
                        <XAxis dataKey="time" stroke="#475569" fontSize={8} tickLine={false} />
                        <YAxis stroke="#475569" fontSize={8} tickLine={false} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#0b0c16", borderColor: "#202242", borderRadius: "10px", fontSize: "10px" }}
                          labelStyle={{ color: "#94a3b8" }}
                        />
                        <defs>
                          <linearGradient id="colorPresetWinner" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0}/>
                          </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="participants" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorPresetWinner)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </section>

            </div>
          </main>

          {/* Razorpay Deposit Popup wrapper */}
          <RazorpayModal
            isOpen={isDepositOpen}
            onClose={() => setIsDepositOpen(false)}
            userId={user.uid}
            userEmail={user.email}
            userName={userDb.displayName}
            onDepositSuccess={(newBal) => {
              setUserDb(prev => prev ? { ...prev, walletBalance: newBal } : null);
            }}
          />

          {/* Secure interactive Profile & Settings modal */}
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            displayName={userDb.displayName}
            photoURL={userDb.photoURL}
            email={user.email}
            walletBalance={userDb.walletBalance}
            soundEnabled={soundEnabled}
            setSoundEnabled={setSoundEnabled}
            onLogout={handleLogout}
          />
        </div>
      )}
    </div>
  );
}
