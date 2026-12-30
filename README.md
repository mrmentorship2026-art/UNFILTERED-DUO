# The Unfiltered Duo app

Schedule, mentorship slots and updates for mentees.

## Set up once
1. Upload `sheet/unfiltered-duo-sheet.xlsx` to Google Drive and open it as a Google Sheet. Share: anyone with the link can **view**.
2. Put the sheet ID in `docs/config.js`.
3. Repository Settings, Pages: deploy from branch `main`, folder `/docs`.
4. Repository Settings, Secrets and variables, Actions: add `KEYSTORE_B64` and `KEYSTORE_PASSWORD`. Without them only a test build is made.

## Daily use
Edit the Google Sheet. Keep the tab names and the first row unchanged.

The sheet and this repository are public: no mentee names or numbers.
