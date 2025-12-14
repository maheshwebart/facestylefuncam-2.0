import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import { createPaymentOrder, capturePayment } from '../services/paymentService';
import { CreditIcon, RazorpayIcon, LockIcon } from './icons';
import { PricingTier } from '../types';
import { requestNavigation } from '../utils/navigation';

// Expose Razorpay and PayPal types to the window object for the SDKs
declare global {
    interface Window {
        Razorpay: any;
        paypal: any;
    }
}

const RAZORPAY_TEST_KEY_ID = 'rzp_test_RIHJOxybI86A4u'; // TODO: Replace with your Razorpay test key
const RAZORPAY_LIVE_KEY_ID = import.meta.env.VITE_RAZORPAY_LIVE_KEY_ID || 'YOUR_RAZORPAY_LIVE_KEY_ID';

interface CreditModalProps {
    onClose: () => void;
    origin?: 'default' | 'depleted' | 'guest';
}

type ModalView = 'main' | 'payment' | 'processing' | 'success' | 'error';
type CurrencyCode = 'USD' | 'INR';

interface DisplayCreditPackage {
    tier: PricingTier;
    credits: number;
    priceInInr: number;
    currency: CurrencyCode;
    price: number;
    priceString: string;
}

const CURRENCY_FORMATTERS: Record<CurrencyCode, Intl.NumberFormat> = {
    USD: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    INR: new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }),
};

const TIER_PACKAGE_CONFIG: Array<{ tier: PricingTier; credits: number }> = [
    { tier: 'starter', credits: 10 },
    { tier: 'pro', credits: 50 },
    { tier: 'elite', credits: 100 },
];

const INR_TO_USD_RATE = 0.012; // Approximate exchange rate used for display; adjust as needed.

const formatPrice = (price: number, currency: CurrencyCode): string => CURRENCY_FORMATTERS[currency].format(price);

const convertInrToCurrency = (amountInInr: number, currency: CurrencyCode): number => {
    if (currency === 'INR') {
        return amountInInr;
    }
    return Number((amountInInr * INR_TO_USD_RATE).toFixed(2));
};

const RUPEE_SYMBOL = String.fromCharCode(8377);

const PayPalButtons: React.FC<{ pkg: DisplayCreditPackage, onComplete: (credits: number) => void, onError: (err: any) => void }> = ({ pkg, onComplete, onError }) => {

    useEffect(() => {
        const container = document.getElementById('paypal-button-container');
        if (!container) return;

        // Clear previous buttons before rendering new ones
        container.innerHTML = '';

        if (window.paypal && window.paypal.Buttons) {
            try {
                window.paypal.Buttons({
                    createOrder: async () => {
                        try {
                            const { orderId } = await createPaymentOrder('PayPal', pkg.price, pkg.currency);
                            return orderId;
                        } catch (error) {
                            console.error("PayPal createOrder error:", error);
                            onError(error);
                            return '';
                        }
                    },
                    onApprove: async (data: any) => {
                        try {
                            const { credits_added } = await capturePayment({
                                provider: 'PayPal',
                                orderId: data.orderID,
                            });
                            onComplete(credits_added);
                        } catch (error) {
                            console.error("PayPal onApprove error:", error);
                            onError(error);
                        }
                    },
                    onError: (err: any) => {
                        console.error("PayPal SDK error:", err);
                        onError(err);
                    }
                }).render('#paypal-button-container').catch((err: any) => {
                    console.error("PayPal render error:", err);
                    onError(err);
                });
            } catch (err) {
                console.error("PayPal SDK synchronous error:", err);
                onError(err);
            }
        } else {
            container.innerHTML = `<div class="text-center p-3 bg-slate-700/50 rounded-lg"><p class="text-sm text-yellow-400">PayPal SDK not loaded.<br/>Please check your configuration in index.html.</p></div>`;
        }
    }, [pkg, onComplete, onError]);

    return <div id="paypal-button-container"></div>;
};


interface SecureBadgeProps {
    variant?: 'compact' | 'panel';
    className?: string;
}

const SecureCheckoutBadge: React.FC<SecureBadgeProps> = ({ variant = 'panel', className = '' }) => {
    if (variant === 'compact') {
        return (
            <div className={`flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-100 ${className}`}>
                <LockIcon className="h-3.5 w-3.5 text-emerald-200" />
                <span>SSL Secure Checkout</span>
            </div>
        );
    }

    return (
        <div className={`flex items-center gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-left text-sm text-emerald-100 shadow-lg shadow-emerald-500/10 ${className}`}>
            <LockIcon className="h-6 w-6 text-emerald-300" />
            <div className="flex flex-col leading-tight">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-100">SSL Secure Checkout</span>
                <span className="text-emerald-100/80 text-xs">Razorpay & PayPal encrypt every payment hop.</span>
            </div>
        </div>
    );
};


const CreditModal: React.FC<CreditModalProps> = ({ onClose, origin = 'default' }) => {
    const { credits, addCredits, redeemCoupon, paymentSettings, setNotification, tierPricing, grantUnlimitedStyleLayers } = useAppState();
    const { user } = useAuth();
    const isLoggedIn = Boolean(user);
    const isDepletedNudge = origin === 'depleted';
    const [couponCode, setCouponCode] = useState('');
    const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>('INR');
    const [view, setView] = useState<ModalView>('main');
    const [selectedPackage, setSelectedPackage] = useState<DisplayCreditPackage | null>(null);
    const [processingMessage, setProcessingMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [creditsAdded, setCreditsAdded] = useState(0);

    const paymentEnvironment = paymentSettings.environment === 'live' ? 'live' : 'test';
    const razorpayToggleEnabled = paymentSettings.razorpayEnabled;
    const storedLiveKeyId = (paymentSettings.razorpayLiveKeyId ?? '').trim();
    const storedTestKeyId = (paymentSettings.razorpayTestKeyId ?? '').trim();
    const resolvedLiveKeyId = storedLiveKeyId || RAZORPAY_LIVE_KEY_ID;
    const resolvedTestKeyId = storedTestKeyId || RAZORPAY_TEST_KEY_ID;
    const liveKeyMissing = !resolvedLiveKeyId || resolvedLiveKeyId.startsWith('YOUR_');
    const testKeyMissing = !resolvedTestKeyId || resolvedTestKeyId.startsWith('YOUR_');
    const razorpayKeyConfigured = paymentEnvironment === 'live' ? !liveKeyMissing : !testKeyMissing;
    const paypalClientId = (import.meta.env.VITE_PAYPAL_CLIENT_ID ?? '').trim();
    const hasPayPalConfigured = Boolean(paypalClientId);
    const hasPayPal = paymentSettings.paypalEnabled && hasPayPalConfigured;
    const hasRazorpay = razorpayToggleEnabled && razorpayKeyConfigured;
    const razorpayConfigIssue = razorpayToggleEnabled && !razorpayKeyConfigured;
    const hasAnyPaymentMethod = hasPayPal || hasRazorpay;

    const buildDisplayPackage = useCallback((tier: PricingTier, currency: CurrencyCode): DisplayCreditPackage => {
        const config = TIER_PACKAGE_CONFIG.find(pkg => pkg.tier === tier);
        if (!config) {
            throw new Error(`Unknown tier: ${tier}`);
        }
        const priceInInr = tierPricing[tier] ?? 0;
        const price = convertInrToCurrency(priceInInr, currency);
        const priceString = formatPrice(price, currency);
        return {
            tier,
            credits: config.credits,
            priceInInr,
            currency,
            price,
            priceString,
        };
    }, [tierPricing]);

    const displayPackages = useMemo(
        () => TIER_PACKAGE_CONFIG.map(({ tier }) => buildDisplayPackage(tier, displayCurrency)),
        [buildDisplayPackage, displayCurrency],
    );

    useEffect(() => {
        if (!selectedPackage) {
            return;
        }
        const updated = buildDisplayPackage(selectedPackage.tier, displayCurrency);
        if (
            updated.price !== selectedPackage.price ||
            updated.currency !== selectedPackage.currency ||
            updated.priceInInr !== selectedPackage.priceInInr
        ) {
            setSelectedPackage(updated);
        }
    }, [selectedPackage, buildDisplayPackage, displayCurrency]);

    useEffect(() => {
        if (origin === 'depleted' && !selectedPackage && displayPackages.length > 0) {
            setSelectedPackage(displayPackages[0]);
        }
    }, [origin, selectedPackage, displayPackages]);

    useEffect(() => {
        if (view === 'payment' && !hasAnyPaymentMethod) {
            setSelectedPackage(null);
            setView('main');
            setNotification({ message: 'Payment options are temporarily unavailable. Please try again later.', type: 'error' });
        }
    }, [view, hasAnyPaymentMethod, setNotification]);

    const handleRedeem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isLoggedIn) {
            setNotification({ message: 'Please log in to redeem coupons.', type: 'error' });
            return;
        }
        if (redeemCoupon(couponCode)) {
            setCouponCode('');
        }
    };

    const closeAndOpenAuth = (mode: 'login' | 'register' = 'login') => {
        setView('main');
        setSelectedPackage(null);
        onClose();
        if (typeof window === 'undefined') {
            return;
        }
        const eventName = mode === 'register' ? 'facestyle:open-register' : 'facestyle:open-login';
        window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent(eventName, { detail: { source: 'credit-modal' } }));
        }, 150);
    };

    const handleSelectPackage = (pkg: DisplayCreditPackage) => {
        if (!isLoggedIn) {
            setNotification({ message: 'Log in to purchase credits and keep styling!', type: 'warning' });
            closeAndOpenAuth('login');
            return;
        }
        if (!hasAnyPaymentMethod) {
            setSelectedPackage(null);
            setNotification({ message: 'No payment methods are available right now. Please contact support.', type: 'error' });
            return;
        }

        const hasSupportedGateway = (pkg.currency === 'INR' && hasRazorpay) || (pkg.currency === 'USD' && hasPayPal);
        if (!hasSupportedGateway) {
            setNotification({
                message: pkg.currency === 'INR'
                    ? 'Razorpay payments are unavailable at the moment. Switch to USD to use PayPal instead.'
                    : 'PayPal payments are unavailable at the moment. Switch to INR to use Razorpay instead.',
                type: 'error',
            });
        }

        setSelectedPackage(pkg);
        setView('payment');
    };

    const handlePaymentSuccess = useCallback((added: number) => {
        addCredits(added);
        setCreditsAdded(added);
        setView('success');
        requestNavigation('/thank-you');
        if (selectedPackage?.tier === 'starter') {
            grantUnlimitedStyleLayers();
        }
    }, [addCredits, selectedPackage, grantUnlimitedStyleLayers]);

    const handlePaymentError = useCallback((err: any) => {
        console.error("Payment error caught by handler:", err);
        const message = err instanceof Error ? err.message : 'An unknown payment error occurred.';
        setErrorMessage(message);
        setView('error');
    }, []);

    const handleRazorpayPayment = async () => {
        if (!selectedPackage) {
            return;
        }
        if (selectedPackage.currency !== 'INR') {
            setNotification({ message: 'Switch the currency toggle to INR to pay with Razorpay.', type: 'error' });
            return;
        }
        if (!isLoggedIn) {
            setNotification({ message: 'Please log in to purchase credits.', type: 'error' });
            setView('main');
            return;
        }
        if (!hasRazorpay) {
            const message = razorpayConfigIssue
                ? `Razorpay ${paymentEnvironment} key ID is missing. Update it under Admin Settings → Payment Gateways.`
                : 'Razorpay payments are currently disabled in admin settings.';
            setNotification({ message, type: 'error' });
            return;
        }

        const selectedKey = paymentEnvironment === 'live' ? resolvedLiveKeyId : resolvedTestKeyId;
        if (!selectedKey || selectedKey.startsWith('YOUR_')) {
            const modeLabel = paymentEnvironment === 'live' ? 'live' : 'test';
            setNotification({ message: `Razorpay ${modeLabel} key ID is not configured. Add it under Admin Settings → Payment Gateways.`, type: 'error' });
            return;
        }

        if (typeof window === 'undefined' || !window.Razorpay) {
            setNotification({ message: 'Razorpay checkout is still loading. Please wait a moment and try again.', type: 'error' });
            return;
        }

        setProcessingMessage('Creating secure order...');
        setView('processing');

        try {
            const order = await createPaymentOrder('Razorpay', selectedPackage.price, 'INR');
            const orderIdForCheckout = order.orderId && !order.orderId.includes('sim') ? order.orderId : undefined;

            // Hide our app's processing modal *before* opening Razorpay's to prevent getting stuck on failures.
            setView('payment');

            const options: Record<string, any> = {
                key: selectedKey,
                amount: order.amount.toString(),
                currency: order.currency,
                name: 'FaceStyleFun',
                description: `Purchase ${selectedPackage.credits} Credits`,
                handler: async (response: any) => {
                    setProcessingMessage('Verifying payment...');
                    setView('processing');
                    const { credits_added } = await capturePayment({
                        provider: 'Razorpay',
                        orderId: response.razorpay_order_id ?? orderIdForCheckout ?? 'simulated-order',
                        paymentId: response.razorpay_payment_id,
                        signature: response.razorpay_signature,
                    });
                    handlePaymentSuccess(credits_added);
                },
                prefill: {
                    name: 'Guest User',
                    email: 'guest@example.com',
                },
                theme: { color: '#0891b2' },
                modal: {
                    ondismiss: () => {
                        setView('payment');
                        setNotification({ message: 'Payment was cancelled.', type: 'error' });
                    },
                },
            };

            if (orderIdForCheckout) {
                options.order_id = orderIdForCheckout;
            } else {
                console.warn('Razorpay order_id missing; continuing without one (simulated checkout).');
            }

            const rzp = new window.Razorpay(options);
            rzp.on('payment.failed', (response: any) => {
                handlePaymentError(new Error(response.error?.description || 'Razorpay payment failed.'));
            });
            rzp.open();
        } catch (err) {
            handlePaymentError(err);
        }
    };


    const resetAndClose = () => {
        setView('main');
        setSelectedPackage(null);
        onClose();
    };

    const tryAgain = () => {
        setErrorMessage('');
        setView('payment'); // Go back to payment selection
    };

    const renderMainView = () => {
        const guestMode = !isLoggedIn;
        return (
            <>
                <div className="space-y-5 mb-6">
                    {isDepletedNudge && (
                        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                            Out of credits. Top up now to keep styling.
                        </div>
                    )}
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div className="flex items-center gap-4 rounded-3xl border border-cyan-400/40 bg-slate-900/70 px-5 py-4 shadow-[0_12px_30px_rgba(34,211,238,0.12)]">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400/50">
                                    <CreditIcon className="w-9 h-9 text-cyan-100" />
                                </div>
                                <div>
                                    <p className="text-3xl md:text-4xl font-extrabold text-white leading-none">{credits}</p>
                                    <p className="text-sm font-semibold text-cyan-100 uppercase tracking-[0.25em]">credits</p>
                                </div>
                            </div>
                            <div className="flex-1 rounded-3xl border border-emerald-400/50 bg-slate-900/80 px-4 py-4 shadow-[0_12px_30px_rgba(16,185,129,0.12)]">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-200">
                                            <LockIcon className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">Secure payments</p>
                                            <p className="text-[12px] text-emerald-100/80">UPI, cards, wallets via Razorpay · PayPal global checkout · SSL protected</p>
                                            <p className="text-[11px] text-emerald-100/70 mt-1">One-time purchase. Amount shown includes taxes if applicable. Card data stays with the gateway.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="text-center space-y-2">
                            <h3 className="text-2xl md:text-3xl font-extrabold text-white">Top up credits</h3>
                            <p className="text-sm text-slate-300">Credits never expire. Instant delivery after payment—use for hairstyles, outfits, and premium looks.</p>
                        </div>

                        <div className="flex justify-center">
                            <div className="inline-flex items-center rounded-full bg-slate-800/70 p-1 border border-slate-700/80 shadow-inner shadow-black/20">
                                {(['INR', 'USD'] as CurrencyCode[]).map(currency => {
                                    const isActive = currency === displayCurrency;
                                    return (
                                        <button
                                            key={currency}
                                            type="button"
                                            onClick={() => setDisplayCurrency(currency)}
                                            className={`px-4 py-1.5 text-sm font-bold rounded-full transition-colors ${isActive ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/40' : 'text-slate-300 hover:text-white'}`}
                                        >
                                            {currency === 'INR' ? `${RUPEE_SYMBOL} INR` : '$ USD'}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <p className="text-xs text-center text-slate-400">
                            Prices shown in {displayCurrency === 'INR' ? `Indian Rupees (${RUPEE_SYMBOL})` : 'US Dollars ($)'}.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {displayPackages.map(pkg => {
                                const isSelected = selectedPackage?.tier === pkg.tier && selectedPackage.currency === pkg.currency;
                                const alternateCurrency: CurrencyCode = pkg.currency === 'INR' ? 'USD' : 'INR';
                                const alternatePrice = formatPrice(convertInrToCurrency(pkg.priceInInr, alternateCurrency), alternateCurrency);
                                const perCredit = pkg.price > 0 ? `${formatPrice(pkg.price / pkg.credits, pkg.currency)} / credit` : 'Free promo';
                                const badge = pkg.tier === 'pro' ? 'Best value' : pkg.tier === 'elite' ? 'Power users' : 'Quick top-up';
                                const baseClasses = isSelected
                                    ? 'bg-gradient-to-br from-sky-500 via-cyan-500 to-slate-900 border border-cyan-300 text-white shadow-lg shadow-cyan-500/50'
                                    : 'bg-gradient-to-br from-slate-800 via-slate-800 to-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400/60';
                                const guestClasses = guestMode ? 'ring-1 ring-cyan-500/20 hover:ring-cyan-500/40 hover:bg-slate-800/80' : '';
                                return (
                                    <button
                                        key={`${pkg.tier}-${pkg.currency}`}
                                        type="button"
                                        onClick={() => handleSelectPackage(pkg)}
                                        aria-disabled={guestMode}
                                        title={guestMode ? 'Log in or register to purchase credits.' : undefined}
                                        className={`p-4 rounded-3xl text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/70 ${baseClasses} ${guestClasses}`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-cyan-100">{badge}</p>
                                            <span className="rounded-full bg-black/20 px-2 py-0.5 text-[11px] text-slate-100">{perCredit}</span>
                                        </div>
                                        <p className="font-black text-3xl mt-2 text-white">{pkg.credits} credits</p>
                                        <p className="text-lg font-semibold text-cyan-200 mt-1">{pkg.priceString}</p>
                                        <p className="text-[11px] text-slate-400 mt-1">{alternatePrice} {alternateCurrency}</p>
                                        <p className="mt-2 text-[11px] text-slate-400">Credits never expire · Instant delivery · Use on any style pack</p>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12px] text-slate-400">
                            <span>Encrypted checkout via Razorpay (UPI/cards/wallets) and PayPal.</span>
                            <button
                                type="button"
                                onClick={() => requestNavigation('/packages')}
                                className="text-cyan-300 hover:text-white font-semibold underline decoration-cyan-400/60 underline-offset-4"
                            >
                                View all package details
                            </button>
                        </div>
                        {guestMode && (
                            <div className="rounded-2xl border border-cyan-500/20 bg-slate-900/80 px-4 py-5 text-center space-y-3">
                                <p className="text-sm font-semibold text-slate-200">Log in or create a free account to buy credits.</p>
                                <div className="flex justify-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => closeAndOpenAuth('login')}
                                        className="px-4 py-2 text-sm font-semibold rounded-full bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
                                    >
                                        Login
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => closeAndOpenAuth('register')}
                                        className="px-4 py-2 text-sm font-semibold rounded-full border border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/10 transition-colors"
                                    >
                                        Register
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t border-slate-800 pt-4">
                    <h3 className="text-xl font-semibold text-white mb-3 text-center">Have a Coupon?</h3>
                    <form onSubmit={handleRedeem} className="flex space-x-2">
                        <input
                            type="text"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                            placeholder="Enter coupon code"
                            disabled={!isLoggedIn}
                            className={`flex-grow bg-slate-800 border border-slate-600 rounded-md p-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 ${!isLoggedIn ? 'opacity-60 cursor-not-allowed' : ''}`}
                        />
                        <button
                            type="submit"
                            disabled={!isLoggedIn}
                            className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg font-semibold transition-colors"
                        >
                            Redeem
                        </button>
                    </form>
                    {!isLoggedIn && (
                        <p className="text-xs text-slate-400 mt-2">Log in to apply coupon codes.</p>
                    )}
                </div>
            </>
        );
    };


    const renderPaymentView = () => {
        const allowRazorpay = selectedPackage?.currency === 'INR' && hasRazorpay;
        const allowPayPal = selectedPackage?.currency === 'USD' && hasPayPal;
        const paymentHint = (() => {
            if (!selectedPackage) {
                return null;
            }
            if (allowRazorpay || allowPayPal) {
                return null;
            }
            if (selectedPackage.currency === 'INR' && !razorpayToggleEnabled) {
                return 'Razorpay payments are disabled in admin settings.';
            }
            if (razorpayConfigIssue && selectedPackage.currency === 'INR') {
                const modeLabel = paymentEnvironment === 'live' ? 'live' : 'test';
                return `Razorpay ${modeLabel} key ID is missing. Admins can add it under Admin Settings → Payment Gateways.`;
            }
            if (selectedPackage.currency === 'INR' && razorpayToggleEnabled && (typeof window === 'undefined' || !window.Razorpay)) {
                return 'Razorpay checkout is still loading. Please try again shortly.';
            }
            if (selectedPackage.currency === 'INR' && hasPayPal) {
                return 'Razorpay payments are unavailable. Switch the toggle to USD to continue with PayPal.';
            }
            if (selectedPackage.currency === 'USD' && hasRazorpay) {
                return 'PayPal payments are unavailable. Switch the toggle to INR to continue with Razorpay.';
            }
            if (selectedPackage.currency === 'USD' && paymentSettings.paypalEnabled && !hasPayPalConfigured) {
                return 'PayPal checkout is not fully configured yet. Please switch to INR for Razorpay or try again later.';
            }
            return 'No payment methods are available for the selected currency right now. Please try again later.';
        })();

        return (
            <div className="text-center">
                {!isLoggedIn && (
                    <p className="text-sm text-slate-400 mb-4">Please log in to complete a purchase.</p>
                )}
                <h3 className="text-2xl font-bold text-white mb-2">Complete Your Purchase</h3>
                <p className="text-slate-400 mb-6">
                    You are purchasing <span className="font-bold text-white">{selectedPackage?.credits} credits</span> for <span className="font-bold text-white">{selectedPackage?.priceString}</span>.
                </p>
                <div className="space-y-3">
                    {allowRazorpay && (
                        <button
                            onClick={handleRazorpayPayment}
                            className="w-full rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-4 text-white transition-colors"
                        >
                            <div className="flex items-center justify-center gap-4">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                                    <RazorpayIcon className="h-6 w-6" />
                                </div>
                                <div className="flex flex-col text-left leading-tight">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-white/80">Secure UPI Checkout</span>
                                    <span className="text-base font-bold sm:text-lg">Pay via UPI, Cards & Wallets</span>
                                    <span className="text-xs text-white/70">Protected by Razorpay</span>
                                </div>
                            </div>
                        </button>
                    )}
                    {allowPayPal && selectedPackage && (
                        <PayPalButtons pkg={selectedPackage} onComplete={handlePaymentSuccess} onError={handlePaymentError} />
                    )}
                    {paymentHint && (
                        <p className="text-sm text-red-400">{paymentHint}</p>
                    )}
                </div>
                <SecureCheckoutBadge className="mt-5 mx-auto max-w-sm" />
                <button onClick={() => setView('main')} className="text-slate-400 hover:text-white mt-6 text-sm">Go Back</button>
            </div>
        );
    };


    const renderProcessingView = () => (
        <div className="text-center flex flex-col items-center justify-center py-8 gap-4">
            <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-cyan-400"></div>
            <p className="text-white text-lg font-semibold">{processingMessage}</p>
            <SecureCheckoutBadge className="max-w-xs" />
        </div>
    );

    const renderSuccessView = () => (
        <div className="text-center">
            {!isLoggedIn && (
                <p className="text-sm text-slate-400 mb-4">Please log in to complete a purchase.</p>
            )}
            <h3 className="text-2xl font-bold text-green-400 mb-2">Payment Successful!</h3>
            <p className="text-slate-300 mb-6"><span className="font-bold text-white">{creditsAdded}</span> credits have been added to your account.</p>
            <p className="text-slate-400 text-lg">Your new balance is: <span className="font-bold text-white text-xl">{credits}</span></p>
            <button onClick={resetAndClose} className="mt-6 w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors">
                Continue
            </button>
        </div>
    );

    const renderErrorView = () => (
        <div className="text-center">
            {!isLoggedIn && (
                <p className="text-sm text-slate-400 mb-4">Please log in to complete a purchase.</p>
            )}
            <h3 className="text-2xl font-bold text-red-400 mb-2">Payment Failed</h3>
            <p className="text-slate-300 bg-slate-700/50 p-3 rounded-md mb-6">{errorMessage}</p>
            <button onClick={tryAgain} className="mt-6 w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors">
                Try Again
            </button>
        </div>
    );


    const renderContent = () => {
        switch (view) {
            case 'payment': return renderPaymentView();
            case 'processing': return renderProcessingView();
            case 'success': return renderSuccessView();
            case 'error': return renderErrorView();
            case 'main':
            default:
                return renderMainView();
        }
    }

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6" onClick={resetAndClose}>
            <div className="relative bg-slate-950/95 border border-cyan-500/20 rounded-3xl shadow-2xl shadow-cyan-500/20 w-full max-w-sm sm:max-w-md lg:max-w-lg transform transition-all p-6 sm:p-8 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-2">
                    <h2 className="text-3xl font-bold text-white">
                        {view === 'main' ? 'Manage Credits' : 'Purchase'}
                    </h2>
                    <div className="flex items-center justify-between gap-3">
                        <SecureCheckoutBadge variant="compact" className="hidden sm:flex" />
                        <button onClick={resetAndClose} className="text-slate-400 hover:text-white text-3xl leading-none">&times;</button>
                    </div>
                </div>
                <div className="sm:hidden mb-4">
                    <SecureCheckoutBadge />
                </div>
                {renderContent()}
            </div>
        </div>
    );
};

export default CreditModal;














