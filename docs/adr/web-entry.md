# Keep one private web entry contract

Accepted for web deployment.

Run as the owner with access limited to the owner. Both direct deployment and the Drive release starter must use the same page initialization and server entry. Direct deployment uses doGet with Index. The starter loads the package and calls appPage_. The client calls api(name, args) in either case.

Load the permitted school-year data with the page to avoid a second round trip. Hold edits as drafts and save only changed rows. The server remains responsible for filtering protected fields: everything in CLIENT_HIDDEN (Phone, Personal Email, District Student ID and Employee Number) stays on the server, and the page sees an ID only as its last two digits (••12). Keep release history in the changelog and the current version in APP_VERSION.
