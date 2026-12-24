// where the tests put their pictures, and where the page in one file is
const path = require('path'),
  { pathToFileURL } = require('url');
exports.OUT = path.join(__dirname, '../out/');
exports.ONE = pathToFileURL(exports.OUT + 'one.html').href;
