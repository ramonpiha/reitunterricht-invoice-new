// Hardcoded address book — add/remove entries here as needed.
// Only address fields are stored here; the customer name is entered manually in the app.
export type Address = {
  label: string;              // Display label in the dropdown (can be anything)
  customerAddress: string;    // Street + house number
  customerPostalCodeCity: string; // Postal code + city
};

export const ADDRESSES: Address[] = [
  {
    label: 'Michelfeld-Arena, Kematen',
    customerAddress: 'Michelfeld-Arena',
    customerPostalCodeCity: '6175 Kematen in Tirol',
  },
  {
    label: 'Hauptstraße 12, Wien',
    customerAddress: 'Hauptstraße 12',
    customerPostalCodeCity: '1010 Wien',
  },
  {
    label: 'Bahnhofgasse 5, Linz',
    customerAddress: 'Bahnhofgasse 5',
    customerPostalCodeCity: '4020 Linz',
  },
];