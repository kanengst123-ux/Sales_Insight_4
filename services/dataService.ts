
import { SaleRecord, SalesAnalytics, SalesData } from '../types';

const SHEET_ID = '10gGU4ZZH_qUKwYklfIK0sQFNCUCfUc36C3SpkfUoQlA';
const DATA_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;

const parseCSV = (text: string): string[][] => {
  const result: string[][] = [];
  let row: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const cleanText = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(currentField.trim());
        currentField = '';
      } else if (char === '\n' || char === '\r') {
        row.push(currentField.trim());
        if (row.length > 0 && row.some(cell => cell.length > 0)) {
          result.push(row);
        }
        row = [];
        currentField = '';
        if (char === '\r' && nextChar === '\n') i++;
      } else {
        currentField += char;
      }
    }
  }

  if (currentField !== '' || row.length > 0) {
    row.push(currentField.trim());
    if (row.some(cell => cell.length > 0)) {
      result.push(row);
    }
  }

  return result;
};

const normalizeKey = (h: string | undefined): string => {
  if (typeof h !== 'string') return '';
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
};

const findColumn = (headers: (string | undefined)[], keywords: string[]): number => {
  const normalizedHeaders = headers.map(h => normalizeKey(h));
  for (const keyword of keywords) {
    const idx = normalizedHeaders.findIndex(h => h.includes(keyword.toLowerCase()));
    if (idx !== -1) return idx;
  }
  return -1;
};

export const fetchSalesData = async (): Promise<SalesData> => {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch from Google Sheets. Ensure the sheet is public ("Anyone with the link can view").`);
    }

    const text = await response.text();
    const rows = parseCSV(text);
    if (rows.length < 2) {
      throw new Error('The spreadsheet contains no valid data rows.');
    }

    const headers = rows[0];
    const cleanHeaders = headers.filter(h => h && h.trim() && h !== '.');

    // Mappings optimized for the specific provided Google Sheet
    const idx = {
      orderId: findColumn(headers, ['ref', 'invoice', 'orderid']),
      orderDate: findColumn(headers, ['date', 'delivered', 'paiddate']),
      customerName: findColumn(headers, ['customer', 'user']),
      segment: findColumn(headers, ['out', 'segment', 'unit']),
      region: findColumn(headers, ['district', 'region', 'area']),
      category: findColumn(headers, ['item', 'category', 'product']),
      subCategory: findColumn(headers, ['subcategory', 'type']),
      productName: findColumn(headers, ['item', 'product', 'description']),
      sales: findColumn(headers, ['subtotal', 'sales', 'total', 'paid']),
      quantity: findColumn(headers, ['quantity', 'count', 'qty']),
      profit: findColumn(headers, ['profit', 'margin', 'earning'])
    };

    const records: SaleRecord[] = rows.slice(1).map((row, rowIdx) => {
      const record: any = {};
      
      headers.forEach((h, i) => {
        if (h && h.trim()) {
          const val = row[i] ?? '';
          if (typeof val === 'string' && /^-?\d+(\.\d+)?$/.test(val.replace(/[$,]/g, ''))) {
            record[h] = parseFloat(val.replace(/[$,]/g, ''));
          } else {
            record[h] = val;
          }
        }
      });

      const getVal = (colIndex: number) => {
        if (colIndex === -1 || colIndex >= row.length) return '';
        return row[colIndex] ?? '';
      };
      
      const parseNum = (val: string) => {
        if (!val) return 0;
        return parseFloat(val.replace(/[^0-9.-]/g, '')) || 0;
      };

      // Construct standardized SaleRecord for the analytics dashboard
      const salesVal = parseNum(getVal(idx.sales));
      return {
        ...record,
        orderId: getVal(idx.orderId) || `REF-${rowIdx + 1}`,
        orderDate: getVal(idx.orderDate) || new Date().toISOString(),
        customerName: getVal(idx.customerName) || 'Walk-in',
        segment: getVal(idx.segment) || 'Standard',
        region: getVal(idx.region) || 'General',
        category: getVal(idx.category) || 'Products',
        subCategory: getVal(idx.subCategory) || '',
        productName: getVal(idx.productName) || 'Standard Item',
        sales: salesVal,
        quantity: parseInt(getVal(idx.quantity).toString().replace(/[^0-9]/g, '')) || 0,
        profit: idx.profit !== -1 ? parseNum(getVal(idx.profit)) : salesVal * 0.15, // Fallback 15% margin
      };
    });

    return { records, headers: cleanHeaders };
  } catch (error: any) {
    console.error('Data Fetch Error:', error);
    throw error;
  }
};

export const calculateAnalytics = (data: SaleRecord[]): SalesAnalytics => {
  const analytics: SalesAnalytics = {
    totalSales: 0,
    totalProfit: 0,
    totalOrders: data.length,
    averageOrderValue: 0,
    salesByCategory: {},
    salesByRegion: {},
    salesByMonth: {},
  };

  data.forEach(item => {
    analytics.totalSales += item.sales || 0;
    analytics.totalProfit += item.profit || 0;
    
    if (item.category) {
      analytics.salesByCategory[item.category] = (analytics.salesByCategory[item.category] || 0) + item.sales;
    }
    if (item.region) {
      analytics.salesByRegion[item.region] = (analytics.salesByRegion[item.region] || 0) + item.sales;
    }
    
    const dateStr = item.orderDate;
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      analytics.salesByMonth[monthYear] = (analytics.salesByMonth[monthYear] || 0) + item.sales;
    }
  });

  analytics.averageOrderValue = analytics.totalOrders > 0 ? analytics.totalSales / analytics.totalOrders : 0;
  return analytics;
};
