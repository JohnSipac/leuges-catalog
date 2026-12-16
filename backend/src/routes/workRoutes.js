const express = require('express');
const router = express.Router();

// Importamos las funciones del controlador de trabajos
const {
    getWorks,
    createWork,
    updateWork,
    deleteWork
} = require('../controller/workController');

// Definimos las rutas del CRUD
router.get('/', getWorks);         // Obtener todos los trabajos
router.post('/', createWork);      // Crear un nuevo trabajo (Multer ya va incluido aquí)
router.put('/:id', updateWork);    // Actualizar un trabajo por ID
router.delete('/:id', deleteWork); // Eliminar un trabajo por ID

module.exports = router;