
import express from 'express';
import cors from 'cors';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import paypal from '@paypal/checkout-server-sdk';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Load environment variables
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

if (fs.existsSync(path.join(rootDir, '.env.local'))) {
    dotenv.config({ path: path.join(rootDir, '.env.local') });
}
dotenv.config({ path: path.join(rootDir, '.env') });

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 8888;

// --- Firebase Setup ---
if (getApps().length === 0) {
    // Try to parse private key
    let privateKey = process.env.FIREBASE_PRIVATE_KEY;
    if (privateKey) {
        privateKey = privateKey.replace(/\\n/g, '\n');
    }

    if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && privateKey) {
        initializeApp({
            credential: cert({
                projectId: process.env.FIREBASE_PROJECT_ID,
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                privateKey: privateKey,
            }),
        });
        console.log('Firebase initialized successfully');
    } else {
        console.warn('WARNING: Firebase credentials missing. Database operations will fail.');
    }
}
const db = getFirestore();
const auth = getAuth();

// --- PayPal Setup ---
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

function getPayPalClient() {
    return new paypal.core.PayPalHttpClient(getPayPalEnvironment());
}

// --- Constants ---
const INR_TO_USD_RATE = Number(process.env.TIER_INR_TO_USD_RATE || '0.012');
const DEFAULT_TIER_PRICING = {
    starter: 0,
    pro: 299,
    elite: 699,
};
const TIER_CONFIG = {
    starter: { credits: 10 },
    pro: { credits: 50 },
    elite: { credits: 100 },
};

const clampPriceNumber = (value, fallback) => {
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric)) {
        return fallback;
    }
    return Math.max(0, Math.min(99999, Math.round(numeric)));
};

const normalizeTierPricing = (raw) => {
    if (!raw) {
        return { ...DEFAULT_TIER_PRICING };
    }
    return {
        starter: clampPriceNumber(raw.starter, DEFAULT_TIER_PRICING.starter),
        pro: clampPriceNumber(raw.pro, DEFAULT_TIER_PRICING.pro),
        elite: clampPriceNumber(raw.elite, DEFAULT_TIER_PRICING.elite),
    };
};

const convertInrToUsd = (amountInInr) => Number((amountInInr * INR_TO_USD_RATE).toFixed(2));

const getTierPricingSnapshot = async () => {
    if (!db) {
        return { ...DEFAULT_TIER_PRICING };
    }
    try {
        const doc = await db.collection('settings').doc('pricing').get();
        if (doc.exists) {
            return normalizeTierPricing(doc.data());
        }
    } catch (error) {
        console.warn('Unable to fetch tier pricing; using defaults.', error.message);
    }
    return { ...DEFAULT_TIER_PRICING };
};

const findPackageByAmount = (amount, currency, pricing) => {
    const normalizedCurrency = typeof currency === 'string' ? currency.toUpperCase() : '';
    if (normalizedCurrency !== 'USD' && normalizedCurrency !== 'INR') {
        return null;
    }
    const tolerance = normalizedCurrency === 'USD' ? 0.05 : 0.5;

    for (const tier of Object.keys(TIER_CONFIG)) {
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

// --- Routes ---

// Create Order (mimics netlify/functions/create-order.ts)
app.post('/.netlify/functions/create-order', async (req, res) => {
    try {
        const { provider } = req.body;
        const amount = typeof req.body.amount === 'number' ? req.body.amount : Number(req.body.amount);
        const currency = typeof req.body.currency === 'string' ? req.body.currency.toUpperCase() : '';
        console.log(`[create-order] Request:`, { provider, amount, currency });

        if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });
        if (provider !== 'PayPal') return res.status(400).json({ error: 'Invalid payment provider' });
        if (!currency || currency !== 'USD') return res.status(400).json({ error: 'Invalid currency. PayPal requires USD.' });

        const tierPricing = await getTierPricingSnapshot();
        const packageInfo = findPackageByAmount(amount, currency, tierPricing);
        if (!packageInfo) return res.status(400).json({ error: 'Invalid package amount' });
        const chargeAmount = currency === 'USD' ? packageInfo.usdPrice : packageInfo.priceInInr;

        // Auth check (optional/guest for now)
        const authHeader = req.headers.authorization;
        let userId = 'guest';
        if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
                const token = authHeader.substring(7);
                const decodedToken = await auth.verifyIdToken(token);
                userId = decodedToken.uid;
            } catch (error) {
                console.warn('Auth verification failed:', error.message);
            }
        }

        const request = new paypal.orders.OrdersCreateRequest();
        request.prefer('return=representation');
        request.requestBody({
            intent: 'CAPTURE',
            purchase_units: [{
                amount: {
                    currency_code: currency,
                    value: chargeAmount.toFixed(2),
                },
                description: `${packageInfo.credits} Credits - ${packageInfo.tier.toUpperCase()} Package`,
            }],
            application_context: {
                brand_name: 'FaceStyle.fun',
                landing_page: 'NO_PREFERENCE',
                user_action: 'PAY_NOW',
                return_url: `http://localhost:3000/thank-you`,
                cancel_url: `http://localhost:3000`,
            },
        });

        const client = getPayPalClient();
        const order = await client.execute(request);

        const orderData = {
            orderId: order.result.id,
            userId,
            amount: chargeAmount,
            currency,
            credits: packageInfo.credits,
            tier: packageInfo.tier,
            priceInInr: packageInfo.priceInInr,
            usdPrice: packageInfo.usdPrice,
            status: 'created',
            createdAt: FieldValue.serverTimestamp(),
        };

        if (db) {
            await db.collection('payment_orders').doc(order.result.id).set(orderData);
        }

        res.json({
            orderId: order.result.id,
            amount: chargeAmount,
            currency,
        });

    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ error: 'Failed to create payment order', message: error.message });
    }
});

// Capture Payment (mimics netlify/functions/capture-payment.ts)
app.post('/.netlify/functions/capture-payment', async (req, res) => {
    try {
        const { provider, orderId } = req.body;
        console.log(`[capture-payment] Request:`, { provider, orderId });

        if (provider !== 'PayPal') return res.status(400).json({ error: 'Invalid payment provider' });
        if (!orderId) return res.status(400).json({ error: 'Order ID is required' });

        // Auth check - REQUIRED for capture
        const authHeader = req.headers.authorization;
        let userId = null;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
                const token = authHeader.substring(7);
                const decodedToken = await auth.verifyIdToken(token);
                userId = decodedToken.uid;
            } catch (error) {
                console.error('Token verification failed:', error);
                return res.status(401).json({ error: 'Authentication required' });
            }
        } else {
            return res.status(401).json({ error: 'Authentication required' });
        }

        // DB Check
        let orderData = {};
        if (db) {
            const orderDoc = await db.collection('payment_orders').doc(orderId).get();
            if (!orderDoc.exists) return res.status(404).json({ error: 'Order not found' });
            orderData = orderDoc.data();

            if (orderData.status === 'completed') {
                return res.status(400).json({ error: 'Order already processed' });
            }
        }

        // Capture SDK
        const request = new paypal.orders.OrdersCaptureRequest(orderId);
        request.requestBody({});
        const client = getPayPalClient();
        const capture = await client.execute(request);

        if (capture.result.status !== 'COMPLETED') {
            if (db) {
                await db.collection('payment_orders').doc(orderId).update({
                    status: 'failed',
                    captureResponse: capture.result,
                    updatedAt: FieldValue.serverTimestamp(),
                });
            }
            return res.status(400).json({ error: 'Payment capture failed', status: capture.result.status });
        }

        const creditsToAdd = orderData.credits || 0;

        if (db) {
            // Update User Credits
            const userRef = db.collection('users').doc(userId);
            const userDoc = await userRef.get();
            if (userDoc.exists) {
                await userRef.update({
                    credits: (userDoc.data().credits || 0) + creditsToAdd,
                    updatedAt: FieldValue.serverTimestamp(),
                });
            } else {
                await userRef.set({
                    credits: creditsToAdd,
                    createdAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp(),
                });
            }

            // Update Order
            await db.collection('payment_orders').doc(orderId).update({
                status: 'completed',
                captureResponse: capture.result,
                capturedAt: FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp(),
            });

            // Log Transaction
            await db.collection('transactions').add({
                userId,
                orderId,
                provider: 'PayPal',
                amount: orderData.amount || 0,
                currency: orderData.currency || 'USD',
                credits: creditsToAdd,
                tier: orderData.tier || 'unknown',
                status: 'completed',
                paypalCaptureId: capture.result.id,
                createdAt: FieldValue.serverTimestamp(),
            });
        }

        res.json({
            success: true,
            credits_added: creditsToAdd,
        });

    } catch (error) {
        console.error('Capture payment error:', error);
        res.status(500).json({ error: 'Failed to capture payment', message: error.message });
    }
});


app.listen(PORT, () => {
    console.log(`Local Payment Server running on http://localhost:${PORT}`);
    console.log(`- POST http://localhost:${PORT}/.netlify/functions/create-order`);
    console.log(`- POST http://localhost:${PORT}/.netlify/functions/capture-payment`);
});
