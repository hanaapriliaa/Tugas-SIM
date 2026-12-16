import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui/PageIntro";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description:
    "Syarat & Ketentuan Layanan Jahit Custom Celmira Boutique mengenai pesanan custom, penawaran harga, pembayaran DP 50%, ukuran, pengerjaan, pelunasan, dan pengiriman.",
};

const termsSections = [
  {
    number: "01",
    title: "Ketentuan Pesanan Custom",
    points: [
      "Setiap pesanan dibuat berdasarkan kebutuhan dan permintaan pelanggan, termasuk model, bahan, ukuran, serta detail pengerjaan yang telah disepakati.",
      "Pelanggan bertanggung jawab memastikan informasi dan referensi yang diberikan sudah sesuai dengan keinginan.",
      "Tim Celmira berhak melakukan peninjauan terhadap detail pesanan sebelum menyetujui pengerjaan.",
      "Ketersediaan bahan, model, dan detail tertentu dapat disesuaikan berdasarkan kondisi serta kemampuan produksi.",
    ],
  },
  {
    number: "02",
    title: "Penawaran Harga",
    points: [
      "Harga setiap pesanan ditentukan berdasarkan model, jenis bahan, ukuran, tingkat kerumitan, dan detail pengerjaan.",
      "Harga belum bersifat final sebelum ditinjau dan dikonfirmasi oleh admin Celmira.",
      "Pelanggan berhak mempertimbangkan penawaran yang diberikan sebelum menyetujui pesanan.",
      "Apabila terdapat perubahan permintaan yang memengaruhi biaya pengerjaan, penyesuaian harga akan dikomunikasikan terlebih dahulu kepada pelanggan.",
    ],
  },
  {
    number: "03",
    title: "Ketentuan Pembayaran",
    points: [
      "Pembayaran dilakukan dengan sistem uang muka (DP) sebesar 50% dari total biaya jahit setelah penawaran harga disetujui.",
      "Invoice DP memiliki batas waktu pembayaran selama 24 jam atau mengikuti tenggat yang tercantum pada invoice.",
      "Pembayaran dilakukan melalui QRIS resmi Celmira Boutique yang tersedia pada halaman pembayaran.",
      "Pelanggan wajib mengunggah bukti pembayaran untuk proses verifikasi oleh admin.",
      "Pembayaran dinyatakan terverifikasi setelah diperiksa dan dikonfirmasi oleh admin.",
      "Apabila batas waktu pembayaran terlewati tanpa adanya bukti pembayaran, pesanan dapat berstatus Perlu Tinjauan Admin dan perlu dikonfirmasi kembali kepada admin.",
    ],
  },
  {
    number: "04",
    title: "Ketentuan Ukuran dan Detail Busana",
    points: [
      "Pelanggan bertanggung jawab memberikan informasi ukuran yang sesuai dan memastikan referensi ukuran yang dikirimkan dapat digunakan sebagai acuan pengerjaan.",
      "Untuk pelanggan yang menggunakan baju contoh sebagai referensi ukuran, pastikan baju tersebut merupakan pakaian yang paling nyaman dan sesuai dengan ukuran yang diinginkan.",
      "Detail ukuran, model, dan spesifikasi yang telah disepakati menjadi acuan pengerjaan pesanan.",
      "Apabila diperlukan klarifikasi mengenai ukuran atau detail busana, tim Celmira dapat menghubungi pelanggan sebelum proses pengerjaan dilanjutkan.",
    ],
  },
  {
    number: "05",
    title: "Perubahan Pesanan dan Proses Pengerjaan",
    points: [
      "Perubahan model, ukuran, bahan, atau detail pesanan setelah disepakati perlu dikonsultasikan terlebih dahulu dengan admin.",
      "Perubahan yang diajukan setelah proses produksi dimulai dapat memengaruhi biaya maupun waktu penyelesaian.",
      "Setiap perubahan hanya dapat dilakukan setelah mendapatkan persetujuan dari pihak Celmira.",
      "Estimasi waktu pengerjaan dapat menyesuaikan tingkat kesulitan, antrean produksi, ketersediaan bahan, dan kondisi operasional.",
    ],
  },
  {
    number: "06",
    title: "Pelunasan dan Pengiriman",
    points: [
      "Setelah pengerjaan selesai, pelanggan wajib melakukan pelunasan sebesar sisa 50% dari biaya jahit.",
      "Apabila pelanggan memilih pengiriman melalui kurir, ongkos kirim dihitung secara terpisah dari biaya jahit.",
      "Biaya pengiriman ditambahkan pada tagihan pelunasan.",
      "Untuk pelanggan yang memilih pengambilan langsung di toko, tidak dikenakan biaya pengiriman.",
      "Pesanan dapat diserahkan atau dikirim setelah pembayaran pelunasan diverifikasi oleh admin.",
      "Informasi pengiriman atau pengambilan pesanan akan dikomunikasikan kepada pelanggan melalui saluran komunikasi yang tersedia.",
    ],
  },
  {
    number: "07",
    title: "Komunikasi dan Ketentuan Tambahan",
    points: [
      "Pelanggan dapat menghubungi admin Celmira untuk berkonsultasi mengenai model, bahan, ukuran, maupun kebutuhan khusus lainnya.",
      "Permintaan khusus yang berpotensi memengaruhi biaya, jadwal, atau detail pengerjaan perlu disepakati terlebih dahulu dengan admin.",
      "Apabila terjadi kendala selama proses pengerjaan atau pengiriman, pelanggan dapat menghubungi admin untuk mendapatkan informasi dan penyelesaian lebih lanjut.",
      "Celmira Boutique dapat memperbarui ketentuan layanan sesuai kebutuhan operasional. Setiap perubahan ketentuan akan diinformasikan melalui saluran komunikasi resmi Celmira.",
    ],
  },
];

export default function SyaratKetentuanPage() {
  return (
    <div>
      <PageIntro
        description="Ketentuan ini dibuat sebagai panduan bagi pelanggan dalam menggunakan layanan jahit dan custom busana Celmira Boutique. Dengan mengajukan pesanan, pelanggan dianggap telah memahami ketentuan berikut."
        descriptionClassName="max-w-2xl text-pretty text-sm leading-relaxed text-muted sm:text-[0.95rem]"
        eyebrow="Syarat & Ketentuan"
        showExternalHelp={false}
        status=""
        title="Syarat & Ketentuan Layanan Jahit Custom Celmira Boutique"
        titleClassName="max-w-3xl text-[2rem] leading-[1.15] sm:text-[2.6rem]"
      />

      <div className="shell pb-20">
        <div className="mx-auto max-w-3xl space-y-5">
          {termsSections.map((section) => (
            <section
              className="rounded-[1.5rem] border border-cocoa/14 bg-ivory p-6 shadow-[0_10px_28px_-24px_rgba(89,64,57,0.28)] sm:p-7"
              key={section.number}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-[family-name:var(--font-display)] text-lg italic text-[#B67E78]">
                  {section.number}.
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-xl leading-snug text-espresso sm:text-[1.35rem]">
                  {section.title}
                </h2>
              </div>
              <ul className="mt-4 flex flex-col gap-2.5 pl-1 text-sm leading-[1.8] text-muted">
                {section.points.map((point) => (
                  <li className="flex items-start gap-2.5" key={point}>
                    <span
                      aria-hidden="true"
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cocoa/45"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          {/* Penutup */}
          <div className="rounded-[1.5rem] border border-cocoa/14 bg-cream/55 p-6 text-sm leading-[1.8] text-espresso sm:p-7">
            Dengan mengajukan dan menyetujui pesanan, pelanggan dianggap telah membaca serta
            memahami Syarat &amp; Ketentuan layanan jahit custom Celmira Boutique.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-cocoa/12 pt-6 text-xs text-muted">
            <p>
              Lihat juga{" "}
              <Link
                className="font-medium text-espresso underline underline-offset-4"
                href="/kebijakan-privasi"
              >
                Kebijakan Privasi
              </Link>{" "}
              dan{" "}
              <Link
                className="font-medium text-espresso underline underline-offset-4"
                href="/cara-pemesanan"
              >
                Cara Pemesanan
              </Link>
              .
            </p>
            <Link
              className="font-medium text-espresso underline underline-offset-4"
              href="/orders"
            >
              Mulai Pesanan →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
