import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ShieldAlert, CheckCircle2, ShieldCheck, Wallet, Sparkles, CreditCard } from "lucide-react";

interface RazorpayModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userEmail: string;
  userName: string;
  onDepositSuccess: (newBalance: number) => void;
}

export default function RazorpayModal({
  isOpen,
  onClose,
  userId,
  userEmail,
  userName,
  onDepositSuccess,
}: RazorpayModalProps) {
  const [amount, setAmount] = useState<string>("500");
  const [billingName, setBillingName] = useState(userName || "");
  const [billingEmail, setBillingEmail] = useState(userEmail || "");
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<"INPUT" | "SECURE_GATEWAY" | "SUCCESS">("INPUT");
  const [paymentId, setPaymentId] = useState("");

  useEffect(() => {
    if (userName) setBillingName(userName);
    if (userEmail) setBillingEmail(userEmail);
  }, [userName, userEmail]);

  const handleDeposit = async () => {
    const numAmt = Number(amount);
    if (isNaN(numAmt) || numAmt < 1) {
      alert("Minimum deposit amount is ₹1.");
      return;
    }

    setIsProcessing(true);
    setStep("SECURE_GATEWAY");

    try {
      // 1. Fetch current order config to see if we are in Mock or Real mode
      const configRes = await fetch("/api/payment/config");
      const config = await configRes.json();

      // 2. Create the order on the backend
      const orderRes = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numAmt,
          userId
        })
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok || !orderData.success) {
        throw new Error(orderData.error || "Failed to initiate payment gateway.");
      }

      if (orderData.isMock) {
        // Run Sandbox Interactive Simulation (high-fidelity mock experience)
        setTimeout(async () => {
          try {
            const response = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                userId,
                amount: numAmt,
                name: billingName,
                email: billingEmail,
                isMock: true
              }),
            });

            if (response.ok) {
              const data = await response.json();
              setPaymentId(data.razorpayId);
              onDepositSuccess(data.newBalance);
              setStep("SUCCESS");
              playSuccessSound();
            } else {
              alert("Recharge failed on local simulation database.");
              setStep("INPUT");
            }
          } catch (err) {
            console.error("Simulation verify error:", err);
            setStep("INPUT");
          } finally {
            setIsProcessing(false);
          }
        }, 2200);
      } else {
        // Real Live Razorpay Gateway Integration!!
        // Dynamically load script if it does not exist
        if (!(window as any).Razorpay) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Could not load Razorpay SDK script."));
            document.body.appendChild(script);
          });
        }

        const options = {
          key: orderData.keyId, // rzp_live_... or rzp_test_...
          amount: orderData.amount, // in paise
          currency: orderData.currency || "INR",
          name: "Slopes Sports Arena",
          description: `Deposit ₹${numAmt} Funds`,
          order_id: orderData.orderId,
          prefill: {
            name: billingName,
            email: billingEmail
          },
          theme: {
            color: "#8b5cf6"
          },
          handler: async function (response: any) {
            setIsProcessing(true);
            setStep("SECURE_GATEWAY");

            try {
              const verifyRes = await fetch("/api/payment/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  userId,
                  amount: numAmt,
                  name: billingName,
                  email: billingEmail,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpaySignature: response.razorpay_signature,
                  isMock: false
                })
              });

              if (verifyRes.ok) {
                const data = await verifyRes.json();
                setPaymentId(data.razorpayId);
                onDepositSuccess(data.newBalance);
                setStep("SUCCESS");
                playSuccessSound();
              } else {
                const errorData = await verifyRes.json();
                alert(`Payment verification failed: ${errorData.error}`);
                setStep("INPUT");
              }
            } catch (err: any) {
              console.error("Payment verify error:", err);
              alert("Network error confirming payment signature verification.");
              setStep("INPUT");
            } finally {
              setIsProcessing(false);
            }
          },
          modal: {
            ondismiss: function () {
              setStep("INPUT");
              setIsProcessing(false);
            }
          }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      }
    } catch (err: any) {
      console.error("Razorpay initiation error:", err);
      alert(`Could not complete payment: ${err.message || err}`);
      setStep("INPUT");
      setIsProcessing(false);
    }
  };

  const playSuccessSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.frequency.setValueAtTime(880, ctx.currentTime);
        gain2.gain.setValueAtTime(0.05, ctx.currentTime);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.3);
      }, 150);
    } catch (audioErr) {}
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-brand-card w-full max-w-md border border-brand-card-light rounded-3xl overflow-hidden glow-purple relative"
        >
          {/* Header */}
          <div className="p-5 border-b border-brand-card-light flex items-center justify-between bg-brand-card-light/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-brand-purple/10 text-brand-purple rounded-xl border border-brand-purple/25">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white tracking-tight">Deposit Funds</h3>
                <span className="text-xs text-slate-400">Razorpay Secured Gateway</span>
              </div>
            </div>
            {step !== "SECURE_GATEWAY" && (
              <button
                onClick={onClose}
                className="p-1 px-2.5 rounded-lg text-slate-400 hover:text-white bg-slate-800/10 hover:bg-slate-800 border border-slate-700/50"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Body */}
          <div className="p-6">
            {step === "INPUT" && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                    Enter Custom Amount (INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-brand-card-light text-white text-3xl font-extrabold pl-10 pr-4 py-3.5 rounded-2xl border border-brand-card-light focus:outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple tracking-tight [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </div>

                {/* Amount presets */}
                <div className="grid grid-cols-4 gap-2">
                  {["100", "500", "1000", "2000"].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setAmount(preset)}
                      className={`py-2 rounded-xl text-sm font-semibold transition border ${
                        amount === preset
                          ? "bg-brand-purple text-white border-brand-purple glow-purple"
                          : "bg-brand-card-light/50 text-slate-300 border-brand-card-light hover:bg-brand-card-light"
                      }`}
                    >
                      +₹{preset}
                    </button>
                  ))}
                </div>

                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Billing Name</label>
                    <input
                      type="text"
                      value={billingName}
                      onChange={(e) => setBillingName(e.target.value)}
                      className="w-full bg-brand-card-light text-slate-200 text-sm p-3 rounded-xl border border-brand-card-light focus:outline-none focus:border-brand-purple"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Billing Email</label>
                    <input
                      type="email"
                      value={billingEmail}
                      onChange={(e) => setBillingEmail(e.target.value)}
                      className="w-full bg-brand-card-light text-slate-200 text-sm p-3 rounded-xl border border-brand-card-light focus:outline-none focus:border-brand-purple"
                    />
                  </div>
                </div>

                <div className="bg-emerald-950/20 border border-emerald-900/40 p-3.5 rounded-2xl flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-emerald-400/90 leading-relaxed font-medium">
                    This is a secure 256-bit encrypted Razorpay payment container. Your billing details are managed in test mode.
                  </p>
                </div>

                <button
                  onClick={handleDeposit}
                  disabled={!amount || Number(amount) < 1}
                  className="w-full bg-brand-purple hover:bg-brand-purple/95 active:scale-98 text-white font-bold py-4 px-6 rounded-2xl transition flex items-center justify-center gap-2 bg-gradient-to-r from-brand-purple to-brand-accent glow-purple disabled:opacity-50"
                >
                  <Wallet className="w-5 h-5" />
                  Proceed with Razorpay (₹{amount})
                </button>
              </div>
            )}

            {step === "SECURE_GATEWAY" && (
              <div className="flex flex-col items-center justify-center py-10 space-y-6">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-brand-purple/20 border-t-brand-purple rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <img
                      src="https://cdn.razorpay.com/static/assets/logo/payment.svg"
                      alt="Secured"
                      className="w-10 h-10 grayscale invert filter"
                    />
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <h4 className="font-bold text-white text-lg">Razorpay Checkout Loading...</h4>
                  <p className="text-xs text-slate-400 px-6 leading-relaxed">
                    Connecting securely to Razorpay server engine. Please do not close, refresh, or hit back.
                  </p>
                </div>
                <div className="text-xs font-mono bg-brand-card-light py-2 px-4 rounded-lg text-brand-purple border border-brand-purple/20 flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
                  ENCRYPTED INTEGRATION ACTIVE
                </div>
              </div>
            )}

            {step === "SUCCESS" && (
              <div className="flex flex-col items-center justify-center py-6 space-y-6 text-center">
                <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-bold text-white text-xl">Payment Successful!</h4>
                  <p className="text-sm text-slate-400">
                    Your balance was topped up by <span className="font-bold text-white">₹{amount}</span>.
                  </p>
                </div>

                <div className="w-full bg-brand-card-light border border-brand-card-light rounded-2xl p-4 text-left space-y-2 font-mono text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Merchant:</span>
                    <span className="text-white font-semibold">Slop Esports</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Payment ID:</span>
                    <span className="text-brand-purple font-semibold">{paymentId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Method:</span>
                    <span>UPI (GPAY/PhonePe)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status:</span>
                    <span className="text-emerald-400 font-semibold uppercase">CAPTURED</span>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="w-full bg-slate-800 hover:bg-slate-750 text-white font-semibold py-3 px-6 rounded-xl transition"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
