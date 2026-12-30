'use strict';

const $ = (id) => document.getElementById(id);

const form = $('cardForm');
const inputs = {
  name: $('name'),
  number: $('number'),
  expiry: $('expiry'),
  cvv: $('cvv'),
};
const preview = {
  card: $('card'),
  brand: $('cardBrand'),
  name: $('previewName'),
  number: $('previewNumber'),
  expiry: $('previewExpiry'),
  cvv: $('previewCvv'),
};

/* ---------- Helpers ---------- */
const onlyDigits = (value) => value.replace(/\D/g, '');

// American Express uses 15 digits (4-6-5) and a 4-digit code; others use 16 and 3.
const getCardType = (digits) => {
  if (/^3[47]/.test(digits)) return { brand: 'AMEX', length: 15, groups: [4, 6, 5], cvv: 4 };
  let brand = 'CARD';
  if (/^4/.test(digits)) brand = 'VISA';
  else if (/^(5[1-5]|2[2-7])/.test(digits)) brand = 'MASTERCARD';
  return { brand, length: 16, groups: [4, 4, 4, 4], cvv: 3 };
};

const groupDigits = (text, groups) => {
  let start = 0;
  return groups
    .map((size) => text.slice(start, (start += size)))
    .filter(Boolean)
    .join(' ');
};

// Luhn checksum: catches most mistyped card numbers.
const passesLuhn = (digits) => {
  const sum = [...digits].reverse().reduce((total, char, index) => {
    let n = Number(char);
    if (index % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    return total + n;
  }, 0);
  return sum % 10 === 0;
};

/* ---------- Formatting ---------- */
const formatNumber = () => {
  const input = inputs.number;
  // Remember how many digits sit left of the cursor so it doesn't jump.
  const digitsBeforeCursor = onlyDigits(input.value.slice(0, input.selectionStart)).length;
  const raw = onlyDigits(input.value);
  const type = getCardType(raw);
  const formatted = groupDigits(raw.slice(0, type.length), type.groups);
  input.value = formatted;

  let cursor = 0;
  for (let seen = 0; cursor < formatted.length && seen < digitsBeforeCursor; cursor++) {
    if (formatted[cursor] !== ' ') seen++;
  }
  input.setSelectionRange(cursor, cursor);
};

const formatExpiry = () => {
  let value = inputs.expiry.value;
  if (/^\d\/$/.test(value)) value = `0${value}`;   // "1/" becomes "01"
  let digits = onlyDigits(value);
  if (/^[2-9]/.test(digits)) digits = `0${digits}`; // "5" becomes "05"
  digits = digits.slice(0, 4);
  inputs.expiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

const formatCvv = () => {
  const { cvv } = getCardType(onlyDigits(inputs.number.value));
  inputs.cvv.value = onlyDigits(inputs.cvv.value).slice(0, cvv);
  inputs.cvv.placeholder = cvv === 4 ? '1234' : '123';
};

/* ---------- Live preview ---------- */
const updatePreview = () => {
  const digits = onlyDigits(inputs.number.value);
  const type = getCardType(digits);

  preview.brand.textContent = type.brand;
  preview.number.textContent = groupDigits(digits.padEnd(type.length, '•'), type.groups);
  preview.name.textContent = inputs.name.value.trim() || 'YOUR NAME';
  preview.expiry.textContent = inputs.expiry.value || 'MM/YY';
  preview.cvv.textContent = inputs.cvv.value || '•'.repeat(type.cvv);
};

/* ---------- Validation: each returns an error message, or '' if valid ---------- */
const validators = {
  name: (value) => {
    const name = value.trim();
    if (!name) return 'Enter the name on the card.';
    if (!/^[\p{L}\p{M} .'’-]{2,}$/u.test(name)) return 'Use letters only.';
    return '';
  },

  number: (value) => {
    const digits = onlyDigits(value);
    const { length } = getCardType(digits);
    if (!digits) return 'Enter the card number.';
    if (digits.length < length) return `Card number needs ${length} digits.`;
    if (!passesLuhn(digits)) return 'This card number is not valid.';
    return '';
  },

  expiry: (value) => {
    if (!value) return 'Enter the expiry date.';
    const match = value.match(/^(\d{2})\/(\d{2})$/);
    if (!match) return 'Use the MM/YY format.';
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) return 'Month must be 01 to 12.';
    // A card is valid until the end of its expiry month.
    if (new Date(year, month) <= new Date()) return 'This card has expired.';
    return '';
  },

  cvv: (value) => {
    const { cvv } = getCardType(onlyDigits(inputs.number.value));
    if (!value) return 'Enter the CVV.';
    if (value.length !== cvv) return `CVV needs ${cvv} digits.`;
    return '';
  },
};

const validateField = (key) => {
  const input = inputs[key];
  const message = validators[key](input.value);
  $(`${key}Error`).textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
};

/* ---------- Events ---------- */
const formatters = { number: formatNumber, expiry: formatExpiry, cvv: formatCvv };

Object.entries(inputs).forEach(([key, input]) => {
  input.addEventListener('input', () => {
    formatters[key]?.();
    if (key === 'number') formatCvv(); // the card type decides the CVV length
    updatePreview();
    // Once an error is showing, re-check while the user fixes it.
    if (input.getAttribute('aria-invalid') === 'true') validateField(key);
  });

  input.addEventListener('blur', () => {
    if (input.value) validateField(key);
  });
});

// Flip to the back while the CVV field has focus.
inputs.cvv.addEventListener('focus', () => preview.card.classList.add('is-flipped'));
inputs.cvv.addEventListener('blur', () => preview.card.classList.remove('is-flipped'));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  // map() first so every field shows its error, not only the first one.
  const invalid = Object.keys(inputs).map((key) => [key, validateField(key)]).filter(([, ok]) => !ok);

  if (invalid.length) {
    inputs[invalid[0][0]].focus();
    return;
  }

  document.activeElement.blur();
  form.hidden = true;
  $('success').hidden = false;
  $('successTitle').focus();
});

$('resetBtn').addEventListener('click', () => {
  form.reset();
  Object.entries(inputs).forEach(([key, input]) => {
    input.removeAttribute('aria-invalid');
    $(`${key}Error`).textContent = '';
  });
  formatCvv();
  updatePreview();
  $('success').hidden = true;
  form.hidden = false;
  inputs.name.focus();
});
