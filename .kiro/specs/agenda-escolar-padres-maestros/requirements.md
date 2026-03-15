# Documento de Requisitos

## Introducción

La Agenda Escolar es una aplicación diseñada para facilitar la comunicación entre maestros de secundaria y padres de familia o tutores. El sistema permite a los maestros enviar notificaciones importantes sobre el desempeño académico, eventos escolares y asuntos relacionados con los estudiantes, mientras que los padres pueden recibir, visualizar y confirmar la recepción de estas notificaciones. La aplicación también proporciona una vista de calendario mensual con todos los días escolares y mantiene un registro detallado de la información académica de cada estudiante.

## Glosario

- **Sistema**: La aplicación de Agenda Escolar completa
- **Maestro**: Usuario docente de secundaria que envía notificaciones y gestiona información académica
- **Padre**: Usuario padre de familia o tutor legal que recibe notificaciones sobre sus hijos
- **Estudiante**: Alumno de secundaria sobre quien se envían las notificaciones
- **Notificación**: Mensaje importante enviado por un maestro a uno o más padres
- **Día_Escolar**: Día del calendario en el que hay actividades escolares programadas
- **Materia**: Asignatura o curso académico impartido por un maestro
- **Curso**: Grupo o grado escolar al que pertenece un estudiante
- **Calendario_Mensual**: Vista que muestra todos los días escolares de un mes específico
- **Confirmación_Lectura**: Acción mediante la cual un padre indica que ha leído una notificación

## Requisitos

### Requisito 1: Autenticación de Usuarios

**Historia de Usuario:** Como maestro o padre, quiero iniciar sesión en el sistema, para poder acceder a las funcionalidades correspondientes a mi rol.

#### Criterios de Aceptación

1. CUANDO un usuario proporciona credenciales válidas, EL Sistema DEBERÁ autenticar al usuario y otorgar acceso según su rol
2. CUANDO un usuario proporciona credenciales inválidas, EL Sistema DEBERÁ mostrar un mensaje de error descriptivo
3. EL Sistema DEBERÁ distinguir entre usuarios con rol de Maestro y usuarios con rol de Padre
4. CUANDO un usuario cierra sesión, EL Sistema DEBERÁ revocar el acceso y requerir nueva autenticación

### Requisito 2: Creación de Notificaciones por Maestros

**Historia de Usuario:** Como maestro, quiero crear y enviar notificaciones importantes a los padres de mis estudiantes, para mantenerlos informados sobre asuntos académicos y escolares.

#### Criterios de Aceptación

1. CUANDO un Maestro autenticado crea una notificación, EL Sistema DEBERÁ permitir especificar el contenido del mensaje
2. CUANDO un Maestro crea una notificación, EL Sistema DEBERÁ permitir seleccionar uno o más Padres destinatarios
3. CUANDO un Maestro crea una notificación, EL Sistema DEBERÁ asociar automáticamente la Materia, Estudiante y Curso correspondientes
4. CUANDO un Maestro envía una notificación, EL Sistema DEBERÁ registrar la fecha y hora de envío
5. CUANDO un Maestro envía una notificación, EL Sistema DEBERÁ entregar la notificación a todos los Padres seleccionados

### Requisito 3: Recepción y Visualización de Notificaciones por Padres

**Historia de Usuario:** Como padre, quiero recibir y visualizar las notificaciones enviadas por los maestros, para estar informado sobre el desempeño y situación escolar de mi hijo.

#### Criterios de Aceptación

1. CUANDO un Maestro envía una notificación a un Padre, EL Sistema DEBERÁ hacer visible la notificación en la cuenta del Padre destinatario
2. CUANDO un Padre accede a su cuenta, EL Sistema DEBERÁ mostrar todas las notificaciones recibidas ordenadas por fecha
3. CUANDO un Padre visualiza una notificación, EL Sistema DEBERÁ mostrar el contenido completo, nombre del Maestro, Materia, nombre del Estudiante, Curso y fecha de envío
4. EL Sistema DEBERÁ distinguir visualmente entre notificaciones leídas y no leídas

### Requisito 4: Confirmación de Lectura de Notificaciones

**Historia de Usuario:** Como padre, quiero confirmar que he leído una notificación, para que el maestro sepa que estoy enterado de la información.

#### Criterios de Aceptación

1. CUANDO un Padre lee una notificación, EL Sistema DEBERÁ proporcionar una opción para confirmar la lectura
2. CUANDO un Padre confirma la lectura de una notificación, EL Sistema DEBERÁ registrar la fecha y hora de confirmación
3. CUANDO un Padre confirma la lectura, EL Sistema DEBERÁ notificar al Maestro remitente sobre la confirmación
4. CUANDO un Maestro consulta una notificación enviada, EL Sistema DEBERÁ mostrar qué Padres han confirmado la lectura

### Requisito 5: Visualización del Calendario Mensual

**Historia de Usuario:** Como maestro o padre, quiero visualizar un calendario mensual con todos los días escolares, para planificar y estar al tanto de las actividades académicas.

#### Criterios de Aceptación

1. EL Sistema DEBERÁ mostrar un Calendario_Mensual con todos los días del mes seleccionado
2. CUANDO un usuario visualiza el Calendario_Mensual, EL Sistema DEBERÁ distinguir visualmente los Días_Escolares de los días no escolares
3. CUANDO un usuario selecciona un mes diferente, EL Sistema DEBERÁ actualizar el Calendario_Mensual con los días correspondientes
4. CUANDO un usuario selecciona un Día_Escolar, EL Sistema DEBERÁ mostrar las actividades o eventos programados para ese día

### Requisito 6: Gestión de Información Académica

**Historia de Usuario:** Como maestro, quiero mantener actualizada la información de mis estudiantes, materias y cursos, para que las notificaciones contengan datos precisos y completos.

#### Criterios de Aceptación

1. EL Sistema DEBERÁ almacenar información de cada Estudiante incluyendo nombre completo y Curso
2. EL Sistema DEBERÁ almacenar información de cada Padre incluyendo nombre completo y relación con el Estudiante
3. EL Sistema DEBERÁ almacenar información de cada Materia incluyendo nombre y Maestro asignado
4. EL Sistema DEBERÁ asociar cada Estudiante con uno o más Padres responsables
5. EL Sistema DEBERÁ asociar cada Estudiante con las Materias que cursa
6. CUANDO un Maestro crea una notificación, EL Sistema DEBERÁ obtener automáticamente los datos del Maestro, Materia, Estudiante, Curso y Padre asociados

### Requisito 7: Consulta de Historial de Notificaciones

**Historia de Usuario:** Como maestro, quiero consultar el historial de notificaciones que he enviado, para dar seguimiento a las comunicaciones con los padres.

#### Criterios de Aceptación

1. CUANDO un Maestro accede al historial, EL Sistema DEBERÁ mostrar todas las notificaciones enviadas por ese Maestro
2. CUANDO un Maestro visualiza el historial, EL Sistema DEBERÁ mostrar para cada notificación el contenido, destinatarios, fecha de envío y estado de confirmación
3. CUANDO un Maestro filtra el historial por Estudiante, EL Sistema DEBERÁ mostrar únicamente las notificaciones relacionadas con ese Estudiante
4. CUANDO un Maestro filtra el historial por Materia, EL Sistema DEBERÁ mostrar únicamente las notificaciones relacionadas con esa Materia

### Requisito 8: Consulta de Historial de Notificaciones por Padres

**Historia de Usuario:** Como padre, quiero consultar el historial completo de notificaciones recibidas, para revisar comunicaciones anteriores sobre mi hijo.

#### Criterios de Aceptación

1. CUANDO un Padre accede al historial, EL Sistema DEBERÁ mostrar todas las notificaciones recibidas por ese Padre
2. CUANDO un Padre visualiza el historial, EL Sistema DEBERÁ mostrar para cada notificación el contenido, Maestro remitente, Materia, Estudiante, fecha de envío y estado de confirmación
3. CUANDO un Padre filtra el historial por Estudiante, EL Sistema DEBERÁ mostrar únicamente las notificaciones relacionadas con ese Estudiante
4. CUANDO un Padre filtra el historial por fecha, EL Sistema DEBERÁ mostrar únicamente las notificaciones dentro del rango especificado

### Requisito 9: Asociación de Múltiples Padres por Estudiante

**Historia de Usuario:** Como administrador del sistema, quiero que cada estudiante pueda tener múltiples padres o tutores asociados, para que todos los responsables reciban las notificaciones.

#### Criterios de Aceptación

1. EL Sistema DEBERÁ permitir asociar uno o más Padres a cada Estudiante
2. CUANDO un Maestro envía una notificación sobre un Estudiante, EL Sistema DEBERÁ enviar la notificación a todos los Padres asociados con ese Estudiante
3. EL Sistema DEBERÁ almacenar el tipo de relación entre cada Padre y Estudiante (padre, madre, tutor legal, etc.)
4. CUANDO se consulta la información de un Estudiante, EL Sistema DEBERÁ mostrar todos los Padres asociados y su tipo de relación

### Requisito 10: Gestión de Múltiples Materias por Maestro

**Historia de Usuario:** Como maestro, quiero gestionar múltiples materias y cursos, para enviar notificaciones específicas según el contexto académico apropiado.

#### Criterios de Aceptación

1. EL Sistema DEBERÁ permitir que un Maestro esté asociado con una o más Materias
2. EL Sistema DEBERÁ permitir que una Materia esté asociada con uno o más Cursos
3. CUANDO un Maestro crea una notificación, EL Sistema DEBERÁ permitir seleccionar la Materia y Curso correspondientes
4. CUANDO un Maestro visualiza sus Estudiantes, EL Sistema DEBERÁ filtrar por Materia y Curso seleccionados
