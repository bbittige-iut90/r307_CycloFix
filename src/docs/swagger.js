const fs = require('fs');
const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');

const PARTS = ['pages.yaml', 'auth.yaml', 'account.yaml', 'password-reset.yaml', 'staff.yaml'];

function readYaml(file) {
  return YAML.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
}

function loadDocument() {
  const document = readYaml('openapi.yaml');
  document.paths = {};

  for (const part of PARTS) {
    for (const [route, operations] of Object.entries(readYaml(part).paths)) {
      if (document.paths[route]) {
        throw new Error(`${route} en double`);
      }
      document.paths[route] = operations;
    }
  }

  return document;
}

const document = loadDocument();
const router = express.Router();

router.get('/openapi.json', (req, res) => res.json(document));
router.use(swaggerUi.serve, swaggerUi.setup(document, { customSiteTitle: "Cyclo'Fix · API" }));

module.exports = router;
