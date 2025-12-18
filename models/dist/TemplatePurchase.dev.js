"use strict";

var mongoose = require('mongoose');

var templatePurchaseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Please provide a phone number'],
    trim: true,
    match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
  },
  productType: {
    type: String,
    required: true,
    "default": 'template'
  },
  productName: {
    type: String,
    required: true,
    "default": 'Professional Pitch Template'
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    "default": 'INR'
  },
  razorpay_order_id: {
    type: String,
    required: true
  },
  razorpay_payment_id: {
    type: String,
    required: true
  },
  razorpay_signature: {
    type: String,
    required: true
  },
  paymentVerified: {
    type: Boolean,
    "default": false
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    "default": null
  }
}, {
  timestamps: true
});
module.exports = mongoose.model('TemplatePurchase', templatePurchaseSchema);
//# sourceMappingURL=TemplatePurchase.dev.js.map
