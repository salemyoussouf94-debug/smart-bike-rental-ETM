function distanceKm(latitude1, longitude1, latitude2, longitude2) {
  const coordinates = [
    latitude1,
    longitude1,
    latitude2,
    longitude2
  ];

  if (coordinates.some(value => value === null || value === undefined)) {
    return 0;
  }

  const [lat1, lon1, lat2, lon2] = coordinates.map(Number);

  if (
    ![lat1, lon1, lat2, lon2].every(Number.isFinite) ||
    Math.abs(lat1) > 90 ||
    Math.abs(lat2) > 90 ||
    Math.abs(lon1) > 180 ||
    Math.abs(lon2) > 180
  ) {
    throw new Error('Invalid coordinates for distance calculation');
  }

  const radians = degrees => degrees * Math.PI / 180;

  const latitudeDifference = radians(lat2 - lat1);
  const longitudeDifference = radians(lon2 - lon1);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(lat1)) *
      Math.cos(radians(lat2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

function estimateRideMetrics(distance) {
  const co2Factor = Number(process.env.CO2_SAVED_G_PER_KM);
  const calorieFactor = Number(process.env.CALORIES_PER_KM);

  if (
    !Number.isFinite(distance) ||
    distance < 0 ||
    !Number.isFinite(co2Factor) ||
    co2Factor < 0 ||
    !Number.isFinite(calorieFactor) ||
    calorieFactor < 0
  ) {
    throw new Error('Invalid ride metric configuration');
  }

  return {
    distance_km: Number(distance.toFixed(3)),
    co2_saved_g: Number((distance * co2Factor).toFixed(2)),
    calories_burned: Number((distance * calorieFactor).toFixed(2))
  };
}

module.exports = {
  distanceKm,
  estimateRideMetrics
};