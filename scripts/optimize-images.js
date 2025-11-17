#!/usr/bin/env node

/**
 * Image Optimization Script untuk Smart TV
 * Compress dan optimize images untuk reduce memory footprint
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ASSETS_DIR = path.join(__dirname, '../src/assets');
const OUTPUT_DIR = path.join(__dirname, '../src/assets/optimized');
const TARGET_QUALITY = 75;
const TARGET_WIDTH = 1920;

console.log('🎬 Starting Image Optimization for Smart TV...\n');

// Check if imagemin is installed
function checkDependencies() {
  const deps = ['imagemin', 'imagemin-webp', 'imagemin-mozjpeg'];
  const missing = [];

  deps.forEach(dep => {
    try {
      require.resolve(dep);
    } catch (e) {
      missing.push(dep);
    }
  });

  if (missing.length > 0) {
    console.log('⚠️  Missing dependencies. Install them with:\n');
    console.log(`npm install --save-dev ${missing.join(' ')}\n`);
    process.exit(1);
  }
}

// Create output directory
function createOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    console.log(`✅ Created output directory: ${OUTPUT_DIR}\n`);
  }
}

// Get image files
function getImageFiles() {
  if (!fs.existsSync(ASSETS_DIR)) {
    console.error(`❌ Assets directory not found: ${ASSETS_DIR}`);
    process.exit(1);
  }

  return fs.readdirSync(ASSETS_DIR)
    .filter(file => /\.(jpg|jpeg|png)$/i.test(file))
    .map(file => path.join(ASSETS_DIR, file));
}

// Calculate file size
function getFileSize(filePath) {
  const stats = fs.statSync(filePath);
  return (stats.size / 1024).toFixed(2); // KB
}

// Optimize images
async function optimizeImages(files) {
  const imagemin = require('imagemin');
  const imageminMozjpeg = require('imagemin-mozjpeg');
  const imageminWebp = require('imagemin-webp');

  console.log(`📦 Found ${files.length} images to optimize:\n`);

  let totalOriginalSize = 0;
  let totalOptimizedSize = 0;

  for (const file of files) {
    const fileName = path.basename(file);
    const fileSize = getFileSize(file);
    totalOriginalSize += parseFloat(fileSize);

    console.log(`Processing: ${fileName} (${fileSize}KB)`);

    try {
      // Optimize JPEG
      await imagemin([file], {
        destination: OUTPUT_DIR,
        plugins: [
          imageminMozjpeg({
            quality: TARGET_QUALITY,
            progressive: true,
            smooth: 100,
          })
        ]
      });

      // Convert to WebP
      await imagemin([file], {
        destination: OUTPUT_DIR,
        plugins: [
          imageminWebp({
            quality: TARGET_QUALITY,
          })
        ],
        rename: { suffix: '.webp' }
      });

      const optFile = path.join(OUTPUT_DIR, fileName);
      const webpFile = path.join(OUTPUT_DIR, fileName.replace(/\.[^/.]+$/, '.webp'));

      if (fs.existsSync(optFile)) {
        const optSize = getFileSize(optFile);
        const savings = ((1 - optSize / fileSize) * 100).toFixed(1);
        console.log(`  ✅ ${fileName}: ${fileSize}KB → ${optSize}KB (${savings}% saved)\n`);
        totalOptimizedSize += parseFloat(optSize);
      }

      if (fs.existsSync(webpFile)) {
        const webpSize = getFileSize(webpFile);
        const savings = ((1 - webpSize / fileSize) * 100).toFixed(1);
        console.log(`  ✅ ${fileName.replace(/\.[^/.]+$/, '.webp')}: ${fileSize}KB → ${webpSize}KB (${savings}% saved)\n`);
        totalOptimizedSize += parseFloat(webpSize);
      }
    } catch (err) {
      console.error(`  ❌ Error processing ${fileName}:`, err.message);
    }
  }

  return { totalOriginalSize, totalOptimizedSize };
}

// Generate optimization report
function generateReport(stats) {
  const totalSavings = (stats.totalOriginalSize - stats.totalOptimizedSize).toFixed(2);
  const savingsPercent = ((1 - stats.totalOptimizedSize / stats.totalOriginalSize) * 100).toFixed(1);

  console.log('📊 Optimization Summary:\n');
  console.log(`Total Original Size: ${stats.totalOriginalSize}KB`);
  console.log(`Total Optimized Size: ${stats.totalOptimizedSize}KB`);
  console.log(`Total Saved: ${totalSavings}KB (${savingsPercent}%)\n`);

  console.log('✅ Optimization complete!\n');
  console.log('📝 Next steps:');
  console.log('1. Review optimized images in:', OUTPUT_DIR);
  console.log('2. Replace original images if satisfied');
  console.log('3. Update image imports to use WebP format');
  console.log('4. Run npm run build to generate final bundle\n');
}

// Main execution
async function main() {
  try {
    checkDependencies();
    createOutputDir();
    
    const files = getImageFiles();
    if (files.length === 0) {
      console.log('ℹ️  No images found in assets directory\n');
      return;
    }

    const stats = await optimizeImages(files);
    generateReport(stats);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

main();
