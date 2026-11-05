import { LoadFromNewOk } from "./csv.js"
import {
  addPerson,
  Dispose,
} from "./case_book.js"

var stdin = process.stdin;

// without this, we would only get streams once enter is pressed
if (process.stdin.isTTY) {
  stdin.setRawMode( true );
}

async function main() {

  let fileName = "./output/new_people_ok.csv";
  let people = await LoadFromNewOk(fileName);

  console.log('new people to add:', people.length);

  for (const p of people) {
    await addPerson(p.first_name, p.last_name, p.phone, p.email);
    console.log(p.first_name, p.last_name, p.phone, p.email);
  }
  console.log('new people added.');
}

if (process.stdin.isTTY) {
  stdin.resume();
  stdin.setEncoding( 'utf8' );
}

main().then(() => {
  if (process.stdin.isTTY) {
    stdin.setRawMode(false);
  }
  Dispose();
  console.log("done.");
  process.exit(0);
})



