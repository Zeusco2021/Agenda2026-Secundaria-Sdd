# Guía de Postman - Agenda Escolar API

Esta guía te muestra cómo probar todos los endpoints de la API usando Postman.

## Configuración Inicial

### 1. Variables de Entorno en Postman

Crea un Environment en Postman con estas variables:

- `base_url`: `http://localhost:3000/api`
- `token`: (se llenará automáticamente después del login)
- `teacher_id`: (se llenará después del login como maestro)
- `parent_id`: (se llenará después del login como padre)

### 2. Credenciales de Prueba

**Maestros:**
- Username: `mgonzalez` | Password: `password123`
- Username: `cramirez` | Password: `password123`
- Username: `amartinez` | Password: `password123`

**Padres:**
- Username: `jperez` | Password: `password123`
- Username: `lperez` | Password: `password123`
- Username: `mgarcia` | Password: `password123`

---

## 1. AUTENTICACIÓN

### 1.1 Login (POST)

**Endpoint:** `{{base_url}}/auth/login`

**Method:** POST

**Headers:**
```
Content-Type: application/json
```

**Body (raw JSON):**
```json
{
  "username": "mgonzalez",
  "password": "password123"
}
```

**Respuesta Exitosa (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2026-03-13T20:00:00.000Z",
  "userId": "uuid-del-usuario",
  "role": "teacher"
}
```

**Script Post-Response (Tests tab):**
```javascript
// Guardar el token automáticamente
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.environment.set("token", response.token);
    pm.environment.set("teacher_id", response.userId);
    console.log("Token guardado:", response.token);
}
```

---

### 1.2 Validar Token (GET)

**Endpoint:** `{{base_url}}/auth/validate`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "valid": true,
  "user": {
    "userId": "uuid-del-usuario",
    "username": "mgonzalez",
    "role": "teacher",
    "name": "María González"
  }
}
```

---

### 1.3 Logout (POST)

**Endpoint:** `{{base_url}}/auth/logout`

**Method:** POST

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "message": "Logged out successfully"
}
```

---

## 2. NOTIFICACIONES

### 2.1 Crear Notificación (POST) - Solo Maestros

**Endpoint:** `{{base_url}}/teachers/{{teacher_id}}/notifications`

**Method:** POST

**Headers:**
```
Authorization: Bearer {{token}}
Content-Type: application/json
```

**Body (raw JSON):**
```json
{
  "subjectId": "uuid-de-materia",
  "studentId": "uuid-de-estudiante",
  "courseId": "uuid-de-curso",
  "content": "Recordatorio: Examen de matemáticas el viernes",
  "parentIds": ["uuid-padre-1", "uuid-padre-2"]
}
```

**Respuesta Exitosa (201):**
```json
{
  "id": "uuid-notificacion",
  "teacherId": "uuid-maestro",
  "subjectId": "uuid-materia",
  "studentId": "uuid-estudiante",
  "courseId": "uuid-curso",
  "content": "Recordatorio: Examen de matemáticas el viernes",
  "createdAt": "2026-03-12T20:00:00.000Z",
  "recipients": [
    {
      "parentId": "uuid-padre-1",
      "confirmed": false
    }
  ]
}
```

---

### 2.2 Obtener Notificaciones del Maestro (GET)

**Endpoint:** `{{base_url}}/teachers/{{teacher_id}}/notifications`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Query Parameters (opcionales):**
- `studentId`: uuid-del-estudiante
- `subjectId`: uuid-de-la-materia
- `startDate`: 2026-03-01
- `endDate`: 2026-03-31

**Ejemplo con filtros:**
`{{base_url}}/teachers/{{teacher_id}}/notifications?startDate=2026-03-01&endDate=2026-03-31`

**Respuesta Exitosa (200):**
```json
[
  {
    "id": "uuid-notificacion",
    "content": "Recordatorio: Examen de matemáticas",
    "createdAt": "2026-03-12T20:00:00.000Z",
    "student": {
      "id": "uuid-estudiante",
      "firstName": "Juan",
      "lastName": "Pérez"
    },
    "subject": {
      "id": "uuid-materia",
      "name": "Matemáticas"
    }
  }
]
```

---

### 2.3 Obtener Notificaciones del Padre (GET)

**Endpoint:** `{{base_url}}/parents/{{parent_id}}/notifications`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Query Parameters (opcionales):**
- `studentId`: uuid-del-estudiante
- `subjectId`: uuid-de-la-materia
- `startDate`: 2026-03-01
- `endDate`: 2026-03-31
- `onlyUnread`: true

**Ejemplo:**
`{{base_url}}/parents/{{parent_id}}/notifications?onlyUnread=true`

**Respuesta Exitosa (200):**
```json
[
  {
    "id": "uuid-notificacion",
    "content": "Recordatorio: Examen de matemáticas",
    "createdAt": "2026-03-12T20:00:00.000Z",
    "confirmed": false,
    "teacher": {
      "firstName": "María",
      "lastName": "González"
    },
    "student": {
      "firstName": "Juan",
      "lastName": "Pérez"
    }
  }
]
```

---

### 2.4 Confirmar Lectura de Notificación (POST) - Solo Padres

**Endpoint:** `{{base_url}}/notifications/{{notification_id}}/confirm`

**Method:** POST

**Headers:**
```
Authorization: Bearer {{token}}
Content-Type: application/json
```

**Body (raw JSON):**
```json
{
  "parentId": "{{parent_id}}"
}
```

**Respuesta Exitosa (200):**
```json
{
  "id": "uuid-confirmacion",
  "notificationId": "uuid-notificacion",
  "parentId": "uuid-padre",
  "confirmedAt": "2026-03-12T20:30:00.000Z"
}
```

---

### 2.5 Obtener Estado de Confirmación (GET) - Solo Maestros

**Endpoint:** `{{base_url}}/notifications/{{notification_id}}/status`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "notificationId": "uuid-notificacion",
  "totalRecipients": 2,
  "confirmedCount": 1,
  "confirmations": [
    {
      "parentId": "uuid-padre-1",
      "parentName": "José Pérez",
      "confirmed": true,
      "confirmedAt": "2026-03-12T20:30:00.000Z"
    },
    {
      "parentId": "uuid-padre-2",
      "parentName": "Laura Pérez",
      "confirmed": false,
      "confirmedAt": null
    }
  ]
}
```

---

## 3. CALENDARIO

### 3.1 Obtener Calendario Mensual (GET)

**Endpoint:** `{{base_url}}/calendar/2026/03`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "year": 2026,
  "month": 3,
  "days": [
    {
      "date": "2026-03-01",
      "isSchoolDay": true,
      "isHoliday": false,
      "events": []
    },
    {
      "date": "2026-03-15",
      "isSchoolDay": false,
      "isHoliday": true,
      "events": [
        {
          "title": "Día festivo",
          "description": "Día de la Independencia"
        }
      ]
    }
  ]
}
```

---

### 3.2 Obtener Eventos de un Día (GET)

**Endpoint:** `{{base_url}}/calendar/days/2026-03-15`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
[
  {
    "id": "uuid-evento",
    "title": "Reunión de padres",
    "description": "Reunión general de padres de familia",
    "startTime": "2026-03-15T09:00:00.000Z",
    "endTime": "2026-03-15T11:00:00.000Z"
  }
]
```

---

### 3.3 Marcar Día como Escolar (POST)

**Endpoint:** `{{base_url}}/calendar/school-days`

**Method:** POST

**Headers:**
```
Authorization: Bearer {{token}}
Content-Type: application/json
```

**Body (raw JSON):**
```json
{
  "date": "2026-03-20"
}
```

**Respuesta Exitosa (201):**
```json
{
  "id": "uuid-dia-escolar",
  "date": "2026-03-20"
}
```

---

## 4. ACADÉMICO

### 4.1 Obtener Información de Estudiante (GET)

**Endpoint:** `{{base_url}}/students/{{student_id}}`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "id": "uuid-estudiante",
  "firstName": "Juan",
  "lastName": "Pérez",
  "email": "juan.perez@example.com",
  "phone": "555-1234",
  "course": {
    "id": "uuid-curso",
    "name": "3° Secundaria A",
    "grade": 3
  },
  "parents": [
    {
      "id": "uuid-padre",
      "firstName": "José",
      "lastName": "Pérez",
      "relationship": "father"
    }
  ]
}
```

---

### 4.2 Obtener Padres de un Estudiante (GET)

**Endpoint:** `{{base_url}}/students/{{student_id}}/parents`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
[
  {
    "id": "uuid-padre",
    "firstName": "José",
    "lastName": "Pérez",
    "email": "jose.perez@example.com",
    "phone": "555-5678",
    "relationship": "father"
  },
  {
    "id": "uuid-madre",
    "firstName": "Laura",
    "lastName": "Pérez",
    "email": "laura.perez@example.com",
    "phone": "555-8765",
    "relationship": "mother"
  }
]
```

---

### 4.3 Obtener Materias del Maestro (GET)

**Endpoint:** `{{base_url}}/teachers/{{teacher_id}}/subjects`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
[
  {
    "id": "uuid-materia",
    "name": "Matemáticas",
    "description": "Álgebra y Geometría",
    "courses": [
      {
        "id": "uuid-curso",
        "name": "3° Secundaria A",
        "grade": 3
      }
    ]
  }
]
```

---

### 4.4 Obtener Estudiantes del Maestro (GET)

**Endpoint:** `{{base_url}}/teachers/{{teacher_id}}/students`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Query Parameters (opcionales):**
- `subjectId`: uuid-de-la-materia
- `courseId`: uuid-del-curso

**Ejemplo con filtros:**
`{{base_url}}/teachers/{{teacher_id}}/students?courseId={{course_id}}`

**Respuesta Exitosa (200):**
```json
[
  {
    "id": "uuid-estudiante",
    "firstName": "Juan",
    "lastName": "Pérez",
    "email": "juan.perez@example.com",
    "course": {
      "id": "uuid-curso",
      "name": "3° Secundaria A"
    }
  }
]
```

---

### 4.5 Obtener Información de Materia (GET)

**Endpoint:** `{{base_url}}/subjects/{{subject_id}}`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "id": "uuid-materia",
  "name": "Matemáticas",
  "description": "Álgebra y Geometría",
  "teacher": {
    "id": "uuid-maestro",
    "firstName": "María",
    "lastName": "González"
  },
  "courses": [
    {
      "id": "uuid-curso",
      "name": "3° Secundaria A"
    }
  ]
}
```

---

### 4.6 Obtener Información de Curso (GET)

**Endpoint:** `{{base_url}}/courses/{{course_id}}`

**Method:** GET

**Headers:**
```
Authorization: Bearer {{token}}
```

**Respuesta Exitosa (200):**
```json
{
  "id": "uuid-curso",
  "name": "3° Secundaria A",
  "grade": 3,
  "section": "A",
  "students": [
    {
      "id": "uuid-estudiante",
      "firstName": "Juan",
      "lastName": "Pérez"
    }
  ]
}
```

---

## 5. MANEJO DE ERRORES

### Errores Comunes

**401 Unauthorized:**
```json
{
  "error": {
    "code": "NOT_AUTHENTICATED",
    "message": "Authentication required",
    "timestamp": "2026-03-12T20:00:00.000Z",
    "path": "/api/teachers/123/notifications"
  }
}
```

**403 Forbidden:**
```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You can only access your own resources",
    "timestamp": "2026-03-12T20:00:00.000Z",
    "path": "/api/teachers/123/notifications"
  }
}
```

**404 Not Found:**
```json
{
  "error": {
    "code": "STUDENT_NOT_FOUND",
    "message": "Student not found",
    "timestamp": "2026-03-12T20:00:00.000Z",
    "path": "/api/students/123"
  }
}
```

**400 Bad Request:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "issue": "Invalid email format"
    },
    "timestamp": "2026-03-12T20:00:00.000Z",
    "path": "/api/students"
  }
}
```

---

## 6. FLUJO DE TRABAJO TÍPICO

### Flujo para Maestros:

1. **Login** → Obtener token
2. **Obtener materias** → `GET /teachers/{id}/subjects`
3. **Obtener estudiantes** → `GET /teachers/{id}/students`
4. **Crear notificación** → `POST /teachers/{id}/notifications`
5. **Ver estado de confirmación** → `GET /notifications/{id}/status`

### Flujo para Padres:

1. **Login** → Obtener token
2. **Ver notificaciones** → `GET /parents/{id}/notifications`
3. **Confirmar lectura** → `POST /notifications/{id}/confirm`
4. **Ver calendario** → `GET /calendar/{year}/{month}`
5. **Ver información de hijo** → `GET /students/{id}`

---

## 7. TIPS DE POSTMAN

### Crear una Colección

1. Crea una nueva colección llamada "Agenda Escolar API"
2. Organiza los endpoints en carpetas:
   - Autenticación
   - Notificaciones
   - Calendario
   - Académico

### Usar Pre-request Scripts

Para agregar el token automáticamente a todas las peticiones:

```javascript
// En la configuración de la colección (Collection > Edit > Pre-request Scripts)
pm.request.headers.add({
    key: 'Authorization',
    value: 'Bearer ' + pm.environment.get('token')
});
```

### Tests Automáticos

Agrega tests para verificar respuestas:

```javascript
// Verificar status code
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

// Verificar estructura de respuesta
pm.test("Response has token", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('token');
});
```

---

## 8. EXPORTAR/IMPORTAR COLECCIÓN

Para compartir la colección de Postman:

1. Click derecho en la colección → Export
2. Selecciona "Collection v2.1"
3. Guarda el archivo JSON
4. Comparte con tu equipo
5. Importa con: Import → Upload Files

---

¿Necesitas ayuda con algún endpoint específico o quieres que cree la colección de Postman exportable?
