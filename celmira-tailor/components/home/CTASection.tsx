import { ButtonLink } from "@/components/ui/ButtonLink";
import { ArrowRight } from "@/components/ui/icons";

export function CTASection() {
  return (
    <section aria-labelledby="cta-title" className="shell pb-20 sm:pb-24 lg:pb-28">
      <div className="relative overflow-hidden rounded-[2rem] bg-espresso px-6 py-16 text-center sm:px-12 sm:py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-cocoa/40 blur-[80px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-blush/20 blur-[90px]"
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6">
          <h2
            className="text-balance text-[2.1rem] leading-[1.12] text-ivory sm:text-[2.8rem] lg:text-[3.2rem]"
            id="cta-title"
          >
            Punya model yang ingin dibuat?
          </h2>
          <p className="max-w-xl text-balance text-[0.9875rem] leading-[1.9] text-ivory/70 lg:max-w-[740px]">
            Jangan ragu untuk konsultasi dulu dengan kami. Ceritakan busana seperti apa yang ingin
            kamu buat dan kebutuhanmu. Kami dengan senang hati akan membantu memberikan saran dan
            menemukan pilihan yang paling sesuai dengan keinginanmu.
          </p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <ButtonLink href="/orders" variant="solid-inverse">
              Mulai Pesanan
              <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
            </ButtonLink>
            <ButtonLink href="/chat" variant="outline-inverse">
              Tanya dulu
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
