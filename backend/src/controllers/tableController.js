const pool = require('../config/db.js')

const getTable = async (req, res) => {
    const { tableId } = req.params;

    try{
        const tableResult = await pool.query(
            `SELECT * FROM tables WHERE id = $1`, [tableId]
        )
        
        if (tableResult.rows.length === 0){
            return res.status(404).json({
                error: 'Mesa no encontrada.'
            })
        }

        res.status(200).json(tableResult.rows[0]) //? 200 es el estandar cuando se hace get

    }catch(error){
        if(error.code === '22P02'){ //? 22P02 texto no valido
            return res.status(400).json({error: 'ID de mesa invalido.'});
        }
        res.status(500).json({error: error.message});
    }
}

const getTables = async (req, res) => {
    const { restaurantId } = req.user;

    try{
        const result = await pool.query(
            `SELECT * FROM tables
            WHERE restaurant_id = $1
            ORDER BY table_number ASC`, [restaurantId]
        )

        res.status(200).json(result.rows)
    }catch(error){
        res.status(500).json({error: error.message});
    }
}

const createTable = async (req, res) => {
    const { restaurantId } = req.user;
    const { table_number } = req.body;

    if(!table_number || !String(table_number).trim()){
        return res.status(400).json({error: 'El numero de mesa es obligatorio'})
    }

    try {
        const result = await pool.query(
            `INSERT INTO tables (restaurant_id, table_number)
            VALUES($1, $2)
            RETURNING *`, [restaurantId, String(table_number).trim()]
        )

        res.status(201).json(result.rows[0]) //? 201 -> Significa created solo funciona para POST

    }catch(error){
        if(error.code === '23505'){ //? 23505 Regla de conflicto de valor unico en postgre. Imposible insertar un valor unico ya existente
            return res.status(409).json({error: "Ya existe una mesa con ese numero, intenta otro."}) //? 409 estandar para conflicto
        }
        res.status(500).json({error: error.message})
    }
} 

const deleteTable = async(req, res) => {
    const { restaurantId } = req.user;
    const { tableId } = req.params;

    try{
        const result = await pool.query(
            `DELETE FROM tables
            WHERE id = $1 AND restaurant_id = $2
            RETURNING *`, [tableId, restaurantId]
        )

        if (result.rows.length === 0){
            return res.status(404).json({error: 'No se ha encontrado esa mesa para eliminarla'})
        }

        res.status(200).json({message: "Mesa eliminada correctamente"})
    }catch(error){
        if(error.code === '22P02'){
            return res.status(400).json({error: "ID de la mesa invalido"})
        }
        res.status(500).json({
            error: error.message
        })
    }
}

module.exports = {
    getTable,
    getTables,
    createTable,
    deleteTable
}