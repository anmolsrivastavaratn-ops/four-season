import qz from 'qz-tray';

let qzConnected = false;

/**
 * Initializes and connects to QZ Tray.
 */
export const initQz = async () => {
  if (qzConnected && qz.websocket.isActive()) return true;
  try {
    if (!qz.websocket.isActive()) {
      await qz.websocket.connect();
    }
    qzConnected = true;
    return true;
  } catch (err) {
    console.warn('QZ Tray is not running or active on localhost:8182');
    qzConnected = false;
    return false;
  }
};

/**
 * Checks if QZ Tray connection is active.
 */
export const isQzActive = () => {
  return qzConnected && qz.websocket.isActive();
};

/**
 * Fetches all available system printers from QZ Tray.
 */
export const getSystemPrinters = async () => {
  try {
    const active = await initQz();
    if (!active) return [];
    return await qz.printers.find();
  } catch (err) {
    console.error('Error fetching printers from QZ Tray:', err);
    return [];
  }
};

/**
 * Prints HTML content directly to a designated printer via QZ Tray.
 * Falls back to returning false if printing fails or QZ Tray is not running.
 */
export const printHTMLDirectly = async (printerName, htmlContent) => {
  try {
    const active = await initQz();
    if (!active) {
      console.warn('QZ Tray is not active. Falling back to browser printing.');
      return false;
    }

    let targetPrinter = printerName;
    
    // Resolve default printer if needed
    if (!targetPrinter || targetPrinter === 'Default' || targetPrinter === 'Default Printer') {
      try {
        targetPrinter = await qz.printers.getDefault();
      } catch (e) {
        console.warn('Could not fetch default printer from QZ Tray, trying fallback logic.');
      }
    }

    if (!targetPrinter) {
      console.error('No target printer resolved.');
      return false;
    }

    const config = qz.configs.create(targetPrinter);
    const data = [
      {
        type: 'html',
        format: 'plain',
        data: htmlContent
      }
    ];

    await qz.print(config, data);
    return true;
  } catch (err) {
    console.error(`QZ Tray printing failed to printer "${printerName}":`, err);
    return false;
  }
};
