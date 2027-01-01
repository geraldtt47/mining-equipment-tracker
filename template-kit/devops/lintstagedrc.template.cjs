const path = require('path');

module.exports = {
  '*.{js,jsx,ts,tsx}': (filenames) => {
    const repoRoot = process.cwd();
    const excludedPrefixes = [
      '.agents/',
      '.cursor/',
      'template-kit/',
    ];
    const files = filenames.filter((filePath) => {
      const relativePath = path
        .relative(repoRoot, filePath)
        .replace(/\\/g, '/');
      if (!relativePath) {
        return false;
      }
      if (relativePath.startsWith('.')) {
        return false;
      }
      return !excludedPrefixes.some((prefix) => relativePath.startsWith(prefix));
    });
    if (files.length === 0) {
      return [];
    }
    return `bunx eslint --max-warnings=0 --fix ${files.map((filePath) => JSON.stringify(filePath)).join(' ')}`;
  },
};
