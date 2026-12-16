type ProductionStageCard = {
  number: string;
  title: string;
  description: string;
};

const TRANSPARENCY_STAGES: ProductionStageCard[] = [
  {
    number: "01",
    title: "Menunggu Produksi",
    description:
      "Pesanan telah dikonfirmasi setelah pembayaran DP 50% diverifikasi oleh admin dan siap masuk ke antrean produksi.",
  },
  {
    number: "02",
    title: "Persiapan Bahan",
    description:
      "Tim produksi menyiapkan kain, furing, benang, serta perlengkapan lainnya sesuai dengan spesifikasi pesanan yang telah disepakati.",
  },
  {
    number: "03",
    title: "Pemotongan Kain",
    description:
      "Kain dipotong berdasarkan pola dan ukuran pelanggan agar sesuai dengan model busana yang dipesan.",
  },
  {
    number: "04",
    title: "Proses Penjahitan",
    description:
      "Potongan kain mulai dirangkai menjadi busana, termasuk pengerjaan bagian utama dan detail seperti lengan, kerah, serta bagian lainnya.",
  },
  {
    number: "05",
    title: "Finishing & Quality Control",
    description:
      "Busana melalui tahap penyelesaian akhir, seperti pemasangan kancing atau resleting, serta pemeriksaan kerapian jahitan dan kesesuaian ukuran.",
  },
  {
    number: "06",
    title: "Selesai Dikerjakan",
    description:
      "Proses penjahitan telah selesai dan busana telah melewati pemeriksaan kualitas. Pesanan kemudian dipersiapkan untuk tahap pelunasan.",
  },
  {
    number: "07",
    title: "Menunggu Pelunasan",
    description:
      "Admin menerbitkan tagihan pelunasan sebesar 50% sisa biaya jahit. Apabila menggunakan jasa pengiriman, ongkos kirim juga akan dicantumkan secara terpisah.",
  },
  {
    number: "08",
    title: "Siap Dikirim atau Diambil",
    description:
      "Setelah pembayaran pelunasan diverifikasi, pesanan dikemas dan dipersiapkan untuk dikirim atau diambil langsung di Celmira Boutique.",
  },
  {
    number: "09",
    title: "Dalam Pengiriman atau Siap Diambil",
    description:
      "Pesanan sedang dalam perjalanan menuju alamat pelanggan dengan nomor resi pengiriman, atau telah tersedia untuk diambil langsung di butik.",
  },
  {
    number: "10",
    title: "Pesanan Selesai",
    description:
      "Busana telah diterima pelanggan dan seluruh proses pemesanan telah selesai.",
  },
];

function StageIcon({ number }: { number: string }) {
  const cls = "h-4 w-4";
  switch (number) {
    case "01":
      // Jam — Menunggu Produksi
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "02":
      // Lapisan / Gulungan Kain — Persiapan Bahan
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" strokeLinejoin="round" />
          <path d="m3 12 9 4.5 9-4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m3 16.5 9 4.5 9-4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "03":
      // Gunting — Pemotongan Kain
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <circle cx="6" cy="7" r="2.5" />
          <circle cx="6" cy="17" r="2.5" />
          <path d="M8.2 8.5 19.5 17M8.2 15.5 19.5 7" strokeLinecap="round" />
        </svg>
      );
    case "04":
      // Jarum & Jahitan — Proses Penjahitan
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M19 5 5 19" strokeLinecap="round" />
          <path d="M15.5 5.5 18.5 8.5" strokeLinecap="round" />
          <path d="M7 10c1.5-1.5 3.5-1.5 5 0s3.5 1.5 5 0" strokeLinecap="round" />
        </svg>
      );
    case "05":
      // Perisai Centang — Finishing & Quality Control
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" strokeLinejoin="round" />
          <path d="m9 12 2 2 4-4.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "06":
      // Centang Lingkaran — Selesai Dikerjakan
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.2 2.3 2.3 4.7-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "07":
      // Tagihan / Kartu — Menunggu Pelunasan
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <rect height="14" rx="2.5" width="18" x="3" y="5" />
          <path d="M3 10h18M7 15h4" strokeLinecap="round" />
        </svg>
      );
    case "08":
      // Paket Kemasan — Siap Dikirim atau Diambil
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" strokeLinejoin="round" />
          <path d="M3 7.5 12 12l9-4.5M12 12v9" strokeLinejoin="round" />
        </svg>
      );
    case "09":
      // Pengiriman / Kurir — Dalam Pengiriman atau Siap Diambil
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M3 6h11v10H3z" strokeLinejoin="round" />
          <path d="M14 9h4l3 3v4h-7V9Z" strokeLinejoin="round" />
          <circle cx="7.5" cy="17.5" r="1.5" />
          <circle cx="17.5" cy="17.5" r="1.5" />
        </svg>
      );
    default:
      // Pesanan Selesai — Bintang / Lencana
      return (
        <svg aria-hidden="true" className={cls} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
          <path d="M12 3.5 14.4 8.4l5.4.8-3.9 3.8.9 5.4L12 15.8l-4.8 2.6.9-5.4-3.9-3.8 5.4-.8L12 3.5Z" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function ProductionStagesGrid() {
  return (
    <section aria-labelledby="sepuluh-tahap-heading">
      <p className="eyebrow">TRANSPARANSI PRODUKSI</p>
      <h2
        className="mt-1 font-[family-name:var(--font-display)] text-2xl text-espresso sm:text-3xl"
        id="sepuluh-tahap-heading"
      >
        Melihat Setiap Tahap Pengerjaan Pesanan Anda
      </h2>
      <p className="mt-2.5 max-w-2xl text-sm leading-[1.85] text-muted sm:text-[0.95rem]">
        Setiap busana dibuat melalui proses yang terencana dan diperiksa pada setiap tahapnya.
        Melalui halaman Lacak Pesanan, pelanggan dapat mengetahui perkembangan pengerjaan busana
        mulai dari persiapan hingga pesanan diterima.
      </p>

      <ol className="mt-7 grid gap-3.5 sm:grid-cols-2">
        {TRANSPARENCY_STAGES.map((stage) => (
          <li
            className="group flex flex-col gap-3 rounded-2xl border border-cocoa/12 bg-ivory p-4.5 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-cocoa/30 hover:bg-cream/40 hover:shadow-[0_12px_26px_-22px_rgba(89,64,57,0.35)] active:scale-[0.985] sm:p-5"
            key={stage.number}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cocoa/12 bg-cream/90 text-cocoa transition-all duration-200 ease-out group-hover:scale-105 group-hover:border-[#C9878D]/40 group-hover:bg-[#F0D5D2]/55 group-hover:text-espresso">
                  <StageIcon number={stage.number} />
                </span>
                <span className="font-mono text-xs font-semibold tracking-[0.12em] text-cocoa/80 transition-colors duration-200 group-hover:text-espresso">
                  {stage.number}
                </span>
              </div>
            </div>

            <div>
              <h3 className="font-[family-name:var(--font-display)] text-[1.1rem] leading-snug text-espresso">
                {stage.title}
              </h3>
              <p className="mt-1.5 text-[0.8125rem] leading-[1.75] text-muted">
                {stage.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
