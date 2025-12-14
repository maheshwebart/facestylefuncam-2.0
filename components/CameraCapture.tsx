import React, { useRef, useEffect, useState, useCallback } from 'react';

interface CameraCaptureProps {
  onCapture: (imageDataUrl: string) => void;
  onClose: () => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraLoading, setIsCameraLoading] = useState(true);
  const [currentFacingMode, setCurrentFacingMode] = useState<'user' | 'environment'>('user');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    setIsCameraLoading(true);
    setError(null);
    stopCamera();
    try {
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: {
          width: { ideal: 720 },
          height: { ideal: 720 },
          facingMode: currentFacingMode,
        },
      } as MediaStreamConstraints;

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Could not access the camera. Please check permissions and try again.");
      setIsCameraLoading(false);
    }
  }, [currentFacingMode, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const imageDataUrl = canvasRef.current.toDataURL('image/png');
        onCapture(imageDataUrl);
        stopCamera();
      }
    }
  };

  const videoTransformClass = currentFacingMode === 'user' ? '-scale-x-100' : '';
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg transform transition-all p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Take a Photo</h2>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => {
                setCurrentFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-slate-200 transition-colors"
              disabled={isCameraLoading}
            >
              Flip Camera
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-slate-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
        {error ? (
          <p className="text-red-400 text-center">{error}</p>
        ) : (
          <div className="w-full aspect-square bg-gray-900 rounded-lg overflow-hidden relative flex items-center justify-center">
            {isCameraLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-cyan-400"></div>
                <p className="mt-4 text-white">Starting camera...</p>
              </div>
            )}
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className={`w-full h-full object-cover transform ${videoTransformClass} transition-opacity duration-300 ${isCameraLoading ? 'opacity-0' : 'opacity-100'}`}
              onPlaying={() => setIsCameraLoading(false)}
            />
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
        <div className="flex justify-center space-x-4">
          <button onClick={onClose} className="px-6 py-2 bg-gray-600 hover:bg-gray-500 rounded-lg font-semibold transition-colors">Cancel</button>
          <button onClick={handleCapture} disabled={!!error || isCameraLoading} className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed">Capture</button>
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
