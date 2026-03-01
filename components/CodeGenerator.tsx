
import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import Barcode from 'react-barcode';
import { Printer, Download, X } from 'lucide-react';

interface CodeGeneratorProps {
  value: string;
  label?: string;
  onClose: () => void;
}

const CodeGenerator: React.FC<CodeGeneratorProps> = ({ value, label, onClose }) => {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (!printRef.current) return;
    
    const printContent = printRef.current.innerHTML;
    const windowUrl = 'about:blank';
    const uniqueName = new Date().getTime();
    const windowName = 'Print' + uniqueName;
    
    const printWindow = window.open(windowUrl, windowName, 'left=500,top=500,width=900,height=900');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>In mã vạch - ${label || value}</title>
            <style>
              body { 
                display: flex; 
                flex-direction: column; 
                align-items: center; 
                justify-content: center; 
                height: 100vh; 
                margin: 0;
                font-family: sans-serif;
              }
              .label { margin-top: 10px; font-weight: bold; font-size: 18px; }
              @media print {
                body { height: auto; }
              }
            </style>
          </head>
          <body>
            ${printContent}
            <script>
              window.onload = function() {
                window.print();
                window.close();
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-4 border-b flex items-center justify-between bg-gray-50">
          <h2 className="font-semibold text-gray-800 text-lg">Tạo mã tài sản</h2>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>
        
        <div className="p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* QR Code Section */}
            <div className="flex flex-col items-center gap-4 p-4 border rounded-xl bg-white shadow-sm">
              <span className="text-sm font-medium text-gray-500 uppercase tracking-wider">QR Code</span>
              <div className="p-2 bg-white border rounded-lg">
                <QRCodeSVG value={value} size={150} level="H" includeMargin={true} />
              </div>
              <p className="text-xs text-gray-400 font-mono">{value}</p>
            </div>

            {/* Barcode Section */}
            <div className="flex flex-col items-center gap-4 p-4 border rounded-xl bg-white shadow-sm">
              <span className="text-sm font-medium text-gray-500 uppercase tracking-wider">Barcode</span>
              <div className="flex items-center justify-center h-[150px] w-full overflow-hidden">
                <Barcode 
                  value={value} 
                  width={1.5} 
                  height={60} 
                  fontSize={14}
                  background="#ffffff"
                />
              </div>
              <p className="text-xs text-gray-400 font-mono">{value}</p>
            </div>
          </div>

          {/* Hidden Print Content */}
          <div className="hidden">
            <div ref={printRef} className="flex flex-col items-center">
              <div className="mb-4">
                <QRCodeSVG value={value} size={200} level="H" includeMargin={true} />
              </div>
              <div className="mb-4">
                <Barcode value={value} width={2} height={80} />
              </div>
              {label && <div className="label">{label}</div>}
              <div className="label" style={{ fontSize: '14px', color: '#666' }}>{value}</div>
            </div>
          </div>

          <div className="mt-8 flex gap-3">
            <button
              onClick={handlePrint}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 rounded-xl hover:bg-indigo-700 transition-colors font-semibold shadow-lg shadow-indigo-200"
            >
              <Printer size={20} />
              In Nhãn
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodeGenerator;
