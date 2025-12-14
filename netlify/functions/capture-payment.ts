import { Handler } from '@netlify/functions';
import * as admin from 'firebase-admin';
import crypto from 'crypto';
const paypal = require('@paypal/checkout-server-sdk');

type SupportedProvider = 'PayPal' | 'Razorpay';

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

function getPayPalClient() {
    return new paypal.core.PayPalHttpClient(getPayPalEnvironment());
}

const getRazorpayCredentials = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error('Razorpay credentials not configured');
    }
    return { keyId, keySecret };
};

const verifyRazorpaySignature = (orderId: string, paymentId: string, signature: string, secret: string) => {
    const generated = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    return generated === signature;
};

const finalizeOrder = async (params: {
    userId: string;
    orderId: string;
    provider: SupportedProvider;
    orderData: FirebaseFirestore.DocumentData | undefined;
    orderUpdate: Record<string, unknown>;
    transactionMeta: Record<string, unknown>;
}) => {
    const { userId, orderId, provider, orderData, orderUpdate, transactionMeta } = params;
    const creditsToAdd = orderData?.credits || 0;
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
        const currentCredits = userDoc.data()?.credits || 0;
        await userRef.update({
            credits: currentCredits + creditsToAdd,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    } else {
        await userRef.set({
            credits: creditsToAdd,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }

    await db.collection('payment_orders').doc(orderId).update({
        status: 'completed',
        capturedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        ...orderUpdate,
    });

    await db.collection('transactions').add({
        userId,
        orderId,
        provider,
        amount: orderData?.amount || 0,
        currency: orderData?.currency || (provider === 'Razorpay' ? 'INR' : 'USD'),
        credits: creditsToAdd,
        tier: orderData?.tier || 'unknown',
        status: 'completed',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        ...transactionMeta,
    });

    return creditsToAdd;
};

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
        const { provider, orderId, paymentId, signature } = JSON.parse(event.body || '{}');

        if (!orderId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Order ID is required' }),
            };
        }

        if (provider !== 'PayPal' && provider !== 'Razorpay') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid payment provider' }),
            };
        }

        if (provider === 'Razorpay' && (!paymentId || !signature)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Payment ID and signature are required for Razorpay' }),
            };
        }

        const authHeader = event.headers.authorization || event.headers.Authorization;
        let userId: string | null = null;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
                const token = authHeader.substring(7);
                const decodedToken = await admin.auth().verifyIdToken(token);
                userId = decodedToken.uid;
            } catch (error) {
                console.error('Token verification failed:', error);
                return {
                    statusCode: 401,
                    headers,
                    body: JSON.stringify({ error: 'Authentication required' }),
                };
            }
        } else {
            return {
                statusCode: 401,
                headers,
                body: JSON.stringify({ error: 'Authentication required' }),
            };
        }

        const orderSnapshot = await db.collection('payment_orders').doc(orderId).get();

        if (!orderSnapshot.exists) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Order not found' }),
            };
        }

        const orderData = orderSnapshot.data();
        const storedProvider = (orderData?.provider as SupportedProvider) || 'PayPal';

        if (orderData?.status === 'completed') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Order already processed' }),
            };
        }

        if (orderData?.userId && orderData.userId !== 'guest' && orderData.userId !== userId) {
            return {
                statusCode: 403,
                headers,
                body: JSON.stringify({ error: 'Unauthorized to capture this order' }),
            };
        }

        if (provider !== storedProvider) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Payment provider mismatch for this order' }),
            };
        }

        if (provider === 'PayPal') {
            const request = new paypal.orders.OrdersCaptureRequest(orderId);
            request.requestBody({});
            const client = getPayPalClient();
            const capture = await client.execute(request);

            if (capture.result.status !== 'COMPLETED') {
                await db.collection('payment_orders').doc(orderId).update({
                    status: 'failed',
                    captureResponse: capture.result,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });

                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Payment capture failed', status: capture.result.status }),
                };
            }

            const credits = await finalizeOrder({
                userId,
                orderId,
                provider: 'PayPal',
                orderData,
                orderUpdate: { captureResponse: capture.result },
                transactionMeta: { paypalCaptureId: capture.result.id },
            });

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ success: true, credits_added: credits }),
            };
        }

        try {
            const { keySecret } = getRazorpayCredentials();
            if (!paymentId || !signature) {
                throw new Error('Missing Razorpay payment confirmation');
            }

            if (!verifyRazorpaySignature(orderId, paymentId, signature, keySecret)) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Invalid Razorpay signature' }),
                };
            }

            const credits = await finalizeOrder({
                userId,
                orderId,
                provider: 'Razorpay',
                orderData,
                orderUpdate: {
                    razorpayPaymentId: paymentId,
                    razorpaySignature: signature,
                },
                transactionMeta: {
                    razorpayPaymentId: paymentId,
                },
            });

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ success: true, credits_added: credits }),
            };
        } catch (error) {
            console.error('Razorpay capture error:', error);
            const message = error instanceof Error ? error.message : 'Unknown Razorpay error';
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ error: 'Failed to capture Razorpay payment', message }),
            };
        }
    } catch (error: any) {
        console.error('Capture payment error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to capture payment',
                message: error.message || 'Unknown error',
            }),
        };
    }
};
