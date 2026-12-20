import Link from "next/link";
import { ChatIcon } from "@/components/ui/icons";
import { buildChatHref } from "@/lib/chat";
import type { GarmentCategoryId } from "@/lib/types/tailor";

type OrderHelpLinkProps = {
  orderCode: string;
  categoryId?: GarmentCategoryId;
};

export function OrderHelpLink({ orderCode, categoryId }: OrderHelpLinkProps) {
  return (
    <div className="flex justify-start">
      <Link
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-cocoa transition-colors hover:bg-cream/70 hover:text-espresso"
        href={buildChatHref({
          source: "track",
          orderCode,
          category: categoryId,
        })}
      >
        <ChatIcon className="h-3.5 w-3.5" />
        <span>Bingung? Chat Admin</span>
      </Link>
    </div>
  );
}
