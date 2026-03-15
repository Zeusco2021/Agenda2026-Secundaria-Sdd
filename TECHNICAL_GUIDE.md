# Guía Técnica del Proyecto - Agenda Escolar

## Tabla de Contenidos

1. [Visión General](#visión-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Estructura de Carpetas](#estructura-de-carpetas)
4. [Capa de Datos](#capa-de-datos)
5. [Capa de Negocio](#capa-de-negocio)
6. [Capa de Presentación](#capa-de-presentación)
7. [Middleware y Seguridad](#middleware-y-seguridad)
8. [Testing](#testing)
9. [Flujo de Datos](#flujo-de-datos)
10. [Deployment](#deployment)

---

## 1. Visión General

### Propósito del Sistema
Sistema de comunicación entre maestros y padres de familia para gestionar notificaciones, calendario escolar y información académica.

### Stack Tecnológico

**Backend:**
- Runtime: Node.js 16+
- Lenguaje: TypeScript 4.x
- Framework Web: Express.js 4.x
- ORM: TypeORM 0.3.x
- Base de Datos: PostgreSQL 12+
- Autenticación: JWT (jsonwebtoken)
- Encriptación: bcrypt

**Frontend:**
- HTML5, CSS3, JavaScript Vanilla
- Sin frameworks (implementación simple)

**Testing:**
- Framework: Jest 29.x
- Property-Based Testing: fast-check
- Integration Testing: Supertest

**Herramientas de Desarrollo:**
- Compilador: TypeScript Compiler (tsc)
- Linter: ESLint (configurado en tsconfig)
- Gestor de Paquetes: npm
- Control de Versiones: Git

### Características Principales
1. Autenticación y autorización basada en roles (Teacher, Parent)
2. Sistema de notificaciones con confirmación de lectura
3. Calendario escolar con eventos
4. Gestión académica (estudiantes, cursos, materias)
5. Validación de datos y manejo de errores robusto
6. Testing exhaustivo (unit, integration, property-based)

---

## 2. Arquitectura del Sistema

### Patrón Arquitectónico: Layered Architecture (Arquitectura en Capas)

```
┌─────────────────────────────────────────────────┐
│           PRESENTATION LAYER                     │
│  (Routes + Controllers + Middleware)             │
│  - auth.routes.ts                                │
│  - notification.routes.ts                        │
│  - calendar.routes.ts                            │
│  - academic.routes.ts                            │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│           BUSINESS LOGIC LAYER                   │
│  (Services + Domain Logic)                       │
│  - auth.service.ts                               │
│  - notification.service.ts                       │
│  - calendar.service.ts                           │
│  - academic.service.ts                           │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│           DATA ACCESS LAYER                      │
│  (Models + TypeORM Repositories)                 │
│  - User, Teacher, Parent, Student                │
│  - Notification, ReadConfirmation                │
│  - SchoolDay, SchoolDayEvent                     │
│  - Course, Subject, SubjectCourse                │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│           DATABASE                               │
│  PostgreSQL 12+                                  │
└─────────────────────────────────────────────────┘
```

### Principios de Diseño

1. **Separation of Concerns**: Cada capa tiene responsabilidades bien definidas
2. **Dependency Injection**: Los servicios reciben sus dependencias
3. **Single Responsibility**: Cada módulo tiene una única razón para cambiar
4. **DRY (Don't Repeat Yourself)**: Código reutilizable en middleware y helpers
5. **SOLID Principles**: Aplicados en la estructura de clases y servicios

---

## 3. Estructura de Carpetas

### Árbol de Directorios Principal

```
agenda-escolar/
├── .kiro/                      # Configuración de Kiro IDE
│   └── specs/                  # Especificaciones del proyecto
├── dist/                       # Código compilado (JavaScript)
├── docs/                       # Documentación técnica
├── node_modules/               # Dependencias npm
├── public/                     # Frontend estático
│   ├── index.html             # Página principal
│   ├── styles.css             # Estilos CSS
│   ├── app.js                 # Lógica del frontend
│   └── README.md              # Documentación del frontend
├── src/                        # Código fuente TypeScript
│   ├── config/                # Configuraciones
│   ├── middleware/            # Middleware de Express
│   ├── migrations/            # Migraciones de base de datos
│   ├── models/                # Modelos de TypeORM
│   ├── modules/               # Módulos de negocio
│   ├── routes/                # Rutas de Express
│   ├── scripts/               # Scripts de utilidad
│   └── index.ts               # Punto de entrada
├── tests/                      # Suite de pruebas
│   ├── helpers/               # Utilidades de testing
│   ├── integration/           # Tests de integración
│   ├── property/              # Property-based tests
│   └── unit/                  # Tests unitarios
├── .env                        # Variables de entorno (local)
├── .env.example               # Plantilla de variables
├── jest.config.js             # Configuración de Jest
├── package.json               # Dependencias y scripts
├── tsconfig.json              # Configuración de TypeScript
└── README.md                  # Documentación principal
```

### Detalle de Carpetas Clave

#### `/src/config/`
**Propósito**: Configuraciones centralizadas del sistema

- `database.ts`: Configuración de TypeORM y conexión a PostgreSQL
  - Define DataSource con credenciales desde `.env`
  - Configura entidades, migraciones y opciones de sincronización
  - Maneja logging de queries en desarrollo

#### `/src/middleware/`
**Propósito**: Middleware de Express para procesamiento de requests

- `auth.middleware.ts`: Autenticación JWT
  - `authenticate()`: Verifica token JWT
  - `authorize()`: Verifica roles de usuario
  
- `authorization.middleware.ts`: Autorización granular
  - `authorizeTeacherSelf()`: Maestro accede solo a sus recursos
  - `authorizeParentSelf()`: Padre accede solo a sus recursos
  - `authorizeTeacherStudent()`: Maestro accede a estudiantes que enseña
  - `authorizeParentNotification()`: Padre accede a sus notificaciones
  - `authorizeTeacherNotification()`: Maestro accede a notificaciones que creó
  
- `authorization.middleware.helper.ts`: Helpers de autorización
  - `authorizeStudentAccess()`: Autorización compartida para estudiantes
  
- `validation.middleware.ts`: Validación de datos
  - Validación de campos requeridos
  - Validación de longitud de strings
  - Detección de SQL injection y XSS
  - Sanitización de inputs
  - Validación de UUIDs, fechas, emails
  
- `referential-integrity.middleware.ts`: Integridad referencial
  - Verifica existencia de entidades antes de operaciones
  - Valida relaciones entre entidades
  
- `error.middleware.ts`: Manejo centralizado de errores
  - Captura y formatea errores
  - Retorna respuestas JSON consistentes
  
- `errors.ts`: Clases de error personalizadas
  - `ValidationError`
  - `AuthenticationError`
  - `AuthorizationError`
  - `NotFoundError`

#### `/src/models/`
**Propósito**: Entidades de TypeORM (mapeo objeto-relacional)

**Entidades de Usuario:**
- `User.ts`: Usuario base (username, password, role)
- `Teacher.ts`: Maestro (hereda de User)
- `Parent.ts`: Padre (hereda de User)
- `Student.ts`: Estudiante (no hereda de User)

**Entidades Académicas:**
- `Course.ts`: Curso/Grupo (ej: "3° Secundaria A")
- `Subject.ts`: Materia (ej: "Matemáticas")
- `SubjectCourse.ts`: Relación Materia-Curso (many-to-many)
- `StudentParent.ts`: Relación Estudiante-Padre (many-to-many)

**Entidades de Comunicación:**
- `Notification.ts`: Notificación de maestro a padres
- `ReadConfirmation.ts`: Confirmación de lectura por padre

**Entidades de Calendario:**
- `SchoolDay.ts`: Día escolar
- `SchoolDayEvent.ts`: Evento en un día escolar

#### `/src/modules/`
**Propósito**: Lógica de negocio organizada por dominio

```
modules/
├── auth/
│   └── auth.service.ts          # Login, logout, validación de tokens
├── notifications/
│   └── notification.service.ts  # CRUD de notificaciones, confirmaciones
├── calendar/
│   └── calendar.service.ts      # Gestión de calendario escolar
└── academic/
    └── academic.service.ts      # Gestión académica (estudiantes, cursos)
```

**Responsabilidades de los Servicios:**
- Implementan la lógica de negocio
- Interactúan con repositorios de TypeORM
- Validan reglas de negocio
- Transforman datos entre capas
- No conocen detalles de HTTP (Request/Response)

#### `/src/routes/`
**Propósito**: Definición de endpoints REST API

- `auth.routes.ts`: 
  - POST `/api/auth/login` - Autenticación
  - POST `/api/auth/logout` - Cerrar sesión
  - GET `/api/auth/validate` - Validar token
  
- `notification.routes.ts`:
  - POST `/api/teachers/:teacherId/notifications` - Crear notificación
  - GET `/api/teachers/:teacherId/notifications` - Listar notificaciones del maestro
  - GET `/api/parents/:parentId/notifications` - Listar notificaciones del padre
  - POST `/api/notifications/:notificationId/confirm` - Confirmar lectura
  - GET `/api/notifications/:notificationId/status` - Estado de confirmaciones
  
- `calendar.routes.ts`:
  - GET `/api/calendar/:year/:month` - Calendario mensual
  - GET `/api/calendar/days/:date` - Eventos de un día
  - POST `/api/calendar/school-days` - Marcar día escolar
  
- `academic.routes.ts`:
  - GET `/api/students/:studentId` - Info de estudiante
  - GET `/api/students/:studentId/parents` - Padres de estudiante
  - GET `/api/teachers/:teacherId/subjects` - Materias del maestro
  - GET `/api/teachers/:teacherId/students` - Estudiantes del maestro
  - GET `/api/subjects/:subjectId` - Info de materia
  - GET `/api/courses/:courseId` - Info de curso

#### `/src/scripts/`
**Propósito**: Scripts de utilidad para gestión de base de datos

- `init-database.ts`: Inicializa esquema de base de datos
- `seed-database.ts`: Carga datos de prueba
- `reset-database.ts`: Limpia y reinicia base de datos

**Uso:**
```bash
npm run db:init    # Inicializar esquema
npm run db:seed    # Cargar datos de prueba
npm run db:reset   # Limpiar y reiniciar
npm run db:setup   # Init + Seed (completo)
```

#### `/tests/`
**Propósito**: Suite completa de pruebas

```
tests/
├── helpers/
│   └── database.helper.ts       # Utilidades para tests con BD
├── integration/
│   ├── e2e-calendar-flow.integration.test.ts
│   └── e2e-notification-flow.integration.test.ts
├── property/
│   ├── generators.ts            # Generadores de datos aleatorios
│   ├── generators.test.ts       # Tests de generadores
│   ├── auth.property.test.ts
│   ├── academic.property.test.ts
│   └── notification.property*.test.ts
├── unit/
│   ├── auth.service.test.ts
│   ├── notification.service.test.ts
│   ├── calendar.service.test.ts
│   ├── academic.service.test.ts
│   ├── authorization.middleware.test.ts
│   ├── validation.middleware.test.ts
│   └── error.middleware.test.ts
├── setup.ts                     # Configuración global de tests
└── README.md                    # Documentación de testing
```

**Tipos de Tests:**
1. **Unit Tests**: Prueban funciones/clases aisladas
2. **Integration Tests**: Prueban flujos completos end-to-end
3. **Property-Based Tests**: Prueban propiedades con datos aleatorios

---

## 4. Capa de Datos

### Modelo de Datos (Diagrama ER)

```
┌─────────────┐
│    User     │
├─────────────┤
│ id (PK)     │
│ username    │
│ password    │
│ role        │
│ name        │
│ email       │
│ phone       │
└─────────────┘
      △
      │ (herencia)
      ├──────────────┬──────────────┐
      │              │              │
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│   Teacher   │ │   Parent    │ │   Student   │
├─────────────┤ ├─────────────┤ ├─────────────┤
│ id (PK,FK)  │ │ id (PK,FK)  │ │ id (PK)     │
│ ...         │ │ ...         │ │ firstName   │
└─────────────┘ └─────────────┘ │ lastName    │
      │                │         │ email       │
      │                │         │ phone       │
      │                │         │ courseId(FK)│
      │                │         └─────────────┘
      │                │               │
      │                └───────┬───────┘
      │                        │
      │                  ┌─────────────────┐
      │                  │ StudentParent   │
      │                  ├─────────────────┤
      │                  │ studentId (FK)  │
      │                  │ parentId (FK)   │
      │                  │ relationship    │
      │                  └─────────────────┘
      │
      │         ┌─────────────────┐
      └─────────│  Notification   │
                ├─────────────────┤
                │ id (PK)         │
                │ teacherId (FK)  │
                │ studentId (FK)  │
                │ subjectId (FK)  │
                │ courseId (FK)   │
                │ content         │
                │ createdAt       │
                └─────────────────┘
                        │
                        │
                ┌───────────────────┐
                │ ReadConfirmation  │
                ├───────────────────┤
                │ id (PK)           │
                │ notificationId(FK)│
                │ parentId (FK)     │
                │ confirmedAt       │
                └───────────────────┘
```

### Relaciones entre Entidades

**1. User → Teacher/Parent (Herencia)**
- Tipo: Table Per Type (TPT)
- Teacher y Parent heredan de User
- Comparten campos comunes (username, password, role)

**2. Student ↔ Parent (Many-to-Many)**
- Tabla intermedia: `StudentParent`
- Un estudiante puede tener múltiples padres
- Un padre puede tener múltiples hijos
- Campo adicional: `relationship` (father, mother, guardian)

**3. Teacher → Notification (One-to-Many)**
- Un maestro crea múltiples notificaciones
- Una notificación pertenece a un maestro

**4. Notification ↔ Parent (Many-to-Many)**
- Tabla intermedia: `ReadConfirmation`
- Una notificación puede ser para múltiples padres
- Un padre puede recibir múltiples notificaciones
- Campo adicional: `confirmedAt` (timestamp de confirmación)

**5. Course ↔ Subject (Many-to-Many)**
- Tabla intermedia: `SubjectCourse`
- Un curso tiene múltiples materias
- Una materia se imparte en múltiples cursos

**6. Teacher → Subject (One-to-Many)**
- Un maestro enseña múltiples materias
- Una materia es enseñada por un maestro

**7. Student → Course (Many-to-One)**
- Múltiples estudiantes pertenecen a un curso
- Un estudiante pertenece a un curso

### Estrategia de Migraciones

**Archivo**: `src/migrations/1704000000000-InitialSchema.ts`

**Contenido**:
- Crea todas las tablas del esquema
- Define índices para optimización
- Establece foreign keys y constraints
- Configura cascadas de eliminación

**Ejecución**:
```bash
npm run typeorm migration:run    # Aplicar migraciones
npm run typeorm migration:revert # Revertir última migración
```

---

## 5. Capa de Negocio

### Servicios y Responsabilidades

#### AuthService (`src/modules/auth/auth.service.ts`)

**Responsabilidades:**
- Autenticación de usuarios
- Generación y validación de tokens JWT
- Gestión de sesiones

**Métodos Principales:**
```typescript
login(credentials: {username, password}): Promise<AuthToken>
logout(token: string): Promise<void>
validateToken(token: string): Promise<UserPayload>
```

**Flujo de Login:**
1. Recibe username y password
2. Busca usuario en BD
3. Verifica password con bcrypt
4. Genera token JWT con payload (userId, role)
5. Retorna token con expiración

**Seguridad:**
- Passwords hasheados con bcrypt (10 rounds)
- Tokens JWT firmados con secret desde `.env`
- Expiración configurable (default: 24h)

#### NotificationService (`src/modules/notifications/notification.service.ts`)

**Responsabilidades:**
- Crear notificaciones de maestros a padres
- Listar notificaciones con filtros
- Gestionar confirmaciones de lectura
- Obtener estado de confirmaciones

**Métodos Principales:**
```typescript
createNotification(data: NotificationData): Promise<Notification>
getNotificationsByTeacher(teacherId, filters): Promise<Notification[]>
getNotificationsForParent(parentId, filters): Promise<Notification[]>
confirmReading(notificationId, parentId): Promise<ReadConfirmation>
getConfirmationStatus(notificationId): Promise<ConfirmationStatus>
```

**Reglas de Negocio:**
- Solo maestros pueden crear notificaciones
- Notificación debe estar asociada a estudiante, materia y curso
- Padres solo ven notificaciones de sus hijos
- Confirmación de lectura es única por padre/notificación
- Estado muestra qué padres han confirmado lectura

#### CalendarService (`src/modules/calendar/calendar.service.ts`)

**Responsabilidades:**
- Gestionar calendario escolar
- Marcar días escolares y festivos
- Gestionar eventos en días específicos
- Generar vista mensual del calendario

**Métodos Principales:**
```typescript
getMonthCalendar(year, month): Promise<CalendarMonth>
getSchoolDayEvents(date): Promise<SchoolDayEvent[]>
markAsSchoolDay(date): Promise<SchoolDay>
createEvent(schoolDayId, eventData): Promise<SchoolDayEvent>
```

**Lógica de Calendario:**
- Genera todos los días del mes
- Marca cuáles son días escolares
- Incluye eventos asociados a cada día
- Maneja zonas horarias correctamente

#### AcademicService (`src/modules/academic/academic.service.ts`)

**Responsabilidades:**
- Gestionar información de estudiantes
- Gestionar cursos y materias
- Relacionar maestros con estudiantes
- Relacionar padres con hijos

**Métodos Principales:**
```typescript
getStudent(studentId): Promise<Student>
getParentsByStudent(studentId): Promise<Parent[]>
getSubjectsByTeacher(teacherId): Promise<Subject[]>
getStudentsByTeacher(teacherId, filters): Promise<Student[]>
getSubject(subjectId): Promise<Subject>
getCourse(courseId): Promise<Course>
```

**Reglas de Negocio:**
- Maestros solo acceden a estudiantes que enseñan
- Padres solo acceden a información de sus hijos
- Relaciones validadas por middleware de autorización

---

## 6. Capa de Presentación

### Arquitectura de Rutas

**Patrón**: Route → Middleware Chain → Controller (inline) → Service

```typescript
router.post(
  '/teachers/:teacherId/notifications',
  authenticate,                    // 1. Verificar JWT
  authorize([Role.TEACHER]),       // 2. Verificar rol
  validateUUIDParam('teacherId'),  // 3. Validar parámetros
  authorizeTeacherSelf(),          // 4. Autorizar acceso
  validateNotificationCreation(),  // 5. Validar body
  validateReferentialIntegrity(),  // 6. Verificar entidades
  async (req, res) => {            // 7. Controller
    const notification = await notificationService.createNotification(req.body);
    res.status(201).json(notification);
  }
);
```

### Frontend Simple (public/)

**Arquitectura**: Single Page Application (SPA) sin frameworks

**Componentes:**

1. **index.html**: Estructura HTML
   - Pantalla de login
   - Dashboard con tabs (Notificaciones, Calendario, Estudiantes)
   - Formularios y listas dinámicas

2. **styles.css**: Estilos modernos
   - Diseño responsive
   - Gradientes y animaciones
   - Sistema de componentes (cards, buttons, tabs)

3. **app.js**: Lógica de la aplicación
   - Gestión de estado (token, usuario actual)
   - Llamadas a API con Fetch
   - Renderizado dinámico de contenido
   - Manejo de autenticación y sesiones

**Flujo de Usuario:**
```
1. Usuario ingresa credenciales
2. Frontend llama POST /api/auth/login
3. Recibe token JWT
4. Guarda token en localStorage
5. Redirige a dashboard
6. Carga datos según rol (maestro/padre)
7. Muestra información en tabs
8. Permite interacción (crear notificaciones, confirmar lectura)
```

**Comunicación con Backend:**
```javascript
// Ejemplo de llamada autenticada
async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
      ...options.headers
    }
  });
  
  if (response.status === 401) {
    handleLogout(); // Token expirado
  }
  
  return response.json();
}
```

---

## 7. Middleware y Seguridad

### Cadena de Middleware

**Orden de Ejecución:**
```
Request
  ↓
1. CORS (permite peticiones desde frontend)
  ↓
2. Body Parser (parsea JSON)
  ↓
3. Static Files (sirve public/)
  ↓
4. Authentication (verifica JWT)
  ↓
5. Authorization (verifica permisos)
  ↓
6. Validation (valida datos)
  ↓
7. Referential Integrity (verifica entidades)
  ↓
8. Controller (lógica de negocio)
  ↓
9. Error Handler (captura errores)
  ↓
Response
```

### Seguridad Implementada

**1. Autenticación JWT**
```typescript
// Middleware: authenticate
- Extrae token del header Authorization
- Verifica firma del token
- Decodifica payload (userId, role)
- Adjunta usuario a req.user
- Rechaza si token inválido o expirado
```

**2. Autorización Basada en Roles**
```typescript
// Middleware: authorize([Role.TEACHER])
- Verifica que req.user.role esté en roles permitidos
- Retorna 403 si rol no autorizado
```

**3. Autorización Granular**
```typescript
// Middleware: authorizeTeacherSelf()
- Verifica que teacherId en params === req.user.userId
- Previene acceso a recursos de otros maestros

// Middleware: authorizeParentNotification()
- Verifica que notificación sea para hijo del padre
- Consulta relación StudentParent
```

**4. Validación de Inputs**
```typescript
// Prevención de ataques:
- SQL Injection: Detecta patrones SQL maliciosos
- XSS: Detecta scripts en inputs
- Sanitización: Limpia caracteres peligrosos
- Validación de tipos: UUID, email, fecha, etc.
```

**5. Integridad Referencial**
```typescript
// Verifica existencia antes de operaciones:
- validateStudentExists('studentId')
- validateSubjectExists('subjectId')
- validateCourseExists('courseId')
- validateParentExists('parentId')
```

**6. Manejo de Errores**
```typescript
// Errores personalizados con códigos:
- ValidationError → 400
- AuthenticationError → 401
- AuthorizationError → 403
- NotFoundError → 404
- Error genérico → 500

// Formato de respuesta de error:
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "timestamp": "2026-03-12T20:00:00.000Z",
    "path": "/api/students"
  }
}
```

**7. CORS**
```typescript
// Configuración:
app.use(cors()); // Permite todas las origins en desarrollo

// Producción debería restringir:
app.use(cors({
  origin: 'https://mi-dominio.com',
  credentials: true
}));
```

**8. Rate Limiting (Recomendado para Producción)**
```typescript
// No implementado actualmente, pero recomendado:
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100 // límite de 100 requests por ventana
});

app.use('/api/', limiter);
```

---

## 8. Testing

### Estrategia de Testing

**Pirámide de Testing:**
```
        /\
       /  \  E2E Tests (Integration)
      /____\
     /      \
    / Unit   \ Property-Based Tests
   /  Tests   \
  /____________\
```

### Unit Tests

**Ubicación**: `tests/unit/`

**Cobertura:**
- Servicios (auth, notification, calendar, academic)
- Middleware (authorization, validation, error)
- Rutas (calendar.routes)

**Ejemplo:**
```typescript
describe('AuthService', () => {
  it('should authenticate valid credentials', async () => {
    const result = await authService.login({
      username: 'testuser',
      password: 'password123'
    });
    
    expect(result).toHaveProperty('token');
    expect(result).toHaveProperty('userId');
  });
  
  it('should reject invalid credentials', async () => {
    await expect(
      authService.login({
        username: 'testuser',
        password: 'wrongpassword'
      })
    ).rejects.toThrow('Invalid credentials');
  });
});
```

**Herramientas:**
- Jest: Framework de testing
- Supertest: Testing de endpoints HTTP
- Mocks: jest.fn() para dependencias

### Property-Based Tests

**Ubicación**: `tests/property/`

**Propósito**: Probar propiedades del sistema con datos aleatorios

**Herramienta**: fast-check

**Generadores** (`generators.ts`):
```typescript
// Genera datos aleatorios válidos
export const userArbitrary = fc.record({
  username: fc.string({ minLength: 3, maxLength: 50 }),
  password: fc.string({ minLength: 8, maxLength: 100 }),
  email: fc.emailAddress(),
  role: fc.constantFrom(Role.TEACHER, Role.PARENT)
});

export const notificationArbitrary = fc.record({
  content: fc.string({ minLength: 10, maxLength: 500 }),
  teacherId: fc.uuid(),
  studentId: fc.uuid(),
  subjectId: fc.uuid()
});
```

**Ejemplo de Test:**
```typescript
describe('Notification Properties', () => {
  it('should always return notifications for authenticated user', () => {
    fc.assert(
      fc.asyncProperty(
        userArbitrary,
        async (user) => {
          const token = await authService.login(user);
          const notifications = await notificationService.getNotifications(token);
          
          // Propiedad: todas las notificaciones pertenecen al usuario
          notifications.every(n => n.userId === user.id);
        }
      )
    );
  });
});
```

**Ventajas:**
- Encuentra edge cases que tests manuales no cubren
- Prueba con miles de combinaciones de datos
- Valida invariantes del sistema

### Integration Tests

**Ubicación**: `tests/integration/`

**Propósito**: Probar flujos completos end-to-end

**Ejemplo** (`e2e-notification-flow.integration.test.ts`):
```typescript
describe('Notification Flow E2E', () => {
  it('should complete full notification lifecycle', async () => {
    // 1. Maestro hace login
    const teacherToken = await login('mgonzalez', 'password123');
    
    // 2. Maestro crea notificación
    const notification = await createNotification(teacherToken, {
      content: 'Examen mañana',
      studentId: 'student-uuid',
      parentIds: ['parent-uuid']
    });
    
    // 3. Padre hace login
    const parentToken = await login('jperez', 'password123');
    
    // 4. Padre ve notificación
    const notifications = await getNotifications(parentToken);
    expect(notifications).toContainEqual(
      expect.objectContaining({ id: notification.id })
    );
    
    // 5. Padre confirma lectura
    await confirmReading(parentToken, notification.id);
    
    // 6. Maestro ve confirmación
    const status = await getConfirmationStatus(teacherToken, notification.id);
    expect(status.confirmedCount).toBe(1);
  });
});
```

**Características:**
- Usa base de datos de prueba
- Limpia datos entre tests
- Simula interacciones reales de usuarios

### Comandos de Testing

```bash
# Ejecutar todos los tests
npm test

# Tests en modo watch
npm run test:watch

# Tests con cobertura
npm run test:coverage

# Solo property-based tests
npm run test:pbt

# Solo tests unitarios
npm test -- tests/unit

# Solo tests de integración
npm test -- tests/integration
```

### Cobertura de Código

**Objetivo**: >80% de cobertura

**Métricas:**
- Statements: % de líneas ejecutadas
- Branches: % de ramas condicionales probadas
- Functions: % de funciones llamadas
- Lines: % de líneas de código cubiertas

**Reporte**:
```bash
npm run test:coverage
# Genera reporte en coverage/lcov-report/index.html
```

---

## 9. Flujo de Datos

### Flujo de Creación de Notificación

```
┌─────────────┐
│   Maestro   │
│  (Frontend) │
└──────┬──────┘
       │ 1. POST /api/teachers/:id/notifications
       │    Body: { content, studentId, subjectId, parentIds }
       │    Header: Authorization: Bearer <token>
       ↓
┌──────────────────────────────────────────────┐
│           Express Middleware Chain            │
├──────────────────────────────────────────────┤
│ 1. authenticate()                             │
│    - Verifica JWT                             │
│    - Extrae userId y role                     │
│                                               │
│ 2. authorize([Role.TEACHER])                  │
│    - Verifica que role === 'teacher'          │
│                                               │
│ 3. validateUUIDParam('teacherId')             │
│    - Valida formato UUID del parámetro        │
│                                               │
│ 4. authorizeTeacherSelf()                     │
│    - Verifica teacherId === userId del token  │
│                                               │
│ 5. validateNotificationCreation()             │
│    - Valida campos requeridos                 │
│    - Valida longitud de content               │
│    - Detecta SQL injection / XSS              │
│                                               │
│ 6. validateReferentialIntegrity()             │
│    - Verifica que student existe              │
│    - Verifica que subject existe              │
│    - Verifica que course existe               │
│    - Verifica que parents existen             │
│                                               │
│ 7. authorizeTeacherStudent()                  │
│    - Verifica que maestro enseña al estudiante│
└──────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────┐
│         NotificationService                   │
├──────────────────────────────────────────────┤
│ createNotification(data)                      │
│   1. Crea registro en tabla notifications    │
│   2. Para cada parentId:                      │
│      - Crea registro en read_confirmations    │
│      - confirmed = false                      │
│   3. Retorna notificación con recipients      │
└──────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────┐
│           PostgreSQL Database                 │
├──────────────────────────────────────────────┤
│ INSERT INTO notifications (...)               │
│ INSERT INTO read_confirmations (...)          │
└──────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────┐
│           Response to Frontend                │
├──────────────────────────────────────────────┤
│ Status: 201 Created                           │
│ Body: {                                       │
│   id: "uuid",                                 │
│   content: "...",                             │
│   createdAt: "2026-03-12T...",                │
│   recipients: [                               │
│     { parentId: "uuid", confirmed: false }    │
│   ]                                           │
│ }                                             │
└──────────────────────────────────────────────┘
```

### Flujo de Confirmación de Lectura

```
┌─────────────┐
│    Padre    │
│  (Frontend) │
└──────┬──────┘
       │ 1. POST /api/notifications/:id/confirm
       │    Body: { parentId }
       │    Header: Authorization: Bearer <token>
       ↓
┌──────────────────────────────────────────────┐
│           Middleware Chain                    │
├──────────────────────────────────────────────┤
│ 1. authenticate()                             │
│ 2. authorize([Role.PARENT])                   │
│ 3. validateUUIDParam('notificationId')        │
│ 4. validateNotificationExists()               │
│ 5. validateParentExists('parentId')           │
│ 6. authorizeParentNotification()              │
│    - Verifica que notificación sea para       │
│      hijo del padre                           │
└──────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────┐
│         NotificationService                   │
├──────────────────────────────────────────────┤
│ confirmReading(notificationId, parentId)      │
│   1. Busca ReadConfirmation existente        │
│   2. Si ya confirmada, retorna existente     │
│   3. Si no confirmada:                        │
│      - Actualiza confirmedAt = NOW()          │
│   4. Retorna confirmación                     │
└──────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────┐
│           PostgreSQL Database                 │
├──────────────────────────────────────────────┤
│ UPDATE read_confirmations                     │
│ SET confirmed_at = NOW()                      │
│ WHERE notification_id = ? AND parent_id = ?   │
└──────────────────────────────────────────────┘
       │
       ↓
┌──────────────────────────────────────────────┐
│           Response                            │
├──────────────────────────────────────────────┤
│ Status: 200 OK                                │
│ Body: {                                       │
│   id: "uuid",                                 │
│   notificationId: "uuid",                     │
│   parentId: "uuid",                           │
│   confirmedAt: "2026-03-12T20:30:00.000Z"     │
│ }                                             │
└──────────────────────────────────────────────┘
```

---

## 10. Deployment

### Preparación para Producción

#### 1. Variables de Entorno

**Archivo**: `.env` (no commitear a Git)

```bash
# Database
DB_TYPE=postgres
DB_HOST=production-db-host.com
DB_PORT=5432
DB_USERNAME=prod_user
DB_PASSWORD=strong_password_here
DB_DATABASE=agenda_escolar_prod

# JWT
JWT_SECRET=very_long_random_secret_key_here
JWT_EXPIRES_IN=24h

# Server
PORT=3000
NODE_ENV=production
```

**Seguridad:**
- Usar secretos fuertes y únicos
- Rotar JWT_SECRET periódicamente
- Usar variables de entorno del hosting
- Nunca commitear `.env` a Git

#### 2. Build para Producción

```bash
# Compilar TypeScript a JavaScript
npm run build

# Resultado en carpeta dist/
dist/
├── config/
├── middleware/
├── models/
├── modules/
├── routes/
├── scripts/
└── index.js
```

#### 3. Optimizaciones

**package.json - Scripts de Producción:**
```json
{
  "scripts": {
    "start": "node dist/index.js",
    "build": "tsc",
    "prod": "npm run build && npm start"
  }
}
```

**Optimizaciones Recomendadas:**
- Habilitar compresión gzip
- Configurar cache headers
- Usar CDN para assets estáticos
- Implementar rate limiting
- Configurar logs estructurados
- Monitoreo de errores (Sentry, etc.)

#### 4. Base de Datos en Producción

**Migraciones:**
```bash
# Aplicar migraciones en producción
npm run typeorm migration:run

# NUNCA usar synchronize: true en producción
# Configurar en database.ts:
synchronize: process.env.NODE_ENV !== 'production'
```

**Backups:**
- Configurar backups automáticos diarios
- Probar restauración de backups
- Mantener backups en ubicación separada

#### 5. Seguridad en Producción

**Checklist:**
- [ ] HTTPS habilitado (certificado SSL)
- [ ] CORS configurado con origins específicos
- [ ] Rate limiting implementado
- [ ] Helmet.js para headers de seguridad
- [ ] Logs de auditoría habilitados
- [ ] Secrets en variables de entorno
- [ ] Dependencias actualizadas (npm audit)
- [ ] Firewall configurado
- [ ] Acceso a BD restringido

**Helmet.js (Recomendado):**
```typescript
import helmet from 'helmet';
app.use(helmet());
```

#### 6. Monitoreo

**Logs:**
```typescript
// Usar winston o similar
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

**Métricas a Monitorear:**
- Tiempo de respuesta de endpoints
- Tasa de errores (4xx, 5xx)
- Uso de CPU y memoria
- Conexiones a base de datos
- Requests por segundo
- Uptime del servidor

**Herramientas:**
- PM2: Gestor de procesos Node.js
- New Relic / DataDog: APM
- Prometheus + Grafana: Métricas
- ELK Stack: Logs centralizados

#### 7. Deployment en Diferentes Plataformas

**Heroku:**
```bash
# Procfile
web: npm start

# Deploy
git push heroku main
```

**AWS EC2:**
```bash
# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clonar repo
git clone <repo-url>
cd agenda-escolar

# Instalar dependencias
npm install

# Build
npm run build

# Usar PM2
npm install -g pm2
pm2 start dist/index.js --name agenda-escolar
pm2 startup
pm2 save
```

**Docker:**
```dockerfile
FROM node:16-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

```bash
# Build imagen
docker build -t agenda-escolar .

# Run container
docker run -p 3000:3000 --env-file .env agenda-escolar
```

**Docker Compose (con PostgreSQL):**
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DB_HOST=db
      - DB_PORT=5432
      - DB_USERNAME=postgres
      - DB_PASSWORD=password
      - DB_DATABASE=agenda_escolar
    depends_on:
      - db

  db:
    image: postgres:12
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=agenda_escolar
    volumes:
      - postgres-data:/var/lib/postgresql/data

volumes:
  postgres-data:
```

---

## Apéndices

### A. Comandos Útiles

```bash
# Desarrollo
npm run dev              # Iniciar servidor en modo desarrollo
npm run build            # Compilar TypeScript
npm test                 # Ejecutar tests
npm run test:coverage    # Tests con cobertura

# Base de Datos
npm run db:init          # Inicializar esquema
npm run db:seed          # Cargar datos de prueba
npm run db:reset         # Limpiar y reiniciar
npm run db:setup         # Init + Seed

# TypeORM
npm run typeorm migration:generate -- -n MigrationName
npm run typeorm migration:run
npm run typeorm migration:revert

# Producción
npm start                # Iniciar servidor (requiere build previo)
npm run prod             # Build + Start
```

### B. Estructura de Respuestas API

**Éxito:**
```json
{
  "id": "uuid",
  "field1": "value1",
  "field2": "value2",
  "createdAt": "2026-03-12T20:00:00.000Z"
}
```

**Error:**
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "timestamp": "2026-03-12T20:00:00.000Z",
    "path": "/api/endpoint"
  }
}
```

### C. Códigos de Estado HTTP

- `200 OK`: Operación exitosa
- `201 Created`: Recurso creado exitosamente
- `400 Bad Request`: Datos inválidos
- `401 Unauthorized`: No autenticado
- `403 Forbidden`: No autorizado
- `404 Not Found`: Recurso no encontrado
- `500 Internal Server Error`: Error del servidor

### D. Convenciones de Código

**Nombres:**
- Archivos: kebab-case (`auth.service.ts`)
- Clases: PascalCase (`AuthService`)
- Funciones/Variables: camelCase (`getUserById`)
- Constantes: UPPER_SNAKE_CASE (`JWT_SECRET`)

**Imports:**
- Ordenar: externos → internos → relativos
- Agrupar por tipo (models, services, utils)

**Comentarios:**
- JSDoc para funciones públicas
- Comentarios inline para lógica compleja
- TODO/FIXME para trabajo pendiente

### E. Recursos Adicionales

**Documentación:**
- TypeORM: https://typeorm.io/
- Express: https://expressjs.com/
- Jest: https://jestjs.io/
- fast-check: https://fast-check.dev/

**Guías del Proyecto:**
- `README.md`: Introducción general
- `PROJECT_SETUP.md`: Configuración inicial
- `DATABASE_SETUP.md`: Configuración de BD
- `FRONTEND_SETUP.md`: Configuración del frontend
- `POSTMAN_GUIDE.md`: Guía de endpoints
- `docs/`: Documentación técnica adicional

---

## Conclusión

Este proyecto implementa una arquitectura en capas robusta con:
- Separación clara de responsabilidades
- Seguridad multinivel (autenticación, autorización, validación)
- Testing exhaustivo (unit, integration, property-based)
- Código mantenible y escalable
- Documentación completa

Para comenzar a desarrollar, consulta `PROJECT_SETUP.md` y `DATABASE_SETUP.md`.

Para probar la API, consulta `POSTMAN_GUIDE.md` y `POSTMAN_QUICKSTART.md`.

Para el frontend, consulta `FRONTEND_SETUP.md`.

---

**Última actualización**: Marzo 2026
**Versión**: 1.0.0
