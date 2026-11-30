@AGENTS.md

# Platica

App móvil (Expo/React Native) de administración financiera personal mensual: registrar ingresos y gastos fijos, y planificar ahorro e inversión. Maneja datos financieros sensibles.

## Instrucciones de IA

Las guías viven en `.ia/instructions/` (origen y licencia en `.ia/instructions/README.md`). No se cargan automáticamente: lee la que corresponda antes de la tarea. Si alguna contradice `AGENTS.md` o la documentación de Expo, manda `AGENTS.md`.

Siempre:
- `.ia/instructions/taming-copilot.instructions.md` — cambios mínimos, sin refactors no pedidos.
- `.ia/instructions/exclude-prompt-data.instructions.md` — no copiar el prompt en código o docs.

Según la tarea:
- Almacenar, leer o transmitir datos financieros, credenciales o tokens → `.ia/instructions/security-and-owasp.instructions.md`
- Integraciones bancarias, pagos, analítica, notificaciones de marketing o funciones de IA con datos del usuario → `.ia/instructions/legal-review-triggers.instructions.md`
- Modelo de dominio (montos, cuentas, presupuestos, metas de ahorro, proyecciones) → `.ia/instructions/object-calisthenics.instructions.md`
- Escribir o planear pruebas → `.ia/instructions/qa-engineering-best-practices.instructions.md`
- Revisar código → `.ia/instructions/code-review-generic.instructions.md`
- Funcionalidad nueva de tamaño medio o grande → `.ia/instructions/spec-driven-workflow-v1.instructions.md`
- Comentarios en código → `.ia/instructions/self-explanatory-code-commenting.instructions.md`
- Estructura de carpetas, nombres y tipos → `.ia/instructions/context-engineering.instructions.md`
- Componentes de UI → `.ia/instructions/a11y.instructions.md` (es web/WCAG: traducir a `accessibilityLabel`, `accessibilityRole`, etc.)
- Archivos en `.github/workflows/` → `.ia/instructions/github-actions-ci-cd-best-practices.instructions.md`
