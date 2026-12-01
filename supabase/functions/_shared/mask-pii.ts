/** Mask common personal identifiers before using free text. */
export function maskPII(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/\b[A-CEGHJ-PR-TW-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/gi, '[id-number]') // UK NI pattern
    .replace(/\b\d{3}[\s-]?\d{3}[\s-]?\d{3}\b/g, '[id-number]') // 9-digit IDs (e.g. SIN-like)
    .replace(/\b(?:\d[ -]?){13,19}\b/g, '[card-number]')
    .replace(/\+\d(?:[ ().-]*\d){7,14}\b/g, '[phone]')
    .replace(/(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{3,4}[ .-]?\d{4}\b/g, '[phone]')
    .replace(/\b[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/gi, '[postcode]') // Canadian postal code
    .replace(/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/gi, '[postcode]') // UK postcode
    .replace(/\b(?=[A-Z0-9]{6,12}\b)(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]+\b/gi, '[id-number]')
    .replace(/\b\d{1,6}[A-Z]?[ \t]+(?:[\p{L}\d.'’-]+[ \t]+){1,6}(?:street|st|avenue|ave|road|rd|lane|ln|drive|dr|boulevard|blvd|court|ct|place|pl|way|crescent|terrace|strasse|straße)\b\.?(?:[ \t]*(?:,\s*)?(?:apt\.?|unit|suite|#)\s*[\w-]+)?/giu, '[address]')
    .replace(/\b[\p{L}.'’-]+(?:straße|strasse|weg|allee|platz)\s+\d{1,6}[A-Z]?\b/giu, '[address]');
}
