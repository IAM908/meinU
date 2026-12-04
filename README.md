# meinU

Plataforma SaaS multi-tenant para la gestión de mesas, sesiones compartidas y pedidos mediante códigos QR en tiempo real para restaurantes.

## Arquitectura y Seguridad

* **Identificación mediante UUID v4:** Las entidades principales (`restaurants`, `users`, `tables`, `table_sessions`, `orders`) utilizan claves primarias generadas con `uuid_generate_v4()` en PostgreSQL para garantizar unicidad global entre múltiples locales y evitar ataques de enumeración en las URLs de los códigos QR.
* **Acceso por PIN dinámico:** Cada código QR apunta de forma permanente al UUID de la mesa, pero la interacción con la cuenta requiere un PIN temporal de 4 dígitos generado por el mesero al aprobar la sesión.
* **Sincronización en tiempo real:** Comunicación bidireccional con Socket.IO segmentada por salas (`restaurant_<id>`, `table_<id>`, `session_<id>`) para actualizar estados de mesa, participantes y pedidos al instante.

## Stack Tecnológico

* **Backend:** Node.js, Express
* **Base de Datos:** PostgreSQL (`uuid-ossp`)
* **Tiempo Real:** Socket.IO
* **Autenticación y Seguridad:** JSON Web Tokens (JWT), bcryptjs, CORS

## Estructura de la Base de Datos

* `restaurants`: Configuración por local, tasas de impuestos (`tax_rate`) y cargo por servicio (`service_fee_rate`).
* `users`: Personal del restaurante con control de roles (`admin`, `waiter`, `kitchen`).
* `tables`: Mesas físicas vinculadas a un QR único y estados (`available`, `pending_activation`, `active`, `waiting_payment`).
* `table_sessions`: Sesiones activas por mesa con PIN de acceso y desglose financiero (`subtotal`, `tax_amount`, `service_fee`, `total`).
* `session_participants`: Comensales unidos a una sesión, con asignación automática de anfitrión (`is_host`).
* `menu_items`: Catálogo de productos y disponibilidad por restaurante.
* `orders` y `order_items`: Órdenes enviadas a cocina asociadas a cada sesión y participante.

## Instalación y Configuración Local

1. Clonar el repositorio e instalar dependencias:

```bash
git clone [https://github.com/IAM908/meinU.git](https://github.com/IAM908/meinU.git)
cd meinU/backend
npm install
```

2. Crear un archivo `.env` dentro de `backend/` con las credenciales de PostgreSQL y la clave JWT:

```env
PORT=3000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=meinu
DB_PASSWORD=tu_password
DB_PORT=5432
JWT_SECRET=tu_clave_secreta
```

3. Ejecutar el script SQL de creación de tablas en PostgreSQL (habilitando la extensión `uuid-ossp`).

4. Iniciar el servidor en modo desarrollo:

```bash
npm run dev
```

## Endpoints Principales (`/api/sessions`)

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `POST` | `/api/sessions/request/:tableId` | Cambia el estado de la mesa a `pending_activation` tras escanear el QR y notifica al restaurante. |
| `POST` | `/api/sessions/activate/:tableId` | Crea una nueva sesión activa, genera el PIN de 4 dígitos y habilita la mesa. |
| `POST` | `/api/sessions/join/:tableId` | Valida el PIN de la mesa, registra al comensal y devuelve un JWT de sesión. |
| `POST` | `/api/sessions/:sessionId/close` | Marca la sesión como pagada/cerrada y libera la mesa a `available`. |
