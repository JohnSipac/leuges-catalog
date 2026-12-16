const pool = require('../database');

// Obtener todas las órdenes
const getOrders = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM orders ORDER BY received_date DESC');
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener las órdenes' });
    }
};

// Crear nueva orden de trabajo
const createOrder = async (req, res) => {
    try {
        const { client_name, phone, device, description, status, received_date, estimated_cost, notes } = req.body;

        const [result] = await pool.query(
            'INSERT INTO orders (client_name, phone, device, description, status, received_date, estimated_cost, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [client_name, phone, device, description, status || 'Pendiente', received_date, estimated_cost || null, notes]
        );

        res.status(201).json({ id: result.insertId, message: 'Orden de trabajo creada con éxito' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al crear la orden' });
    }
};

// Actualizar estado u otros datos de la orden
const updateOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { client_name, phone, device, description, status, received_date, estimated_cost, notes } = req.body;

        await pool.query(
            'UPDATE orders SET client_name = ?, phone = ?, device = ?, description = ?, status = ?, received_date = ?, estimated_cost = ?, notes = ? WHERE id = ?',
            [client_name, phone, device, description, status, received_date, estimated_cost, notes, id]
        );

        res.json({ message: 'Orden actualizada con éxito' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al actualizar la orden' });
    }
};

// Eliminar orden
const deleteOrder = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM orders WHERE id = ?', [id]);
        res.json({ message: 'Orden eliminada con éxito' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al eliminar la orden' });
    }
};

module.exports = { getOrders, createOrder, updateOrder, deleteOrder };