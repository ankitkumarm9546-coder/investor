const mongoose = require('mongoose');

const paidUserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide a name'],
        trim: true,
        maxlength: [100, 'Name cannot be more than 100 characters']
    },
    age: {
        type: Number,
        required: [true, 'Please provide your age'],
        min: [1, 'Age must be a positive number'],
        max: [120, 'Please provide a valid age']
    },
    email: {
        type: String,
        required: [true, 'Please provide an email'],
        lowercase: true,
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            'Please provide a valid email'
        ]
    },
    whatsappNo: {
        type: String,
        required: [true, 'Please provide a WhatsApp number'],
        trim: true,
        match: [/^[0-9]{10,15}$/, 'Please provide a valid WhatsApp number (10-15 digits)']
    },
    paymentId: {
        type: String,
        default: null
    },
    orderId: {
        type: String,
        default: null
    },
    userType: {
        type: String,
        enum: ['entrepreneur', 'investor'],
        default: 'entrepreneur'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('PaidUser', paidUserSchema, 'paid-user');

