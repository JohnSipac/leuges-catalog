const pool = require('../database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Apunta correctamente a la subcarpeta uploads dentro de frontend/images
        cb(null, path.join(__dirname, '../../../frontend/images/uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + file.originalname;
        cb(null, uniqueName);
    }
});

const upload = multer({ storage: storage });

// 1. Obtener todos los trabajos (GET)
const getWorks = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM works');
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hubo un error al obtener los trabajos' });
    }
};

// 2. Crear un nuevo trabajo (POST)
const createWork = async (req, res) => {
    try {
        const { title, description, tag } = req.body;
        const image = req.file ? req.file.filename : null;

        const [result] = await pool.query(
            'INSERT INTO works (title, description, tag, image) VALUES (?, ?, ?, ?)',
            [title, description, tag, image]
        );

        res.status(201).json({
            id: result.insertId,
            title,
            description,
            tag,
            image,
            message: 'Trabajo creado con éxito'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hubo un error al crear el trabajo' });
    }
};

// 3. Eliminar un trabajo por ID (DELETE) - Borra también la imagen física del disco
const deleteWork = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Buscamos el trabajo primero para obtener el nombre de su imagen
        const [rows] = await pool.query('SELECT image FROM works WHERE id = ?', [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Trabajo no encontrado' });
        }

        const imageName = rows[0].image;

        // 2. Si tiene una imagen asociada, la eliminamos físicamente de la carpeta uploads
        if (imageName) {
            const imagePath = path.join(__dirname, '../../../frontend/images/uploads', imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        // 3. Borramos el registro de la base de datos
        await pool.query('DELETE FROM works WHERE id = ?', [id]);

        res.json({ message: 'Trabajo e imagen eliminados con éxito' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hubo un error al eliminar el trabajo' });
    }
};

// 4. Actualizar un trabajo existente (PUT)
const updateWork = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, tag } = req.body;

        if (req.file) {
            // Si subió una nueva imagen
            const newImage = req.file.filename;

            // Buscar y borrar la imagen anterior para no dejar basura en el disco
            const [rows] = await pool.query('SELECT image FROM works WHERE id = ?', [id]);
            if (rows.length > 0 && rows[0].image) {
                const oldImagePath = path.join(__dirname, '../../../frontend/images/uploads', rows[0].image);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }

            // Actualizamos incluyendo la nueva imagen
            await pool.query(
                'UPDATE works SET title = ?, description = ?, tag = ?, image = ? WHERE id = ?',
                [title, description, tag, newImage, id]
            );
        } else {
            // Actualizamos sin tocar la imagen
            await pool.query(
                'UPDATE works SET title = ?, description = ?, tag = ? WHERE id = ?',
                [title, description, tag, id]
            );
        }

        res.json({ message: 'Trabajo actualizado con éxito' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hubo un error al actualizar el trabajo' });
    }
};

module.exports = {
    getWorks,
    createWork: [upload.single('image'), createWork],
    updateWork: [upload.single('image'), updateWork],
    deleteWork
};