const express = require('express');
const router = express.Router();
const { getContacts, saveOrUpdateContact, deleteContact } = require('../controller/contactController');

router.get('/', getContacts);
router.post('/', saveOrUpdateContact); // Sirve tanto para crear como para actualizar si mandamos el ID
router.delete('/:id', deleteContact);

module.exports = router;