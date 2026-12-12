import { setRequestLocale } from "next-intl/server";
import { Experience } from "@/components/experience";
import { HomeFeatured } from "./_components/home-featured";
import { HomeHero } from "./_components/home-hero";
import { HomeAbout, HomeClosing, HomeStack } from "./_components/home-skills";

type Props = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <HomeHero />
      <HomeFeatured />
      <HomeAbout />
      <HomeStack />
      <Experience />
      <HomeClosing />
    </>
  );
}
