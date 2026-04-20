// Create role-based authorization middleware
// Accept allowed roles as arguments
// Block unauthorized access

const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            // Check if user is authenticated
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required. Please login first.'
                });
            }

            // Check if user's role is in the allowed roles
            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    message: `Access denied. This action requires one of the following roles: ${allowedRoles.join(', ')}`,
                    yourRole: req.user.role,
                    requiredRoles: allowedRoles
                });
            }

            // User has permission, proceed
            next();
        } catch (error) {
            console.error('Role Middleware Error:', error);
            return res.status(500).json({
                success: false,
                message: 'Authorization check failed. Please try again.'
            });
        }
    };
};

// Predefined role groups for convenience
const roles = {
    FARMER: 'Farmer',
    TRANSPORTER: 'Transporter',
    WHOLESALER: 'Wholesaler',
    RETAILER: 'Retailer',
    CONSUMER: 'Consumer',
    ADMIN: 'Admin'
};

// Role group shortcuts
const supplyChainActors = [roles.FARMER, roles.TRANSPORTER, roles.WHOLESALER, roles.RETAILER];
const sellers = [roles.WHOLESALER, roles.RETAILER];
const allRoles = Object.values(roles);

module.exports = { 
    roleMiddleware, 
    roles,
    supplyChainActors,
    sellers,
    allRoles
};
