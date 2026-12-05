const pool = require('../config/db');

const getMenuByRestaurant = async (req, res) => {
    const { restaurantId } = req.params;

    try {
        const result = await pool.query(
            `SELECT * FROM menu_items
            WHERE restaurant_id = $1 AND is_available = TRUE
            ORDER BY category ASC, name ASC`,
            [restaurantId]
        );

        res.status(200).json(result.rows);
    } catch (error) {
        if (error.code === '22P02') {
            return res.status(400).json({ error: 'ID de restaurante invalido' });
        }
        res.status(500).json({ error: error.message });
    }
};

const getMyMenu = async (req, res) => {
    const { restaurantId } = req.user;

    try {
        const result = await pool.query(
            `SELECT * FROM menu_items
            WHERE restaurant_id = $1
            ORDER BY category ASC, name ASC`,
            [restaurantId]
        );

        res.status(200).json(result.rows);
    } catch (error) {
        if (error.code === '22P02') {
            return res.status(400).json({ error: 'ID de restaurante invalido' });
        }
        res.status(500).json({ error: error.message });
    }
};

const createMenuItem = async (req, res) => {
    const { restaurantId } = req.user;
    const { name, description, price, category, image_url } = req.body;

    if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'El campo de nombre es obligatorio' });
    }

    if (price === undefined || price === null || price === '' || isNaN(Number(price)) || Number(price) < 0) {
        return res.status(400).json({ error: 'El campo de precio es obligatorio, debe contar con numeros validos y no numeros negativos' });
    }

    try {
        const result = await pool.query(
            `INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                restaurantId,
                String(name).trim(),
                description ? String(description).trim() : null,
                Number(price),
                category ? String(category).trim() : null,
                image_url ? String(image_url).trim() : null
            ]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === '22P02') {
            return res.status(400).json({ error: 'ID de restaurante invalido' });
        }
        res.status(500).json({ error: error.message });
    }
};

const updateMenuItem = async (req, res) => {
    const { restaurantId } = req.user;
    const { itemId } = req.params;
    const { name, description, price, category, image_url, is_available } = req.body;

    if (name !== undefined && !String(name).trim()) {
        return res.status(400).json({ error: 'El nombre no puede estar vacio' });
    }

    if (price !== undefined && (price === null || price === '' || isNaN(Number(price)) || Number(price) < 0)) {
        return res.status(400).json({ error: 'El precio debe ser un numero valido y no negativo' });
    }

    try {
        const result = await pool.query(
            `UPDATE menu_items
            SET
                name = COALESCE($1, name),
                description = COALESCE($2, description),
                price = COALESCE($3, price),
                category = COALESCE($4, category),
                image_url = COALESCE($5, image_url),
                is_available = COALESCE($6, is_available)
            WHERE id = $7 AND restaurant_id = $8
            RETURNING *`,
            [
                name !== undefined ? String(name).trim() : null,
                description !== undefined ? String(description).trim() : null,
                price !== undefined ? Number(price) : null,
                category !== undefined ? String(category).trim() : null,
                image_url !== undefined ? String(image_url).trim() : null,
                is_available !== undefined ? Boolean(is_available) : null,
                itemId,
                restaurantId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Platillo no encontrado' });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        if (error.code === '22P02') {
            return res.status(400).json({ error: 'ID de platillo invalido' });
        }
        res.status(500).json({ error: error.message });
    }
};

const deleteMenuItem = async (req, res) => {
    const { restaurantId } = req.user;
    const { itemId } = req.params;

    try {
        const result = await pool.query(
            `DELETE FROM menu_items
            WHERE id = $1 AND restaurant_id = $2
            RETURNING *`,
            [itemId, restaurantId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'No se ha encontrado ese platillo para eliminarlo' });
        }

        res.status(200).json({ message: 'Platillo eliminado correctamente' });
    } catch (error) {
        if (error.code === '22P02') {
            return res.status(400).json({ error: 'ID de platillo invalido' });
        }
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getMenuByRestaurant,
    getMyMenu,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem
};