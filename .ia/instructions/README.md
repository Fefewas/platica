# Instrucciones para IA

Archivos copiados sin modificar desde [github/awesome-copilot](https://github.com/github/awesome-copilot/tree/main/instructions) (commit `2824beb`, licencia MIT, © GitHub, Inc.).

Se seleccionaron por su utilidad para Platica (app Expo/React Native de administración financiera personal mensual: ingresos, gastos fijos, ahorro e inversión). El repositorio no tiene instrucciones específicas de React Native/Expo; para eso manda `AGENTS.md` y la documentación oficial de Expo.

| Archivo | Para qué sirve aquí |
|---|---|
| `security-and-owasp.instructions.md` | Datos financieros sensibles: almacenamiento, validación, secretos |
| `legal-review-triggers.instructions.md` | Avisar antes de integrar bancos, pagos, analítica o IA con datos financieros |
| `object-calisthenics.instructions.md` | Código de dominio (montos, presupuestos, movimientos) con objetos de valor |
| `qa-engineering-best-practices.instructions.md` | Estrategia de pruebas, sobre todo cálculos de saldos y proyecciones |
| `code-review-generic.instructions.md` | Checklist de revisión de código |
| `spec-driven-workflow-v1.instructions.md` | Flujo requisitos → diseño → implementación para funcionalidades nuevas |
| `self-explanatory-code-commenting.instructions.md` | Cuándo comentar y cuándo no |
| `taming-copilot.instructions.md` | Cambios mínimos y quirúrgicos, sin refactors no pedidos |
| `context-engineering.instructions.md` | Estructura de archivos y tipos que facilitan el trabajo con IA |
| `exclude-prompt-data.instructions.md` | No volcar instrucciones del prompt en código o docs |
| `a11y.instructions.md` | Accesibilidad (WCAG, orientada a web; aplicar los principios con las props `accessibility*` de React Native) |
| `github-actions-ci-cd-best-practices.instructions.md` | Cuando se agregue CI en `.github/workflows/` |

Descartadas por no aplicar: `performance-optimization` (Core Web Vitals/DOM, no React Native), instrucciones de otros lenguajes y plataformas (C#, Java, Python, Azure, Power Platform, etc.).
