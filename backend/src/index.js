const app = require('./app');
require('dotenv').config();

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`¡Servidor corriendo con éxito en el puerto ${PORT}!`);
});