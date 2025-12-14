import React, { useMemo, useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import { Check, X, Star, Zap, Info, ShieldCheck } from 'lucide-react';
import PayPalButtonWrapper from './PayPalButtonWrapper';
import { useAuth } from '../hooks/useAuth';
import { useAppState } from '../hooks/useAppState';
import { PricingTier } from '../types';

interface PackagesPageProps {
  onNavigate: (path: string) => void;
}

const INR_TO_USD_RATE = 0.012;
const USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const formatUsd = (value: number) => USD_FORMATTER.format(value);

const convertInrToUsd = (amountInInr: number): number =>
  Number((amountInInr * INR_TO_USD_RATE).toFixed(2));

interface SelectedPlan {
  name: string;
  priceUsd: number;
  tier: PricingTier;
}

const PackagesPage: React.FC<PackagesPageProps> = ({ onNavigate }) => {
  const { user, loginWithGoogle } = useAuth();
  const { tierPricing } = useAppState();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlan | null>(null);

  const planPrices = useMemo(() => ({
    pro: convertInrToUsd(tierPricing.pro),
    elite: convertInrToUsd(tierPricing.elite),
  }), [tierPricing]);

  const handlePlanSelect = (planName: string, priceUsd: number, tier: PricingTier) => {
    if (!user) {
      // Force login before payment
      loginWithGoogle();
      return;
    }
    setSelectedPlan({ name: planName, priceUsd, tier });
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = (details: any) => {
    console.log("Payment Successful:", details);
    alert(`Payment successful! Welcome to ${selectedPlan?.name}.`);
    setShowPaymentModal(false);
    // TODO: Update user role in Firestore here
  };

  const handlePaymentError = (err: any) => {
    alert("Payment failed or cancelled.");
    console.error(err);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col">
      <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />

      <main className="flex-grow container mx-auto px-4 py-12 md:py-20">
        <div className="text-center mb-16 space-y-4">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Choose Your <span className="text-cyan-400">Style Journey</span>
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Unlock advanced AI features, higher resolution, and exclusive community access.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto items-stretch">

          {/* Card 1: Explorer (Free) */}
          <div className="relative rounded-2xl border border-slate-700 bg-slate-800/50 p-8 flex flex-col hover:border-slate-600 transition-colors">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-slate-200">Explorer</h3>
              <div className="mt-4 flex items-baseline">
                <span className="text-4xl font-bold text-white">$0</span>
                <span className="ml-2 text-slate-500">/ forever</span>
              </div>
              <p className="mt-2 text-sm text-slate-400">Perfect for casual style testing.</p>
            </div>

            <ul className="space-y-4 mb-8 flex-1">
              <FeatureItem icon={<Check className="w-5 h-5 text-emerald-400" />} text="Instant Face Shape Analysis" />
              <FeatureItem icon={<Check className="w-5 h-5 text-emerald-400" />} text="Library Access (500+ Styles)" />
              <FeatureItem icon={<Check className="w-5 h-5 text-emerald-400" />} text="Battle Mode: 3 Rounds/Day" />
              <FeatureItem icon={<X className="w-5 h-5 text-slate-500" />} text="No AI Generation" muted />
              <FeatureItem icon={<X className="w-5 h-5 text-slate-500" />} text="Watermarked Downloads" muted />
            </ul>

            <button
              disabled
              className="w-full py-3 px-4 rounded-lg border border-slate-700 text-slate-500 font-medium cursor-not-allowed bg-slate-800/50"
            >
              Current Plan
            </button>
          </div>

          {/* Card 2: Style Icon (Highlighted) */}
          <div className="relative rounded-2xl border-2 border-cyan-400 bg-slate-900/80 p-8 flex flex-col shadow-[0_0_30px_rgba(34,211,238,0.15)] transform scale-105 z-10">
            <div className="absolute top-0 right-0 -mt-3 -mr-3 bg-cyan-400 text-slate-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
              Most Popular
            </div>
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-cyan-400 flex items-center gap-2">
                Style Icon <Zap className="w-4 h-4 fill-current" />
              </h3>
              <div className="mt-4 flex items-baseline">
                <span className="text-5xl font-bold text-white">{formatUsd(planPrices.pro)}</span>
                <span className="ml-2 text-slate-400">/ month</span>
              </div>
              <p className="mt-2 text-sm text-cyan-100/80">Everything you need to find your look.</p>
            </div>

            <ul className="space-y-4 mb-8 flex-1">
              <FeatureItem icon={<Check className="w-5 h-5 text-cyan-400" />} text="Everything in Explorer" highlight />
              <FeatureItem icon={<Check className="w-5 h-5 text-cyan-400" />} text="Unlimited Hybrid Battles" highlight />
              <FeatureItem icon={<Check className="w-5 h-5 text-cyan-400" />} text="Ask Your Stylist (Gemini Chat)" highlight />
              <FeatureItem icon={<Check className="w-5 h-5 text-cyan-400" />} text="10 Custom AI Generations/day" highlight />
              <FeatureItem icon={<Check className="w-5 h-5 text-cyan-400" />} text="No Watermarks" highlight />
              <FeatureItem icon={<Check className="w-5 h-5 text-cyan-400" />} text="Virtual Closet (50 Looks)" highlight />
            </ul>

            <button
              onClick={() => handlePlanSelect('Style Icon', planPrices.pro, 'pro')}
              className="w-full py-3 px-4 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-900 font-bold transition-all shadow-[0_0_15px_rgba(34,211,238,0.4)] hover:shadow-[0_0_25px_rgba(34,211,238,0.6)]"
            >
              Start Free Trial
            </button>
          </div>

          {/* Card 3: Visionary (Pro) */}
          <div className="relative rounded-2xl border border-amber-400 bg-slate-800/50 p-8 flex flex-col hover:shadow-[0_0_20px_rgba(251,191,36,0.1)] transition-all">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-amber-400 flex items-center gap-2">
                Visionary <Star className="w-4 h-4 fill-current" />
              </h3>
              <div className="mt-4 flex items-baseline">
                <span className="text-4xl font-bold text-white">{formatUsd(planPrices.elite)}</span>
                <span className="ml-2 text-slate-500">/ month</span>
              </div>
              <p className="mt-2 text-sm text-amber-100/70">For the truly style obsessed.</p>
            </div>

            <ul className="space-y-4 mb-8 flex-1">
              <FeatureItem icon={<Check className="w-5 h-5 text-amber-400" />} text="Everything in Style Icon" />
              <FeatureItem icon={<Check className="w-5 h-5 text-amber-400" />} text="Video Reveal (Before/After)" />
              <FeatureItem icon={<Check className="w-5 h-5 text-amber-400" />} text="4K Upscaling (Print Quality)" />
              <FeatureItem icon={<Check className="w-5 h-5 text-amber-400" />} text="Priority Processing" />
              <FeatureItem icon={<Check className="w-5 h-5 text-amber-400" />} text="Multi-Face Profiles (5 Users)" />
            </ul>

            <button
              onClick={() => handlePlanSelect('Visionary', planPrices.elite, 'elite')}
              className="w-full py-3 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold transition-colors shadow-lg shadow-amber-900/20"
            >
              Get Pro Access
            </button>
          </div>

        </div>
      </main>

      <Footer onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />

      {/* Payment Modal */}
      {showPaymentModal && selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-8 relative shadow-2xl animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Secure Checkout</h2>
                <p className="text-slate-500 text-sm mt-1">Complete your subscription to start.</p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-semibold text-slate-700">{selectedPlan.name} Plan</span>
                  <span className="font-bold text-slate-900">{formatUsd(selectedPlan.priceUsd)}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-green-600 bg-green-100 px-2 py-1 rounded w-fit mx-auto">
                  <ShieldCheck className="w-3 h-3" /> SSL Encrypted Payment
                </div>
              </div>

              <div className="min-h-[150px]">
                <PayPalButtonWrapper
                  amount={selectedPlan.priceUsd.toFixed(2)}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              </div>

              <p className="text-xs text-slate-400">
                By clicking above, you agree to our Terms of Service.
                <br />
                (Sandbox Mode: Use a test account to verify)
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const FeatureItem: React.FC<{ icon: React.ReactNode; text: string; muted?: boolean; highlight?: boolean }> = ({ icon, text, muted, highlight }) => (
  <li className={`flex items-start gap-3 ${muted ? 'opacity-50' : 'opacity-100'}`}>
    <div className="mt-1 flex-shrink-0">{icon}</div>
    <span className={`text-sm ${highlight ? 'text-slate-200 font-medium' : 'text-slate-300'}`}>{text}</span>
  </li>
);

export default PackagesPage;



