const User = require('../models/User');
const PaidUser = require('../models/PaidUser');
const { protect } = require('../middleware/auth');
const crypto = require('crypto');

// @desc    Register user with payment verification
// @route   POST /api/auth/paid-signup
// @access  Public
exports.paidSignup = async (req, res) => {
    try {
        const { name, email, password, userType, paymentId, orderId, signature } = req.body;

        // Verify payment signature
        const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'aZKKjeUvoxKQHCXg12w1AP0G';
        const body = orderId + "|" + paymentId;
        const expectedSignature = crypto
            .createHmac("sha256", RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature !== signature) {
            return res.status(400).json({
                success: false,
                error: 'Payment verification failed'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: 'User already exists with this email'
            });
        }

        // Create user with premium access
        const user = await User.create({
            name,
            email,
            password,
            userType,
            isPremium: true,
            paymentId: paymentId,
            paidAt: new Date()
        });

        // Create token
        const token = user.getSignedJwtToken();

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                userType: user.userType,
                isPremium: user.isPremium
            }
        });
    } catch (error) {
        console.error('Paid signup error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error during paid signup'
        });
    }
};

// @desc    Register user
// @route   POST /api/auth/signup
// @access  Public
exports.signup = async (req, res) => {
    try {
        const { name, email, password, userType } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: 'User already exists with this email'
            });
        }

        // Create user
        const user = await User.create({
            name,
            email,
            password,
            userType
        });

        // Create token
        const token = user.getSignedJwtToken();

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                userType: user.userType
            }
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error during signup'
        });
    }
};

// @desc    Login user
// @route   POST /api/auth/signin
// @access  Public
exports.signin = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate email & password
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Please provide an email and password'
            });
        }

        // Check for user
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        // Check if password matches
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        // Create token
        const token = user.getSignedJwtToken();

        res.status(200).json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                userType: user.userType
            }
        });
    } catch (error) {
        console.error('Signin error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error during signin'
        });
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                userType: user.userType,
                lastLogin: user.lastLogin
            }
        });
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({
            success: false,
            error: 'Server error'
        });
    }
};

// @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Logged out successfully'
    });
};

// @desc    Save paid user details after payment
// @route   POST /api/auth/save-paid-user
// @access  Public
exports.savePaidUser = async (req, res) => {
    try {
        const { name, age, email, whatsappNo, paymentId, orderId, userType } = req.body;

        // Validation
        if (!name || !age || !email || !whatsappNo) {
            return res.status(400).json({
                success: false,
                error: 'Please provide all required fields'
            });
        }

        // Validate email format
        const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid email address'
            });
        }

        // Validate WhatsApp number (10-15 digits)
        const whatsappRegex = /^[0-9]{10,15}$/;
        if (!whatsappRegex.test(whatsappNo)) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid WhatsApp number (10-15 digits)'
            });
        }

        // Validate age
        if (age < 1 || age > 120) {
            return res.status(400).json({
                success: false,
                error: 'Please provide a valid age'
            });
        }

        // Create paid user record
        const paidUser = await PaidUser.create({
            name,
            age,
            email,
            whatsappNo,
            paymentId: paymentId || null,
            orderId: orderId || null,
            userType: userType || 'entrepreneur'
        });

        res.status(201).json({
            success: true,
            message: 'Thank you! Your information has been saved successfully.',
            data: {
                id: paidUser._id,
                name: paidUser.name,
                email: paidUser.email
            }
        });
    } catch (error) {
        console.error('Save paid user error:', error);
        
        // Handle duplicate email error
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                error: 'This email has already been registered'
            });
        }

        res.status(500).json({
            success: false,
            error: 'Server error while saving your information'
        });
    }
};
