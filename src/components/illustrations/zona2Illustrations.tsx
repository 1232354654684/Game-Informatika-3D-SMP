import type { JSX } from 'react';

function IlusLiterasiDigital(): JSX.Element {
  return (
    <svg
      viewBox="0 0 400 240"
      className="w-full h-auto block rounded-lg"
      role="img"
      aria-label="Ilustrasi Literasi Digital: Cari, Cek Fakta, Bagikan"
    >
      <rect width="400" height="240" rx="14" fill="#f0f9ff" />
      <rect x="16" y="14" width="368" height="34" rx="10" fill="#0ea5e9" />
      <text
        x="200"
        y="36"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="14"
        fontWeight="700"
      >
        Literasi Digital: Cari - Cek - Bagikan
      </text>

      {/* Kartu 1: Cari */}
      <rect
        x="22"
        y="68"
        width="98"
        height="142"
        rx="12"
        fill="#ffffff"
        stroke="#bae6fd"
        strokeWidth="2"
      />
      <circle cx="71" cy="116" r="22" fill="#e0f2fe" />
      <circle
        cx="68"
        cy="113"
        r="11"
        fill="none"
        stroke="#0284c7"
        strokeWidth="3.5"
      />
      <line
        x1="76"
        y1="121"
        x2="86"
        y2="131"
        stroke="#0284c7"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <text
        x="71"
        y="165"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="14"
        fontWeight="700"
      >
        Cari
      </text>
      <text x="71" y="185" textAnchor="middle" fill="#475569" fontSize="12">
        Kata kunci tepat
      </text>

      {/* Panah 1 */}
      <path
        d="M126 136 L142 136 M137 130 L144 136 L137 142"
        fill="none"
        stroke="#0ea5e9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Kartu 2: Cek Fakta */}
      <rect
        x="151"
        y="68"
        width="98"
        height="142"
        rx="12"
        fill="#ffffff"
        stroke="#fde047"
        strokeWidth="2"
      />
      <circle cx="200" cy="116" r="22" fill="#fef9c3" />
      <path
        d="M190 116 L197 124 L212 108"
        fill="none"
        stroke="#16a34a"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="200"
        y="165"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="14"
        fontWeight="700"
      >
        Cek Fakta
      </text>
      <text x="200" y="185" textAnchor="middle" fill="#475569" fontSize="12">
        Uji kebenaran
      </text>

      {/* Panah 2 */}
      <path
        d="M255 136 L271 136 M266 130 L273 136 L266 142"
        fill="none"
        stroke="#0ea5e9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Kartu 3: Bagikan */}
      <rect
        x="280"
        y="68"
        width="98"
        height="142"
        rx="12"
        fill="#ffffff"
        stroke="#86efac"
        strokeWidth="2"
      />
      <circle cx="329" cy="116" r="22" fill="#dcfce7" />
      <circle cx="320" cy="116" r="4.5" fill="#0ea5e9" />
      <circle cx="337" cy="107" r="4.5" fill="#0ea5e9" />
      <circle cx="337" cy="125" r="4.5" fill="#0ea5e9" />
      <line
        x1="324"
        y1="114"
        x2="333"
        y2="109"
        stroke="#0ea5e9"
        strokeWidth="2.5"
      />
      <line
        x1="324"
        y1="118"
        x2="333"
        y2="123"
        stroke="#0ea5e9"
        strokeWidth="2.5"
      />
      <text
        x="329"
        y="165"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="14"
        fontWeight="700"
      >
        Bagikan
      </text>
      <text x="329" y="185" textAnchor="middle" fill="#475569" fontSize="12">
        Bermanfaat &amp; aman
      </text>
    </svg>
  );
}

function IlusHoaksCekFakta(): JSX.Element {
  return (
    <svg
      viewBox="0 0 400 240"
      className="w-full h-auto block rounded-lg"
      role="img"
      aria-label="Ilustrasi Cara Mengecek Berita Hoaks"
    >
      <rect width="400" height="240" rx="14" fill="#f8fafc" />

      {/* Layar HP Berita Heboh */}
      <rect
        x="20"
        y="20"
        width="146"
        height="200"
        rx="16"
        fill="#334155"
      />
      <rect
        x="28"
        y="34"
        width="130"
        height="170"
        rx="10"
        fill="#ffffff"
      />
      <rect x="74" y="25" width="38" height="4" rx="2" fill="#94a3b8" />
      <rect x="38" y="46" width="110" height="36" rx="8" fill="#fef08a" />
      <text
        x="93"
        y="63"
        textAnchor="middle"
        fill="#854d0e"
        fontSize="12"
        fontWeight="700"
      >
        BERITA HEBOH!
      </text>
      <text
        x="93"
        y="77"
        textAnchor="middle"
        fill="#854d0e"
        fontSize="12"
        fontWeight="700"
      >
        GRATIS KUOTA!!
      </text>
      <rect x="38" y="92" width="110" height="50" rx="6" fill="#e2e8f0" />
      <circle cx="64" cy="112" r="8" fill="#94a3b8" />
      <path d="M48 136 L74 114 L96 130 L114 118 L138 136 Z" fill="#cbd5e1" />
      <rect x="38" y="152" width="110" height="10" rx="4" fill="#cbd5e1" />
      <rect x="38" y="168" width="84" height="10" rx="4" fill="#cbd5e1" />
      <circle cx="136" cy="48" r="13" fill="#ef4444" />
      <text
        x="136"
        y="53"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="14"
        fontWeight="700"
      >
        !
      </text>

      {/* Checklist Cek Fakta */}
      <rect
        x="184"
        y="20"
        width="196"
        height="200"
        rx="12"
        fill="#ffffff"
        stroke="#bae6fd"
        strokeWidth="2"
      />
      <rect x="184" y="20" width="196" height="34" rx="12" fill="#0ea5e9" />
      <rect x="184" y="40" width="196" height="14" fill="#0ea5e9" />
      <text
        x="282"
        y="42"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="13"
        fontWeight="700"
      >
        Checklist Cek Fakta
      </text>

      {[
        { y: 74, label: 'Siapa penulisnya?' },
        { y: 112, label: 'Ada sumber resmi?' },
        { y: 150, label: 'Tanggalnya kapan?' },
        { y: 188, label: 'Foto asli?' },
      ].map((item) => (
        <g key={item.label}>
          <rect
            x="198"
            y={item.y - 12}
            width="20"
            height="20"
            rx="5"
            fill="#dcfce7"
            stroke="#22c55e"
            strokeWidth="1.5"
          />
          <path
            d={`M203 ${item.y - 2} L207 ${item.y + 3} L214 ${item.y - 6}`}
            fill="none"
            stroke="#16a34a"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="228"
            y={item.y + 3}
            fill="#0f172a"
            fontSize="13"
            fontWeight="600"
          >
            {item.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function IlusAplikasiPerkantoran(): JSX.Element {
  return (
    <svg
      viewBox="0 0 400 240"
      className="w-full h-auto block rounded-lg"
      role="img"
      aria-label="Ilustrasi Tiga Jenis Aplikasi Perkantoran"
    >
      <rect width="400" height="240" rx="14" fill="#f0f9ff" />
      <text
        x="200"
        y="30"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="14"
        fontWeight="700"
      >
        Aplikasi Perkantoran Utama
      </text>

      {/* Jendela 1: Pengolah Kata */}
      <rect
        x="16"
        y="46"
        width="114"
        height="174"
        rx="12"
        fill="#ffffff"
        stroke="#bae6fd"
        strokeWidth="2"
      />
      <rect x="16" y="46" width="114" height="26" rx="12" fill="#0ea5e9" />
      <rect x="16" y="60" width="114" height="12" fill="#0ea5e9" />
      <circle cx="29" cy="59" r="3" fill="#ffffff" />
      <circle cx="39" cy="59" r="3" fill="#fde047" />
      <rect x="49" y="84" width="48" height="48" rx="10" fill="#e0f2fe" />
      <text
        x="73"
        y="116"
        textAnchor="middle"
        fill="#0284c7"
        fontSize="24"
        fontWeight="800"
      >
        W
      </text>
      <rect x="30" y="142" width="86" height="6" rx="3" fill="#cbd5e1" />
      <rect x="30" y="154" width="66" height="6" rx="3" fill="#cbd5e1" />
      <text
        x="73"
        y="184"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="13"
        fontWeight="700"
      >
        Pengolah Kata
      </text>
      <text x="73" y="204" textAnchor="middle" fill="#475569" fontSize="12">
        Surat, laporan
      </text>

      {/* Jendela 2: Lembar Kerja */}
      <rect
        x="143"
        y="46"
        width="114"
        height="174"
        rx="12"
        fill="#ffffff"
        stroke="#86efac"
        strokeWidth="2"
      />
      <rect x="143" y="46" width="114" height="26" rx="12" fill="#10b981" />
      <rect x="143" y="60" width="114" height="12" fill="#10b981" />
      <circle cx="156" cy="59" r="3" fill="#ffffff" />
      <circle cx="166" cy="59" r="3" fill="#fde047" />
      <rect x="172" y="84" width="56" height="52" rx="8" fill="#dcfce7" />
      <line x1="172" y1="101" x2="228" y2="101" stroke="#16a34a" strokeWidth="2" />
      <line x1="172" y1="118" x2="228" y2="118" stroke="#16a34a" strokeWidth="2" />
      <line x1="200" y1="84" x2="200" y2="136" stroke="#16a34a" strokeWidth="2" />
      <text
        x="200"
        y="184"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="13"
        fontWeight="700"
      >
        Lembar Kerja
      </text>
      <text x="200" y="204" textAnchor="middle" fill="#475569" fontSize="12">
        Angka &amp; tabel
      </text>

      {/* Jendela 3: Presentasi */}
      <rect
        x="270"
        y="46"
        width="114"
        height="174"
        rx="12"
        fill="#ffffff"
        stroke="#fde047"
        strokeWidth="2"
      />
      <rect x="270" y="46" width="114" height="26" rx="12" fill="#eab308" />
      <rect x="270" y="60" width="114" height="12" fill="#eab308" />
      <circle cx="283" cy="59" r="3" fill="#ffffff" />
      <circle cx="293" cy="59" r="3" fill="#f0f9ff" />
      <rect x="292" y="86" width="70" height="46" rx="8" fill="#fef9c3" stroke="#ca8a04" strokeWidth="2" />
      <rect x="302" y="96" width="50" height="8" rx="3" fill="#ca8a04" />
      <rect x="302" y="110" width="22" height="14" rx="3" fill="#0ea5e9" />
      <rect x="328" y="110" width="24" height="14" rx="3" fill="#22c55e" />
      <line x1="327" y1="132" x2="327" y2="146" stroke="#ca8a04" strokeWidth="3" />
      <line x1="311" y1="146" x2="343" y2="146" stroke="#ca8a04" strokeWidth="3" strokeLinecap="round" />
      <text
        x="327"
        y="184"
        textAnchor="middle"
        fill="#0f172a"
        fontSize="13"
        fontWeight="700"
      >
        Presentasi
      </text>
      <text x="327" y="204" textAnchor="middle" fill="#475569" fontSize="12">
        Paparan
      </text>
    </svg>
  );
}

function IlusNetiket(): JSX.Element {
  return (
    <svg
      viewBox="0 0 400 240"
      className="w-full h-auto block rounded-lg"
      role="img"
      aria-label="Ilustrasi Etika Chat di Grup Kelas"
    >
      <rect width="400" height="240" rx="14" fill="#f8fafc" />
      <rect
        x="24"
        y="16"
        width="352"
        height="208"
        rx="14"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
      <rect x="24" y="16" width="352" height="38" rx="14" fill="#0ea5e9" />
      <rect x="24" y="40" width="352" height="14" fill="#0ea5e9" />
      <text x="42" y="40" fill="#ffffff" fontSize="14" fontWeight="700">
        Grup Chat Kelas 7A
      </text>

      {/* Gelembung 1: Sopan (Benar) */}
      <rect
        x="40"
        y="70"
        width="268"
        height="58"
        rx="12"
        fill="#dcfce7"
        stroke="#22c55e"
        strokeWidth="2"
      />
      <text x="54" y="93" fill="#14532d" fontSize="12" fontWeight="700">
        Dina · Sopan &amp; Jelas
      </text>
      <text x="54" y="114" fill="#0f172a" fontSize="12">
        Selamat pagi teman, tugas halaman 12 ya.
      </text>
      <circle cx="338" cy="99" r="16" fill="#22c55e" />
      <path
        d="M330 99 L336 105 L346 93"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Gelembung 2: Kapital Marah (Salah) */}
      <rect
        x="40"
        y="144"
        width="268"
        height="58"
        rx="12"
        fill="#fee2e2"
        stroke="#ef4444"
        strokeWidth="2"
      />
      <text x="54" y="167" fill="#7f1d1d" fontSize="12" fontWeight="700">
        Anonim · Huruf Kapital &amp; Kasar
      </text>
      <text x="54" y="188" fill="#0f172a" fontSize="12" fontWeight="700">
        BALAS SEKARANG!! JANGAN TELAT!!
      </text>
      <circle cx="338" cy="173" r="16" fill="#ef4444" />
      <path
        d="M331 166 L345 180 M345 166 L331 180"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IlusJejakDigital(): JSX.Element {
  return (
    <svg
      viewBox="0 0 400 240"
      className="w-full h-auto block rounded-lg"
      role="img"
      aria-label="Ilustrasi Jejak Digital Sulit Dihapus"
    >
      <rect width="400" height="240" rx="14" fill="#f0f9ff" />
      <rect x="20" y="16" width="360" height="34" rx="10" fill="#0284c7" />
      <text
        x="200"
        y="38"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="14"
        fontWeight="700"
      >
        Jejak Digital Sulit Dihapus
      </text>

      {/* Jalur Jejak */}
      <path
        d="M84 182 Q175 190 344 134"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="8"
        strokeDasharray="10 8"
        strokeLinecap="round"
      />

      {/* Siluet Siswa */}
      <circle cx="64" cy="108" r="18" fill="#0ea5e9" />
      <rect x="44" y="130" width="40" height="52" rx="12" fill="#0284c7" />
      <rect x="48" y="180" width="12" height="24" rx="5" fill="#334155" />
      <rect x="68" y="180" width="12" height="24" rx="5" fill="#334155" />
      <text x="64" y="222" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="700">
        Siswa
      </text>

      {/* Jejak 1: Unggahan */}
      <ellipse cx="145" cy="184" rx="14" ry="8" fill="#fde047" />
      <rect
        x="116"
        y="88"
        width="68"
        height="72"
        rx="12"
        fill="#ffffff"
        stroke="#0ea5e9"
        strokeWidth="2"
      />
      <path
        d="M150 124 L150 104 M142 112 L150 104 L158 112"
        fill="none"
        stroke="#0ea5e9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="136" y="128" width="28" height="4" rx="2" fill="#0ea5e9" />
      <text x="150" y="148" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600">
        Unggahan
      </text>

      {/* Jejak 2: Komentar */}
      <ellipse cx="242" cy="172" rx="14" ry="8" fill="#fde047" />
      <rect
        x="208"
        y="78"
        width="74"
        height="72"
        rx="12"
        fill="#ffffff"
        stroke="#22c55e"
        strokeWidth="2"
      />
      <rect x="224" y="94" width="42" height="24" rx="6" fill="#dcfce7" />
      <line x1="230" y1="103" x2="260" y2="103" stroke="#16a34a" strokeWidth="2.5" />
      <line x1="230" y1="111" x2="250" y2="111" stroke="#16a34a" strokeWidth="2.5" />
      <text x="245" y="138" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600">
        Komentar
      </text>

      {/* Jejak 3: Foto */}
      <ellipse cx="336" cy="144" rx="14" ry="8" fill="#fde047" />
      <rect
        x="304"
        y="66"
        width="74"
        height="72"
        rx="12"
        fill="#ffffff"
        stroke="#eab308"
        strokeWidth="2"
      />
      <rect x="320" y="80" width="42" height="30" rx="6" fill="#fef9c3" />
      <circle cx="332" cy="91" r="4" fill="#eab308" />
      <path d="M324 106 L336 94 L346 102 L352 97 L358 106 Z" fill="#ca8a04" />
      <text x="341" y="128" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="600">
        Foto
      </text>
    </svg>
  );
}

export const ILLUSTRATIONS: Record<string, () => JSX.Element> = {
  'ilus-literasi-digital': IlusLiterasiDigital,
  'ilus-hoaks-cek-fakta': IlusHoaksCekFakta,
  'ilus-aplikasi-perkantoran': IlusAplikasiPerkantoran,
  'ilus-netiket': IlusNetiket,
  'ilus-jejak-digital': IlusJejakDigital,
};
