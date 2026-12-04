export const formatValue = (value: number, currency: 'USD' | 'PLN' | 'EUR'): string => {
  switch (currency) {
    case 'EUR':
      return `${(value / 100).toFixed(2)} €`;
    case 'PLN':
      return `${(value / 100).toFixed(2)} zł`;
    case 'USD':
      return `${(value / 100).toFixed(2)} $`;
  }
}
