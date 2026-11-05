import fs from 'fs';
import csv from 'csv-parser';
import stripBom from 'strip-bom-stream';
import { NormalizeEmail, NormalizeAddress, NormalizeFullName, NormalizePhone } from './utils.js';

/**
 * This function reads a CSV file, parses it, and returns an array of objects.
 * Each object represents a row in the CSV, with keys corresponding to the header columns.
 *
 * @param {string} filePath - The path to the CSV file.
 * @returns {Promise<Array<object>>} - A promise that resolves to an array of objects representing the CSV data.
 * @throws {Error} - Throws an error if there's an issue reading or parsing the CSV.
 */
async function readAndParseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    let row = 1;
    fs.createReadStream(filePath)
      .pipe(stripBom())
      .pipe(csv())
      .on('data', (data) => {
        data.row = row++;
        results.push(data)
      })
      .on('end', () => {
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

export async function LoadFromWix(filePath = 'contacts.csv') {
  try {
    
    const contacts = await readAndParseCSV(filePath);
    console.log(`Successfully read and parsed ${contacts.length} contacts.`);
    return contacts.map(c => {
        const p = {
            row: c.row,
            first_name: (c['First Name'] || '').trim(),
            last_name: (c['Last Name'] || '').trim(),
            emails: [],
            phones: [],
            addresses: [],
            language: (c['Language'] || '').trim(),
        }
        p.full_name  = NormalizeFullName(p.first_name, p.last_name)
        for (let j = 1; j <= 6; j++) {
            const email = (c[`Email ${j}`] || '').trim()
            if (email) {
                p.emails.push(NormalizeEmail(email))
            }
        }
        for (let j = 1; j <= 6; j++) {
            const pn = (c[`Phone ${j}`] || '').trim()
            if (pn) {
                p.phones.push(NormalizePhone(pn))
            }
        }
        for (let j = 1; j <= 2; j++) {
            const address = NormalizeAddress(
                c[`Address ${j} - Type`],
                c[`Address ${j} - Street`],
                c[`Address ${j} - City`],
                c[`Address ${j} - State/Region`],
                c[`Address ${j} - Zip`],
                c[`Address ${j} - Country`]
            );
            if (Object.values(address).some(field => field !== '')) {
                p.addresses.push(address);
            }
        }
        return p;
    });
  } catch (error) {
    console.error('Error processing CSV:', error);
  }
}

export async function LoadFromNewOk(filePath = './output/new_people_ok.csv') {
  try {
    const contacts = await readAndParseCSV(filePath);
    console.log(`Successfully read and parsed ${contacts.length} contacts.`);
    return contacts;
  } catch (error) {
    console.error('Error processing CSV:', error);
  }
}
