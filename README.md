# MeinU

![Estado](https://img.shields.io/badge/Estado-En%20Desarrollo-yellow)
![Node.js](https://img.shields.io/badge/Node.js-Express-green)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-blue)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-black)

**MeinU** es una plataforma web tipo SaaS diseñada para digitalizar y agilizar la operación en sala y cocina de restaurantes en tiempo real, eliminando la necesidad de descargar aplicaciones nativas tanto para comensales como para el personal.

---

## Arquitectura y Roles del Sistema

El sistema opera bajo una arquitectura **Cliente-Servidor** orientada a eventos con cuatro vistas web diferenciadas:

* **Cliente (Comensal / Anfitrión):** Acceso desde navegador móvil mediante el escaneo de un código QR estático por mesa y validación con PIN dinámico de 4 dígitos. Permite explorar el menú, gestionar un carrito compartido en tiempo real, enviar órdenes y solicitar asistencia o cuenta.
* **Mesero:** Interfaz móvil operativa para activar mesas, monitorear tiempos de espera, recibir notificaciones web/sonoras instantáneas (pedidos listos o solicitudes de ayuda) y gestionar el cierre de cuenta.
* **Cocina (KDS - Kitchen Display System):** Pantalla en tiempo real para visualizar comandas entrantes en orden de llegada y actualizar estados de preparación (`Pendiente` → `En preparación` → `Listo`).
* **Administrador:** Panel de control para gestión del menú (CRUD), precios, impuestos configurables, administración de mesas/QR, personal y reportes de ventas.

---

## Reglas de Negocio Principales

* **RN-01 — Aislamiento de cuenta por mesa:** Cada mesa opera bajo una sesión temporal única activada por el mesero con un PIN dinámico de 4 dígitos y un token JWT de sesión. El primer comensal asume el rol de anfitrión para gestionar participantes e ítems pendientes.
* **RN-02 — Validación de cierre de cuenta:** Ninguna sesión con consumo (`total > 0`) puede cerrarse ni liberar la mesa hasta que el mesero confirme el cobro presencial.
* **RN-03 — Cálculo automático en servidor:** El backend actúa como única fuente de verdad, calculando subtotales, impuestos y totales a partir de precios congelados al momento de ordenar.
* **RN-04 — Bloqueo de cancelación en preparación:** Los clientes solo pueden cancelar platos en estado `Pendiente`. Una vez en `En preparación`, la anulación requiere intervención del mesero o administrador.

---

## Stack Tecnológico

* **Backend:** Node.js, Express.js
* **Tiempo Real:** Socket.IO (WebSockets)
* **Base de Datos:** PostgreSQL
* **Seguridad:** JSON Web Tokens (JWT), validación por PIN dinámico y control de acceso basado en roles (RBAC)
* **Notificaciones:** Web Notifications API y Service Workers

---

## Roadmap del Proyecto

- [x] Definición de requerimientos (SRS), roles y reglas de negocio
- [ ] Diseño del esquema relacional en PostgreSQL
- [ ] API REST de autenticación y gestión de sesiones por mesa (QR + PIN + JWT)
- [ ] Endpoints de menú, pedidos y cálculo automático de cuentas
- [ ] Integración de eventos en tiempo real con Socket.IO (Cocina y Meseros)
- [ ] Desarrollo de vistas web (Cliente, KDS, Mesero y Administrador)

---

## Instalación Local

```bash
git clone [https://github.com/IAM908/meinu.git](https://github.com/IAM908/meinu.git)
cd meinu
npm install
npm run dev
