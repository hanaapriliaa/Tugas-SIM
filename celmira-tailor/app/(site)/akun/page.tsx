import type { Metadata } from "next";
import { CustomerAccountPage } from "@/components/account/CustomerAccountPage";

export const metadata: Metadata = {
  title: "Akun Pelanggan",
  description:
    "Masuk dengan nomor WhatsApp terdaftar untuk melihat seluruh pesanan aktif dan selesai di akun Celmira Tailor Anda.",
};

export default function AkunPage() {
  return <CustomerAccountPage />;
}
