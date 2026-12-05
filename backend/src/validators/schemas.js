export const VALID_ROLES = ['ADMIN', 'USER', 'STORE_OWNER'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(name, label = 'Name') {
  if (typeof name !== 'string') {
    return `${label} is required.`;
  }
  const trimmed = name.trim();
  if (trimmed.length < 20 || trimmed.length > 60) {
    return `${label} must be between 20 and 60 characters (currently ${trimmed.length}).`;
  }
  return null;
}

export function validateEmail(email, label = 'Email') {
  if (typeof email !== 'string') {
    return `${label} is required.`;
  }
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || trimmed.length > 255 || !EMAIL_REGEX.test(trimmed)) {
    return `${label} must be a valid email address.`;
  }
  return null;
}

export function validateAddress(address, label = 'Address') {
  if (typeof address !== 'string') {
    return `${label} is required.`;
  }
  const trimmed = address.trim();
  if (trimmed.length === 0) {
    return `${label} is required.`;
  }
  if (trimmed.length > 400) {
    return `${label} must not exceed 400 characters (currently ${trimmed.length}).`;
  }
  return null;
}

export function validatePassword(password, label = 'Password') {
  if (typeof password !== 'string') {
    return `${label} is required.`;
  }
  if (password.length < 8 || password.length > 16) {
    return `${label} must be between 8 and 16 characters.`;
  }
  if (!UPPERCASE_REGEX.test(password)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return `${label} must include at least one special character.`;
  }
  return null;
}

export function validateRating(rating) {
  const num = Number(rating);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return 'Rating must be an integer between 1 and 5.';
  }
  return null;
}

export function validateUserPayload({ name, email, password, address, role }, { requireRole = false } = {}) {
  const errors = {};
  const nameErr = validateName(name);
  if (nameErr) errors.name = nameErr;

  const emailErr = validateEmail(email);
  if (emailErr) errors.email = emailErr;

  const passwordErr = validatePassword(password);
  if (passwordErr) errors.password = passwordErr;

  const addressErr = validateAddress(address);
  if (addressErr) errors.address = addressErr;

  if (requireRole && !VALID_ROLES.includes(role)) {
    errors.role = `Role must be one of: ${VALID_ROLES.join(', ')}.`;
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

export function validateStorePayload({ name, email, address }) {
  const errors = {};
  const nameErr = validateName(name, 'Store name');
  if (nameErr) errors.name = nameErr;

  const emailErr = validateEmail(email, 'Store email');
  if (emailErr) errors.email = emailErr;

  const addressErr = validateAddress(address, 'Store address');
  if (addressErr) errors.address = addressErr;

  return Object.keys(errors).length > 0 ? errors : null;
}

export function parseSortParams(queryObj, allowedMap, defaultSortBy, defaultOrder = 'asc') {
  const rawSortBy = typeof queryObj.sortBy === 'string' ? queryObj.sortBy.trim() : '';
  const rawOrder = typeof queryObj.sortOrder === 'string' ? queryObj.sortOrder.trim().toLowerCase() : '';

  const sortColumn = allowedMap[rawSortBy] || allowedMap[defaultSortBy];
  const sortOrder = rawOrder === 'desc' ? 'DESC' : rawOrder === 'asc' ? 'ASC' : defaultOrder.toUpperCase();

  return { sortColumn, sortOrder };
}
