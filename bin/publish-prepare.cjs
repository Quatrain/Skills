const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const rootDir = process.cwd();

const packageDirs = [];

const getDirs = (src) => {
  const fullPath = path.join(rootDir, src);
  if (fs.existsSync(fullPath)) {
    return fs.readdirSync(fullPath)
      .map(name => path.join(src, name))
      .filter(p => fs.statSync(path.join(rootDir, p)).isDirectory() && fs.existsSync(path.join(rootDir, p, 'package.json')));
  }
  return [];
};

packageDirs.push(...getDirs('packages'));
packageDirs.push(...getDirs('actions'));

console.log(`[PREPARE] Found ${packageDirs.length} packages to prepare for CI:`, packageDirs);

// Helper to find local package version by name
function findLocalPackageVersion(name) {
  const searchPaths = [
    path.resolve(rootDir, '../Core/packages'),
    path.resolve(rootDir, './packages'),
    path.resolve(rootDir, './actions')
  ];

  for (const searchPath of searchPaths) {
    if (fs.existsSync(searchPath)) {
      const dirs = fs.readdirSync(searchPath);
      for (const dir of dirs) {
        const pkgJsonPath = path.join(searchPath, dir, 'package.json');
        if (fs.existsSync(pkgJsonPath)) {
          const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
          if (pkgJson.name === name) {
            return pkgJson.version;
          }
        }
      }
    }
  }
  return null;
}

for (const pkgDir of packageDirs) {
  const pkgPath = path.join(rootDir, pkgDir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

  console.log(`[PREPARE] Resolving workspace dependencies for ${pkg.name} in CI install...`);

  // Remove workspaces if any (shouldn't have any at sub-package level anyway)
  delete pkg.workspaces;

  let changed = false;
  for (const depType of ['dependencies', 'devDependencies', 'peerDependencies']) {
    if (pkg[depType]) {
      for (const [name, val] of Object.entries(pkg[depType])) {
        if (typeof val === 'string' && (val === 'workspace:*' || val.startsWith('workspace:'))) {
          try {
            // Query the version from the registry
            console.log(`[PREPARE] Querying registry version for ${name}...`);
            const latestVersion = execSync(`npm view ${name} version`, { encoding: 'utf8' }).trim();
            pkg[depType][name] = `^${latestVersion}`;
            console.log(`[PREPARE] Resolved ${name} dependency to ^${latestVersion}`);
            changed = true;
          } catch (err) {
            console.warn(`[WARNING] Failed to resolve version for ${name} from registry: ${err.message}`);
            
            // Try local workspace fallback
            const localVersion = findLocalPackageVersion(name);
            if (localVersion) {
              pkg[depType][name] = `^${localVersion}`;
              console.log(`[PREPARE] Resolved ${name} from local workspaces to ^${localVersion}`);
              changed = true;
            } else {
              // Fallback to '*'
              pkg[depType][name] = '*';
              console.log(`[PREPARE] Fallback resolved ${name} dependency to *`);
              changed = true;
            }
          }
        }
      }
    }
  }

  if (changed) {
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
    console.log(`[PREPARE] package.json for ${pkg.name} updated successfully.`);
  } else {
    console.log(`[PREPARE] No changes made to package.json for ${pkg.name}.`);
  }
}
