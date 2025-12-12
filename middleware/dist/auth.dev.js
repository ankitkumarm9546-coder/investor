"use strict";

var jwt = require('jsonwebtoken');

var User = require('../models/User'); // Protect routes


exports.protect = function _callee(req, res, next) {
  var token, decoded;
  return regeneratorRuntime.async(function _callee$(_context) {
    while (1) {
      switch (_context.prev = _context.next) {
        case 0:
          if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
          } // Make sure token exists


          if (token) {
            _context.next = 3;
            break;
          }

          return _context.abrupt("return", res.status(401).json({
            success: false,
            error: 'Not authorized to access this route'
          }));

        case 3:
          _context.prev = 3;
          // Verify token
          decoded = jwt.verify(token, process.env.JWT_SECRET);
          _context.next = 7;
          return regeneratorRuntime.awrap(User.findById(decoded.id));

        case 7:
          req.user = _context.sent;
          next();
          _context.next = 14;
          break;

        case 11:
          _context.prev = 11;
          _context.t0 = _context["catch"](3);
          return _context.abrupt("return", res.status(401).json({
            success: false,
            error: 'Not authorized to access this route'
          }));

        case 14:
        case "end":
          return _context.stop();
      }
    }
  }, null, null, [[3, 11]]);
}; // Grant access to specific roles


exports.authorize = function () {
  for (var _len = arguments.length, roles = new Array(_len), _key = 0; _key < _len; _key++) {
    roles[_key] = arguments[_key];
  }

  return function (req, res, next) {
    if (!roles.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        error: "User role ".concat(req.user.userType, " is not authorized to access this route")
      });
    }

    next();
  };
};
//# sourceMappingURL=auth.dev.js.map
