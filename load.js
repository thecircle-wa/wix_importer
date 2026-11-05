import _ from "lodash";
import { rm, mkdir, writeFile, appendFile } from "fs/promises";
import { extname } from "path"
import { LoadFromWix } from "./csv.js"
import {
  Dispose,
  PeopleGetAll,
  PhonesGetAll,
  EmailsGetAll,
} from "./case_book.js"

var stdin = process.stdin;

// without this, we would only get streams once enter is pressed
if (process.stdin.isTTY) {
  stdin.setRawMode( true );
}

import { NormalizeEmail, NormalizeFullName, NormalizePhone } from "./utils.js";

async function main() {
  await setup();

  let fileName = process.argv[2] || "contacts.csv";
  console.log(fileName, extname(fileName))
  let peopleFromSource = await LoadFromWix(fileName);

  console.log('source:');
  console.log('  people', peopleFromSource.length);

  console.log('casebook:');

  const peopleFromCB = await PeopleGetAll();
  console.log('  people', peopleFromCB.length);

  const phones = await PhonesGetAll();
  console.log('  phones', phones.length);

  const emails = await EmailsGetAll();
  console.log('  emails', emails.length);

  
  for (const p of peopleFromCB) {
    p.full_name = NormalizeFullName(p.first_name, p.last_name);
    p.phones = phones.filter(phone => phone.relationships.person.data && phone.relationships.person.data.id === p.id).map(phone => NormalizePhone(phone.attributes.number));
    p.emails = emails.filter(email => email.relationships.person.data && email.relationships.person.data.id === p.id).map(email => NormalizeEmail(email.attributes.email));
  }
    
  const existingByFullName = _.uniqBy(peopleFromSource.map(p => {
    const p2 = peopleFromCB.find(p2 => p2.full_name === p.full_name);
    if (p2) {
      return { id: p2.id, row: p.row, full_name: p.full_name };
    }
    return null;
  }).filter(p => p), 'full_name');
  console.log('existing by full name', existingByFullName.length);

  const existingByPhone = _.uniqBy(peopleFromSource.map(p => {
    const p2 = peopleFromCB.find(p2 => p2.phones.some(phone => p.phones.includes(phone)));
    if (p2) {
      return { id: p2.id, row: p.row, phones: p.phones };
    }
    return null;
  }).filter(p => p), p => p.phones.join());
  console.log('existing by phone', existingByPhone.length);

  const existingByEmail = _.uniqBy(peopleFromSource.map(p => {
    const p2 = peopleFromCB.find(p2 => p2.emails.some(email => p.emails.includes(email)));
    if (p2) {
      return { id: p2.id, row: p.row, emails: p.emails };
    }
    return null;
  }).filter(p => p), p => p.emails.join());
  console.log('existing by email', existingByEmail.length);

  const newPeople = peopleFromSource.filter(p => {
    return !peopleFromCB.find(p2 => {
      return p2.full_name === p.full_name ||
      p2.phones.some(phone => p.phones.includes(phone)) ||
      p2.emails.some(email => p.emails.includes(email));
    });
  });

  console.log('new people', newPeople.length);
  
  for (const p of newPeople) {
    if (!p.first_name && !p.last_name) {
      await appendFile("./output/new_people_missing_name.csv", new_people_line(p));    
    } else if (p.phones.length == 0 && p.emails.length == 0) {
      await appendFile("./output/new_people_missing_contact_info.csv", new_people_line(p));
    } else {
      await appendFile("./output/new_people_ok.csv", new_people_line(p));
    }
  }
  console.log('new people validated.');
}

function new_people_line(p) {
  return `${p.first_name || ''},${p.last_name || ''},${p.phones[0] || ''},${p.emails[0] || ''}\n`;
}

if (process.stdin.isTTY) {
  stdin.resume();
  stdin.setEncoding( 'utf8' );
}

async function setup() {
  try {
    await rm("./output", { recursive: true, force: true});
    await mkdir("./output");
    await writeFile("./output/new_people_ok.csv", "first_name,last_name,phone,email\n");
    await writeFile("./output/new_people_missing_name.csv", "first_name,last_name,phone,email\n");
    await writeFile("./output/new_people_missing_contact_info.csv", "first_name,last_name,phone,email\n");
  } catch(err) {
    // ignore error
  }
}

main().then(() => {
  if (process.stdin.isTTY) {
    stdin.setRawMode(false);
  }
  Dispose();
  console.log("done.");
  process.exit(0);
})



