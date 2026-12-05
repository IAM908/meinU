const pool = require('../config/db');

const getMyRestaurant = async(req, res) => {
    const { restaurantId } = req.user;

    try{
        const result = await pool.query(
            `SELECT * FROM restaurants
            WHERE id = $1`, [restaurantId]
        )

        if(result.rows.length === 0){
            return res.status(404).json({error: 'No se encontro el restaurante.'})
        }

        res.status(200).json(result.rows[0])
    }catch(error){
        if (error.code === '22P02'){
            return res.status(400).json({error: 'ID de restaurante invalido'});
        }
        res.status(500).json({error: error.message});
    }
}

const updateMyRestaurant = async (req, res) => {
    const { restaurantId } = req.user;
    const { name, tax_rate, tip_rate } = req.body;

    if (name !== undefined && !String(name).trim()) {
        return res.status(400).json({ error: 'El nombre no puede estar vacio' });
    }

    if (tax_rate !== undefined && (tax_rate === null || tax_rate === '' || isNaN(Number(tax_rate)) || Number(tax_rate) < 0 || Number(tax_rate) > 1)) {
        return res.status(400).json({ error: 'La tasa de impuesto debe ser un decimal valido entre 0 y 1 (ej. 0.18)' });
    }

    if (tip_rate !== undefined && (tip_rate === null || tip_rate === '' || isNaN(Number(tip_rate)) || Number(tip_rate) < 0 || Number(tip_rate) > 1)) {
        return res.status(400).json({ error: 'La tasa de propina debe ser un decimal valido entre 0 y 1 (ej. 0.10)' });
    }

    try {
        const result = await pool.query(
            `UPDATE restaurants
            SET
                name = COALESCE($1, name),
                tax_rate = COALESCE($2, tax_rate),
                tip_rate = COALESCE($3, tip_rate)
            WHERE id = $4
            RETURNING *`,
            [
                name !== undefined ? String(name).trim() : null,
                tax_rate !== undefined ? Number(tax_rate) : null,
                tip_rate !== undefined ? Number(tip_rate) : null,
                restaurantId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'No se encontro el restaurante.' });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        if (error.code === '22P02') {
            return res.status(400).json({ error: 'ID de restaurante invalido' });
        }
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getMyRestaurant,
    updateMyRestaurant
};