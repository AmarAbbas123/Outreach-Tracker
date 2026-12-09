import normalizeDomain from './normalizeDomain.js';

const cloneCells = (row) => ({ ...(row.cells || {}) });

export function trimWhitespace(rows, columns) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    for (const col of columns) {
      if (cells[col] !== undefined && cells[col] !== null) {
        cells[col] = String(cells[col]).trim().replace(/\s+/g, ' ');
      }
    }
    return { ...row, cells };
  });
}

export function changeCase(rows, columns, mode = 'lower') {
  const toTitleCase = (str) =>
    str
      .toLowerCase()
      .split(' ')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');

  return rows.map((row) => {
    const cells = cloneCells(row);
    for (const col of columns) {
      const val = String(cells[col] ?? '');
      if (!val) continue;
      if (mode === 'upper') cells[col] = val.toUpperCase();
      else if (mode === 'title') cells[col] = toTitleCase(val);
      else cells[col] = val.toLowerCase();
    }
    return { ...row, cells };
  });
}

export function extractDomain(rows, sourceCol, targetCol = sourceCol) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    const val = String(cells[sourceCol] ?? '');
    const normalized = normalizeDomain(val);
    cells[targetCol] = normalized || val;
    return { ...row, cells };
  });
}

export function removeDuplicates(rows, columns) {
  const seen = new Set();
  const kept = [];
  for (const row of rows) {
    const key = columns
      .map((c) => String(row.cells?.[c] ?? '').trim().toLowerCase())
      .join('|||');
    if (!key || !seen.has(key)) {
      if (key) seen.add(key);
      kept.push(row);
    }
  }
  return kept;
}

export function fillEmpty(rows, column, value) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    if (!String(cells[column] ?? '').trim()) {
      cells[column] = String(value ?? '');
    }
    return { ...row, cells };
  });
}

export function replaceValues(rows, columns, from, to, { match = 'contains', matchCase = false } = {}) {
  const fromStr = String(from ?? '');
  const toStr = String(to ?? '');
  const escaped = fromStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return rows.map((row) => {
    const cells = cloneCells(row);
    for (const col of columns) {
      const val = String(cells[col] ?? '');
      if (match === 'whole_cell') {
        const isMatch = matchCase ? val === fromStr : val.toLowerCase() === fromStr.toLowerCase();
        if (isMatch) cells[col] = toStr;
      } else if (escaped) {
        const regex = new RegExp(escaped, matchCase ? 'g' : 'gi');
        cells[col] = val.replace(regex, toStr);
      }
    }
    return { ...row, cells };
  });
}

export function prefixSuffix(rows, columns, { prefix = '', suffix = '' } = {}) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    for (const col of columns) {
      const val = String(cells[col] ?? '');
      if (val.trim()) {
        cells[col] = `${prefix}${val}${suffix}`;
      }
    }
    return { ...row, cells };
  });
}

export function mathOperation(rows, column, operator, factor) {
  const numFactor = Number(factor);
  return rows.map((row) => {
    const cells = cloneCells(row);
    const raw = String(cells[column] ?? '');
    const num = parseFloat(raw.replace(/[^0-9.-]/g, ''));
    if (Number.isNaN(num)) return { ...row, cells };

    let result = num;
    if (operator === 'add') result = num + numFactor;
    else if (operator === 'subtract') result = num - numFactor;
    else if (operator === 'multiply') result = num * numFactor;
    else if (operator === 'divide' && numFactor !== 0) result = num / numFactor;

    cells[column] = String(Math.round(result * 100) / 100);
    return { ...row, cells };
  });
}

export function splitColumn(rows, sourceColumn, separator = ' ', targetColumns = []) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    const parts = String(cells[sourceColumn] ?? '').split(separator);
    targetColumns.forEach((col, idx) => {
      cells[col] = (parts[idx] ?? '').trim();
    });
    return { ...row, cells };
  });
}

export function mergeColumns(rows, sourceColumns, separator = ' ', targetColumn) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    cells[targetColumn] = sourceColumns
      .map((c) => String(cells[c] ?? '').trim())
      .filter(Boolean)
      .join(separator);
    return { ...row, cells };
  });
}

export function formatPattern(rows, columns, pattern) {
  return rows.map((row) => {
    const cells = cloneCells(row);
    for (const col of columns) {
      const val = String(cells[col] ?? '');
      if (pattern === 'digits_only') {
        cells[col] = val.replace(/\D+/g, '');
      } else if (pattern === 'clean_number') {
        cells[col] = val.replace(/[^0-9.-]/g, '');
      } else if (pattern === 'clean_phone') {
        cells[col] = val.replace(/[^0-9+\-()\s]/g, '').trim();
      } else if (pattern === 'remove_symbols') {
        cells[col] = val.replace(/[^a-zA-Z0-9\s]/g, '').trim();
      } else if (pattern === 'clean_url') {
        const cleaned = normalizeDomain(val);
        cells[col] = cleaned ? `https://${cleaned}` : val.trim();
      }
    }
    return { ...row, cells };
  });
}

export function deleteRowsByWhere(rows, where = []) {
  return rows.filter((row) => {
    const matches = where.every((cond) => {
      const val = String(row.cells?.[cond.column] ?? '').trim();
      const target = String(cond.value ?? '').trim().toLowerCase();
      if (cond.op === 'is_empty') return val.length === 0;
      if (cond.op === 'not_empty') return val.length > 0;
      if (cond.op === 'equals') return val.toLowerCase() === target;
      if (cond.op === 'contains') return val.toLowerCase().includes(target);
      return false;
    });
    return !matches;
  });
}
