// Create QR code generator using qrcode library
// Input: productId
// Output: base64 QR image

const QRCode = require('qrcode');

/**
 * Generate QR code for a product
 * @param {String} productId - The unique product ID
 * @param {Object} options - Optional QR code options
 * @returns {Promise<String>} - Base64 encoded QR code image
 */
const generateProductQR = async (productId, options = {}) => {
    try {
        // Build the tracking URL that the QR code will encode
        const trackingUrl = options.baseUrl 
            ? `${options.baseUrl}/track/${productId}`
            : `/api/transactions/${productId}`;

        // Default QR code options
        const qrOptions = {
            type: 'image/png',
            quality: 0.92,
            margin: 2,
            width: options.width || 300,
            color: {
                dark: options.darkColor || '#000000',
                light: options.lightColor || '#FFFFFF'
            },
            errorCorrectionLevel: 'H' // High error correction
        };

        // Generate QR code as base64 data URL
        const qrCodeDataUrl = await QRCode.toDataURL(trackingUrl, qrOptions);

        return qrCodeDataUrl;
    } catch (error) {
        console.error('QR Code Generation Error:', error);
        throw new Error(`Failed to generate QR code: ${error.message}`);
    }
};

/**
 * Generate QR code with embedded product info
 * @param {Object} productData - Product information to embed
 * @returns {Promise<String>} - Base64 encoded QR code image
 */
const generateDetailedQR = async (productData) => {
    try {
        // Create a JSON payload with product details
        const payload = JSON.stringify({
            id: productData.productId,
            name: productData.productName,
            farmer: productData.farmerName,
            created: productData.createdAt,
            track: `/api/transactions/${productData.productId}`
        });

        const qrOptions = {
            type: 'image/png',
            quality: 0.92,
            margin: 2,
            width: 300,
            errorCorrectionLevel: 'M'
        };

        const qrCodeDataUrl = await QRCode.toDataURL(payload, qrOptions);

        return qrCodeDataUrl;
    } catch (error) {
        console.error('Detailed QR Code Generation Error:', error);
        throw new Error(`Failed to generate detailed QR code: ${error.message}`);
    }
};

/**
 * Generate QR code as Buffer (for file storage)
 * @param {String} productId - The unique product ID
 * @returns {Promise<Buffer>} - QR code as Buffer
 */
const generateQRBuffer = async (productId) => {
    try {
        const trackingUrl = `/api/transactions/${productId}`;
        
        const qrOptions = {
            type: 'png',
            margin: 2,
            width: 300,
            errorCorrectionLevel: 'H'
        };

        const buffer = await QRCode.toBuffer(trackingUrl, qrOptions);
        return buffer;
    } catch (error) {
        console.error('QR Code Buffer Generation Error:', error);
        throw new Error(`Failed to generate QR code buffer: ${error.message}`);
    }
};

/**
 * Generate QR code as SVG string
 * @param {String} productId - The unique product ID
 * @returns {Promise<String>} - QR code as SVG string
 */
const generateQRSVG = async (productId) => {
    try {
        const trackingUrl = `/api/transactions/${productId}`;
        
        const svgString = await QRCode.toString(trackingUrl, {
            type: 'svg',
            margin: 2,
            width: 300,
            errorCorrectionLevel: 'H'
        });

        return svgString;
    } catch (error) {
        console.error('QR Code SVG Generation Error:', error);
        throw new Error(`Failed to generate QR code SVG: ${error.message}`);
    }
};

module.exports = {
    generateProductQR,
    generateDetailedQR,
    generateQRBuffer,
    generateQRSVG
};
