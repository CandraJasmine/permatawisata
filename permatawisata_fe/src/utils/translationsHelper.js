/**
 * translationsHelper.js
 * Utilitas untuk menerjemahkan data dinamis kamar / unit dari database yang aslinya berbahasa Indonesia
 * ke Bahasa Inggris ketika pengguna memilih opsi Bahasa Inggris (EN).
 */

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

/**
 * Format tanggal menginap (Check-in / Check-out)
 * ID: 13 November 2026
 * EN: November 13, 2026 (Format standar Amerika / Internasional)
 */
export function formatDisplayDate(dateObj, isEn = false) {
  if (!dateObj) return "-";
  const day = dateObj.day !== undefined ? dateObj.day : dateObj.getDate?.();
  const month = dateObj.month !== undefined ? dateObj.month : dateObj.getMonth?.();
  const year = dateObj.year !== undefined ? dateObj.year : dateObj.getFullYear?.();

  if (day === undefined || month === undefined || year === undefined) return "-";

  if (isEn) {
    return `${MONTHS_EN[month]} ${day}, ${year}`;
  }
  return `${day} ${MONTHS_ID[month]} ${year}`;
}

/**
 * Terjemahkan nama / variasi kamar dari database ke Bahasa Inggris
 */
export function translateRoomName(rawName, isEn = false) {
  if (!rawName) return isEn ? "Standard Room" : "Kamar Standar";
  let name = String(rawName).trim();

  // Bersihkan duplikasi bawaan database "Kamar: Kamar "
  name = name.replace(/^kamar:\s*kamar\s+/i, "Kamar: ");

  if (!isEn) {
    return name;
  }

  // UBAH KE BAHASA INGGRIS
  name = name.replace(/^kamar:\s*/i, "Room: ");

  // 1. Frasa panjang / gabungan
  name = name.replace(/HargaKamarBulanandengankamarmandidalampakewaterheater/gi, "Monthly Room with Ensuite Bathroom & Water Heater");
  name = name.replace(/kamar\s+mandi\s+disebelah\s+kamar\/luar/gi, "adjacent/external bathroom");
  name = name.replace(/kamar\s+mandi\s+dalam/gi, "ensuite bathroom");
  name = name.replace(/kamar\s+mandi\s+luar/gi, "external bathroom");
  name = name.replace(/kamar\s+mandi\s+sharing/gi, "shared bathroom");
  name = name.replace(/kamar\s+mandi\s+bersama/gi, "shared bathroom");
  name = name.replace(/kamar\s+mandi/gi, "bathroom");

  name = name.replace(/(\d+)\s*km\b/gi, "$1 bathrooms");
  name = name.replace(/(\d+)\s*kamar\s+tidur/gi, "$1 bedrooms");
  name = name.replace(/kamar\s+tidur/gi, "bedrooms");

  // 2. Fasilitas water heater
  name = name.replace(/dengan\s+water\s*heater/gi, "With Water Heater");
  name = name.replace(/tanpa\s+wate*r*heater/gi, "Without Water Heater");

  // 3. Jenis tarif & kamar
  name = name.replace(/\bHarga\s*Daily/gi, "Daily Rate");
  name = name.replace(/\bHarga\s*Weekend/gi, "Weekend Rate");
  name = name.replace(/\bBulanan\b/gi, "Monthly");
  name = name.replace(/\bMonthly\s*\(/gi, "Monthly Room (");

  // 4. Hari & properti
  name = name.replace(/Senin\s*-\s*kamis,?\s*&?\s*minggu/gi, "Mon-Thu & Sun");
  name = name.replace(/Senin\s*-\s*kamis/gi, "Mon-Thu");
  name = name.replace(/Jumat\s*&?\s*Sabtu/gi, "Fri & Sat");
  name = name.replace(/\s*untuk\s*1\s*Rumah/gi, " for 1 House");

  // 5. Bersihkan sisa kata "Kamar" sebelum nama spesifik
  name = name.replace(/\bKamar\s+LILY\b/gi, "Lily Room");
  name = name.replace(/\bKamar\s+Lily\b/gi, "Lily Room");
  name = name.replace(/\bKamar\s+Tulip\b/gi, "Tulip Room");
  name = name.replace(/\bKamar\s+Lavender\b/gi, "Lavender Room");
  name = name.replace(/\bKamar\s+Melati\b/gi, "Jasmine Room");
  name = name.replace(/\bKamar\s+Mawar\b/gi, "Rose Room");
  name = name.replace(/\bKamar\s+/gi, "");

  // Bersihkan kemungkinan "Room: Room "
  name = name.replace(/^Room:\s*Room\s+/i, "Room: ");

  return name;
}

/**
 * Hilangkan awalan "Room: " atau "Kamar: " jika elemen UI sudah memiliki label "Room:" atau "Kamar:"
 */
export function cleanRoomPrefix(name) {
  if (!name) return "";
  return String(name).replace(/^(Room:\s*|Kamar:\s*)/i, "").trim();
}

/**
 * Terjemahkan daftar fasilitas standar
 */
export function translateFacilities(facilitiesStr, isEn = false) {
  if (!facilitiesStr) return "-";
  if (!isEn) return facilitiesStr;

  return facilitiesStr
    .replace(/kloset\s+duduk/gi, "Seated Toilet")
    .replace(/kloset\s+jongkok/gi, "Squat Toilet")
    .replace(/dapur\s+lengkap/gi, "Fully Equipped Kitchen")
    .replace(/dapur/gi, "Kitchen")
    .replace(/kolam\s+renang/gi, "Swimming Pool")
    .replace(/alat\s+masak/gi, "Cooking Utensils")
    .replace(/alat\s+makan/gi, "Cutlery")
    .replace(/mesin\s+cuci/gi, "Washing Machine");
}

