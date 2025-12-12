# Investor Finder - Single Node.js Application

A modern, single Node.js application built with Express.js and vanilla JavaScript designed to help startup founders find the right investors for their ventures. Frontend and backend are integrated into one unified application.

## 🚀 **What We Built - Simple & Smart**

### **Backend (Express.js)**
- **Express.js Server** - Handles API requests and serves the frontend
- **JSON Data Source** - Uses your existing `investors.json` file directly
- **RESTful API** - Clean endpoints for search, filtering, and data retrieval
- **No Database Required** - Simple file-based data storage

### **Frontend (HTML + CSS + JavaScript)**
- **Modern UI** - Beautiful, responsive design
- **Real-time Search** - Instant filtering and search results
- **Advanced Filters** - Industry, stage, and investor type filtering
- **Interactive Cards** - Click to view detailed investor information
- **Modal System** - Comprehensive investor profiles

## 🛠️ **Tech Stack**

- **Backend**: Node.js, Express.js, MongoDB
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: MongoDB Atlas
- **Authentication**: JWT + bcrypt encryption
- **Data Source**: JSON file (investors.json)
- **API**: RESTful endpoints with proper error handling

## 📋 **Prerequisites**

- **Node.js** (v16 or higher)
- **npm** or **yarn**

## 🚀 **Quick Start**

### 1. **Install Dependencies**
```bash
npm install
```

### 2. **Run the Application**
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

### 3. **Open Your Browser**
Navigate to `http://localhost:3000`

## 📊 **API Endpoints**

### **Authentication**
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/signin` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/logout` - Logout user (protected)

### **Investors**
- `GET /api/investors` - Get all investors
- `GET /api/investors?search=AI&industry=Fintech` - Search with filters
- `GET /api/investors/:id` - Get specific investor

### **Filters & Data**
- `GET /api/filters` - Get available filter options
- `GET /api/stats` - Get data statistics
- `GET /api/health` - Health check

## 🔧 **Configuration**

### **Port Configuration**
```javascript
const PORT = process.env.PORT || 5000;
```

### **Database Configuration**
The application connects to MongoDB Atlas with the database name `investor-finder`. User authentication data is stored in the `users` collection.

### **Data File**
The application automatically reads from `investors.json` in the public directory.

## 📁 **Project Structure**

```
investor-finder/
├── server.js          # Express.js server (main application)
├── package.json       # Dependencies and scripts
├── public/            # Static files served by Express
│   ├── index.html     # Main HTML file
│   ├── styles.css     # Styling
│   ├── script.js      # Frontend JavaScript
│   ├── investors.json # Source data file
│   └── images/        # Image assets
├── routes/            # API route handlers
│   └── auth.js        # Authentication routes
├── models/            # Database models
│   └── User.js        # User model
├── middleware/        # Custom middleware
│   └── auth.js        # Authentication middleware
└── README.md          # This file
```

## 🌟 **Features**

### **Search & Filtering**
- **Text Search**: Real-time search across names, descriptions, and sectors
- **Industry Filter**: Filter by investment sectors
- **Stage Filter**: Filter by investment stages
- **Type Filter**: Filter by investor types

### **Data Management**
- **Direct JSON Access**: Your data is served directly from investors.json
- **No Database Setup**: Simple file-based approach
- **Easy Updates**: Just modify the JSON file to update data

### **User Experience**
- **Responsive Design**: Works on all devices
- **Fast Performance**: Optimized API calls and caching
- **Interactive UI**: Smooth animations and transitions

## 🔄 **Data Flow**

1. **Startup**: Express.js server loads `investors.json` into memory
2. **Frontend**: Makes API calls to Express.js server
3. **Backend**: Filters and returns data from JSON
4. **Display**: Frontend renders results with beautiful UI

## 🚀 **Deployment Options**

### **Local Development**
```bash
npm run dev
```

### **Production**
```bash
npm start
```

### **Cloud Deployment**
- **Heroku**: Easy deployment
- **Vercel**: Frontend deployment
- **Railway**: Full-stack deployment
- **DigitalOcean**: VPS deployment

## 🐛 **Troubleshooting**

### **Port Conflicts**
- Change port in `server.js`
- Check if port 5000 is available

### **Data Loading Issues**
- Verify `investors.json` exists
- Check file permissions
- Review console logs

### **API Issues**
- Ensure server is running
- Check browser console for errors
- Verify API endpoints

## 📈 **Future Enhancements**

- **User Authentication**: Login/signup system
- **Admin Dashboard**: Manage investors
- **Real-time Updates**: WebSocket integration
- **Mobile App**: React Native version
- **Analytics**: Investment trends and insights

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 **License**

This project is open source and available under the [MIT License](LICENSE).

---

**Built with ❤️ using Express.js for startup founders seeking the perfect investor match**

