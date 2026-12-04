const jwt = require('jsonwebtoken')
const pool = require('../config/db.js')

const requestActivation = async (req, res) => {
    const { tableId } = req.params;


    try{
        const tableResult = await pool.query(
            'SELECT id, restaurant_id, table_number, status FROM tables WHERE id = $1', [tableId]
        )

        if (tableResult.rows.length === 0){
            return res.status(404).json({error: 'Mesa no encontrada.'})
        }

        const table = tableResult.rows[0];

        if(table.status === 'active'){
            return res.status(200).json({
                message: 'La mesa ya tiene sesión activa.',
                status: table.status
            })
        }

        const updated = await pool.query(
            `UPDATE tables SET status = 'pending_activation' WHERE id = $1
            RETURNING id, restaurant_id, table_number, status`, [tableId]
        );

        //? Es mi primera vez utilizando webSocket, así que tomare notas.
        //?  1. Ruta / Destino  2. Header / Encabezado (Etiquetado del payload) 3. Payload (Carga util) / Cuerpo de los datos
        //? 1. io.to -> Dirección o sala especifica que se envia el paquete.
        //? 2. 'table_status_updated' -> La etiqueta de identifica de que tipo de mensaje se trata para saber como procesarlo.
        //? 3. updated.rows[0] -> El cuerpo real de los datos que van dentro del mensaje (la información de la mesa)
        const io = req.app.get('io');
        if (io){
            io.to(`restaurant_${table.restaurant_id}`).emit('table_status_updated', updated.rows[0])
        }

        //? Se especifica el lugar envio por las ruta (io.to) -> Se construye dinamicamente el nombre -> Se dispara un evento llamado table_status_updated, que escuchara el frontend -> se envia los datos (la carga util) que proviene de la consulta SQL.


        res.status(200).json(updated.rows[0]);
        
    }catch(error){
        if(error.code === '22P02'){
            return res.status(400).json({error: 'ID de mesa invalido.'});
        }
        res.status(500).json({error: error.message});
    }
};

const activateTable = async(req, res) => {
    const { tableId } = req.params;
    const client = await pool.connect(); //? <- client se refiere a cliente-servidor, se utiliza para usar una misma conexion durante varios pasos o transacciones

    try{
        await client.query('BEGIN'); //? Inicia la transaccion

        const tableResult = await client.query(
            'SELECT id, restaurant_id, table_number, status FROM tables WHERE id = $1 FOR UPDATE', [tableId]
        );

        if (tableResult.rows.length === 0){
            await client.query('ROLLBACK'); //? Si algo falla, tumba toda la transacción
            return res.status(404).json({error: 'Mesa no encontrada.'});
        }

        const table = tableResult.rows[0];

        const activeSession = await client.query(
            'SELECT id, pin FROM table_sessions WHERE table_id = $1 AND is_active = TRUE', [tableId]
        );

        if(activeSession.rows.length > 0){
            await client.query('ROLLBACK');
            return res.status(409).json({error: 'Esta mesa ya tiene una sesión activa.', session: activeSession.rows[0]});
        }

        const pin = Math.floor(1000 + Math.random() * 9000).toString();

        const sessionResult = await client.query(
            `INSERT INTO table_sessions (table_id, pin)
            VALUES ($1, $2)
            RETURNING *`,
            [tableId, pin]
        );

        await client.query(
            `UPDATE tables SET status = 'active' WHERE id = $1`, 
            [tableId]
        );

        await client.query('COMMIT'); //? Si todo salio bien guarda los cambios
        
        const session = sessionResult.rows[0];

        const io = req.app.get('io');

        if(io){
            io.to(`table_${tableId}`).emit('session_activated', {
                tableId,
                sessionId: session.id,
                status: 'active',
            });
            io.to(`restaurant_${table.restaurant_id}`).emit('table_status_updated', {
                id: tableId, 
                table_number: table.table_number,
                status: 'active',
                pin,
            });
        }

        res.status(201).json({
            message: 'Mesa activada correctamente',
            session,
        });

    }catch(error){
        await client.query('ROLLBACK');
        if(error.code === '22P02'){
            return res.status(400).json({error: 'ID de mesa invalido'});
        } //? <- 22P02 es el codigo de error oficial de PostgreSQL que significa invalid_text_representation

        res.status(500).json({error: error.message});
    }
    finally{
        client.release();
    }
};

const joinSession = async (req, res) => {
    const { tableId } = req.params;
    const { pin, nickname } = req.body;

    if (!pin || !nickname || !nickname.trim()){
        return res.status(400).json({error: 'El PIN y el nombre son obligatorios'});
    }

    const client = await pool.connect();

    try{
        await client.query('BEGIN');

        const sessionResult = await client.query(
            `SELECT id, table_id, pin, is_active
            FROM table_sessions
            WHERE table_id = $1 AND is_active = TRUE
            FOR UPDATE`, [tableId]
        );

        if(sessionResult.rows.length === 0){
            await client.query('ROLLBACK');
            return res.status(404).json({error: 'No hay una sesion activa para esta mesa.'})
        }

        const session = sessionResult.rows[0];

        if (session.pin !== String(pin).trim()){
            await client.query('ROLLBACK');
            return res.status(401).json({error: 'PIN incorrecto'});
        }

        const existingParticipants = await client.query(
            'SELECT COUNT(*)::int AS total FROM session_participants WHERE session_id = $1',
            [session.id]
        );

        const isHost = existingParticipants.rows[0].total === 0;

        const participantResult = await client.query(
            `INSERT INTO session_participants (session_id, nickname, is_host)
            VALUES ($1, $2, $3)
            RETURNING id, session_id, nickname, is_host, joined_at`,
            [session.id, nickname.trim(), isHost]
        );

        await client.query('COMMIT');

        const participant = participantResult.rows[0];

        const token = jwt.sign(
            {
                participantId: participant.id,
                sessionId: session.id,
                tableId,
                isHost: participant.is_host,
            },
            process.env.JWT_SECRET,
            { expiresIn: '6h' }
        );

        const io = req.app.get('io');
        if (io) {
            io.to(`session_${session.id}`).emit('participant_joined', participant);
        }

        res.status(201).json({
            token,
            participant,
            sessionId: session.id,
        });
    }catch(error){
        await client.query('ROLLBACK');
        if (error.code === '22P02') {
            return res.status(400).json({error: 'ID de mesa invalido.'});
        }
        res.status(500).json({error: error.message});
    }finally{
        client.release();
    }
};

const closeSession = async (req, res) => {
    const { sessionId } = req.params;
    const client = await pool.connect();

    try{
        await client.query('BEGIN');

        const sessionResult = await client.query(
            `UPDATE table_sessions
            SET is_active = FALSE, is_paid = TRUE, closed_at = CURRENT_TIMESTAMP
            WHERE id = $1 AND is_active = TRUE
            RETURNING id, table_id`,
            [sessionId]
        );

        if (sessionResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({error: 'Sesión no encontrada o ya cerrada.'});
        }

        const { table_id } = sessionResult.rows[0];

        const tableResult = await client.query(
            `UPDATE tables
            SET status = 'available'
            WHERE id = $1
            RETURNING id, restaurant_id, table_number, status`,
            [table_id]
        );

        await client.query('COMMIT');

        const table = tableResult.rows[0];
        const io = req.app.get('io');
        if (io) {
            io.to(`session_${sessionId}`).emit('session_closed', { sessionId });
            io.to(`restaurant_${table.restaurant_id}`).emit('table_status_updated', table);
        }

        res.status(200).json({ message: 'Sesión cerrada y mesa liberada.', table });
    }catch(error){
        await client.query('ROLLBACK');
        if (error.code === '22P02') {
            return res.status(400).json({error: 'ID de sesión inválido.'});
        }
        res.status(500).json({error: error.message});
    }finally{
        client.release();
    }
};

module.exports = {
    requestActivation,
    activateTable,
    joinSession,
    closeSession,
};