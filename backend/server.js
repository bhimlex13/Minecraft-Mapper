const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Improved FNV 1a Hash Function for much better coordinate randomization
function seededRandom(seed, x, z, salt = "") {
    const str = seed.toString() + salt + x.toString() + z.toString();
    let hash = 2166136261; 
    for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 16777619); 
    }
    // Normalize to a clean decimal between 0 and 1
    return (hash >>> 0) / 4294967296;
}

function scanForOres(seed, startX, startZ, oreType) {
    const ores = [];
    const radius = 64; 

    // Base parameters for Diamond
    let chance = 0.015; 
    let minY = -64;
    let maxY = 16;
    let maxVeinSize = 8; // Standard max size is now properly 8

    if (oreType === 'gold') {
        chance = 0.03;
        minY = -64;
        maxY = 32;
        maxVeinSize = 9;
    } else if (oreType === 'iron') {
        chance = 0.08;
        minY = -32;
        maxY = 64;
        maxVeinSize = 10;
    } else if (oreType === 'emerald') {
        chance = 0.01;
        minY = -16;
        maxY = 320;
        maxVeinSize = 3;
    }

    for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
            const currentX = startX + dx;
            const currentZ = startZ + dz;
            
            // Determine if an ore spawns here at all
            const randomValue = seededRandom(seed, currentX, currentZ, "spawn");

            if (randomValue < chance) {
                const yRange = maxY - minY;
                const yLevel = Math.floor(seededRandom(seed, currentX, currentZ, "yLevel") * yRange) + minY;
                
                const distance = Math.round(Math.sqrt(Math.pow(dx, 2) + Math.pow(dz, 2)));
                
                // Generate a separate random number just for the vein size
                const sizeRandom = seededRandom(seed, currentX, currentZ, "size");
                
                // Calculate standard size
                let calculatedVeinSize = Math.floor(sizeRandom * maxVeinSize) + 1;
                
                // 5% chance for a rare massive diamond vein up to 12
                if (oreType === 'diamond' && sizeRandom > 0.95) {
                    calculatedVeinSize = Math.floor(sizeRandom * 12) + 1; 
                }

                ores.push({
                    x: currentX,
                    y: yLevel,
                    z: currentZ,
                    distance: distance,
                    veinSize: calculatedVeinSize
                });
            }
        }
    }
    return ores;
}

app.post('/api/map', (req, res) => {
    const { seed, x, z, oreType } = req.body;
    
    const startX = parseInt(x);
    const startZ = parseInt(z);

    if (!seed || isNaN(startX) || isNaN(startZ)) {
        return res.status(400).json({ success: false, error: 'Invalid input parameters.' });
    }

    const foundOres = scanForOres(seed, startX, startZ, oreType || 'diamond');

    res.json({ 
        success: true, 
        message: `Scanned a 64 block radius around X:${startX}, Z:${startZ}.`,
        totalFound: foundOres.length,
        diamonds: foundOres 
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});