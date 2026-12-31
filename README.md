# AuraClinic — Clinic Management Demo (SPA)

A static single-page demo app for a small clinic: smart scheduling with conflict
detection, electronic health records with allergy checks, weight-based dosage
calculator, and CPT billing with insurance copay. Built with plain HTML5, CSS3 and
ES6 JavaScript. **Zero dependencies**: no frameworks, no external fonts, no cloud
services, no build step. Open `index.html` in any browser.

> **Demo only — not for real patient data.** All records are fictional
> ("DEMO DATA · FICTITIOUS"). This project is **not HIPAA or GDPR compliant** and
> must not be used with real patient information.

## Video demo

[![AuraClinic: un día entero en la clínica, en una pantalla](https://img.youtube.com/vi/HgFzoA6IEuU/maxresdefault.jpg)](https://youtube.com/shorts/HgFzoA6IEuU)

## What it does (verified in the code)

- **Scheduler**: books appointments per doctor and date; blocks overlapping slots
  with the conflicting booking details. Cancelled slots free up again.
- **Health records**: patient files with allergies, blood type and a clinical
  timeline. Allergy checks match drug contraindications by normalized codes and
  block a contraindicated prescription unless the prescriber explicitly overrides
  it — and the override is recorded.
- **Dosage calculator**: weight-based doses from a single catalog (Amoxicillin,
  Ibuprofen, Lisinopril, Metformin, Atorvastatin) with per-drug single-dose and
  daily maximums. Doses are capped at the maximum and the cap is shown.
- **Billing**: 6 CPT codes; subtotal − insurance coverage = patient copay
  (never below $0). Invoices record the payment method chosen at settlement.
- **Local data**: records live in the browser, encrypted with a user password
  (PBKDF2 + AES-GCM via WebCrypto). Nothing leaves the browser except the
  encrypted backup file the user downloads. Backup and restore work with local
  files only; there is no cloud sync and no account.

## Security model (honest)

- Data at rest is encrypted with a key derived from the user's password
  (PBKDF2-SHA-256, 250,000 iterations + AES-GCM). The app asks for the password
  on open; a wrong password cannot open the data.
- **If the password is lost, the data cannot be recovered.** There is no reset.
- This is single-user local protection for a static demo. There is no real
  multi-user authentication, no roles, and no server-side access control. Real
  multi-user authentication requires a backend and is future work, not a feature.
- The in-app "activity log" is an in-memory list of the current session. It is
  not an audit trail: it is not persisted, signed or tamper-proof.

## Tests

Run the real JavaScript tests with Node (≥ 20), no Python reimplementation:

    node tests/run_tests_node.mjs

The suite tests the actual JS modules (dosage caps, allergy hard block,
scheduling validation, billing, encryption round-trip, corrupt-data recovery,
test isolation). No coverage percentage is claimed.

## Project structure

- `index.html` — UI (dashboard, scheduler, health records, billing,
  prescriptions, practitioners, settings).
- `css/` — design tokens, base styles, components.
- `js/db.js` — encrypted local storage, seed data, CRUD.
- `js/scheduler.js` — overlap detection and booking validation.
- `js/ehr.js` — BMI and allergy evaluation.
- `js/prescriptions.js` — weight-based dosage and prescription issuing.
- `js/billing.js` — CPT catalog and invoice totals.
- `js/app.js` — UI wiring.
- `tests/` — Node test runner (`run_tests_node.mjs`) and browser runner
  (`run_tests.html`, manual run, isolated test database).

## Future work (not implemented)

- Backend with real multi-user authentication and roles.
- Independent HIPAA/GDPR compliance review.
- CI pipeline and containerized deployment.
- Real coverage measurement.

## License

Demo project. Drug dosage values in the catalog are demonstration values from
the project's own reference notes; they do not replace clinical judgment or an
official pharmacological reference.

---

# AuraClinic — Demostración de gestión de clínica (SPA)

Aplicación de demostración estática de una sola página para una clínica pequeña:
agenda con detección de choques, expediente clínico con alertas de alergia,
calculadora de dosis por peso y facturación CPT con copago. Hecha con HTML5, CSS3
y JavaScript ES6. **Cero dependencias**: sin frameworks, sin fuentes externas, sin
servicios en la nube, sin paso de compilación. Abrir `index.html` en cualquier
navegador.

> **Solo demostración — no usar con datos reales de pacientes.** Todos los
> registros son ficticios ("DATOS DE DEMOSTRACIÓN · FICTICIOS"). Este proyecto
> **no cumple HIPAA ni GDPR** y no debe usarse con información real de pacientes.

## Demo en video

[![AuraClinic: un día entero en la clínica, en una pantalla](https://img.youtube.com/vi/HgFzoA6IEuU/maxresdefault.jpg)](https://youtube.com/shorts/HgFzoA6IEuU)

## Qué hace (verificado en el código)

- **Agenda**: reserva citas por médico y fecha; bloquea los choques de horario
  mostrando con quién está ocupado el médico. Las citas canceladas liberan el hueco.
- **Expediente**: fichas de paciente con alergias, grupo sanguíneo e historial
  clínico. Las alergias se cruzan con las contraindicaciones por códigos
  normalizados y bloquean una receta contraindicada, salvo que el prescriptor la
  autorice explícitamente — y esa autorización queda registrada.
- **Dosis**: dosis por peso desde un solo catálogo (Amoxicilina, Ibuprofeno,
  Lisinopril, Metformina, Atorvastatina) con máximos por toma y por día. La dosis
  se limita al máximo y el ajuste se muestra.
- **Facturación**: 6 códigos CPT; subtotal − cobertura del seguro = copago del
  paciente (nunca menos de $0). La factura registra el método de pago elegido al
  liquidar.
- **Datos locales**: los registros viven en el navegador, cifrados con una
  contraseña del usuario (PBKDF2 + AES-GCM con WebCrypto). Nada sale del navegador
  salvo el archivo de respaldo cifrado que el usuario descarga. El respaldo y la
  restauración usan archivos locales; no hay sincronización en la nube ni cuentas.

## Modelo de seguridad (con honestidad)

- Los datos en reposo se cifran con una clave derivada de la contraseña del
  usuario (PBKDF2-SHA-256, 250.000 iteraciones + AES-GCM). La app pide la
  contraseña al abrir; con una contraseña incorrecta no se abren los datos.
- **Si se olvida la contraseña, los datos no se pueden recuperar.** No hay
  restablecimiento.
- Esto es protección local de un solo usuario para una demostración estática. No
  hay autenticación multiusuario real, ni roles, ni control de acceso en servidor.
  La autenticación multiusuario real requiere un backend y es trabajo futuro, no
  una función actual.
- El "registro de actividad" de la app es una lista en memoria de la sesión
  actual. No es una auditoría: no se guarda, no se firma y no es a prueba de
  alteraciones.

## Pruebas

Las pruebas reales de JavaScript se corren con Node (≥ 20), sin reimplementación
en Python:

    node tests/run_tests_node.mjs

La suite prueba los módulos JS reales (topes de dosis, bloqueo de alergia,
validación de agenda, facturación, cifrado, recuperación de datos corruptos,
aislamiento de tests). No se afirma ningún porcentaje de cobertura.

## Estructura del proyecto

- `index.html` — interfaz (panel, agenda, expediente, facturación, recetas,
  médicos, ajustes).
- `css/` — tokens de diseño, estilos base, componentes.
- `js/db.js` — almacenamiento local cifrado, datos semilla, CRUD.
- `js/scheduler.js` — detección de solapamiento y validación de reservas.
- `js/ehr.js` — IMC y evaluación de alergias.
- `js/prescriptions.js` — dosis por peso y emisión de recetas.
- `js/billing.js` — catálogo CPT y totales de factura.
- `js/app.js` — conexión de la interfaz.
- `tests/` — runner de Node (`run_tests_node.mjs`) y runner de navegador
  (`run_tests.html`, ejecución manual, base de datos de pruebas aislada).

## Trabajo futuro (no implementado)

- Backend con autenticación multiusuario real y roles.
- Revisión independiente de cumplimiento HIPAA/GDPR.
- Pipeline de CI y despliegue con contenedores.
- Medición real de cobertura.

## Licencia

Proyecto de demostración. Los valores de dosis del catálogo son valores de
demostración tomados de las propias notas de referencia del proyecto; no
sustituyen el criterio clínico ni una referencia farmacológica oficial.
