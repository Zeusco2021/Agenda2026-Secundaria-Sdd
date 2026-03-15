# Frontend - Agenda Escolar

Frontend simple para probar la API de Agenda Escolar.

## Características

- Login con autenticación JWT
- Vista de notificaciones
- Calendario escolar
- Lista de estudiantes (según rol)
- Interfaz responsive

## Cómo usar

1. Asegúrate de que el backend esté corriendo:
   ```bash
   npm run dev
   ```

2. Abre tu navegador en:
   ```
   http://localhost:3000
   ```

3. Usa las credenciales de prueba:
   - **Maestros**: mgonzalez, cramirez, amartinez
   - **Padres**: jperez, lperez, mgarcia
   - **Contraseña**: password123

## Estructura

- `index.html` - Estructura HTML de la aplicación
- `styles.css` - Estilos CSS
- `app.js` - Lógica JavaScript (manejo de estado, llamadas API)

## Tecnologías

- HTML5
- CSS3 (con diseño moderno y gradientes)
- JavaScript Vanilla (sin frameworks)
- Fetch API para llamadas HTTP
- LocalStorage para persistencia de sesión
