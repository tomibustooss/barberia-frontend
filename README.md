# Barbería Norte - Frontend (React + Vite + Bootstrap)

Consume el backend exclusivamente a través del API Gateway en http://localhost:8081 (archivo `src/services/barberiaApi.js`). Las operaciones de registro, autenticación, agenda y administración no usan datos locales de respaldo; muestran errores si el backend no está disponible.

## Cómo levantarlo
```
npm install
npm run dev
```
Abre http://localhost:5173. Inicia también el backend para consultar servicios y usar las funciones de registro, reserva y gestión.

## Pruebas
```
npm test
```
Pruebas con Jasmine y Karma (`src/tests`).
