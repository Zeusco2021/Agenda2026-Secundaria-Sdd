# Guía Rápida de Postman - Inicio en 5 Minutos

## Paso 1: Importar Archivos en Postman

### 1.1 Importar la Colección
1. Abre Postman
2. Click en **Import** (esquina superior izquierda)
3. Arrastra el archivo `Agenda_Escolar_API.postman_collection.json`
4. Click en **Import**

### 1.2 Importar el Environment
1. Click en **Import** nuevamente
2. Arrastra el archivo `Agenda_Escolar_Environment.postman_environment.json`
3. Click en **Import**

### 1.3 Activar el Environment
1. En la esquina superior derecha, selecciona el dropdown de environments
2. Selecciona **"Agenda Escolar - Development"**

---

## Paso 2: Verificar que el Servidor Esté Corriendo

Asegúrate de que el servidor backend esté corriendo:

```bash
npm run dev
```

Deberías ver:
```
✓ Database connection established
🚀 Server running on port 3000
```

---

## Paso 3: Hacer tu Primera Llamada - Login

### 3.1 Seleccionar el Request
1. En la colección **"Agenda Escolar API"**
2. Expande la carpeta **"1. Autenticación"**
3. Click en **"Login"**

### 3.2 Ejecutar el Login
1. Verifica que el body tenga:
   ```json
   {
     "username": "mgonzalez",
     "password": "password123"
   }
   ```
2. Click en **Send**
3. Deberías ver una respuesta 200 con un token

### 3.3 Verificar que el Token se Guardó
1. Click en el ícono de "ojo" 👁️ en la esquina superior derecha
2. Verifica que la variable `token` tenga un valor
3. También deberías ver `user_id` y `user_role` llenos

---

## Paso 4: Probar Otros Endpoints

Ahora que tienes el token, puedes probar cualquier endpoint:

### 4.1 Ver Materias del Maestro
1. Carpeta **"4. Académico"** → **"Obtener Materias del Maestro"**
2. Click en **Send**
3. Verás las materias que enseña el maestro

### 4.2 Ver Calendario
1. Carpeta **"3. Calendario"** → **"Obtener Calendario Mensual"**
2. Click en **Send**
3. Verás el calendario del mes

---

## Paso 5: Probar con Diferentes Usuarios

### Login como Padre
1. Ve a **"1. Autenticación"** → **"Login"**
2. Cambia el body a:
   ```json
   {
     "username": "jperez",
     "password": "password123"
   }
   ```
3. Click en **Send**
4. Ahora prueba **"2. Notificaciones"** → **"Obtener Notificaciones del Padre"**

---

## Credenciales Disponibles

### Maestros
- `mgonzalez` / `password123`
- `cramirez` / `password123`
- `amartinez` / `password123`

### Padres
- `jperez` / `password123`
- `lperez` / `password123`
- `mgarcia` / `password123`

---

## Troubleshooting

### Error: "Could not get any response"
- ✅ Verifica que el servidor esté corriendo (`npm run dev`)
- ✅ Verifica que la URL sea `http://localhost:3000/api`

### Error: 401 Unauthorized
- ✅ Haz login primero
- ✅ Verifica que el token esté guardado en el environment
- ✅ El token expira en 24 horas, haz login nuevamente

### Error: 403 Forbidden
- ✅ Estás intentando acceder a recursos de otro usuario
- ✅ Los maestros solo pueden ver sus propios recursos
- ✅ Los padres solo pueden ver información de sus hijos

### Error: 404 Not Found
- ✅ Verifica que los IDs en las variables del environment sean correctos
- ✅ Usa IDs reales de la base de datos

---

## Tips Útiles

### Ver Variables del Environment
- Click en el ícono de "ojo" 👁️ en la esquina superior derecha
- Puedes editar manualmente cualquier variable

### Copiar IDs de las Respuestas
Cuando obtengas una respuesta con IDs, cópialos y pégalos en las variables:

1. Haz login como maestro
2. Obtén materias → Copia un `id` de materia
3. Click en el ícono de "ojo" 👁️
4. Edita `subject_id` y pega el ID
5. Ahora puedes usar ese ID en otros endpoints

### Organizar Requests
- Puedes duplicar requests: Click derecho → Duplicate
- Renombra requests para diferentes escenarios
- Ejemplo: "Login - Maestro", "Login - Padre"

### Guardar Respuestas
- Click en **Save Response** para guardar ejemplos
- Útil para documentación y comparación

---

## Flujo de Trabajo Recomendado

### Para Maestros:
1. **Login** → Guarda token
2. **Obtener Materias** → Copia un `subject_id`
3. **Obtener Estudiantes** → Copia un `student_id` y `course_id`
4. **Crear Notificación** → Usa los IDs copiados
5. **Ver Estado** → Verifica confirmaciones

### Para Padres:
1. **Login** → Guarda token
2. **Ver Notificaciones** → Copia un `notification_id`
3. **Confirmar Lectura** → Usa el `notification_id`
4. **Ver Calendario** → Revisa eventos
5. **Ver Información de Hijo** → Necesitas el `student_id`

---

## Próximos Pasos

1. ✅ Explora todos los endpoints de la colección
2. ✅ Lee `POSTMAN_GUIDE.md` para detalles completos
3. ✅ Crea tus propios requests personalizados
4. ✅ Agrega tests automáticos (ver guía completa)
5. ✅ Exporta y comparte la colección con tu equipo

---

¿Necesitas ayuda? Revisa `POSTMAN_GUIDE.md` para documentación completa.
