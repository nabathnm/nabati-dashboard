import { Suspense } from "react";
import { PortfolioView } from "@/features/portfolio/components/portfolio-view";

export const metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <Suspense>
      <PortfolioView />
    </Suspense>
  );
}
