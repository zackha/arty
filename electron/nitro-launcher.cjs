const { pathToFileURL } = require("node:url");

const serverEntry = process.env.RAYSDESK_SERVER_ENTRY;

if (!serverEntry) {
  console.error("Missing RAYSDESK_SERVER_ENTRY");
  process.exit(1);
}

import(pathToFileURL(serverEntry).href).catch((error) => {
  console.error(error);
  process.exit(1);
});
