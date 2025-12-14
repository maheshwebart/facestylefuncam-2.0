import { CreateOrderResponse, CapturePaymentPayload, PaymentProvider } from '../types';
import { auth } from '../firebase';

// API base URL - uses Netlify Functions
const API_BASE_URL = '/.netlify/functions';

/**
 * Get Firebase auth token for authenticated requests
 */
async function getAuthToken(): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return null;
  }
  try {
    return await currentUser.getIdToken();
  } catch (error) {
    console.error('Failed to get auth token:', error);
    return null;
  }
}

/**
 * Sends a request to create a payment order with the specified provider.
 * @param provider - The payment provider ('PayPal' or 'Razorpay').
 * @param amount - The amount in the base currency unit (e.g., 8.00 for $8.00).
 * @param currency - The currency code (e.g., 'USD').
 * @returns A promise that resolves with the order details from the backend.
 */
export const createPaymentOrder = async (
  provider: PaymentProvider,
  amount: number,
  currency: string,
): Promise<CreateOrderResponse> => {

  console.log(`Creating ${provider} order for ${currency} ${amount}...`);

  try {
    const token = await getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/create-order`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ provider, amount, currency }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || errorData.error || 'Failed to create payment order.');
    }

    const data = await response.json();
    console.log('Payment order created:', data.orderId);

    return data;
  } catch (error) {
    console.error('createPaymentOrder error:', error);
    throw error;
  }
};


/**
 * Sends payment capture details to the backend for verification.
 * @param payload - The data received from the payment provider on the client-side.
 * @returns A promise that resolves with the result of the capture verification.
 */
export const capturePayment = async (payload: CapturePaymentPayload): Promise<{ success: boolean; credits_added: number }> => {

  console.log('Capturing payment:', payload.orderId);

  try {
    const token = await getAuthToken();

    if (!token) {
      throw new Error('Authentication required to capture payment');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(`${API_BASE_URL}/capture-payment`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || errorData.error || 'Payment verification failed.');
    }

    const data = await response.json();
    console.log('Payment captured successfully:', data);

    return data;
  } catch (error) {
    console.error('capturePayment error:', error);
    throw error;
  }
};

