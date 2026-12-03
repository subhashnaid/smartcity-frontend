export interface WaterTankAlertInput {
  currentLevel: number;
  leak?: boolean;
  overflow?: boolean;
  temperature: number;
  batteryPercentage: number;
  tiltTamper?: { status?: string };
  status: string;
}

export interface SmartBinAlertInput {
  currentLevel: number;
  fireAlert?: boolean;
  toppleAlert?: boolean;
  temperature: number;
  fireThreshold?: number;
  batteryLevel: number;
  tiltTamperStatus?: string;
  sensorStatus: string;
}

export interface DrainageAlertInput {
  currentLevel: number;
  criticalThreshold?: number;
  floodWarning?: boolean;
  blockageDetected?: boolean;
  riseRate?: number;
  batteryLevel: number;
  tiltTamperStatus?: string;
  sensorStatus: string;
}

export interface AlertResult {
  isAbnormal: boolean;
  alerts: string[];
}

/**
 * 2. Water Tank Monitoring – Alert Conditions
 * Fill Level <= 20% – Critically Low Level: X.X%
 * Leak Sensor Triggered – Leak Detected 💧
 * Fill Level >= 95% – Overflow Incident
 * Temperature > 45°C – High Temperature: XX.X°C
 * Battery <= 5% – Low Battery: X.X%
 * Tamper Status ≠ NORMAL – Tamper Detected: STATUS
 * Device Offline – Device Offline 🔌
 */
export const getWaterTankAlerts = (tank: WaterTankAlertInput): AlertResult => {
  const alerts: string[] = [];

  // 1. Fill Level <= 20%
  if (tank.currentLevel <= 20.0) {
    alerts.push(`Critically Low Level: ${tank.currentLevel.toFixed(1)}%`);
  }

  // 2. Leak Sensor Triggered
  if (tank.leak) {
    alerts.push('Leak Detected 💧');
  }

  // 3. Fill Level >= 95% or overflow incident
  if (tank.currentLevel >= 95.0 || tank.overflow) {
    alerts.push('Overflow Incident');
  }

  // 4. Temperature > 45°C
  if (tank.temperature > 45.0) {
    alerts.push(`High Temperature: ${tank.temperature.toFixed(1)}°C`);
  }

  // 5. Battery <= 5%
  if (tank.batteryPercentage <= 5.0) {
    alerts.push(`Low Battery: ${tank.batteryPercentage.toFixed(1)}%`);
  }

  // 6. Tamper Status ≠ NORMAL
  const tamperStatus = tank.tiltTamper?.status?.trim().toUpperCase() || 'NORMAL';
  if (tamperStatus !== 'NORMAL') {
    alerts.push(`Tamper Detected: ${tank.tiltTamper?.status || 'TAMPERED'}`);
  }

  // 7. Device Offline
  const isOnline = tank.status?.trim().toLowerCase() === 'online';
  if (!isOnline) {
    alerts.push('Device Offline 🔌');
  }

  return {
    isAbnormal: alerts.length > 0,
    alerts,
  };
};

/**
 * 3. Smart Dustbin – Alert Conditions
 * Fill Level > 90% – Bin Full: XX.X%
 * Fire Sensor Activated – FIRE ALERT 🔥
 * Topple Sensor Activated – Bin Toppled
 * Temperature > 60°C – Fire Threshold Exceeded: XX.X°C
 * Battery <= 5% – Low Battery: X.X%
 * Tamper Status ≠ NORMAL – Tamper Detected
 * Device Offline – Device Offline 🔌
 */
export const getSmartBinAlerts = (bin: SmartBinAlertInput): AlertResult => {
  const alerts: string[] = [];

  // 1. Fill Level > 90%
  if (bin.currentLevel > 90.0) {
    alerts.push(`Bin Full: ${bin.currentLevel.toFixed(1)}%`);
  }

  // 2. Fire Sensor Activated
  if (bin.fireAlert) {
    alerts.push('FIRE ALERT 🔥');
  }

  // 3. Topple Sensor Activated
  if (bin.toppleAlert) {
    alerts.push('Bin Toppled');
  }

  // 4. Temperature > 60°C
  const fireThreshold = bin.fireThreshold && bin.fireThreshold > 0 ? bin.fireThreshold : 60.0;
  if (bin.temperature > 60.0 || bin.temperature > fireThreshold) {
    alerts.push(`Fire Threshold Exceeded: ${bin.temperature.toFixed(1)}°C`);
  }

  // 5. Battery <= 5%
  if (bin.batteryLevel <= 5.0) {
    alerts.push(`Low Battery: ${bin.batteryLevel.toFixed(1)}%`);
  }

  // 6. Tamper Status ≠ NORMAL
  const tamperStatus = bin.tiltTamperStatus?.trim().toUpperCase() || 'NORMAL';
  if (tamperStatus !== 'NORMAL') {
    alerts.push('Tamper Detected');
  }

  // 7. Device Offline
  const isOnline = bin.sensorStatus?.trim().toLowerCase() === 'online';
  if (!isOnline) {
    alerts.push('Device Offline 🔌');
  }

  return {
    isAbnormal: alerts.length > 0,
    alerts,
  };
};

/**
 * 4. Drainage Monitoring – Alert Conditions
 * Water Level >= 90% – Critical Level Breach: XX.X%
 * Flood Prediction Active – Flood Warning Issued 🚨
 * Pipe Blockage Detected – Blockage Detected
 * Water Rise Rate > 1.0% per minute – Rapid Water Rise: X.XX%/min
 * Battery <= 5% – Low Battery: X.X%
 * Tamper Status ≠ NORMAL – Tamper Detected
 * Device Offline – Device Offline 🔌
 */
export const getDrainageAlerts = (drainage: DrainageAlertInput): AlertResult => {
  const alerts: string[] = [];

  // 1. Water Level >= 90%
  if (drainage.currentLevel >= 90.0) {
    alerts.push(`Critical Level Breach: ${drainage.currentLevel.toFixed(1)}%`);
  }

  // 2. Flood Prediction Active
  if (drainage.floodWarning) {
    alerts.push('Flood Warning Issued 🚨');
  }

  // 3. Pipe Blockage Detected
  if (drainage.blockageDetected) {
    alerts.push('Blockage Detected');
  }

  // 4. Water Rise Rate > 1.0% per minute
  if ((drainage.riseRate ?? 0) > 1.0) {
    alerts.push(`Rapid Water Rise: ${(drainage.riseRate ?? 0).toFixed(2)}%/min`);
  }

  // 5. Battery <= 5%
  if (drainage.batteryLevel <= 5.0) {
    alerts.push(`Low Battery: ${drainage.batteryLevel.toFixed(1)}%`);
  }

  // 6. Tamper Status ≠ NORMAL
  const tamperStatus = drainage.tiltTamperStatus?.trim().toUpperCase() || 'NORMAL';
  if (tamperStatus !== 'NORMAL') {
    alerts.push('Tamper Detected');
  }

  // 7. Device Offline
  const isOnline = drainage.sensorStatus?.trim().toLowerCase() === 'online';
  if (!isOnline) {
    alerts.push('Device Offline 🔌');
  }

  return {
    isAbnormal: alerts.length > 0,
    alerts,
  };
};
