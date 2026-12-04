const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const registerRestaurant = async (req, res) => {
  const { restaurantName, name, email, password } = req.body;

  if (!restaurantName || !name || !email || !password) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const restaurantResult = await client.query(
      `INSERT INTO restaurants (name)
       VALUES ($1)
       RETURNING id, name, tax_rate, service_fee_rate`,
      [restaurantName.trim()]
    );

    const restaurant = restaurantResult.rows[0];
    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await client.query(
      `INSERT INTO users (restaurant_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, 'admin')
       RETURNING id, restaurant_id, name, email, role, created_at`,
      [restaurant.id, name.trim(), email.trim().toLowerCase(), passwordHash]
    );

    await client.query('COMMIT');

    const user = userResult.rows[0];

    const token = jwt.sign(
      {
        userId: user.id,
        restaurantId: user.restaurant_id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(201).json({
      token,
      user,
      restaurant,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ese correo electrónico ya está registrado.' });
    }
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Correo y contraseña obligatorios.' });
  }

  try {
    const userResult = await pool.query(
      `SELECT id, restaurant_id, name, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [email.trim().toLowerCase()]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        restaurantId: user.restaurant_id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.status(200).json({
      token,
      user: {
        id: user.id,
        restaurant_id: user.restaurant_id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createStaff = async (req, res) => {
  const { name, email, password, role } = req.body;
  const { restaurantId } = req.user;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
  }

  if (!['waiter', 'kitchen', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Rol inválido.' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await pool.query(
      `INSERT INTO users (restaurant_id, name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, restaurant_id, name, email, role, created_at`,
      [restaurantId, name.trim(), email.trim().toLowerCase(), passwordHash, role]
    );

    res.status(201).json({
      message: 'Usuario creado correctamente.',
      user: userResult.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ese correo electrónico ya está registrado.' });
    }
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  registerRestaurant,
  login,
  createStaff,
};