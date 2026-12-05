const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(name, label = 'Name') {
  const trimmed = (name || '').trim();
  if (trimmed.length < 20 || trimmed.length > 60) {
    return `${label} must be between 20 and 60 characters (${trimmed.length}/20 min).`;
  }
  return '';
}

export function validateEmail(email, label = 'Email') {
  const trimmed = (email || '').trim();
  if (!trimmed || trimmed.length > 255 || !EMAIL_REGEX.test(trimmed)) {
    return `${label} must be a valid email address.`;
  }
  return '';
}

export function validateAddress(address, label = 'Address') {
  const trimmed = (address || '').trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  if (trimmed.length > 400) {
    return `${label} must not exceed 400 characters (${trimmed.length}/400).`;
  }
  return '';
}

export function getPasswordChecks(password = '') {
  return {
    length: password.length >= 8 && password.length <= 16,
    uppercase: UPPERCASE_REGEX.test(password),
    special: SPECIAL_CHAR_REGEX.test(password),
  };
}

export function validatePassword(password, label = 'Password') {
  const checks = getPasswordChecks(password);
  if (!checks.length) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!checks.uppercase) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!checks.special) {
    return `${label} must include at least one special character.`;
  }
  return '';
}
