# Barbería Norte - Frontend (React + Vite + Bootstrap)

Consume el backend a través del API Gateway en http://localhost:8081 (archivo `src/services/barberiaApi.js`).

## Cómo levantarlo
```
npm install
npm run dev
```
Abre http://localhost:5173. Si el backend no está encendido, las páginas de consulta muestran datos de demostración.

## Pruebas
```
npm test
```
14 pruebas con Jasmine y Karma (`src/tests`).

## Usuarios de prueba
| Rol | Correo | Clave |
|---|---|---|
| Administrador | admin@barberia.cl | admin123 |
| Cliente | cliente@barberia.cl | cliente123 |
