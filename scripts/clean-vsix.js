const fs = require('fs');
const path = require('path');

// Get the directory path
const rootDir = path.join(__dirname, '..');

try {
    // Read all files in the root directory
    const files = fs.readdirSync(rootDir);
    
    // Filter for .vsix files
    const vsixFiles = files.filter(file => file.endsWith('.vsix'));
    
    if (vsixFiles.length === 0) {
        console.log('No .vsix files found to clean.');
        return;
    }

    // Delete each .vsix file
    vsixFiles.forEach(file => {
        const filePath = path.join(rootDir, file);
        try {
            fs.unlinkSync(filePath);
            console.log(`Deleted: ${file}`);
        } catch (err) {
            console.warn(`Failed to delete ${file}: ${err.message}`);
        }
    });

    console.log(`Cleaned ${vsixFiles.length} .vsix file(s).`);
} catch (err) {
    console.error('Error during cleanup:', err.message);
}
