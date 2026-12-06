const path = require('path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env')
});

const bikeId = process.argv[2];
const baseUrl = (
  process.env.API_BASE_URL || 'http://localhost:3001'
).replace(/\/+$/, '');

if (!/^[1-9]\d*$/.test(bikeId || '') || Number(bikeId) > 2147483647) {
  console.error('Usage: node scripts/device-client.js <bikeId>');
  process.exit(1);
}

if (!process.env.DEVICE_KEY) {
  console.error('DEVICE_KEY is missing from .env');
  process.exit(1);
}

let stopped = false;
let previousState;

process.on('SIGINT', () => {
  stopped = true;
  console.log('\nStopping simulated device...');
});

async function pollLockStatus() {
  const response = await fetch(
    `${baseUrl}/api/bikes/${bikeId}/lock-status`,
    {
      headers: {
        'x-device-key': process.env.DEVICE_KEY
      },
      signal: AbortSignal.timeout(5000)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const message = data.error?.message || 'Request failed';
    throw new Error(`HTTP ${response.status}: ${message}`);
  }

  const bike = data.bike;

  if (!bike || typeof bike.is_locked !== 'boolean') {
    throw new Error('Invalid lock-status response');
  }

  const state = bike.is_locked ? 'locked' : 'unlocked';

  console.log(
    `[${new Date().toISOString()}] Bike ${bikeId}: ${state}`
  );

  if (state !== previousState) {
    console.log(
      `SIMULATED ACTUATOR: ${bike.is_locked ? 'LOCK' : 'UNLOCK'}`
    );

    previousState = state;
  }
}

async function main() {
  console.log(`Simulated device started for bike ${bikeId}`);
  console.log('Polling every 3 seconds. Press Ctrl+C to stop.');

  while (!stopped) {
    try {
      await pollLockStatus();
    } catch (error) {
      console.error(error.message);
    }

    if (!stopped) {
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});