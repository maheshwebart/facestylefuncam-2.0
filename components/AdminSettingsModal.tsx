import React, { useState, useEffect } from 'react';
import CouponManagerModal from './CouponManagerModal';
import { useAppState } from '../hooks/useAppState';
import { PaymentSettings, SiteSettings, TierPricing } from '../types';

const GlobeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 9h18M3 15h18M12 3c-2.5 2.5-4 5.5-4 9s1.5 6.5 4 9c2.5-2.5 4-5.5 4-9s-1.5-6.5-4-9z" />
  </svg>
);

const CreditCardIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 10h18M7 15h2" />
  </svg>
);

const KeyIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M21 10a7 7 0 1 1-7-7 7 7 0 0 1 7 7z" />
    <path d="M10 17l-3 3m0-3l-3 3m9-8l4 4" />
  </svg>
);

const TicketIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v2a2 2 0 0 0 0 4v2a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-2a2 2 0 0 0 0-4z" />
    <path d="M10 6v12" />
  </svg>
);

const ChevronDownIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4.5 7.5l5.5 5 5.5-5" />
  </svg>
);

const CloseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M6 6l12 12M6 18L18 6" />
  </svg>
);

const DEFAULT_GUEST_CREDIT_SETTINGS = {
  initialCredits: 2,
  maxCredits: 3,
  dailyRefill: 1,
};

interface AdminSettingsModalProps {
  onClose: () => void;
}

const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({ onClose }) => {
  const {
    paymentSettings,
    updatePaymentSettings,
    siteSettings,
    updateSiteSettings,
    assignCreditsToEmail,
    tierPricing,
    updateTierPricing,
  } = useAppState();

  const [showCouponManager, setShowCouponManager] = useState(false);
  const [currentPaymentSettings, setCurrentPaymentSettings] = useState<PaymentSettings>(paymentSettings);
  const [currentSiteSettings, setCurrentSiteSettings] = useState<SiteSettings>(siteSettings);

  const mapGuestCreditsToDraft = (settings: SiteSettings) => ({
    initialCredits: String(settings.guestCredits?.initialCredits ?? DEFAULT_GUEST_CREDIT_SETTINGS.initialCredits),
    maxCredits: String(settings.guestCredits?.maxCredits ?? DEFAULT_GUEST_CREDIT_SETTINGS.maxCredits),
    dailyRefill: String(settings.guestCredits?.dailyRefill ?? DEFAULT_GUEST_CREDIT_SETTINGS.dailyRefill),
  });

  type GuestCreditsField = 'initialCredits' | 'maxCredits' | 'dailyRefill';

  const [guestCreditsDraft, setGuestCreditsDraft] = useState(mapGuestCreditsToDraft(siteSettings));
  const [guestCreditsError, setGuestCreditsError] = useState<string | null>(null);
  const [isSavingGuestCredits, setIsSavingGuestCredits] = useState(false);

  const [manualCreditEmail, setManualCreditEmail] = useState('');
  const [manualCreditAmount, setManualCreditAmount] = useState('');
  const [assignError, setAssignError] = useState<string | null>(null);
  const [isAssigningCredits, setIsAssigningCredits] = useState(false);
  const [tierPricingDraft, setTierPricingDraft] = useState<Record<keyof TierPricing, string>>({
    starter: String(tierPricing.starter),
    pro: String(tierPricing.pro),
    elite: String(tierPricing.elite),
  });
  const [tierPricingError, setTierPricingError] = useState<string | null>(null);
  const [isSavingTierPricing, setIsSavingTierPricing] = useState(false);

  useEffect(() => {
    setCurrentPaymentSettings(paymentSettings);
  }, [paymentSettings]);

  useEffect(() => {
    setCurrentSiteSettings(siteSettings);
    setGuestCreditsDraft(mapGuestCreditsToDraft(siteSettings));
    setGuestCreditsError(null);
  }, [siteSettings]);

  useEffect(() => {
    setTierPricingDraft({
      starter: String(tierPricing.starter),
      pro: String(tierPricing.pro),
      elite: String(tierPricing.elite),
    });
    setTierPricingError(null);
  }, [tierPricing]);

  const handlePaymentToggle = (key: keyof PaymentSettings) => {
    const previousSettings = { ...currentPaymentSettings };
    const newSettings = { ...currentPaymentSettings, [key]: !currentPaymentSettings[key] };
    setCurrentPaymentSettings(newSettings);
    updatePaymentSettings(newSettings).catch((error) => {
      console.error('Admin payment toggle failed:', error);
      setCurrentPaymentSettings(previousSettings);
    });
  };

  const handleEnvironmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const environment = e.target.value as 'test' | 'live';
    if (environment === currentPaymentSettings.environment) {
      return;
    }
    const previousSettings = { ...currentPaymentSettings };
    const newSettings = { ...currentPaymentSettings, environment };
    setCurrentPaymentSettings(newSettings);
    updatePaymentSettings(newSettings).catch((error) => {
      console.error('Admin environment change failed:', error);
      setCurrentPaymentSettings(previousSettings);
    });
  };

  const handleRazorpayKeyChange = (key: 'razorpayTestKeyId' | 'razorpayLiveKeyId') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCurrentPaymentSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleRazorpayKeyBlur = (key: 'razorpayTestKeyId' | 'razorpayLiveKeyId') => () => {
    const latestValue = (currentPaymentSettings[key] ?? '').trim();
    const existingValue = (paymentSettings[key] ?? '').trim();
    if (latestValue === existingValue) {
      return;
    }
    const nextSettings = { ...currentPaymentSettings, [key]: latestValue };
    setCurrentPaymentSettings(nextSettings);
    updatePaymentSettings(nextSettings).catch((error) => {
      console.error('Admin payment key update failed:', error);
      setCurrentPaymentSettings(paymentSettings);
    });
  };

  const handleSiteModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMode = e.target.value as 'live' | 'beta';
    const newSettings = { ...currentSiteSettings, siteMode: newMode };
    setCurrentSiteSettings(newSettings);
    updateSiteSettings(newSettings);
  };

  const handleGuestCreditsChange =
    (field: GuestCreditsField) => (event: React.ChangeEvent<HTMLInputElement>) => {
      const numericOnly = event.target.value.replace(/[^0-9]/g, '');
      setGuestCreditsDraft((prev) => ({ ...prev, [field]: numericOnly }));
      setGuestCreditsError(null);
    };

  const handleSaveGuestCredits = async () => {
    if (isSavingGuestCredits) {
      return;
    }
    const parseValue = (value: string) => (value.trim().length === 0 ? NaN : Number(value));
    const initial = parseValue(guestCreditsDraft.initialCredits);
    const max = parseValue(guestCreditsDraft.maxCredits);
    const daily = parseValue(guestCreditsDraft.dailyRefill);

    if (![initial, max, daily].every(Number.isFinite)) {
      setGuestCreditsError('Enter numeric values for all guest credit fields.');
      return;
    }
    if (initial < 0 || max < 0 || daily < 0) {
      setGuestCreditsError('Guest credit values cannot be negative.');
      return;
    }
    if (max < initial) {
      setGuestCreditsError('Max credits must be greater than or equal to initial credits.');
      return;
    }

    const nextGuestCredits = {
      initialCredits: initial,
      maxCredits: max,
      dailyRefill: daily,
    };

    const previousSettings = currentSiteSettings;
    const updatedSettings: SiteSettings = { ...currentSiteSettings, guestCredits: nextGuestCredits };
    setIsSavingGuestCredits(true);
    setCurrentSiteSettings(updatedSettings);
    try {
      await updateSiteSettings(updatedSettings);
      setGuestCreditsError(null);
    } catch (error) {
      setCurrentSiteSettings(previousSettings);
      const message = error instanceof Error ? error.message : 'Could not update guest credit settings.';
      setGuestCreditsError(message);
    } finally {
      setIsSavingGuestCredits(false);
    }
  };

  const handleManualCreditEmailChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setManualCreditEmail(event.target.value);
    setAssignError(null);
  };

  const handleManualCreditAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const numericOnly = event.target.value.replace(/[^0-9]/g, '');
    setManualCreditAmount(numericOnly);
    setAssignError(null);
  };

  const handleAssignCredits = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isAssigningCredits) {
      return;
    }
    const email = manualCreditEmail.trim();
    const amountValue = manualCreditAmount.trim();
    if (!email) {
      setAssignError('Enter an email address.');
      return;
    }
    if (!amountValue) {
      setAssignError('Enter a credit amount.');
      return;
    }
    const amount = Number(amountValue);
    if (!Number.isFinite(amount)) {
      setAssignError('Enter a valid credit amount.');
      return;
    }

    setIsAssigningCredits(true);
    try {
      await assignCreditsToEmail(email, amount);
      setManualCreditEmail('');
      setManualCreditAmount('');
      setAssignError(null);
    } catch (error) {
      if (error instanceof Error) {
        if (/User not found/i.test(error.message)) {
          setAssignError('No account matches that email.');
        } else if (/Only admins/i.test(error.message)) {
          setAssignError('You need admin access to assign credits.');
        } else {
          setAssignError(error.message);
        }
      } else {
        setAssignError('Could not assign credits. Please try again.');
      }
    } finally {
      setIsAssigningCredits(false);
    }
  };

  const handleTierPricingChange = (tierKey: keyof TierPricing) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const numericOnly = event.target.value.replace(/[^0-9]/g, '');
    setTierPricingDraft((prev) => ({ ...prev, [tierKey]: numericOnly }));
    setTierPricingError(null);
  };

  const handleTierPricingSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSavingTierPricing) {
      return;
    }

    const starterValue = tierPricingDraft.starter.trim();
    const proValue = tierPricingDraft.pro.trim();
    const eliteValue = tierPricingDraft.elite.trim();

    if (!starterValue || !proValue || !eliteValue) {
      setTierPricingError('Enter a price for starter, pro, and elite before saving.');
      return;
    }

    const parsedStarter = Math.round(Number(starterValue));
    const parsedPro = Math.round(Number(proValue));
    const parsedElite = Math.round(Number(eliteValue));

    if (![parsedStarter, parsedPro, parsedElite].every((value) => Number.isFinite(value) && value >= 0)) {
      setTierPricingError('Tier pricing must be valid non-negative numbers.');
      return;
    }

    if (parsedStarter > parsedPro || parsedPro > parsedElite) {
      setTierPricingError('Ensure Starter ≤ Pro ≤ Elite so pricing scales upward.');
      return;
    }

    setIsSavingTierPricing(true);
    try {
      await updateTierPricing({
        starter: parsedStarter,
        pro: parsedPro,
        elite: parsedElite,
      });
      setTierPricingError(null);
    } catch (error) {
      if (error instanceof Error) {
        setTierPricingError(error.message);
      } else {
        setTierPricingError('Could not save tier pricing. Try again.');
      }
    } finally {
      setIsSavingTierPricing(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <div className="w-full max-w-6xl" onClick={(event) => event.stopPropagation()}>
          <div className="bg-slate-900/95 border border-slate-700/70 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 px-8 py-6 border-b border-slate-800/80">
              <div>
                <h2 className="text-2xl font-semibold text-white">Admin Control Center</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Tune payments, publishing modes, and apply ready-made style prompts in a single glance.
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-full p-2 hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
                aria-label="Close admin settings"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="px-8 py-6 space-y-6 overflow-y-auto">
              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner">
                  <header className="flex items-start gap-3 pb-4 border-b border-slate-700/50">
                    <span className="inline-flex items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300 p-2">
                      <GlobeIcon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-white">Site Mode</h3>
                      <p className="text-sm text-slate-400">Switch between the live experience and controlled beta preview.</p>
                    </div>
                  </header>
                  <div className="pt-4">
                    <label htmlFor="site-mode" className="text-sm font-medium text-slate-300">Environment</label>
                    <div className="mt-2 relative">
                      <select
                        id="site-mode"
                        value={currentSiteSettings.siteMode}
                        onChange={handleSiteModeChange}
                        className="w-full appearance-none bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 pr-10"
                      >
                        <option value="live">Live</option>
                        <option value="beta">Beta</option>
                      </select>
                      <span className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-500">
                        <ChevronDownIcon className="w-4 h-4" />
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-3">
                      Use beta to quietly test new flows before promoting changes to the public site.
                    </p>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner lg:col-span-2 space-y-5">
                  <header className="flex items-start gap-3 pb-4 border-b border-slate-700/50">
                    <span className="inline-flex items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300 p-2">
                      <GlobeIcon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-white">Guest Credit Rules</h3>
                      <p className="text-sm text-slate-400">Control how many free credits guests receive and how often they refill.</p>
                    </div>
                  </header>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="guest-initial-credits" className="text-sm font-medium text-slate-300">Initial Credits</label>
                      <input
                        id="guest-initial-credits"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        min={0}
                        value={guestCreditsDraft.initialCredits}
                        onChange={handleGuestCreditsChange('initialCredits')}
                        className="mt-2 w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                      <p className="text-xs text-slate-500 mt-2">How many credits a guest starts with on day one.</p>
                    </div>
                    <div>
                      <label htmlFor="guest-max-credits" className="text-sm font-medium text-slate-300">Max Credits</label>
                      <input
                        id="guest-max-credits"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        min={0}
                        value={guestCreditsDraft.maxCredits}
                        onChange={handleGuestCreditsChange('maxCredits')}
                        className="mt-2 w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                      <p className="text-xs text-slate-500 mt-2">Upper limit for any automatic refill.</p>
                    </div>
                    <div>
                      <label htmlFor="guest-daily-refill" className="text-sm font-medium text-slate-300">Daily Refill</label>
                      <input
                        id="guest-daily-refill"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        min={0}
                        value={guestCreditsDraft.dailyRefill}
                        onChange={handleGuestCreditsChange('dailyRefill')}
                        className="mt-2 w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                      <p className="text-xs text-slate-500 mt-2">Credits restored every 24 hours once a guest runs dry.</p>
                    </div>
                  </div>
                  <div className="sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0 space-y-2 pt-2 border-t border-slate-700/50">
                    {guestCreditsError ? (
                      <p className="text-sm text-red-400">{guestCreditsError}</p>
                    ) : (
                      <p className="text-xs text-slate-500">Changes apply immediately for new guest sessions.</p>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveGuestCredits}
                      disabled={isSavingGuestCredits}
                      className={`px-4 py-2.5 font-semibold rounded-xl transition-colors ${isSavingGuestCredits ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-cyan-500 text-slate-900 hover:bg-cyan-400'}`}
                    >
                      {isSavingGuestCredits ? 'Saving...' : 'Save Guest Credits'}
                    </button>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner">
                  <header className="flex items-start gap-3 pb-4 border-b border-slate-700/50">
                    <span className="inline-flex items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300 p-2">
                      <CreditCardIcon className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-white">Payment Providers</h3>
                      <p className="text-sm text-slate-400">Toggle payment rails and pick the environment for testing or launch.</p>
                    </div>
                  </header>

                  <div className="pt-4 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center justify-center rounded-lg p-2 ${currentPaymentSettings.paypalEnabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
                          <CreditCardIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="font-semibold text-white leading-tight">PayPal</p>
                          <p className="text-xs text-slate-400">Offer quick checkout for global audiences.</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handlePaymentToggle('paypalEnabled')}
                        className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${currentPaymentSettings.paypalEnabled ? 'bg-emerald-400/80' : 'bg-slate-600'}`}
                        type="button"
                        aria-pressed={currentPaymentSettings.paypalEnabled}
                      >
                        <span
                          className={`absolute h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${currentPaymentSettings.paypalEnabled ? 'translate-x-7' : 'translate-x-1'}`}
                        />
                        <span className="sr-only">Toggle PayPal</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center justify-center rounded-lg p-2 ${currentPaymentSettings.razorpayEnabled ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
                          <CreditCardIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="font-semibold text-white leading-tight">Razorpay</p>
                          <p className="text-xs text-slate-400">Ideal for fast Indian market payments.</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handlePaymentToggle('razorpayEnabled')}
                        className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${currentPaymentSettings.razorpayEnabled ? 'bg-emerald-400/80' : 'bg-slate-600'}`}
                        type="button"
                        aria-pressed={currentPaymentSettings.razorpayEnabled}
                      >
                        <span
                          className={`absolute h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${currentPaymentSettings.razorpayEnabled ? 'translate-x-7' : 'translate-x-1'}`}
                        />
                        <span className="sr-only">Toggle Razorpay</span>
                      </button>
                    </div>

                    <div>
                      <label htmlFor="payment-environment" className="text-sm font-medium text-slate-300">Payment Environment</label>
                      <div className="mt-2 relative">
                        <select
                          id="payment-environment"
                          value={currentPaymentSettings.environment}
                          onChange={handleEnvironmentChange}
                          className="w-full appearance-none bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 pr-10"
                        >
                          <option value="test">Test</option>
                          <option value="live">Live</option>
                        </select>
                        <span className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-500">
                          <ChevronDownIcon className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner">
                <header className="flex items-start gap-3 pb-4 border-b border-slate-700/50">
                  <span className="inline-flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-300 p-2">
                    <KeyIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Razorpay Credentials</h3>
                    <p className="text-sm text-slate-400">Keep your keys up to date to ensure smooth payment verification.</p>
                  </div>
                </header>
                <div className="grid gap-4 md:grid-cols-2 pt-4">
                  <div>
                    <label htmlFor="razorpay-live-key" className="text-sm font-medium text-slate-300">Live Key ID</label>
                    <div className="relative mt-2">
                      <span className="absolute inset-y-0 left-3 flex items-center text-slate-500 pointer-events-none">
                        <KeyIcon className="w-4 h-4" />
                      </span>
                      <input
                        id="razorpay-live-key"
                        type="text"
                        value={currentPaymentSettings.razorpayLiveKeyId ?? ''}
                        onChange={handleRazorpayKeyChange('razorpayLiveKeyId')}
                        onBlur={handleRazorpayKeyBlur('razorpayLiveKeyId')}
                        placeholder="rzp_live_..."
                        className="w-full bg-slate-900/80 border border-slate-700 rounded-xl pl-10 pr-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Only share this public key with the client app.</p>
                  </div>
                  <div>
                    <label htmlFor="razorpay-test-key" className="text-sm font-medium text-slate-300">Test Key ID</label>
                    <div className="relative mt-2">
                      <span className="absolute inset-y-0 left-3 flex items-center text-slate-500 pointer-events-none">
                        <KeyIcon className="w-4 h-4" />
                      </span>
                      <input
                        id="razorpay-test-key"
                        type="text"
                        value={currentPaymentSettings.razorpayTestKeyId ?? ''}
                        onChange={handleRazorpayKeyChange('razorpayTestKeyId')}
                        onBlur={handleRazorpayKeyBlur('razorpayTestKeyId')}
                        placeholder="rzp_test_..."
                        className="w-full bg-slate-900/80 border border-slate-700 rounded-xl pl-10 pr-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Optional override while you iterate on sandbox flows.</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner">
                <header className="flex items-start gap-3 pb-4 border-b border-slate-700/50">
                  <span className="inline-flex items-center justify-center rounded-xl bg-sky-500/10 text-sky-300 p-2">
                    <TicketIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Tier Pricing</h3>
                    <p className="text-sm text-slate-400">Update the INR price points for Starter, Pro, and Elite experiences, including the ₹699 high-ticket makeover.</p>
                  </div>
                </header>
                <form className="pt-4 space-y-4" onSubmit={handleTierPricingSubmit}>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="starter-price" className="text-sm font-medium text-slate-300">Starter</label>
                      <div className="relative mt-2">
                        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-400">INR</span>
                        <input
                          id="starter-price"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          min={0}
                          value={tierPricingDraft.starter}
                          onChange={handleTierPricingChange('starter')}
                          className="w-full bg-slate-900/80 border border-slate-700 rounded-xl pl-12 pr-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          placeholder="0"
                        />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Baseline experiences accessible to all visitors.</p>
                    </div>
                    <div>
                      <label htmlFor="pro-price" className="text-sm font-medium text-slate-300">Pro</label>
                      <div className="relative mt-2">
                        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-400">INR</span>
                        <input
                          id="pro-price"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          min={0}
                          value={tierPricingDraft.pro}
                          onChange={handleTierPricingChange('pro')}
                          className="w-full bg-slate-900/80 border border-slate-700 rounded-xl pl-12 pr-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          placeholder="299"
                        />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Logged-in perks, extra presets, and saved looks.</p>
                    </div>
                    <div>
                      <label htmlFor="elite-price" className="text-sm font-medium text-slate-300">Elite</label>
                      <div className="relative mt-2">
                        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-400">INR</span>
                        <input
                          id="elite-price"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          min={0}
                          value={tierPricingDraft.elite}
                          onChange={handleTierPricingChange('elite')}
                          className="w-full bg-slate-900/80 border border-slate-700 rounded-xl pl-12 pr-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          placeholder="699"
                        />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Exclusive luxury gowns and concierge styling.</p>
                    </div>
                  </div>
                  {tierPricingError && <p className="text-sm text-red-400">{tierPricingError}</p>}
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">Tip: Keep pricing monotonic so upgrades always feel worthwhile.</p>
                    <button
                      type="submit"
                      disabled={isSavingTierPricing}
                      className={`px-4 py-2.5 font-semibold rounded-xl transition-colors ${isSavingTierPricing ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-sky-500 text-slate-900 hover:bg-sky-400'}`}
                    >
                      {isSavingTierPricing ? 'Saving...' : 'Save Tier Pricing'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner">
                <header className="flex items-start gap-3 pb-4 border-b border-slate-700/50">
                  <span className="inline-flex items-center justify-center rounded-xl bg-amber-500/10 text-amber-300 p-2">
                    <CreditCardIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Send Credits to User</h3>
                    <p className="text-sm text-slate-400">Instantly top up an account by email—perfect for customer support gestures or premium unlocks.</p>
                  </div>
                </header>
                <form className="pt-4 space-y-4" onSubmit={handleAssignCredits}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="manual-credit-email" className="text-sm font-medium text-slate-300">User Email</label>
                      <input
                        id="manual-credit-email"
                        type="email"
                        value={manualCreditEmail}
                        onChange={handleManualCreditEmailChange}
                        className="mt-2 w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        placeholder="person@example.com"
                      />
                    </div>
                    <div>
                      <label htmlFor="manual-credit-amount" className="text-sm font-medium text-slate-300">Credits</label>
                      <input
                        id="manual-credit-amount"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        min={0}
                        value={manualCreditAmount}
                        onChange={handleManualCreditAmountChange}
                        className="mt-2 w-full bg-slate-900/80 border border-slate-700 rounded-xl px-3 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        placeholder="e.g. 25"
                      />
                    </div>
                  </div>
                  {assignError && <p className="text-sm text-red-400">{assignError}</p>}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isAssigningCredits}
                      className={`px-4 py-2.5 font-semibold rounded-xl transition-colors ${isAssigningCredits ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-cyan-500 text-slate-900 hover:bg-cyan-400'}`}
                    >
                      {isAssigningCredits ? 'Sending...' : 'Send Credits'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-5 shadow-inner flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center rounded-xl bg-pink-500/10 text-pink-300 p-2">
                    <TicketIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Coupon Manager</h3>
                    <p className="text-sm text-slate-400">Reward your community or run campaigns without leaving this panel.</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCouponManager(true)}
                  className="px-4 py-2.5 bg-cyan-500 text-slate-900 font-semibold rounded-xl hover:bg-cyan-400 transition-colors"
                  type="button"
                >
                  Manage Coupons
                </button>
              </section>
            </div>
          </div>
        </div>
      </div>
      {showCouponManager && <CouponManagerModal onClose={() => setShowCouponManager(false)} />}
    </>
  );
};

export default AdminSettingsModal;
