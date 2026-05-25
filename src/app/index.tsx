import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  TextInput,
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
  StatusBar as RNStatusBar,
  Modal,
  FlatList,
  Platform,
} from 'react-native';
import { File, Directory, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Asset as MediaAsset, Album } from 'expo-media-library/next';
import * as MediaLibrary from 'expo-media-library';
import { Asset } from 'expo-asset';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ADDRESSES } from '../constants/addresses';

export interface Address {
  label: string;
  customerAddress: string;
  customerPostalCodeCity: string;
}

const INVOICE_NUMBER_KEY = 'invoice_counter';
const ADDRESSES_KEY = 'saved_addresses';

async function loadAddresses(): Promise<Address[]> {
  try {
    const raw = await AsyncStorage.getItem(ADDRESSES_KEY);
    if (raw) return JSON.parse(raw);
    await AsyncStorage.setItem(ADDRESSES_KEY, JSON.stringify(ADDRESSES));
    return ADDRESSES;
  } catch {
    return ADDRESSES;
  }
}

async function saveAddresses(addresses: Address[]): Promise<void> {
  await AsyncStorage.setItem(ADDRESSES_KEY, JSON.stringify(addresses));
}

const COLORS = {
  primary: '#2196F3',
  primaryDark: '#1976D2',
  text: '#212121',
  textSecondary: '#757575',
  divider: '#BDBDBD',
  background: '#F5F5F5',
  surface: '#FFFFFF',
  danger: '#F44336',
};

const EMPTY_ADDRESS: Address = {
  label: '',
  customerAddress: '',
  customerPostalCodeCity: '',
};

export default function HomeScreen() {
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPostalCodeCity, setCustomerPostalCodeCity] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [itemUnitPrice, setItemUnitPrice] = useState('');

  const [template, setTemplate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [selectedAddressLabel, setSelectedAddressLabel] = useState('');

  const [showAddressEditor, setShowAddressEditor] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Address>(EMPTY_ADDRESS);

  useEffect(() => {
    (async () => {
      try {
        const asset = Asset.fromModule(require('../assets/invoice-template.html'));
        await asset.downloadAsync();
        const content = new File(asset.localUri!).text();
        setTemplate(await content);
      } catch {
        Alert.alert('Fehler', 'Fehler beim Laden der Rechnungsvorlage');
      }

      const stored = await loadAddresses();
      setAddresses(stored);

      try {
        const storedNum = await AsyncStorage.getItem(INVOICE_NUMBER_KEY);
        const current = storedNum ? parseInt(storedNum, 10) : 0;
        const next = current + 1;
        await AsyncStorage.setItem(INVOICE_NUMBER_KEY, String(next));
        setInvoiceNumber(String(next));
      } catch {
        setInvoiceNumber('1');
      }

      const today = new Date();
      setInvoiceDate(today.toLocaleDateString('de-AT'));
      setSelectedDate(today);
    })();
  }, []);

  const selectAddress = (addr: Address) => {
    setCustomerAddress(addr.customerAddress);
    setCustomerPostalCodeCity(addr.customerPostalCodeCity);
    setSelectedAddressLabel(addr.label);
    setShowAddressPicker(false);
  };

  const openNewAddress = () => {
    setEditingIndex(null);
    setEditForm(EMPTY_ADDRESS);
    setShowAddressPicker(false);
    setShowAddressEditor(true);
  };

  const openEditAddress = (index: number) => {
    setEditingIndex(index);
    setEditForm({ ...addresses[index] });
    setShowAddressPicker(false);
    setShowAddressEditor(true);
  };

  const handleSaveAddress = async () => {
    const updated = [...addresses];
    if (editingIndex !== null) {
      updated[editingIndex] = editForm;
    } else {
      updated.push(editForm);
    }
    setAddresses(updated);
    await saveAddresses(updated);
    setShowAddressEditor(false);
  };

  const handleDeleteAddress = (index: number) => {
    Alert.alert('Adresse löschen', 'Wirklich löschen?', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          const updated = addresses.filter((_, i) => i !== index);
          setAddresses(updated);
          await saveAddresses(updated);
          if (addresses[index].label === selectedAddressLabel) {
            setSelectedAddressLabel('');
            setCustomerAddress('');
            setCustomerPostalCodeCity('');
          }
        },
      },
    ]);
  };

  const itemTotalPrice = (parseFloat(itemUnitPrice) || 0).toFixed(2);

  const generateInvoiceHtml = () =>
    template
      .replace(/{{customerName}}/g, customerName)
      .replace(/{{customerAddress}}/g, customerAddress)
      .replace(/{{customerPostalCodeCity}}/g, customerPostalCodeCity)
      .replace(/{{invoiceNumber}}/g, invoiceNumber)
      .replace(/{{invoiceDate}}/g, invoiceDate)
      .replace(/{{itemUnitPrice}}/g, (parseFloat(itemUnitPrice) || 0).toFixed(2))
      .replace(/{{itemTotalPrice}}/g, itemTotalPrice);

  const getLastName = () => {
    const parts = customerName.trim().split(' ');
    return parts[parts.length - 1] || 'Kunde';
  };

  const buildNamedPdf = async (): Promise<string> => {
    const html = generateInvoiceHtml();
    const { uri } = await Print.printToFileAsync({ html });
    const fileName = `${invoiceNumber}_${getLastName()}.pdf`;
    const dest = new File(Paths.cache, fileName);
    
    if (dest.exists) {
      dest.delete();
    }
    
    new File(uri).move(dest);
    return dest.uri;
  };

  const handleSavePDF = async () => {
    if (!template) return Alert.alert('Fehler', 'Rechnungsvorlage nicht geladen');
    if (!customerName || !invoiceNumber || !invoiceDate || !itemUnitPrice)
      return Alert.alert('Fehler', 'Bitte füllen Sie alle Pflichtfelder aus');

    setIsLoading(true);
    try {
      const namedUri = await buildNamedPdf();
      const fileName = `${invoiceNumber}_${getLastName()}.pdf`;

      if (Platform.OS === 'android') {
        // Modern SDK 54+ native directory selection
        const targetDir = await Directory.pickDirectoryAsync();
        
        if (targetDir) {
          const newFile = targetDir.createFile(fileName, 'application/pdf');
          const tempFile = new File(namedUri);
          
          await tempFile.copy(newFile);
          
          Alert.alert('Gespeichert', `PDF gespeichert als: ${fileName}`);
        }
      } else {
        await Sharing.shareAsync(namedUri, { 
          mimeType: 'application/pdf', 
          dialogTitle: fileName,
          UTI: 'com.adobe.pdf'
        });
      }
    } catch (error: any) {
      Alert.alert('Fehler', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!template) return Alert.alert('Fehler', 'Rechnungsvorlage nicht geladen');
    if (!customerName || !invoiceNumber || !invoiceDate || !itemUnitPrice)
      return Alert.alert('Fehler', 'Bitte füllen Sie alle Pflichtfelder aus');

    setIsLoading(true);
    try {
      const namedUri = await buildNamedPdf();
      const fileName = `${invoiceNumber}_${getLastName()}.pdf`;
      await Sharing.shareAsync(namedUri, { mimeType: 'application/pdf', dialogTitle: fileName });
    } catch (error: any) {
      Alert.alert('Fehler', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <RNStatusBar backgroundColor={COLORS.primaryDark} barStyle="light-content" />

      <Stack.Screen
        options={{
          title: 'Rechnung erstellen',
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.surface,
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      />

      <Modal visible={showAddressPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>

            <Text style={styles.modalTitle}>Adresse auswählen</Text>

            <TouchableOpacity style={styles.newAddressButton} onPress={openNewAddress}>
              <MaterialIcons name="add" size={20} color={COLORS.surface} />
              <Text style={styles.newAddressButtonText}>Neue Adresse hinzufügen</Text>
            </TouchableOpacity>

            <FlatList
              data={addresses}
              keyExtractor={(item) => item.label}
              renderItem={({ item, index }) => (
                <View style={styles.modalItemRow}>
                  <TouchableOpacity
                    style={styles.modalItemMain}
                    onPress={() => selectAddress(item)}
                  >
                    <MaterialIcons name="person" size={20} color={COLORS.primary} />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text style={styles.modalItemName}>{item.label}</Text>
                      <Text style={styles.modalItemAddress}>
                        {item.customerAddress}, {item.customerPostalCodeCity}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openEditAddress(index)} style={styles.iconBtn}>
                    <MaterialIcons name="edit" size={20} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteAddress(index)} style={styles.iconBtn}>
                    <MaterialIcons name="delete" size={20} color={COLORS.danger} />
                  </TouchableOpacity>
                </View>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />

            <TouchableOpacity style={styles.modalClose} onPress={() => setShowAddressPicker(false)}>
              <Text style={styles.modalCloseText}>Abbrechen</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showAddressEditor} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingIndex !== null ? 'Adresse bearbeiten' : 'Neue Adresse'}
            </Text>

            {[
              { label: 'Bezeichnung (z.B. Firma)', key: 'label' },
              { label: 'Straße', key: 'customerAddress' },
              { label: 'PLZ / Ort', key: 'customerPostalCodeCity' },
            ].map(({ label, key }) => (
              <View key={key} style={styles.editorField}>
                <Text style={styles.inputLabel}>{label}</Text>
                <TextInput
                  style={styles.editorInput}
                  value={(editForm as any)[key]}
                  onChangeText={(v) => setEditForm((f) => ({ ...f, [key]: v }))}
                  placeholderTextColor={COLORS.textSecondary}
                  placeholder={label}
                />
              </View>
            ))}

            <View style={styles.editorButtons}>
              <TouchableOpacity
                style={styles.editorCancelBtn}
                onPress={() => setShowAddressEditor(false)}
              >
                <Text style={styles.modalCloseText}>Abbrechen</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.editorSaveBtn} onPress={handleSaveAddress}>
                <Text style={styles.buttonText}>Speichern</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerContainer}>
          <Text style={styles.headerTitle}>Rechnungsdaten</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Name des Empfängers (Kunde)</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                placeholder="z.B. Max Mustermann"
                placeholderTextColor={COLORS.textSecondary}
                value={customerName}
                onChangeText={setCustomerName}
                style={styles.textInput}
              />
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Adresse</Text>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowAddressPicker(true)}
            >
              <Text style={[styles.dropdownText, !selectedAddressLabel && styles.placeholder]}>
                {selectedAddressLabel || 'Adresse auswählen...'}
              </Text>
              <MaterialIcons name="arrow-drop-down" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {(customerAddress !== '' || customerPostalCodeCity !== '') && (
            <View style={styles.addressPreview}>
              {customerAddress !== '' && <Text style={styles.addressPreviewText}>{customerAddress}</Text>}
              {customerPostalCodeCity !== '' && <Text style={styles.addressPreviewText}>{customerPostalCodeCity}</Text>}
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Rechnungsnummer</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                placeholder="Rechnungsnummer eingeben..."
                placeholderTextColor={COLORS.textSecondary}
                value={invoiceNumber}
                onChangeText={setInvoiceNumber}
                style={styles.textInput}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Rechnungsdatum</Text>
            <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.dateInput}>
              <Text style={styles.inputText}>{invoiceDate || 'Datum auswählen'}</Text>
              <MaterialIcons name="calendar-today" size={24} color={COLORS.primary} />
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (date) {
                    setSelectedDate(date);
                    setInvoiceDate(date.toLocaleDateString('de-AT'));
                  }
                }}
              />
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Preis (€)</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                placeholder="Preis eingeben..."
                placeholderTextColor={COLORS.textSecondary}
                value={itemUnitPrice}
                onChangeText={setItemUnitPrice}
                style={styles.textInput}
                keyboardType="numeric"
              />
              <Text style={styles.currencySymbol}>€</Text>
            </View>
          </View>
        </View>

        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Gesamtbetrag:</Text>
          <Text style={styles.totalAmount}>{itemTotalPrice} €</Text>
        </View>

        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleSavePDF}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={COLORS.surface} size="small" />
          ) : (
            <>
              <MaterialIcons name="save" size={24} color={COLORS.surface} style={styles.buttonIcon} />
              <Text style={styles.buttonText}>PDF speichern</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.buttonOutline, isLoading && styles.buttonDisabled, { marginTop: 12 }]}
          onPress={handleShare}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          <MaterialIcons name="share" size={24} color={COLORS.primary} style={styles.buttonIcon} />
          <Text style={styles.buttonOutlineText}>PDF teilen</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 40 },
  headerContainer: { marginBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.text, marginBottom: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    elevation: 4,
  },
  inputContainer: { marginBottom: 16 },
  inputLabel: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 },
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  textInput: { flex: 1, height: 48, fontSize: 16, color: COLORS.text, paddingVertical: 8 },
  currencySymbol: { fontSize: 16, color: COLORS.textSecondary, paddingRight: 8 },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  inputText: { fontSize: 16, color: COLORS.text },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  dropdownText: { fontSize: 16, color: COLORS.text },
  placeholder: { color: COLORS.textSecondary },
  addressPreview: {
    backgroundColor: COLORS.background,
    borderRadius: 6,
    padding: 10,
    marginBottom: 16,
  },
  addressPreviewText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
  },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  totalAmount: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    elevation: 2,
  },
  buttonOutline: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  buttonDisabled: { backgroundColor: COLORS.divider, borderColor: COLORS.divider },
  buttonIcon: { marginRight: 8 },
  buttonText: { color: COLORS.surface, fontSize: 16, fontWeight: 'bold' },
  buttonOutlineText: { color: COLORS.primary, fontSize: 16, fontWeight: 'bold' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 12 },
  newAddressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 6,
  },
  newAddressButtonText: { color: COLORS.surface, fontSize: 15, fontWeight: '600' },
  modalItemRow: { flexDirection: 'row', alignItems: 'center' },
  modalItemMain: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingVertical: 12 },
  modalItemName: { fontSize: 16, color: COLORS.text, fontWeight: '500' },
  modalItemAddress: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  iconBtn: { padding: 8 },
  separator: { height: 1, backgroundColor: COLORS.divider },
  modalClose: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  modalCloseText: { fontSize: 16, color: COLORS.textSecondary },
  editorField: { marginBottom: 14 },
  editorInput: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    fontSize: 16,
    color: COLORS.text,
    height: 44,
    paddingVertical: 6,
  },
  editorButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  editorCancelBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: 4,
  },
  editorSaveBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
});