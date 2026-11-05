import { URLSearchParams } from "url"
import axios from "axios"

const clientId = process.env.CLIENT_ID || '34e0qojj1arsjaon3rgng726pi';
const clientSecret = process.env.CLIENT_SECRET;
const callbackUrl = 'https://cbp-thecirclewa-prod.auth.us-east-1.amazoncognito.com';
const SERVER = "https://api.casebook.net";
const SIZE = 250

let token_value = null
let token_type;
let token_timeout;

async function send(method, path, params, body) {
  let p
  if (token_value == null) { 
    p = new URLSearchParams();
    p.append('client_id', clientId);
    p.append('client_secret', clientSecret);
    p.append('grant_type', 'client_credentials');

    const authenticationResponse = await axios({
      url: callbackUrl + '/oauth2/token',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      method: 'post',
      data: p,
    });

    token_value = authenticationResponse.data.access_token;
    token_type = authenticationResponse.data.token_type;
    token_timeout = setTimeout(() => { 
      token_value = null;
      token_timeout = null;
    }, (authenticationResponse.data.expires_in - 10) * 1000)
  }

  if (params == null) {
    p = "";
  } else {
    p = "?" + params
  }
  return await axios({
    method,
    url: SERVER + path + p,
    headers: {
      'Authorization': `${token_type} ${token_value}`.toString('base64'),
      'Content-Type': 'application/vnd.api+json',
    },
    data: body,
  });
}

export async function PeopleGetByID(type, id) {
  return await send("GET", `/people/${type}/${id}`)
}


export async function PeopleGetByPage(type, page) {
  return await send("GET", `/people/${type}`, `page[number]=${page}&page[size]=${SIZE}`);
}

async function Get(path, params) {
  return (await send("GET", path, params)).data;
}

export async function PeopleGetAll() {
  let page = 1;
  let all = [];
  while (true) {
    const people = await PeopleGetByPage('people', page);
    if (people.data.data.length == 0) {
      break;
    }
    for (const p of people.data.data) {
      const person = {
        id: p.id,
        ...p.attributes,
        ...p.relationships,
      };
      all.push(person);
    }
    page++;
  }
  return all;
}

export async function PhonesGetAll() {
  let page = 1;
  let all = [];
  while (true) {
    const phones = await PeopleGetByPage('phones', page);
    if (phones.data.data.length == 0) {
      break;
    }
    all = all.concat(phones.data.data);
    page++;
  }
  return all;
}

export async function EmailsGetAll() {
  let page = 1;
  let all = [];
  while (true) {
    const emails = await PeopleGetByPage('people_emails', page);
    if (emails.data.data.length == 0) {
      break;
    }
    all = all.concat(emails.data.data);
    page++;
  }
  return all;
}

export async function LocationsGetAll() {
  let page = 1;
  let all = [];
  while (true) {
    const locations = await PeopleGetByPage('locations', page);
    if (locations.data.data.length == 0) {
      break;
    }
    all = all.concat(locations.data.data);
    page++;
  }
  return all;
}

export async function getPhoneTypes() {
  let page = 1;
  let all = [];
  while (true) {
    const types = await PeopleGetByPage('phone_types', page);
    if (types.data.data.length == 0) {
      break;
    }
    all = all.concat(types.data.data);
    page++;
  }
  return all;
}

export async function getEmailTypes() {
  let page = 1;
  let all = [];
  while (true) {
    const types = await PeopleGetByPage('email_types', page);
    if (types.data.data.length == 0) {
      break;
    }
    all = all.concat(types.data.data);
    page++;
  }
  return all;
}

async function addPersonOnly(firstName, lastName) {
  const person = {
    data: {
      type: 'people',
      attributes: {
        first_name: firstName,
        last_name: lastName,
      },
    },
  };
  return await send('POST', '/people/people', null, person);
}

async function addPhone(personId, phoneNumber) {
  const phoneTypes = await getPhoneTypes();
  const phoneType = phoneTypes.find(t => t.attributes.name.toLowerCase() === 'mobile') || phoneTypes[0];

  const phone = {
    data: {
      type: 'phones',
      attributes: {
        number: phoneNumber,
      },
      relationships: {
        person: {
          data: {
            id: personId,
            type: 'people',
          },
        },
        phone_type: {
          data: {
            id: phoneType.id,
            type: 'phone_types',
          },
        },
      },
    },
  };
  return await send('POST', '/people/phones', null, phone);
}

async function addEmail(personId, emailAddress) {
  const emailTypes = await getEmailTypes();
  const emailType = emailTypes.find(t => t.attributes.name.toLowerCase() === 'personal') || emailTypes[0];

  const email = {
    data: {
      type: 'people_emails',
      attributes: {
        email: emailAddress,
      },
      relationships: {
        person: {
          data: {
            id: personId,
            type: 'people',
          },
        },
        email_type: {
          data: {
            id: emailType.id,
            type: 'email_types',
          },
        },
      },
    },
  };
  return await send('POST', '/people/people_emails', null, email);
}

export async function addPerson(firstName, lastName, phone, email) {
  const personResponse = await addPersonOnly(firstName, lastName);
  const personId = personResponse.data.data.id;

  if (phone) {
    await addPhone(personId, phone);
  }
  if (email) {
    await addEmail(personId, email);
  }

  return personResponse;
}

export function Dispose() {
  if (token_timeout != null) {
    clearTimeout(token_timeout);
    token_timeout = null;
  }
}
