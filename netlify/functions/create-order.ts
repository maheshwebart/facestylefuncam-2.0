import { Handler } from '@netlify/functions';
import * as admin from 'firebase-admin';
const paypal = require('@paypal/checkout-server-sdk');

type SupportedProvider = 'PayPal' | 'Razorpay';
type PricingTier = 'starter' | 'pro' | 'elite';
type TierPricing = Record<PricingTier, number>;

interface PackageMatch {
    tier: PricingTier;
    credits: number;
    priceInInr: number;
    usdPrice: number;
}

const DEFAULT_TIER_PRICING: TierPricing = {
    starter: 0,
    pro: 299,
    elite: 699,
};

const TIER_CONFIG: Record<PricingTier, { credits: number }> = {
    starter: { credits: 10 },
    pro: { credits: 50 },
    elite: { credits: 100 },
};

const INR_TO_USD_RATE = Number(process.env.TIER_INR_TO_USD_RATE || '0.012');

const clampPriceNumber = (value: unknown, fallback: number): number => {
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric)) {
        return fallback;
    }
    return Math.max(0, Math.min(99999, Math.round(numeric)));
};

const normalizeTierPricing = (raw?: Partial<TierPricing> | null): TierPricing => {
    if (!raw) {
        return { ...DEFAULT_TIER_PRICING };
    }
    return {
        starter: clampPriceNumber(raw.starter, DEFAULT_TIER_PRICING.starter),
        pro: clampPriceNumber(raw.pro, DEFAULT_TIER_PRICING.pro),
        elite: clampPriceNumber(raw.elite, DEFAULT_TIER_PRICING.elite),
    };
};

const convertInrToUsd = (amountInInr: number): number => Number((amountInInr * INR_TO_USD_RATE).toFixed(2));

const getTierPricing = async (): Promise<TierPricing> => {
    try {
        const doc = await db.collection('settings').doc('pricing').get();
        if (doc.exists) {
            return normalizeTierPricing(doc.data() as Partial<TierPricing>);
        }
    } catch (error) {
        console.error('Failed to fetch tier pricing:', error);
    }
    return { ...DEFAULT_TIER_PRICING };
};

const getRazorpayCredentials = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error('Razorpay credentials not configured');
    }
    return { keyId, keySecret };
};

const findPackageByAmount = (amount: number, currency: string, pricing: TierPricing): PackageMatch | null => {
    const normalizedCurrency = currency.toUpperCase();
    if (normalizedCurrency !== 'USD' && normalizedCurrency !== 'INR') {
        return null;
    }
    const tolerance = normalizedCurrency === 'USD' ? 0.05 : 0.5;
    const tiers = Object.keys(TIER_CONFIG) as PricingTier[];

    for (const tier of tiers) {
        const priceInInr = pricing[tier];
        const usdPrice = convertInrToUsd(priceInInr);
        const expectedAmount = normalizedCurrency === 'USD' ? usdPrice : priceInInr;

        if (Math.abs(expectedAmount - amount) < tolerance) {
            return {
                tier,
                credits: TIER_CONFIG[tier].credits,
                priceInInr,
                usdPrice,
            };
        }
    }

    return null;
};

// Initialize Firebase Admin (only once)
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
    });
}

const db = admin.firestore();

// PayPal Environment Setup
function getPayPalEnvironment() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    const mode = process.env.PAYPAL_MODE || 'sandbox';

    if (!clientId || !clientSecret) {
        throw new Error('PayPal credentials not configured');
    }

    if (mode === 'live') {
        return new paypal.core.LiveEnvironment(clientId, clientSecret);
    }
    return new paypal.core.SandboxEnvironment(clientId, clientSecret);
}

// PayPal Client
function getPayPalClient() {
    return new paypal.core.PayPalHttpClient(getPayPalEnvironment());
}

export const handler: Handler = async (event) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' }),
        };
    }

    try {
        const body = JSON.parse(event.body || '{}');
        const provider = body.provider as SupportedProvider;
        const amount = typeof body.amount === 'number' ? body.amount : Number(body.amount);
        const currency = typeof body.currency === 'string' ? body.currency.toUpperCase() : '';

        if (!Number.isFinite(amount) || amount <= 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid amount' }),
            };
        }

        if (provider !== 'PayPal' && provider !== 'Razorpay') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid payment provider supplied' }),
            };
        }

        if (!currency) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Currency is required' }),
            };
        }

        if (provider === 'PayPal' && currency !== 'USD') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid currency. PayPal requires USD.' }),
            };
        }

        if (provider === 'Razorpay' && currency !== 'INR') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid currency. Razorpay requires INR.' }),
            };
        }

        const tierPricing = await getTierPricing();
        const packageInfo = findPackageByAmount(amount, currency, tierPricing);

        if (!packageInfo) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid package amount' }),
            };
        }

        const authHeader = event.headers.authorization || event.headers.Authorization;
        let userId = 'guest';

        if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
                const token = authHeader.substring(7);
                const decodedToken = await admin.auth().verifyIdToken(token);
                userId = decodedToken.uid;
            } catch (error) {
                console.warn('Failed to verify auth token:', error);
            }
        }

        if (provider === 'PayPal') {
            const chargeAmount = packageInfo.usdPrice;
            const request = new paypal.orders.OrdersCreateRequest();
            request.prefer('return=representation');
            request.requestBody({
                intent: 'CAPTURE',
                purchase_units: [{
                    amount: {
                        currency_code: 'USD',
                        value: chargeAmount.toFixed(2),
                    },
                    description: `${packageInfo.credits} Credits - ${packageInfo.tier.charAt(0).toUpperCase() + packageInfo.tier.slice(1)} Package`,
                }],
                application_context: {
                    brand_name: 'FaceStyle.fun',
                    landing_page: 'NO_PREFERENCE',
                    user_action: 'PAY_NOW',
                    return_url: `${process.env.URL || 'http://localhost:3000'}/thank-you`,
                    cancel_url: `${process.env.URL || 'http://localhost:3000'}`,
                },
            });

            const client = getPayPalClient();
            const order = await client.execute(request);

            await db.collection('payment_orders').doc(order.result.id).set({
                orderId: order.result.id,
                userId,
                provider: 'PayPal',
                amount: chargeAmount,
                currency: 'USD',
                credits: packageInfo.credits,
                tier: packageInfo.tier,
                priceInInr: packageInfo.priceInInr,
                usdPrice: packageInfo.usdPrice,
                status: 'created',
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    orderId: order.result.id,
                    amount: chargeAmount,
                    currency: 'USD',
                }),
            };
        }

        try {
            const { keyId, keySecret } = getRazorpayCredentials();
            const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
            const amountInPaise = Math.max(1, Math.round(packageInfo.priceInInr * 100));
            const receipt = `fs_${packageInfo.tier}_${(userId || 'guest').substring(0, 12)}_${Date.now()}`;

            const response = await fetch('https://api.razorpay.com/v1/orders', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${authToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    amount: amountInPaise,
                    currency: 'INR',
                    receipt,
                    payment_capture: 1,
                    notes: {
                        credits: packageInfo.credits,
                        tier: packageInfo.tier,
                        userId,
                    },
                }),
            });

            if (!response.ok) {
                const errorBody = await response.text();
                console.error('Razorpay create order failed:', errorBody);
                return {
                    statusCode: 502,
                    headers,
                    body: JSON.stringify({ error: 'Failed to create Razorpay order' }),
                };
            }

            const order = await response.json();

            await db.collection('payment_orders').doc(order.id).set({
                orderId: order.id,
                userId,
                provider: 'Razorpay',
                amount: packageInfo.priceInInr,
                amountInPaise,
                currency: 'INR',
                credits: packageInfo.credits,
                tier: packageInfo.tier,
                priceInInr: packageInfo.priceInInr,
                usdPrice: packageInfo.usdPrice,
                status: 'created',
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    orderId: order.id,
                    amount: amountInPaise,
                    currency: 'INR',
                }),
            };
        } catch (error) {
            console.error('Razorpay order error:', error);
            const message = error instanceof Error ? error.message : 'Unknown Razorpay error';
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ error: 'Failed to create Razorpay order', message }),
            };
        }
    } catch (error: any) {
        console.error('Create order error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to create payment order',
                message: error.message || 'Unknown error',
            }),
        };
    }
};
