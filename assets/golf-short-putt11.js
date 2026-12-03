// The short-putt assist changes only the power meter, not the shot simulation.
(() => {
  const baseSpeed = powerGaugeBaseSpeed;
  const speed = powerGaugeSpeed;
  const position = powerMeterPosition;
  const readout = updateMeterReadout;
  const isShortPutt = () => club === 7 && targetMeters <= 3;

  powerGaugeBaseSpeed = () => isShortPutt() ? 0.17 : baseSpeed();
  powerGaugeSpeed = () => {
    if (!isShortPutt()) return speed();
    // Slow down near the player's intended distance on both passes.
    const gap = Math.abs(gauge * maxDistance() - targetMeters);
    const u = Math.max(0, Math.min(1, (gap - 0.22) / 0.65));
    return 0.17 + 0.68 * u * u * (3 - 2 * u);
  };
  powerMeterPosition = value => {
    if (!isShortPutt() || phase === 2) return position(value);
    // Give the ±45 cm neighborhood more room without moving either endpoint.
    const max = maxDistance();
    const lo = Math.max(0, targetMeters - 0.45) / max;
    const hi = Math.min(max, targetMeters + 0.45) / max;
    const left = lo === 0 ? 0 : 0.20, right = hi === 1 ? 1 : 0.74;
    if (value <= lo && lo > 0) return value / lo * left;
    if (value >= hi && hi < 1) return right + (value - hi) / (1 - hi) * (1 - right);
    return left + (value - lo) / (hi - lo) * (right - left);
  };
  updateMeterReadout = () => {
    readout();
    if (phase === 1 && isShortPutt()) {
      $('meterLabel').textContent = '短いパット：青い印の近くでゆっくり';
    }
  };
})();
