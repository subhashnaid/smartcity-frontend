// Mock data generator for filtered dashboard
export const generateColonyData = (city: string, colony: string) => {
  const baseData = [
    { waterLevel: 85, parkingAvailable: 124, drainageStatus: 'Clear', binStatus: 'Half' },
    { waterLevel: 92, parkingAvailable: 87, drainageStatus: 'Clear', binStatus: 'Empty' },
    { waterLevel: 76, parkingAvailable: 156, drainageStatus: 'Blocked', binStatus: 'Full' },
    { waterLevel: 89, parkingAvailable: 203, drainageStatus: 'Clear', binStatus: 'Half' },
    { waterLevel: 67, parkingAvailable: 178, drainageStatus: 'Clear', binStatus: 'Empty' },
    { waterLevel: 94, parkingAvailable: 92, drainageStatus: 'Blocked', binStatus: 'Full' },
    { waterLevel: 81, parkingAvailable: 145, drainageStatus: 'Clear', binStatus: 'Half' },
    { waterLevel: 73, parkingAvailable: 167, drainageStatus: 'Clear', binStatus: 'Empty' },
    { waterLevel: 88, parkingAvailable: 134, drainageStatus: 'Clear', binStatus: 'Full' },
    { waterLevel: 91, parkingAvailable: 112, drainageStatus: 'Blocked', binStatus: 'Half' }
  ];

  // Generate seeded random data based on city/colony combination
  const seed = (city + colony).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const random = (index: number) => ((seed + index * 1234567) % 100) / 100;

  return baseData.map((item, index) => {
    const variation = random(index);
    return {
      id: index + 1,
      waterTankLevel: Math.max(20, Math.min(95, Math.round(item.waterLevel + (variation - 0.5) * 20))),
      parkingSlotsAvailable: Math.max(20, Math.min(250, Math.round(item.parkingAvailable + (variation - 0.5) * 60))),
      drainageStatus: random(index + 1) > 0.2 ? 'Clear' : 'Blocked',
      binStatus: ['Empty', 'Half', 'Full'][Math.floor(random(index + 2) * 3)],
      location: `${colony} - Zone ${index + 1}`,
      city,
      colony
    };
  }).slice(0, 5);
};

export const aggregateColonyStats = (colonyData: any[]) => {
  const avgWaterLevel = Math.round(colonyData.reduce((sum, item) => sum + item.waterTankLevel, 0) / colonyData.length);
  const totalParking = colonyData.reduce((sum, item) => sum + item.parkingSlotsAvailable, 0);
  const blockedDrainage = colonyData.filter(item => item.drainageStatus === 'Blocked').length;
  const fullBins = colonyData.filter(item => item.binStatus === 'Full').length;
  const halfBins = colonyData.filter(item => item.binStatus === 'Half').length;

  return {
    waterTank: {
      value: `${colonyData.length}/4`,
      currentLevel: avgWaterLevel,
      alerts: avgWaterLevel < 30 ? 1 : 0,
      status: avgWaterLevel > 80 ? 'operational' : avgWaterLevel > 50 ? 'warning' : 'critical'
    },
    parking: {
      value: totalParking.toString(),
      currentLevel: Math.round((totalParking / (colonyData.length * 250)) * 100),
      alerts: 0,
      status: 'active'
    },
    drainage: {
      value: `${colonyData.length - blockedDrainage}/${colonyData.length}`,
      currentLevel: Math.round(((colonyData.length - blockedDrainage) / colonyData.length) * 100),
      alerts: blockedDrainage,
      status: blockedDrainage > 2 ? 'critical' : blockedDrainage > 0 ? 'warning' : 'operational'
    },
    bins: {
      value: `${colonyData.length}/4`,
      currentLevel: Math.round(((colonyData.length - fullBins) / colonyData.length) * 100),
      alerts: fullBins,
      status: fullBins > 2 ? 'critical' : fullBins > 0 ? 'warning' : 'efficient'
    }
  };
};