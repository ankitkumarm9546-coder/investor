"use strict";

function _toConsumableArray(arr) { return _arrayWithoutHoles(arr) || _iterableToArray(arr) || _nonIterableSpread(); }

function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance"); }

function _iterableToArray(iter) { if (Symbol.iterator in Object(iter) || Object.prototype.toString.call(iter) === "[object Arguments]") return Array.from(iter); }

function _arrayWithoutHoles(arr) { if (Array.isArray(arr)) { for (var i = 0, arr2 = new Array(arr.length); i < arr.length; i++) { arr2[i] = arr[i]; } return arr2; } }

var express = require('express');

var cors = require('cors');

var path = require('path');

var fs = require('fs').promises;

var mongoose = require('mongoose');

var Razorpay = require('razorpay');

require('dotenv').config();

var app = express();
var PORT = process.env.PORT || 3000; // Connect to MongoDB

mongoose.connect(process.env.MONGODB_URI).then(function () {
  return console.log('✅ MongoDB Connected');
})["catch"](function (err) {
  return console.error('❌ MongoDB connection error:', err);
}); // Initialize Razorpay

var razorpay = new Razorpay({
  key_id: 'rzp_live_SU1WH99Cd7PMny',
  key_secret: 'aZKKjeUvoxKQHCXg12w1AP0G'
}); // Middleware

app.use(cors());
app.use(express.json());
app.use(express["static"](path.join(__dirname, 'public'))); // Import auth routes and middleware

var _require = require('./routes/auth'),
    paidSignup = _require.paidSignup,
    signup = _require.signup,
    signin = _require.signin,
    getMe = _require.getMe,
    logout = _require.logout;

var _require2 = require('./middleware/auth'),
    protect = _require2.protect; // Load investors data from JSON file


var investorsData = [];

function loadInvestorsData() {
  var data, jsonData;
  return regeneratorRuntime.async(function loadInvestorsData$(_context) {
    while (1) {
      switch (_context.prev = _context.next) {
        case 0:
          _context.prev = 0;
          _context.next = 3;
          return regeneratorRuntime.awrap(fs.readFile('public/investors.json', 'utf8'));

        case 3:
          data = _context.sent;
          jsonData = JSON.parse(data);
          investorsData = jsonData.data || [];
          console.log("\uD83D\uDCCA Loaded ".concat(investorsData.length, " investors from investors.json"));
          _context.next = 13;
          break;

        case 9:
          _context.prev = 9;
          _context.t0 = _context["catch"](0);
          console.error('❌ Error loading investors data:', _context.t0);
          investorsData = [];

        case 13:
        case "end":
          return _context.stop();
      }
    }
  }, null, null, [[0, 9]]);
} // API Routes
// Get all investors with filtering


app.get('/api/investors', function (req, res) {
  try {
    var filteredInvestors = _toConsumableArray(investorsData);

    var _req$query = req.query,
        search = _req$query.search,
        industry = _req$query.industry,
        stage = _req$query.stage,
        type = _req$query.type,
        checkSize = _req$query.checkSize; // Apply filters

    if (search) {
      var searchTerm = search.toLowerCase();
      filteredInvestors = filteredInvestors.filter(function (investor) {
        var fieldData = investor.fieldData;
        var name = (fieldData['investor-name'] || '').toLowerCase();
        var bio = (fieldData['profile-bio'] || '').toLowerCase();
        var sectors = (fieldData['investor-sectors'] || []).join(' ').toLowerCase();
        var portfolio = (fieldData['pc-rt'] || '').toLowerCase();
        return name.includes(searchTerm) || bio.includes(searchTerm) || sectors.includes(searchTerm) || portfolio.includes(searchTerm);
      });
    }

    if (industry) {
      filteredInvestors = filteredInvestors.filter(function (investor) {
        var fieldData = investor.fieldData;
        return fieldData['investor-sectors'] && fieldData['investor-sectors'].includes(industry);
      });
    }

    if (stage) {
      filteredInvestors = filteredInvestors.filter(function (investor) {
        var fieldData = investor.fieldData;
        return fieldData['best-suited-for-2'] === stage;
      });
    }

    if (type) {
      filteredInvestors = filteredInvestors.filter(function (investor) {
        var fieldData = investor.fieldData;
        return fieldData['angel-investor'] === type;
      });
    }

    if (checkSize) {
      filteredInvestors = filteredInvestors.filter(function (investor) {
        var fieldData = investor.fieldData;
        return fieldData['cheque-size-sorting-hide'] === checkSize;
      });
    }

    res.json({
      success: true,
      data: filteredInvestors,
      total: filteredInvestors.length,
      filters: {
        search: search,
        industry: industry,
        stage: stage,
        type: type,
        checkSize: checkSize
      }
    });
  } catch (error) {
    console.error('❌ Error filtering investors:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to filter investors'
    });
  }
}); // Get filter options

app.get('/api/filters', function (req, res) {
  try {
    var industries = new Set();
    var stages = new Set();
    var types = new Set();
    var checkSizes = new Set();
    investorsData.forEach(function (investor) {
      var fieldData = investor.fieldData; // Industries

      if (fieldData['investor-sectors']) {
        fieldData['investor-sectors'].forEach(function (sector) {
          industries.add(sector);
        });
      } // Stages


      if (fieldData['best-suited-for-2']) {
        stages.add(fieldData['best-suited-for-2']);
      } // Types


      if (fieldData['angel-investor']) {
        types.add(fieldData['angel-investor']);
      } // Check sizes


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
}); // Get statistics

app.get('/api/stats', function (req, res) {
  try {
    var industries = new Set();
    var stages = new Set();
    var types = new Set();
    var checkSizes = new Set();
    var totalPortfolioCompanies = 0;
    var totalSectors = 0;
    investorsData.forEach(function (investor) {
      var fieldData = investor.fieldData; // Industries

      if (fieldData['investor-sectors']) {
        fieldData['investor-sectors'].forEach(function (sector) {
          industries.add(sector);
        });
        totalSectors += fieldData['investor-sectors'].length;
      } // Stages


      if (fieldData['best-suited-for-2']) {
        stages.add(fieldData['best-suited-for-2']);
      } // Types


      if (fieldData['angel-investor']) {
        types.add(fieldData['angel-investor']);
      } // Check sizes


      if (fieldData['cheque-size-sorting-hide']) {
        checkSizes.add(fieldData['cheque-size-sorting-hide']);
      } // Portfolio companies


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
        totalPortfolioCompanies: totalPortfolioCompanies,
        totalSectors: totalSectors,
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
}); // Auth routes

app.post('/api/auth/paid-signup', paidSignup);
app.post('/api/auth/signup', signup);
app.post('/api/auth/signin', signin);
app.get('/api/auth/me', protect, getMe);
app.post('/api/auth/logout', protect, logout); // Health check

app.get('/api/health', function (req, res) {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    dataSource: 'JSON file',
    totalInvestors: investorsData.length,
    uptime: process.uptime(),
    mongoStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
}); // Serve the main HTML file

app.get('/', function (req, res) {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
}); // Payment Routes
// Create order endpoint

app.post('/api/create-order', function _callee(req, res) {
  var _req$body, product_type, amount, product_name, currency, order;

  return regeneratorRuntime.async(function _callee$(_context2) {
    while (1) {
      switch (_context2.prev = _context2.next) {
        case 0:
          _context2.prev = 0;
          _req$body = req.body, product_type = _req$body.product_type, amount = _req$body.amount, product_name = _req$body.product_name, currency = _req$body.currency; // Create Razorpay order

          _context2.next = 4;
          return regeneratorRuntime.awrap(razorpay.orders.create({
            amount: amount * 100,
            // Convert to paise
            currency: currency || 'INR',
            receipt: "order_".concat(Date.now()),
            notes: {
              product_type: product_type,
              product_name: product_name
            }
          }));

        case 4:
          order = _context2.sent;
          console.log('Order created:', order);
          res.json(order);
          _context2.next = 13;
          break;

        case 9:
          _context2.prev = 9;
          _context2.t0 = _context2["catch"](0);
          console.error('Error creating order:', _context2.t0);
          res.status(500).json({
            error: 'Failed to create order',
            details: _context2.t0.message
          });

        case 13:
        case "end":
          return _context2.stop();
      }
    }
  }, null, null, [[0, 9]]);
}); // Payment verification endpoint

app.post('/api/verify-payment', function _callee2(req, res) {
  var _req$body2, razorpay_order_id, razorpay_payment_id, razorpay_signature, text, crypto, signature;

  return regeneratorRuntime.async(function _callee2$(_context3) {
    while (1) {
      switch (_context3.prev = _context3.next) {
        case 0:
          try {
            _req$body2 = req.body, razorpay_order_id = _req$body2.razorpay_order_id, razorpay_payment_id = _req$body2.razorpay_payment_id, razorpay_signature = _req$body2.razorpay_signature; // Verify payment signature

            text = "".concat(razorpay_order_id, "|").concat(razorpay_payment_id);
            crypto = require('crypto');
            signature = crypto.createHmac('sha256', 'aZKKjeUvoxKQHCXg12w1AP0G').update(text).digest('hex');

            if (signature === razorpay_signature) {
              res.json({
                verified: true,
                message: 'Payment verified successfully'
              });
            } else {
              res.status(400).json({
                verified: false,
                message: 'Invalid signature'
              });
            }
          } catch (error) {
            console.error('Error verifying payment:', error);
            res.status(500).json({
              error: 'Failed to verify payment',
              details: error.message
            });
          }

        case 1:
        case "end":
          return _context3.stop();
      }
    }
  });
}); // Error handling middleware

app.use(function (err, req, res, next) {
  console.error('❌ Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
}); // 404 handler

app.use(function (req, res) {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
}); // Start server

function startServer() {
  return regeneratorRuntime.async(function startServer$(_context4) {
    while (1) {
      switch (_context4.prev = _context4.next) {
        case 0:
          _context4.next = 2;
          return regeneratorRuntime.awrap(loadInvestorsData());

        case 2:
          app.listen(PORT, function () {
            console.log("\uD83D\uDE80 Server running on http://localhost:".concat(PORT));
            console.log("\uD83D\uDCCA Serving data from investors.json");
            console.log("\uD83D\uDD0D API endpoints available at /api/*");
            console.log("\uD83C\uDF10 Frontend served from root directory");
          });

        case 3:
        case "end":
          return _context4.stop();
      }
    }
  });
}

startServer()["catch"](console.error);
//# sourceMappingURL=server.dev.js.map
