# Documento de Diseño Técnico

## Visión General

La Agenda Escolar es una aplicación web que facilita la comunicación bidireccional entre maestros de secundaria y padres de familia. El sistema implementa un modelo de notificaciones push donde los maestros crean y envían mensajes importantes, y los padres reciben, visualizan y confirman la lectura de estas notificaciones.

El diseño se centra en tres pilares fundamentales:

1. **Autenticación y Autorización Basada en Roles**: Sistema de control de acceso que distingue entre maestros y padres, garantizando que cada usuario solo acceda a las funcionalidades y datos correspondientes a su rol.

2. **Sistema de Notificaciones Bidireccional**: Flujo de comunicación donde los maestros envían notificaciones contextualizadas (con información de materia, estudiante, curso) y los padres confirman su lectura, creando un ciclo de retroalimentación.

3. **Gestión de Información Académica**: Modelo de datos relacional que conecta maestros, materias, estudiantes, cursos y padres, permitiendo notificaciones precisas y contextualizadas.

La arquitectura sigue un patrón cliente-servidor con una API RESTful que expone endpoints para autenticación, gestión de notificaciones, consulta de calendarios y administración de información académica.

## Arquitectura

### Arquitectura General

El sistema utiliza una arquitectura de tres capas:

```
┌─────────────────────────────────────────┐
│         Capa de Presentación            │
│    (Cliente Web - React/Vue/Angular)    │
└─────────────────┬───────────────────────┘
                  │ HTTP/HTTPS
                  │ REST API
┌─────────────────▼───────────────────────┐
│          Capa de Aplicación             │
│     (Servidor Backend - Node.js/        │
│      Python/Java/C#)                    │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Módulo de Autenticación           │ │
│  └────────────────────────────────────┘ │
│  ┌────────────────────────────────────┐ │
│  │  Módulo de Notificaciones          │ │
│  └────────────────────────────────────┘ │
│  ┌────────────────────────────────────┐ │
│  │  Módulo de Calendario              │ │
│  └────────────────────────────────────┘ │
│  ┌────────────────────────────────────┐ │
│  │  Módulo de Gestión Académica       │ │
│  └────────────────────────────────────┘ │
└─────────────────┬───────────────────────┘
                  │ SQL/ORM
┌─────────────────▼───────────────────────┐
│          Capa de Datos                  │
│    (Base de Datos Relacional -          │
│     PostgreSQL/MySQL/SQL Server)        │
└─────────────────────────────────────────┘
```

### Decisiones Arquitectónicas

**1. API RESTful sobre GraphQL**
- Justificación: Las operaciones son principalmente CRUD con relaciones predecibles. REST proporciona simplicidad y es suficiente para los casos de uso.
- Las notificaciones siguen un patrón de recursos anidados: `/teachers/{id}/notifications`, `/parents/{id}/notifications`

**2. Base de Datos Relacional**
- Justificación: El modelo de datos tiene relaciones claras y bien definidas (maestros-materias, estudiantes-padres, notificaciones-confirmaciones).
- La integridad referencial es crítica para mantener la consistencia de las notificaciones.
- Las consultas de historial requieren joins eficientes que las bases relacionales manejan bien.

**3. Autenticación Basada en Tokens (JWT)**
- Justificación: Permite escalabilidad horizontal sin estado de sesión en el servidor.
- Los tokens incluyen el rol del usuario (maestro/padre) para autorización rápida.
- Tiempo de expiración configurable para balance entre seguridad y experiencia de usuario.

**4. Separación de Módulos por Dominio**
- Cada módulo encapsula su lógica de negocio y acceso a datos.
- Facilita el mantenimiento y permite desarrollo paralelo de funcionalidades.

## Componentes e Interfaces

### Módulo de Autenticación

**Responsabilidades:**
- Validar credenciales de usuarios
- Generar y validar tokens de sesión
- Gestionar roles y permisos
- Manejar cierre de sesión

**Interfaces Públicas:**

```typescript
interface AuthService {
  // Autentica un usuario y retorna un token
  login(credentials: Credentials): Promise<AuthToken>
  
  // Valida un token y retorna información del usuario
  validateToken(token: string): Promise<UserInfo>
  
  // Revoca un token de sesión
  logout(token: string): Promise<void>
  
  // Verifica si un usuario tiene un rol específico
  hasRole(userId: string, role: Role): Promise<boolean>
}

interface Credentials {
  username: string
  password: string
}

interface AuthToken {
  token: string
  expiresAt: Date
  userId: string
  role: Role
}

interface UserInfo {
  userId: string
  username: string
  role: Role
  fullName: string
}

enum Role {
  TEACHER = "TEACHER",
  PARENT = "PARENT"
}
```

**Endpoints REST:**
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/logout` - Cerrar sesión
- `GET /api/auth/validate` - Validar token actual

### Módulo de Notificaciones

**Responsabilidades:**
- Crear notificaciones desde maestros
- Entregar notificaciones a padres destinatarios
- Registrar confirmaciones de lectura
- Consultar historial de notificaciones

**Interfaces Públicas:**

```typescript
interface NotificationService {
  // Crea y envía una notificación
  createNotification(notification: NotificationCreate): Promise<Notification>
  
  // Obtiene notificaciones para un padre
  getNotificationsForParent(parentId: string, filters?: NotificationFilters): Promise<Notification[]>
  
  // Obtiene notificaciones enviadas por un maestro
  getNotificationsByTeacher(teacherId: string, filters?: NotificationFilters): Promise<Notification[]>
  
  // Confirma la lectura de una notificación
  confirmReading(notificationId: string, parentId: string): Promise<ReadConfirmation>
  
  // Obtiene el estado de confirmaciones de una notificación
  getConfirmationStatus(notificationId: string): Promise<ConfirmationStatus>
}

interface NotificationCreate {
  teacherId: string
  subjectId: string
  studentId: string
  courseId: string
  content: string
  parentIds: string[]
}

interface Notification {
  id: string
  teacherId: string
  teacherName: string
  subjectId: string
  subjectName: string
  studentId: string
  studentName: string
  courseId: string
  courseName: string
  content: string
  sentAt: Date
  isRead: boolean
  confirmedAt?: Date
}

interface ReadConfirmation {
  notificationId: string
  parentId: string
  confirmedAt: Date
}

interface ConfirmationStatus {
  notificationId: string
  totalRecipients: number
  confirmedCount: number
  confirmations: ReadConfirmation[]
}

interface NotificationFilters {
  studentId?: string
  subjectId?: string
  startDate?: Date
  endDate?: Date
  onlyUnread?: boolean
}
```

**Endpoints REST:**
- `POST /api/teachers/{teacherId}/notifications` - Crear notificación
- `GET /api/teachers/{teacherId}/notifications` - Historial de maestro
- `GET /api/parents/{parentId}/notifications` - Notificaciones de padre
- `POST /api/notifications/{notificationId}/confirm` - Confirmar lectura
- `GET /api/notifications/{notificationId}/status` - Estado de confirmaciones

### Módulo de Calendario

**Responsabilidades:**
- Gestionar días escolares
- Proporcionar vistas de calendario mensual
- Asociar eventos con días específicos

**Interfaces Públicas:**

```typescript
interface CalendarService {
  // Obtiene el calendario de un mes específico
  getMonthCalendar(year: number, month: number): Promise<MonthCalendar>
  
  // Obtiene los eventos de un día escolar
  getSchoolDayEvents(date: Date): Promise<SchoolDayEvent[]>
  
  // Marca un día como día escolar
  markAsSchoolDay(date: Date): Promise<SchoolDay>
  
  // Verifica si una fecha es día escolar
  isSchoolDay(date: Date): Promise<boolean>
}

interface MonthCalendar {
  year: number
  month: number
  days: CalendarDay[]
}

interface CalendarDay {
  date: Date
  isSchoolDay: boolean
  hasEvents: boolean
}

interface SchoolDay {
  date: Date
  events: SchoolDayEvent[]
}

interface SchoolDayEvent {
  id: string
  title: string
  description: string
  date: Date
}
```

**Endpoints REST:**
- `GET /api/calendar/{year}/{month}` - Calendario mensual
- `GET /api/calendar/days/{date}` - Eventos de un día
- `POST /api/calendar/school-days` - Marcar día escolar

### Módulo de Gestión Académica

**Responsabilidades:**
- Gestionar información de maestros, estudiantes, padres
- Mantener relaciones entre entidades académicas
- Proporcionar consultas de información contextual

**Interfaces Públicas:**

```typescript
interface AcademicService {
  // Gestión de Estudiantes
  getStudent(studentId: string): Promise<Student>
  getStudentsByTeacher(teacherId: string, subjectId: string, courseId: string): Promise<Student[]>
  
  // Gestión de Padres
  getParent(parentId: string): Promise<Parent>
  getParentsByStudent(studentId: string): Promise<Parent[]>
  
  // Gestión de Materias
  getSubject(subjectId: string): Promise<Subject>
  getSubjectsByTeacher(teacherId: string): Promise<Subject[]>
  
  // Gestión de Cursos
  getCourse(courseId: string): Promise<Course>
  getCoursesByTeacher(teacherId: string): Promise<Course[]>
  
  // Gestión de Maestros
  getTeacher(teacherId: string): Promise<Teacher>
}

interface Student {
  id: string
  fullName: string
  courseId: string
  courseName: string
  parents: Parent[]
}

interface Parent {
  id: string
  fullName: string
  relationshipType: RelationshipType
  email: string
  phone?: string
}

enum RelationshipType {
  FATHER = "FATHER",
  MOTHER = "MOTHER",
  LEGAL_GUARDIAN = "LEGAL_GUARDIAN",
  OTHER = "OTHER"
}

interface Subject {
  id: string
  name: string
  teacherId: string
  teacherName: string
  courses: Course[]
}

interface Course {
  id: string
  name: string
  grade: string
  section: string
}

interface Teacher {
  id: string
  fullName: string
  email: string
  subjects: Subject[]
}
```

**Endpoints REST:**
- `GET /api/students/{studentId}` - Información de estudiante
- `GET /api/students/{studentId}/parents` - Padres de un estudiante
- `GET /api/teachers/{teacherId}/subjects` - Materias de un maestro
- `GET /api/teachers/{teacherId}/students` - Estudiantes de un maestro
- `GET /api/subjects/{subjectId}` - Información de materia
- `GET /api/courses/{courseId}` - Información de curso

## Modelos de Datos

### Diagrama de Entidad-Relación

```
┌─────────────┐         ┌─────────────┐
│   Teacher   │────────<│   Subject   │
│             │ 1     * │             │
│ - id        │         │ - id        │
│ - fullName  │         │ - name      │
│ - email     │         │ - teacherId │
│ - username  │         └──────┬──────┘
│ - password  │                │
└─────────────┘                │ *
                               │
                               │ *
                        ┌──────▼──────┐
                        │   Course    │
                        │             │
                        │ - id        │
                        │ - name      │
                        │ - grade     │
                        │ - section   │
                        └──────┬──────┘
                               │ 1
                               │
                               │ *
┌─────────────┐         ┌──────▼──────┐         ┌─────────────┐
│   Parent    │────────<│   Student   │>────────│StudentParent│
│             │ *     * │             │ *     * │             │
│ - id        │         │ - id        │         │ - studentId │
│ - fullName  │         │ - fullName  │         │ - parentId  │
│ - email     │         │ - courseId  │         │ - relation  │
│ - username  │         └──────┬──────┘         └─────────────┘
│ - password  │                │ 1
└──────┬──────┘                │
       │                       │ *
       │ *                     │
       │                ┌──────▼──────────┐
       │                │  Notification   │
       │                │                 │
       │                │ - id            │
       │                │ - teacherId     │
       │                │ - subjectId     │
       │                │ - studentId     │
       │                │ - courseId      │
       │                │ - content       │
       │                │ - sentAt        │
       │                └──────┬──────────┘
       │                       │ 1
       │                       │
       │                       │ *
       │                ┌──────▼──────────┐
       └───────────────>│ReadConfirmation │
                 *    * │                 │
                        │ - id            │
                        │ - notificationId│
                        │ - parentId      │
                        │ - confirmedAt   │
                        └─────────────────┘

┌─────────────┐
│  SchoolDay  │
│             │
│ - id        │
│ - date      │
│ - events    │
└─────────────┘
```

### Esquemas de Base de Datos

**Tabla: teachers**
```sql
CREATE TABLE teachers (
  id VARCHAR(36) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

**Tabla: parents**
```sql
CREATE TABLE parents (
  id VARCHAR(36) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

**Tabla: courses**
```sql
CREATE TABLE courses (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  grade VARCHAR(50) NOT NULL,
  section VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_course (grade, section)
);
```

**Tabla: students**
```sql
CREATE TABLE students (
  id VARCHAR(36) PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  course_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT
);
```

**Tabla: student_parents (relación muchos a muchos)**
```sql
CREATE TABLE student_parents (
  student_id VARCHAR(36) NOT NULL,
  parent_id VARCHAR(36) NOT NULL,
  relationship_type ENUM('FATHER', 'MOTHER', 'LEGAL_GUARDIAN', 'OTHER') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, parent_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_id) REFERENCES parents(id) ON DELETE CASCADE
);
```

**Tabla: subjects**
```sql
CREATE TABLE subjects (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  teacher_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT
);
```

**Tabla: subject_courses (relación muchos a muchos)**
```sql
CREATE TABLE subject_courses (
  subject_id VARCHAR(36) NOT NULL,
  course_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (subject_id, course_id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);
```

**Tabla: notifications**
```sql
CREATE TABLE notifications (
  id VARCHAR(36) PRIMARY KEY,
  teacher_id VARCHAR(36) NOT NULL,
  subject_id VARCHAR(36) NOT NULL,
  student_id VARCHAR(36) NOT NULL,
  course_id VARCHAR(36) NOT NULL,
  content TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE RESTRICT,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT,
  INDEX idx_teacher (teacher_id, sent_at),
  INDEX idx_student (student_id, sent_at)
);
```

**Tabla: read_confirmations**
```sql
CREATE TABLE read_confirmations (
  id VARCHAR(36) PRIMARY KEY,
  notification_id VARCHAR(36) NOT NULL,
  parent_id VARCHAR(36) NOT NULL,
  confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_id) REFERENCES parents(id) ON DELETE CASCADE,
  UNIQUE KEY unique_confirmation (notification_id, parent_id),
  INDEX idx_parent (parent_id, confirmed_at)
);
```

**Tabla: school_days**
```sql
CREATE TABLE school_days (
  id VARCHAR(36) PRIMARY KEY,
  date DATE UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_date (date)
);
```

**Tabla: school_day_events**
```sql
CREATE TABLE school_day_events (
  id VARCHAR(36) PRIMARY KEY,
  school_day_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (school_day_id) REFERENCES school_days(id) ON DELETE CASCADE
);
```

### Índices y Optimizaciones

**Índices Críticos:**
1. `notifications(teacher_id, sent_at)` - Para historial de maestros ordenado por fecha
2. `notifications(student_id, sent_at)` - Para filtrar notificaciones por estudiante
3. `read_confirmations(parent_id, confirmed_at)` - Para historial de padres
4. `read_confirmations(notification_id, parent_id)` - Para verificar confirmaciones únicas
5. `school_days(date)` - Para búsquedas rápidas de días escolares

**Consideraciones de Rendimiento:**
- Las consultas de historial con filtros múltiples pueden requerir índices compuestos adicionales
- La tabla `read_confirmations` crecerá proporcionalmente a las notificaciones; considerar particionamiento por fecha si el volumen es alto
- Las consultas de calendario pueden beneficiarse de caché en memoria para meses frecuentemente consultados


## Propiedades de Corrección

*Una propiedad es una característica o comportamiento que debe ser verdadero en todas las ejecuciones válidas de un sistema - esencialmente, una declaración formal sobre lo que el sistema debe hacer. Las propiedades sirven como puente entre las especificaciones legibles por humanos y las garantías de corrección verificables por máquinas.*

### Reflexión sobre Propiedades

Después del análisis de prework, se identificaron las siguientes redundancias:

**Propiedades Redundantes Eliminadas:**
- 3.1 es redundante con 2.5 (ambas verifican que las notificaciones llegan a los padres destinatarios)
- 5.3 es redundante con 5.1 (el comportamiento de actualización es implícito en la consulta por mes)
- 6.6 es redundante con 2.3 (ambas verifican la asociación automática de datos contextuales)
- 9.1 es redundante con 6.4 (ambas verifican asociaciones múltiples estudiante-padre)
- 9.2 es redundante con 2.5 (ambas verifican entrega a todos los padres)
- 9.3 está cubierto por 6.2 (el tipo de relación es parte del almacenamiento de información de padres)
- 10.3 es redundante con 2.3 (ambas verifican la selección de materia y curso)

**Propiedades Consolidadas:**
- 3.3, 7.2 y 8.2 se consolidan en una propiedad sobre completitud de información en notificaciones
- 7.3 y 8.3 se consolidan en una propiedad sobre filtrado por estudiante
- 6.1, 6.2 y 6.3 se consolidan en una propiedad de round-trip para entidades académicas

### Property 1: Autenticación con credenciales válidas retorna token con rol correcto

*Para cualquier* usuario con credenciales válidas, la autenticación debe retornar un token que contenga el rol correcto (TEACHER o PARENT) asociado a ese usuario.

**Valida: Requisitos 1.1**

### Property 2: Credenciales inválidas son rechazadas

*Para cualquier* conjunto de credenciales que no correspondan a un usuario existente o con contraseña incorrecta, el sistema debe rechazar la autenticación y retornar un error.

**Valida: Requisitos 1.2**

### Property 3: Logout revoca el acceso

*Para cualquier* sesión activa, después de ejecutar logout, cualquier intento de acceso con el token revocado debe fallar con error de autenticación.

**Valida: Requisitos 1.4**

### Property 4: Notificaciones preservan el contenido especificado

*Para cualquier* notificación creada con un contenido específico, al recuperar esa notificación el contenido debe ser idéntico al especificado en la creación.

**Valida: Requisitos 2.1**

### Property 5: Notificaciones se entregan a todos los padres destinatarios

*Para cualquier* notificación enviada a un conjunto de padres destinatarios, todos y cada uno de esos padres deben poder recuperar la notificación en su lista de notificaciones recibidas.

**Valida: Requisitos 2.2, 2.5, 3.1**

### Property 6: Notificaciones incluyen datos contextuales completos

*Para cualquier* notificación creada, el sistema debe asociar y almacenar automáticamente los identificadores y nombres de: maestro remitente, materia, estudiante, curso y fecha de envío, y estos datos deben estar presentes al recuperar la notificación.

**Valida: Requisitos 2.3, 2.4, 3.3, 7.2, 8.2**

### Property 7: Notificaciones de padres están ordenadas por fecha

*Para cualquier* padre con múltiples notificaciones recibidas, al consultar su lista de notificaciones, estas deben estar ordenadas por fecha de envío en orden descendente (más recientes primero).

**Valida: Requisitos 3.2**

### Property 8: Notificaciones tienen estado de lectura

*Para cualquier* notificación, el sistema debe mantener un campo que indique si ha sido confirmada como leída (isRead o confirmedAt), permitiendo distinguir entre notificaciones leídas y no leídas.

**Valida: Requisitos 3.4**

### Property 9: Confirmación de lectura registra timestamp

*Para cualquier* confirmación de lectura realizada por un padre, el sistema debe registrar la fecha y hora exacta (confirmedAt) en que se realizó la confirmación.

**Valida: Requisitos 4.2**

### Property 10: Maestros pueden consultar estado de confirmaciones

*Para cualquier* notificación enviada por un maestro, el maestro debe poder consultar qué padres han confirmado la lectura y cuáles no, incluyendo el timestamp de cada confirmación.

**Valida: Requisitos 4.3, 4.4**

### Property 11: Calendario mensual contiene todos los días del mes

*Para cualquier* mes y año válidos, el calendario retornado debe contener exactamente todos los días de ese mes (28-31 días según el mes), cada uno con su indicador de día escolar.

**Valida: Requisitos 5.1**

### Property 12: Días escolares están marcados correctamente

*Para cualquier* día en el calendario, el sistema debe indicar claramente si es un día escolar (isSchoolDay = true) o no (isSchoolDay = false), basándose en la configuración almacenada.

**Valida: Requisitos 5.2**

### Property 13: Días escolares retornan sus eventos

*Para cualquier* día escolar con eventos programados, al consultar ese día específico, el sistema debe retornar todos los eventos asociados con sus títulos y descripciones.

**Valida: Requisitos 5.4**

### Property 14: Round-trip de entidades académicas preserva datos

*Para cualquier* entidad académica (estudiante, padre, materia, curso, maestro), después de crearla y recuperarla, todos los campos especificados en la creación deben estar presentes y ser idénticos en la recuperación.

**Valida: Requisitos 6.1, 6.2, 6.3**

### Property 15: Asociaciones estudiante-padres se mantienen

*Para cualquier* estudiante asociado con uno o más padres, al consultar el estudiante, todos los padres asociados deben aparecer en la lista con sus tipos de relación correctos.

**Valida: Requisitos 6.4, 9.4**

### Property 16: Asociaciones estudiante-materias se mantienen

*Para cualquier* estudiante inscrito en una o más materias, al consultar las materias del estudiante, todas las materias asociadas deben aparecer en la lista.

**Valida: Requisitos 6.5**

### Property 17: Historial de maestro contiene todas sus notificaciones

*Para cualquier* maestro que ha enviado notificaciones, al consultar su historial sin filtros, el sistema debe retornar todas las notificaciones enviadas por ese maestro, sin omitir ninguna.

**Valida: Requisitos 7.1**

### Property 18: Filtrado por estudiante retorna solo notificaciones relevantes

*Para cualquier* historial de notificaciones filtrado por un estudiante específico, todas las notificaciones retornadas deben estar asociadas con ese estudiante, y ninguna notificación de otros estudiantes debe aparecer.

**Valida: Requisitos 7.3, 8.3**

### Property 19: Filtrado por materia retorna solo notificaciones relevantes

*Para cualquier* historial de notificaciones filtrado por una materia específica, todas las notificaciones retornadas deben estar asociadas con esa materia, y ninguna notificación de otras materias debe aparecer.

**Valida: Requisitos 7.4**

### Property 20: Historial de padre contiene todas sus notificaciones

*Para cualquier* padre que ha recibido notificaciones, al consultar su historial sin filtros, el sistema debe retornar todas las notificaciones recibidas por ese padre, sin omitir ninguna.

**Valida: Requisitos 8.1**

### Property 21: Filtrado por rango de fechas retorna solo notificaciones en el rango

*Para cualquier* historial de notificaciones filtrado por un rango de fechas (startDate, endDate), todas las notificaciones retornadas deben tener fecha de envío dentro del rango especificado (inclusive), y ninguna notificación fuera del rango debe aparecer.

**Valida: Requisitos 8.4**

### Property 22: Maestros pueden tener múltiples materias

*Para cualquier* maestro asociado con múltiples materias, al consultar las materias del maestro, todas las materias asociadas deben aparecer en la lista retornada.

**Valida: Requisitos 10.1**

### Property 23: Materias pueden tener múltiples cursos

*Para cualquier* materia asociada con múltiples cursos, al consultar los cursos de la materia, todos los cursos asociados deben aparecer en la lista retornada.

**Valida: Requisitos 10.2**

### Property 24: Filtrado de estudiantes por materia y curso

*Para cualquier* consulta de estudiantes filtrada por materia y curso específicos, todos los estudiantes retornados deben estar inscritos en esa materia y pertenecer a ese curso, y ningún estudiante de otras materias o cursos debe aparecer.

**Valida: Requisitos 10.4**

## Manejo de Errores

### Estrategia General

El sistema implementa un manejo de errores consistente en todas las capas:

1. **Validación de Entrada**: Todos los endpoints validan los datos de entrada antes de procesarlos
2. **Códigos de Estado HTTP Estándar**: Uso consistente de códigos HTTP para diferentes tipos de errores
3. **Mensajes de Error Descriptivos**: Respuestas de error incluyen mensajes claros y accionables
4. **Logging Centralizado**: Todos los errores se registran con contexto suficiente para debugging

### Categorías de Errores

**Errores de Autenticación (401 Unauthorized)**
- Credenciales inválidas
- Token expirado o inválido
- Token revocado después de logout

**Errores de Autorización (403 Forbidden)**
- Usuario intenta acceder a recursos de otro usuario
- Padre intenta acceder a funcionalidades de maestro y viceversa
- Maestro intenta enviar notificaciones sobre estudiantes que no le corresponden

**Errores de Validación (400 Bad Request)**
- Campos requeridos faltantes
- Formatos de datos inválidos (fechas, emails, etc.)
- Valores fuera de rango permitido
- Referencias a entidades inexistentes (IDs inválidos)

**Errores de Recurso No Encontrado (404 Not Found)**
- Entidad solicitada no existe en la base de datos
- Endpoint no existe

**Errores de Conflicto (409 Conflict)**
- Intento de crear usuario con username o email duplicado
- Intento de confirmar lectura duplicada (mismo padre, misma notificación)

**Errores de Servidor (500 Internal Server Error)**
- Errores de base de datos
- Excepciones no manejadas
- Fallos en servicios externos

### Formato de Respuesta de Error

Todas las respuestas de error siguen un formato consistente:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Mensaje descriptivo del error",
    "details": {
      "field": "nombre_campo",
      "reason": "razón específica"
    },
    "timestamp": "2024-01-15T10:30:00Z",
    "path": "/api/endpoint"
  }
}
```

### Manejo de Errores por Módulo

**Módulo de Autenticación:**
- Validar formato de credenciales antes de consultar base de datos
- Limitar intentos de login para prevenir ataques de fuerza bruta
- No revelar si el error es por usuario inexistente o contraseña incorrecta (seguridad)
- Manejar tokens malformados sin exponer detalles internos

**Módulo de Notificaciones:**
- Validar que el maestro tiene permiso para enviar notificaciones sobre el estudiante
- Validar que todos los padres destinatarios existen
- Validar que las referencias (materia, estudiante, curso) son válidas y consistentes
- Manejar fallos parciales en entrega a múltiples padres (transacciones)
- Prevenir confirmaciones duplicadas de lectura

**Módulo de Calendario:**
- Validar rangos de fechas (mes 1-12, año razonable)
- Manejar fechas inválidas (ej: 31 de febrero)
- Retornar calendario vacío para meses sin días escolares configurados

**Módulo de Gestión Académica:**
- Validar integridad referencial antes de eliminar entidades
- Prevenir eliminación de entidades con dependencias activas
- Validar unicidad de combinaciones (ej: curso con mismo grado y sección)
- Manejar asociaciones muchos-a-muchos correctamente

### Recuperación y Rollback

**Transacciones de Base de Datos:**
- Todas las operaciones que modifican múltiples tablas usan transacciones
- Rollback automático en caso de error durante operaciones complejas
- Ejemplo: Crear notificación + crear múltiples read_confirmations debe ser atómico

**Idempotencia:**
- Operaciones GET son naturalmente idempotentes
- Confirmación de lectura es idempotente (confirmar dos veces = confirmar una vez)
- Logout es idempotente (logout de token ya revocado no causa error)

## Estrategia de Pruebas

### Enfoque Dual: Pruebas Unitarias y Pruebas Basadas en Propiedades

El sistema requiere dos tipos complementarios de pruebas:

**Pruebas Unitarias:**
- Verifican ejemplos específicos y casos borde
- Validan puntos de integración entre componentes
- Prueban condiciones de error específicas
- Útiles para casos concretos y debugging

**Pruebas Basadas en Propiedades (Property-Based Testing):**
- Verifican propiedades universales a través de múltiples entradas generadas aleatoriamente
- Proporcionan cobertura exhaustiva de espacios de entrada
- Descubren casos borde inesperados
- Cada propiedad del diseño debe tener una prueba basada en propiedades correspondiente

### Configuración de Pruebas Basadas en Propiedades

**Biblioteca Recomendada:**
- Para JavaScript/TypeScript: `fast-check`
- Para Python: `hypothesis`
- Para Java: `jqwik`
- Para C#: `FsCheck`

**Configuración Mínima:**
- Cada prueba de propiedad debe ejecutar mínimo 100 iteraciones
- Usar seeds aleatorias pero reproducibles para debugging
- Configurar timeouts apropiados para pruebas con base de datos

**Formato de Etiquetado:**
Cada prueba de propiedad debe incluir un comentario que referencie la propiedad del diseño:

```javascript
// Feature: agenda-escolar-padres-maestros, Property 1: Autenticación con credenciales válidas retorna token con rol correcto
test('valid credentials return token with correct role', async () => {
  await fc.assert(
    fc.asyncProperty(
      arbitraryUser(),
      async (user) => {
        const token = await authService.login(user.credentials);
        expect(token.role).toBe(user.expectedRole);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Estrategia de Pruebas por Módulo

**Módulo de Autenticación:**

Pruebas Unitarias:
- Login exitoso con credenciales de maestro específico
- Login fallido con contraseña incorrecta
- Login fallido con usuario inexistente
- Logout exitoso
- Validación de token expirado

Pruebas de Propiedades:
- Property 1: Credenciales válidas siempre retornan token con rol correcto
- Property 2: Credenciales inválidas siempre son rechazadas
- Property 3: Logout siempre revoca el acceso

**Módulo de Notificaciones:**

Pruebas Unitarias:
- Crear notificación con un padre destinatario
- Crear notificación con múltiples padres
- Confirmar lectura de notificación
- Intentar confirmar lectura duplicada (debe ser idempotente)
- Consultar notificaciones sin filtros
- Consultar notificaciones con filtro por estudiante

Pruebas de Propiedades:
- Property 4: Contenido de notificaciones se preserva
- Property 5: Notificaciones llegan a todos los destinatarios
- Property 6: Notificaciones incluyen todos los datos contextuales
- Property 7: Notificaciones están ordenadas por fecha
- Property 8: Notificaciones tienen estado de lectura
- Property 9: Confirmaciones registran timestamp
- Property 10: Maestros pueden consultar confirmaciones
- Property 17: Historial de maestro es completo
- Property 18: Filtrado por estudiante es correcto
- Property 19: Filtrado por materia es correcto
- Property 20: Historial de padre es completo
- Property 21: Filtrado por fecha es correcto

**Módulo de Calendario:**

Pruebas Unitarias:
- Obtener calendario de enero (31 días)
- Obtener calendario de febrero año bisiesto (29 días)
- Obtener calendario de febrero año no bisiesto (28 días)
- Marcar día como día escolar
- Obtener eventos de día escolar específico
- Obtener eventos de día sin eventos (lista vacía)

Pruebas de Propiedades:
- Property 11: Calendario contiene todos los días del mes
- Property 12: Días escolares están marcados correctamente
- Property 13: Días escolares retornan sus eventos

**Módulo de Gestión Académica:**

Pruebas Unitarias:
- Crear estudiante con un padre
- Crear estudiante con múltiples padres
- Asociar estudiante con materias
- Crear maestro con múltiples materias
- Asociar materia con múltiples cursos
- Consultar estudiantes por materia y curso

Pruebas de Propiedades:
- Property 14: Round-trip de entidades preserva datos
- Property 15: Asociaciones estudiante-padres se mantienen
- Property 16: Asociaciones estudiante-materias se mantienen
- Property 22: Maestros pueden tener múltiples materias
- Property 23: Materias pueden tener múltiples cursos
- Property 24: Filtrado de estudiantes es correcto

### Generadores de Datos para Property-Based Testing

Para implementar las pruebas basadas en propiedades, se necesitan generadores de datos aleatorios:

**Generadores Básicos:**
```typescript
// Generador de usuarios con credenciales válidas
const arbitraryValidUser = () => fc.record({
  username: fc.string({ minLength: 3, maxLength: 50 }),
  password: fc.string({ minLength: 8, maxLength: 100 }),
  role: fc.constantFrom(Role.TEACHER, Role.PARENT),
  fullName: fc.string({ minLength: 5, maxLength: 100 })
});

// Generador de contenido de notificación
const arbitraryNotificationContent = () => fc.string({ 
  minLength: 10, 
  maxLength: 1000 
});

// Generador de fechas válidas
const arbitraryDate = () => fc.date({ 
  min: new Date('2020-01-01'), 
  max: new Date('2030-12-31') 
});

// Generador de listas de padres (1 a 5 padres)
const arbitraryParentList = () => fc.array(
  arbitraryValidUser().filter(u => u.role === Role.PARENT),
  { minLength: 1, maxLength: 5 }
);

// Generador de mes y año
const arbitraryMonthYear = () => fc.record({
  year: fc.integer({ min: 2020, max: 2030 }),
  month: fc.integer({ min: 1, max: 12 })
});
```

### Cobertura de Código

**Objetivos de Cobertura:**
- Cobertura de líneas: mínimo 80%
- Cobertura de ramas: mínimo 75%
- Cobertura de funciones: mínimo 90%

**Áreas Críticas (requieren 100% de cobertura):**
- Módulo de autenticación
- Lógica de entrega de notificaciones a múltiples padres
- Validación de permisos y autorización
- Manejo de transacciones en base de datos

### Pruebas de Integración

**Escenarios de Integración:**
1. Flujo completo: Maestro crea notificación → Padre recibe → Padre confirma → Maestro ve confirmación
2. Flujo de múltiples padres: Notificación a estudiante con 3 padres → Todos reciben → Confirmaciones parciales
3. Flujo de historial: Crear 10 notificaciones → Filtrar por estudiante → Filtrar por fecha → Verificar resultados
4. Flujo de calendario: Marcar días escolares → Agregar eventos → Consultar mes → Consultar día específico

### Pruebas de Rendimiento

**Escenarios de Carga:**
- 100 maestros enviando notificaciones simultáneamente
- 1000 padres consultando notificaciones simultáneamente
- Historial con 10,000 notificaciones por maestro
- Calendario con 365 días escolares y 1000 eventos

**Métricas Objetivo:**
- Tiempo de respuesta p95 < 500ms para consultas
- Tiempo de respuesta p95 < 1000ms para creación de notificaciones
- Throughput mínimo: 100 requests/segundo

### Pruebas de Seguridad

**Validaciones de Seguridad:**
- Inyección SQL en todos los campos de entrada
- XSS en campos de texto libre (contenido de notificaciones)
- Intentos de acceso a recursos de otros usuarios
- Intentos de escalación de privilegios (padre intentando actuar como maestro)
- Validación de tokens JWT manipulados
- Rate limiting en endpoints de autenticación

### Ambiente de Pruebas

**Base de Datos de Pruebas:**
- Usar base de datos en memoria (SQLite) para pruebas unitarias rápidas
- Usar contenedor Docker con PostgreSQL/MySQL para pruebas de integración
- Limpiar y resetear base de datos entre pruebas
- Usar fixtures para datos de prueba consistentes

**Aislamiento de Pruebas:**
- Cada prueba debe ser independiente
- No compartir estado entre pruebas
- Usar transacciones con rollback para pruebas de base de datos
- Mockear servicios externos si existen

