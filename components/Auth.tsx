import React, { useState, useEffect } from 'react';
import { Role } from '../types';
import { auth } from '../services/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { Loader2 } from 'lucide-react';

interface AuthProps {
  onLogin: (phone: string, role: Role) => void;
}

declare global {
  interface Window {
    recaptchaVerifier: any;
  }
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [selectedRole, setSelectedRole] = useState<Role>(Role.CUSTOMER);
  const [loading, setLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  useEffect(() => {
    // Initialize Recaptcha
    if (!window.recaptchaVerifier) {
      try {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'callback': () => {
            // reCAPTCHA solved, allow signInWithPhoneNumber.
          }
        });
      } catch (error) {
        console.error("Recaptcha Init Error", error);
      }
    }
  }, []);

  const handleSendOtp = async () => {
    if (phone.length < 10) {
      alert('Enter valid phone number');
      return;
    }

    if (auth.app.options.apiKey === "REPLACE_WITH_YOUR_API_KEY") {
        alert("Configuration Error: Please update services/firebase.ts with your actual Firebase Config keys.");
        return;
    }

    setLoading(true);
    const appVerifier = window.recaptchaVerifier;
    const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`; // Default to +91 if no country code

    try {
      const result = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      setConfirmationResult(result);
      setStep('otp');
    } catch (error: any) {
      console.error("SMS Error:", error);
      alert(`Failed to send OTP: ${error.message}`);
      // Reset recaptcha on error so user can try again
      if (window.recaptchaVerifier) {
          window.recaptchaVerifier.clear();
          window.recaptchaVerifier = null;
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!confirmationResult) return;
    setLoading(true);
    try {
      const result = await confirmationResult.confirm(otp);
      const user = result.user;
      if (user.phoneNumber) {
          // Use the verified phone number to login to our store
          onLogin(user.phoneNumber, selectedRole);
      }
    } catch (error: any) {
      alert('Invalid OTP. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-orange-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">KAVALI ONE</h1>
            <p className="text-gray-500 font-medium">Your Neighborhood. Connected.</p>
        </div>

        {step === 'phone' ? (
          <div className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Your Role</label>
                <div className="grid grid-cols-3 gap-2">
                    {Object.values(Role).map(r => (
                        <button 
                            key={r}
                            onClick={() => setSelectedRole(r)}
                            className={`py-2 text-xs font-bold rounded-lg border uppercase transition ${selectedRole === r ? 'bg-orange-600 text-white border-orange-600 shadow-md' : 'bg-white text-gray-600 border-gray-200 hover:border-orange-300'}`}
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>
            
            <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input 
                    type="tel" 
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition"
                />
            </div>

            <div id="recaptcha-container"></div>

            <button 
                onClick={handleSendOtp}
                disabled={loading}
                className="w-full bg-gray-900 text-white font-bold py-3 rounded-xl hover:bg-gray-800 transition shadow-lg hover:shadow-xl transform active:scale-95 flex items-center justify-center gap-2"
            >
                {loading && <Loader2 className="animate-spin" size={20} />}
                {loading ? "Sending..." : "Send OTP"}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
             <div className="text-center mb-4">
                <span className="bg-orange-100 text-orange-800 text-xs font-bold px-3 py-1 rounded-full">OTP Sent to {phone}</span>
             </div>
            <input 
                type="text" 
                value={otp}
                onChange={e => setOtp(e.target.value)}
                placeholder="Enter OTP"
                className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none text-center text-xl tracking-widest"
                maxLength={6}
            />
            <button 
                onClick={handleVerify}
                disabled={loading}
                className="w-full bg-orange-600 text-white font-bold py-3 rounded-xl hover:bg-orange-700 transition shadow-lg flex items-center justify-center gap-2"
            >
                {loading && <Loader2 className="animate-spin" size={20} />}
                {loading ? "Verifying..." : "Verify & Login"}
            </button>
            <button 
                onClick={() => setStep('phone')}
                className="w-full text-gray-500 text-sm py-2 hover:text-gray-700"
            >
                Change Number
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Auth;