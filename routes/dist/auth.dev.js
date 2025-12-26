"use strict";

var User = require('../models/User');

var PaidUser = require('../models/PaidUser');

var _require = require('../middleware/auth'),
    protect = _require.protect;

var crypto = require('crypto'); // @desc    Register user with payment verification
// @route   POST /api/auth/paid-signup
// @access  Public


exports.paidSignup = function _callee(req, res) {
  var _req$body, name, email, password, userType, paymentId, orderId, signature, RAZORPAY_KEY_SECRET, body, expectedSignature, existingUser, user, token;

  return regeneratorRuntime.async(function _callee$(_context) {
    while (1) {
      switch (_context.prev = _context.next) {
        case 0:
          _context.prev = 0;
          _req$body = req.body, name = _req$body.name, email = _req$body.email, password = _req$body.password, userType = _req$body.userType, paymentId = _req$body.paymentId, orderId = _req$body.orderId, signature = _req$body.signature; // Verify payment signature

          RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'aZKKjeUvoxKQHCXg12w1AP0G';
          body = orderId + "|" + paymentId;
          expectedSignature = crypto.createHmac("sha256", RAZORPAY_KEY_SECRET).update(body.toString()).digest("hex");

          if (!(expectedSignature !== signature)) {
            _context.next = 7;
            break;
          }

          return _context.abrupt("return", res.status(400).json({
            success: false,
            error: 'Payment verification failed'
          }));

        case 7:
          _context.next = 9;
          return regeneratorRuntime.awrap(User.findOne({
            email: email
          }));

        case 9:
          existingUser = _context.sent;

          if (!existingUser) {
            _context.next = 12;
            break;
          }

          return _context.abrupt("return", res.status(400).json({
            success: false,
            error: 'User already exists with this email'
          }));

        case 12:
          _context.next = 14;
          return regeneratorRuntime.awrap(User.create({
            name: name,
            email: email,
            password: password,
            userType: userType,
            isPremium: true,
            paymentId: paymentId,
            paidAt: new Date()
          }));

        case 14:
          user = _context.sent;
          // Create token
          token = user.getSignedJwtToken();
          res.status(201).json({
            success: true,
            token: token,
            user: {
              id: user._id,
              name: user.name,
              email: user.email,
              userType: user.userType,
              isPremium: user.isPremium
            }
          });
          _context.next = 23;
          break;

        case 19:
          _context.prev = 19;
          _context.t0 = _context["catch"](0);
          console.error('Paid signup error:', _context.t0);
          res.status(500).json({
            success: false,
            error: 'Server error during paid signup'
          });

        case 23:
        case "end":
          return _context.stop();
      }
    }
  }, null, null, [[0, 19]]);
}; // @desc    Register user
// @route   POST /api/auth/signup
// @access  Public


exports.signup = function _callee2(req, res) {
  var _req$body2, name, email, password, userType, existingUser, user, token;

  return regeneratorRuntime.async(function _callee2$(_context2) {
    while (1) {
      switch (_context2.prev = _context2.next) {
        case 0:
          _context2.prev = 0;
          _req$body2 = req.body, name = _req$body2.name, email = _req$body2.email, password = _req$body2.password, userType = _req$body2.userType; // Check if user already exists

          _context2.next = 4;
          return regeneratorRuntime.awrap(User.findOne({
            email: email
          }));

        case 4:
          existingUser = _context2.sent;

          if (!existingUser) {
            _context2.next = 7;
            break;
          }

          return _context2.abrupt("return", res.status(400).json({
            success: false,
            error: 'User already exists with this email'
          }));

        case 7:
          _context2.next = 9;
          return regeneratorRuntime.awrap(User.create({
            name: name,
            email: email,
            password: password,
            userType: userType
          }));

        case 9:
          user = _context2.sent;
          // Create token
          token = user.getSignedJwtToken();
          res.status(201).json({
            success: true,
            token: token,
            user: {
              id: user._id,
              name: user.name,
              email: user.email,
              userType: user.userType
            }
          });
          _context2.next = 18;
          break;

        case 14:
          _context2.prev = 14;
          _context2.t0 = _context2["catch"](0);
          console.error('Signup error:', _context2.t0);
          res.status(500).json({
            success: false,
            error: 'Server error during signup'
          });

        case 18:
        case "end":
          return _context2.stop();
      }
    }
  }, null, null, [[0, 14]]);
}; // @desc    Login user
// @route   POST /api/auth/signin
// @access  Public


exports.signin = function _callee3(req, res) {
  var _req$body3, email, password, user, isMatch, token;

  return regeneratorRuntime.async(function _callee3$(_context3) {
    while (1) {
      switch (_context3.prev = _context3.next) {
        case 0:
          _context3.prev = 0;
          _req$body3 = req.body, email = _req$body3.email, password = _req$body3.password; // Validate email & password

          if (!(!email || !password)) {
            _context3.next = 4;
            break;
          }

          return _context3.abrupt("return", res.status(400).json({
            success: false,
            error: 'Please provide an email and password'
          }));

        case 4:
          _context3.next = 6;
          return regeneratorRuntime.awrap(User.findOne({
            email: email
          }).select('+password'));

        case 6:
          user = _context3.sent;

          if (user) {
            _context3.next = 9;
            break;
          }

          return _context3.abrupt("return", res.status(401).json({
            success: false,
            error: 'Invalid credentials'
          }));

        case 9:
          _context3.next = 11;
          return regeneratorRuntime.awrap(user.matchPassword(password));

        case 11:
          isMatch = _context3.sent;

          if (isMatch) {
            _context3.next = 14;
            break;
          }

          return _context3.abrupt("return", res.status(401).json({
            success: false,
            error: 'Invalid credentials'
          }));

        case 14:
          // Update last login
          user.lastLogin = new Date();
          _context3.next = 17;
          return regeneratorRuntime.awrap(user.save());

        case 17:
          // Create token
          token = user.getSignedJwtToken();
          res.status(200).json({
            success: true,
            token: token,
            user: {
              id: user._id,
              name: user.name,
              email: user.email,
              userType: user.userType
            }
          });
          _context3.next = 25;
          break;

        case 21:
          _context3.prev = 21;
          _context3.t0 = _context3["catch"](0);
          console.error('Signin error:', _context3.t0);
          res.status(500).json({
            success: false,
            error: 'Server error during signin'
          });

        case 25:
        case "end":
          return _context3.stop();
      }
    }
  }, null, null, [[0, 21]]);
}; // @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private


exports.getMe = function _callee4(req, res) {
  var user;
  return regeneratorRuntime.async(function _callee4$(_context4) {
    while (1) {
      switch (_context4.prev = _context4.next) {
        case 0:
          _context4.prev = 0;
          _context4.next = 3;
          return regeneratorRuntime.awrap(User.findById(req.user.id));

        case 3:
          user = _context4.sent;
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
          _context4.next = 11;
          break;

        case 7:
          _context4.prev = 7;
          _context4.t0 = _context4["catch"](0);
          console.error('Get me error:', _context4.t0);
          res.status(500).json({
            success: false,
            error: 'Server error'
          });

        case 11:
        case "end":
          return _context4.stop();
      }
    }
  }, null, null, [[0, 7]]);
}; // @desc    Logout user / clear cookie
// @route   POST /api/auth/logout
// @access  Private


exports.logout = function _callee5(req, res) {
  return regeneratorRuntime.async(function _callee5$(_context5) {
    while (1) {
      switch (_context5.prev = _context5.next) {
        case 0:
          res.status(200).json({
            success: true,
            message: 'Logged out successfully'
          });

        case 1:
        case "end":
          return _context5.stop();
      }
    }
  });
}; // @desc    Save paid user details after payment
// @route   POST /api/auth/save-paid-user
// @access  Public


exports.savePaidUser = function _callee6(req, res) {
  var _req$body4, name, age, email, whatsappNo, paymentId, orderId, userType, emailRegex, whatsappRegex, paidUser;

  return regeneratorRuntime.async(function _callee6$(_context6) {
    while (1) {
      switch (_context6.prev = _context6.next) {
        case 0:
          _context6.prev = 0;
          _req$body4 = req.body, name = _req$body4.name, age = _req$body4.age, email = _req$body4.email, whatsappNo = _req$body4.whatsappNo, paymentId = _req$body4.paymentId, orderId = _req$body4.orderId, userType = _req$body4.userType; // Validation

          if (!(!name || !age || !email || !whatsappNo)) {
            _context6.next = 4;
            break;
          }

          return _context6.abrupt("return", res.status(400).json({
            success: false,
            error: 'Please provide all required fields'
          }));

        case 4:
          // Validate email format
          emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;

          if (emailRegex.test(email)) {
            _context6.next = 7;
            break;
          }

          return _context6.abrupt("return", res.status(400).json({
            success: false,
            error: 'Please provide a valid email address'
          }));

        case 7:
          // Validate WhatsApp number (10-15 digits)
          whatsappRegex = /^[0-9]{10,15}$/;

          if (whatsappRegex.test(whatsappNo)) {
            _context6.next = 10;
            break;
          }

          return _context6.abrupt("return", res.status(400).json({
            success: false,
            error: 'Please provide a valid WhatsApp number (10-15 digits)'
          }));

        case 10:
          if (!(age < 1 || age > 120)) {
            _context6.next = 12;
            break;
          }

          return _context6.abrupt("return", res.status(400).json({
            success: false,
            error: 'Please provide a valid age'
          }));

        case 12:
          _context6.next = 14;
          return regeneratorRuntime.awrap(PaidUser.create({
            name: name,
            age: age,
            email: email,
            whatsappNo: whatsappNo,
            paymentId: paymentId || null,
            orderId: orderId || null,
            userType: userType || 'entrepreneur'
          }));

        case 14:
          paidUser = _context6.sent;
          res.status(201).json({
            success: true,
            message: 'Thank you! Your information has been saved successfully.',
            data: {
              id: paidUser._id,
              name: paidUser.name,
              email: paidUser.email
            }
          });
          _context6.next = 24;
          break;

        case 18:
          _context6.prev = 18;
          _context6.t0 = _context6["catch"](0);
          console.error('Save paid user error:', _context6.t0); // Handle duplicate email error

          if (!(_context6.t0.code === 11000)) {
            _context6.next = 23;
            break;
          }

          return _context6.abrupt("return", res.status(400).json({
            success: false,
            error: 'This email has already been registered'
          }));

        case 23:
          res.status(500).json({
            success: false,
            error: 'Server error while saving your information'
          });

        case 24:
        case "end":
          return _context6.stop();
      }
    }
  }, null, null, [[0, 18]]);
};
//# sourceMappingURL=auth.dev.js.map
