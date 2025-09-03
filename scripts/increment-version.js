const fs = require('fs');
const path = require('path');

// Get the version type from command line arguments
const versionType = process.argv[2] || 'patch';

// Read the vss-extension.json file
const extensionPath = path.join(__dirname, '..', 'vss-extension.json');
const extensionData = JSON.parse(fs.readFileSync(extensionPath, 'utf8'));

// Parse current version
const currentVersion = extensionData.version;
const versionParts = currentVersion.split('.').map(Number);

// Increment version based on type
switch (versionType) {
    case 'major':
        versionParts[0]++;
        versionParts[1] = 0;
        versionParts[2] = 0;
        break;
    case 'minor':
        versionParts[1]++;
        versionParts[2] = 0;
        break;
    case 'patch':
    default:
        versionParts[2]++;
        break;
}

// Create new version string
const newVersion = versionParts.join('.');

// Update the extension data
extensionData.version = newVersion;

// Write back to file
fs.writeFileSync(extensionPath, JSON.stringify(extensionData, null, 4));

console.log(`Version updated from ${currentVersion} to ${newVersion}`);
console.log(`Extension: ${extensionData.name} (${extensionData.id})`);
