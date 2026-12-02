"use client";

import { TreePine } from "lucide-react";
import { oswald } from "@/fonts/oswald";
import Link from "next/link";
import type { ReactNode } from "react";
import { NavDrawer } from "./NavDrawer";

export function ScorebookHeader({
  rightSlot,
  showMenu = true,
}: {
  rightSlot?: ReactNode;
  showMenu?: boolean;
}) {
  const brand = (
    <>
      <TreePine aria-hidden="true" className="h-6 w-6 shrink-0 text-(--sage-green)" />
      In the Forest
    </>
  );

  return (
    <header className="bg-(--deep-forest-green) text-primary-foreground">
      <div className="mx-auto flex min-h-16 max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2 sm:px-8">
        {showMenu ? (
          <Link
            href="/"
            className={`${oswald.className} flex min-w-0 items-center gap-2.5 rounded-sm text-xl font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
          >
            {brand}
          </Link>
        ) : (
          <p className={`${oswald.className} flex min-w-0 items-center gap-2.5 text-xl font-normal`}>
            {brand}
          </p>
        )}
        {(rightSlot || showMenu) && (
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {rightSlot}
            {showMenu && <NavDrawer />}
          </div>
        )}
      </div>
    </header>
  );
}
