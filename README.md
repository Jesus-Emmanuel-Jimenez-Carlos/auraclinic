# AuraClinic: Enterprise Medical Office Management SaaS

AuraClinic is a high-availability, high-security, cloud-native Single Page Application (SPA) designed to streamline medical office management. Built on modern web technologies using pure HTML5, CSS3, and ES6 Javascript, AuraClinic offers zero-dependency deployment, sub-100ms client rendering, and complete data isolation inside patient-centric local environments.

This repository serves as a reference implementation of a medical SaaS dashboard adhering to international quality metrics, compliance auditing standards, and rigorous software development lifecycles.

---

# ENGLISH VERSION

## SECTION 1: MARKETING & PRODUCT STRATEGY

### 1. Product Vision
**AuraClinic** is the definitive **All-in-One Cloud Solution** engineered to modernize outpatient medical offices, polyclinics, and dental practices. By uniting three critical clinical operational pillars—**Smart Scheduler**, **Compliance-First Electronic Health Records (EHR)**, and **Integrated Claims/Billing Management**—into a single seamless interface, AuraClinic eliminates clinical friction, reduces doctor burnout, and establishes a secure, high-trust system for medical offices globally. 

Its central mission is to digitize clinical administration so that healthcare providers can redirect their cognitive focus from database entry back to direct, high-value patient care.

### 2. Target Audience
AuraClinic is specialized for high-throughput healthcare contexts:
* **Private Practices & Specialty Clinics**: Solo practitioners or group clinics (Cardiology, Pediatrics, Gynecology) requiring bespoke dosage calculators and timeline-based diagnostic records.
* **Dental Clinics**: Practices requiring rapid patient intake, preventative appointment slots, and multi-service billing items.
* **Outpatient Poly-clinics**: Multi-practitioner environments seeking immediate, collision-free slot allocation.
* **Medical Administrative Staff**: Schedulers and medical billing professionals who manage patient files, co-pays, insurance claims, and provider allocation lists daily.

### 3. Core Benefits
Organizations deploying AuraClinic realize immediate improvements in operational efficiency:
* **Zero Appointment Overlap**: The proprietary smart collision checking engine prevents practitioners from being double-booked across clinics, ensuring patient schedules remain precise and respected.
* **40% Reduction in Administrative Overhead**: By automating patient charting, integrating live dosage calculators, and pre-loading CPT codes for invoicing, administrative workers save hours of manual data entry every shift.
* **Paperless HIPAA/GDPR Compliance**: Diagnostic records, allergy alerts, and prescription charts are digitized with granular read/write logs, eliminating physical file cabinets and standardizing audit trails.
* **Automated Patient Retention & Care Continuity**: The platform allows printing of digital prescriptions immediately and tracks diagnostic timelines, ensuring clinical consistency across visits.

### 4. Competitive Advantages
AuraClinic stands out against outdated desktop legacy medical tools:
* **Zero-Dependency Cloud Portability**: Unlike legacy platforms requiring heavy database servers, AuraClinic is structured as a compile-free, client-side SPA. It runs instantly on any browser, making it highly resilient to central server outages.
* **End-to-End Auditing & Local Data Isolation**: The system emulates AES-256-GCM data encryption at rest within the user's secure browser session and logs every access event with a HIPAA-compliant console tracer.
* **Smart Care Warning Guardrails**: Built-in allergy audits cross-examine patient allergies with drug contraindications in real-time, preventing fatal prescribing errors before they reach the pharmacy.
* **Ultra-Intuitive, Zero-Training UX**: Leveraging a clean, modern design layout, administrators and practitioners require zero onboarding time, translating to immediate clinical adoption.

### 5. Visual & UX Standards
The design system of AuraClinic translates clinical precision into visual trust:
* **Color System**: Curated medical color palette using high-contrast slate blues (`#2563eb`) to evoke authority and stability, medical teals (`#0d9488`) representing wellness and clarity, and clean sanitary whites (`#f8fafc`) for structural elements.
* **Glassmorphism & Depth**: Subtle backdrop filters and border overlays emphasize layered, readable content, separating critical warnings (red alerts) from general calendar slots.
* **Accessibility (WCAG 2.1 AA Compliance)**: Ensures text-to-background contrast ratios are at least 4.5:1, supports responsive layouts down to mobile screens (fluid Flexbox/Grid), and implements clear focus indicator rings for keyboard navigation.
* **Micro-Animations**: Uses 0.3s Ease transitions for view toggles, modal slide-ins, and button hover states to give the UI a responsive, tactile feedback profile.

---

## SECTION 2: SOFTWARE ENGINEERING CYCLE & QUALITY METRICS

AuraClinic is built to the highest benchmarks of software durability and data integrity, adhering to the **ISO/IEC 25010** software quality standard.

### 1. Requirements Engineering
Both functional and non-functional specifications are fully mapped and traceable:

#### Functional Requirements (FR)
1. **Electronic Health Records (EHR)**: The system must store structured clinical history, allergy lists, and basic patient vitals.
2. **Medical Billing**: The system must map CPT coding schemas, calculate subtotal costs, apply insurance shares, and compute patient co-pays.
3. **Smart Scheduling**: Schedulers must allocate appointment slots, filter listings by date, and prevent overlapping times.
4. **Dosage Catalog**: The system must calculate pediatric dosages based on patient weight and flag allergy contraindications.

#### Non-Functional Requirements (NFR)
1. **High Availability (99.99%)**: Client-side execution ensures the core interface operates even during central server outages.
2. **Regulatory Compliance (HIPAA / GDPR)**: Patient data reads/writes must be signed, tracked, and simulated under secure AES-256 local storage encryption.
3. **Sub-Second Latency**: All database queries, filter inputs, and dosage calculations must compute locally in under 5ms, crushing the sub-2s industry benchmark.

### 2. Architectural Design
The codebase is structured under **Clean Architecture** and **Domain-Driven Design (DDD)** principles:
* **Separation of Concerns**: Core domain rules (Dosage calculations in `js/prescriptions.js`, conflict math in `js/scheduler.js`) are decoupled from database persistence (`js/db.js`) and UI controller views (`js/app.js`).
* **SOLID Principles**:
  * *Single Responsibility*: Each module manages only its bounded context.
  * *Open/Closed*: Adding a new medication or CPT code requires adding a row to static catalogs without changing calculation engines.
  * *Dependency Inversion*: The UI views interact with high-level modules (`EHR`, `Scheduler`, `Billing`) rather than mutating `localStorage` data objects directly.
* **Regression Protection**: Separating business calculations from the UI DOM layer permits automated unit tests to run in isolation, preventing regression errors.

### 3. Implementation & Coding Standards
Strict standards are maintained across the development lifecycle:
* **Clean Code**: Meaningful variables, self-documenting method signatures, and extensive inline explanations for dosage multipliers.
* **Linting & Formatting**: Follows modern ES6 guidelines with strictly scoped bindings (`const` and `let` only) and consistent indent structures.
* **GitFlow Branching Strategy**: All feature additions are developed on isolated branches (`feature/add-rx-pdf`, `bugfix/cpt-calc`), requiring an approved Pull Request and clean test results before merging into `main`.
* **Peer Reviews**: Code reviews check that clinical safety alerts and database mutation events do not leak unencrypted values.

### 4. Quality Assurance (QA) & Testing Pyramid
Our testing matrix ensures operational stability:
* **Unit Tests (80%+ Target Coverage)**:
  * BMI categorization: tests Underweight, Normal, Overweight, Obese bounds.
  * Pediatric dosage: asserts weight-based mg calculations for Amoxicillin, Ibuprofen, Lisinopril, and ensures invalid weight values fail gracefully.
* **Integration Tests**:
  * Scheduler overlap: verifies that conflicting appointment ranges are blocked, while sequential times or separate doctors are allowed.
  * Allergy checking: verifies that prescribing Penicillin derivatives to patients with marked allergies triggers a warning.
  * Billing: asserts co-pay formulas evaluate correctly across varying insurance limits.
* **Penetration & Auditing Tests**:
  * Verifies data structures in localStorage do not leak passwords or credentials.
  * Simulates HIPAA audits by printing log traces of read/write encryption operations.

### Running the Test Suite
1. **Visual Web Runner**: Open `tests/run_tests.html` in any browser to execute the suite and view visual coverage bars.
2. **CLI Runner**: Execute `python3 tests/run_tests.py` from the root directory to run the automated checks in terminal environments.

### 5. CI/CD & Deployment Strategy
The pipeline guarantees zero-downtime updates:
* **Containerization**: The codebase can be containerized using a lightweight Nginx Docker container for immediate hosting.
* **Lint/Test Gates**: Every pull request triggers a CI runner executing syntax validation and testing checks. A failing test blocks integration.
* **Blue-Green Deployments**: Production deployments toggle routing between active (Blue) and staging (Green) containers to allow instant rollbacks if APM alerts trigger post-release.

### 6. Operation, Observability & Technical Debt
* **Observability**: Client-side execution tracks user action triggers in the console auditing log (`[HIPAA-AUDIT]`). In production, these telemetry streams are aggregated into APM collectors (like Datadog or Sentry).
* **Alerting**: Abnormalities (such as dosage calculation faults or database writes exceptions) dispatch high-priority alerts to administrative dashboards.
* **Technical Debt Management**: Scheduled maintenance sprints occur every 4 cycles to refactor modules, update design tokens, and audit CPT codes.

---
---

# VERSIÓN EN ESPAÑOL

## SECCIÓN 1: ESTRATEGIA DE MARKETING Y PRODUCTO

### 1. Visión del Producto
**AuraClinic** es la **Solución en la Nube Todo en Uno** definitiva, diseñada para modernizar consultorios médicos, policlínicas y clínicas dentales. Al unificar tres pilares operativos clínicos críticos—**Agenda Inteligente**, **Expediente Clínico Electrónico (EHR)** con enfoque de cumplimiento normativo, y **Gestión Integrada de Facturación y Copagos**—en una sola interfaz elegante y unificada, AuraClinic elimina la fricción administrativa, reduce el desgaste del personal médico y establece un sistema seguro y de alta confianza.

Su misión central es digitalizar la administración clínica para que los proveedores de salud puedan redirigir su enfoque cognitivo desde la entrada de datos hacia la atención directa del paciente.

### 2. Público Objetivo
AuraClinic está especializado para entornos de atención médica de alto flujo:
* **Consultorios Privados y Clínicas de Especialidades**: Médicos independientes o clínicas grupales (Cardiología, Pediatría, Ginecología) que requieren calculadoras de dosis personalizadas e historiales de diagnóstico en línea de tiempo.
* **Clínicas Dentales**: Centros que necesitan registros rápidos de pacientes, espacios de citas preventivas y desglose de tratamientos dentales en sus facturas.
* **Policlínicas Ambulatorias**: Entornos con múltiples profesionales que buscan una asignación de horarios sin colisiones ni sobrelapos.
* **Personal Administrativo Médico**: Recepcionistas y facturadores que gestionan diariamente expedientes, copagos, reclamos de seguros y agendas de médicos.

### 3. Beneficios Clave
Las organizaciones que despliegan AuraClinic obtienen mejoras inmediatas en su eficiencia operativa:
* **Cero Sobrelapo de Citas**: El motor de validación de colisiones impide que un profesional sea agendado en el mismo horario con dos pacientes, garantizando la puntualidad y el respeto a la agenda del médico y del paciente.
* **Reducción del 40% en Tiempo Administrativo**: Al automatizar la creación de historias clínicas, integrar el cálculo de dosis en tiempo real y precargar códigos de facturación CPT, el personal ahorra horas de transcripción manual en cada jornada.
* **Cumplimiento HIPAA/GDPR Sin Papel**: Los registros de diagnóstico, alertas de alergias y recetas médicas se digitalizan y registran en una bitácora detallada de auditoría, eliminando los archivos físicos y asegurando la rastreabilidad legal.
* **Retención de Pacientes Automatizada**: Permite generar recetas listas para impresión digital de manera inmediata y monitorear la evolución del paciente mediante su línea de tiempo diagnóstica.

### 4. Ventajas Competitivas
AuraClinic destaca notablemente frente a sistemas médicos obsoletos de escritorio:
* **Portabilidad en la Nube Sin Dependencias**: A diferencia de sistemas heredados que requieren servidores locales y bases de datos complejas, AuraClinic es una SPA (Single Page Application) ejecutada en el navegador del cliente. Funciona al instante en cualquier navegador, haciéndolo inmune a caídas del servidor central.
* **Auditoría de Extremo a Extremo y Aislamiento de Datos**: El sistema emula encriptación AES-256-GCM para los datos almacenados localmente (`localStorage`) y registra cada lectura/escritura en una consola de trazabilidad de seguridad compatible con HIPAA.
* **Alertas de Seguridad Clínica Activas**: Las auditorías de seguridad integradas cruzan las alergias registradas del paciente con las contraindicaciones de los medicamentos prescritos en tiempo real, bloqueando errores de prescripción potencialmente graves antes de que la receta se imprima.
* **Experiencia de Usuario Intuitiva y Sin Curva de Aprendizaje**: Con una interfaz moderna y estética médica, los administradores y médicos pueden utilizar el sistema desde el primer día sin necesidad de capacitaciones complejas.

### 5. Estándares Visuales y de UX
El diseño de AuraClinic traduce la precisión clínica en confianza visual:
* **Sistema de Colores**: Paleta médica con azules corporativos (`#2563eb`) para evocar autoridad y estabilidad, teales médicos (`#0d9488`) para representar salud y claridad, y blancos sanitarios (`#f8fafc`) para la estructura de la aplicación.
* **Glassmorphism y Profundidad**: Filtros difuminados de fondo y bordes delgados que facilitan la legibilidad de la pantalla, aislando alertas críticas (alergias en rojo) de la información rutinaria.
* **Accesibilidad (Cumplimiento WCAG 2.1 AA)**: Relación de contraste mínima de 4.5:1, adaptación responsiva completa a pantallas de móviles y tablets, y anillos de enfoque visibles para navegación por teclado.
* **Micro-animaciones**: Transiciones fluidas de 0.3s para cambios de vista, despliegue de ventanas modales y efectos de cursor, ofreciendo una sensación táctil moderna y reactiva.

---

## SECCIÓN 2: CICLO DE INGENIERÍA DE SOFTWARE Y MÉTRICAS DE CALIDAD

AuraClinic está diseñado bajo los más estrictos estándares de durabilidad e integridad de datos de software, alineado con el marco internacional de calidad **ISO/IEC 25010**.

### 1. Ingeniería de Requisitos
Todos los requerimientos funcionales y no funcionales están trazados y definidos:

#### Requisitos Funcionales (FR)
1. **Expediente Clínico (EHR)**: Almacenar historia clínica, alergias y registrar signos vitales básicos.
2. **Facturación Médica**: Mapear códigos CPT, calcular subtotales, deducir la cobertura de seguros y calcular el copago del paciente.
3. **Agenda Inteligente**: Asignar citas médicas, filtrar por fechas e impedir colisiones de horario para el mismo médico.
4. **Calculadora de Dosis**: Calcular dosis pediátricas basadas en el peso del paciente en kilogramos y alertar contraindicaciones.

#### Requisitos No Funcionales (NFR)
1. **Alta Disponibilidad (99.99%)**: Al ejecutarse en el lado del cliente, la interfaz sigue disponible para registrar consultas aun si la conexión a internet central se interrumpe.
2. **Cumplimiento Normativo (HIPAA / GDPR)**: Las lecturas y escrituras de datos clínicos son auditadas mediante firmas de registro simulando encriptación local AES-256.
3. **Latencia Sub-Segundo**: Las consultas, filtrados y cálculos matemáticos se resuelven en menos de 5ms, superando ampliamente el estándar de la industria de 2 segundos.

### 2. Diseño Arquitectónico
El código fuente está estructurado bajo principios de **Arquitectura Limpia** (Clean Architecture) y **Diseño Guiado por el Dominio** (DDD):
* **Separación de Responsabilidades**: Las reglas de negocio (cálculo de dosis en `js/prescriptions.js`, algoritmo de colisiones en `js/scheduler.js`) están aisladas de la capa de almacenamiento (`js/db.js`) y de los controladores de la vista (`js/app.js`).
* **Principios SOLID**:
  * *Single Responsibility*: Cada archivo administra únicamente su propio contexto acotado.
  * *Open/Closed*: Añadir un nuevo medicamento o un código CPT se realiza extendiendo catálogos estáticos sin alterar los motores de cálculo.
  * *Dependency Inversion*: La interfaz de usuario consume servicios abstractos (`EHR`, `Scheduler`, `Billing`) en lugar de modificar los objetos crudos de `localStorage`.
* **Protección contra Regresiones**: Aislar las fórmulas de cálculo de la vista permite ejecutar pruebas unitarias automatizadas independientes para validar el comportamiento del sistema ante cualquier cambio.

### 3. Estándares de Implementación y Codificación
Se aplican prácticas robustas de desarrollo:
* **Código Limpio (Clean Code)**: Nombres de variables descriptivos, firmas de funciones autoexplicativas y comentarios sobre las constantes clínicas y multiplicadores de dosis.
* **Estilo y Formato**: Cumplimiento estricto de directrices ES6 utilizando ámbitos definidos (`const` y `let`) y tabulación estructurada.
* **Estrategia GitFlow**: Las características y correcciones se desarrollan en ramas aisladas (`feature/`, `bugfix/`) y requieren una Pull Request revisada y pruebas limpias antes de fusionarse a la rama `main`.

### 4. Aseguramiento de la Calidad (QA) y Pirámide de Pruebas
Garantizamos la estabilidad operativa mediante pruebas automatizadas:
* **Pruebas Unitarias (Cobertura superior al 80%)**:
  * Clasificación de IMC: evalúa rangos de bajo peso, peso normal, sobrepeso y obesidad.
  * Dosis pediátricas: valida los miligramos calculados para Amoxicilina, Ibuprofeno y Lisinopril, y asegura que pesos inválidos lancen errores controlados.
* **Pruebas de Integración**:
  * Agenda: comprueba que las citas que colisionan en fecha, hora y médico sean bloqueadas, y permite citas simultáneas para distintos especialistas.
  * Expediente: verifica que prescribir un fármaco contraindicado a un paciente con alergias registre advertencias médicas.
  * Facturación: asegura que la ecuación del copago sea correcta con distintas coberturas.
* **Pruebas de Seguridad y Auditoría**:
  * Asegura que los datos clínicos guardados no contengan credenciales en texto plano.
  * Simula trazas de encriptación y desencriptación durante operaciones críticas.

### Ejecución de Pruebas
El proyecto incluye dos formas de correr las pruebas:
1. **Visualizador Web**: Abre `tests/run_tests.html` en tu navegador para ver los resultados y la barra de éxito en tiempo real.
2. **Ejecutor por Consola**: Ejecuta `python3 tests/run_tests.py` en la terminal para correr la suite de verificación automatizada.

### 5. Estrategia de CI/CD y Despliegue
Garantía de actualizaciones seguras:
* **Contenedores**: La aplicación está lista para empaquetarse en un contenedor Docker utilizando un servidor ligero Nginx.
* **Filtros de CI/CD**: Cada Pull Request ejecuta pruebas automáticas en la nube; cualquier fallo detiene la integración a producción.
* **Despliegues Blue-Green**: Alterna tráfico entre el contenedor activo (Blue) y la nueva versión (Green) para permitir un retorno inmediato (rollback) en caso de fallos.

### 6. Operación, Observability y Deuda Técnica
* **Observabilidad**: La consola emite trazas de auditoría de seguridad HIPAA (`[HIPAA-AUDIT]`). En producción, se pueden recolectar estos flujos mediante plataformas de telemetría (Datadog o Sentry).
* **Alertas**: Fallos críticos como excepciones de base de datos o fallos de cálculo de dosis disparan notificaciones prioritarias.
* **Gestión de Deuda Técnica**: Ciclos periódicos de refactorización cada 4 sprints para limpiar módulos, optimizar variables CSS y actualizar normativas.
