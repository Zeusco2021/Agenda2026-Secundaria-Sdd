# Plan de Implementación: Agenda Escolar Padres-Maestros

## Visión General

Este plan implementa una aplicación web de agenda escolar que facilita la comunicación bidireccional entre maestros de secundaria y padres de familia. La arquitectura utiliza TypeScript con una API RESTful, base de datos relacional, y autenticación basada en JWT. El sistema incluye 24 propiedades de corrección que serán validadas mediante pruebas basadas en propiedades (property-based testing).

## Tareas

- [x] 1. Configurar estructura del proyecto y dependencias
  - Crear estructura de directorios (src/modules, src/models, src/routes, src/middleware, tests)
  - Configurar TypeScript con tsconfig.json
  - Instalar dependencias: express, jsonwebtoken, bcrypt, base de datos ORM (TypeORM/Prisma/Sequelize)
  - Instalar dependencias de testing: jest, fast-check para property-based testing
  - Configurar scripts de build y test en package.json
  - _Requisitos: Base técnica para todos los módulos_

- [x] 2. Implementar esquema de base de datos
  - [x] 2.1 Crear modelos de datos y migraciones
    - Definir modelos TypeScript para las 11 tablas: teachers, parents, students, courses, subjects, student_parents, subject_courses, notifications, read_confirmations, school_days, school_day_events
    - Crear migraciones de base de datos con esquemas SQL especificados en el diseño
    - Configurar relaciones entre entidades (foreign keys, índices)
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 2.2 Escribir prueba de propiedad para modelos de datos
    - **Property 14: Round-trip de entidades académicas preserva datos**
    - **Valida: Requisitos 6.1, 6.2, 6.3**

- [x] 3. Implementar módulo de autenticación
  - [x] 3.1 Crear servicio de autenticación (AuthService)
    - Implementar interfaz AuthService con métodos: login, validateToken, logout, hasRole
    - Implementar hash de contraseñas con bcrypt
    - Implementar generación y validación de tokens JWT con rol de usuario
    - Implementar revocación de tokens (lista negra o base de datos)
    - _Requisitos: 1.1, 1.3, 1.4_
  
  - [x] 3.2 Escribir prueba de propiedad para autenticación válida
    - **Property 1: Autenticación con credenciales válidas retorna token con rol correcto**
    - **Valida: Requisitos 1.1**
  
  - [x] 3.3 Escribir prueba de propiedad para credenciales inválidas
    - **Property 2: Credenciales inválidas son rechazadas**
    - **Valida: Requisitos 1.2**
  
  - [x] 3.4 Escribir prueba de propiedad para logout
    - **Property 3: Logout revoca el acceso**
    - **Valida: Requisitos 1.4**
  
  - [x] 3.5 Crear middleware de autenticación y autorización
    - Implementar middleware para validar tokens JWT en requests
    - Implementar middleware para verificar roles (TEACHER/PARENT)
    - Manejar errores 401 (no autenticado) y 403 (no autorizado)
    - _Requisitos: 1.1, 1.3_
  
  - [x] 3.6 Crear endpoints REST de autenticación
    - POST /api/auth/login - Iniciar sesión
    - POST /api/auth/logout - Cerrar sesión
    - GET /api/auth/validate - Validar token actual
    - _Requisitos: 1.1, 1.4_

- [x] 4. Checkpoint - Verificar autenticación
  - Asegurarse de que todas las pruebas pasen, preguntar al usuario si surgen dudas.

- [x] 5. Implementar módulo de gestión académica
  - [x] 5.1 Crear servicio de gestión académica (AcademicService)
    - Implementar métodos CRUD para estudiantes, padres, maestros, materias, cursos
    - Implementar getStudent, getParent, getTeacher, getSubject, getCourse
    - Implementar getStudentsByTeacher, getParentsByStudent, getSubjectsByTeacher, getCoursesByTeacher
    - Implementar asociaciones estudiante-padres con tipo de relación
    - Implementar asociaciones materia-cursos
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 10.1, 10.2_
  
  - [x] 5.2 Escribir prueba de propiedad para asociaciones estudiante-padres
    - **Property 15: Asociaciones estudiante-padres se mantienen**
    - **Valida: Requisitos 6.4, 9.4**
  
  - [x] 5.3 Escribir prueba de propiedad para asociaciones estudiante-materias
    - **Property 16: Asociaciones estudiante-materias se mantienen**
    - **Valida: Requisitos 6.5**
  
  - [x] 5.4 Escribir prueba de propiedad para múltiples materias por maestro
    - **Property 22: Maestros pueden tener múltiples materias**
    - **Valida: Requisitos 10.1**
  
  - [x] 5.5 Escribir prueba de propiedad para múltiples cursos por materia
    - **Property 23: Materias pueden tener múltiples cursos**
    - **Valida: Requisitos 10.2**
  
  - [x] 5.6 Escribir prueba de propiedad para filtrado de estudiantes
    - **Property 24: Filtrado de estudiantes por materia y curso**
    - **Valida: Requisitos 10.4**
  
  - [x] 5.7 Crear endpoints REST de gestión académica
    - GET /api/students/:studentId - Información de estudiante
    - GET /api/students/:studentId/parents - Padres de un estudiante
    - GET /api/teachers/:teacherId/subjects - Materias de un maestro
    - GET /api/teachers/:teacherId/students - Estudiantes de un maestro (con filtros)
    - GET /api/subjects/:subjectId - Información de materia
    - GET /api/courses/:courseId - Información de curso
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 10.4_

- [x] 6. Implementar módulo de notificaciones
  - [x] 6.1 Crear servicio de notificaciones (NotificationService)
    - Implementar createNotification con validación de permisos del maestro
    - Implementar lógica para enviar notificación a múltiples padres (transaccional)
    - Implementar getNotificationsForParent con filtros (studentId, subjectId, dateRange, onlyUnread)
    - Implementar getNotificationsByTeacher con filtros
    - Implementar confirmReading con idempotencia
    - Implementar getConfirmationStatus
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4_
  
  - [x] 6.2 Escribir prueba de propiedad para preservación de contenido
    - **Property 4: Notificaciones preservan el contenido especificado**
    - **Valida: Requisitos 2.1**
  
  - [x] 6.3 Escribir prueba de propiedad para entrega a destinatarios
    - **Property 5: Notificaciones se entregan a todos los padres destinatarios**
    - **Valida: Requisitos 2.2, 2.5, 3.1**
  
  - [x] 6.4 Escribir prueba de propiedad para datos contextuales
    - **Property 6: Notificaciones incluyen datos contextuales completos**
    - **Valida: Requisitos 2.3, 2.4, 3.3, 7.2, 8.2**
  
  - [x] 6.5 Escribir prueba de propiedad para ordenamiento por fecha
    - **Property 7: Notificaciones de padres están ordenadas por fecha**
    - **Valida: Requisitos 3.2**
  
  - [x] 6.6 Escribir prueba de propiedad para estado de lectura
    - **Property 8: Notificaciones tienen estado de lectura**
    - **Valida: Requisitos 3.4**
  
  - [x] 6.7 Escribir prueba de propiedad para timestamp de confirmación
    - **Property 9: Confirmación de lectura registra timestamp**
    - **Valida: Requisitos 4.2**
  
  - [x] 6.8 Escribir prueba de propiedad para consulta de confirmaciones
    - **Property 10: Maestros pueden consultar estado de confirmaciones**
    - **Valida: Requisitos 4.3, 4.4**
  
  - [x] 6.9 Crear endpoints REST de notificaciones
    - POST /api/teachers/:teacherId/notifications - Crear notificación
    - GET /api/teachers/:teacherId/notifications - Historial de maestro con filtros
    - GET /api/parents/:parentId/notifications - Notificaciones de padre con filtros
    - POST /api/notifications/:notificationId/confirm - Confirmar lectura
    - GET /api/notifications/:notificationId/status - Estado de confirmaciones
    - _Requisitos: 2.1, 2.2, 3.1, 4.1, 4.3, 7.1, 8.1_

- [x] 7. Implementar funcionalidad de historial con filtros
  - [x] 7.1 Implementar filtros de historial para maestros
    - Implementar filtrado por estudiante en historial de maestro
    - Implementar filtrado por materia en historial de maestro
    - Implementar ordenamiento por fecha descendente
    - _Requisitos: 7.1, 7.2, 7.3, 7.4_
  
  - [x] 7.2 Escribir prueba de propiedad para historial completo de maestro
    - **Property 17: Historial de maestro contiene todas sus notificaciones**
    - **Valida: Requisitos 7.1**
  
  - [x] 7.3 Escribir prueba de propiedad para filtrado por estudiante
    - **Property 18: Filtrado por estudiante retorna solo notificaciones relevantes**
    - **Valida: Requisitos 7.3, 8.3**
  
  - [x] 7.4 Escribir prueba de propiedad para filtrado por materia
    - **Property 19: Filtrado por materia retorna solo notificaciones relevantes**
    - **Valida: Requisitos 7.4**
  
  - [x] 7.5 Implementar filtros de historial para padres
    - Implementar filtrado por estudiante en historial de padre
    - Implementar filtrado por rango de fechas (startDate, endDate)
    - Implementar filtrado por notificaciones no leídas (onlyUnread)
    - _Requisitos: 8.1, 8.2, 8.3, 8.4_
  
  - [x] 7.6 Escribir prueba de propiedad para historial completo de padre
    - **Property 20: Historial de padre contiene todas sus notificaciones**
    - **Valida: Requisitos 8.1**
  
  - [x] 7.7 Escribir prueba de propiedad para filtrado por rango de fechas
    - **Property 21: Filtrado por rango de fechas retorna solo notificaciones en el rango**
    - **Valida: Requisitos 8.4**

- [x] 8. Checkpoint - Verificar notificaciones e historial
  - Asegurarse de que todas las pruebas pasen, preguntar al usuario si surgen dudas.

- [x] 9. Implementar módulo de calendario
  - [x] 9.1 Crear servicio de calendario (CalendarService)
    - Implementar getMonthCalendar que retorna todos los días del mes con indicador isSchoolDay
    - Implementar lógica para calcular días del mes (28-31 según mes y año)
    - Implementar getSchoolDayEvents para obtener eventos de un día específico
    - Implementar markAsSchoolDay para marcar días escolares
    - Implementar isSchoolDay para verificar si una fecha es día escolar
    - _Requisitos: 5.1, 5.2, 5.3, 5.4_
  
  - [x] 9.2 Escribir prueba de propiedad para calendario mensual completo
    - **Property 11: Calendario mensual contiene todos los días del mes**
    - **Valida: Requisitos 5.1**
  
  - [x] 9.3 Escribir prueba de propiedad para marcado de días escolares
    - **Property 12: Días escolares están marcados correctamente**
    - **Valida: Requisitos 5.2**
  
  - [x] 9.4 Escribir prueba de propiedad para eventos de días escolares
    - **Property 13: Días escolares retornan sus eventos**
    - **Valida: Requisitos 5.4**
  
  - [x] 9.5 Crear endpoints REST de calendario
    - GET /api/calendar/:year/:month - Calendario mensual
    - GET /api/calendar/days/:date - Eventos de un día
    - POST /api/calendar/school-days - Marcar día escolar
    - _Requisitos: 5.1, 5.2, 5.4_

- [x] 10. Implementar manejo de errores y validaciones
  - [x] 10.1 Crear middleware de manejo de errores
    - Implementar manejo centralizado de errores con códigos HTTP apropiados
    - Implementar formato consistente de respuestas de error (código, mensaje, detalles, timestamp, path)
    - Implementar logging de errores para debugging
    - _Requisitos: Todos (manejo de errores transversal)_
  
  - [x] 10.2 Implementar validaciones de entrada
    - Validar formatos de datos (emails, fechas, IDs)
    - Validar campos requeridos en todos los endpoints
    - Validar rangos de valores (mes 1-12, año razonable)
    - Validar integridad referencial (IDs de entidades existen)
    - Prevenir inyección SQL y XSS
    - _Requisitos: Todos (validación transversal)_
  
  - [x] 10.3 Implementar validaciones de autorización
    - Validar que maestros solo accedan a sus propios recursos
    - Validar que padres solo accedan a notificaciones de sus hijos
    - Validar que maestros solo envíen notificaciones sobre sus estudiantes
    - Prevenir escalación de privilegios
    - _Requisitos: 1.3, 2.2, 3.1_

- [x] 11. Configurar generadores de datos para property-based testing
  - [x] 11.1 Crear generadores de datos con fast-check
    - Implementar arbitraryValidUser (username, password, role, fullName)
    - Implementar arbitraryNotificationContent (string 10-1000 caracteres)
    - Implementar arbitraryDate (rango 2020-2030)
    - Implementar arbitraryParentList (1-5 padres)
    - Implementar arbitraryMonthYear (mes 1-12, año 2020-2030)
    - Implementar arbitraryStudent, arbitraryTeacher, arbitrarySubject, arbitraryCourse
    - _Requisitos: Base para todas las pruebas de propiedades_
  
  - [x] 11.2 Configurar ambiente de pruebas
    - Configurar base de datos de pruebas (SQLite en memoria o contenedor Docker)
    - Configurar limpieza de base de datos entre pruebas
    - Configurar seeds y fixtures para datos de prueba
    - Configurar ejecución de pruebas con mínimo 100 iteraciones por propiedad
    - _Requisitos: Base para todas las pruebas_

- [x] 12. Integración y cableado final
  - [x] 12.1 Conectar todos los módulos en la aplicación principal
    - Crear archivo principal (app.ts o index.ts) que inicializa Express
    - Registrar todos los routers de módulos
    - Aplicar middleware de autenticación a rutas protegidas
    - Aplicar middleware de manejo de errores
    - Configurar conexión a base de datos
    - _Requisitos: Todos (integración completa)_
  
  - [x] 12.2 Crear script de inicialización de base de datos
    - Crear script para ejecutar migraciones
    - Crear script para poblar datos iniciales (seed)
    - Documentar proceso de setup en README
    - _Requisitos: Base técnica_
  
  - [x] 12.3 Escribir pruebas de integración end-to-end
    - Flujo completo: Maestro crea notificación → Padre recibe → Padre confirma → Maestro ve confirmación
    - Flujo de múltiples padres: Notificación a estudiante con 3 padres
    - Flujo de historial con filtros múltiples
    - Flujo de calendario con días escolares y eventos
    - _Requisitos: Todos (validación de integración)_

- [-] 13. Checkpoint final - Verificar sistema completo
  - Asegurarse de que todas las pruebas pasen, preguntar al usuario si surgen dudas.

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido
- Cada tarea referencia requisitos específicos para trazabilidad
- Los checkpoints aseguran validación incremental del progreso
- Las pruebas de propiedades validan propiedades universales de corrección
- Las pruebas unitarias validan ejemplos específicos y casos borde
- El sistema usa TypeScript para type-safety y mejor experiencia de desarrollo
- Se recomienda usar un ORM (TypeORM, Prisma o Sequelize) para simplificar acceso a datos
- Todas las operaciones que modifican múltiples tablas deben usar transacciones
- Los índices de base de datos son críticos para rendimiento de consultas de historial
