// Valid email pattern: text + @ + text + dot + text, no spaces
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Password rules (security requirement RS-02).
// Each rule has a label to show and a test function that checks the typed password
export const PASSWORD_RULES = [
  { id: 'len', label: 'Mínimo 8 caracteres', test: (v: string) => v.length >= 8 },
  { id: 'low', label: 'Una letra minúscula', test: (v: string) => /[a-z]/.test(v) },
  { id: 'up', label: 'Una letra mayúscula', test: (v: string) => /[A-Z]/.test(v) },
  { id: 'num', label: 'Un número', test: (v: string) => /\d/.test(v) },
  { id: 'esp', label: 'Un carácter especial', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

//same rules as the backend (users.validation.js)
export const DOCUMENTO_REGEX = /^\d{5,15}$/; // 5 to 15 digits
export const TELEFONO_REGEX = /^\d{7,15}$/; // 7 to 15 digits