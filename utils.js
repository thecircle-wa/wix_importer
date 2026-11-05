export function NormalizePhone(phone) {
  let r = /[^\d+]/g
  phone = (phone || "").replace(r, "").trim();
  if (phone && !phone.startsWith("+1")) {
    phone = "+1" + phone;
  }
  return phone
}

export function NormalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

export function NormalizeFullName(first_name, last_name) {
  return ((first_name || "") + " " + (last_name || "")).toLowerCase();
}

export function NormalizeAddress(type, street, city, state, zip, country) {
  return {
    type: (type || '').trim(),
    street: (street || '').trim(),
    city: (city || '').trim(),
    country: (country || '').trim(),
    zip: (zip || '').trim(),
    state: (state || '').trim(),
  }
}
