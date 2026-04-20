import { QRCodeSVG } from 'qrcode.react';
import { Download, Copy, CheckCircle } from 'lucide-react';
import { useState } from 'react';

const QRGenerator = ({ productId, productName, size = 200 }) => {
  const [copied, setCopied] = useState(false);
  
  // Generate the tracking URL
  const trackingUrl = `${window.location.origin}/track/${productId}`;
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };
  
  const handleDownload = () => {
    const svg = document.getElementById(`qr-${productId}`);
    if (!svg) return;
    
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = size;
      canvas.height = size;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      
      const pngUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `qr-${productId}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };
    
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };
  
  return (
    <div className="qr-container">
      <div className="qr-code">
        <QRCodeSVG
          id={`qr-${productId}`}
          value={trackingUrl}
          size={size}
          level="H"
          includeMargin={true}
          bgColor="#ffffff"
          fgColor="#111827"
        />
      </div>
      
      {productName && (
        <h4 style={{ marginBottom: '0.5rem', color: 'var(--gray-800)' }}>
          {productName}
        </h4>
      )}
      
      <code className="qr-product-id">
        {productId}
      </code>
      
      <div className="flex gap-2 mt-4">
        <button onClick={handleCopy} className="btn btn-secondary btn-sm">
          {copied ? (
            <>
              <CheckCircle size={16} />
              Copied!
            </>
          ) : (
            <>
              <Copy size={16} />
              Copy URL
            </>
          )}
        </button>
        
        <button onClick={handleDownload} className="btn btn-primary btn-sm">
          <Download size={16} />
          Download QR
        </button>
      </div>
    </div>
  );
};

export default QRGenerator;
