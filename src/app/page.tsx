import { HomeShowcase } from "@/components/HomeShowcase";
import { Navbar } from "@/components/Navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F9F4F2]">
      <Navbar activePath="home" />
      <HomeShowcase />
    </div>
  );
}
