import React, { useState } from 'react';
import { useAppState } from '../hooks/useAppState';
import { TrashIcon } from './icons';

interface CouponManagerModalProps {
  onClose: () => void;
}

const CouponManagerModal: React.FC<CouponManagerModalProps> = ({ onClose }) => {
    const { coupons, addCoupon, removeCoupon } = useAppState();
    const [newCouponCode, setNewCouponCode] = useState('');
    const [newCouponCredits, setNewCouponCredits] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleAddCoupon = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        const trimmedCode = newCouponCode.trim();
        const credits = parseInt(newCouponCredits, 10);
        if (!trimmedCode) {
            setFormError('Coupon code is required.');
            return;
        }
        if (isNaN(credits) || credits <= 0) {
            setFormError('Enter a credit amount greater than zero.');
            return;
        }

        try {
            setIsSubmitting(true);
            await addCoupon({ code: trimmedCode, credits });
            setNewCouponCode('');
            setNewCouponCredits('');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not add coupon.';
            setFormError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-2xl shadow-xl w-full max-w-lg transform transition-all p-6" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-white">Manage Coupons</h2>
            <button onClick={onClose} className="text-slate-400 hover:text-white text-3xl leading-none">&times;</button>
        </div>

        <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2">
            {coupons.length > 0 ? coupons.map(coupon => (
                <div key={coupon.id} className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center border border-slate-600">
                    <div>
                        <p className="font-mono text-lg text-yellow-300">{coupon.code}</p>
                        <p className="text-slate-400 text-sm">{coupon.credits} Credits</p>
                    </div>
                    <button onClick={() => removeCoupon(coupon.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                        <TrashIcon className="w-5 h-5"/>
                    </button>
                </div>
            )) : (
                <p className="text-slate-400 text-center py-4">No coupons available.</p>
            )}
        </div>
        
        <div className="border-t border-slate-700 mt-6 pt-4">
             <h3 className="text-xl font-semibold text-white mb-3">Add New Coupon</h3>
             <form onSubmit={handleAddCoupon} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                <input 
                    type="text"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="Coupon Code"
                    className="flex-grow bg-slate-700 border border-slate-600 rounded-md p-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <input 
                    type="number"
                    value={newCouponCredits}
                    onChange={(e) => setNewCouponCredits(e.target.value)}
                    placeholder="Credits"
                    className="w-full sm:w-28 bg-slate-700 border border-slate-600 rounded-md p-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                <button 
                    type="submit"
                    className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg font-semibold transition-colors"
                >
                    Add
                </button>
             </form>
        </div>
      </div>
    </div>
  );
};

export default CouponManagerModal;