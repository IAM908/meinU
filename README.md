<div align="center">

# MeinU

**Plataforma web SaaS en tiempo real para la gestión integral de sala, mesas y cocina en restaurantes.**

[![Estado](https://img.shields.io/badge/Estado-En%20Desarrollo-111111?style=for-the-badge&logoColor=white)](https://github.com/IAM908/meinu)
[![Arquitectura](https://img.shields.io/badge/Arquitectura-Cliente--Servidor%20%7C%20WebSockets-222222?style=for-the-badge)](https://github.com/IAM908/meinu)
[![Zero App](https://img.shields.io/badge/Experiencia-100%25%20Web%20(Sin%20Instalación)-333333?style=for-the-badge)](https://github.com/IAM908/meinu)

[Arquitectura](#-arquitectura-y-flujo-de-seguridad) • [Roles](#-roles-y-vistas-del-sistema) • [Reglas de Negocio](#-reglas-de-negocio) • [Stack](#-stack-tecnológico) • [Roadmap](#-roadmap) • [Instalación](#-instalación-local)

</div>

---

> [!IMPORTANT]
> **Enfoque Zero-App:** Ni los comensales ni el personal del restaurante necesitan descargar aplicaciones nativas. Todo el ecosistema opera desde el navegador mediante QR estáticos, sesiones temporales protegidas y comunicación bidireccional en tiempo real.

---

## Arquitectura y Flujo de Seguridad

**MeinU** resuelve el aislamiento de pedidos por mesa y evita órdenes no autorizadas desde fuera del local mediante un esquema híbrido de **QR Estático + Activación Presencial + PIN Dinámico + JWT único por sesión**:

```mermaid
flowchart LR
    A[Cliente escanea QR fijo] --> B{¿Mesa activa?}
    B -- No --> C[Alerta al Mesero]
    C --> D[Mesero valida presencia y activa mesa]
    D --> E[Sistema genera PIN de 4 dígitos]
    B -- Sí --> F[Ingreso de PIN dinámico]
    E --> F
    F --> G[Backend emite JWT único de sesión]
    G --> H[Carrito compartido + Pedidos en tiempo real]
    H --> I[Cocina KDS]
    I --> J[Notificación Push/Sonora al Mesero]
```

---

## Roles y Vistas del Sistema

| Rol | Entorno | Responsabilidades Clave | Canal en Tiempo Real |
| :--- | :--- | :--- | :--- |
| **Cliente (Comensal / Anfitrión)** | Navegador Móvil | Acceso mediante QR + PIN. Explora el menú, arma carrito compartido y consulta cuenta. El primer usuario actúa como **anfitrión** para gestionar participantes e ítems pendientes. | Recibe cambios de estado de sus platos y total actualizado. |
| **Mesero** | Navegador Móvil | Activa sesiones de mesa, supervisa tiempos de espera, atiende solicitudes de ayuda (`¿Ya ordenó? Sí/No`), entrega platos y confirma el cobro para liberar la mesa. | Alertas visuales y sonoras mediante *Web Notifications API* y *Service Workers*. |
| **Cocinero (KDS)** | Monitor Fijo | Visualiza comandas entrantes por orden de llegada y actualiza estados (`Pendiente` → `En preparación` → `Listo`). | Recepción instantánea de nuevas órdenes sin recargar pantalla. |
| **Administrador** | Escritorio | CRUD completo del menú, precios, tasas de impuestos configurables, generación de QR por mesa, gestión de personal y reportes. | Monitoreo general de operación y ventas. |

---

## Reglas de Negocio

| ID | Regla | Condición | Impacto en el Sistema |
| :--- | :--- | :--- | :--- |
| **RN-01** | **Aislamiento de cuenta por mesa** | Cada mesa opera bajo una sesión única activada por el mesero con PIN de 4 dígitos y un único JWT. | Evita pedidos fantasma desde fuera del local y aísla los consumos y participantes de cada grupo. |
| **RN-02** | **Validación de cierre de cuenta** | Ninguna sesión con consumo (`total > 0`) puede cerrarse sin confirmación de pago. | El cliente solicita la cuenta (`esperando_pago`), el mesero cobra presencialmente y libera la mesa invalidando PIN y JWT. |
| **RN-03** | **Cálculo automático en servidor** | El frontend nunca calcula ni envía montos finales. | El backend recalcula `subtotal`, impuestos y `total` usando precios congelados al momento de ordenar. |
| **RN-04** | **Bloqueo de cancelación en preparación** | Los clientes solo pueden cancelar platos en estado `Pendiente`. | Una vez marcado como `En preparación` por cocina, solo el mesero o administrador puede anular el ítem. |

---

## Stack Tecnológico

<div align="center">

[![Stack Principal](https://skillicons.dev/icons?i=nodejs,express,postgres,js,html,css,postman,git,github&theme=dark)](https://skillicons.dev)

<br>

![Socket.IO](https://img.shields.io/badge/Socket.IO-WebSockets-010101?style=flat-square&logo=socketdotio&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Auth%20%26%20RBAC-111111?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Web Notifications](https://img.shields.io/badge/Web%20Notifications-Service%20Workers-222222?style=flat-square)

</div>

---

<details>
<summary><b>Ver Estructura Inicial de Base de Datos (PostgreSQL)</b></summary>

<br>

| Tabla | Campos Principales | Propósito |
| :--- | :--- | :--- |
| `users` | `id`, `name`, `email`, `password_hash`, `role` | Personal interno (`admin`, `waiter`, `kitchen`). |
| `tables` | `id`, `number`, `qr_code`, `status` | Mesas físicas del establecimiento y su código QR fijo. |
| `table_sessions` | `id`, `table_id`, `pin`, `is_active`, `is_paid`, `subtotal`, `tax_amount`, `total` | Control de sesión temporal, aislamiento de cuenta y cierre. |
| `menu_items` | `id`, `name`, `price`, `category`, `available` | Catálogo de productos administrado por el dueño. |
| `orders` | `id`, `session_id`, `status`, `created_at` | Comandas enviadas a cocina (`pending`, `preparing`, `ready`, `delivered`). |
| `order_items` | `id`, `order_id`, `menu_item_id`, `added_by`, `quantity`, `unit_price` | Detalle de platos con precio congelado y trazabilidad del comensal. |

</details>

---

## Roadmap

- [x] Definición de requerimientos (SRS), roles y reglas de negocio (`RN-01` a `RN-04`)
- [ ] Diseño del esquema relacional y migraciones en PostgreSQL
- [ ] API REST de autenticación de personal y sesiones de mesa (`QR + PIN + JWT`)
- [ ] Endpoints de menú, órdenes y cálculo automático de cuentas en servidor
- [ ] Integración de eventos en tiempo real con Socket.IO (Cocina KDS y Meseros)
- [ ] Vistas web responsivas (Cliente, KDS, Mesero y Panel Administrativo)

---

## Instalación Local

```bash
git clone [https://github.com/IAM908/meinu.git](https://github.com/IAM908/meinu.git)
cd meinu
npm install
cp .env.example .env
npm run dev
```
