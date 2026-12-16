import Image from "next/image";
import Link from "next/link";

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
      <div className="shell py-8 sm:py-10">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-[1.3fr_1fr_1fr] lg:items-start lg:gap-10">
          <div className="col-span-2 flex flex-col gap-2.5 lg:col-span-1">
            <Image
              alt="Celmira Boutique"
              className="h-8 w-auto self-start"
              height={533}
              src="/images/logo.png"
              width={1600}
            />
            <p className="text-xs leading-relaxed text-[#57534e]">
              Layanan jahit custom Celmira Boutique.
            </p>
          </div>

          <nav aria-label="Menu Utama Celmira Tailor" className="flex flex-col gap-2">
            <h2 className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-[#5f4039]">
              Menu Utama
            </h2>
            {FOOTER_MAIN_LINKS.map((item) => (
              <Link
                className="text-xs text-[#57534e] transition-colors duration-200 hover:text-[#8b5d51]"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Informasi Celmira Tailor" className="flex flex-col gap-2">
            <h2 className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-[#5f4039]">
              Informasi
            </h2>
            {FOOTER_INFO_LINKS.map((item) => (
              <Link
                className="text-xs text-[#57534e] transition-colors duration-200 hover:text-[#8b5d51]"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-7 border-t border-[#ead9d2] pt-4 text-xs text-[#57534e]">
          © {year} Celmira Boutique
        </div>
      </div>
    </footer>
  );
}
