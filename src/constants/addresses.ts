export type Address = {
  label: string;          // Display label in the dropdown (can be anything)
  address: string;        // Street + house number
  postalCodeCity: string; // Postal code + city
};

export const ADDRESSES: Address[] = [
  {
    label: 'Giasnhof',
    address: 'Schießstand 19',
    postalCodeCity: '6401 Inzing',
  },
  {
    label: 'Michelfeldarena',
    address: 'Michelfeld 8b',
    postalCodeCity: '6176 Afling',
  },
  {
    label: 'Pferdesportzentrum Aldrans',
    address: 'Pferdesportzentrum 1',
    postalCodeCity: '6071 Aldrans',
  },
  {
    label: 'Reiterhof zum Penz',
    address: 'Unterperfuss',
    postalCodeCity: '6178 Unterperfuss',
  },
  {
    label: 'Toschhof',
    address: 'Unterperfuss',
    postalCodeCity: '6178 Unterperfuss',
  },
  {
    label: 'Reitstall Ostermann',
    address: 'Unterperfuss',
    postalCodeCity: '6178 Unterperfuss',
  },
];