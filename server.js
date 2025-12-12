const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const mongoose = require('mongoose');
const Razorpay = require('razorpay');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB connection error:', err));

// Initialize Razorpay
const razorpay = new Razorpay({
    key_id: 'rzp_live_SU1WH99Cd7PMny',
    key_secret: 'aZKKjeUvoxKQHCXg12w1AP0G'
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Import auth routes and middleware
const { paidSignup, signup, signin, getMe, logout } = require('./routes/auth');
const { protect } = require('./middleware/auth');

// Load investors data from JSON file
let investorsData = [];

async function loadInvestorsData() {
    try {
        const data = await fs.readFile('public/investors.json', 'utf8');
        const jsonData = JSON.parse(data);
        investorsData = jsonData.data || [];
        console.log(`📊 Loaded ${investorsData.length} investors from investors.json`);
    } catch (error) {
        console.error('❌ Error loading investors data:', error);
        investorsData = [];
    }
}

// API Routes

// Get all investors with filtering
app.get('/api/investors', (req, res) => {
    try {
        let filteredInvestors = [...investorsData];
        const { search, industry, stage, type, checkSize } = req.query;

        // Apply filters
        if (search) {
            const searchTerm = search.toLowerCase();
            filteredInvestors = filteredInvestors.filter(investor => {
                const fieldData = investor.fieldData;
                const name = (fieldData['investor-name'] || '').toLowerCase();
                const bio = (fieldData['profile-bio'] || '').toLowerCase();
                const sectors = (fieldData['investor-sectors'] || []).join(' ').toLowerCase();
                const portfolio = (fieldData['pc-rt'] || '').toLowerCase();
                
                return name.includes(searchTerm) || 
                       bio.includes(searchTerm) || 
                       sectors.includes(searchTerm) ||
                       portfolio.includes(searchTerm);
            });
        }

        if (industry) {
            filteredInvestors = filteredInvestors.filter(investor => {
                const fieldData = investor.fieldData;
                return fieldData['investor-sectors'] && 
                       fieldData['investor-sectors'].includes(industry);
            });
        }

        if (stage) {
            filteredInvestors = filteredInvestors.filter(investor => {
                const fieldData = investor.fieldData;
                return fieldData['best-suited-for-2'] === stage;
            });
        }

        if (type) {
            filteredInvestors = filteredInvestors.filter(investor => {
                const fieldData = investor.fieldData;
                return fieldData['angel-investor'] === type;
            });
        }

        if (checkSize) {
            filteredInvestors = filteredInvestors.filter(investor => {
                const fieldData = investor.fieldData;
                return fieldData['cheque-size-sorting-hide'] === checkSize;
            });
        }

        res.json({
            success: true,
            data: filteredInvestors,
            total: filteredInvestors.length,
            filters: { search, industry, stage, type, checkSize }
        });
    } catch (error) {
        console.error('❌ Error filtering investors:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to filter investors'
        });
    }
});

// Get filter options
app.get('/api/filters', (req, res) => {
    try {
        const industries = new Set();
        const stages = new Set();
        const types = new Set();
        const checkSizes = new Set();

        investorsData.forEach(investor => {
            const fieldData = investor.fieldData;
            
            // Industries
            if (fieldData['investor-sectors']) {
                fieldData['investor-sectors'].forEach(sector => {
                    industries.add(sector);
                });
            }
            
            // Stages
            if (fieldData['best-suited-for-2']) {
                stages.add(fieldData['best-suited-for-2']);
            }
            
            // Types
            if (fieldData['angel-investor']) {
                types.add(fieldData['angel-investor']);
            }
            
            // Check sizes
            if (fieldData['cheque-size-sorting-hide']) {
                checkSizes.add(fieldData['cheque-size-sorting-hide']);
            }
        });

        res.json({
            success: true,
            data: {
                industries: Array.from(industries).sort(),
                stages: Array.from(stages).sort(),
                types: Array.from(types).sort(),
                checkSizes: Array.from(checkSizes).sort()
            }
        });
    } catch (error) {
        console.error('❌ Error getting filters:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get filters'
        });
    }
});

// Get statistics
app.get('/api/stats', (req, res) => {
    try {
        const industries = new Set();
        const stages = new Set();
        const types = new Set();
        const checkSizes = new Set();
        let totalPortfolioCompanies = 0;
        let totalSectors = 0;

        investorsData.forEach(investor => {
            const fieldData = investor.fieldData;
            
            // Industries
            if (fieldData['investor-sectors']) {
                fieldData['investor-sectors'].forEach(sector => {
                    industries.add(sector);
                });
                totalSectors += fieldData['investor-sectors'].length;
            }
            
            // Stages
            if (fieldData['best-suited-for-2']) {
                stages.add(fieldData['best-suited-for-2']);
            }
            
            // Types
            if (fieldData['angel-investor']) {
                types.add(fieldData['angel-investor']);
            }
            
            // Check sizes
            if (fieldData['cheque-size-sorting-hide']) {
                checkSizes.add(fieldData['cheque-size-sorting-hide']);
            }
            
            // Portfolio companies
            if (fieldData['portfolio-cos']) {
                totalPortfolioCompanies++;
            }
        });

        res.json({
            success: true,
            data: {
                totalInvestors: investorsData.length,
                totalIndustries: industries.size,
                totalStages: stages.size,
                totalTypes: types.size,
                totalCheckSizes: checkSizes.size,
                totalPortfolioCompanies,
                totalSectors,
                averageSectorsPerInvestor: totalSectors / investorsData.length
            }
        });
    } catch (error) {
        console.error('❌ Error getting stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get statistics'
        });
    }
});

// Auth routes
app.post('/api/auth/paid-signup', paidSignup);
app.post('/api/auth/signup', signup);
app.post('/api/auth/signin', signin);
app.get('/api/auth/me', protect, getMe);
app.post('/api/auth/logout', protect, logout);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        dataSource: 'JSON file',
        totalInvestors: investorsData.length,
        uptime: process.uptime(),
        mongoStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Payment Routes
// Create order endpoint
app.post('/api/create-order', async (req, res) => {
    try {
        const { product_type, amount, product_name, currency } = req.body;
        
        // Create Razorpay order
        const order = await razorpay.orders.create({
            amount: amount * 100, // Convert to paise
            currency: currency || 'INR',
            receipt: `order_${Date.now()}`,
            notes: {
                product_type: product_type,
                product_name: product_name
            }
        });
        
        console.log('Order created:', order);
        res.json(order);
        
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ 
            error: 'Failed to create order',
            details: error.message 
        });
    }
});

// Payment verification endpoint
app.post('/api/verify-payment', async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        
        // Verify payment signature
        const text = `${razorpay_order_id}|${razorpay_payment_id}`;
        const crypto = require('crypto');
        const signature = crypto
            .createHmac('sha256', 'aZKKjeUvoxKQHCXg12w1AP0G')
            .update(text)
            .digest('hex');
        
        if (signature === razorpay_signature) {
            res.json({ verified: true, message: 'Payment verified successfully' });
        } else {
            res.status(400).json({ verified: false, message: 'Invalid signature' });
        }
        
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ 
            error: 'Failed to verify payment',
            details: error.message 
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('❌ Server error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found'
    });
});

// Start server
async function startServer() {
    await loadInvestorsData();
    
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`📊 Serving data from investors.json`);
        console.log(`🔍 API endpoints available at /api/*`);
        console.log(`🌐 Frontend served from root directory`);
    });
}

startServer().catch(console.error);
