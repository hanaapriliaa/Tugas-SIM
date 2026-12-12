export type PostalRegion = {
  subdistrict: string;
  postalCode: string;
};

export type DistrictRegion = {
  district: string;
  subdistricts: PostalRegion[];
};

export type CityRegion = {
  city: string;
  districts: DistrictRegion[];
};

export type ProvinceRegion = {
  province: string;
  cities: CityRegion[];
};

export const COUNTRIES = ["Indonesia"] as const;

export const INDONESIA_REGIONS: ProvinceRegion[] = [
  {
    province: "Aceh",
    cities: [
      {
        city: "Kota Banda Aceh",
        districts: [
          {
            district: "Baiturrahman",
            subdistricts: [
              { subdistrict: "Kampung Baru", postalCode: "23242" },
              { subdistrict: "Neusu Jaya", postalCode: "23243" },
            ],
          },
          {
            district: "Kuta Alam",
            subdistricts: [
              { subdistrict: "Peunayong", postalCode: "23122" },
              { subdistrict: "Lampulo", postalCode: "23127" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Sumatera Utara",
    cities: [
      {
        city: "Kota Medan",
        districts: [
          {
            district: "Medan Baru",
            subdistricts: [
              { subdistrict: "Babura", postalCode: "20154" },
              { subdistrict: "Padang Bulan", postalCode: "20155" },
            ],
          },
          {
            district: "Medan Petisah",
            subdistricts: [
              { subdistrict: "Petisah Tengah", postalCode: "20112" },
              { subdistrict: "Sei Sikambing D", postalCode: "20119" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Sumatera Barat",
    cities: [
      {
        city: "Kota Padang",
        districts: [
          {
            district: "Padang Barat",
            subdistricts: [
              { subdistrict: "Purus", postalCode: "25115" },
              { subdistrict: "Rimbo Kaluang", postalCode: "25111" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Riau",
    cities: [
      {
        city: "Kota Pekanbaru",
        districts: [
          {
            district: "Sukajadi",
            subdistricts: [
              { subdistrict: "Jadirejo", postalCode: "28126" },
              { subdistrict: "Kampung Melayu", postalCode: "28124" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Sumatera Selatan",
    cities: [
      {
        city: "Kota Palembang",
        districts: [
          {
            district: "Ilir Timur I",
            subdistricts: [
              { subdistrict: "17 Ilir", postalCode: "30124" },
              { subdistrict: "18 Ilir", postalCode: "30121" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Lampung",
    cities: [
      {
        city: "Kota Bandar Lampung",
        districts: [
          {
            district: "Tanjungkarang Pusat",
            subdistricts: [
              { subdistrict: "Enggal", postalCode: "35118" },
              { subdistrict: "Palapa", postalCode: "35116" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Banten",
    cities: [
      {
        city: "Kota Tangerang",
        districts: [
          {
            district: "Tangerang",
            subdistricts: [
              { subdistrict: "Sukasari", postalCode: "15118" },
              { subdistrict: "Babakan", postalCode: "15118" },
            ],
          },
        ],
      },
      {
        city: "Kota Tangerang Selatan",
        districts: [
          {
            district: "Serpong",
            subdistricts: [
              { subdistrict: "Rawa Buntu", postalCode: "15318" },
              { subdistrict: "Cilenggang", postalCode: "15310" },
            ],
          },
          {
            district: "Pondok Aren",
            subdistricts: [
              { subdistrict: "Jurang Mangu Barat", postalCode: "15223" },
              { subdistrict: "Pondok Jaya", postalCode: "15224" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "DKI Jakarta",
    cities: [
      {
        city: "Jakarta Pusat",
        districts: [
          {
            district: "Menteng",
            subdistricts: [
              { subdistrict: "Menteng", postalCode: "10310" },
              { subdistrict: "Cikini", postalCode: "10330" },
              { subdistrict: "Gondangdia", postalCode: "10350" },
            ],
          },
          {
            district: "Tanah Abang",
            subdistricts: [
              { subdistrict: "Bendungan Hilir", postalCode: "10210" },
              { subdistrict: "Karet Tengsin", postalCode: "10220" },
            ],
          },
        ],
      },
      {
        city: "Jakarta Selatan",
        districts: [
          {
            district: "Kebayoran Baru",
            subdistricts: [
              { subdistrict: "Senayan", postalCode: "12190" },
              { subdistrict: "Gunung", postalCode: "12120" },
              { subdistrict: "Gandaria Utara", postalCode: "12140" },
            ],
          },
          {
            district: "Cilandak",
            subdistricts: [
              { subdistrict: "Cipete Selatan", postalCode: "12410" },
              { subdistrict: "Lebak Bulus", postalCode: "12440" },
            ],
          },
          {
            district: "Tebet",
            subdistricts: [
              { subdistrict: "Tebet Barat", postalCode: "12810" },
              { subdistrict: "Tebet Timur", postalCode: "12820" },
            ],
          },
        ],
      },
      {
        city: "Jakarta Barat",
        districts: [
          {
            district: "Kebon Jeruk",
            subdistricts: [
              { subdistrict: "Kebon Jeruk", postalCode: "11530" },
              { subdistrict: "Duri Kepa", postalCode: "11510" },
            ],
          },
        ],
      },
      {
        city: "Jakarta Timur",
        districts: [
          {
            district: "Duren Sawit",
            subdistricts: [
              { subdistrict: "Duren Sawit", postalCode: "13440" },
              { subdistrict: "Pondok Bambu", postalCode: "13430" },
            ],
          },
        ],
      },
      {
        city: "Jakarta Utara",
        districts: [
          {
            district: "Kelapa Gading",
            subdistricts: [
              { subdistrict: "Kelapa Gading Barat", postalCode: "14240" },
              { subdistrict: "Kelapa Gading Timur", postalCode: "14240" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Jawa Barat",
    cities: [
      {
        city: "Kota Bandung",
        districts: [
          {
            district: "Coblong",
            subdistricts: [
              { subdistrict: "Dago", postalCode: "40135" },
              { subdistrict: "Lebakgede", postalCode: "40132" },
            ],
          },
          {
            district: "Sumur Bandung",
            subdistricts: [
              { subdistrict: "Braga", postalCode: "40111" },
              { subdistrict: "Merdeka", postalCode: "40113" },
            ],
          },
        ],
      },
      {
        city: "Kota Bekasi",
        districts: [
          {
            district: "Bekasi Selatan",
            subdistricts: [
              { subdistrict: "Pekayon Jaya", postalCode: "17148" },
              { subdistrict: "Kayuringin Jaya", postalCode: "17144" },
            ],
          },
        ],
      },
      {
        city: "Kota Bogor",
        districts: [
          {
            district: "Bogor Tengah",
            subdistricts: [
              { subdistrict: "Paledang", postalCode: "16122" },
              { subdistrict: "Babakan", postalCode: "16128" },
            ],
          },
        ],
      },
      {
        city: "Kota Depok",
        districts: [
          {
            district: "Beji",
            subdistricts: [
              { subdistrict: "Beji", postalCode: "16421" },
              { subdistrict: "Kemiri Muka", postalCode: "16423" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Jawa Tengah",
    cities: [
      {
        city: "Kota Semarang",
        districts: [
          {
            district: "Tembalang",
            subdistricts: [
              { subdistrict: "Tembalang", postalCode: "50275" },
              { subdistrict: "Bulusan", postalCode: "50277" },
            ],
          },
          {
            district: "Semarang Tengah",
            subdistricts: [
              { subdistrict: "Sekayu", postalCode: "50132" },
              { subdistrict: "Pandansari", postalCode: "50139" },
            ],
          },
        ],
      },
      {
        city: "Kota Surakarta",
        districts: [
          {
            district: "Laweyan",
            subdistricts: [
              { subdistrict: "Laweyan", postalCode: "57148" },
              { subdistrict: "Sriwedari", postalCode: "57141" },
            ],
          },
          {
            district: "Banjarsari",
            subdistricts: [
              { subdistrict: "Manahan", postalCode: "57139" },
              { subdistrict: "Keprabon", postalCode: "57131" },
            ],
          },
        ],
      },
      {
        city: "Kabupaten Magelang",
        districts: [
          {
            district: "Mertoyudan",
            subdistricts: [
              { subdistrict: "Banyurojo", postalCode: "56172" },
              { subdistrict: "Sumberrejo", postalCode: "56172" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "DI Yogyakarta",
    cities: [
      {
        city: "Kabupaten Sleman",
        districts: [
          {
            district: "Kalasan",
            subdistricts: [
              { subdistrict: "Purwomartani", postalCode: "55571" },
              { subdistrict: "Tirtomartani", postalCode: "55571" },
              { subdistrict: "Selomartani", postalCode: "55571" },
              { subdistrict: "Tamanmartani", postalCode: "55571" },
            ],
          },
          {
            district: "Depok",
            subdistricts: [
              { subdistrict: "Caturtunggal", postalCode: "55281" },
              { subdistrict: "Condongcatur", postalCode: "55283" },
              { subdistrict: "Maguwoharjo", postalCode: "55282" },
            ],
          },
          {
            district: "Mlati",
            subdistricts: [
              { subdistrict: "Sinduadi", postalCode: "55284" },
              { subdistrict: "Sendangadi", postalCode: "55285" },
              { subdistrict: "Tlogoadi", postalCode: "55286" },
            ],
          },
          {
            district: "Ngaglik",
            subdistricts: [
              { subdistrict: "Sariharjo", postalCode: "55581" },
              { subdistrict: "Sinduharjo", postalCode: "55581" },
            ],
          },
        ],
      },
      {
        city: "Kota Yogyakarta",
        districts: [
          {
            district: "Gondokusuman",
            subdistricts: [
              { subdistrict: "Terban", postalCode: "55223" },
              { subdistrict: "Demangan", postalCode: "55221" },
              { subdistrict: "Klitren", postalCode: "55222" },
            ],
          },
          {
            district: "Umbulharjo",
            subdistricts: [
              { subdistrict: "Muja Muju", postalCode: "55165" },
              { subdistrict: "Semaki", postalCode: "55166" },
              { subdistrict: "Tahunan", postalCode: "55167" },
            ],
          },
          {
            district: "Danurejan",
            subdistricts: [
              { subdistrict: "Suryatmajan", postalCode: "55213" },
              { subdistrict: "Tegalpanggung", postalCode: "55212" },
            ],
          },
        ],
      },
      {
        city: "Kabupaten Bantul",
        districts: [
          {
            district: "Banguntapan",
            subdistricts: [
              { subdistrict: "Baturetno", postalCode: "55197" },
              { subdistrict: "Jagalan", postalCode: "55192" },
              { subdistrict: "Tamanan", postalCode: "55191" },
            ],
          },
          {
            district: "Kasihan",
            subdistricts: [
              { subdistrict: "Tamantirto", postalCode: "55183" },
              { subdistrict: "Ngestiharjo", postalCode: "55182" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Jawa Timur",
    cities: [
      {
        city: "Kota Surabaya",
        districts: [
          {
            district: "Gubeng",
            subdistricts: [
              { subdistrict: "Airlangga", postalCode: "60286" },
              { subdistrict: "Kertajaya", postalCode: "60282" },
            ],
          },
          {
            district: "Wonokromo",
            subdistricts: [
              { subdistrict: "Darmo", postalCode: "60241" },
              { subdistrict: "Ngagel", postalCode: "60246" },
            ],
          },
        ],
      },
      {
        city: "Kota Malang",
        districts: [
          {
            district: "Klojen",
            subdistricts: [
              { subdistrict: "Oro-Oro Dowo", postalCode: "65119" },
              { subdistrict: "Samaan", postalCode: "65112" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Bali",
    cities: [
      {
        city: "Kota Denpasar",
        districts: [
          {
            district: "Denpasar Selatan",
            subdistricts: [
              { subdistrict: "Sanur", postalCode: "80228" },
              { subdistrict: "Renon", postalCode: "80226" },
            ],
          },
        ],
      },
      {
        city: "Kabupaten Badung",
        districts: [
          {
            district: "Kuta",
            subdistricts: [
              { subdistrict: "Seminyak", postalCode: "80361" },
              { subdistrict: "Legian", postalCode: "80361" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Nusa Tenggara Barat",
    cities: [
      {
        city: "Kota Mataram",
        districts: [
          {
            district: "Selaparang",
            subdistricts: [
              { subdistrict: "Dasan Agung", postalCode: "83125" },
              { subdistrict: "Gomong", postalCode: "83126" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Kalimantan Barat",
    cities: [
      {
        city: "Kota Pontianak",
        districts: [
          {
            district: "Pontianak Kota",
            subdistricts: [
              { subdistrict: "Sungai Bangkong", postalCode: "78116" },
              { subdistrict: "Mariana", postalCode: "78112" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Kalimantan Selatan",
    cities: [
      {
        city: "Kota Banjarmasin",
        districts: [
          {
            district: "Banjarmasin Tengah",
            subdistricts: [
              { subdistrict: "Kertak Baru Ilir", postalCode: "70111" },
              { subdistrict: "Melayu", postalCode: "70234" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Kalimantan Timur",
    cities: [
      {
        city: "Kota Balikpapan",
        districts: [
          {
            district: "Balikpapan Selatan",
            subdistricts: [
              { subdistrict: "Sepinggan", postalCode: "76115" },
              { subdistrict: "Damai Baru", postalCode: "76114" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Sulawesi Selatan",
    cities: [
      {
        city: "Kota Makassar",
        districts: [
          {
            district: "Panakkukang",
            subdistricts: [
              { subdistrict: "Masale", postalCode: "90231" },
              { subdistrict: "Pandang", postalCode: "90222" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Sulawesi Utara",
    cities: [
      {
        city: "Kota Manado",
        districts: [
          {
            district: "Wenang",
            subdistricts: [
              { subdistrict: "Teling Bawah", postalCode: "95119" },
              { subdistrict: "Pinaesaan", postalCode: "95111" },
            ],
          },
        ],
      },
    ],
  },
  {
    province: "Papua",
    cities: [
      {
        city: "Kota Jayapura",
        districts: [
          {
            district: "Jayapura Selatan",
            subdistricts: [
              { subdistrict: "Entrop", postalCode: "99224" },
              { subdistrict: "Hamadi", postalCode: "99222" },
            ],
          },
        ],
      },
    ],
  },
];
