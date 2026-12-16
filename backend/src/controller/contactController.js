const db = require('../database');

const getContacts = async (req, res) => {
    try {
        const [results] = await db.query('SELECT * FROM contacts');
        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Crear o Actualizar según si viene un ID
const saveOrUpdateContact = async (req, res) => {
    try {
        const { id, platform, label, url } = req.body;

        if (id) {
            // Si trae ID, actualizamos ese registro en específico
            await db.query(
                'UPDATE contacts SET platform = ?, label = ?, url = ? WHERE id = ?',
                [platform, label, url, id]
            );
            res.json({ message: 'Contacto actualizado con éxito' });
        } else {
            // Si no trae ID, creamos uno nuevo
            await db.query(
                'INSERT INTO contacts (platform, label, url) VALUES (?, ?, ?)',
                [platform, label, url]
            );
            res.json({ message: 'Contacto creado con éxito' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const deleteContact = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM contacts WHERE id = ?', [id]);
        res.json({ message: 'Contacto eliminado con éxito' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getContacts,
    saveOrUpdateContact,
    deleteContact
};