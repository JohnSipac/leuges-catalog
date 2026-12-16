const pool = require('../database');
const bcrypt = require('bcrypt');

const ADMIN_CODE_KEY = 'admin_registration_code';
const SALT_ROUNDS = 10;

// Obtiene el código de registro desde system_settings o, si aún no está en BD, desde .env
async function getExpectedAdminCode() {
    const [rows] = await pool.query(
        'SELECT setting_value FROM system_settings WHERE setting_key = ? LIMIT 1',
        [ADMIN_CODE_KEY]
    );

    if (rows && rows.length > 0) {
        return { hash: rows[0].setting_value, isHashed: true };
    }

    return { plain: process.env.ADMIN_REGISTRATION_CODE || '', isHashed: false };
}

async function verifyAdminCode(providedCode) {
    if (!providedCode) return false;
    const expected = await getExpectedAdminCode();

    if (expected.isHashed) {
        return bcrypt.compare(providedCode, expected.hash);
    }

    if (!expected.plain) return false;
    return providedCode === expected.plain;
}

// --- LOGIN ---
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

        if (rows.length === 0) {
            return res.status(401).json({ message: 'Correo o contraseña incorrectos' });
        }

        const user = rows[0];
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Correo o contraseña incorrectos' });
        }

        res.json({
            message: '¡Inicio de sesión exitoso!',
            user: {
                id: user.id,
                name: `${user.first_name} ${user.last_name}`.trim(),
                email: user.email
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en el servidor al intentar iniciar sesión' });
    }
};

// --- REGISTRO ---
const registerUser = async (req, res) => {
    try {
        const { first_name, last_name, email, password, admin_code } = req.body;

        // 1. Validar código de administrador
        const isValidCode = await verifyAdminCode((admin_code || '').trim());
        if (!isValidCode) {
            return res.status(403).json({ message: 'Código de administrador incorrecto.' });
        }

        // 2. Verificar si el correo ya está registrado
        const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Este correo ya está registrado.' });
        }

        // 3. Encriptar la contraseña con bcrypt
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

        // 4. Guardar el nuevo usuario en la base de datos
        await pool.query(
            'INSERT INTO users (first_name, last_name, email, password) VALUES (?, ?, ?, ?)',
            [first_name, last_name, email, hashedPassword]
        );

        res.status(201).json({ message: '¡Usuario registrado con éxito!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error en el servidor al registrar el usuario' });
    }
};

// --- ACTUALIZAR PERFIL ---
const updateProfile = async (req, res) => {
    try {
        const { currentEmail, name, email } = req.body;
        const cleanName = (name || '').trim();
        const cleanEmail = (email || '').trim();
        const lookupEmail = (currentEmail || cleanEmail).trim();

        if (!cleanName || !cleanEmail || !lookupEmail) {
            return res.status(400).json({ message: 'Nombre y correo electrónico son obligatorios.' });
        }

        const [users] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [lookupEmail]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        const currentUser = users[0];

        if (cleanEmail !== currentUser.email) {
            const [emailExists] = await pool.query(
                'SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1',
                [cleanEmail, currentUser.id]
            );
            if (emailExists.length > 0) {
                return res.status(400).json({ message: 'Ese correo electrónico ya está en uso.' });
            }
        }

        const parts = cleanName.split(/\s+/);
        const firstName = parts[0] || '';
        const lastName = parts.slice(1).join(' ');

        await pool.query(
            'UPDATE users SET first_name = ?, last_name = ?, email = ? WHERE id = ?',
            [firstName, lastName, cleanEmail, currentUser.id]
        );

        res.json({
            message: 'Perfil actualizado correctamente.',
            user: {
                id: currentUser.id,
                name: `${firstName} ${lastName}`.trim(),
                email: cleanEmail
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al actualizar el perfil.' });
    }
};

// --- CAMBIAR CONTRASEÑA ---
const updatePassword = async (req, res) => {
    try {
        const { email, currentPassword, newPassword } = req.body;
        const cleanEmail = (email || '').trim();

        if (!cleanEmail || !currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Completa todos los campos de contraseña.' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'La nueva contraseña debe tener al menos 6 caracteres.' });
        }

        const [users] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [cleanEmail]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        const user = users[0];
        const isValid = await bcrypt.compare(currentPassword, user.password);
        if (!isValid) {
            return res.status(401).json({ message: 'La contraseña actual es incorrecta.' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
        await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id]);

        res.json({ message: 'Contraseña actualizada con éxito.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al cambiar la contraseña.' });
    }
};

// --- ACTUALIZAR CÓDIGO DE ADMINISTRADOR ---
const updateAdminCode = async (req, res) => {
    try {
        const { currentCode, newCode } = req.body;
        const cleanNewCode = (newCode || '').trim();
        const cleanCurrentCode = (currentCode || '').trim();

        if (cleanNewCode.length < 6) {
            return res.status(400).json({ message: 'El nuevo código debe tener al menos 6 caracteres.' });
        }

        const expected = await getExpectedAdminCode();
        const hasExistingCode = expected.isHashed || Boolean(expected.plain);

        if (hasExistingCode) {
            const isCurrentValid = await verifyAdminCode(cleanCurrentCode);
            if (!isCurrentValid) {
                return res.status(401).json({ message: 'El código actual es incorrecto.' });
            }
        }

        const newHash = await bcrypt.hash(cleanNewCode, SALT_ROUNDS);

        await pool.query(
            `INSERT INTO system_settings (setting_key, setting_value)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
            [ADMIN_CODE_KEY, newHash]
        );

        res.json({ message: 'Código de administrador actualizado correctamente.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al actualizar el código de administrador.' });
    }
};

// --- LISTAR CUENTAS REGISTRADAS (SIN EXPONER PASSWORD) ---
const getUsers = async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT id, first_name, last_name, email FROM users ORDER BY id ASC'
        );

        const users = rows.map((u) => ({
            id: u.id,
            name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || 'Usuario',
            email: u.email
        }));

        res.json({ users });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al obtener las cuentas registradas.' });
    }
};

// --- ELIMINAR CUENTA ---
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const requesterEmail = (req.query.requesterEmail || '').trim();

        const [targetRows] = await pool.query('SELECT id, email FROM users WHERE id = ? LIMIT 1', [id]);
        if (targetRows.length === 0) {
            return res.status(404).json({ message: 'La cuenta no existe.' });
        }

        if (requesterEmail && targetRows[0].email === requesterEmail) {
            return res.status(400).json({ message: 'No puedes eliminar la cuenta con la que tienes sesión activa.' });
        }

        const [countRows] = await pool.query('SELECT COUNT(*) AS total FROM users');
        if (countRows[0].total <= 1) {
            return res.status(400).json({ message: 'Debe existir al menos una cuenta de administrador en el sistema.' });
        }

        await pool.query('DELETE FROM users WHERE id = ?', [id]);
        res.json({ message: 'Cuenta eliminada correctamente.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error al eliminar la cuenta.' });
    }
};

module.exports = {
    loginUser,
    registerUser,
    updateProfile,
    updatePassword,
    updateAdminCode,
    getUsers,
    deleteUser
};