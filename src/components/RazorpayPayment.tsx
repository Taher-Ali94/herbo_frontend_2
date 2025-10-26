import { useEffect, useState } from 'react';
import { Button } from './ui/button';
import { PaymentService } from '../lib/api';

interface RazorpayPaymentProps {
  amount: number;
  cartItems: any[];
  userShipping: any;
  onSuccess: (orderId: string) => void;
  onFailure: (error: any) => void;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

const RazorpayPayment = ({ 
  amount, 
  cartItems, 
  userShipping, 
  onSuccess, 
  onFailure 
}: RazorpayPaymentProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  // Load Razorpay script
  useEffect(() => {
    const loadScript = () => {
      return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });
    };

    loadScript();
  }, []);

  const handlePayment = async () => {
    try {
      setIsLoading(true);
      
      // Create order on the server
      const orderResponse = await PaymentService.checkout({
        amount,
        cartItems,
        userShipping
      });
      
      setOrderId(orderResponse.orderId);
      
      // Configure Razorpay options
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderResponse.amount.toString(),
        currency: "INR",
        name: "Herbomark",
        description: "Purchase from Herbomark",
        image: "", // Add your logo URL here
        order_id: orderResponse.orderId,
        handler: async function (response: any) {
          try {
            // Verify payment on server
            await PaymentService.verify({
              orderId: orderResponse.orderId,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              amount: orderResponse.amount,
              orderItems: cartItems,
              userShipping,
            });
            
            // Call success callback
            onSuccess(orderResponse.orderId);
          } catch (error) {
            onFailure(error);
          }
        },
        prefill: {
          name: userShipping.fullName || "",
          email: userShipping.email || "",
          contact: userShipping.phoneNumber || ""
        },
        notes: {
          address: userShipping.address ? 
            `${userShipping.address}, ${userShipping.city}, ${userShipping.state}, ${userShipping.pincode}` : 
            ""
        },
        theme: {
          color: "#16a34a"
        }
      };

      // Initialize Razorpay
      const razorpay = new window.Razorpay(options);
      
      // Handle payment failures
      razorpay.on('payment.failed', function (response: any) {
        onFailure({
          code: response.error.code,
          description: response.error.description,
          source: response.error.source,
          step: response.error.step,
          reason: response.error.reason,
          orderId: response.error.metadata.order_id,
          paymentId: response.error.metadata.payment_id
        });
      });
      
      // Open Razorpay checkout
      razorpay.open();
    } catch (error) {
      onFailure(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button 
      onClick={handlePayment} 
      disabled={isLoading}
      className="w-full"
    >
      {isLoading ? "Processing..." : "Pay Now"}
    </Button>
  );
};

export default RazorpayPayment;