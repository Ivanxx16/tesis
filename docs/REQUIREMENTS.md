# Requisitos Funcionales y No Funcionales

## 1. Actores y Roles Iniciales

1. **Estudiante o reportante anónimo:** Persona que registra una denuncia sin crear cuenta ni autenticarse con identidad personal, y realiza seguimiento mediante un código de denuncia y una credencial privada.
2. **Docente autorizado:** Personal docente habilitado para acceder únicamente a los casos que le sean asignados o en los que participe formalmente según las reglas institucionales.
3. **Personal DECE (Departamento de Consejería Estudiantil):** Personal especializado encargado de la recepción, evaluación inicial, clasificación, seguimiento psicosocial, derivación y coordinación de casos autorizados.
4. **Autoridad institucional:** Directivo habilitado para supervisar casos escalados, resolver conflictos de interés/recusaciones y aprobar derivaciones o cierres institucionales según su alcance.
5. **Administrador del sistema:** Usuario técnico encargado de la gestión de cuentas internas, roles, permisos, categorías y auditoría del sistema (sin acceso automático al contenido confidencial de los expedientes).

---

## 2. Límites Explícitos del Sistema

- **RF-LIM-01:** El sistema **no** emitirá dictámenes de culpabilidad ni sanciones automáticas.
- **RF-LIM-02:** El sistema **no** verificará automáticamente la veracidad de los hechos denunciados.
- **RF-LIM-03:** El sistema **no** reemplazará los protocolos oficiales de atención, contención o denuncia ante autoridades competentes; actuará como canal de registro, gestión interna y trazabilidad.

---

## 3. Requisitos Funcionales (RF)

### A. Portal Público (Reportante Anónimo)
- **RF-PUB-01 (Inicio e información):** Mostrar una página de inicio clara y responsiva con información sobre el propósito del sistema, garantías de confidencialidad, alcance (qué hace y qué no hace el sistema) y enlaces a canales de ayuda institucionales (configurables).
- **RF-PUB-02 (Registro de denuncia anónima):** Permitir enviar una denuncia sin registro previo ni datos de identificación del reportante, incluyendo:
  - Selección de categoría (activa desde catálogo).
  - Descripción detallada de los hechos.
  - Fecha aproximada o rango de fechas y lugar del incidente.
  - Información sobre personas involucradas (rol aproximado, nombre si se conoce, relación institucional).
- **RF-PUB-03 (Adjuntar evidencias opcionales):** Permitir adjuntar archivos de evidencia opcionales (imágenes, documentos PDF, audio, etc., según política de tipos/tamaño permitidos) con validación previa y posterior.
- **RF-PUB-04 (Generación de credenciales de seguimiento):** Al registrar la denuncia, generar de forma única:
  - Un **código de denuncia** público/identificador legible (ej. `DEN-2026-XXXXXX`).
  - Una **credencial privada** (PIN o frase secreta de un solo uso visible en pantalla al finalizar, almacenada únicamente como hash en base de datos).
- **RF-PUB-05 (Consulta de estado):** Permitir al reportante consultar el estado actual de su denuncia ingresando el código de denuncia y la credencial privada.
- **RF-PUB-06 (Comunicación anónima de seguimiento):** Permitir el intercambio de mensajes entre el reportante (usando código + credencial) y el personal asignado al caso, sin revelar la identidad del reportante ni exponer datos personales del personal si así se configura.

### B. Panel Institucional (Personal Autorizado)
- **RF-INS-01 (Inicio de sesión):** Autenticar al personal institucional mediante correo/usuario institucional y contraseña, creando una sesión segura en servidor.
- **RF-INS-02 (Dashboard operativo):** Mostrar un resumen de casos **únicamente dentro del alcance autorizado** del usuario (casos asignados, pendientes de revisión, prioridad, alertas de escalamiento).
- **RF-INS-03 (Bandeja de denuncias autorizadas):** Listar denuncias filtrables por estado, prioridad, categoría y fecha. Ningún usuario interno verá automáticamente todas las denuncias si no tiene autorización explícita sobre ellas.
- **RF-INS-04 (Visualización de expediente):** Mostrar el detalle completo del caso autorizado: descripción, fechas, lugares, involucrados, evidencias adjuntas, historial de actuaciones, derivaciones y mensajes con el reportante.
- **RF-INS-05 (Clasificación y priorización):** Permitir confirmar o reclasificar la categoría del caso y asignar un nivel de prioridad/urgencia (ej. Baja, Media, Alta, Crítica).
- **RF-INS-06 (Asignación de responsables):** Permitir asignar o reasignar el caso a uno o más responsables autorizados (DECE, Docente autorizado, Autoridad), registrando motivo y fecha.
- **RF-INS-07 (Historial de actuaciones):** Registrar cronológicamente notas internas, acciones realizadas y cambios sobre el expediente de forma inmutable (sin borrado de historial).
- **RF-INS-08 (Cambio de estados):** Gestionar el ciclo de vida del caso (ej. *Recibida*, *En revisión*, *Asignada*, *En seguimiento*, *Derivada*, *Cerrada*, *Archivada*) con registro obligatorio de justificación.
- **RF-INS-09 (Comunicación con el reportante):** Enviar mensajes o solicitudes de información adicional hacia el canal anónimo del reportante.
- **RF-INS-10 (Registro de derivaciones):** Registrar derivaciones internas o externas (ej. atención psicológica, rectorado, instancias legales/protección de derechos) indicando entidad/área destino, fecha, responsable y observaciones.
- **RF-INS-11 (Gestión de evidencias):** Permitir visualizar/descargar de forma autorizada las evidencias asociadas y registrar acciones de custodia (cada visualización/descarga queda auditada).
- **RF-INS-12 (Recusación y conflicto de intereses):** Permitir que un usuario asignado se recuse (o sea recusado/apartado por una autoridad) cuando exista conflicto de intereses (ej. ser parte involucrada o tener vínculo directo). Al registrarse una recusación:
  - Se revoca inmediatamente su acceso al expediente.
  - El caso se escala automáticamente a una instancia superior sin conflicto (ej. Autoridad institucional o DECE supervisor).

### C. Administración del Sistema
- **RF-ADM-01 (Gestión de usuarios):** Crear, editar, activar/desactivar cuentas de personal institucional y restablecer contraseñas (sin ver contraseñas previas).
- **RF-ADM-02 (Gestión de roles y permisos):** Administrar los roles del sistema y sus permisos granulares (RBAC).
- **RF-ADM-03 (Configuración de categorías):** Crear, editar, ordenar y activar/desactivar categorías de denuncia sin afectar casos históricos ya registrados.
- **RF-ADM-04 (Auditoría):** Consultar y filtrar la bitácora de auditoría de operaciones sensibles (inicios de sesión, accesos a expedientes, descargas de evidencia, cambios de estado, recusaciones, cambios de permisos).
- **RF-ADM-05 (Estadísticas agregadas):** Visualizar métricas agregadas y anonimizadas (conteos por categoría, estado, prioridad, tiempos promedio de atención) sin exponer datos identificables ni descripciones de casos individuales.

---

## 4. Requisitos No Funcionales (RNF)

- **RNF-SEG-01 (Confidencialidad y mínimo privilegio):** El acceso a expedientes y evidencias se rige por autorización explícita (RBAC + asignación por caso + exclusión por recusación).
- **RNF-SEG-02 (Anonimato del reportante):** El sistema no almacenará dirección IP, geolocalización ni huella de navegador vinculada a la denuncia en las tablas de negocio.
- **RNF-SEG-03 (Protección de credenciales):** Las contraseñas del personal y las credenciales privadas de denuncias se almacenarán mediante hashing **Argon2id**.
- **RNF-SEG-04 (Sesiones seguras):** Uso de cookies `HttpOnly`, `SameSite=Lax` (o `Strict` según despliegue), `Secure` en producción, expiración por inactividad y revocación inmediata en servidor.
- **RNF-SEG-05 (Validación y defensa HTTP):** Todas las entradas de la API serán validadas con Zod; se aplicará Helmet, CORS restrictivo y limitación de tasa (*rate limiting*), especialmente en login y consulta/envío de denuncias.
- **RNF-SEG-06 (Protección de archivos):** Las evidencias se almacenarán fuera del directorio público del frontend, renombradas con UUID, validadas por tipo MIME real (magic bytes) y tamaño máximo.
- **RNF-TRA-01 (Trazabilidad e inmutabilidad):** Toda operación sensible generará un registro de auditoría de solo inserción (`append-only`) con usuario/actor, acción, recurso, marca de tiempo y resultado.
- **RNF-USA-01 (Usabilidad y diseño responsivo):** Interfaz adaptable a dispositivos móviles, tabletas y escritorio mediante CSS3 tradicional y CSS Modules, con HTML5 semántico y criterios básicos de accesibilidad (contraste, etiquetas `label`, navegación por teclado).
- **RNF-MAN-01 (Mantenibilidad y separación):** Frontend y backend desacoplados, arquitectura modular por responsabilidades en backend y cobertura de pruebas automatizadas (unitarias, integración y E2E).
- **RNF-POR-01 (Portabilidad):** Entorno reproducible mediante Docker y Docker Compose para PostgreSQL, Backend y Frontend.
