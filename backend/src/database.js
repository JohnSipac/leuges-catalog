const mysql = require('mysql2/promise');
require('dotenv').config();

const useSSL = process.env.DB_SSL === 'true';

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'leuges_catalog',
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    ...(useSSL ? { ssl: { rejectUnauthorized: false } } : {})
});

async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('¡Base de datos MySQL conectada con éxito!');
        connection.release();
    } catch (error) {
        console.error('Error al conectar a la base de datos:', error.message);
    }
}

testConnection();

module.exports = pool;