
import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, Camera, RefreshCw } from 'lucide-react';

interface ScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
  title?: string;
}

const Scanner: React.FC<ScannerProps> = ({ onScan, onClose, title = "Quét mã Barcode/QR" }) => {
  const [isScanning, setIsScanning] = useState(true);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    // Initialize scanner
    const scanner = new Html5QrcodeScanner(
      "reader",
      { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      },
      /* verbose= */ false
    );

    scanner.render(
      (decodedText) => {
        // Success callback
        onScan(decodedText);
        scanner.clear();
        onClose();
      },
      (error) => {
        // Error callback (usually just "QR code not found" while scanning)
        // console.warn(error);
      }
    );

    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => {
          console.error("Failed to clear scanner", error);
        });
      }
    };
  }, [onScan, onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-4 border-bottom flex items-center justify-between bg-indigo-600 text-white">
          <div className="flex items-center gap-2">
            <Camera size={20} />
            <h2 className="font-semibold">{title}</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <div id="reader" className="overflow-hidden rounded-xl border-2 border-dashed border-indigo-200"></div>
          
          <div className="mt-6 text-center text-sm text-gray-500">
            <p>Đưa mã Barcode hoặc QR vào khung hình để quét</p>
          </div>
          
          <div className="mt-8 flex justify-center">
            <button
              onClick={() => {
                if (scannerRef.current) {
                  scannerRef.current.clear().then(() => {
                    window.location.reload(); // Simple way to reset if stuck
                  });
                }
              }}
              className="flex items-center gap-2 px-4 py-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors font-medium"
            >
              <RefreshCw size={18} />
              Thử lại
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Scanner;
