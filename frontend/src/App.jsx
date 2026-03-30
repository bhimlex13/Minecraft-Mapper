import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [seed, setSeed] = useState(localStorage.getItem('savedSeed') || '');
  const [x, setX] = useState(localStorage.getItem('savedX') || '');
  const [z, setZ] = useState(localStorage.getItem('savedZ') || '');
  const [oreType, setOreType] = useState(localStorage.getItem('savedOre') || 'diamond');
  
  const [sortBy, setSortBy] = useState('nearest'); 
  const [result, setResult] = useState(null);
  const [showResults, setShowResults] = useState(false);

  // New state to track which ores have been mined
  const [minedOres, setMinedOres] = useState([]);

  // Automatically load your mined history whenever you change the seed
  useEffect(() => {
    const savedMined = localStorage.getItem(`mined_${seed}`);
    if (savedMined) {
      setMinedOres(JSON.parse(savedMined));
    } else {
      setMinedOres([]);
    }
  }, [seed]);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    localStorage.setItem('savedSeed', seed);
    localStorage.setItem('savedX', x);
    localStorage.setItem('savedZ', z);
    localStorage.setItem('savedOre', oreType);

    try {
      const response = await axios.post('http://localhost:5000/api/map', {
        seed: seed,
        x: x,
        z: z,
        oreType: oreType
      });
      setResult(response.data);
      setShowResults(true);
    } catch (error) {
      console.error('Error fetching data:', error);
      setResult({ error: 'Failed to connect to the backend server.' });
      setShowResults(true);
    }
  };

  // Function to toggle an ore between active and mined
  const toggleMined = (ore) => {
    // We create a unique ID for each ore based on its exact coordinates
    const oreId = `${ore.x},${ore.y},${ore.z}`;
    let updatedMined;

    if (minedOres.includes(oreId)) {
      // If it is already mined, un-mine it
      updatedMined = minedOres.filter(id => id !== oreId);
    } else {
      // If it is active, add it to the mined list
      updatedMined = [...minedOres, oreId];
    }

    setMinedOres(updatedMined);
    // Save to local storage so you do not lose your progress
    localStorage.setItem(`mined_${seed}`, JSON.stringify(updatedMined));
  };

  const sortedResults = result?.diamonds ? [...result.diamonds].sort((a, b) => {
    if (sortBy === 'nearest') return a.distance - b.distance;
    if (sortBy === 'quantity') return b.veinSize - a.veinSize;
    return 0;
  }) : [];

  // Split the results into two arrays based on whether their ID is in the minedOres state
  const activeOres = sortedResults.filter(ore => !minedOres.includes(`${ore.x},${ore.y},${ore.z}`));
  const completedOres = sortedResults.filter(ore => minedOres.includes(`${ore.x},${ore.y},${ore.z}`));

  return (
    <div className="app-container">
      {!showResults ? (
        <div className="search-card">
          <h1>Minecraft Scanner</h1>
          <form onSubmit={handleSearch}>
            <div className="input-group">
              <label>Target Ore</label>
              <select value={oreType} onChange={(e) => setOreType(e.target.value)}>
                <option value="diamond">Diamond Ore</option>
                <option value="gold">Gold Ore</option>
                <option value="iron">Iron Ore</option>
                <option value="emerald">Emerald Ore</option>
              </select>
            </div>
            <div className="input-group">
              <label>World Seed</label>
              <input type="text" value={seed} onChange={(e) => setSeed(e.target.value)} required />
            </div>
            <div className="coord-group">
              <div className="input-group">
                <label>X Coordinate</label>
                <input type="number" value={x} onChange={(e) => setX(e.target.value)} required />
              </div>
              <div className="input-group">
                <label>Z Coordinate</label>
                <input type="number" value={z} onChange={(e) => setZ(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="scan-btn">Scan Area</button>
          </form>
        </div>
      ) : (
        <div className="results-container">
          <div className="results-header">
            <h2>Active Targets <span className="found-count">({activeOres.length} left)</span></h2>
            
            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                <select 
                    value={sortBy} 
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{ padding: '6px 12px', fontSize: '0.9rem', backgroundColor: '#3b285a', border: '1px solid #4a3473', color: 'white', borderRadius: '6px' }}
                >
                    <option value="nearest">Sort by: Nearest</option>
                    <option value="quantity">Sort by: Highest Quantity</option>
                </select>
                <button className="new-search-btn" onClick={() => setShowResults(false)}>
                  🔍 New Search
                </button>
            </div>
          </div>

          {result?.error ? (
            <p className="error-text">{result.error}</p>
          ) : (
             <div className="results-list">
              {/* Render Active Ores */}
              {activeOres.map((ore, index) => (
                <div key={index} className="result-card">
                  <div className="ore-badge">
                    <span className="ore-icon">🧊</span>
                    <span className="ore-multiplier">{ore.veinSize}x</span>
                  </div>
                  <div className="coordinates">
                    <span>X: {ore.x}</span>
                    <span>Y: {ore.y}</span>
                    <span>Z: {ore.z}</span>
                    <span style={{ color: '#a388cc', fontSize: '0.9rem', marginLeft: '10px' }}>
                      (~{ore.distance} blocks away)
                    </span>
                  </div>
                  <button className="action-btn" onClick={() => toggleMined(ore)}>
                    ✓ Mark Mined
                  </button>
                </div>
              ))}
              
              {activeOres.length === 0 && (
                <p>No active ores found. You either mined them all or need to search a new area!</p>
              )}

              {/* Render Mined Ores Section */}
              {completedOres.length > 0 && (
                <div className="mined-section">
                  <h3 style={{ color: '#888', marginBottom: '15px' }}>Mined Ores ({completedOres.length})</h3>
                  <div className="results-list">
                    {completedOres.map((ore, index) => (
                      <div key={`mined-${index}`} className="result-card is-mined">
                        <div className="ore-badge" style={{ backgroundColor: '#2a1f3d' }}>
                          <span className="ore-icon" style={{ opacity: 0.5 }}>🧊</span>
                          <span className="ore-multiplier" style={{ color: '#888' }}>{ore.veinSize}x</span>
                        </div>
                        <div className="coordinates" style={{ color: '#888' }}>
                          <span>X: {ore.x}</span>
                          <span>Y: {ore.y}</span>
                          <span>Z: {ore.z}</span>
                        </div>
                        <button className="action-btn mined" onClick={() => toggleMined(ore)}>
                          ↺ Undo
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;