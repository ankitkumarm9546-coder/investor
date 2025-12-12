"use strict";

var mongoose = require('mongoose');

var bcrypt = require('bcryptjs');

var jwt = require('jsonwebtoken');

var userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  userType: {
    type: String,
    required: [true, 'Please select your role'],
    "enum": ['entrepreneur', 'investor'],
    "default": 'entrepreneur'
  },
  isActive: {
    type: Boolean,
    "default": true
  },
  lastLogin: {
    type: Date,
    "default": Date.now
  },
  isPremium: {
    type: Boolean,
    "default": false
  },
  paymentId: {
    type: String,
    "default": null
  },
  paidAt: {
    type: Date,
    "default": null
  }
}, {
  timestamps: true
}); // Encrypt password before saving

userSchema.pre('save', function _callee(next) {
  var salt;
  return regeneratorRuntime.async(function _callee$(_context) {
    while (1) {
      switch (_context.prev = _context.next) {
        case 0:
          if (!this.isModified('password')) {
            next();
          }

          _context.next = 3;
          return regeneratorRuntime.awrap(bcrypt.genSalt(10));

        case 3:
          salt = _context.sent;
          _context.next = 6;
          return regeneratorRuntime.awrap(bcrypt.hash(this.password, salt));

        case 6:
          this.password = _context.sent;

        case 7:
        case "end":
          return _context.stop();
      }
    }
  }, null, this);
}); // Sign JWT and return

userSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({
    id: this._id,
    email: this.email,
    userType: this.userType
  }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
}; // Match user entered password to hashed password in database


userSchema.methods.matchPassword = function _callee2(enteredPassword) {
  return regeneratorRuntime.async(function _callee2$(_context2) {
    while (1) {
      switch (_context2.prev = _context2.next) {
        case 0:
          _context2.next = 2;
          return regeneratorRuntime.awrap(bcrypt.compare(enteredPassword, this.password));

        case 2:
          return _context2.abrupt("return", _context2.sent);

        case 3:
        case "end":
          return _context2.stop();
      }
    }
  }, null, this);
};

module.exports = mongoose.model('User', userSchema);
//# sourceMappingURL=User.dev.js.map
