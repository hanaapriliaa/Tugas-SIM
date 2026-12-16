import Image from "next/image";
import Link from "next/link";

const FOOTER_EXPLORE_LINKS = [
  { label: "Akun Saya", href: "/akun" },
  { label: "Beranda", href: "/" },
  { label: "Katalog", href: "/catalog" },
  { label: "Cara Pemesanan", href: "/cara-pemesanan" },
  { label: "Mulai Pesanan", href: "/orders" },
] as const;

const FOOTER_OTHER_LINKS = [
  { label: "Status Pesanan", href: "/track" },
  { label: "Kontak", href: "/kontak" },
  { label: "Tentang Kami", href: "/tentang-kami" },
  { label: "Admin", href: "/admin" },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#ead9d2] bg-[#fbf8f6] text-[#57534e]">
      <div className="shell py-10 sm:py-12">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div className="col-span-2 flex max-w-sm flex-col gap-3 lg:col-span-1">
            <Image
              alt="Celmira Boutique"
              className="h-9 w-auto self-start"
              height={533}
              src="/images/logo.png"
              width={1600}
            />
            <p className="text-sm leading-relaxed text-[#57534e]">
              Layanan jahit custom oleh Celmira Boutique — butik yang memproduksi sendiri koleksi
              fashion perempuan dan anak.
            </p>
          </div>

          <nav aria-label="Jelajahi Celmira Tailor" className="flex flex-col gap-2">
            <h2 className="font-sans text-base font-semibold text-[#5f4039]">Jelajahi</h2>
            {FOOTER_EXPLORE_LINKS.map((item) => (
              <Link
                className="text-sm text-[#57534e] transition-colors duration-200 hover:text-[#8b5d51]"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Lainnya Celmira Tailor" className="flex flex-col gap-2">
            <h2 className="font-sans text-base font-semibold text-[#5f4039]">Lainnya</h2>
            {FOOTER_OTHER_LINKS.map((item) => (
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

        <div className="mt-8 border-t border-[#ead9d2] pt-5 text-center text-xs text-[#57534e]">
          © 2018–{year} Celmira Boutique. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
