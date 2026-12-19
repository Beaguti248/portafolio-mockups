// Entrada para empaquetar el motor REAL de Ahorro (Ahorro/src) en un solo archivo plano: motor.js.
// Así el mockup calcula con exactamente la misma lógica que la app y funciona con doble clic.
// Regenerar (desde la carpeta Ahorro):
//   npx rolldown ../Mockups/Ahorro/motor.entry.js --format iife --name AhorroMotor --file ../Mockups/Ahorro/motor.js
export { computePlan, EMERGENCY_MONTHS } from '../../Ahorro/src/lib/allocate.js'
export { CURRENCIES, currencyDigits, currencySymbol, formatMoney } from '../../Ahorro/src/lib/money.js'
export { PRESETS, DEFAULT_PRESET, CUSTOM_PRESET, RULE_KEYS, adjustRules, rulesFor } from '../../Ahorro/src/lib/rules.js'
export { validateForm, MAX_FIXED_EXPENSES, MAX_NAME_LENGTH } from '../../Ahorro/src/lib/validate.js'
export { createDefaultForm, nextFixedId } from '../../Ahorro/src/lib/schema.js'
export {
  BUCKET_LABELS,
  CHILD_LABELS,
  RULE_LABELS,
  WARNING_LABELS,
  validationMessage,
  commitmentsMessage,
} from '../../Ahorro/src/labels.js'
