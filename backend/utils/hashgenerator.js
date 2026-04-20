// Create a utility function that:
// Takes transaction data and previousHash
// Generates SHA-256 hash
// Returns the hash

const crypto = require('crypto');

/**
 * Generate SHA-256 hash for transaction data
 * @param {Object} transactionData - The transaction data to hash
 * @param {String} previousHash - The hash of the previous transaction
 * @returns {String} - The generated SHA-256 hash
 */
const generateHash = (transactionData, previousHash) => {
    // Create a consistent string representation of the data
    const dataToHash = {
        productId: transactionData.productId,
        actorId: transactionData.actorId?.toString() || transactionData.actorId,
        actorRole: transactionData.actorRole,
        actionType: transactionData.actionType,
        data: transactionData.data,
        timestamp: transactionData.timestamp instanceof Date 
            ? transactionData.timestamp.toISOString() 
            : transactionData.timestamp,
        previousHash: previousHash
    };

    // Convert to JSON string with sorted keys for consistency
    const jsonString = JSON.stringify(dataToHash, Object.keys(dataToHash).sort());

    // Generate SHA-256 hash
    const hash = crypto
        .createHash('sha256')
        .update(jsonString, 'utf8')
        .digest('hex');

    return hash;
};

/**
 * Verify if a hash is valid for given data
 * @param {Object} transactionData - The transaction data
 * @param {String} previousHash - The previous hash
 * @param {String} currentHash - The hash to verify
 * @returns {Boolean} - True if hash is valid
 */
const verifyHash = (transactionData, previousHash, currentHash) => {
    const calculatedHash = generateHash(transactionData, previousHash);
    return calculatedHash === currentHash;
};

/**
 * Generate genesis hash (for first transaction)
 * @param {Object} transactionData - The first transaction data
 * @returns {String} - The generated hash
 */
const generateGenesisHash = (transactionData) => {
    return generateHash(transactionData, '0');
};

module.exports = {
    generateHash,
    verifyHash,
    generateGenesisHash
};
