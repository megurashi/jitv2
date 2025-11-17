#!/usr/bin/env node

/**
 * Bundle Size Analyzer untuk Smart TV Optimization
 * Monitor dan analyze bundle size untuk ensure memory efficiency
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const DIST_DIR = path.join(__dirname, '../dist');
const THRESHOLD_MB = 1; // Warning threshold: 1MB

function getFileSize(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return stats.size;
  } catch {
    return 0;
  }
}

function getGzipSize(filePath) {
  try {
    const content = fs.readFileSync(filePath);
    const gzipped = zlib.gzipSync(content);
    return gzipped.length;
  } catch {
    return 0;
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getFileType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (['.js', '.mjs'].includes(ext)) return 'js';
  if (['.css'].includes(ext)) return 'css';
  if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(ext)) return 'image';
  return 'other';
}

function initReport() {
  return {
    totalSize: 0,
    totalGzipSize: 0,
    fileCount: 0,
    files: [],
    jsSize: 0,
    cssSize: 0,
    imageSize: 0,
    otherSize: 0,
  };
}

function analyzeDirectory(dir, baseDir, report) {
  if (!fs.existsSync(dir)) {
    console.error(`❌ Directory not found: ${dir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stats = fs.statSync(filePath);

    if (stats.isDirectory()) {
      // Skip certain directories
      if (['.', 'node_modules', '.git', '.astro'].includes(file)) continue;
      analyzeDirectory(filePath, baseDir, report);
    } else if (stats.isFile()) {
      const relativePath = path.relative(baseDir, filePath);
      const size = getFileSize(filePath);
      const gzipSize = getGzipSize(filePath);
      const fileType = getFileType(filePath);

      report.totalSize += size;
      report.totalGzipSize += gzipSize;
      report.fileCount++;

      // Categorize by type
      switch (fileType) {
        case 'js':
          report.jsSize += size;
          break;
        case 'css':
          report.cssSize += size;
          break;
        case 'image':
          report.imageSize += size;
          break;
        default:
          report.otherSize += size;
      }

      report.files.push({
        name: relativePath.replace(/\\\\/g, '/'),
        size: size,
        gzipSize: gzipSize,
        sizeKB: formatBytes(size),
        gzipKB: formatBytes(gzipSize),
      });
    }
  }

  return report;
}

function generateReport(report) {
  console.log('\n📊 Bundle Size Analysis Report\n');
  console.log('='.repeat(80));

  // Summary
  console.log('\n📈 Total Bundle Size:\n');
  console.log(`  Uncompressed: ${formatBytes(report.totalSize)}`);
  console.log(`  Gzip (estimate): ${formatBytes(report.totalGzipSize)}`);
  console.log(`  File Count: ${report.fileCount}\n`);

  // Breakdown by type
  console.log('📁 Breakdown by Type:\n');
  console.log(`  JavaScript:  ${formatBytes(report.jsSize)} (${((report.jsSize / report.totalSize) * 100).toFixed(1)}%)`);
  console.log(`  CSS:         ${formatBytes(report.cssSize)} (${((report.cssSize / report.totalSize) * 100).toFixed(1)}%)`);
  console.log(`  Images:      ${formatBytes(report.imageSize)} (${((report.imageSize / report.totalSize) * 100).toFixed(1)}%)`);
  console.log(`  Other:       ${formatBytes(report.otherSize)} (${((report.otherSize / report.totalSize) * 100).toFixed(1)}%)\n`);

  // Largest files
  console.log('📦 Top 10 Largest Files:\n');
  const sorted = report.files
    .sort((a, b) => b.size - a.size)
    .slice(0, 10);

  sorted.forEach((file, idx) => {
    const gzipSavings = (((file.size - file.gzipSize) / file.size) * 100).toFixed(1);
    console.log(`  ${idx + 1}. ${file.name}`);
    console.log(`     Size: ${file.sizeKB} (gzip: ${file.gzipKB}, -${gzipSavings}%)`);
  });

  // Warnings
  console.log('\n⚠️  Analysis & Recommendations:\n');

  if (report.totalSize / (1024 * 1024) > THRESHOLD_MB) {
    console.log(`  ⚠️  Bundle size exceeds ${THRESHOLD_MB}MB for Smart TV deployment!`);
    console.log(`     Consider: Splitting code, removing unused dependencies, optimizing images\n`);
  } else {
    console.log(`  ✅ Bundle size is within Smart TV limits (<${THRESHOLD_MB}MB)\n`);
  }

  if (report.jsSize > report.totalSize * 0.4) {
    console.log(`  ⚠️  JavaScript is ${((report.jsSize / report.totalSize) * 100).toFixed(1)}% of bundle`);
    console.log(`     Consider: Tree-shaking, code splitting, removing unused libraries\n`);
  }

  if (report.imageSize > report.totalSize * 0.6) {
    console.log(`  ⚠️  Images are ${((report.imageSize / report.totalSize) * 100).toFixed(1)}% of bundle`);
    console.log(`     Consider: WebP conversion, compression, lazy loading\n`);
  }

  console.log('='.repeat(80) + '\n');
}

function main() {
  console.log('🔍 Analyzing bundle size...\n');

  const report = analyzeDirectory(DIST_DIR, DIST_DIR, initReport());
  generateReport(report);

  // Export to JSON
  const reportPath = path.join(DIST_DIR, 'bundle-analysis.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`📄 Detailed report saved to: ${reportPath}\n`);
}

main();
