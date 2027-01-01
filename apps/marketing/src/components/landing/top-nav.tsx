"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@repo/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@repo/ui/components/sheet";
import { primaryNavLinks } from "@/content/landing";
import { getProductAppUrl } from "@/lib/product-app-url";

export function TopNav() {
  const [isOverHero, setIsOverHero] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const productAppUrl = getProductAppUrl();

  useEffect(() => {
    const heroElement = document.getElementById("hero");
    if (!heroElement) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsOverHero(entry.isIntersecting && entry.intersectionRatio > 0.12);
        });
      },
      { threshold: [0, 0.12, 0.4] },
    );

    observer.observe(heroElement);

    return () => {
      observer.disconnect();
    };
  }, []);

  const navClassName = isOverHero ? "topnav is-over-hero" : "topnav";

  const mobileNavLinks = [
    ...primaryNavLinks.map((link) => ({ ...link, kind: "anchor" as const })),
    { href: productAppUrl, label: "Login", kind: "login" as const },
    { href: "#cta-strip", label: "Contact Sales", kind: "anchor" as const },
  ];

  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  return (
    <header className={navClassName} id="topnav">
      <div className="topnav-inner">
        <Link className="logo" href="#hero">ConMon</Link>
        <nav aria-label="Primary">
          {primaryNavLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="topnav-end">
          <Link className="topnav-login" href={productAppUrl}>
            Login
          </Link>
          <Link className="nav-cta" href="#cta-strip">
            Contact Sales
          </Link>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="topnav-menu-btn"
                aria-label="Open menu"
              >
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="topnav-sheet w-[min(100%,20rem)] gap-0">
              <SheetHeader className="topnav-sheet-header">
                <SheetTitle className="topnav-sheet-title">ConMon</SheetTitle>
              </SheetHeader>
              <nav className="topnav-sheet-nav" aria-label="Mobile primary">
                {mobileNavLinks.map((link) => (
                  <Link
                    key={`${link.kind}-${link.href}-${link.label}`}
                    href={link.href}
                    onClick={closeMobileMenu}
                    className="topnav-sheet-link"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
