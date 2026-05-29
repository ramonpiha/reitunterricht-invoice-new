// index.tsx
import React, { useEffect, useState } from "react";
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
} from "react-native";
import { File, Directory, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import DateTimePicker from "@react-native-community/datetimepicker";
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { Address } from "../constants/addresses";
import { loadAddresses, saveAddresses } from "../services/addressStorage";
import {
  BankDetail,
  loadBankDetails,
  saveBankDetails,
} from "../services/bankStorage";

const INVOICE_NUMBER_KEY = "invoice_counter";

const COLORS = {
  primary: "#2196F3",
  primaryDark: "#1976D2",
  text: "#212121",
  textSecondary: "#757575",
  divider: "#BDBDBD",
  background: "#F5F5F5",
  surface: "#FFFFFF",
  danger: "#F44336",
};

const EMPTY_ADDRESS: Address = { label: "", address: "", postalCodeCity: "" };
const EMPTY_BANK: BankDetail = {
  label: "",
  iban: "",
  bic: "",
  accountHolder: "",
};

export default function HomeScreen() {
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [postalCodeCity, setPostalCodeCity] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [itemUnitPrice, setItemUnitPrice] = useState("50,00");

  const [template, setTemplate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);

  // Address CRUD State
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [selectedAddressLabel, setSelectedAddressLabel] = useState("");
  const [showAddressEditor, setShowAddressEditor] = useState(false);
  const [editingAddressIndex, setEditingAddressIndex] = useState<number | null>(
    null,
  );
  const [addressForm, setAddressForm] = useState<Address>(EMPTY_ADDRESS);

  // Bank CRUD State
  const [banks, setBanks] = useState<BankDetail[]>([]);
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [selectedBankLabel, setSelectedBankLabel] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [bankIban, setBankIban] = useState("");
  const [bankBic, setBankBic] = useState("");
  const [showBankEditor, setShowBankEditor] = useState(false);
  const [editingBankIndex, setEditingBankIndex] = useState<number | null>(null);
  const [bankForm, setBankForm] = useState<BankDetail>(EMPTY_BANK);

  useEffect(() => {
    (async () => {
      try {
        const asset = Asset.fromModule(
          require("../assets/invoice-template.html"),
        );
        await asset.downloadAsync();
        const content = new File(asset.localUri!).text();
        setTemplate(await content);
      } catch {
        Alert.alert("Fehler", "Fehler beim Laden der Rechnungsvorlage");
      }

      // Load Saved Addresses
      const storedAddresses = await loadAddresses();
      setAddresses(storedAddresses);

      // Load Saved Bank Connections
      const storedBanks = await loadBankDetails();
      setBanks(storedBanks);
      if (storedBanks.length > 0) {
        selectBank(storedBanks[0]);
      }

      try {
        const storedNum = await AsyncStorage.getItem(INVOICE_NUMBER_KEY);
        const last = storedNum ? parseInt(storedNum, 10) : 2;
        const next = last + 1;
        setInvoiceNumber(String(next));
      } catch {
        setInvoiceNumber("3");
      }

      const today = new Date();
      setInvoiceDate(today.toLocaleDateString("de-AT"));
      setSelectedDate(today);
    })();
  }, []);

  // --- Address Methods ---
  const selectAddress = (addr: Address) => {
    setAddress(addr.address);
    setPostalCodeCity(addr.postalCodeCity);
    setSelectedAddressLabel(addr.label);
    setShowAddressPicker(false);
  };

  const openNewAddress = () => {
    setEditingAddressIndex(null);
    setAddressForm(EMPTY_ADDRESS);
    setShowAddressPicker(false);
    setShowAddressEditor(true);
  };

  const openEditAddress = (index: number) => {
    setEditingAddressIndex(index);
    setAddressForm({ ...addresses[index] });
    setShowAddressPicker(false);
    setShowAddressEditor(true);
  };

  const handleSaveAddress = async () => {
    const updated = [...addresses];
    if (editingAddressIndex !== null) {
      updated[editingAddressIndex] = addressForm;
    } else {
      updated.push(addressForm);
    }
    setAddresses(updated);
    await saveAddresses(updated);
    setShowAddressEditor(false);
  };

  const handleDeleteAddress = (index: number) => {
    Alert.alert("Adresse löschen", "Wirklich löschen?", [
      { text: "Abbrechen", style: "cancel" },
      {
        text: "Löschen",
        style: "destructive",
        onPress: async () => {
          const updated = addresses.filter((_, i) => i !== index);
          setAddresses(updated);
          await saveAddresses(updated);
          if (addresses[index].label === selectedAddressLabel) {
            setSelectedAddressLabel("");
            setAddress("");
            setPostalCodeCity("");
          }
        },
      },
    ]);
  };

  // --- Bank Methods ---
  const selectBank = (bnk: BankDetail) => {
    setBankAccountHolder(bnk.accountHolder);
    setBankIban(bnk.iban);
    setBankBic(bnk.bic);
    setSelectedBankLabel(bnk.label);
    setShowBankPicker(false);
  };

  const openNewBank = () => {
    setEditingBankIndex(null);
    setBankForm(EMPTY_BANK);
    setShowBankPicker(false);
    setShowBankEditor(true);
  };

  const openEditBank = (index: number) => {
    setEditingBankIndex(index);
    setBankForm({ ...banks[index] });
    setShowBankPicker(false);
    setShowBankEditor(true);
  };

  const handleSaveBank = async () => {
    const updated = [...banks];
    if (editingBankIndex !== null) {
      updated[editingBankIndex] = bankForm;
    } else {
      updated.push(bankForm);
    }
    setBanks(updated);
    await saveBankDetails(updated);
    setShowBankEditor(false);
  };

  const handleDeleteBank = (index: number) => {
    Alert.alert("Bankverbindung löschen", "Wirklich löschen?", [
      { text: "Abbrechen", style: "cancel" },
      {
        text: "Löschen",
        style: "destructive",
        onPress: async () => {
          const updated = banks.filter((_, i) => i !== index);
          setBanks(updated);
          await saveBankDetails(updated);
          if (banks[index].label === selectedBankLabel) {
            setSelectedBankLabel("");
            setBankAccountHolder("");
            setBankIban("");
            setBankBic("");
          }
        },
      },
    ]);
  };

  // --- Generation Logic ---
  const getLastName = () => {
    const parts = customerName.trim().split(" ");
    return parts[parts.length - 1] || "Kunde";
  };

  const persistInvoiceNumber = async () => {
    try {
      await AsyncStorage.setItem(INVOICE_NUMBER_KEY, invoiceNumber);
    } catch {
      // ignore
    }
  };

  const generateInvoiceHtml = () => {
    const numericPrice = parseFloat(itemUnitPrice.replace(",", ".")) || 0;
    const formattedPrice = numericPrice.toFixed(2).replace(".", ",");
    const verwendungszweck = `${invoiceNumber}_${getLastName()}`;

    return template
      .replace(/{{customerName}}/g, customerName)
      .replace(/{{stableLabel}}/g, selectedAddressLabel)
      .replace(/{{customerAddress}}/g, address)
      .replace(/{{customerPostalCodeCity}}/g, postalCodeCity)
      .replace(/{{invoiceNumber}}/g, invoiceNumber)
      .replace(/{{invoiceDate}}/g, invoiceDate)
      .replace(/{{itemUnitPrice}}/g, formattedPrice)
      .replace(/{{itemTotalPrice}}/g, formattedPrice)
      .replace(/{{iban}}/g, bankIban)
      .replace(/{{bic}}/g, bankBic)
      .replace(/{{accountHolder}}/g, bankAccountHolder)
      .replace(/{{verwendungszweck}}/g, verwendungszweck);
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
    if (!template)
      return Alert.alert("Fehler", "Rechnungsvorlage nicht geladen");
    if (
      !customerName ||
      !invoiceNumber ||
      !invoiceDate ||
      !itemUnitPrice ||
      !bankIban
    )
      return Alert.alert("Fehler", "Bitte füllen Sie alle Pflichtfelder aus");

    setIsLoading(true);
    try {
      const namedUri = await buildNamedPdf();
      const fileName = `${invoiceNumber}_${getLastName()}.pdf`;

      if (Platform.OS === "android") {
        const targetDir = await Directory.pickDirectoryAsync();
        if (targetDir) {
          const tempFile = new File(namedUri);
          const existingFile = new File(targetDir, fileName);
          if (existingFile.exists) {
            existingFile.delete();
          }
          tempFile.copy(targetDir);
          await persistInvoiceNumber();
          Alert.alert("Gespeichert", `PDF gespeichert als: ${fileName}`);
        }
      } else {
        await Sharing.shareAsync(namedUri, {
          mimeType: "application/pdf",
          dialogTitle: fileName,
          UTI: "com.adobe.pdf",
        });
        await persistInvoiceNumber();
      }
    } catch (error: any) {
      Alert.alert("Fehler", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!template)
      return Alert.alert("Fehler", "Rechnungsvorlage nicht geladen");
    if (
      !customerName ||
      !invoiceNumber ||
      !invoiceDate ||
      !itemUnitPrice ||
      !bankIban
    )
      return Alert.alert("Fehler", "Bitte füllen Sie alle Pflichtfelder aus");

    setIsLoading(true);
    try {
      const namedUri = await buildNamedPdf();
      const fileName = `${invoiceNumber}_${getLastName()}.pdf`;
      await Sharing.shareAsync(namedUri, {
        mimeType: "application/pdf",
        dialogTitle: fileName,
      });
      await persistInvoiceNumber();
    } catch (error: any) {
      Alert.alert("Fehler", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <RNStatusBar
        backgroundColor={COLORS.primaryDark}
        barStyle="light-content"
      />

      <Stack.Screen
        options={{
          title: "Rechnung erstellen",
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.surface,
          headerTitleStyle: { fontWeight: "bold" },
        }}
      />

      {/* --- ADDRESS PICKER MODAL --- */}
      <Modal visible={showAddressPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Adresse auswählen</Text>
            <TouchableOpacity style={styles.newButton} onPress={openNewAddress}>
              <MaterialIcons name="add" size={20} color={COLORS.surface} />
              <Text style={styles.newButtonText}>Neue Adresse hinzufügen</Text>
            </TouchableOpacity>

            <FlatList
              data={addresses}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item, index }) => (
                <View style={styles.modalItemRow}>
                  <TouchableOpacity
                    style={styles.modalItemMain}
                    onPress={() => selectAddress(item)}
                  >
                    <MaterialIcons
                      name="place"
                      size={20}
                      color={COLORS.primary}
                    />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text style={styles.modalItemName}>{item.label}</Text>
                      <Text style={styles.modalItemAddress}>
                        {item.address}, {item.postalCodeCity}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openEditAddress(index)}
                    style={styles.iconBtn}
                  >
                    <MaterialIcons
                      name="edit"
                      size={20}
                      color={COLORS.textSecondary}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteAddress(index)}
                    style={styles.iconBtn}
                  >
                    <MaterialIcons
                      name="delete"
                      size={20}
                      color={COLORS.danger}
                    />
                  </TouchableOpacity>
                </View>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setShowAddressPicker(false)}
            >
              <Text style={styles.modalCloseText}>Abbrechen</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- ADDRESS EDITOR MODAL --- */}
      <Modal visible={showAddressEditor} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingAddressIndex !== null
                ? "Adresse bearbeiten"
                : "Neue Adresse"}
            </Text>

            {[
              { label: "Bezeichnung / Stallname", key: "label" },
              { label: "Straße / Nr.", key: "address" },
              { label: "PLZ / Ort", key: "postalCodeCity" },
            ].map(({ label, key }) => (
              <View key={key} style={styles.editorField}>
                <Text style={styles.inputLabel}>{label}</Text>
                <TextInput
                  style={styles.editorInput}
                  value={(addressForm as any)[key]}
                  onChangeText={(v) =>
                    setAddressForm((f) => ({ ...f, [key]: v }))
                  }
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
              <TouchableOpacity
                style={styles.editorSaveBtn}
                onPress={handleSaveAddress}
              >
                <Text style={styles.buttonText}>Speichern</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* --- BANK PICKER MODAL --- */}
      <Modal visible={showBankPicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Bankverbindung auswählen</Text>
            <TouchableOpacity style={styles.newButton} onPress={openNewBank}>
              <MaterialIcons name="add" size={20} color={COLORS.surface} />
              <Text style={styles.newButtonText}>
                Neue Bankverbindung hinzufügen
              </Text>
            </TouchableOpacity>

            <FlatList
              data={banks}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item, index }) => (
                <View style={styles.modalItemRow}>
                  <TouchableOpacity
                    style={styles.modalItemMain}
                    onPress={() => selectBank(item)}
                  >
                    <MaterialIcons
                      name="account-balance"
                      size={20}
                      color={COLORS.primary}
                    />
                    <View style={{ marginLeft: 12, flex: 1 }}>
                      <Text style={styles.modalItemName}>{item.label}</Text>
                      <Text style={styles.modalItemAddress}>
                        {item.iban} ({item.accountHolder})
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openEditBank(index)}
                    style={styles.iconBtn}
                  >
                    <MaterialIcons
                      name="edit"
                      size={20}
                      color={COLORS.textSecondary}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteBank(index)}
                    style={styles.iconBtn}
                  >
                    <MaterialIcons
                      name="delete"
                      size={20}
                      color={COLORS.danger}
                    />
                  </TouchableOpacity>
                </View>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setShowBankPicker(false)}
            >
              <Text style={styles.modalCloseText}>Abbrechen</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- BANK EDITOR MODAL --- */}
      <Modal visible={showBankEditor} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingBankIndex !== null
                ? "Bankverbindung bearbeiten"
                : "Neue Bankverbindung"}
            </Text>

            {[
              { label: "Kontobezeichnung", key: "label" },
              { label: "Kontoinhaber", key: "accountHolder" },
              { label: "IBAN", key: "iban" },
              { label: "BIC", key: "bic" },
            ].map(({ label, key }) => (
              <View key={key} style={styles.editorField}>
                <Text style={styles.inputLabel}>{label}</Text>
                <TextInput
                  style={styles.editorInput}
                  value={(bankForm as any)[key]}
                  onChangeText={(v) => setBankForm((f) => ({ ...f, [key]: v }))}
                  placeholderTextColor={COLORS.textSecondary}
                  placeholder={label}
                />
              </View>
            ))}

            <View style={styles.editorButtons}>
              <TouchableOpacity
                style={styles.editorCancelBtn}
                onPress={() => setShowBankEditor(false)}
              >
                <Text style={styles.modalCloseText}>Abbrechen</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editorSaveBtn}
                onPress={handleSaveBank}
              >
                <Text style={styles.buttonText}>Speichern</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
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
            <Text style={styles.inputLabel}>Adresse (Stall)</Text>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowAddressPicker(true)}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !selectedAddressLabel && styles.placeholder,
                ]}
              >
                {selectedAddressLabel || "Adresse auswählen..."}
              </Text>
              <MaterialIcons
                name="arrow-drop-down"
                size={24}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {(address !== "" || postalCodeCity !== "") && (
            <View style={styles.addressPreview}>
              {selectedAddressLabel !== "" && (
                <Text style={styles.addressPreviewText}>
                  {selectedAddressLabel}
                </Text>
              )}
              {address !== "" && (
                <Text style={styles.addressPreviewText}>{address}</Text>
              )}
              {postalCodeCity !== "" && (
                <Text style={styles.addressPreviewText}>{postalCodeCity}</Text>
              )}
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Bankkonto für Zahlung</Text>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setShowBankPicker(true)}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !selectedBankLabel && styles.placeholder,
                ]}
              >
                {selectedBankLabel || "Bankverbindung auswählen..."}
              </Text>
              <MaterialIcons
                name="arrow-drop-down"
                size={24}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {bankIban !== "" && (
            <View style={styles.addressPreview}>
              <Text style={styles.addressPreviewText}>
                Inhaber: {bankAccountHolder}
              </Text>
              <Text style={styles.addressPreviewText}>IBAN: {bankIban}</Text>
              <Text style={styles.addressPreviewText}>BIC: {bankBic}</Text>
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Rechnungsnummer</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                placeholder="Rechnungsnummer..."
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
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={styles.dateInput}
            >
              <Text style={styles.inputText}>
                {invoiceDate || "Datum auswählen"}
              </Text>
              <MaterialIcons
                name="calendar-today"
                size={24}
                color={COLORS.primary}
              />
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
                    setInvoiceDate(date.toLocaleDateString("de-AT"));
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
          <Text style={styles.totalAmount}>
            {(parseFloat(itemUnitPrice.replace(",", ".")) || 0)
              .toFixed(2)
              .replace(".", ",")}{" "}
            €
          </Text>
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
              <MaterialIcons
                name="save"
                size={24}
                color={COLORS.surface}
                style={styles.buttonIcon}
              />
              <Text style={styles.buttonText}>PDF speichern</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.buttonOutline,
            isLoading && styles.buttonDisabled,
            { marginTop: 12 },
          ]}
          onPress={handleShare}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          <MaterialIcons
            name="share"
            size={24}
            color={COLORS.primary}
            style={styles.buttonIcon}
          />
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
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: 4,
  },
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
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  textInput: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: COLORS.text,
    paddingVertical: 8,
  },
  currencySymbol: {
    fontSize: 16,
    color: COLORS.textSecondary,
    paddingRight: 8,
  },
  dateInput: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  inputText: { fontSize: 16, color: COLORS.text },
  dropdownButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  addressPreviewText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  totalSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
  },
  totalLabel: { fontSize: 16, fontWeight: "bold", color: COLORS.text },
  totalAmount: { fontSize: 20, fontWeight: "bold", color: COLORS.primary },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 4,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    elevation: 2,
  },
  buttonOutline: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 4,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
  },
  buttonDisabled: {
    backgroundColor: COLORS.divider,
    borderColor: COLORS.divider,
  },
  buttonIcon: { marginRight: 8 },
  buttonText: { color: COLORS.surface, fontSize: 16, fontWeight: "bold" },
  buttonOutlineText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "bold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    maxHeight: "85%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: 12,
  },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 6,
  },
  newButtonText: { color: COLORS.surface, fontSize: 15, fontWeight: "600" },
  modalItemRow: { flexDirection: "row", alignItems: "center" },
  modalItemMain: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingVertical: 12,
  },
  modalItemName: { fontSize: 16, color: COLORS.text, fontWeight: "500" },
  modalItemAddress: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  iconBtn: { padding: 8 },
  separator: { height: 1, backgroundColor: COLORS.divider },
  modalClose: {
    marginTop: 16,
    alignItems: "center",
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
  editorButtons: { flexDirection: "row", gap: 12, marginTop: 20 },
  editorCancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: 4,
  },
  editorSaveBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
});
