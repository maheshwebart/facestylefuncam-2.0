import { Handler } from '@netlify/functions';
import * as admin from 'firebase-admin';
const paypal = require('@paypal/checkout-server-sdk');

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

// Package pricing configuration (in INR)
const PACKAGE_PRICING = {
    starter: { credits: 10, priceInr: 0 },
    pro: { credits: 50, priceInr: 299 },
    elite: { credits: 100, priceInr: 699 },
};

// Convert INR to USD (approximate rate)
const INR_TO_USD_RATE = 0.012;

function convertInrToUsd(amountInr: number): string {
    return (amountInr * INR_TO_USD_RATE).toFixed(2);
}

// Find package by amount
function findPackageByAmount(amount: number, currency: string): { tier: string; credits: number } | null {
    const packages = Object.entries(PACKAGE_PRICING);

    for (const [tier, config] of packages) {
        const expectedAmount = currency === 'USD'
            ? parseFloat(convertInrToUsd(config.priceInr))
            : config.priceInr;

        // Allow small floating-point differences
        if (Math.abs(expectedAmount - amount) < 0.01) {
            return { tier, credits: config.credits };
        }
    }

    return null;
}

export const handler: Handler = async (event) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
    };

    // Handle OPTIONS request
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' }),
        };
    }

    try {
        // Parse request body
        const { provider, amount, currency } = JSON.parse(event.body || '{}');

        // Validate request
        if (provider !== 'PayPal') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid payment provider' }),
            };
        }

        if (!amount || !currency || currency !== 'USD') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid amount or currency. PayPal requires USD.' }),
            };
        }

        // Find matching package
        const packageInfo = findPackageByAmount(amount, currency);
        if (!packageInfo) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid package amount' }),
            };
        }

        // Get user ID from Authorization header (optional for now, but recommended)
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

        // Create PayPal order
        const request = new paypal.orders.OrdersCreateRequest();
        request.prefer('return=representation');
        request.requestBody({
            intent: 'CAPTURE',
            purchase_units: [{
                amount: {
                    currency_code: currency,
                    value: amount.toFixed(2),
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

        // Store order in Firestore for verification later
        const orderData = {
            orderId: order.result.id,
            userId,
            amount,
            currency,
            credits: packageInfo.credits,
            tier: packageInfo.tier,
            status: 'created',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        await db.collection('payment_orders').doc(order.result.id).set(orderData);

        // Return order details
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                orderId: order.result.id,
                amount,
                currency,
            }),
        };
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
