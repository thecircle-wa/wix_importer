# Wix Importer

## Project Overview

This project is a Node.js application designed to import contacts from a CSV file into the Case Book system. It reads contact data from a specified CSV file, normalizes the data, compares it against the existing database to avoid duplicates, and then uses the Case Book REST API to create records for new people, including their phone numbers and email addresses.

---

## Building and Running

### 1. Environment Configuration

Because the application connects to the Case Book REST API using OAuth 2.0, it requires valid credentials. You must export the following two environment variables before running the application:

*   `CLIENT_ID`
*   `CLIENT_SECRET`

*(Note: This project does not use a `.env` file; these variables must be provided directly in your environment when executing the scripts).*

### 2. Setup

This project requires Node.js version 22. We recommend using [nvm (Node Version Manager)](https://github.com/nvm-sh/nvm) to manage your Node.js versions.

**Installing nvm:**
If you do not have nvm installed, you can install it by running the following curl command in your terminal:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
```

*(Note: After installing, you may need to close and reopen your terminal, or source your profile file as instructed by the nvm installer).*

**Installing Node.js and Project Dependencies:**
Once nvm is installed, use it to install the required Node.js version, activate it, and install the project's dependencies:

```bash
nvm install 22
nvm use 22
npm install
```

### 3. Running the Application

The import process is divided into two distinct steps. Both scripts run non-interactively from start to finish.

**Step A: Load and filter data**
To load the CSV, compare it against the database, and generate the output files, run:
```bash
npm run load [path/to/your/contacts.csv]
```
If no file path is provided, it will default to `contacts.csv` in the root directory. This command will create an `output/` directory with the filtered lists (see *Generated Output Files* below).

**Console Output:** During execution, `load.js` prints a detailed summary to the console (`stdout`). It shows the number of contacts parsed from the CSV, the totals fetched from Case Book (people, phones, emails), how many existing duplicates were found (by name, phone, or email), and finally, the net amount of "new people" saved to the `output/` directory.

**Step B: Add new contacts**
After reviewing the output from the previous step, to upload the new, validated contacts to Case Book, run:
```bash
npm run add
```
*Note: This command does not require arguments. It automatically reads from the `./output/new_people_ok.csv` file generated in Step A.*

**Console Output:** `add.js` does not generate any local files. Instead, it iterates through the parsed CSV and makes HTTP POST requests to Case Book. It prints the total number of people it plans to add, and then logs the first name, last name, phone, and email of each person to the console as they are successfully processed.

---

## Data Specifications

### Expected CSV Format (Input)

The application expects the input CSV file (e.g., `contacts.csv`) to contain specific column headers. Any additional columns will be ignored. The expected headers are:

*   **`First Name`**: The person's given name.
*   **`Last Name`**: The person's family name.
*   **`Language`**: The preferred language of the contact.
*   **Emails**: Up to 6 email addresses, using headers: `Email 1`, `Email 2`, `Email 3`, `Email 4`, `Email 5`, `Email 6`.
*   **Phones**: Up to 6 phone numbers, using headers: `Phone 1`, `Phone 2`, `Phone 3`, `Phone 4`, `Phone 5`, `Phone 6`.
*   **Addresses**: Up to 2 addresses, with each address split into the following columns (replace `X` with `1` or `2`):
    *   `Address X - Type`
    *   `Address X - Street`
    *   `Address X - City`
    *   `Address X - State/Region`
    *   `Address X - Zip`
    *   `Address X - Country`

### Generated Output Files (Output)

During the **Load and filter data** step (`npm run load`), the script evaluates the input CSV against the existing database to prevent duplicates. It matches records based on Full Name, Phone, or Email. Any contacts that already exist in Case Book are discarded. 

The remaining contacts are placed in an `output/` directory in three CSV files. They all share the `new_people_` prefix to signify that they represent **only the net-new contacts** that do not currently exist in the system.

All three files share the exact same format and headers: `first_name,last_name,phone,email`. Note that currently only the first phone and first email are exported for each contact.

*   **`output/new_people_ok.csv`**: Contains contacts that have at least a partial name (first or last) AND at least one piece of contact information (phone or email). These are the contacts ready to be imported in the next step.
*   **`output/new_people_missing_name.csv`**: Contains contacts that lack both a first name and a last name. These are skipped during the import step and require manual review.
*   **`output/new_people_missing_contact_info.csv`**: Contains contacts that have a name but lack both a phone number and an email address. These are also skipped during the import step and require manual review.

---

## Technical Details

### Code Structure

*   `load.js`: The first step of the import process. It reads the CSV file, connects to Case Book to fetch existing contacts, compares them to identify new people, and outputs the filtered results into CSV files inside the `output/` directory (e.g., `new_people_ok.csv`).
*   `add.js`: The second step of the import process. It reads the `output/new_people_ok.csv` file generated by `load.js` and uploads these new contacts to Case Book using the REST API.
*   `csv.js`: Handles reading and parsing CSV files. It uses the `csv-parser` library and normalizes the data using functions from `utils.js`.
*   `case_book.js`: Contains all the logic for interacting with the Case Book REST API. This includes handling authentication (OAuth 2.0) and providing functions to add and retrieve people, phones, and emails.
*   `utils.js`: A collection of utility functions for normalizing data such as phone numbers, email addresses, names, and addresses to ensure consistency.

### Development Conventions

#### APIs
The project uses the Casebook People API to manage people data. The OpenAPI specification for this API can be found in the file `casebook-cbp-people-api-2.0-oas3-unresolved.json`.

#### Testing
There are currently no tests defined for this project. The `test` script in `package.json` is a placeholder.