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
        const { provider, orderId } = JSON.parse(event.body || '{}');

        // Validate request
        if (provider !== 'PayPal') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid payment provider' }),
            };
        }

        if (!orderId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Order ID is required' }),
            };
        }

        // Get user ID from Authorization header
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

        // Check if order exists in our database
        const orderDoc = await db.collection('payment_orders').doc(orderId).get();

        if (!orderDoc.exists) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Order not found' }),
            };
        }

        const orderData = orderDoc.data();

        // Check if already processed
        if (orderData?.status === 'completed') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Order already processed' }),
            };
        }

        // Verify user matches (if userId was stored)
        if (orderData?.userId && orderData.userId !== 'guest' && orderData.userId !== userId) {
            return {
                statusCode: 403,
                headers,
                body: JSON.stringify({ error: 'Unauthorized to capture this order' }),
            };
        }

        // Capture the payment with PayPal
        const request = new paypal.orders.OrdersCaptureRequest(orderId);
        request.requestBody({});

        const client = getPayPalClient();
        const capture = await client.execute(request);

        // Verify capture was successful
        if (capture.result.status !== 'COMPLETED') {
            await db.collection('payment_orders').doc(orderId).update({
                status: 'failed',
                captureResponse: capture.result,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    error: 'Payment capture failed',
                    status: capture.result.status,
                }),
            };
        }

        // Get credits amount from order
        const creditsToAdd = orderData?.credits || 0;

        // Update user's credits in Firestore
        const userRef = db.collection('users').doc(userId);
        const userDoc = await userRef.get();

        if (userDoc.exists) {
            const currentCredits = userDoc.data()?.credits || 0;
            await userRef.update({
                credits: currentCredits + creditsToAdd,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        } else {
            // Create new user document if doesn't exist
            await userRef.set({
                credits: creditsToAdd,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        }

        // Mark order as completed
        await db.collection('payment_orders').doc(orderId).update({
            status: 'completed',
            captureResponse: capture.result,
            capturedAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // Log transaction
        await db.collection('transactions').add({
            userId,
            orderId,
            provider: 'PayPal',
            amount: orderData?.amount || 0,
            currency: orderData?.currency || 'USD',
            credits: creditsToAdd,
            tier: orderData?.tier || 'unknown',
            status: 'completed',
            paypalCaptureId: capture.result.id,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // Return success
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                credits_added: creditsToAdd,
            }),
        };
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
