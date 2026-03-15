# Configuración del Frontend

Se ha creado un frontend simple para probar la API de Agenda Escolar.

## Pasos para ejecutar

### 1. Iniciar el backend
```bash
npm run dev
```

El servidor iniciará en `http://localhost:3000` y servirá tanto la API como el frontend.

### 2. Abrir el navegador
Abre tu navegador en:
```
http://localhost:3000
```

### 3. Iniciar sesión
Usa cualquiera de estas credenciales de prueba:

**Maestros:**
- Usuario: `mgonzalez` | Contraseña: `password123`
- Usuario: `cramirez` | Contraseña: `password123`
- Usuario: `amartinez` | Contraseña: `password123`

**Padres:**
- Usuario: `jperez` | Contraseña: `password123`
- Usuario: `lperez` | Contraseña: `password123`
- Usuario: `mgarcia` | Contraseña: `password123`

## Funcionalidades disponibles

### Para Maestros:
- ✅ Ver notificaciones enviadas
- ✅ Ver calendario escolar
- ✅ Ver lista de estudiantes que enseñan

### Para Padres:
- ✅ Ver notificaciones recibidas
- ✅ Ver calendario escolar
- ✅ Ver información de sus hijos

## Estructura del proyecto

```
public/
├── index.html      # Página principal
├── styles.css      # Estilos
├── app.js          # Lógica de la aplicación
└── README.md       # Documentación del frontend
```

## Cambios realizados en el backend

1. **Instalado CORS**: Permite que el frontend se comunique con la API
2. **Servir archivos estáticos**: El servidor Express ahora sirve los archivos del directorio `public/`
3. **Configuración actualizada**: `src/index.ts` ahora incluye middleware de CORS

## Tecnologías utilizadas

- **HTML5**: Estructura semántica
- **CSS3**: Diseño moderno con gradientes y animaciones
- **JavaScript Vanilla**: Sin dependencias de frameworks
- **Fetch API**: Para comunicación con el backend
- **LocalStorage**: Para persistencia de sesión

## Solución de problemas

### El servidor no inicia
- Verifica que PostgreSQL esté corriendo
- Verifica que la base de datos `agenda_escolar` exista
- Ejecuta `npm run db:setup` si es necesario

### Error de CORS
- Asegúrate de que el paquete `cors` esté instalado
- Verifica que `src/index.ts` tenga `app.use(cors())`

### No se cargan los datos
- Verifica que hayas ejecutado `npm run db:setup` para crear datos de prueba
- Revisa la consola del navegador (F12) para ver errores
- Verifica que el token JWT sea válido

## Próximos pasos

Si quieres mejorar el frontend, puedes:
- Agregar funcionalidad para crear notificaciones (maestros)
- Implementar confirmación de lectura de notificaciones (padres)
- Agregar filtros y búsqueda
- Mejorar el diseño responsive para móviles
- Agregar más validaciones de formularios
