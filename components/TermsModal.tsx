import React from 'react';

interface TermsModalProps {
  onAccept: () => void;
  onDecline: () => void;
}

const TermsModal: React.FC<TermsModalProps> = ({ onAccept, onDecline }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl transform transition-all p-6 border border-slate-700">
        <h2 className="text-2xl font-bold text-white mb-4">Terms of Service & Privacy</h2>
        <div className="bg-slate-900/50 p-4 rounded-lg max-h-[50vh] overflow-y-auto space-y-4 text-slate-300 text-sm">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-amber-200">
            <p className="font-semibold text-amber-100">AI Accuracy Notice</p>
            <p className="mt-1 text-[13px] leading-relaxed text-amber-100/80">
              Our AI-generated previews can occasionally be inaccurate or differ from real-world results. Review outcomes carefully before relying on them for important decisions.
            </p>
          </div>
          <h3 className="font-semibold text-white">1. Acceptance of Terms</h3>
          <p>By uploading an image or using our service, you agree to be bound by these Terms of Service. If you do not agree, you may not use the service.</p>
          
          <h3 className="font-semibold text-white">2. User Conduct</h3>
          <p>You agree not to upload any content that is unlawful, harmful, defamatory, obscene, or otherwise objectionable. You are solely responsible for the content you upload.</p>

          <h3 className="font-semibold text-white">3. Privacy Policy</h3>
          <p>We collect the images you upload solely for the purpose of applying the selected AI styles. We do not sell or share your original or generated images with third parties. Anonymized data may be used to improve our AI models. Your usage history is stored in your account for your convenience.</p>

           <h3 className="font-semibold text-white">4. Intellectual Property</h3>
          <p>You retain all rights to your original images. By using the service, you grant us a limited license to use, modify, and display the images to provide the service to you. You are free to use the generated images for any personal, non-commercial purpose.</p>

          <h3 className="font-semibold text-white">5. Disclaimer of Warranties</h3>
          <p>The service is provided "as is" without any warranties. We do not guarantee that the service will be error-free or that the generated images will meet your expectations.</p>
        </div>
        <div className="flex justify-end space-x-4 mt-6">
            <button onClick={onDecline} className="px-6 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg font-semibold transition-colors">
                Decline
            </button>
            <button onClick={onAccept} className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors">
                Accept & Continue
            </button>
        </div>
      </div>
    </div>
  );
};

export default TermsModal;
