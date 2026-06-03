"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Check,
  CreditCard,
  Zap,
  Crown,
  Star,
  Loader2,
  AlertCircle,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const LISTENER_PLANS = [
  {
    key: "free",
    name: "Free",
    price: "Rp 0",
    period: "",
    icon: Star,
    color: "#666",
    features: [
      "Browse all content",
      "Standard quality",
      "Ad-supported",
      "Basic playlists",
    ],
  },
  {
    key: "listener_weekly",
    name: "Premium Weekly",
    price: "Rp 15.000",
    period: "/ week",
    icon: Zap,
    color: "#3b82f6",
    features: [
      "Ad-free streaming",
      "HD quality",
      "Unlimited downloads",
      "All listener features",
    ],
    highlight: false,
  },
  {
    key: "listener_monthly",
    name: "Premium Monthly",
    price: "Rp 49.000",
    period: "/ month",
    icon: Star,
    color: "#8b5cf6",
    features: [
      "Everything in Weekly",
      "4K video quality",
      "Priority access",
      "Cross-device sync",
    ],
    highlight: true,
  },
  {
    key: "listener_yearly",
    name: "Premium Yearly",
    price: "Rp 399.000",
    period: "/ year",
    icon: Crown,
    color: "#f59e0b",
    savings: "Save 32%",
    features: [
      "Everything in Monthly",
      "Family sharing (up to 5)",
      "Early access features",
      "1 month free",
    ],
    highlight: false,
  },
];

const CREATOR_PLANS = [
  {
    key: "creator_weekly",
    name: "Creator Weekly",
    price: "Rp 35.000",
    period: "/ week",
    icon: Zap,
    color: "#E50914",
    features: [
      "Upload audio & video",
      "Go live — music & video",
      "Basic analytics",
      "Pending review uploads",
    ],
  },
  {
    key: "creator_monthly",
    name: "Creator Monthly",
    price: "Rp 99.000",
    period: "/ month",
    icon: Star,
    color: "#E50914",
    highlight: true,
    features: [
      "Everything in Weekly",
      "Priority moderation",
      "Advanced analytics",
      "Creator badge",
    ],
  },
  {
    key: "creator_yearly",
    name: "Creator Yearly",
    price: "Rp 799.000",
    period: "/ year",
    icon: Crown,
    color: "#E50914",
    savings: "Save 33%",
    features: [
      "Everything in Monthly",
      "Dedicated support",
      "Featured placement",
      "Revenue sharing (beta)",
    ],
  },
];

const PlanCard = ({ plan, isActive, onSelect, loading }) => {
  const Icon = plan.icon;
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`relative rounded-2xl border p-6 flex flex-col transition-all ${
        plan.highlight
          ? "border-[#E50914] bg-gradient-to-b from-[#E50914]/5 to-[#1f1f1f] shadow-[0_0_30px_rgba(229,9,20,0.15)]"
          : isActive
            ? "border-green-500/50 bg-[#0a2a0a]"
            : "border-[#333] bg-[#1f1f1f] hover:border-[#555]"
      }`}
    >
      {plan.highlight && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#E50914] text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
          Most Popular
        </div>
      )}
      {plan.savings && (
        <div className="absolute -top-3 right-4 bg-green-500 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
          {plan.savings}
        </div>
      )}
      {isActive && (
        <div className="absolute -top-3 left-4 bg-green-500 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1">
          <Check size={10} /> Active
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${plan.color}20` }}
        >
          <Icon size={20} style={{ color: plan.color }} />
        </div>
        <div>
          <h3 className="font-black text-white text-sm uppercase tracking-tight">
            {plan.name}
          </h3>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex items-end gap-1">
          <span className="text-3xl font-black text-white">{plan.price}</span>
          {plan.period && (
            <span className="text-[#666] text-sm mb-1">{plan.period}</span>
          )}
        </div>
      </div>

      <ul className="space-y-3 mb-8 flex-1">
        {plan.features.map((f, i) => (
          <li key={i} className="flex items-start gap-3 text-sm">
            <Check size={14} className="text-green-400 flex-shrink-0 mt-0.5" />
            <span className="text-[#B3B3B3]">{f}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={() => onSelect(plan.key)}
        disabled={loading || isActive}
        className={`w-full py-3 rounded-xl font-black text-sm uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${
          isActive
            ? "bg-green-500/20 text-green-400 border border-green-500/30 cursor-default"
            : plan.highlight
              ? "bg-[#E50914] text-white hover:bg-[#f40a16] shadow-lg"
              : "bg-[#252525] text-white hover:bg-[#333] border border-[#333]"
        }`}
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : isActive ? (
          <>
            <Check size={14} /> Current Plan
          </>
        ) : (
          "Subscribe"
        )}
      </button>
    </motion.div>
  );
};

export default function SubscriptionPage() {
  const { data: user, refetch: refetchUser } = useStreamyUser();
  const [tab, setTab] = useState("listener");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const qc = useQueryClient();

  const { data: subData } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: async () => {
      const res = await fetch("/api/subscription");
      if (!res.ok) return { subscriptions: [], activeSub: null };
      return res.json();
    },
    enabled: !!user,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (planKey) => {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      return data;
    },
    onSuccess: (data) => {
      setSuccessMsg(
        `Successfully subscribed to ${data.subscription?.plan_name || "plan"}!`,
      );
      setErrorMsg("");
      qc.invalidateQueries({ queryKey: ["my-subscription"] });
      refetchUser();
      setTimeout(() => setSuccessMsg(""), 4000);
    },
    onError: (err) => {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(""), 4000);
    },
  });

  const activeSub = subData?.activeSub;
  const plans = tab === "creator" ? CREATOR_PLANS : LISTENER_PLANS;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <CreditCard size={48} className="mx-auto text-[#333] mb-4" />
          <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase mb-4">
            Sign in to manage subscriptions
          </h2>
          <a
            href="/account/signin"
            className="bg-[#E50914] text-white px-8 py-3 rounded-lg font-black text-sm"
          >
            SIGN IN
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-4">
          <CreditCard size={28} className="text-[#E50914]" />
          <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase">
            Subscription
          </h1>
        </div>
        <p className="text-[#B3B3B3] max-w-xl mx-auto text-sm leading-relaxed">
          Choose the plan that fits your lifestyle. Listeners get premium
          streaming, Creators get upload and live broadcast access.
        </p>
      </div>

      {/* Messages */}
      {successMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xl mx-auto mb-6 bg-green-500/10 border border-green-500/30 text-green-400 px-5 py-4 rounded-xl text-sm font-bold flex items-center gap-3"
        >
          <Check size={16} /> {successMsg}
        </motion.div>
      )}
      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xl mx-auto mb-6 bg-[#E50914]/10 border border-[#E50914]/30 text-[#E50914] px-5 py-4 rounded-xl text-sm font-bold flex items-center gap-3"
        >
          <AlertCircle size={16} /> {errorMsg}
        </motion.div>
      )}

      {/* Current plan */}
      {activeSub && (
        <div className="max-w-2xl mx-auto mb-8 bg-[#1a1a1a] border border-green-500/30 rounded-2xl p-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center">
              <Check size={18} className="text-green-400" />
            </div>
            <div>
              <p className="font-black text-white text-sm uppercase tracking-tight">
                Current Plan: {activeSub.plan_name}
              </p>
              <p className="text-xs text-[#666] mt-0.5">
                {activeSub.end_date
                  ? `Expires ${new Date(activeSub.end_date).toLocaleDateString("id-ID")}`
                  : "No expiry"}
                {" · "}
                {activeSub.role_type === "creator" ? "Creator" : "Listener"}{" "}
                plan
              </p>
            </div>
          </div>
          <span className="text-[9px] font-black bg-green-500/15 text-green-400 border border-green-500/30 px-3 py-1.5 rounded-full uppercase tracking-widest">
            Active
          </span>
        </div>
      )}

      {/* Tab */}
      <div className="flex justify-center mb-10">
        <div className="bg-[#1f1f1f] border border-[#333] rounded-2xl p-1.5 flex gap-2">
          <button
            onClick={() => setTab("listener")}
            className={`px-8 py-3 rounded-xl font-black text-sm uppercase tracking-widest transition-all ${tab === "listener" ? "bg-[#E50914] text-white shadow-lg" : "text-[#666] hover:text-white"}`}
          >
            Listener Plans
          </button>
          <button
            onClick={() => setTab("creator")}
            className={`px-8 py-3 rounded-xl font-black text-sm uppercase tracking-widest transition-all ${tab === "creator" ? "bg-[#E50914] text-white shadow-lg" : "text-[#666] hover:text-white"}`}
          >
            Creator Plans
          </button>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
        {plans.map((plan) => (
          <PlanCard
            key={plan.key}
            plan={plan}
            isActive={activeSub?.plan === plan.key}
            onSelect={(key) => purchaseMutation.mutate(key)}
            loading={purchaseMutation.isPending}
          />
        ))}
      </div>

      <p className="text-center text-[#444] text-xs mt-12">
        This is a prototype. No real payment is processed. Subscriptions are
        simulated for demo purposes.
      </p>
    </div>
  );
}
