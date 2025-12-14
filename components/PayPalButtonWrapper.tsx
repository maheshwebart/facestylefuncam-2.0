import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import React from "react";
import { createPaymentOrder, capturePayment } from "../services/paymentService";

const CLIENT_ID = (import.meta as any).env.VITE_PAYPAL_CLIENT_ID || "test";

interface PayPalButtonWrapperProps {
    amount: string;
    onSuccess: (details: any) => void;
    onError: (err: any) => void;
}

const PayPalButtonWrapper: React.FC<PayPalButtonWrapperProps> = ({ amount, onSuccess, onError }) => {
    return (
        <PayPalScriptProvider options={{ clientId: CLIENT_ID, currency: "USD" }}>
            <PayPalButtons
                style={{ layout: "vertical", shape: "rect" }}
                createOrder={async (data, actions) => {
                    try {
                        const orderData = await createPaymentOrder('PayPal', parseFloat(amount), 'USD');
                        return orderData.orderId;
                    } catch (error) {
                        console.error("Failed to create PayPal order:", error);
                        if (onError) onError(error);
                        throw error;
                    }
                }}
                onApprove={async (data, actions) => {
                    try {
                        const result = await capturePayment({
                            provider: 'PayPal',
                            orderId: data.orderID
                        });

                        if (result.success) {
                            onSuccess(result);
                        } else {
                            throw new Error("Payment capture failed on server");
                        }
                    } catch (error) {
                        console.error("PayPal Capture Error:", error);
                        if (onError) onError(error);
                    }
                }}
                onError={(err) => {
                    console.error("PayPal Error:", err);
                    if (onError) onError(err);
                }}
            />
        </PayPalScriptProvider>
    );
};

export default PayPalButtonWrapper;
