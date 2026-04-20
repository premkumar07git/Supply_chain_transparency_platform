import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode';
import { Camera, XCircle, AlertCircle } from 'lucide-react';

const QRScanner = ({ onScan, onError }) => {
  const scannerRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const scannerId = 'qr-scanner-container';

  useEffect(() => {
    return () => {
      // Cleanup scanner on unmount
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
      }
    };
  }, []);

  const startScanning = () => {
    setIsScanning(true);
    setError('');

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0,
      supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA]
    };

    scannerRef.current = new Html5QrcodeScanner(scannerId, config, false);

    scannerRef.current.render(
      (decodedText) => {
        // Extract product ID from URL or use as-is
        let productId = decodedText;
        
        // Check if it's a URL with /track/ path
        const match = decodedText.match(/\/track\/([a-zA-Z0-9-]+)/);
        if (match) {
          productId = match[1];
        }
        
        // Stop scanning
        if (scannerRef.current) {
          scannerRef.current.clear().catch(console.error);
        }
        setIsScanning(false);
        
        // Callback with product ID
        if (onScan) {
          onScan(productId);
        }
      },
      (errorMessage) => {
        // Only report actual errors, not "no QR found" messages
        if (!errorMessage.includes('No QR code found')) {
          console.error('QR Scan error:', errorMessage);
        }
      }
    );
  };

  const stopScanning = () => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(console.error);
    }
    setIsScanning(false);
  };

  return (
    <div className="qr-scanner-container">
      {error && (
        <div className="alert alert-error mb-4">
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      
      {!isScanning ? (
        <div className="text-center">
          <button onClick={startScanning} className="btn btn-primary btn-lg">
            <Camera size={20} />
            Start QR Scanner
          </button>
          <p className="text-sm text-gray-500 mt-2">
            Scan a product QR code to view its supply chain history
          </p>
        </div>
      ) : (
        <div>
          <div 
            id={scannerId} 
            className="qr-scanner-video"
            style={{ 
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden'
            }}
          />
          
          <button 
            onClick={stopScanning} 
            className="btn btn-danger w-full mt-4"
          >
            <XCircle size={18} />
            Stop Scanner
          </button>
        </div>
      )}
    </div>
  );
};

export default QRScanner;
