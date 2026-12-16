const mysql = require('mysql2/promise');
require('dotenv').config();

// Creamos la conexión usando las variables de tu archivo .env
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'leuges_catalog',
    port: process.env.DB_PORT || 3306
});

// Función para comprobar que la base de datos respondió
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('¡Base de datos MySQL conectada con éxito!');
        connection.release(); // Liberamos la conexión
    } catch (error) {
        console.error('Error al conectar a la base de datos:', error.message);
    }
}

testConnection();

module.exports = pool;