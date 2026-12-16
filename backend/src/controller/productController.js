const pool = require('../database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../../../frontend/images/uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + file.originalname;
        cb(null, uniqueName);
    }
});

const upload = multer({ storage: storage });

// 1. Obtener todos los productos (GET)
const getProducts = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM products ORDER BY id DESC');
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hubo un error al obtener los productos' });
    }
};

// 2. Crear un nuevo producto (POST)
const createProduct = async (req, res) => {
    try {
        const code = String(req.body.code ?? '').trim();
        const name = String(req.body.name ?? '').trim();
        const description = String(req.body.description ?? '').trim();
        const price = req.body.price;
        const note = req.body.note ? String(req.body.note).trim() : null;
        const image = req.file ? req.file.filename : null;

        if (!code || !name || !description || price === undefined || price === '') {
            return res.status(400).json({ message: 'Completa todos los campos obligatorios' });
        }

        const [result] = await pool.query(
            'INSERT INTO products (code, name, description, price, note, image) VALUES (?, ?, ?, ?, ?, ?)',
            [code, name, description, price, note, image]
        );

        res.status(201).json({
            id: result.insertId,
            code,
            name,
            description,
            price,
            note,
            image,
            message: 'Producto creado con éxito'
        });
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Este código ya existe' });
        }
        res.status(500).json({ message: 'Hubo un error al crear el producto' });
    }
};

// 3. Eliminar un producto por ID (DELETE)
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await pool.query('SELECT image FROM products WHERE id = ?', [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }

        const imageName = rows[0].image;

        if (imageName) {
            const imagePath = path.join(__dirname, '../../../frontend/images/uploads', imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await pool.query('DELETE FROM products WHERE id = ?', [id]);

        res.json({ message: 'Producto e imagen eliminados con éxito' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Hubo un error al eliminar el producto' });
    }
};

// 4. Actualizar un producto existente (PUT)
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const code = String(req.body.code ?? '').trim();
        const name = String(req.body.name ?? '').trim();
        const description = String(req.body.description ?? '').trim();
        const price = req.body.price;
        const note = req.body.note ? String(req.body.note).trim() : null;

        if (!code || !name || !description || price === undefined || price === '') {
            return res.status(400).json({ message: 'Completa todos los campos obligatorios' });
        }

        if (req.file) {
            const newImage = req.file.filename;

            const [rows] = await pool.query('SELECT image FROM products WHERE id = ?', [id]);
            if (rows.length > 0 && rows[0].image) {
                const oldImagePath = path.join(__dirname, '../../../frontend/images/uploads', rows[0].image);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }

            await pool.query(
                'UPDATE products SET code = ?, name = ?, description = ?, price = ?, note = ?, image = ? WHERE id = ?',
                [code, name, description, price, note, newImage, id]
            );
        } else {
            await pool.query(
                'UPDATE products SET code = ?, name = ?, description = ?, price = ?, note = ? WHERE id = ?',
                [code, name, description, price, note, id]
            );
        }

        res.json({ message: 'Producto actualizado con éxito' });
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Este código ya existe' });
        }
        res.status(500).json({ message: 'Hubo un error al actualizar el producto' });
    }
};

module.exports = {
    getProducts,
    createProduct: [upload.single('image'), createProduct],
    updateProduct: [upload.single('image'), updateProduct],
    deleteProduct
};