/**
 * SARO FITNESS CENTER — Google Apps Script Backend (Code.gs)
 *
 * Sheet Tabs Required:
 * 1. "Members":
 *    Txn_ID | Member_ID | Name | Phone | Email | Plan_Name | Amount | Join_Date | Expiry_Date | Payment_Status | Payment_Mode | Receipt_URL | Created_At | Notes
 * 2. "Plans":
 *    Plan_Name | Duration_Days | Price | Description
 *
 * Deployment:
 * Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone
 */

const SHEET_MEMBERS = 'Members';
const SHEET_PLANS = 'Plans';

const MEMBER_HEADERS = [
  'Txn_ID',
  'Member_ID',
  'Name',
  'Phone',
  'Email',
  'Plan_Name',
  'Amount',
  'Join_Date',
  'Expiry_Date',
  'Payment_Status',
  'Payment_Mode',
  'Receipt_URL',
  'Created_At',
  'Notes',
];

const PLAN_HEADERS = ['Plan_Name', 'Duration_Days', 'Price', 'Description'];

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'getAll';
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'getPlans') {
      return jsonResponse({ success: true, plans: readSheetAsObjects(ss, SHEET_PLANS) });
    }

    if (action === 'getMembers') {
      return jsonResponse({ success: true, members: readSheetAsObjects(ss, SHEET_MEMBERS) });
    }

    if (action === 'getBill') {
      const txnId = (e.parameter.txnId || '').trim();
      if (!txnId) {
        return jsonResponse({ success: false, message: 'Missing txnId parameter' });
      }
      const members = readSheetAsObjects(ss, SHEET_MEMBERS);
      const bill = members.find(
        (m) => String(m.Txn_ID).trim().toLowerCase() === txnId.toLowerCase()
      );
      if (!bill) {
        return jsonResponse({ success: false, message: 'Transaction not found' });
      }
      return jsonResponse({ success: true, bill: bill });
    }

    // Default: getAll
    return jsonResponse({
      success: true,
      members: readSheetAsObjects(ss, SHEET_MEMBERS),
      plans: readSheetAsObjects(ss, SHEET_PLANS),
    });
  } catch (err) {
    return jsonResponse({ success: false, message: err.message });
  }
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action || 'register';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ensureSheet(ss, SHEET_MEMBERS, MEMBER_HEADERS);

    if (action === 'register' || action === 'addMember' || action === 'renew') {
      const data = body.data || {};
      const status = data.Payment_Status || 'Pending';
      const phoneNormalized = normalizePhone(data.Phone);

      // 24-Hour Duplicate Pending Registration Guard
      if (action === 'register' && status === 'Pending' && phoneNormalized) {
        const duplicateRow = findRecentPendingByPhone(sheet, phoneNormalized, 24);
        if (duplicateRow) {
          return jsonResponse({
            success: true,
            duplicate: true,
            message: 'Existing pending registration found',
            data: duplicateRow,
          });
        }
      }

      const nowIso = data.Created_At || new Date().toISOString();
      const rowObject = {
        Txn_ID: data.Txn_ID || generateTxnId(),
        Member_ID: data.Member_ID || generateMemberId(),
        Name: (data.Name || '').trim(),
        Phone: phoneNormalized || String(data.Phone || '').trim(),
        Email: (data.Email || '').trim(),
        Plan_Name: (data.Plan_Name || '').trim(),
        Amount: Number(data.Amount || 0),
        Join_Date: data.Join_Date || formatDateYMD(new Date()),
        Expiry_Date: data.Expiry_Date || formatDateYMD(new Date()),
        Payment_Status: status,
        Payment_Mode: data.Payment_Mode || 'UPI',
        Receipt_URL: data.Receipt_URL || '',
        Created_At: nowIso,
        Notes: (data.Notes || '').trim(),
      };

      const rowValues = MEMBER_HEADERS.map((h) => rowObject[h]);
      sheet.appendRow(rowValues);

      // Fire WhatsApp webhook hook (non-blocking)
      if (action === 'register') {
        sendWhatsAppWebhook('welcome', rowObject);
      } else if (status === 'Paid' && rowObject.Receipt_URL) {
        sendWhatsAppWebhook('receipt', rowObject);
      }

      return jsonResponse({
        success: true,
        duplicate: false,
        message: 'Record saved successfully',
        data: rowObject,
      });
    }

    if (action === 'markPaid') {
      const txnId = String(body.txnId || '').trim();
      const paymentMode = body.paymentMode || 'UPI';
      const receiptUrl = body.receiptUrl || '';

      if (!txnId) {
        return jsonResponse({ success: false, message: 'txnId is required' });
      }

      const values = sheet.getDataRange().getValues();
      if (values.length < 2) {
        return jsonResponse({ success: false, message: 'No records found' });
      }

      const headers = values[0];
      const txnCol = headers.indexOf('Txn_ID');
      const statusCol = headers.indexOf('Payment_Status');
      const modeCol = headers.indexOf('Payment_Mode');
      const receiptCol = headers.indexOf('Receipt_URL');

      for (let r = 1; r < values.length; r++) {
        if (String(values[r][txnCol]).trim().toLowerCase() === txnId.toLowerCase()) {
          const rowIndex = r + 1;
          sheet.getRange(rowIndex, statusCol + 1).setValue('Paid');
          sheet.getRange(rowIndex, modeCol + 1).setValue(paymentMode);
          if (receiptUrl) {
            sheet.getRange(rowIndex, receiptCol + 1).setValue(receiptUrl);
          }

          const updatedRow = rowToObject(headers, sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0]);
          sendWhatsAppWebhook('receipt', updatedRow);

          return jsonResponse({
            success: true,
            message: 'Payment marked as Paid',
            data: updatedRow,
          });
        }
      }

      return jsonResponse({ success: false, message: 'Transaction not found: ' + txnId });
    }

    return jsonResponse({ success: false, message: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, message: err.message });
  }
}

/**
 * Checks if a phone number already has a Pending row within `hours` (24h).
 */
function findRecentPendingByPhone(sheet, phoneNormalized, hours) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return null;

  const headers = values[0];
  const phoneCol = headers.indexOf('Phone');
  const statusCol = headers.indexOf('Payment_Status');
  const createdCol = headers.indexOf('Created_At');

  const cutoffMs = Date.now() - hours * 60 * 60 * 1000;

  // Search from bottom up so we return the latest matching row
  for (let r = values.length - 1; r >= 1; r--) {
    const row = values[r];
    const rowPhone = normalizePhone(row[phoneCol]);
    const rowStatus = String(row[statusCol] || '').trim();
    const rowCreated = new Date(row[createdCol]).getTime();

    if (
      rowPhone === phoneNormalized &&
      rowStatus === 'Pending' &&
      !isNaN(rowCreated) &&
      rowCreated >= cutoffMs
    ) {
      return rowToObject(headers, row);
    }
  }
  return null;
}

/**
 * Optional WhatsApp Business Cloud API Webhook Helper.
 * Set Script Properties:
 *   WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID
 */
function sendWhatsAppWebhook(eventType, memberData) {
  try {
    const props = PropertiesService.getScriptProperties();
    const token = props.getProperty('WHATSAPP_TOKEN');
    const phoneNumberId = props.getProperty('WHATSAPP_PHONE_NUMBER_ID');

    if (!token || !phoneNumberId || !memberData.Phone) {
      return;
    }

    const toPhone = '91' + normalizePhone(memberData.Phone);
    const gymName = 'SARO FITNESS CENTER';
    let textBody = '';

    if (eventType === 'welcome') {
      textBody =
        'Welcome to ' + gymName + ', ' + memberData.Name + '!\n' +
        'Member ID: ' + memberData.Member_ID + '\n' +
        'Plan: ' + memberData.Plan_Name + ' (Rs. ' + memberData.Amount + ')\n' +
        'Status: Pending Payment. Please complete your UPI payment at the desk.';
    } else if (eventType === 'receipt') {
      textBody =
        'Payment Confirmed - ' + gymName + '\n' +
        'Hi ' + memberData.Name + ', we received Rs. ' + memberData.Amount + ' via ' + memberData.Payment_Mode + '.\n' +
        'Plan: ' + memberData.Plan_Name + ' (Valid till ' + memberData.Expiry_Date + ')\n' +
        'Download Bill: ' + memberData.Receipt_URL;
    }

    if (!textBody) return;

    const url = 'https://graph.facebook.com/v19.0/' + phoneNumberId + '/messages';
    UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + token },
      payload: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toPhone,
        type: 'text',
        text: { body: textBody },
      }),
      muteHttpExceptions: true,
    });
  } catch (err) {
    Logger.log('WhatsApp webhook error: ' + err.message);
  }
}

function readSheetAsObjects(ss, sheetName) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map((h) => String(h).trim());
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    if (row.every((cell) => cell === '' || cell === null)) continue;
    rows.push(rowToObject(headers, row));
  }
  return rows;
}

function rowToObject(headers, row) {
  const obj = {};
  headers.forEach((h, idx) => {
    let val = row[idx];
    if (val instanceof Date) {
      val = h === 'Created_At' ? val.toISOString() : formatDateYMD(val);
    }
    obj[h] = val !== undefined && val !== null ? val : '';
  });
  return obj;
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  }
  return sheet;
}

function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function formatDateYMD(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function generateTxnId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100 + Math.random() * 900);
  return 'TXN-' + year + '-' + rand;
}

function generateMemberId() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return 'GYM-' + rand;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

