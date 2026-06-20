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
  setDoc,
  disableNetwork,
  terminate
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

export const authSlides = [
  {
    title: "Double Your Chips,",
    colored: "Rule The Arena.",
    desc: "Connect instantly to India’s live rapid-response lobby."
  },
  {
    title: "Aim and Tap,",
    colored: "Win The Multiplier.",
    desc: "Test your skill accuracy inside the synced esports suite."
  },
  {
    title: "Play Fairly,",
    colored: "Double Your Stake.",
    desc: "Track real-time matches securely with low latency."
  }
];

export default function App() {
  // Navigation & Screen status
  const [screen, setScreen] = useState<"SPLASH" | "AUTH" | "DASHBOARD">("SPLASH");
  const [loadingUser, setLoadingUser] = useState(true);
  
  // Carousel slide state
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (screen !== "AUTH") return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % authSlides.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [screen]);
  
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

  // Splash timeout and proactive DB quota health checking of backup sync modes
  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | null = null;

    // Check if Firestore quota has been exceeded or if fallback mode is active on the server
    fetch("/api/health")
      .then((res) => {
        if (res.ok) {
          return res.json();
        }
        throw new Error("Local server health check failure");
      })
      .then((data) => {
        if (!active) return false;
        if (data.databaseQuotaExhausted) {
          console.warn("[App Init] Server reported database quota limit reached. Enabling memory synchronizer fallback immediately.");
          setFallbackMode(true);
          return true; // isQuotaExhausted
        }
        return false;
      })
      .catch((err) => {
        console.warn("[App Init] Couldn't check database health, defaulting to active check:", err);
        return false;
      })
      .then((isQuotaExhausted) => {
        if (!active) return;

        // Set a brief delay for splash smooth entrance
        setTimeout(() => {
          if (!active) return;
          
          unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
            setLoadingUser(true);
            const isFallback = isQuotaExhausted || fallbackMode;

            if (currentUser) {
              setUser(currentUser);
              await handleUserRegistrationAndSync(currentUser, isFallback);
              setScreen("DASHBOARD");
            } else {
              // If no active Firebase user, check local storage for guest
              const cachedGuest = localStorage.getItem("slop_guest_user");
              if (cachedGuest) {
                const parsed = JSON.parse(cachedGuest);
                setUser(parsed);
                await handleUserRegistrationAndSync(parsed, isFallback);
                setScreen("DASHBOARD");
              } else {
                setScreen("AUTH");
              }
            }
            setLoadingUser(false);
          });
        }, 1200);
      });

    return () => {
      active = false;
      if (unsubscribeAuth) {
        unsubscribeAuth();
      }
    };
  }, []);

  // Immediate initial load of game state on page startup from local server memory to ensure 0s visual lag
  useEffect(() => {
    const fetchInitialState = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          const serverData = await res.json();
          const state: GameState = {
            roundId: serverData.roundId,
            phase: serverData.phase,
            timeLeft: serverData.timeLeft,
            prizePool: serverData.prizePool,
            participants: serverData.participants,
            winners: serverData.winners,
            losers: serverData.losers
          };
          setGameState(state);
          
          if (serverData.databaseQuotaExhausted) {
            console.warn("[Initial Load] Server database quota is exhausted. Activating high-speed fallback immediately.");
            setFallbackMode(true);
          }
        }
      } catch (err) {
        console.warn("[Initial Load] Immediate status query failed, engagement watchdogs active:", err);
      }
    };
    fetchInitialState();
  }, []);

  // Sync general current game state in Firestore
  useEffect(() => {
    if (fallbackMode) return;
    const docRef = doc(db, "game_state", "current");
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as GameState;
        setGameState(data);
      }
    }, (error) => {
      console.warn("Firestore game state subscription failed (quota exceeded/offline fallback activated):", error);
      setFallbackMode(true);
    });

    return () => unsubscribe();
  }, [fallbackMode]);

  // Cleanly terminate Firestore local connection when fallbackMode activates under quota limit conditions
  useEffect(() => {
    if (fallbackMode) {
      const shutdownFirestoreClient = async () => {
        try {
          await disableNetwork(db);
          await terminate(db);
          console.log("[Client Quota Subsystem] Successfully disabled and terminated Firestore streaming transport on browser.");
        } catch (err) {
          console.warn("[Client Quota Subsystem] Connection cleanup non-blocking notice:", err);
        }
      };
      shutdownFirestoreClient();
    }
  }, [fallbackMode]);

  // Live Sync Watchdog to detect Firestore frozen states or quota limits and force failover automatically
  useEffect(() => {
    const checkStateResiliency = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          const serverData = await res.json();
          
          // 1. Force fallback mode if server database is exhausted
          if (serverData.databaseQuotaExhausted && !fallbackMode) {
            console.warn("[Resiliency Watchdog] Server database quota is exhausted. Forcing high-speed poller fallback.");
            setFallbackMode(true);
            return;
          }

          // 2. Detect silent Firestore snapshot listener freezing (e.g. no updates written/forwarded)
          if (!fallbackMode && gameState) {
            const serverTime = serverData.timeLeft;
            const clientTime = gameState.timeLeft;
            
            // If the live server time differs from the Firestore snapshot time by more than 2s (indicating a frozen listener)
            if (Math.abs(serverTime - clientTime) > 2) {
              console.warn("[Resiliency Watchdog] Firestore state sync is frozen or has drifted. Engaging fast poller.");
              setFallbackMode(true);
            }
          }
        }
      } catch (err) {
        console.warn("[Resiliency Watchdog] Health check fail:", err);
      }
    };

    const interval = setInterval(checkStateResiliency, 2000);
    return () => clearInterval(interval);
  }, [fallbackMode, gameState]);

  // Sync Recharts data points whenever gameState ticks (supports both Firestore and fallback modes)
  useEffect(() => {
    if (!gameState) return;
    if (gameState.phase === "PLAYING" && gameState.timeLeft % 5 === 0) {
      setRecentPrizePools(prev => {
        const timeLabel = `${30 - gameState.timeLeft}s`;
        if (prev.some(d => d.time === timeLabel)) return prev;
        
        const updated = [...prev, { time: timeLabel, prize: gameState.prizePool, participants: gameState.participants.length }];
        if (updated.length > 8) updated.shift();
        return updated;
      });
    } else if (gameState.phase !== "PLAYING" && recentPrizePools.length > 0) {
      // Clear charts after game ends/resets
      setRecentPrizePools([]);
    }
  }, [gameState?.timeLeft, gameState?.phase, gameState?.prizePool, gameState?.participants?.length, recentPrizePools.length]);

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
    }, 900); // Higher polling frequency (900ms) for high-frequency gaming action response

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
    if (!user || fallbackMode) return;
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
  }, [user, fallbackMode]);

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
  const handleUserRegistrationAndSync = async (usr: any, forceFallback?: boolean) => {
    try {
      if (fallbackMode || forceFallback) {
        throw new Error("Skipping getDoc/setDoc because fallback mode is active.");
      }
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
      console.warn("Firestore registration/fetch failed or bypassed, falling back to local server-side profile sync:", e);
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

  // Active high-speed tapping trigger
  const handleGameCoreTap = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!user || !gameState || gameState.phase !== "PLAYING") return;
    
    // Check if user has actually placed a bet
    const inGame = gameState.participants.some(p => p.uid === user.uid);
    if (!inGame) return;

    // Visual coordinates where click happened
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newTap = {
      id: tapIdCounter.current++,
      x,
      y
    };
    setTaps(prev => [...prev, newTap]);

    // Fast local optimistic update to prevent UI clicking latency
    const updatedParticipants = gameState.participants.map(p => {
      if (p.uid === user.uid) {
        return { ...p, score: p.score + 15 };
      }
      return p;
    });
    setGameState(prev => prev ? { ...prev, participants: updatedParticipants } : prev);

    // Hit combo progression tracking
    const nextCombo = circleCombo + 1;
    setCircleCombo(nextCombo);
    setLastHitStatus("HIT");
    
    // Play synthesis beep with rising pitch based on current combo
    playSynthesizerBeep(650 + Math.min(nextCombo * 15, 300), "triangle", 0.08);

    // Fire non-blocking increment score request: +15 in server
    try {
      fetch("/api/tap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });
    } catch (err) {}
  };

  // Reset circle combo on phase transitions
  useEffect(() => {
    if (gameState?.phase !== "PLAYING") {
      setCircleCombo(0);
      setLastHitStatus(null);
    }
  }, [gameState?.phase]);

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
            className="absolute inset-0 bg-[#07080f] flex flex-col items-center justify-center z-50 text-center px-4 overflow-hidden"
          >
            {/* Premium matching brand background gradients */}
            <div className="absolute top-0 inset-x-0 h-[65%] bg-gradient-to-b from-brand-purple/15 via-brand-accent/5 to-transparent pointer-events-none" />
            <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[120%] aspect-square rounded-full bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.25)_0%,rgba(99,102,241,0.05)_40%,transparent_75%)] blur-3xl pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.15)_0%,transparent_75%)] pointer-events-none" />
            
            <motion.div
              initial={{ filter: "blur(18px)", opacity: 0, scale: 0.94 }}
              animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
              className="relative z-10 flex items-center justify-center"
            >
              {/* Custom Animated Logo centering perfectly with floating animation */}
              <motion.div
                animate={{
                  y: [0, -5, 0],
                }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="relative flex items-center justify-center"
              >
                <svg
                  viewBox="0 0 100 100"
                  className="w-12 h-12 text-white filter drop-shadow-[0_0_8px_rgba(255,255,255,0.45)] relative z-10"
                >
                  <path
                    d="M 35,26 C 42,14 58,14 65,26 L 87,65 C 93,76 85,90 72,90 C 62,88 58,78 50,78 C 42,78 38,88 28,90 C 15,90 7,76 13,65 Z"
                    fill="currentColor"
                  />
                </svg>
              </motion.div>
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
            className="absolute inset-0 bg-[#07080f] flex flex-col justify-between p-6 z-40 overflow-y-auto select-none scrollbar-none"
          >
            {/* Premium backdrop mesh gradient with Purple/Violet theme */}
            <div className="absolute inset-0 bg-[#07080f]" />
            
            {/* Royal brand purple/indigo high-intensity radial mesh light at the top */}
            <div className="absolute top-0 inset-x-0 h-[65%] bg-gradient-to-b from-brand-purple/20 via-brand-accent/5 to-transparent pointer-events-none" />
            <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[120%] aspect-square rounded-full bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.35)_0%,rgba(99,102,241,0.08)_40%,transparent_75%)] blur-3xl pointer-events-none" />

            <div className="w-full max-w-sm mx-auto h-full flex flex-col justify-between relative z-10 py-4">
              
              {/* Clean top spacing instead of mock mobile status indicators */}
              <div className="h-4" />

              {/* BOTTOM HALF INFORMATION (Perfect left-aligned premium typography with brand purple) */}
              <div className="mt-auto mb-4 flex flex-col text-left">
                
                {/* Brand Identity Header: SLOP with custom delta logo in purple/white theme */}
                <div className="flex items-center gap-2 text-white/95 mt-10">
                  <svg
                     viewBox="0 0 100 100"
                     className="w-5 h-5 text-brand-purple filter drop-shadow-[0_0_5px_rgba(139,92,246,0.5)]"
                  >
                    <path
                      d="M 35,26 C 42,14 58,14 65,26 L 87,65 C 93,76 85,90 72,90 C 62,88 58,78 50,78 C 42,78 38,88 28,90 C 15,90 7,76 13,65 Z"
                      fill="currentColor"
                    />
                  </svg>
                  <span className="text-[10px] tracking-[0.2em] font-brand uppercase text-white font-bold select-none">
                    Slop
                  </span>
                </div>

                {/* Sliding Dynamic Carousel Area */}
                <div className="min-h-[145px] flex flex-col justify-end mt-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide}
                      initial={{ opacity: 0, x: 8, filter: "blur(4px)" }}
                      animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, x: -8, filter: "blur(4px)" }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="flex flex-col"
                    >
                      {/* Big Bold Headline with Brand Accent */}
                      <h1 className="text-[32px] sm:text-[36px] font-black tracking-tight text-white leading-[1.1] font-sans">
                        {authSlides[activeSlide].title} <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-purple to-brand-accent">
                          {authSlides[activeSlide].colored}
                        </span>
                      </h1>

                      {/* Slogan Description */}
                      <p className="text-slate-400 text-xs mt-2.5 leading-relaxed max-w-xs font-medium font-sans">
                        {authSlides[activeSlide].desc}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Left Aligned Sliders Indicators (Clickable Carousel dots) */}
                <div className="flex items-center gap-1.5 mt-5 justify-start">
                  <button
                    onClick={() => setActiveSlide(0)}
                    className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${activeSlide === 0 ? "w-8 bg-brand-purple" : "w-1.5 bg-white/20"}`}
                  />
                  <button
                    onClick={() => setActiveSlide(1)}
                    className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${activeSlide === 1 ? "w-8 bg-brand-purple" : "w-1.5 bg-white/20"}`}
                  />
                  <button
                    onClick={() => setActiveSlide(2)}
                    className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${activeSlide === 2 ? "w-8 bg-brand-purple" : "w-1.5 bg-white/20"}`}
                  />
                </div>

                {/* Button Controls Area */}
                <div className="w-full space-y-4 mt-7">
                  {/* Google Authenticator - styled precisely like the solid action button matching Zentra with a premium purple theme */}
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full bg-gradient-to-r from-brand-purple via-brand-purple/95 to-brand-accent hover:from-brand-accent hover:to-brand-purple text-white font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-3.5 transition-all duration-300 active:scale-[0.98] shadow-lg shadow-brand-purple/30 border border-white/10 hover:border-white/20 hover:shadow-brand-accent/30 cursor-pointer text-sm font-sans relative overflow-hidden"
                  >
                    <svg className="w-4.5 h-4.5 shrink-0 fill-current text-white" viewBox="0 0 24 24">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.62-.62-1.07-1.36-1.18-2.09z"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    Continue with Google
                  </button>

                  {/* Secondary/Skip Link button styled with absolute minimalism matching Zentra */}
                  <div className="flex justify-center w-full">
                    <button
                      onClick={handleDemoLogin}
                      className="text-white/40 hover:text-white/75 text-xs font-bold tracking-wider transition-colors duration-150 py-1 cursor-pointer font-sans"
                    >
                      Skip to Play as Guest
                    </button>
                  </div>
                </div>

              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Dashboard and Active Game Interface */}
      {screen === "DASHBOARD" && userDb && (
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Welcome Announcement & Bonus Promo Banner */}
          <div className="bg-[#0b0c16] border-b border-brand-purple/20 text-white/90 px-4 py-2 text-center text-[11px] sm:text-xs font-sans font-medium flex items-center justify-center gap-2 tracking-wide relative z-50">
            <span className="flex items-center gap-2 flex-wrap justify-center">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10b981]"></span>
              </span>
              <span>Welcome to SLOP! Your <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 mr-1 ml-0.5 shadow-sm font-mono">₹500 BONUS</span> is active.</span>
            </span>
          </div>

          {/* Confetti celebration shower if user actually finishes WINNER on current ended round */}
          {gameState?.phase === "ENDED" && gameState.winners.includes(user.uid) && (
            <Confetti />
          )}

          {/* HEADER NAV */}
          <nav className="bg-[#0b0c16]/90 border-b border-[#16182c] px-4 md:px-8 py-3 flex items-center justify-between sticky top-0 z-30 backdrop-blur-md">
            {/* BRAND LOGO */}
            <div className="flex items-center gap-2.5">
              <svg
                viewBox="0 0 100 100"
                className="w-6.5 h-6.5 text-white filter drop-shadow-[0_0_6px_rgba(255,255,255,0.45)] shrink-0"
              >
                <path
                  d="M 35,26 C 42,14 58,14 65,26 L 87,65 C 93,76 85,90 72,90 C 62,88 58,78 50,78 C 42,78 38,88 28,90 C 15,90 7,76 13,65 Z"
                  fill="currentColor"
                />
              </svg>
              <span className="text-lg tracking-[0.2em] font-brand uppercase leading-none select-none bg-clip-text text-transparent bg-gradient-to-r from-white to-white/95 font-bold">
                Slop
              </span>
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
          <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 flex flex-col items-center justify-center relative min-h-[calc(100vh-140px)] select-none">
            {/* Hologram ambient matrix grid lines */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(99,102,241,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="text-center z-10 space-y-4 max-w-md p-8"
            >
              <div className="inline-flex p-4 rounded-full bg-indigo-950/25 border border-indigo-500/20 text-indigo-400 shadow-xl shadow-indigo-950/30 animate-pulse">
                <Sparkles className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold tracking-wider text-white uppercase font-sans">
                  READY FOR NEW CHALLENGES
                </h2>
                <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-sm mx-auto">
                  Play Arena and Lobby Stats have been successfully cleared. Prepare yours with fresh interactive game modules!
                </p>
              </div>
            </motion.div>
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
