const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crowd', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => {
    console.log('MongoDB connected successfully');
})
.catch(err => {
    console.error('MongoDB Connection Error:', {
        message: err.message,
        code: err.code,
        name: err.name
    });
    process.exit(1); // Exit if cannot connect to database
});

// Handle MongoDB connection errors after initial connection
mongoose.connection.on('error', err => {
    console.error('MongoDB Connection Error:', {
        message: err.message,
        code: err.code,
        name: err.name
    });
});

mongoose.connection.on('disconnected', () => {
    console.log('MongoDB disconnected. Attempting to reconnect...');
});

// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    console.log('Headers:', req.headers);
    next();
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname)));
app.use('/uploads', express.static('uploads')); // Serve uploaded files

// API Routes with debugging
app.use('/api/ideas', (req, res, next) => {
    console.log('Ideas route hit:', {
        method: req.method,
        path: req.path,
        body: req.body,
        headers: req.headers
    });
    next();
}, require('./routes/ideas'));

app.use('/api/auth', (req, res, next) => {
    console.log('Auth route hit:', {
        method: req.method,
        path: req.path,
        body: req.body,
        headers: req.headers
    });
    next();
}, require('./routes/auth'));

app.use('/api/users', (req, res, next) => {
    console.log('Users route hit:', {
        method: req.method,
        path: req.path,
        body: req.body,
        headers: req.headers
    });
    next();
}, require('./routes/users'));

// Add contact route with debugging
app.use('/api/contact', (req, res, next) => {
    console.log('Contact route hit:', {
        method: req.method,
        path: req.path,
        body: req.body,
        headers: req.headers
    });
    next();
}, require('./routes/contact'));

// Debug route to check Registration model schema
app.get('/api/debug/registration-schema', (req, res) => {
  const Registration = require('./models/RegistrationNew');
  const schema = Registration.schema;
  const branchField = schema.path('branch');
  
  res.json({
    branchField: {
      type: branchField.instance,
      required: branchField.isRequired,
      enum: branchField.enumValues,
      options: branchField.options
    }
  });
});

// Serve index.html for the root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve register.html for the register route
app.get('/register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

// Serve welcome.html for the welcome route
app.get('/welcome.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'welcome.html'));
});

// Serve post.html for the post route
app.get('/post.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'post.html'));
});

// Serve interest.html for the interest route
app.get('/interest.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'interest.html'));
});

// 404 handler
app.use((req, res, next) => {
    console.log('404 Not Found:', req.method, req.url);
    res.status(404).json({
        success: false,
        message: 'Route not found',
        path: req.path,
        method: req.method
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error details:', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method
    });
    
    res.status(500).json({
        success: false,
        message: 'Server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static('client/build'));
    app.get('*', (req, res) => {
        res.sendFile(path.resolve(__dirname, 'client', 'build', 'index.html'));
    });
}

// Function to find an available port
const findAvailablePort = (startPort) => {
    return new Promise((resolve, reject) => {
        const server = app.listen(startPort, () => {
            const port = server.address().port;
            server.close(() => resolve(port));
        }).on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                resolve(findAvailablePort(startPort + 1));
            } else {
                reject(err);
            }
        });
    });
};

// Start the server
const startServer = async () => {
    try {
        const port = await findAvailablePort(process.env.PORT || 3000);
        app.listen(port, () => {
            console.log(`Server running on port ${port}`);
            console.log(`Access the application at http://localhost:${port}`);
            console.log('Available routes:');
            console.log('- GET /');
            console.log('- GET /register.html');
            console.log('- GET /welcome.html');
            console.log('- GET /post.html');
            console.log('- GET /interest.html');
            console.log('- POST /api/ideas');
            console.log('- GET /api/ideas');
            console.log('- GET /api/users/:id');
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();

module.exports = app;
