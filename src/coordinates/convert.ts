/**
 * Port of the converter in the Coords app (CoordsKit: UTMConverter.swift, CoordinateFormatter.swift),
 * so the site shows exactly what the app shows. WGS 84.
 */
export interface Position { latitude: number; longitude: number }
export interface Utm { zone: number; band: string; easting: number; northing: number }

const SEMI_MAJOR_AXIS = 6_378_137;
const FLATTENING = 1 / 298.257223563;
const SCALE = 0.9996;
const FALSE_EASTING = 500_000;
const FALSE_NORTHING_SOUTH = 10_000_000;
const SQUARE = 100_000;
const BANDS = 'CDEFGHJKLMNPQRSTUVWX';
const COLUMNS = ['STUVWXYZ', 'ABCDEFGH', 'JKLMNPQR']; // by zone % 3
const ROWS = 'ABCDEFGHJKLMNPQRSTUV';

function zoneNumber({ latitude, longitude }: Position): number {
  if (latitude >= 56 && latitude < 64 && longitude >= 3 && longitude < 12) return 32; // Norway
  if (latitude >= 72 && latitude <= 84 && longitude >= 0 && longitude < 42) { // Svalbard
    return longitude < 9 ? 31 : longitude < 21 ? 33 : longitude < 33 ? 35 : 37;
  }
  return Math.min(Math.trunc((longitude + 180) / 6) + 1, 60);
}

/** null outside 80° S to 84° N, where UTM is not defined. */
export function toUtm(position: Position): Utm | null {
  const { latitude, longitude } = position;
  if (!(latitude >= -80 && latitude <= 84 && longitude >= -180 && longitude <= 180)) return null;
  const zone = zoneNumber(position);
  const band = BANDS[Math.min(Math.trunc((latitude + 80) / 8), BANDS.length - 1)];

  const e2 = FLATTENING * (2 - FLATTENING);
  const e4 = e2 * e2;
  const e6 = e4 * e2;
  const ep2 = e2 / (1 - e2);
  const phi = (latitude * Math.PI) / 180;
  const lambda = (longitude * Math.PI) / 180;
  const lambda0 = (((zone - 1) * 6 - 180 + 3) * Math.PI) / 180;

  const n = SEMI_MAJOR_AXIS / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
  const t = Math.tan(phi) ** 2;
  const c = ep2 * Math.cos(phi) ** 2;
  const a = Math.cos(phi) * (lambda - lambda0);
  const m = SEMI_MAJOR_AXIS * (
    (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi
    - ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi)
    + ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi)
    - ((35 * e6) / 3072) * Math.sin(6 * phi)
  );

  const easting = FALSE_EASTING + SCALE * n * (
    a + ((1 - t + c) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * c - 58 * ep2) * a ** 5) / 120
  );
  const northing = SCALE * (m + n * Math.tan(phi) * (
    a ** 2 / 2 + ((5 - t + 9 * c + 4 * c * c) * a ** 4) / 24
    + ((61 - 58 * t + t * t + 600 * c - 330 * ep2) * a ** 6) / 720
  ));
  return { zone, band, easting, northing: latitude < 0 ? northing + FALSE_NORTHING_SOUTH : northing };
}

export function formatDecimal({ latitude, longitude }: Position): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

function dms(value: number, positive: string, negative: string): string {
  const absolute = Math.abs(value);
  let degrees = Math.trunc(absolute);
  const totalMinutes = (absolute - degrees) * 60;
  let minutes = Math.trunc(totalMinutes);
  let seconds = Math.round((totalMinutes - minutes) * 60 * 10) / 10;
  if (seconds >= 60) { seconds = 0; minutes += 1; }
  if (minutes >= 60) { minutes = 0; degrees += 1; }
  return `${degrees}°${String(minutes).padStart(2, '0')}′${seconds.toFixed(1).padStart(4, '0')}″ ${value >= 0 ? positive : negative}`;
}

export function formatDms({ latitude, longitude }: Position): string {
  return `${dms(latitude, 'N', 'S')}  ${dms(longitude, 'E', 'W')}`;
}

export function formatUtm(position: Position): string | null {
  const utm = toUtm(position);
  return utm && `${utm.zone}${utm.band} ${Math.floor(utm.easting)} E ${Math.floor(utm.northing)} N`;
}

export function formatMgrs(position: Position): string | null {
  const utm = toUtm(position);
  if (!utm) return null;
  const column = COLUMNS[utm.zone % 3][Math.trunc(utm.easting / SQUARE) - 1];
  if (!column) return null;
  const row = ROWS[(Math.trunc(utm.northing / SQUARE) + (utm.zone % 2 ? 0 : 5)) % ROWS.length];
  const digits = (value: number) => String(Math.trunc(value) % SQUARE).padStart(5, '0');
  return `${utm.zone}${utm.band} ${column}${row} ${digits(utm.easting)} ${digits(utm.northing)}`;
}
