import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

const FOOTER_MAIN_LINKS = [
  { label: "Akun Saya", href: "/akun" },
  { label: "Beranda", href: "/" },
  { label: "Katalog", href: "/catalog" },
  { label: "Cara Pemesanan", href: "/cara-pemesanan" },
  { label: "Mulai Pesanan", href: "/orders" },
  { label: "Status Pesanan", href: "/track" },
] as const;

const FOOTER_INFO_LINKS = [
  { label: "Kontak", href: "/kontak" },
  { label: "Tentang Kami", href: "/tentang-kami" },
  { label: "Admin", href: "/admin" },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#ead9d2] bg-[#fbf8f6] text-[#57534e]">
      <div className="shell py-14 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <Image
              alt="Celmira Boutique"
              className="h-9 w-auto self-start"
              height={533}
              src="/images/logo.png"
              width={1600}
            />
            <p className="max-w-xs font-[family-name:var(--font-display)] text-lg italic leading-relaxed text-[#5f4039]">
              {site.tagline}
            </p>
            <p className="max-w-xs text-sm leading-[1.8] text-[#57534e]">
              Layanan jahit custom oleh Celmira Boutique — butik yang memproduksi sendiri koleksi
              fashion perempuan dan anak sejak {site.since}.
            </p>
          </div>

          <nav aria-label="Menu Utama Celmira Tailor" className="flex flex-col gap-3">
            <h2 className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-[#5f4039]">
              Menu Utama
            </h2>
            {FOOTER_MAIN_LINKS.map((item) => (
              <Link
                className="text-sm text-[#57534e] transition-colors duration-200 hover:text-[#8b5d51]"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Informasi Celmira Tailor" className="flex flex-col gap-3">
            <h2 className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-[#5f4039]">
              Informasi
            </h2>
            {FOOTER_INFO_LINKS.map((item) => (
              <Link
                className="text-sm text-[#57534e] transition-colors duration-200 hover:text-[#8b5d51]"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-12 border-t border-[#ead9d2] pt-6 text-xs text-[#57534e]">
          © {year} Celmira Boutique. Semua hak cipta dilindungi.
        </div>
      </div>
    </footer>
  );
}
