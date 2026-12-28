import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import type { BackupPayload, Transaction } from '../types/models';
import { exportAllDataPayload, listTransactions, restoreAllDataPayload } from '../database/repositories';
import { toLocalDateString } from '../utils/dates';

function csvEscape(value: string): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCSV(transactions: Transaction[], currencyCode = 'INR'): string {
  const header = ['Date', 'Type', 'Amount', 'Currency', 'Category', 'Payment Method', 'Note'].join(',');
  const rows = transactions.map((tx) => {
    const amount = (tx.amountPaise / 100).toFixed(2);
    return [
      tx.date,
      tx.type,
      amount,
      currencyCode,
      csvEscape(tx.categoryName),
      csvEscape(tx.paymentMethod),
      csvEscape(tx.note),
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export async function exportBackupJSON(): Promise<{ filename: string; path: string }> {
  const payload = await exportAllDataPayload();
  const filename = `pennu-backup-${toLocalDateString()}.json`;
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(payload, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save Pennu Backup (JSON)',
    });
  }
  return { filename, path: file.uri };
}

export async function exportTransactionsCSV(currencyCode = 'INR'): Promise<{ filename: string; count: number }> {
  const txs = await listTransactions();
  const csv = buildTransactionsCSV(txs, currencyCode);
  const filename = `pennu-transactions-${toLocalDateString()}.csv`;
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.write(csv);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Pennu Transactions (CSV)',
    });
  }
  return { filename, count: txs.length };
}

export function validateBackupPayload(raw: unknown): { valid: true; payload: BackupPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not valid JSON data.' };
  }
  const obj = raw as Record<string, any>;
  if (obj.appName !== 'Pennu') {
    return { valid: false, error: 'This file does not look like a Pennu backup.' };
  }
  if (typeof obj.version !== 'number' || obj.version > 1) {
    return { valid: false, error: `Unsupported backup version (${String(obj.version)}).` };
  }
  const d = obj.data;
  if (!d || typeof d !== 'object') {
    return { valid: false, error: 'Backup file is missing data records.' };
  }
  const requiredArrays = [
    'categories',
    'transactions',
    'calendarEvents',
    'savingsGoals',
    'savingsGoalEntries',
    'quickNotes',
    'recurringExpenses',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(d[key])) {
      return { valid: false, error: `Backup file is missing "${key}" list.` };
    }
  }
  if (!d.budgetSettings || typeof d.budgetSettings !== 'object') {
    return { valid: false, error: 'Backup file is missing budget settings.' };
  }
  if (!d.appSettings || typeof d.appSettings !== 'object') {
    return { valid: false, error: 'Backup file is missing app settings.' };
  }
  // Sanity-check transactions amounts are safe positive integers
  for (const tx of d.transactions) {
    if (!tx || typeof tx.id !== 'string' || !Number.isSafeInteger(tx.amountPaise) || tx.amountPaise <= 0) {
      return { valid: false, error: 'Backup contains an invalid transaction amount.' };
    }
  }
  return { valid: true, payload: obj as BackupPayload };
}

export async function pickAndValidateBackupFile(): Promise<
  | { status: 'cancelled' }
  | { status: 'error'; error: string }
  | { status: 'ready'; payload: BackupPayload; filename: string }
> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.[0]) {
    return { status: 'cancelled' };
  }
  const asset = res.assets[0];
  try {
    const file = new File(asset.uri);
    const text = await file.text();
    const parsed = JSON.parse(text);
    const checked = validateBackupPayload(parsed);
    if (!checked.valid) {
      return { status: 'error', error: checked.error };
    }
    return { status: 'ready', payload: checked.payload, filename: asset.name ?? 'backup.json' };
  } catch {
    return { status: 'error', error: 'Could not read that file as a valid JSON backup.' };
  }
}

export async function applyBackupRestore(payload: BackupPayload): Promise<void> {
  await restoreAllDataPayload(payload);
}
