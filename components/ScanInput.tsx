
import React, { useState } from 'react';
import { Scan } from 'lucide-react';
import Scanner from './Scanner';

interface ScanInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  onScanSuccess?: (decodedText: string) => void;
}

const ScanInput: React.FC<ScanInputProps> = ({ 
  value, 
  onChange, 
  placeholder, 
  label, 
  className = "",
  onScanSuccess
}) => {
  const [showScanner, setShowScanner] = useState(false);

  const handleScan = (decodedText: string) => {
    onChange(decodedText);
    if (onScanSuccess) {
      onScanSuccess(decodedText);
    }
    setShowScanner(false);
  };

  return (
    <div className={`space-y-1 ${className}`}>
      {label && <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">{label}</label>}
      <div className="relative group">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-4 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
        />
        <button
          type="button"
          onClick={() => setShowScanner(true)}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
          title="Quét mã"
        >
          <Scan size={18} />
        </button>
      </div>

      {showScanner && (
        <Scanner 
          onScan={handleScan} 
          onClose={() => setShowScanner(false)} 
        />
      )}
    </div>
  );
};

export default ScanInput;
