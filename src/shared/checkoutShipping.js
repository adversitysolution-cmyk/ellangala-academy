export function checkoutShipping(subtotal, state, country) {
  if (subtotal >= 499) return 0;
  const stateName = String(state || '').trim().toLowerCase();
  const countryName = String(country || '').trim().toLowerCase();
  if (stateName === 'international' || (countryName && countryName !== 'india')) return 350;
  return !stateName || stateName === 'karnataka' ? 50 : 80;
}
