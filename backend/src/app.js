const express = require('express');
const cors = require('cors');

const app = express();

// --- Middlewares ---
app.use(cors()); // Permite la comunicación con el frontend
app.use(express.json()); // Permite entender datos en formato JSON

// --- Rutas de la API ---
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/contacts', require('./routes/contactRoutes'));
app.use('/api/works', require('./routes/workRoutes')); // Ruta de trabajos/portafolio
app.use('/api/orders', require('./routes/orderRoutes'));

// --- Ruta de prueba ---
app.get('/', (req, res) => {
    res.send('¡El servidor del taller está funcionando correctamente!');
});

module.exports = app;